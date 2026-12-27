/**
 * 规则负例：`R-DOCS-TEXT-CURRENT`。
 *
 * @module scripts/rule-cases/r-docs-text-current
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': ['// P-', '03 说明\n', 'export const ruleCase = 1\n'].join(''),
    },
  },
]
