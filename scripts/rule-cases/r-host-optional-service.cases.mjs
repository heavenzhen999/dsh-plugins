/**
 * 规则负例：`R-HOST-OPTIONAL-SERVICE`。
 *
 * @module scripts/rule-cases/r-host-optional-service
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/behaviors/rule-case.ts':
        "export function apply(ctx) {\n  ctx.get('ruleCase').run()\n}\n",
    },
  },
]
