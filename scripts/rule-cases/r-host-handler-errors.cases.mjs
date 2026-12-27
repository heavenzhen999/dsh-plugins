/**
 * 规则负例：`R-HOST-HANDLER-ERRORS`。
 *
 * @module scripts/rule-cases/r-host-handler-errors
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/routes/rule-case.ts': "export function ruleCase() {\n  throw new Error('x')\n}\n",
    },
  },
]
