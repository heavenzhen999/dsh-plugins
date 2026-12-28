/**
 * repo-lint 目录结构与覆盖预览服务：启动时扫描当前仓库并缓存结果，通过 HTTP 提供页面与刷新接口。
 *
 * 端点：
 *   GET /                    返回覆盖预览页面
 *   GET /api/data            返回内存缓存数据
 *   GET /api/data?refresh=1  重新扫描并返回最新数据
 *   GET /api/file?path=…     读取 packages/<包>/ 下的文件预览内容
 *   GET /api/rule?id=…       返回规则条款原文与对应规则文件内容
 *   POST /api/refresh        重新扫描并返回最新数据
 *   GET /api/refresh         同 POST /api/refresh
 *
 * @module scripts/preview/repo-lint/server
 */

import { spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readStandardModel, resetStandardCaches } from '../../base/ast/standards.mjs'
import { resetTrackableCaches } from '../../base/core/repo.mjs'

const CONFIG_REL = '.repo-lint.yaml'
const RULE = 'R-REPO-LAYOUT'

function errorDetail(error) {
  return error instanceof Error ? (error.stack ?? error.message) : String(error)
}

function parseArgs(argv) {
  const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
  const out = {
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT || 4174),
    root: base,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--root') out.root = resolve(argv[++i])
    else if (arg === '--host') out.host = argv[++i]
    else if (arg === '--port') out.port = Number(argv[++i])
    else if (arg === '--help' || arg === '-h') {
      console.log('用法: node scripts/preview/repo-lint/server.mjs [--root <仓库根>] [--host 127.0.0.1] [--port 4174]')
      process.exit(0)
    } else {
      throw new Error('未知参数：' + arg)
    }
  }
  if (!Number.isInteger(out.port) || out.port < 1 || out.port > 65535) throw new Error('--port 需要一个 1-65535 的整数')
  return out
}

function runCommand(command, args, cwd) {
  return spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 120000,
  })
}

function readTrackableFiles(root) {
  const result = runCommand('git', ['ls-files', '-co', '--exclude-standard', '-z'], root)
  if (result.error !== undefined || result.status !== 0) {
    const detail = result.error?.message ?? result.stderr?.trim() ?? ''
    throw new Error('无法读取 git 可入库文件：' + detail)
  }
  const paths = result.stdout.split('\0').filter((path) => path !== '')
  return [...new Set(paths)]
    .filter((path) => {
      if (path.split('/').some((segment) => segment.endsWith('.archive'))) return false
      return existsSync(join(root, path))
    })
    .sort()
}

function parseWrapperOutput(output) {
  const violations = []
  for (const line of output.split('\n')) {
    const marker = ': ' + RULE + ': '
    const index = line.indexOf(marker)
    if (index <= 0) continue
    violations.push({ path: line.slice(0, index), message: line.slice(index + marker.length) })
  }
  return violations
}

function isUnexpectedLayout(violation) {
  return violation.rule === 'layout' && violation.message === 'unexpected file (not defined in layout)'
}

function collectRules() {
  try {
    const model = readStandardModel()
    const rules = []
    for (const { rule, document } of model.values()) {
      if (rule.retired) continue
      if (rule.scope.globs.length === 0) continue
      const heading = document.lines[rule.line - 1] ?? ''
      const title = heading.replace(/^##\s+/, '').replace(/^R-[A-Z0-9-]+\s*·\s*/, '')
      rules.push({
        id: rule.id,
        title,
        file: rule.file,
        line: rule.line,
        type: rule.type,
        scope: rule.scope.raw,
        globs: [...rule.scope.globs],
        domains: [...rule.scope.domains],
      })
    }
    return { rules: rules.sort((a, b) => a.id.localeCompare(b.id)), error: null }
  } catch (error) {
    console.error(`规范条款读取失败：${errorDetail(error)}`)
    return { rules: [], error: '规范条款读取失败' }
  }
}

function localRuleFile(root, id) {
  const family = id.split('-')[1]?.toLowerCase()
  if (!family) return null
  const candidates = [
    `scripts/check/r-${family}/${id.toLowerCase()}.mjs`,
    `scripts/oxlint-plugin-dsh/${id.toLowerCase()}.mjs`,
  ]
  return candidates.find((rel) => existsSync(resolve(root, rel))) ?? null
}

function rulePreviewData(root, id) {
  const entry = [...readStandardModel().values()].find(({ rule }) => rule.id === id && !rule.retired)
  if (entry === undefined) return null
  const lines = entry.document.source.split('\n')
  const start = entry.rule.line
  const end = entry.rule.endLine ?? start
  const doc = {
    file: entry.rule.file,
    line: start,
    endLine: end,
    content: lines.slice(start - 1, end).join('\n'),
  }
  const rel = localRuleFile(root, id)
  let ruleFile = null
  let ruleFileError = null
  if (rel !== null) {
    try {
      const absolute = resolve(root, rel)
      if (!absolute.startsWith(resolve(root) + sep)) throw new Error('规则文件路径越界')
      ruleFile = { path: rel, language: languageOf(rel), content: readFileSync(absolute, 'utf8') }
    } catch (error) {
      console.error(`读取规则文件失败（${rel}）：${errorDetail(error)}`)
      ruleFileError = '读取规则文件失败'
    }
  }
  return { id, doc, ruleFile, ruleFileError }
}

function collect(root) {
  if (!existsSync(join(root, CONFIG_REL))) {
    throw new Error('未找到 ' + join(root, CONFIG_REL) + '，请用 --root 指定仓库根')
  }
  const configText = readFileSync(join(root, CONFIG_REL), 'utf8')
  const files = readTrackableFiles(root)
  const bin = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'repo-lint.cmd' : 'repo-lint')

  let engineSummary = null
  let engineViolations = []
  let engineError = null
  if (!existsSync(bin)) {
    engineError = '未找到 repo-lint 可执行文件'
  } else {
    const result = runCommand(bin, ['check', '--json', '--no-cache', '--config', CONFIG_REL], root)
    if (result.error !== undefined) {
      console.error(`repo-lint 启动失败：${errorDetail(result.error)}`)
      engineError = 'repo-lint 启动失败'
    } else {
      try {
        const parsed = JSON.parse(result.stdout)
        if (!Array.isArray(parsed.violations)) throw new Error('输出缺少 violations 数组')
        engineSummary = parsed.summary ?? null
        engineViolations = parsed.violations
        if (result.status !== 0 && engineViolations.length === 0) {
          console.error(`repo-lint 退出码 ${result.status}：${(result.stderr ?? '').trim() || '无输出'}`)
          engineError = 'repo-lint 退出码 ' + result.status
        }
      } catch (error) {
        console.error(`repo-lint 输出无法解析（退出码 ${result.status}）：${errorDetail(error)}`)
        engineError = 'repo-lint 输出无法解析（退出码 ' + result.status + '）'
      }
    }
  }

  let wrapperViolations = []
  let wrapperRaw = ''
  let wrapperError = null
  const wrapperScript = join(root, 'scripts', 'check', 'r-repo', 'index.mjs')
  if (existsSync(wrapperScript)) {
    const result = runCommand(process.execPath, [wrapperScript, RULE], root)
    wrapperRaw = (result.stdout ?? '') + (result.stderr ?? '')
    if (result.error !== undefined) {
      console.error(`R-REPO-LAYOUT 检查无法启动：${errorDetail(result.error)}`)
      wrapperError = 'R-REPO-LAYOUT 检查无法启动'
    } else {
      wrapperViolations = parseWrapperOutput(result.stdout ?? '')
      if (result.status !== 0 && wrapperViolations.length === 0) {
        console.error(`R-REPO-LAYOUT 检查退出码 ${result.status}：${wrapperRaw.trim() || '无输出'}`)
        wrapperError = 'R-REPO-LAYOUT 检查退出码 ' + result.status
      }
    }
  } else {
    wrapperError = '未找到 R-REPO-LAYOUT 检查脚本'
  }

  // 如果包装脚本没有产出任何文本，退回到 repo-lint 原始结果，避免页面空白。
  let rawViolations = wrapperViolations
  if (rawViolations.length === 0 && engineViolations.length > 0) {
    rawViolations = engineViolations.map((violation) => ({
      path: violation.path,
      message: violation.message,
    }))
  }

  const unexpectedPaths = new Set(engineViolations.filter(isUnexpectedLayout).map((violation) => violation.path))
  const engineByPath = new Map()
  for (const violation of engineViolations) {
    if (!engineByPath.has(violation.path)) engineByPath.set(violation.path, [])
    engineByPath.get(violation.path).push(violation)
  }
  const violations = []
  const seen = new Set()
  for (const violation of rawViolations) {
    const path = violation.path || '.'
    const kind =
      unexpectedPaths.has(path) || String(violation.message).includes('布局表允许集之外') ? 'uncovered' : 'violation'
    const rules = [...new Set((engineByPath.get(path) || []).map((item) => item.rule || 'unknown'))]
    const ruleList = rules.length > 0 ? rules : ['R-REPO-LAYOUT 补充检查']
    const key = path + '|' + violation.message
    if (seen.has(key)) continue
    seen.add(key)
    violations.push({ path, kind, message: violation.message, rules: ruleList })
  }

  let layout = null
  let layoutError = null
  if (existsSync(bin)) {
    const result = runCommand(bin, ['inspect', 'layout', '--config', CONFIG_REL], root)
    if (result.error === undefined && result.status === 0) {
      try {
        layout = JSON.parse(result.stdout)
      } catch (error) {
        console.error(`布局树输出无法解析：${errorDetail(error)}`)
        layoutError = '布局树输出无法解析'
      }
    } else {
      console.error(`repo-lint inspect layout 失败：${(result.stderr ?? '').trim() || '退出码 ' + result.status}`)
      layoutError = 'repo-lint inspect layout 失败'
    }
  }

  const extraPaths = violations
    .map((violation) => violation.path)
    .filter((path) => path !== '.' && path !== '' && existsSync(join(root, path)))
  const lineMap = parseLayoutLineMap(configText)
  const standardRules = collectRules()
  const srcMerge = buildSrcTree(files)
  annotateSrcLayoutConstraints(srcMerge.tree, layout, lineMap)
  const tree = buildTree(root, files, extraPaths)
  annotateLayoutConstraints(tree, layout, lineMap, root)
  const dirsCount = countDirs(tree)
  const filesChecked = engineSummary?.filesChecked ?? null
  const uncoveredCount = unexpectedPaths.size
  const coveredCount = filesChecked === null ? null : Math.max(0, filesChecked - uncoveredCount)

  return {
    root,
    generatedAt: new Date().toISOString(),
    files,
    tree,
    srcTree: srcMerge.tree,
    srcPackages: srcMerge.packages,
    dirsCount,
    violations,
    unexpectedCount: uncoveredCount,
    engineSummary,
    engineError,
    wrapperError,
    layout,
    layoutError,
    rules: standardRules.rules,
    rulesError: standardRules.error,
    configText,
    coverage: {
      filesChecked,
      uncoveredCount,
      coveredCount,
      percent:
        filesChecked !== null && filesChecked > 0
          ? Math.round((coveredCount / filesChecked) * 1000) / 10
          : filesChecked === 0
            ? 100
            : null,
    },
  }
}

function countDirs(node) {
  if (!node.children) return 0
  let count = 0
  for (const child of node.children) {
    if (child.type === 'dir') {
      count += 1 + countDirs(child)
    }
  }
  return count
}

function joinRel(base, name) {
  return base === '' ? name : base + '/' + name
}

function expandBraces(pattern) {
  const match = /\{([^{}]+)\}/.exec(pattern)
  if (match === null) return [pattern]
  const head = pattern.slice(0, match.index)
  const tail = pattern.slice(match.index + match[0].length)
  return match[1].split(',').flatMap((part) => expandBraces(head + part + tail))
}

function globMatchesName(name, pattern) {
  const regexes = expandBraces(pattern).map((item) => {
    let source = ''
    for (const char of item) {
      if (char === '*') source += '.*'
      else if (char === '?') source += '.'
      else source += char.replace(/[.+^$()|[\]\\]/g, '\\$&')
    }
    return new RegExp('^' + source + '$')
  })
  return regexes.some((regex) => regex.test(name))
}

/**
 * 解析某个实际路径被哪些 layout 节点约束。
 *
 * 返回的 required 表示“该路径必须存在”；param/many/recursive 匹配到的条目只是被允许，
 * 不要求一定存在，所以 required 恒为 false（nodeRequired 保留节点自己的 required 配置）。
 */
function collectRecursiveVariants(node, out) {
  if (!node || typeof node !== 'object') return
  const variants = node.type === 'either' ? node.variants || [] : [node]
  for (const variant of variants) {
    if (!variant || typeof variant !== 'object') continue
    if (variant.type === 'either') {
      collectRecursiveVariants(variant, out)
      continue
    }
    const type = variant.type || 'file'
    if (type === 'dir' || variant.children !== undefined) {
      out.dirs = true
      continue
    }
    if (type === 'file') {
      if (variant.pattern) out.filePatterns.push(variant.pattern)
      else out.anyFile = true
      continue
    }
    out.other = true
  }
}

function recursiveAllowanceInfo(node) {
  if (!node || !node.child || typeof node.child !== 'object') return null
  const info = { dirs: false, anyFile: false, filePatterns: [], other: false }
  collectRecursiveVariants(node.child, info)
  if (!info.dirs && !info.anyFile && info.filePatterns.length === 0 && !info.other) return null
  return info
}

function resolveLayoutConstraints(layout, targetPath) {
  if (layout === null) return null
  const parts = targetPath.split('/').filter(Boolean)
  const matches = []

  function walkDir(dirNode, curPath, displayPath, idx, matchedDirect) {
    if (idx >= parts.length) return
    const children = dirNode && dirNode.children ? dirNode.children : {}
    const next = parts[idx]
    for (const [key, child] of Object.entries(children)) {
      if (child === null || typeof child !== 'object') continue
      const childType = child.type || 'file'
      if (key.startsWith('$')) {
        if (matchedDirect.has(next)) continue
        if (childType === 'param') {
          if (child.pattern && !globMatchesName(next, child.pattern)) continue
          const fullPath = joinRel(curPath, next)
          const displayFull = joinRel(displayPath, key)
          matchedDirect.add(next)
          const shape = child.child || {}
          if (fullPath === targetPath) {
            matches.push({
              label: displayFull,
              kind: 'param',
              nodeType: shape.type || 'file',
              pattern: child.pattern || null,
              min: Number.isInteger(child.min) ? child.min : null,
              max: Number.isInteger(child.max) ? child.max : null,
              required: false,
              nodeRequired: shape.required === true,
            })
          } else if (targetPath.startsWith(fullPath + '/') && child.child) {
            if ((child.child.type || 'file') === 'dir' || child.child.children) {
              walkDir(child.child, fullPath, displayFull, idx + 1, new Set())
            }
          }
        } else if (childType === 'many') {
          if (child.pattern && !globMatchesName(next, child.pattern)) continue
          matchedDirect.add(next)
          const fullPath = joinRel(curPath, next)
          const displayFull = joinRel(displayPath, key)
          const shape = child.child || {}
          if (fullPath === targetPath) {
            matches.push({
              label: displayFull,
              kind: 'many',
              nodeType: child.child ? shape.type || 'file' : 'entry',
              pattern: child.pattern || null,
              min: Number.isInteger(child.min) ? child.min : null,
              max: Number.isInteger(child.max) ? child.max : null,
              required: false,
              nodeRequired: shape.required === true,
            })
          } else if (targetPath.startsWith(fullPath + '/') && child.child) {
            if ((child.child.type || 'file') === 'dir' || child.child.children) {
              walkDir(child.child, fullPath, displayFull, idx + 1, new Set())
            }
          }
        } else if (childType === 'recursive') {
          matches.push({
            label: joinRel(displayPath, key),
            kind: 'recursive',
            nodeType: 'recursive',
            required: false,
            nodeRequired: child.required === true,
            recursiveInfo: recursiveAllowanceInfo(child),
          })
        }
        continue
      }

      const keyParts = key.split('/')
      if (idx + keyParts.length > parts.length) continue
      let equal = true
      for (let i = 0; i < keyParts.length; i += 1) {
        if (parts[idx + i] !== keyParts[i]) {
          equal = false
          break
        }
      }
      if (!equal) continue
      const fullPath = joinRel(curPath, key)
      const displayFull = joinRel(displayPath, key)
      matchedDirect.add(parts[idx])
      if (fullPath === targetPath) {
        matches.push({
          label: displayFull,
          kind: 'fixed',
          nodeType: childType,
          required: child.required === true,
          nodeRequired: child.required === true,
        })
      } else if (targetPath.startsWith(fullPath + '/') && (childType === 'dir' || child.children !== undefined)) {
        walkDir(child, fullPath, displayFull, idx + keyParts.length, new Set())
      }
    }
  }

  walkDir(layout, '', '', 0, new Set())
  const merged = new Map()
  for (const match of matches) {
    const existing = merged.get(match.label)
    if (existing === undefined) {
      merged.set(match.label, { ...match })
      continue
    }
    existing.required = existing.required || match.required
    existing.nodeRequired = existing.nodeRequired || match.nodeRequired
    if (!existing.pattern && match.pattern) existing.pattern = match.pattern
    if (existing.min === null && match.min !== null) existing.min = match.min
    if (existing.max === null && match.max !== null) existing.max = match.max
    if (existing.kind !== 'fixed' && match.kind === 'fixed') existing.kind = 'fixed'
    if (existing.nodeType === 'recursive' && match.nodeType !== 'recursive') existing.nodeType = match.nodeType
    if (existing.recursiveInfo === undefined) existing.recursiveInfo = match.recursiveInfo
  }
  return [...merged.values()]
}

/**
 * 解析某个目录自己的允许项：显式子项 + 通配/递归规则。
 * 显式项也会收集上级多段 key 落到当前目录的直接子项（如 "locale/zh.json" 落在 locale 目录）。
 */
function resolveDirectoryAllowance(layout, dirPath, lineMap, root) {
  if (layout === null) return null
  const parts = dirPath.split('/').filter(Boolean)
  const selectedNodes = []
  const inheritedWildcards = []
  const ancestorEntries = new Map()

  function mergeAncestorEntry(entry) {
    const existing = ancestorEntries.get(entry.rel)
    if (existing === undefined) {
      ancestorEntries.set(entry.rel, entry)
      return
    }
    existing.required = existing.required || entry.required
    if (existing.type !== 'dir' && entry.type === 'dir') existing.type = 'dir'
    if (entry.required || existing.line === null) {
      existing.label = entry.required ? entry.label : existing.label
      existing.line = entry.line ?? existing.line
    }
  }

  function walkDir(dirNode, curPath, displayPath, idx, matchedDirect) {
    const children = dirNode && dirNode.children ? dirNode.children : {}

    for (const [key, child] of Object.entries(children)) {
      if (key.startsWith('$') || child === null || typeof child !== 'object') continue
      const fullPath = joinRel(curPath, key)
      if (!fullPath.startsWith(dirPath + '/')) continue
      const rel = fullPath.slice(dirPath.length + 1)
      if (rel.includes('/')) continue
      const label = joinRel(displayPath, key)
      mergeAncestorEntry({
        rel,
        type: child.type || 'file',
        required: child.required === true,
        label,
        line: lineMap.get(label) ?? null,
      })
    }

    if (idx >= parts.length) return
    const next = parts[idx]
    for (const [key, child] of Object.entries(children)) {
      if (child === null || typeof child !== 'object') continue
      const childType = child.type || 'file'
      if (key.startsWith('$')) {
        if (matchedDirect.has(next)) continue
        if (childType === 'param' || childType === 'many') {
          if (child.pattern && !globMatchesName(next, child.pattern)) continue
          matchedDirect.add(next)
          const fullPath = joinRel(curPath, next)
          const displayFull = joinRel(displayPath, key)
          const shape = child.child || {}
          if (fullPath === dirPath) {
            if (childType === 'param' || child.child) {
              selectedNodes.push({ node: shape, displayPath: displayFull, kind: childType })
            }
          } else if (dirPath.startsWith(fullPath + '/') && child.child) {
            if ((shape.type || 'file') === 'dir' || shape.children) {
              walkDir(shape, fullPath, displayFull, idx + 1, new Set())
            }
          }
        } else if (childType === 'recursive') {
          const label = joinRel(displayPath, key)
          inheritedWildcards.push({
            label,
            kind: 'recursive',
            pattern: null,
            targetType: null,
            nodeRequired: child.required === true,
            line: lineMap.get(label) ?? null,
            inherited: true,
            recursiveInfo: recursiveAllowanceInfo(child),
          })
        }
        continue
      }
      const keyParts = key.split('/')
      if (idx + keyParts.length > parts.length) continue
      let equal = true
      for (let i = 0; i < keyParts.length; i += 1) {
        if (parts[idx + i] !== keyParts[i]) {
          equal = false
          break
        }
      }
      if (!equal) continue
      const fullPath = joinRel(curPath, key)
      const displayFull = joinRel(displayPath, key)
      matchedDirect.add(parts[idx])
      if (fullPath === dirPath) {
        selectedNodes.push({ node: child, displayPath: displayFull, kind: 'fixed' })
      } else if (dirPath.startsWith(fullPath + '/') && (childType === 'dir' || child.children !== undefined)) {
        walkDir(child, fullPath, displayFull, idx + keyParts.length, new Set())
      }
    }
  }

  walkDir(layout, '', '', 0, new Set())

  const explicitMap = new Map()
  function mergeExplicit(entry) {
    const existing = explicitMap.get(entry.rel)
    if (existing === undefined) {
      explicitMap.set(entry.rel, entry)
      return
    }
    existing.required = existing.required || entry.required
    if (existing.type !== 'dir' && entry.type === 'dir') existing.type = 'dir'
    if (entry.required) {
      existing.label = entry.label
      existing.line = entry.line ?? existing.line
    } else if (existing.line === null) {
      existing.line = entry.line
    }
  }
  for (const entry of ancestorEntries.values()) mergeExplicit(entry)

  const wildcardMap = new Map()
  function addWildcard(item) {
    const key = item.label + '|' + item.kind
    const existing = wildcardMap.get(key)
    if (existing === undefined) {
      wildcardMap.set(key, item)
      return
    }
    existing.inherited = existing.inherited && item.inherited
    existing.line = existing.line ?? item.line
    existing.nodeRequired = existing.nodeRequired || item.nodeRequired
    if (existing.recursiveInfo === undefined) existing.recursiveInfo = item.recursiveInfo
  }
  for (const item of inheritedWildcards) addWildcard(item)

  for (const selected of selectedNodes) {
    const children = selected.node && selected.node.children ? selected.node.children : {}
    for (const [key, child] of Object.entries(children)) {
      if (child === null || typeof child !== 'object') continue
      const label = joinRel(selected.displayPath, key)
      const line = lineMap.get(label) ?? null
      if (key.startsWith('$')) {
        const shape = child.child || {}
        const isRecursive = (child.type || 'file') === 'recursive'
        addWildcard({
          label,
          kind: child.type || 'file',
          pattern: child.pattern || null,
          min: Number.isInteger(child.min) ? child.min : null,
          max: Number.isInteger(child.max) ? child.max : null,
          targetType: isRecursive || !child.child ? null : shape.type || 'file',
          nodeRequired: shape.required === true,
          line,
          inherited: false,
          recursiveInfo: isRecursive ? recursiveAllowanceInfo(child) : null,
        })
      } else {
        mergeExplicit({
          rel: key,
          type: child.type || 'file',
          required: child.required === true,
          label,
          line,
        })
      }
    }
  }

  return {
    explicit: [...explicitMap.values()].map((entry) => ({
      ...entry,
      exists: existsSync(join(root, dirPath, entry.rel)),
    })),
    wildcards: [...wildcardMap.values()],
  }
}

function splitYamlEntry(text) {
  let quote = null
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote !== null) {
      if (ch === quote) {
        if (quote === "'" && text[i + 1] === "'") i += 1
        else quote = null
      } else if (ch.charCodeAt(0) === 92 && quote === '"') i += 1
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === ':') return [text.slice(0, i), text.slice(i + 1)]
  }
  return null
}

function unquoteYamlKey(raw) {
  const key = raw.trim()
  if (key.length >= 2 && key.startsWith('"') && key.endsWith('"')) {
    try {
      return JSON.parse(key)
    } catch {
      return key.slice(1, -1)
    }
  }
  if (key.length >= 2 && key.startsWith("'") && key.endsWith("'")) {
    return key.slice(1, -1).replaceAll("''", "'")
  }
  return key
}

/**
 * 读取 .repo-lint.yaml，把 layout 树里的节点表达式映射到 key 所在行号。
 * 只解析 layout 的 children / child 结构，不是通用 YAML 解析器。
 */
function parseLayoutLineMap(configText) {
  const lines = configText.split(String.fromCharCode(10))
  const lineMap = new Map()
  const stack = []
  let layoutIndent = null
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index]
    const trimmed = rawLine.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const indent = rawLine.length - rawLine.trimStart().length
    if (layoutIndent === null) {
      if (indent === 0 && trimmed === 'layout:') layoutIndent = indent
      continue
    }
    if (indent <= layoutIndent) break
    const entry = splitYamlEntry(trimmed)
    if (entry === null) continue
    const key = unquoteYamlKey(entry[0])
    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop()
    const parent = stack[stack.length - 1]
    if (parent === undefined) {
      if (key === 'children') stack.push({ indent, kind: 'children', displayPath: '' })
      continue
    }
    if (parent.kind === 'children') {
      const displayPath = joinRel(parent.displayPath, key)
      if (!lineMap.has(displayPath)) lineMap.set(displayPath, index + 1)
      stack.push({ indent, kind: 'node', displayPath })
      continue
    }
    if (parent.kind === 'node') {
      if (key === 'children') stack.push({ indent, kind: 'children', displayPath: parent.displayPath })
      else if (key === 'child') stack.push({ indent, kind: 'node', displayPath: parent.displayPath })
    }
  }
  return lineMap
}

function annotateLayoutConstraints(node, layout, lineMap, root) {
  if (node.path !== '') {
    const constraints = resolveLayoutConstraints(layout, node.path)
    if (constraints !== null) {
      for (const item of constraints) item.line = lineMap.get(item.label) ?? null
    }
    node.layoutConstraints = constraints
    node.layoutStatus =
      constraints === null
        ? null
        : constraints.some((item) => item.required)
          ? 'required'
          : constraints.length > 0
            ? 'optional'
            : 'uncovered'
    if (node.type === 'dir') {
      node.directoryAllowance = resolveDirectoryAllowance(layout, node.path, lineMap, root)
    }
  }
  if (node.children) {
    for (const child of node.children) annotateLayoutConstraints(child, layout, lineMap, root)
  }
}

/** 给合并源码树中的每个文件记录各所属包在布局表中的约束。 */
function annotateSrcLayoutConstraints(node, layout, lineMap) {
  if (node.type === 'file') {
    if (layout === null) {
      node.layoutConstraintsByOwner = null
      return
    }
    const rel =
      node.path === 'package' ? '' : node.path.startsWith('package/') ? node.path.slice('package/'.length) : node.path
    const byOwner = {}
    for (const pkg of node.owners || []) {
      const constraints = resolveLayoutConstraints(layout, 'packages/' + pkg + '/' + rel)
      if (constraints !== null) {
        for (const item of constraints) item.line = lineMap.get(item.label) ?? null
      }
      byOwner[pkg] = constraints
    }
    node.layoutConstraintsByOwner = byOwner
    return
  }
  for (const child of node.children || []) annotateSrcLayoutConstraints(child, layout, lineMap)
}

/** 将各包根下的全部文件合并成一棵树，根节点为 `package`；每个节点记录包含它的包名。 */
function buildSrcTree(files) {
  const rootNode = { name: 'package', path: 'package', type: 'dir', children: new Map(), owners: new Set() }
  const packages = new Set()

  function addOwner(node, pkg) {
    node.owners.add(pkg)
  }

  for (const file of files) {
    const match = /^packages\/([^/]+)\/(.+)$/.exec(file)
    if (match === null) continue
    const [, pkg, rel] = match
    packages.add(pkg)
    addOwner(rootNode, pkg)
    const parts = rel.split('/')
    let current = rootNode
    for (let i = 0; i < parts.length; i += 1) {
      const name = parts[i]
      const isFile = i === parts.length - 1
      const type = isFile ? 'file' : 'dir'
      let child = current.children.get(name)
      if (child === undefined) {
        child = {
          name,
          path: current.path + '/' + name,
          type,
          ...(isFile ? {} : { children: new Map() }),
          owners: new Set(),
        }
        current.children.set(name, child)
      }
      addOwner(child, pkg)
      current = child
    }
  }

  function freeze(node) {
    const base = { name: node.name, path: node.path, type: node.type, owners: [...node.owners].sort() }
    if (node.type !== 'dir') return base
    const children = [...node.children.values()]
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
        return a.name.localeCompare(b.name)
      })
      .map(freeze)
    return { ...base, children }
  }

  return { tree: freeze(rootNode), packages: [...packages].sort() }
}

function buildTree(root, files, extraPaths) {
  const rootNode = { name: '', path: '', type: 'dir', children: new Map() }

  function ensureDir(parts, end) {
    let current = rootNode
    for (let i = 0; i < end; i += 1) {
      const name = parts[i]
      const path = parts.slice(0, i + 1).join('/')
      let dir = current.children.get(name)
      if (dir === undefined) {
        dir = { name, path, type: 'dir', children: new Map() }
        current.children.set(name, dir)
      }
      current = dir
    }
    return current
  }

  function addPath(relPath, type) {
    const parts = relPath.split('/').filter(Boolean)
    if (parts.length === 0) return
    const parent = ensureDir(parts, parts.length - 1)
    const name = parts[parts.length - 1]
    const path = parts.join('/')
    if (parent.children.has(name)) return
    if (type === 'dir') parent.children.set(name, { name, path, type: 'dir', children: new Map() })
    else parent.children.set(name, { name, path, type: 'file' })
  }

  for (const file of files) addPath(file, 'file')
  for (const extra of extraPaths) {
    try {
      const stat = statSync(join(root, extra))
      addPath(extra, stat.isDirectory() ? 'dir' : 'file')
    } catch {
      // 缺失的必备条目不在树中，只在违规清单里显示。
    }
  }

  function freeze(node) {
    if (node.type !== 'dir') return { name: node.name, path: node.path, type: node.type }
    const children = [...node.children.values()]
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
        return a.name.localeCompare(b.name)
      })
      .map(freeze)
    return { name: node.name, path: node.path, type: 'dir', children }
  }

  return freeze(rootNode)
}

const args = parseArgs(process.argv.slice(2))
const root = args.root
const pageFile = join(dirname(fileURLToPath(import.meta.url)), 'index.html')

let cache = null
let lastError = null

function rescan() {
  const startedAt = Date.now()
  try {
    resetStandardCaches()
    resetTrackableCaches()
    const data = collect(root)
    delete data.root
    data.scanDurationMs = Date.now() - startedAt
    cache = data
    lastError = null
    return data
  } catch (error) {
    lastError = error instanceof Error ? error.message : String(error)
    throw error
  }
}

function sendJson(response, status, payload) {
  const body = JSON.stringify(payload)
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  })
  response.end(body)
}

function sendHtml(response) {
  if (!existsSync(pageFile)) {
    sendJson(response, 500, { ok: false, error: '页面文件不存在' })
    return
  }
  const body = readFileSync(pageFile)
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Content-Length': body.length,
  })
  response.end(body)
}

function languageOf(relPath) {
  const ext = relPath.slice(relPath.lastIndexOf('.')).toLowerCase()
  if (ext === '.ts' || ext === '.tsx' || ext === '.mts' || ext === '.cts') return 'typescript'
  if (ext === '.js' || ext === '.jsx' || ext === '.mjs' || ext === '.cjs') return 'javascript'
  if (ext === '.json') return 'json'
  if (ext === '.css') return 'css'
  if (ext === '.md') return 'markdown'
  return 'text'
}

function sendText(response, status, text) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(text)
}

function refreshResponse(response) {
  try {
    sendJson(response, 200, { ok: true, data: rescan() })
  } catch (error) {
    console.error(`重新扫描失败：${errorDetail(error)}`)
    sendJson(response, 500, { ok: false, error: '扫描失败，请查看服务端日志' })
  }
}

function handleRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
  const pathname = decodeURIComponent(url.pathname)
  if (pathname === '/' || pathname === '/index.html') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
      return
    }
    sendHtml(response)
    return
  }
  if (pathname === '/api/data') {
    if (request.method === 'GET') {
      if (url.searchParams.get('refresh') === '1') {
        refreshResponse(response)
        return
      }
      if (cache === null) {
        sendJson(response, 503, { ok: false, error: '尚未扫描仓库' })
        return
      }
      sendJson(response, 200, { ok: true, data: cache })
      return
    }
    if (request.method === 'POST') {
      refreshResponse(response)
      return
    }
    sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
    return
  }
  if (pathname === '/api/file') {
    if (request.method !== 'GET') {
      sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
      return
    }
    const filePath = url.searchParams.get('path') ?? ''
    const safePath =
      /^packages\/[^/]+\/.+$/.test(filePath) &&
      !filePath.includes('\\') &&
      !filePath.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')
    if (!safePath) {
      sendJson(response, 400, { ok: false, error: '只能读取 packages/* 下的文件' })
      return
    }
    const absolute = resolve(root, filePath)
    if (!absolute.startsWith(resolve(root, 'packages') + sep)) {
      sendJson(response, 400, { ok: false, error: '文件路径超出 packages 目录' })
      return
    }
    try {
      if (!statSync(absolute).isFile()) throw new Error('目标不是文件')
      sendJson(response, 200, {
        ok: true,
        data: { path: filePath, language: languageOf(filePath), content: readFileSync(absolute, 'utf8') },
      })
    } catch (error) {
      console.error(`读取文件失败：${errorDetail(error)}`)
      sendJson(response, 404, { ok: false, error: '读取文件失败' })
    }
    return
  }
  if (pathname === '/api/rule') {
    if (request.method !== 'GET') {
      sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
      return
    }
    const id = url.searchParams.get('id') ?? ''
    if (!/^R-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(id)) {
      sendJson(response, 400, { ok: false, error: '缺少或非法的规则编号' })
      return
    }
    try {
      const data = rulePreviewData(root, id)
      if (data === null) {
        sendJson(response, 404, { ok: false, error: '未找到规则：' + id })
        return
      }
      sendJson(response, 200, { ok: true, data })
    } catch (error) {
      console.error(`读取规则预览失败：${errorDetail(error)}`)
      sendJson(response, 500, { ok: false, error: '读取规则预览失败' })
    }
    return
  }
  if (pathname === '/api/refresh') {
    if (request.method === 'GET' || request.method === 'POST') {
      refreshResponse(response)
      return
    }
    sendJson(response, 405, { ok: false, error: 'Method Not Allowed' })
    return
  }
  if (pathname === '/favicon.ico') {
    response.writeHead(204)
    response.end()
    return
  }
  sendText(response, 404, 'Not Found')
}

try {
  const data = rescan()
  console.log(`repo-lint 预览服务已启动：http://${args.host}:${args.port}/`)
  console.log(`文件 ${data.files.length} 个，目录 ${data.dirsCount} 个，违规 ${data.violations.length} 处`)
} catch {
  console.error(`首次扫描失败：${lastError}`)
}

const server = createServer((request, response) => {
  try {
    handleRequest(request, response)
  } catch (error) {
    console.error(`请求处理失败：${errorDetail(error)}`)
    if (!response.headersSent) sendJson(response, 500, { ok: false, error: '服务器内部错误' })
    else response.end()
  }
})

server.on('error', (error) => {
  console.error(`服务启动失败：${error.message}`)
  process.exitCode = 1
})

server.listen(args.port, args.host, () => {
  console.log(`打开 http://${args.host}:${args.port}/；刷新页面或点击「重新扫描」会重新读取当前仓库`)
})
