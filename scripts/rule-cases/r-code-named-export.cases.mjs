/**
 * 规则负例：`R-CODE-NAMED-EXPORT`。
 *
 * @module scripts/rule-cases/r-code-named-export
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': 'export default 1\n',
    },
  },
]
