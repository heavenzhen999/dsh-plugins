/**
 * 规则名称：R-GOV-JUDGEMENT-TYPE · 判定方式首句二择一
 *
 * 条款：
 * 每条条款的 `**判定方式**` 首句遵守以下规则：
 *
 * - 条款块至少解析出 1 条条款。
 * - 首段以 `机械判定。` 或 `人工判定。` 开头。
 *
 * 范围：`docs/standards/*.md`、`!docs/standards/README.md`
 *
 * @module scripts/check/r-gov/r-gov-judgement-type.mjs
 */

import { addViolation } from '../../base/core/violations.mjs'
import { readStandardStructure } from '../../base/ast/standards.mjs'

const RULE_NAME = 'R-GOV-JUDGEMENT-TYPE'

function run() {
  /** 承载条款：违规条款自己的编号放 `clause` 位，它放消息尾。 */

  /** 首句的两种合法形态，逐字比对。 */
  const LEGAL_SENTENCES = new Set(['机械判定。', '人工判定。'])
  /** 首句二择一之前的旧口径开头，按未加首句归入同一报错分支。 */
  const LEGACY_OPENERS = ['人工核验', '机械核验']
  /** 整块没有 `**判定方式**` 行的展示形态。 */
  const NO_JUDGE_LINE = '（缺「判定方式」行）'

  /** 取首段：到首个 `。` 为止；没有句号的整行也算首段。 */
  function firstSentence(text) {
    const end = text.indexOf('。')
    return end === -1 ? text : text.slice(0, end + 1)
  }

  /** 消息里展示的首段：旧口径词只展到词形，其余原样展示。 */
  function shownSentence(sentence) {
    const legacy = LEGACY_OPENERS.find((opener) => sentence.startsWith(opener))
    return legacy === undefined ? sentence : `${legacy}…`
  }

  const rules = [...readStandardStructure().values()].map(({ rule }) => rule)

  // 解析零结果即报错：首句判定对全部条款生效，零条不得当通过。
  if (rules.length === 0) {
    addViolation(RULE_NAME, 'docs/standards', '条款块解析到 0 条：无从判定判定方式首句')
  }

  for (const rule of rules) {
    const judge = rule.judgement
    const sentence = judge === null ? NO_JUDGE_LINE : firstSentence(judge.text)
    if (judge === null || !LEGAL_SENTENCES.has(sentence)) {
      addViolation(
        rule.id,
        rule.file,
        `判定方式未写类型首句：首段「${shownSentence(sentence)}」不是「机械判定。」或「人工判定。」（${RULE_NAME}）`,
        judge?.line ?? rule.line,
      )
    }
  }
  return { rules: rules.length }
}

export const name = RULE_NAME
export const check = { name, run }
