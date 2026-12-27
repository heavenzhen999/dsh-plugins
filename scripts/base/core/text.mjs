/**
 * 共享文本判定助手与计划期坐标形态（纯文本解析、注释剥离、导入记录）。
 *
 * 不读文件、不读环境、不落盘；供 oxlint 规则与规则组检查器共用。
 * 文件导入解析以本模块的 `parseImportRecords()` 为唯一实现，`scripts/base/core/repo.mjs` 的
 * `parseImports()` 只负责读文件后转调本函数。
 *
 * @module scripts/base/core/text
 */

/**
 * 正则字面量转义。
 *
 * @param {string} text - 原文。
 * @returns {string} 转义后的文本。
 */
export function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * 解析文本里的导入说明符（静态 import / export from / 侧效应 import / 动态 import 字面量）。
 *
 * 口径与 `scripts/base/core/repo.mjs` 的 `parseImports()` 一致，只是改为接收文本而非文件路径。
 *
 * @param {string} text - 文件原文。
 * @returns {Array<{ specifier: string, typeOnly: boolean, line: number }>} 说明符记录。
 */
export function parseImportRecords(text) {
  const out = []
  const lines = text.split('\n')
  const anchor = /^\s*(?:import(?![.\w])(?!\s*\()|export\s+(?:type\s+)?[{*])/
  const fromSpec = /\bfrom\s*['"]([^'"]+)['"]/
  const sideEffect = /^\s*import\s*['"]([^'"]+)['"]/
  const dynamic = /import\(\s*['"]([^'"]+)['"]\s*\)/g
  const closedOnAnchor = /[{*][^}]*\}\s*;?\s*$/
  const MAX_FOLD_LINES = 40
  lines.forEach((line, index) => {
    if (anchor.test(line)) {
      const typeOnly = /^\s*(?:import|export)\s+type\b/.test(line)
      const effect = sideEffect.exec(line)
      if (effect !== null) {
        out.push({ specifier: effect[1], typeOnly: false, line: index + 1 })
      } else {
        const inline = fromSpec.exec(line)
        if (inline !== null) {
          out.push({ specifier: inline[1], typeOnly, line: index + 1 })
        } else if (!closedOnAnchor.test(line)) {
          for (let offset = 1; offset <= MAX_FOLD_LINES && index + offset < lines.length; offset += 1) {
            const head = lines[index + offset]
            if (anchor.test(head)) break
            const folded = fromSpec.exec(head)
            if (folded !== null) {
              out.push({ specifier: folded[1], typeOnly, line: index + 1 })
              break
            }
          }
        }
      }
    }
    dynamic.lastIndex = 0
    let match
    while ((match = dynamic.exec(line)) !== null) {
      out.push({ specifier: match[1], typeOnly: false, line: index + 1 })
    }
  })
  return out
}

/**
 * 剥注释但保留行号（块注释替换为等量换行 + 空格，行注释整段删除）。
 *
 * @param {string} text - 文件全文。
 * @returns {string} 注释被抹掉、行数不变的文本。
 */
export function stripCommentsKeepingLines(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, '')).replace(/\/\/[^\n]*/g, '')
}

/**
 * 逐行剥掉注释（`//` 与块注释），行号与字符串保持不变。
 *
 * @param {string} text - 文件原文。
 * @returns {string[]} 与原文逐行对齐的代码行（注释位置留空）。
 */
export function codeLines(text) {
  const out = []
  let inBlock = false
  for (const raw of text.split('\n')) {
    let line = ''
    let quote = ''
    for (let index = 0; index < raw.length; index += 1) {
      const ch = raw[index]
      if (inBlock) {
        if (ch === '*' && raw[index + 1] === '/') {
          inBlock = false
          index += 1
        }
        continue
      }
      if (quote !== '') {
        line += ch
        if (ch === '\\') {
          if (index + 1 < raw.length) {
            line += raw[index + 1]
            index += 1
          }
          continue
        }
        if (ch === quote) quote = ''
        continue
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch
        line += ch
        continue
      }
      if (ch === '/' && raw[index + 1] === '/') break
      if (ch === '/' && raw[index + 1] === '*') {
        inBlock = true
        index += 1
        continue
      }
      line += ch
    }
    out.push(line)
  }
  return out
}

/**
 * 把字符串字面量段落去掉（保留引号与模板插值），用于判「代码里是否取用了某个标识符」。
 *
 * @param {string} line - 代码行。
 * @returns {string} 去掉字符串字面量段落的同一行。
 */
export function withoutStrings(line) {
  let out = ''
  const stack = [{ kind: 'code' }]
  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index]
    const top = stack[stack.length - 1]
    if (top.kind === 'string') {
      if (ch === '\\') index += 1
      else if (ch === top.quote) {
        stack.pop()
        out += ch
      }
      continue
    }
    if (top.kind === 'template') {
      if (ch === '\\') index += 1
      else if (ch === '`') {
        stack.pop()
        out += ch
      } else if (ch === '$' && line[index + 1] === '{') {
        stack.push({ kind: 'interpolation', depth: 0 })
        out += '${'
        index += 1
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      stack.push({ kind: 'string', quote: ch })
      out += ch
      continue
    }
    if (ch === '`') {
      stack.push({ kind: 'template' })
      out += ch
      continue
    }
    if (top.kind === 'interpolation') {
      if (ch === '{') top.depth += 1
      else if (ch === '}') {
        if (top.depth === 0) {
          stack.pop()
          out += ch
          continue
        }
        top.depth -= 1
      }
      out += ch
      continue
    }
    out += ch
  }
  return out
}

// ---------------------------------------------------------------------------
// 当前形态判定（R-DOCS-TEXT-CURRENT / R-DOCS-TEXT-CURRENT-DOCS）
// ---------------------------------------------------------------------------

/** 带文件序号或波次号的坐标形态：两位文件/模块/任务编号、P/TBD 前缀编号、波次字母、版本括号与裸节号。 */
export const PLAN_PATTERNS = [
  /\b模块\s?\d{2}\b/,
  /\b任务\s?\d{2}\b/,
  /\b波\s?[A-Z]\b/,
  /\bP-\d{2}\b/,
  /\bTBD-\d+\b/,
  /\b\d{2}\s?§\d/,
  /\bV\d{1,2}\b(?=\s*[）)]|\s*对照)/,
  /\bmodule\s?\d{2}\b/i,
  /\b\d{2}\s?md\b/,
]

/** 裸节号（规范中的 §3、§3.5 形态）。 */
const SECTION_REF = /§\s?\d/

/** 规范指认：同一行出现这些，`§` 指向的是本仓规范而不是计划产物。 */
const SPEC_POINTER = /(?:\.md|规范|标准|条款|门禁)/

/**
 * 标题前缀的验收项 / 决策项编号：`V1: `、`D3：`、`E7: `。
 *
 * 只认「一个大写字母 + 一到两位数字 + 冒号 + 空白」且落在文本开头，`UTF8:`、`HTTP2:` 这类
 * 多字母前缀不会命中。
 */
const ITEM_PREFIX = /^[A-Z]\d{1,2}[:：]\s/

/** 括号内的纯编号簇：单个或多个「大写字母 + 一到两位数字」编号，中间可用斜杠等分隔。 */
const ITEM_PAREN = /[（(]\s*[A-Z]\d{1,2}(?:\s*[/、·]\s*[A-Z]\d{1,2})*\s*[）)]/

/** 文本中出现即判违规的历史叙述形态。 */
export const HISTORY_PATTERNS = [
  /v\d+\.\d+\.\d+[^\n]{0,12}已(?:摘除|删除|移除|迁移|改名)/,
  /（\s*终审[^\n）]*更正\s*）/,
  /\b返工(?:后|时)?\b/,
  /\b已迁移(?:到|至)\b/,
]

/**
 * 判断一段文本是否含计划期坐标。
 *
 * 带序号的形态直接命中；裸 `§N` 只在同一行没有规范指认时才算坐标，
 * 因此指向 `docs/门禁规范.md` 的 `§3` 不会误报。
 *
 * @param {string} text - 注释正文、字符串字面量或文档行。
 * @returns {boolean} 命中任一形态即为真。
 */
export function hasPlanCoordinate(text) {
  if (PLAN_PATTERNS.some((pattern) => pattern.test(text))) {
    return true
  }
  if (ITEM_PAREN.test(text)) {
    return true
  }
  if (text.split('\n').some((line) => ITEM_PREFIX.test(line))) {
    return true
  }
  return text.split('\n').some((line) => SECTION_REF.test(line) && !SPEC_POINTER.test(line))
}

/**
 * 判断文本是否含非当前形态内容：变更史叙述或计划期坐标。
 *
 * @param {string} text - 注释正文、字符串字面量或文档行。
 * @returns {boolean} 命中任一形态即为真。
 */
export function hasNonCurrentText(text) {
  return HISTORY_PATTERNS.some((pattern) => pattern.test(text)) || hasPlanCoordinate(text)
}
