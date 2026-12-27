/**
 * 规则负例：`R-GOV-CLAUSE-CONCISE`。
 *
 * @module scripts/rule-cases/r-gov-clause-concise
 */

export default [
  {
    append: {
      'docs/standards/10-规则治理与提交.md':
        '\n## R-GOV-RULE-CASE · 规则用例\n\n**条款**：\n- 条款项。\n\n**范围**：`scripts/check/**/*.mjs`\n\n**判定方式**：机械判定。`pnpm check:gov` 无 `R-GOV-RULE-CASE` 报错；期望零违规。\n',
    },
  },
  {
    append: {
      'docs/standards/10-规则治理与提交.md':
        '\n## R-GOV-RULE-CASE · 规则用例\n\n**条款**：综述。\n\n- 条款项一。\n1. 条款项二。\n\n**范围**：`scripts/check/**/*.mjs`\n\n**判定方式**：机械判定。`pnpm check:gov` 无 `R-GOV-RULE-CASE` 报错；期望零违规。\n',
    },
  },
]
