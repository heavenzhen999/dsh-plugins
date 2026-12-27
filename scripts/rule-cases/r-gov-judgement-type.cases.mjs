/**
 * 规则负例：`R-GOV-JUDGEMENT-TYPE`。
 *
 * @module scripts/rule-cases/r-gov-judgement-type
 */

export default [
  {
    append: {
      'docs/standards/10-规则治理与提交.md':
        '\n## R-GOV-RULE-CASE · 规则用例\n\n**条款**：规则用例。\n\n**范围**：`scripts/check/**/*.mjs`\n\n**判定方式**：人工复核。`pnpm check:gov` 无 `R-GOV-RULE-CASE` 报错；期望零违规。\n',
    },
  },
]
