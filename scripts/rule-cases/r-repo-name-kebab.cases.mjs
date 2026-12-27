/**
 * 规则负例：`R-REPO-NAME-KEBAB`。
 *
 * @module scripts/rule-cases/r-repo-name-kebab
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/ruleCase.ts': 'export const ruleCase = 1\n',
    },
  },
]
