/**
 * 条款范围字段的解析、校验与路径匹配。
 *
 * 范围字段的语法真源；`readStandardModel()` 与 `R-GOV-CLAUSE-SCOPE` 共用这里的解析，
 * 路径匹配由纯路径匹配库承担。`@域` 不参与路径匹配；只有 `@域` 的范围匹配不到任何文件。
 *
 * @module scripts/base/rules/scope
 */

import picomatch from 'picomatch'

/** 纯路径匹配库配置：匹配点开头路径，否定只由本模块的排除项语义处理。 */
const MATCH_OPTIONS = Object.freeze({ dot: true, nonegate: true })

/** 范围字段的固定前缀（全角冒号）。 */
export const SCOPE_PREFIX = '**范围**：'

/** 范围值的外层格式：一个或多个反引号包裹的项，以顿号分隔。 */
export const SCOPE_VALUE = /^`[^`]+`(?:、`[^`]+`)*$/

/** 允许的非文件域及其含义。 */
export const SCOPE_DOMAINS = Object.freeze({
  '@commit': '提交信息',
  '@pr': 'PR 描述与合并提交',
  '@runtime': '运行期配置与行为',
})

/** 允许的非文件域键列表。 */
export const ALLOWED_SCOPE_DOMAINS = Object.freeze(Object.keys(SCOPE_DOMAINS))

/** 一个范围 glob 是否是排除项；`!(...)` 是 extglob 正向模式，不算排除。 */
export function isNegatedGlob(glob) {
  return glob.startsWith('!') && !glob.startsWith('!(')
}

/** 拆掉范围 glob 的排除前缀；返回用于匹配的 pattern。 */
function globPattern(glob) {
  return isNegatedGlob(glob) ? glob.slice(1) : glob
}

/**
 * 校验一个 glob 的语法；通过返回 null，否则返回错误原因。
 *
 * 支持 extglob、字符类、花括号展开等 glob 语法；前导 `!` 表示排除项，`!(...)` 仍是 extglob。
 * 仓库相对路径约束仍由这里守住。
 *
 * @param {string} glob - 仓库根相对 glob。
 * @returns {string | null} 错误原因或 null。
 */
export function globIssue(glob) {
  if (glob === '') return 'glob 不能为空'
  const pattern = globPattern(glob)
  if (pattern === '') return '排除标记 `!` 后必须跟 glob'
  if (pattern.startsWith('/')) return 'glob 不得以 / 开头'
  if (pattern.endsWith('/')) return 'glob 不得以 / 结尾'
  if (pattern.includes('\\')) return 'glob 使用 POSIX 分隔符，不得写反斜杠'
  if (/\s/.test(pattern)) return 'glob 不得包含空白'
  if (pattern.includes('//')) return 'glob 不得出现空路径段'
  if (pattern.split('/').some((segment) => segment === '.' || segment === '..')) {
    return 'glob 不得包含 . 或 .. 路径段'
  }
  try {
    const regex = picomatch.makeRe(pattern, MATCH_OPTIONS)
    if (!(regex instanceof RegExp)) return `glob 无法解析：${pattern}`
  } catch (error) {
    return `glob 无法解析：${error instanceof Error ? error.message : String(error)}`
  }
  return null
}

/**
 * 校验一个范围项（glob 或已登记 @域）；通过返回 null，否则返回错误原因。
 *
 * @param {string} token - 反引号内的范围项。
 * @returns {string | null} 错误原因或 null。
 */
export function scopeTokenIssue(token) {
  if (token === '@' || (token.startsWith('@') && !token.startsWith('@('))) {
    return ALLOWED_SCOPE_DOMAINS.includes(token)
      ? null
      : `未登记的 @域 ${token}（只允许 ${ALLOWED_SCOPE_DOMAINS.join(' / ')}）`
  }
  return globIssue(token)
}

/** 范围字段解析失败：标准格式外一律抛错，检查规则据此转 violation。 */
export class ScopeParseError extends Error {
  constructor(message, issues = []) {
    super(message)
    this.name = 'ScopeParseError'
    this.issues = issues
  }
}

/**
 * 解析 `**范围**：` 后面的标准值；外层格式或任一范围项不合法直接抛错。
 *
 * @param {string} raw - 范围字段冒号后的原始值。
 * @returns {{ tokens: string[], globs: string[], domains: string[] }} 解析后的范围参数。
 */
export function parseScopeValue(raw) {
  if (typeof raw !== 'string' || !SCOPE_VALUE.test(raw)) {
    throw new ScopeParseError('范围值必须是一个或多个反引号包裹的 glob / @域，多项以顿号分隔')
  }
  const tokens = raw.split('、').map((wrapped) => wrapped.slice(1, -1))
  const globs = []
  const domains = []
  const issues = []
  for (const token of tokens) {
    const reason = scopeTokenIssue(token)
    if (reason !== null) {
      issues.push({ token, reason })
    } else if (ALLOWED_SCOPE_DOMAINS.includes(token)) {
      domains.push(token)
    } else {
      globs.push(token)
    }
  }
  if (issues.length > 0) {
    const detail = issues.map((issue) => `「${issue.token}」${issue.reason}`).join('；')
    throw new ScopeParseError(`范围项无效：${detail}`, issues)
  }
  return { tokens, globs, domains }
}

/** 已编译范围匹配器：键为 glob 列表，避免同一范围反复编译。 */
const COMPILED_SCOPE_CACHE = new Map()

/** 编译一个正向或排除 glob 的匹配函数。 */
function compileMatcher(glob) {
  return picomatch(globPattern(glob), MATCH_OPTIONS)
}

/**
 * 把已通过语法校验的单个 glob 编译成用于匹配仓库相对路径的正则。
 *
 * @param {string} glob - 仓库根相对 glob。
 * @returns {RegExp} 匹配正则。
 */
export function compileGlob(glob) {
  const regex = picomatch.makeRe(globPattern(glob), MATCH_OPTIONS)
  if (!(regex instanceof RegExp)) throw new Error(`glob 无法解析：${glob}`)
  return regex
}

/**
 * 把解析后的范围对象编译成可复用的文件匹配器；`@域` 不参与文件路径匹配。
 *
 * 正向 glob 取并集，前导 `!` 的排除项从并集中扣除；没有正向 glob 时匹配不到任何路径。
 *
 * @param {{ globs: string[] }} scope - `readStandardModel()` 解析出的结构化范围。
 * @returns {{ globs: string[], matches: (relPath: string) => boolean }} 匹配器。
 */
export function compileScope(scope) {
  const globs = [...scope.globs]
  const cacheKey = globs.join('\u0000')
  let compiled = COMPILED_SCOPE_CACHE.get(cacheKey)
  if (compiled === undefined) {
    const positives = []
    const negatives = []
    for (const glob of globs) {
      const matcher = compileMatcher(glob)
      if (isNegatedGlob(glob)) negatives.push(matcher)
      else positives.push(matcher)
    }
    compiled = { positives, negatives }
    COMPILED_SCOPE_CACHE.set(cacheKey, compiled)
  }
  return {
    globs,
    matches(relPath) {
      if (compiled.positives.length === 0) return false
      const normalized = relPath.replaceAll('\\', '/')
      if (!compiled.positives.some((matcher) => matcher(normalized))) return false
      return !compiled.negatives.some((matcher) => matcher(normalized))
    },
  }
}

/**
 * 判断单向路径是否命中结构化范围的任一 glob。
 *
 * @param {{ globs: string[] }} scope - 结构化范围。
 * @param {string} relPath - 仓库根相对 POSIX 路径。
 * @returns {boolean} 是否命中。
 */
export function scopeMatches(scope, relPath) {
  return compileScope(scope).matches(relPath)
}
