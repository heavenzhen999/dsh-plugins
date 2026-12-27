/**
 * 规则负例：`R-DOCS-EXPORT-TSDOC`。
 *
 * @module scripts/rule-cases/r-docs-export-tsdoc
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': 'export const ruleCase = 1\n',
    },
  },
]
