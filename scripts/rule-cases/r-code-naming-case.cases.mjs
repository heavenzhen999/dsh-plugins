/**
 * 规则负例：`R-CODE-NAMING-CASE`。
 *
 * @module scripts/rule-cases/r-code-naming-case
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': 'type bad_type = string\nexport type RuleCase = bad_type\n',
    },
  },
]
