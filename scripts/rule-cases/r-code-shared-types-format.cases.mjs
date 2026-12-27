/**
 * 规则负例：`R-CODE-SHARED-TYPES-FORMAT`。
 *
 * @module scripts/rule-cases/r-code-shared-types-format
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/types.ts': 'export const ruleCase = 1\n',
    },
  },
]
