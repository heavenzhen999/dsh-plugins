/**
 * 规则名称：R-GOV-CLAUSE-CONCISE · 机械条款正文与判定方式保持精简
 *
 * 条款：
 * 机械条款写法：
 *
 * - 不得附 `**负例复验**`。
 * - 正文不写示例、历史或实施意见。
 * - `**判定方式**` 只能单行短句。
 * - `**判定方式**` 不超过 160 字。
 * - `**判定方式**` 必须写规则编号。
 * - `**判定方式**` 以「期望零违规。」结尾。
 * - `**判定方式**` 写执行载体。
 * - `**判定方式**` 不含编号子项。
 * - 列表前必须有一句综述。
 * - 列表只允许扁平无序项（`- ` 开头）。
 *
 * 范围：`docs/standards/*.md`、`!docs/standards/README.md`
 *
 * @module scripts/check/r-gov/r-gov-clause-concise.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { readStandardStructure } from '../../base/ast/standards.mjs'

const RULE_NAME = 'R-GOV-CLAUSE-CONCISE'

function run() {
  const JUDGEMENT_LIMIT = 160
  const FORBIDDEN =
    /(违规示例|合规示例|已复核|切片|修订|\d{4}-\d{2}-\d{2}|迁移自旧条款|原条款全文见归档|建议|为了|防止)/
  const CARRIER_COMMAND = /pnpm (?:lint|check:[a-z0-9:-]+|typecheck|test)|commitlint|\.githooks\/pre-commit/
  const NUMBERED_SUBITEM = /[①②③④⑤⑥⑦⑧⑨⑩]/
  const LIST_LINE = /^\s*(?:[-*]|\d+\.)\s+/

  function normalized(text) {
    return text.replace(/\r/g, '').replace(/\s+/g, ' ').trim()
  }

  const rules = [...readStandardStructure().values()].map(({ rule }) => rule)

  for (const rule of rules) {
    if (rule.type !== '机械') continue
    const sections = rule.sections
    // 机械判据不得附带负例复验段。
    if (Object.hasOwn(sections, '负例复验')) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定条款不得写「负例复验」：校验记录放检查脚本或检查规则头部（${RULE_NAME}）`,
        sections['负例复验'].line,
      )
    }
    const clauseSection = sections['条款']
    if (clauseSection !== undefined) {
      const body = normalized(clauseSection.lines.join('\n'))
      const forbidden = FORBIDDEN.exec(body)
      if (forbidden !== null) {
        addViolation(
          rule.id,
          rule.file,
          `条款正文含非规范性内容「${forbidden[1]}」：删除示例、历史、迁移说明与建议（${RULE_NAME}）`,
          clauseSection.line,
        )
      }
      const listStart = clauseSection.lines.findIndex((line) => LIST_LINE.test(line))
      if (listStart !== -1) {
        const summary = normalized(clauseSection.lines.slice(0, listStart).join('\n'))
        if (summary === '') {
          addViolation(rule.id, rule.file, `条款列表前必须有一句综述（${RULE_NAME}）`, clauseSection.line)
        }
        const invalid = clauseSection.lines
          .slice(listStart)
          .map((line) => line.trim())
          .find((line) => line !== '' && !/^- \S/.test(line))
        if (invalid !== undefined) {
          addViolation(
            rule.id,
            rule.file,
            `条款列表只允许扁平无序项（- 开头，禁止嵌套与编号子项）：${invalid.slice(0, 40)}（${RULE_NAME}）`,
            clauseSection.line,
          )
        }
      }
    }
    const judgementSection = sections['判定方式']
    if (judgementSection === undefined) continue
    const raw = judgementSection.lines.join('\n').trim()
    const hasNewline = raw.includes('\n')
    const body = normalized(raw)
    const length = [...body].length
    if (hasNewline || body.split('\n').some((line) => LIST_LINE.test(line))) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定的「判定方式」只能是单行短句：删去换行与子项列表（${RULE_NAME}）`,
        judgementSection.line,
      )
    }
    if (length > JUDGEMENT_LIMIT) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定的「判定方式」${length} 字，超过上限 ${JUDGEMENT_LIMIT} 字：只保留载体、规则编号与期望值（${RULE_NAME}）`,
        judgementSection.line,
      )
    }
    if (!body.includes(rule.id)) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定的「判定方式」未写规则编号 ${rule.id}（${RULE_NAME}）`,
        judgementSection.line,
      )
    }
    if (!body.endsWith('期望零违规。')) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定的「判定方式」必须以「期望零违规。」结尾（${RULE_NAME}）`,
        judgementSection.line,
      )
    }
    if (!CARRIER_COMMAND.test(body)) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定的「判定方式」未写执行载体（pnpm lint / check:* / commitlint 等）（${RULE_NAME}）`,
        judgementSection.line,
      )
    }
    if (NUMBERED_SUBITEM.test(body)) {
      addViolation(
        rule.id,
        rule.file,
        `机械判定的「判定方式」含编号子项：删去子项，细节放检查规则头部（${RULE_NAME}）`,
        judgementSection.line,
      )
    }
  }
  return { rules: rules.length }
}

export const name = RULE_NAME
export const check = { name, run }
