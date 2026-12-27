/**
 * 规则名称：R-GOV-RULE-CASE-FILE · 规则负例文件的契约
 *
 * 条款：
 * 规则负例文件的契约：
 *
 * - 第 … 个范例必须是对象
 * - 第 … 个范例出现不允许的字段「…」
 * - 第 … 个范例缺少 files 或 append
 * - 第 … 个范例的 files/append 必须是仓库根相对路径到字符串的映射
 * - 负例目录只允许 r-<条款编号>.cases.mjs（发现 …）
 * - 负例文件找不到同名规则文件：…
 * - 负例文件必须默认导出非空数组
 * - 规则缺少同名负例文件：…
 * - 负例文件没有可执行范例（…）
 * - 第 … 个范例未命中 …：…
 * - 规则缺少负例覆盖：…
 *
 * 范围：`scripts/rule-cases/*.mjs`、`scripts/check/** /*.mjs`、`scripts/oxlint-plugin-dsh/** /*.mjs`
 *
 * @module scripts/check/r-gov/r-gov-rule-case-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { createRequire } from 'node:module'
import { isAbsolute, join, dirname } from 'node:path'
import { REPO_ROOT, trackableFiles } from '../../base/core/repo.mjs'
import { isRuleFilePath, ruleIdOfPath } from '../../base/rules/rule-file.mjs'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'

const CASE_DIR = 'scripts/rule-cases'
const CASE_FILE = /^r-([a-z0-9-]+)\.cases\.mjs$/
const ALLOWED_FIELDS = new Set(['files', 'append'])
const require = createRequire(import.meta.url)

function ruleFileMap() {
  const files = new Map()
  const dirs = ['scripts/check', 'scripts/oxlint-plugin-dsh']
  for (const dir of dirs) {
    for (const path of trackableFiles(join(REPO_ROOT, dir), isRuleFilePath)) {
      const id = ruleIdOfPath(path)
      if (id !== null) files.set(id, path)
    }
  }
  return files
}

function validatePaths(entry) {
  if (entry === undefined) return true
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return false
  for (const [relPath, content] of Object.entries(entry)) {
    if (typeof content !== 'string') return false
    if (relPath === '' || isAbsolute(relPath) || relPath.includes('\\')) return false
    if (relPath.split('/').includes('..')) return false
  }
  return true
}

function carrierCommand(id, rulePath, filePaths) {
  if (rulePath.startsWith('scripts/oxlint-plugin-dsh/')) {
    return {
      command: join(REPO_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'oxlint.cmd' : 'oxlint'),
      args: ['--config', '.oxlintrc.json', '--format=unix', ...filePaths],
    }
  }
  const group = rulePath.split('/')[2].replace(/^r-/, '')
  return { command: process.execPath, args: [`scripts/check/r-${group}/index.mjs`, id] }
}

function saveFixture(entry) {
  const backups = new Map()
  const createdDirs = new Set()
  const writeFixtureFile = (relPath, content) => {
    const abs = join(REPO_ROOT, relPath)
    if (!backups.has(abs)) backups.set(abs, existsSync(abs) ? readFileSync(abs, 'utf8') : null)
    let dir = dirname(abs)
    while (!existsSync(dir) && dir.length > REPO_ROOT.length) {
      createdDirs.add(dir)
      dir = dirname(dir)
    }
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, content)
  }
  for (const [relPath, content] of Object.entries(entry.files ?? {})) writeFixtureFile(relPath, content)
  for (const [relPath, addition] of Object.entries(entry.append ?? {})) {
    const abs = join(REPO_ROOT, relPath)
    const original = backups.has(abs) ? backups.get(abs) : existsSync(abs) ? readFileSync(abs, 'utf8') : null
    writeFixtureFile(relPath, `${original ?? ''}${addition}`)
  }
  return { backups, createdDirs }
}

function restoreFixture({ backups, createdDirs }) {
  for (const [abs, content] of backups) {
    if (content === null) rmSync(abs, { force: true })
    else writeFileSync(abs, content)
  }
  const dirs = [...createdDirs].sort((left, right) => right.length - left.length)
  for (const dir of dirs) {
    try {
      rmdirSync(dir)
    } catch {
      // 目录非空（含其它并发产物）时保留，不递归删除。
    }
  }
}

function runExample(id, rulePath, entry) {
  const carrier = carrierCommand(id, rulePath, Object.keys(entry.files ?? {}))
  const fixture = saveFixture(entry)
  try {
    const result = spawnSync(carrier.command, carrier.args, {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, ...(id === RULE_NAME ? { DSH_RULE_CASES_NESTED: '1' } : {}) },
    })
    if (result.error !== undefined) return { ok: false, detail: `载体启动失败：${result.error.message}` }
    if (result.status === 0) return { ok: false, detail: '载体未报违规' }
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    if (!output.includes(id)) return { ok: false, detail: `输出未命中「${id}」：${output.trim().slice(0, 200)}` }
    return { ok: true }
  } finally {
    restoreFixture(fixture)
  }
}

const RULE_NAME = 'R-GOV-RULE-CASE-FILE'

function run(options) {
  const shard = options?.shard ?? { index: 1, total: 1 }
  const ruleFiles = ruleFileMap()
  const caseFiles = trackableFiles(join(REPO_ROOT, CASE_DIR), (path) => path.startsWith(`${CASE_DIR}/`)).sort()
  const seen = new Set()
  let filesInShard = 0
  for (const [fileIndex, path] of caseFiles.entries()) {
    const base = path.split('/').pop() ?? ''
    const match = CASE_FILE.exec(base)
    if (match === null) {
      addViolation(RULE_NAME, path, `负例目录只允许 r-<条款编号>.cases.mjs（发现 ${base}）`, 1)
      continue
    }
    const id = `R-${match[1].toUpperCase()}`
    const rulePath = ruleFiles.get(id)
    if (rulePath === undefined) {
      addViolation(RULE_NAME, path, `负例文件找不到同名规则文件：${id}`, 1)
      continue
    }
    seen.add(id)
    if (fileIndex % shard.total !== shard.index - 1) continue
    filesInShard += 1
    let mod
    try {
      mod = require(join(REPO_ROOT, path))
    } catch (error) {
      addUnableToJudge(
        RULE_NAME,
        path,
        `负例文件无法加载，判定无法执行：${error instanceof Error ? error.message : String(error)}`,
        1,
      )
      continue
    }
    if (!Array.isArray(mod.default) || mod.default.length === 0) {
      addViolation(RULE_NAME, path, '负例文件必须默认导出非空数组', 1)
      addViolation(RULE_NAME, path, `负例文件没有可执行范例（${id}）`, 1)
      continue
    }
    const nested = process.env.DSH_RULE_CASES_NESTED === '1'
    for (const [index, entry] of mod.default.entries()) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
        addViolation(RULE_NAME, path, `第 ${index + 1} 个范例必须是对象`, 1)
        continue
      }
      const badKey = Object.keys(entry).find((key) => !ALLOWED_FIELDS.has(key))
      if (badKey !== undefined) {
        addViolation(RULE_NAME, path, `第 ${index + 1} 个范例出现不允许的字段「${badKey}」`, 1)
      } else if (entry.files === undefined && entry.append === undefined) {
        addViolation(RULE_NAME, path, `第 ${index + 1} 个范例缺少 files 或 append`, 1)
      } else if (!validatePaths(entry.files) || !validatePaths(entry.append)) {
        addViolation(RULE_NAME, path, `第 ${index + 1} 个范例的 files/append 必须是仓库根相对路径到字符串的映射`, 1)
      }
      if (nested) continue
      const result = runExample(id, rulePath, entry)
      if (!result.ok) {
        addViolation(RULE_NAME, path, `第 ${index + 1} 个范例未命中 ${id}：${result.detail}`, 1)
      }
    }
  }
  for (const [id, ruleFile] of ruleFiles) {
    if (seen.has(id)) continue
    addViolation(RULE_NAME, ruleFile, `规则缺少同名负例文件：${id}`, 1)
  }
  for (const [id, rulePath] of ruleFiles) {
    if (seen.has(id)) continue
    addViolation(RULE_NAME, rulePath, `规则缺少负例覆盖：${id}`, 1)
  }
  return {
    ruleCasesFiles: filesInShard,
    ...(shard.total > 1 ? { ruleCasesShard: `${shard.index}/${shard.total}` } : {}),
  }
}

export const name = RULE_NAME
export const check = { name, run }
