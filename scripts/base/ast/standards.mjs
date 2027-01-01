/**
 * 标准文档条款与登记表的 Markdown AST 解析模型。
 *
 * 从 mdast 读取条款标题、固定字段、作废标注与登记表；只做解析，不做判定、报告或退出。
 *
 * @module scripts/base/ast/standards
 *
 * 读取入口：
 * - `readStandardStructure()`：只解析结构，返回规则 + 文档原文，范围值仅保留 `scopeField` 原始值。
 * - `readStandardModel()`：在结构结果上严格解析范围；范围缺失或非法直接抛错。
 *
 * 数据结构（JSDoc 类型，供查看与引用）：
 *
 * @typedef {'机械' | '人工' | null} StandardRuleType 条款判定类型；null 表示缺失判定方式行或首句不合机械/人工二择一。
 * @typedef {'已复核' | '未复核' | '缺失'} StandardNegativeStatus 负例复验状态。
 * @typedef {Object} StandardNegativeField
 * @property {number} line 字段行号（1-based）。
 * @property {string} value 冒号后原文（去掉首尾空白）。
 * @typedef {Object} StandardJudgement
 * @property {number} line 判定方式行号（1-based）。
 * @property {string} text 判定方式行首句内容。
 * @typedef {Object} StandardRuleSection
 * @property {number} line 字段行号（1-based）。
 * @property {string[]} lines 固定前缀后的内容行；不含前缀本身。
 * @typedef {Object} StandardBlock
 * @property {string} id 条款编号。
 * @property {number} line 条款标题行号（1-based）。
 * @property {number} endLine 条款块结束行号（1-based，不含）。
 * @typedef {Object} StandardScopeField
 * @property {number} line `**范围**` 行号。
 * @property {string} raw 冒号后的原始值（未做语法解析）。
 * @typedef {Object} StandardScope
 * @property {number} line `**范围**` 行号。
 * @property {string} raw 冒号后的原始值。
 * @property {string[]} tokens 反引号项，保持原始顺序。
 * @property {string[]} globs 通过校验的 glob 项。
 * @property {string[]} domains 通过校验的 @域项。
 * @typedef {Object} StandardRuleBase
 * @property {string} id 条款编号。
 * @property {string} file 仓库根相对 POSIX 路径。
 * @property {number} line 条款标题行号。
 * @property {number} endLine 条款块结束行号（1-based，不含）。
 * @property {StandardRuleType} type 判定类型。
 * @property {boolean} hasJudgeLine 是否存在 `**判定方式**` 行。
 * @property {StandardNegativeStatus} negativeStatus 负例复验状态。
 * @property {StandardNegativeField[]} negativeFields 全部 `**负例复验**` 字段行（按正文顺序）；缺失为空数组。
 * @property {boolean} retired 是否带作废标注。
 * @property {StandardJudgement | null} judgement 判定方式首句，缺失为 null。
 * @property {Record<string, StandardRuleSection>} sections 固定前缀段落（首次出现）。
 * @typedef {Object} StandardStructureRule 结构解析规则：含 StandardRuleBase 全部字段 + scopeField。
 * @property {StandardScopeField | null} scopeField 首次出现的范围字段原始记录；缺失为 null。
 * @typedef {Object} StandardRule 严格解析规则：含 StandardRuleBase 全部字段 + scope。
 * @property {StandardScope} scope 严格解析后的范围。
 * @typedef {Object} StandardDocument
 * @property {string} file 仓库根相对路径。
 * @property {string} source 完整 Markdown 原文（统一 LF 换行）。
 * @property {string[]} lines 原文按 `\\n` 拆分的行（检查排版与报错使用）。
 * @property {string[]} maskedLines HTML 注释被抹成空白后的行（保持行号对齐）。
 * @property {ReadonlySet<number>} codeLines AST 判定为代码块的行号集合（1-based）。
 * @property {StandardBlock[]} blocks 文档内的条款块。
 * @typedef {Object} StandardStructureEntry
 * @property {StandardStructureRule} rule 条款结构数据（范围仅保留原始值）。
 * @property {StandardDocument} document 条款所在规范文档（含原文）。
 * @typedef {Object} StandardModelEntry
 * @property {StandardRule} rule 严格解析后的条款数据。
 * @property {StandardDocument} document 条款所在规范文档（含原文）。
 * @typedef {Map<string, StandardStructureEntry>} StandardStructure 规则编号 → { rule, document }；同文件多条规则共用同一 document。
 * @typedef {Map<string, StandardModelEntry>} StandardModel 规则编号 → { rule, document }；范围严格解析失败直接抛错。
 */

import { join } from 'node:path'
import { REPO_ROOT, readText, trackableFiles } from '../core/repo.mjs'
import { parseMarkdown } from './markdown.mjs'
import { parseScopeValue } from '../rules/scope.mjs'

/** 条款文件面：`docs/standards/` 下的 `[12]-*.md`。 */
const CLAUSE_FILE = /^docs\/standards\/(?!README\.md$)[^/]+\.md$/

/** 条款标题行：`## R-CODE-IMPORT-TYPE · 标题` 或 `## R-PKG-ENGINES-NODE · 标题`。 */
const CLAUSE_HEADING = /^## (R-[A-Z]+(?:-[A-Z0-9]+)+) · /

/** 条款块内的固定前缀行。 */
const PREFIX_LINE = /^\*\*(条款|范围|判定方式|负例复验|立据核查)\*\*[：:]\s*(.*)$/

/** 判定方式行，供 gov 检查复用同一份解析结果。 */
const JUDGEMENT_LINE = /^\*\*判定方式\*\*[：:]\s*(.*)$/

/** 条款之间的分隔线。 */
const SEPARATOR = /^---\s*$/

/** 深度优先遍历 mdast 节点。 */
function walkAst(node, visit) {
  visit(node)
  for (const child of node.children ?? []) walkAst(child, visit)
}

/** 取节点内的纯文本（供标题匹配等结构判断使用）。 */
function inlineText(node) {
  if (typeof node.value === 'string') return node.value
  return (node.children ?? []).map(inlineText).join('')
}

/** 按仓库根相对路径读取并解析 Markdown 文档。 */
function readMarkdownDocument(file) {
  const source = readText(join(REPO_ROOT, file)).replace(/\r\n/g, '\n')
  return { source, tree: parseMarkdown(source) }
}

/**
 * 把 AST 中 HTML 注释节点的内容抹成等长空白，保留行数；返回清理后的行数组。
 *
 * @param {string} source - 已统一换行的 Markdown 原文。
 * @param {import('mdast').Root} tree - Markdown AST 根节点。
 * @returns {string[]} 按行拆分的清理后文本。
 */
function commentMaskedLines(source, tree) {
  const ranges = []
  walkAst(tree, (node) => {
    if (node.type !== 'html' || !node.position) return
    const start = node.position.start.offset
    const end = node.position.end.offset
    if (typeof start !== 'number' || typeof end !== 'number') return
    const raw = source.slice(start, end)
    const re = /<!-->|<!--->|<!--[\s\S]*?(?:-->|$)/g
    for (const match of raw.matchAll(re)) {
      ranges.push({ start: start + match.index, end: start + match.index + match[0].length })
    }
  })
  ranges.sort((left, right) => left.start - right.start)
  let masked = ''
  let cursor = 0
  for (const range of ranges) {
    const start = Math.max(cursor, range.start)
    if (range.end <= start) continue
    masked += source.slice(cursor, start)
    masked += source.slice(start, range.end).replace(/[^\n]/g, ' ')
    cursor = range.end
  }
  masked += source.slice(cursor)
  return masked.split('\n')
}

/** 收集 AST 中代码块覆盖的行号（围栏行与内容行都计入）。 */
function codeLinesOf(tree) {
  const lines = new Set()
  walkAst(tree, (node) => {
    if (node.type !== 'code' || !node.position) return
    for (let line = node.position.start.line; line <= node.position.end.line; line += 1) lines.add(line)
  })
  return lines
}

/** 收集顶层二级标题：条款标题与其它分节标题。 */
function headingLinesOf(tree, lines) {
  const clauseAt = new Map()
  const otherHeadings = new Set()
  for (const node of tree.children ?? []) {
    if (node.type !== 'heading' || node.depth !== 2 || !node.position) continue
    const line = node.position.start.line
    const text = lines[line - 1] ?? ''
    if (!text.startsWith('## ')) continue
    const match = CLAUSE_HEADING.exec(text)
    if (match !== null) clauseAt.set(line, match[1])
    else otherHeadings.add(line)
  }
  return { clauseAt, otherHeadings }
}

/** 从条款块内定位固定段落，行内容按旧判据保留。 */
function locateSections(lines, codeLines, startLine, endLine) {
  const sections = {}
  let current = null
  for (let lineNumber = startLine; lineNumber < endLine; lineNumber += 1) {
    const text = lines[lineNumber - 1] ?? ''
    if (codeLines.has(lineNumber)) {
      if (current !== null) current.lines.push(text)
      continue
    }
    if (SEPARATOR.test(text)) {
      current = null
      continue
    }
    const match = PREFIX_LINE.exec(text)
    if (match !== null) {
      const name = match[1]
      if (!Object.hasOwn(sections, name)) {
        current = { line: lineNumber, lines: [match[2]] }
        sections[name] = current
      } else {
        current = null
      }
      continue
    }
    if (current !== null) current.lines.push(text)
  }
  return sections
}

/**
 * 作废标注行：`**状态：已作废**（原因：…；替代：…）`，形态真源见 `docs/规范维护.md` §2.6。
 *
 * 锚定行首：另起一行且行首是该标注即为作废——允许行首缩进与无序列表符（`-` / `*`），原因写进
 * 加粗内也认；有序列表符、blockquote、缺少加粗收尾等写法不按作废处理。
 *
 * 不并入 `PREFIX_LINE`：作废条目里它只出现一次，并入会让「同名前缀只取首次」的语义多一个成员；
 * 单独一条正则也避免把正文里同名的字面文本当成标记。
 */
const RETIRED_LINE = /^\s*(?:[-*]\s+)?\*\*状态[：:][ \t]*已作废(?=\*\*|[（(])[^\n]*\*\*/

/**
 * 把引述括注（`「…」`）与行内代码片段抹成**等长空格**：两者都不计入判定面，同时保住字符偏移——
 * 段级抹平换行后「归一化偏移 → 原行号」的映射不因剥引述而错位。跨行引述整段抹掉：引述不会因为被
 * 硬换行拆开就变成两处、更不会「半句在引述内」被判成真标注。
 *
 * 代码片段与 `stripHtmlComments()` 共用 `codeSpans()` 的配对规则（CommonMark：长度 N 的反引号串只能
 * 被下一个同为 N 的串收尾，找不到就是字面量）。两层各用一套口径时，同一行文本在注释层被当代码、
 * 在判定层被当正文，静默就从这条缝里出来。
 *
 * @param {string} text - 单行或已抹平的段文本。
 * @returns {string} 与入参等长的文本，引述与代码片段被空格替换。
 */
function maskQuoted(text) {
  const ranges = codeSpans(text)
  for (const match of text.matchAll(/「[\s\S]*?」/g)) {
    ranges.push({ start: match.index, end: match.index + match[0].length })
  }
  return maskRanges(text, ranges)
}

/**
 * 把给定区间抹成等长空格；区间允许交叠，按起点排序后合并。
 *
 * @param {string} text - 原文。
 * @param {Array<{ start: number, end: number }>} ranges - 需要抹掉的半开区间。
 * @returns {string} 与入参等长的掩码文本。
 */
function maskRanges(text, ranges) {
  if (ranges.length === 0) return text
  ranges.sort((left, right) => left.start - right.start)
  let masked = ''
  let cursor = 0
  for (const range of ranges) {
    if (range.start > cursor) masked += text.slice(cursor, range.start)
    const start = Math.max(cursor, range.start)
    if (range.end > start) {
      /** 换行必须原样保留：抹成空格会让掩码视图的行数少于原行数，逐行比对随即错位。 */
      masked += text.slice(start, range.end).replace(/[^\n]/g, ' ')
      cursor = range.end
    }
  }
  return masked + text.slice(cursor)
}

/**
 * 行内代码片段的区间：按 CommonMark 配对——长度 N 的反引号串只能由**下一个长度同为 N** 的串收尾；
 * 找不到收尾就按字面量处理（不产生区间）。
 *
 * 「找不到收尾按字面量」是关键：贪婪地一路吞到后文，会让一个孤立反引号把整份文件后面的 HTML 注释
 * 起点全抹掉，注释里的作废标注被当真、条款静默退出生效集合。
 *
 * @param {string} text - 单行或整段文本（代码片段可跨行）。
 * @returns {Array<{ start: number, end: number }>} 半开区间列表。
 */
function codeSpans(text) {
  const spans = []
  let cursor = 0
  while (cursor < text.length) {
    const start = text.indexOf('`', cursor)
    if (start === -1) break
    let runEnd = start
    while (text[runEnd] === '`') runEnd += 1
    const length = runEnd - start
    let close = -1
    let probe = runEnd
    while (probe < text.length) {
      const next = text.indexOf('`', probe)
      if (next === -1) break
      let nextEnd = next
      while (text[nextEnd] === '`') nextEnd += 1
      if (nextEnd - next === length) {
        close = nextEnd
        break
      }
      probe = nextEnd
    }
    if (close === -1) {
      cursor = runEnd
      continue
    }
    spans.push({ start, end: close })
    cursor = close
  }
  return spans
}

/**
 * 收集条款正文里的合法作废标注行号。
 *
 * 先把同一段内的硬换行抹平（空行分段），再按引述与行内代码掩码后的文本匹配 `RETIRED_LINE`；
 * 标注只认整行形态，跨行或写在引述/代码中的写法不按作废处理。
 *
 * @param {Array<{ text: string, line: number }>} body - 块的正文行。
 * @returns {number[]} 合法作废标注行号。
 */
function retiredAnnotations(body) {
  const annotations = []
  let run = []
  const flushRun = () => {
    if (run.length === 0) return
    const parts = run.map((line) => line.text.trimEnd())
    const lines = []
    let text = ''
    for (const [index, part] of parts.entries()) {
      lines.push({ start: text.length, line: run[index].line })
      text += part
    }
    const masked = maskQuoted(text)
    for (const [index, line] of lines.entries()) {
      const end = index + 1 < lines.length ? lines[index + 1].start : masked.length
      const slice = masked.slice(line.start, end)
      if (slice.trim() !== '' && RETIRED_LINE.test(slice)) annotations.push(line.line)
    }
    run = []
  }
  for (const line of body) {
    if (line.text.trim() === '') flushRun()
    else run.push(line)
  }
  flushRun()
  return annotations
}

/** 判定方式首句的两种合法形态。 */
const MECHANICAL = '机械判定。'
const MANUAL = '人工判定。'

/** 降级点登记表的列名，按列位：能力键 / 来源 / 代码位置 / spec 路径。 */
const DEGRADE_HEADER = ['能力键', '来源', '代码', 'spec']

/** 单元格纯文本：去掉 Markdown 反引号与首尾空白。 */
function cellText(text) {
  return text.replaceAll('`', '').trim()
}

/** 从 mdast 表格行取纯文本单元格内容。 */
function tableRowCells(row) {
  return (row.children ?? []).filter((cell) => cell.type === 'tableCell').map((cell) => inlineText(cell).trim())
}

/** 在给定节点集合中找表头按列位匹配的第一张表；找不到返回 null。 */
function findTable(nodes, header) {
  let result = null
  const visit = (node) => {
    if (result !== null) return
    if (node.type === 'table') {
      const rows = (node.children ?? []).filter((child) => child.type === 'tableRow').map((row) => tableRowCells(row))
      if (rows.length === 0) return
      const head = rows[0].map(cellText)
      if (head.length === header.length && header.every((name, index) => head[index].includes(name))) {
        result = rows.slice(1).filter((cells) => cells.length === header.length)
      }
      return
    }
    for (const child of node.children ?? []) visit(child)
  }
  for (const node of nodes) visit(node)
  return result
}

/** 收集块内某个固定前缀的全部出现项（保持正文顺序，值去掉首尾空白）。 */
function prefixFieldEntries(body, name) {
  const entries = []
  for (const { text, line } of body) {
    const match = PREFIX_LINE.exec(text)
    if (match !== null && match[1] === name) entries.push({ line, value: match[2].trim() })
  }
  return entries
}

/** 从块内取固定前缀行的首个内容；同名前缀只取首次出现。 */
function prefixFields(body) {
  const fields = new Map()
  for (const { text } of body) {
    const match = PREFIX_LINE.exec(text)
    if (match !== null && !fields.has(match[1])) fields.set(match[1], match[2])
  }
  return fields
}

/**
 * 把一份条款文件切成条款块：二级标题起，到下一个二级标题或文件末。
 * 标题/代码块/注释等 Markdown 结构由 AST 决定；正文按 AST 清理后的行保留原行号。
 */
function clauseBlocks(file, tree, lines, codeLines) {
  const { clauseAt, otherHeadings } = headingLinesOf(tree, lines)
  const headingLines = [...clauseAt.keys(), ...otherHeadings].sort((left, right) => left - right)
  const nextHeadingAfter = (line) => {
    const next = headingLines.find((candidate) => candidate > line)
    return next === undefined ? lines.length + 1 : next
  }
  const blocks = []
  let current = null

  const flush = (terminator) => {
    const annotations = retiredAnnotations(current.body)
    let cursor = current.body.length - 1
    while (cursor >= 0 && current.body[cursor].text.trim() === '') cursor -= 1
    const last = current.body[cursor]
    const tailAnnotated = last !== undefined && annotations.includes(last.line)
    current.retired =
      tailAnnotated && terminator === 'section'
        ? annotations.some((line) => line !== last.line)
        : annotations.length > 0
    current.sections = locateSections(lines, codeLines, current.line + 1, current.endLine)
    blocks.push(current)
    current = null
  }

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1
    const text = lines[index]
    if (codeLines.has(lineNumber)) continue
    const id = clauseAt.get(lineNumber)
    if (id !== undefined) {
      if (current !== null) flush('clause')
      current = {
        id,
        file,
        line: lineNumber,
        endLine: nextHeadingAfter(lineNumber),
        body: [],
        retired: false,
        sections: {},
      }
      continue
    }
    if (current === null) continue
    if (otherHeadings.has(lineNumber)) {
      flush('section')
      continue
    }
    current.body.push({ text, line: lineNumber })
  }
  if (current !== null) flush('eof')
  return { blocks }
}

/** 标准条款结构解析的进程缓存：规范文档在单次运行内不变。 */
let STANDARD_STRUCTURE_CACHE = null

/** 严格语义解析的进程缓存：范围字段缺失或非法时不缓存失败结果。 */
let STANDARD_MODEL_CACHE = null

/** 清空标准文档解析缓存，供长驻预览服务重新扫描时读取磁盘最新规范。 */
export function resetStandardCaches() {
  STANDARD_STRUCTURE_CACHE = null
  STANDARD_MODEL_CACHE = null
}

/**
 * 解析 `docs/standards/` 的 Markdown 结构，返回条款元数据与带原文的文档表。
 *
 * 只做结构解析，不解析范围值；范围字段只保留首次出现的原始行 `scopeField`，字段缺失时为 `null`。
 * 原文、屏蔽注释后的行、代码块行号与条款块范围都在每个条目的 `document` 中。数据结构见本文件顶部 typedef。
 *
 * @returns {StandardStructure} 规则编号 → `{ rule, document }` 的结构解析结果。
 */
export function readStandardStructure() {
  if (STANDARD_STRUCTURE_CACHE !== null) return STANDARD_STRUCTURE_CACHE
  const structure = new Map()
  const files = trackableFiles(join(REPO_ROOT, 'docs/standards'), (path) => CLAUSE_FILE.test(path))
  for (const file of files) {
    const { source, tree } = readMarkdownDocument(file)
    const lines = source.split('\n')
    const maskedLines = commentMaskedLines(source, tree)
    const codeLines = codeLinesOf(tree)
    const { blocks } = clauseBlocks(file, tree, maskedLines, codeLines)
    const document = {
      file,
      source,
      lines,
      maskedLines,
      codeLines,
      blocks: blocks.map(({ id, line, endLine }) => ({ id, line, endLine })),
    }
    for (const block of blocks) {
      const fields = prefixFields(block.body)
      const judgeLine = fields.get('判定方式')
      const negativeLine = fields.get('负例复验')
      const negativeFields = prefixFieldEntries(block.body, '负例复验')
      let type = null
      if (judgeLine !== undefined && judgeLine.startsWith(MECHANICAL)) type = '机械'
      if (judgeLine !== undefined && judgeLine.startsWith(MANUAL)) type = '人工'
      let negativeStatus = '缺失'
      if (negativeLine !== undefined) negativeStatus = negativeLine.startsWith('已复核') ? '已复核' : '未复核'
      let judgement = null
      for (const entry of block.body) {
        if (judgement === null) {
          const match = JUDGEMENT_LINE.exec(entry.text)
          if (match !== null) judgement = { text: match[1], line: entry.line }
        }
      }
      const scopeSection = block.sections['范围']
      const scopeField =
        scopeSection === undefined ? null : { line: scopeSection.line, raw: scopeSection.lines[0] ?? '' }
      const rule = {
        id: block.id,
        file,
        line: block.line,
        endLine: block.endLine,
        type,
        hasJudgeLine: judgeLine !== undefined,
        negativeStatus,
        negativeFields,
        retired: block.retired,
        judgement,
        scopeField,
        sections: block.sections,
      }
      if (structure.has(rule.id)) throw new Error(`条款编号重复：${rule.id}`)
      structure.set(rule.id, { rule, document })
    }
  }
  STANDARD_STRUCTURE_CACHE = structure
  return STANDARD_STRUCTURE_CACHE
}

/**
 * 解析全部标准条款并严格解析每条规则的范围字段；范围缺失或不符合标准格式直接抛错。
 *
 * 返回规则编号 → `{ rule, document }` 的严格语义结果，供规则脚本与预览读取。数据结构见本文件顶部 typedef。
 *
 * @returns {StandardModel} 严格解析结果。
 */
/**
 * 把一条机械条款的正文解析成统一的细则向量。
 *
 * 无列表时 `details` 只有一项（综述句本身）；有列表时 `summary` 不含列表项，`details` 逐项对应列表项，
 * 列表项去掉标记并保留原行号。供规则文件格式、细则数量对齐与后续报表共用。
 *
 * @param {StandardStructureRule} rule - 条款结构数据。
 * @returns {{ id: string, summary: string, details: Array<{ text: string, line: number }>, hasList: boolean }} 细则向量。
 */
export function clauseDetailVector(rule) {
  const section = rule.sections['条款']
  const lines = section?.lines ?? []
  const baseLine = section?.line ?? rule.line
  const summaryParts = []
  const details = []
  let hasList = false
  for (const [index, raw] of lines.entries()) {
    const text = raw.replace(/\s+/g, ' ').trim()
    if (text === '') continue
    const item = /^\s*(?:[-*+]|\d+\.)\s+(.+)$/.exec(raw)
    if (item !== null) {
      hasList = true
      details.push({ text: item[1].replace(/\s+/g, ' ').trim(), line: baseLine + index })
      continue
    }
    if (hasList) {
      details.push({ text, line: baseLine + index })
    } else {
      summaryParts.push(text)
    }
  }
  const summary = summaryParts.join(' ').trim()
  return {
    id: rule.id,
    summary,
    details: hasList ? details : summary === '' ? [] : [{ text: summary, line: baseLine }],
    hasList,
  }
}

export function readStandardModel() {
  if (STANDARD_MODEL_CACHE !== null) return STANDARD_MODEL_CACHE
  const structure = readStandardStructure()
  const model = new Map()
  for (const [id, { rule, document }] of structure) {
    if (rule.scopeField === null) {
      throw new Error(`规则 ${id} 缺少范围字段：${rule.file}:${rule.line}`)
    }
    let parsed
    try {
      parsed = parseScopeValue(rule.scopeField.raw)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      throw new Error(`规则 ${id} 的范围字段无效（${rule.file}:${rule.scopeField.line}）：${message}`)
    }
    const { scopeField, ...base } = rule
    model.set(id, {
      rule: { ...base, scope: { line: scopeField.line, raw: scopeField.raw, ...parsed } },
      document,
    })
  }
  STANDARD_MODEL_CACHE = model
  return STANDARD_MODEL_CACHE
}

/**
 * 解析能力降级文档的降级点登记表。
 *
 * @returns {Array<{ key: string, source: 'ctx-get' | 'other', code: string, spec: string }>}
 */
export function readDegradeRegistry() {
  const { tree } = readMarkdownDocument('docs/standards/05-测试与能力降级.md')
  const nodes = tree.children ?? []
  const start = nodes.findIndex(
    (node) => node.type === 'heading' && node.depth >= 2 && node.depth <= 4 && inlineText(node).includes('降级点登记'),
  )
  if (start === -1) return []
  let end = nodes.length
  for (let index = start + 1; index < nodes.length; index += 1) {
    const node = nodes[index]
    if (node.type === 'heading' && node.depth <= 2) {
      end = index
      break
    }
  }
  return (findTable(nodes.slice(start + 1, end), DEGRADE_HEADER) ?? []).map((cells) => {
    const sourceValue = cellText(cells[1])
    return {
      key: cellText(cells[0]),
      source: sourceValue.includes('ctx-get') ? 'ctx-get' : 'other',
      code: cellText(cells[2]),
      spec: cellText(cells[3]),
    }
  })
}
