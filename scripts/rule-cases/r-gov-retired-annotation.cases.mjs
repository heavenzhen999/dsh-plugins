/**
 * 规则负例：`R-GOV-RETIRED-ANNOTATION`。
 *
 * @module scripts/rule-cases/r-gov-retired-annotation
 */

export default [
  {
    files: {
      'docs/standards/99-rule-case.md': '## 附注 **状态：已作废**（原因：规则负例；替代：无）\n',
    },
  },
  {
    files: {
      'docs/standards/99-rule-case.md': '**状态：已作废**（原因：规则负例；替代：无）\n## 附注\n',
    },
  },
]
