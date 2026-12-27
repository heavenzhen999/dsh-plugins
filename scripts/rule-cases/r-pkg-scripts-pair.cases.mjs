/**
 * 规则负例：`R-PKG-SCRIPTS-PAIR`。
 *
 * @module scripts/rule-cases/r-pkg-scripts-pair
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/scripts/rule-case.d.mts': 'export type RuleCase = string\n',
    },
  },
]
