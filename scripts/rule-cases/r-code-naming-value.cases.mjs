/**
 * 规则负例：`R-CODE-NAMING-VALUE`。
 *
 * @module scripts/rule-cases/r-code-naming-value
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': 'function bad_name() {\n  return 1\n}\nexport { bad_name }\n',
    },
  },
]
