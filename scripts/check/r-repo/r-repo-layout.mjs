/**
 * 规则名称：R-REPO-LAYOUT · 仓库目录布局与文件命名
 *
 * 条款：
 * 仓库目录结构、目录名与文件名遵守本仓项目结构与文件命名方案；缺必备条目、出现允许集外条目或违反落点约束即违规。具体结构见 [项目结构](../项目结构.md)。
 *
 * 范围：`** /*`
 *
 * @module scripts/check/r-repo/r-repo-layout.mjs
 */

import { spawnSync } from 'node:child_process'
import { join, posix } from 'node:path'
import { dirExists, fileExists, REPO_ROOT } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-REPO-LAYOUT'

const CONFIG_REL = '.repo-lint.yaml'

// ---------------------------------------------------------------------------
// repo-lint：目录落点表的机械引擎
// ---------------------------------------------------------------------------

/** 把 repo-lint 的英文消息映射成门禁的中文形态说明；未见过的消息原样保留。 */
function layoutMessage(message) {
  const patterns = [
    [/^unexpected file \(not defined in layout\)$/, '出现 .repo-lint.yaml 布局表允许集之外的条目'],
    [/^required file is missing$/, '缺少 .repo-lint.yaml 布局表要求的必备文件'],
    [/^required directory is missing$/, '缺少 .repo-lint.yaml 布局表要求的必备目录'],
    [/^file does not match pattern "(.+)"$/, '文件名不符合布局表模式「$1」'],
    [/^none of the expected variants matched$/, '不符合布局表允许的任一形态'],
    [/^entry not allowed by strict match rule$/, '目录出现匹配规则允许集之外的条目'],
    [/^entry not allowed \(strict mode with no allowed patterns\)$/, '目录不允许任何条目'],
    [/^missing required entry: (.+)$/, '缺少必备条目「$1」'],
    [/^forbidden entry in matched directory$/, '目录出现禁止条目'],
    [/^path matches forbidden pattern$/, '路径形态不符合布局表禁止项'],
  ]
  for (const [pattern, replacement] of patterns) {
    if (pattern.test(message)) return message.replace(pattern, replacement)
  }
  return `布局表判定不通过：${message}`
}

/** `forbidPaths` 命中的路径按形态给出与旧条款对应的说明。 */
function forbiddenPathMessage(path) {
  const parts = path.split('/')
  if (parts.at(-1) === 'styles') return 'src 下出现名为 styles 的集中样式目录'
  const node = /^packages\/[^/]+\/src\/host\/([^/]+)\/(.+)$/.exec(path)
  if (node !== null) {
    const nested = posix.dirname(node[2])
    if (nested !== '.') return `src/host/${node[1]} 内文件须直接平铺，不得出现子目录 ${nested}`
  }
  const client = /^packages\/[^/]+\/src\/client\/([^/]+)\/(.+)$/.exec(path)
  if (client !== null) {
    const parts = client[2].split('/')
    if (client[1] === 'components') {
      if (parts.length >= 3)
        return `src/client/components/${parts[0]} 内文件须直接平铺，不得出现子目录 ${parts.slice(1, -1).join('/')}`
    } else {
      const nested = posix.dirname(client[2])
      if (nested !== '.') return `src/client/${client[1]} 内文件须直接平铺，不得出现子目录 ${nested}`
    }
  }
  const shared = /^packages\/[^/]+\/src\/shared\/(.+)$/.exec(path)
  if (shared !== null) {
    const nested = posix.dirname(shared[1])
    if (nested !== '.') return `src/shared 内文件须直接平铺，不得出现子目录 ${nested}`
  }
  return '路径形态不符合布局表禁止项'
}

/** 该 repo-lint 违规是否为布局表顶层集之外的条目。 */
function isUnexpectedLayout(violation) {
  return violation.rule === 'layout' && violation.message === 'unexpected file (not defined in layout)'
}

function run() {
  if (!fileExists(join(REPO_ROOT, CONFIG_REL))) {
    addUnableToJudge(RULE_NAME, CONFIG_REL, `判定无法执行：缺少 ${CONFIG_REL} 布局表`)
    return
  }
  const bin = join(REPO_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'repo-lint.cmd' : 'repo-lint')
  if (!fileExists(bin)) {
    addUnableToJudge(
      RULE_NAME,
      CONFIG_REL,
      '判定无法执行：未安装 @rikalabs/repo-lint（缺少 node_modules/.bin/repo-lint）',
    )
    return
  }
  const result = spawnSync(bin, ['check', '--json', '--no-cache', '--config', CONFIG_REL], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    timeout: 120000,
  })
  if (result.error !== undefined) {
    addUnableToJudge(RULE_NAME, CONFIG_REL, `判定无法执行：repo-lint 启动失败（${result.error.message}）`)
    return
  }
  let parsed
  try {
    parsed = JSON.parse(result.stdout)
  } catch {
    const detail = `${result.stderr ?? ''}${result.stdout ?? ''}`.trim().slice(0, 300)
    addUnableToJudge(
      RULE_NAME,
      CONFIG_REL,
      `判定无法执行：repo-lint 未返回合法 JSON（退出码 ${result.status}）${detail === '' ? '' : `：${detail}`}`,
    )
    return
  }
  if (!Array.isArray(parsed?.violations)) {
    addUnableToJudge(RULE_NAME, CONFIG_REL, '判定无法执行：repo-lint 输出缺少 violations 数组')
    return
  }
  if (result.status !== 0 && parsed.violations.length === 0) {
    const detail = `${result.stderr ?? ''}`.trim().slice(0, 300)
    addUnableToJudge(
      RULE_NAME,
      CONFIG_REL,
      `判定无法执行：repo-lint 退出码 ${result.status}${detail === '' ? '' : `：${detail}`}`,
    )
    return
  }
  const unexpected = new Set()
  for (const violation of parsed.violations) {
    if (isUnexpectedLayout(violation) && typeof violation.path === 'string') unexpected.add(violation.path)
  }
  const isDescendantOfUnexpected = (path) => {
    const parts = path.split('/')
    for (let end = 1; end < parts.length; end += 1) {
      if (unexpected.has(parts.slice(0, end).join('/'))) return true
    }
    return false
  }
  const seen = new Set()
  for (const violation of parsed.violations) {
    const path = typeof violation.path === 'string' && violation.path !== '' ? violation.path : '.'
    const message =
      violation.rule === 'forbidPaths'
        ? forbiddenPathMessage(path)
        : violation.rule === 'layout'
          ? layoutMessage(violation.message)
          : violation.rule === 'naming'
            ? `命名不符合布局表：${violation.message}`
            : `布局表判定不通过（${violation.rule}）：${violation.message}`
    // `styles` 是文件名时旧判据不报；只有同名目录才注册这条检查。
    if (violation.rule === 'forbidPaths' && path.endsWith('/styles')) {
      if (!dirExists(join(REPO_ROOT, path))) continue
    }
    if (isUnexpectedLayout(violation) && isDescendantOfUnexpected(path)) continue
    const key = `${path}|${message}`
    if (seen.has(key)) continue
    seen.add(key)
    addViolation(RULE_NAME, path, message)
  }
}

export const name = RULE_NAME
export const check = { name, run }
