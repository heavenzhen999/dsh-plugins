/**
 * 规则名称：R-GOV-RETIRED-ANNOTATION · 非条款二级标题不得承载无主作废标注
 *
 * 条款：
 * 非条款二级标题行内或紧邻上方出现完整的 `**状态：已作废**` 标注即属无主作废标注：规则门禁须报出文件与出错行，且不退休该标题之前的条款；条款条目内部的作废标注仍按既有条款作废语义处理。
 *
 * 范围：`docs/standards/*.md`、`!docs/standards/README.md`
 *
 * @module scripts/check/r-gov/r-gov-retired-annotation.mjs
 */

import { join } from 'node:path'
import { parseMarkdown } from '../../base/ast/markdown.mjs'
import { readText, REPO_ROOT, trackableFiles } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-GOV-RETIRED-ANNOTATION'

const CLAUSE_HEADING = /^## (R-[A-Z]+(?:-[A-Z0-9]+)+) · /
const RETIRED_ANNOTATION = /\*\*状态[：:][ \t]*已作废\*\*/

/** 抹掉 HTML 注释但保留换行与字符长度，避免注释里的标注参与判定。 */
function maskHtmlComments(source) {
  return source.replace(/<!--[\s\S]*?(?:-->|$)/g, (comment) => comment.replace(/[^\n]/g, ' '))
}

/** 抹掉给定区间，保留换行与字符长度，避免代码/引述中的字面标注参与判定。 */
function maskRanges(text, ranges) {
  if (ranges.length === 0) return text
  ranges.sort((left, right) => left.start - right.start)
  let masked = ''
  let cursor = 0
  for (const range of ranges) {
    if (range.start > cursor) masked += text.slice(cursor, range.start)
    const start = Math.max(cursor, range.start)
    if (range.end > start) {
      masked += text.slice(start, range.end).replace(/[^\n]/g, ' ')
      cursor = range.end
    }
  }
  return masked + text.slice(cursor)
}

/** CommonMark 行内代码片段：长度 N 的反引号串只能由下一个长度同为 N 的串收尾。 */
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

/** 按 CommonMark 段落抹掉行内代码与中文引述（可跨行），与标准作废识别口径一致。 */
function maskInlineSpans(source) {
  return source
    .split(/(\n[ \t]*\n)/)
    .map((chunk, index) => {
      if (index % 2 !== 0) return chunk
      const ranges = codeSpans(chunk)
      for (const match of chunk.matchAll(/「[\s\S]*?」/g)) {
        ranges.push({ start: match.index, end: match.index + match[0].length })
      }
      return maskRanges(chunk, ranges)
    })
    .join('')
}

function hasRetiredAnnotation(line) {
  return RETIRED_ANNOTATION.test(line)
}

function run() {
  const files = trackableFiles(
    join(REPO_ROOT, 'docs/standards'),
    (path) => path.startsWith('docs/standards/') && path.endsWith('.md') && path !== 'docs/standards/README.md',
  )
  const hits = []
  for (const file of files) {
    const original = readText(join(REPO_ROOT, file)).replace(/\r\n/g, '\n')
    const lines = maskInlineSpans(maskHtmlComments(original)).split('\n')
    const tree = parseMarkdown(original)
    for (const node of tree.children ?? []) {
      if (node.type !== 'heading' || node.depth !== 2 || node.position === undefined) continue
      const headingLine = node.position.start.line
      const headingText = lines[headingLine - 1] ?? ''
      if (!headingText.startsWith('## ') || CLAUSE_HEADING.test(headingText)) continue
      const title = headingText.slice(3).trim()
      if (hasRetiredAnnotation(headingText)) {
        hits.push({ file, line: headingLine, placement: '行内', title })
      }
      const aboveLine = headingLine - 1
      if (aboveLine >= 1 && hasRetiredAnnotation(lines[aboveLine - 1] ?? '')) {
        hits.push({ file, line: aboveLine, placement: '紧邻上方', title })
      }
    }
  }
  for (const hit of hits) {
    addViolation(
      RULE_NAME,
      hit.file,
      `非条款二级标题${hit.placement}出现无主作废标注（标题「${hit.title}」）：不退休该标题之前的条款`,
      hit.line,
    )
  }
}

export const name = RULE_NAME
export const check = { name, run }
