/**
 * 规则名称：R-GOV-MANUAL-REVIEW · 人工判定复核字段与已知未复核清单
 *
 * 条款：
 * 判定条款的负例复验字段与已知未复核清单登记遵守以下规则：
 *
 * - 人工判定条款恰写一条 `**负例复验**` 字段，状态与格式按 `docs/规范维护.md` §1.4-4。
 * - 机械判定条款不写 `**负例复验**` 字段。
 * - 状态为未复核的人工判定条款恰登记一次在 `docs/规范维护.md` 的已知未复核清单，说明非空。
 * - 已知未复核清单条目无重复，且每条对应现存、人工判定、当前为未复核的条款。
 *
 * 范围：`docs/standards/*.md`、`!docs/standards/README.md`、`docs/规范维护.md`
 *
 * @module scripts/check/r-gov/r-gov-manual-review.mjs
 */

import { join } from 'node:path'
import { parseMarkdown } from '../../base/ast/markdown.mjs'
import { readStandardStructure } from '../../base/ast/standards.mjs'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-GOV-MANUAL-REVIEW'
const MAINTAIN_DOC = 'docs/规范维护.md'
const LIST_HEADING = '已知未复核的人工判定条款'
const REVIEWED = /^已复核——(\d{4}-\d{2}-\d{2})：(\S.*)$/
const UNREVIEWED = /^未复核——(\S.*)$/

function inlineText(node) {
  if (typeof node.value === 'string') return node.value
  return (node.children ?? []).map(inlineText).join('')
}

function cellText(node) {
  return inlineText(node).replaceAll('`', '').trim()
}

function isRealDate(text) {
  const [year, month, day] = text.split('-').map(Number)
  const date = new Date(Date.UTC(2000, 0, 1))
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function statusWordOf(value) {
  const stop = value.search(/[—（(：:\s]/)
  return stop === -1 ? value.slice(0, 20) : value.slice(0, stop)
}

function manualFieldIssue(rule) {
  const fields = rule.negativeFields
  if (fields.length === 0) {
    return { line: rule.line, message: '人工判定条款缺少「负例复验」字段：须恰写一条' }
  }
  if (fields.length > 1) {
    return {
      line: fields[1].line,
      message: `人工判定条款的「负例复验」字段重复出现 ${fields.length} 条：只允许一条`,
    }
  }
  const { line, value } = fields[0]
  if (value.startsWith('已复核')) {
    const match = REVIEWED.exec(value)
    if (match === null || match[2].trim() === '') {
      return {
        line,
        message: '「负例复验」已复核记录须写成「已复核——<YYYY-MM-DD>：<非空复核记录>」；当前格式或复核记录不合规',
      }
    }
    if (!isRealDate(match[1])) {
      return { line, message: `「负例复验」已复核日期不是真实日历日期：${match[1]}` }
    }
    return null
  }
  if (value.startsWith('未复核')) {
    if (!UNREVIEWED.test(value)) {
      return { line, message: '「负例复验」未复核记录须写成「未复核——<非空说明>」：当前说明为空或缺少分隔' }
    }
    return null
  }
  return {
    line,
    message: `「负例复验」状态词只能是「已复核」或「未复核」：当前为「${statusWordOf(value) || '空'}」`,
  }
}

function readKnownUnreviewedList() {
  const source = readText(join(REPO_ROOT, MAINTAIN_DOC)).replace(/\r\n/g, '\n')
  const children = parseMarkdown(source).children ?? []
  const headingIndex = children.findIndex(
    (node) => node.type === 'heading' && node.depth === 4 && inlineText(node).trim() === LIST_HEADING,
  )
  if (headingIndex === -1) return { error: `缺少小节「#### ${LIST_HEADING}」` }
  let table = null
  for (let index = headingIndex + 1; index < children.length; index += 1) {
    const node = children[index]
    if (node.type === 'heading' && node.depth <= 4) break
    if (node.type === 'table') {
      table = node
      break
    }
  }
  if (table === null) return { error: `小节「#### ${LIST_HEADING}」缺少第一张表格` }
  const rows = (table.children ?? []).filter((row) => row.type === 'tableRow')
  if (rows.length === 0) return { error: '已知未复核清单表格缺少表头' }
  const header = (rows[0].children ?? []).filter((cell) => cell.type === 'tableCell').map(cellText)
  if (header.length === 0 || !header[0].includes('条款')) {
    return { error: '已知未复核清单表头首列须为条款编号' }
  }
  const entries = rows.slice(1).map((row) => {
    const cells = (row.children ?? []).filter((cell) => cell.type === 'tableCell').map(cellText)
    return { id: cells[0] ?? '', line: row.position?.start?.line ?? 1 }
  })
  return { entries }
}

function run() {
  const rules = [...readStandardStructure().values()].map(({ rule }) => rule)
  const manualRules = rules.filter((rule) => rule.type === '人工')
  const mechanicalRules = rules.filter((rule) => rule.type === '机械')
  const unreviewedRules = []
  let manualReviewed = 0

  for (const rule of manualRules) {
    const single = rule.negativeFields.length === 1 ? rule.negativeFields[0] : undefined
    if (single !== undefined && single.value.startsWith('已复核')) {
      const match = REVIEWED.exec(single.value)
      if (match !== null && isRealDate(match[1])) manualReviewed += 1
    }
    if (single !== undefined && single.value.startsWith('未复核') && UNREVIEWED.test(single.value)) {
      unreviewedRules.push(rule)
    }
    const issue = manualFieldIssue(rule)
    if (issue !== null) addViolation(RULE_NAME, rule.file, issue.message, issue.line)
  }

  for (const rule of mechanicalRules) {
    if (rule.negativeFields.length > 0) {
      addViolation(RULE_NAME, rule.file, '机械判定条款不得写「负例复验」字段', rule.negativeFields[0].line)
    }
  }

  const list = readKnownUnreviewedList()
  if (list.error !== undefined) {
    addUnableToJudge(
      RULE_NAME,
      MAINTAIN_DOC,
      `判定无法执行：${list.error}；请在「${LIST_HEADING}」小节内写第一张表格并以「条款」为首列表头`,
      1,
    )
  } else {
    for (const rule of unreviewedRules) {
      if (!list.entries.some((entry) => entry.id === rule.id)) {
        addViolation(RULE_NAME, rule.file, `未复核的人工判定条款未登记在已知未复核清单中：${rule.id}`, rule.line)
      }
    }
    const seen = new Set()
    const ruleById = new Map(rules.map((rule) => [rule.id, rule]))
    for (const entry of list.entries) {
      const seenBefore = seen.has(entry.id)
      seen.add(entry.id)
      let message = null
      if (seenBefore) {
        message = `已知未复核清单条目重复登记：${entry.id}`
      } else {
        const rule = ruleById.get(entry.id)
        let reason = null
        if (rule === undefined) reason = '条款不存在'
        else if (rule.type !== '人工') reason = '非人工判定条款'
        else if (!unreviewedRules.some((item) => item.id === entry.id)) reason = '条款当前不是未复核状态'
        if (reason !== null) message = `已知未复核清单条目已过期：${entry.id}（${reason}）`
      }
      if (message !== null) addViolation(RULE_NAME, MAINTAIN_DOC, message, entry.line)
    }
  }

  return {
    manualRules: manualRules.length,
    manualReviewed,
    manualKnownUnreviewed: list.entries?.length ?? 0,
  }
}

export const name = RULE_NAME
export const check = { name, run }
