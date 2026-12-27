/**
 * 规则负例：`R-HOST-IO-HELPERS`。
 *
 * @module scripts/rule-cases/r-host-io-helpers
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/routes/rule-case.ts': 'export function ruleCase(res) {\n  res.writeHead(200)\n}\n',
    },
  },
]
