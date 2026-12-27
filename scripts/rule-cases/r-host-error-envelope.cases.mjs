/**
 * 规则负例：`R-HOST-ERROR-ENVELOPE`。
 *
 * @module scripts/rule-cases/r-host-error-envelope
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/routes/rule-case.ts':
        "export function ruleCase(res) {\n  writeJson(res, 500, { message: 'x' })\n}\n",
    },
  },
]
