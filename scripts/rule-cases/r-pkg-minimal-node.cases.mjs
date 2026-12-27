/**
 * 规则负例：`R-PKG-MINIMAL-NODE`。
 *
 * @module scripts/rule-cases/r-pkg-minimal-node
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/rule-case.ts': 'export const ruleCase = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json':
        '{"name":"@heavenzhen999/dsh-rule-case","dsh":{"client":{"platform":"web"}}}\n',
    },
  },
]
