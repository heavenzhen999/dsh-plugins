/**
 * 规则名称：R-GOV-CLAUSE-SCOPE · 每条条款必带单行范围字段：glob 与 @域格式固定
 *
 * 条款：
 * 每条条款的 `**范围**` 字段遵守以下规则：
 *
 * - 条款块至少解析出 1 条条款。
 * - 必带一行 `**范围**`。
 * - `**范围**` 只出现一次。
 * - `**范围**` 位于条款与判定方式之间。
 * - 写作单行 `**范围**：…`，不改前缀、不换行。
 * - 独立成行，前后各留一行空白。
 * - 值为反引号包裹的 glob 或 `@域`，多项以顿号分隔。
 * - 范围值必须是合法 glob / `@域`。
 * - 范围项格式必须合法。
 *
 * 范围：`docs/standards/*.md`、`!docs/standards/README.md`
 *
 * 检查细则：
 * - glob 支持 extglob、字符类、花括号展开与前导 `!` 排除项。
 * - 正向 glob 取并集，前导 `!` 排除项从并集中扣除；没有正向 glob 时匹配不到任何路径；`@域` 不参与文件路径匹配。
 * - `!(...)` 按 extglob 解析；`!` 后必须跟 glob。仍禁止空白、反斜杠、绝对路径、`.` / `..` 路径段与空路径段。
 *
 * @module scripts/check/r-gov/r-gov-clause-scope.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { readStandardStructure } from '../../base/ast/standards.mjs'
import { parseScopeValue, ScopeParseError, SCOPE_PREFIX, SCOPE_VALUE } from '../../base/rules/scope.mjs'

const RULE_NAME = 'R-GOV-CLAUSE-SCOPE'

const CLAUSE_LINE = /^\*\*条款\*\*[：:]/
const JUDGEMENT_LINE = /^\*\*判定方式\*\*[：:]/
const SCOPE_LINE = /^\*\*范围\*\*/

function run() {
  const entries = [...readStandardStructure().values()]
  if (entries.length === 0) {
    addViolation(RULE_NAME, 'docs/standards', '条款块解析到 0 条：无从判定范围字段')
  }

  for (const { rule, document } of entries) {
    const lines = document.lines
    const end = rule.endLine
    const clauseLine = []
    const judgementLine = []
    const scopeLines = []
    for (let line = rule.line + 1; line < end; line += 1) {
      const text = lines[line - 1]
      if (CLAUSE_LINE.test(text)) clauseLine.push(line)
      if (JUDGEMENT_LINE.test(text)) judgementLine.push(line)
      if (SCOPE_LINE.test(text)) scopeLines.push(line)
    }
    if (scopeLines.length === 0) {
      addViolation(
        RULE_NAME,
        rule.file,
        `缺「范围」字段：须在条款与判定方式之间写一行「${SCOPE_PREFIX}…」（${RULE_NAME}）`,
        rule.line,
      )
      continue
    }
    if (scopeLines.length > 1) {
      addViolation(
        RULE_NAME,
        rule.file,
        `「范围」字段出现 ${scopeLines.length} 次，只允许一行（${RULE_NAME}）`,
        scopeLines[1],
      )
      continue
    }
    const scopeLine = scopeLines[0]
    const scopeText = lines[scopeLine - 1]
    if (
      clauseLine.length === 0 ||
      judgementLine.length === 0 ||
      scopeLine <= clauseLine[0] ||
      scopeLine >= judgementLine[0]
    ) {
      addViolation(RULE_NAME, rule.file, `「范围」字段必须位于「条款」与「判定方式」之间（${RULE_NAME}）`, scopeLine)
      continue
    }
    if (!scopeText.startsWith(SCOPE_PREFIX)) {
      addViolation(
        RULE_NAME,
        rule.file,
        `「范围」字段必须写作单行「${SCOPE_PREFIX}…」，不得改写前缀或换行（${RULE_NAME}）`,
        scopeLine,
      )
      continue
    }
    if ((lines[scopeLine - 2] ?? '').trim() !== '' || (lines[scopeLine] ?? '').trim() !== '') {
      addViolation(RULE_NAME, rule.file, `「范围」字段必须独立成行，前后各留一行空白（${RULE_NAME}）`, scopeLine)
      continue
    }
    const value = scopeText.slice(SCOPE_PREFIX.length)
    if (value !== value.trim() || !SCOPE_VALUE.test(value)) {
      addViolation(
        RULE_NAME,
        rule.file,
        '「范围」值必须是一个或多个反引号包裹的 glob / @域，多项以顿号分隔，不得夹带说明文字或空格（' +
          RULE_NAME +
          '）',
        scopeLine,
      )
      continue
    }
    try {
      parseScopeValue(value)
    } catch (error) {
      if (!(error instanceof ScopeParseError)) throw error
      if (error.issues.length === 0) {
        addViolation(RULE_NAME, rule.file, `范围字段值无效：${error.message}（${RULE_NAME}）`, scopeLine)
      } else {
        for (const issue of error.issues) {
          addViolation(RULE_NAME, rule.file, `范围项「${issue.token}」无效：${issue.reason}（${RULE_NAME}）`, scopeLine)
        }
      }
    }
  }
  return { rules: entries.length }
}

export const name = RULE_NAME
export const check = { name, run }
