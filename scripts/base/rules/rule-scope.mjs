/**
 * 按规则编号读取文档中的范围，并枚举命中的可入库文件。
 *
 * 文档是范围真源；规则脚本用 `scopeOf(ruleId)` 取结构化范围，或用 `scopedFiles(ruleId)`
 * 取仓库根相对的候选文件列表；范围解析失败由 `readStandardModel()` 直接抛错。
 *
 * `scopedFiles()` 的结果按范围 glob 分文件缓存在本地 `node_modules/.cache/dsh-scope/`：
 * 每个缓存文件绑定工作区根、范围 glob 列表、全部可入库文件路径的排序哈希与保存时间；
 * 工作区变化、路径集合变化、缓存版本变化或超过 TTL 时重新计算。
 *
 * @module scripts/base/rules/rule-scope
 */

import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readStandardModel } from '../ast/standards.mjs'
import { REPO_ROOT, trackableFiles } from '../core/repo.mjs'
import { compileScope } from './scope.mjs'

/** 本地缓存版本；范围匹配语义变化时递增，旧缓存自动失效。 */
const SCOPE_CACHE_VERSION = 1

/** 本地缓存有效期：4 小时。 */
const SCOPE_CACHE_TTL_MS = 4 * 60 * 60 * 1000

/** 本地缓存目录（位于被忽略的 node_modules 下，不入库）；每个范围一个文件。 */
const SCOPE_CACHE_DIR = join(REPO_ROOT, 'node_modules', '.cache', 'dsh-scope')

/** 当前进程内文件集合哈希的记忆；键为工作区根。 */
const FILE_SET_HASH_CACHE = new Map()

/**
 * 读取一条规则的结构化范围；编号不存在时返回 null，范围缺失或非法时 `readStandardModel()` 抛错。
 *
 * @param {string} ruleId - 规则编号（如 `R-CODE-IMPORT-TYPE`）。
 * @returns {{ line: number, raw: string, tokens: string[], globs: string[], domains: string[] } | null} 结构化范围。
 */
export function scopeOf(ruleId) {
  return readStandardModel().get(ruleId)?.rule.scope ?? null
}

/**
 * 枚举命中一条规则范围的可入库文件（仓库根相对 POSIX 路径，按路径升序）。
 *
 * 只适用于文件扫描型规则；存在性 / 布局规则需要按包结构推导期望路径，过程域规则使用 @域，均不走本函数。
 *
 * @param {string} ruleId - 规则编号。
 * @returns {string[]} 命中的仓库根相对文件路径。
 */
export function scopedFiles(ruleId) {
  const scope = scopeOf(ruleId)
  if (scope === null) throw new Error(`缺少规则范围：${ruleId}`)
  if (scope.globs.length === 0) return []
  const allFiles = trackableFiles(REPO_ROOT)
  const fileSetHash = fileSetHashOf(allFiles)
  const cachePath = scopeCachePath(scope.globs)
  const cached = readScopeCache(cachePath, scope.globs, fileSetHash)
  if (cached !== null) return cached
  const matcher = compileScope(scope)
  const matched = allFiles.filter((path) => matcher.matches(path))
  writeScopeCache(cachePath, {
    version: SCOPE_CACHE_VERSION,
    workspace: REPO_ROOT,
    globs: [...scope.globs],
    fileSetHash,
    savedAt: Date.now(),
    files: matched,
  })
  return matched
}

/** 读取单范围缓存；文件缺失、损坏、过期或工作区/文件面不匹配时返回 null。 */
function readScopeCache(path, globs, fileSetHash) {
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      parsed.version !== SCOPE_CACHE_VERSION ||
      parsed.workspace !== REPO_ROOT ||
      parsed.fileSetHash !== fileSetHash ||
      !Array.isArray(parsed.globs) ||
      parsed.globs.join('\u0000') !== globs.join('\u0000') ||
      typeof parsed.savedAt !== 'number' ||
      !Number.isFinite(parsed.savedAt) ||
      !Array.isArray(parsed.files) ||
      !parsed.files.every((file) => typeof file === 'string')
    ) {
      return null
    }
    const now = Date.now()
    if (now < parsed.savedAt || now - parsed.savedAt > SCOPE_CACHE_TTL_MS) return null
    return [...parsed.files]
  } catch {
    return null
  }
}

/** 原子写回单范围缓存；写入失败不阻断检查结果。 */
function writeScopeCache(path, entry) {
  try {
    mkdirSync(SCOPE_CACHE_DIR, { recursive: true })
    const temporary = `${path}.${process.pid}.tmp`
    writeFileSync(temporary, JSON.stringify(entry))
    renameSync(temporary, path)
  } catch {
    // 缓存是加速层；不可写、磁盘满或并发 rename 失败时保持本次计算结果。
  }
}

/** 范围缓存文件路径：工作区根 + glob 列表的哈希，每个范围独立文件。 */
function scopeCachePath(globs) {
  const key = createHash('sha256')
    .update(`${REPO_ROOT}\u0000${globs.join('\u0000')}`)
    .digest('hex')
  return join(SCOPE_CACHE_DIR, `${key}.json`)
}

/** 全部可入库文件路径的排序哈希；同一进程内文件面稳定，按工作区记忆。 */
function fileSetHashOf(files) {
  const cached = FILE_SET_HASH_CACHE.get(REPO_ROOT)
  if (cached !== undefined) return cached
  const hash = createHash('sha256')
  for (const path of [...files].sort()) {
    hash.update(path)
    hash.update('\u0000')
  }
  const digest = hash.digest('hex')
  FILE_SET_HASH_CACHE.set(REPO_ROOT, digest)
  return digest
}
