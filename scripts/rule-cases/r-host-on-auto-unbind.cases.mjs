/**
 * 规则负例：`R-HOST-ON-AUTO-UNBIND`。
 *
 * @module scripts/rule-cases/r-host-on-auto-unbind
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/behaviors/rule-case.ts':
        "export function apply(ctx) {\n  ctx.effect(() => {\n    ctx.on('ready', () => {})\n    return () => {}\n  })\n}\n",
    },
  },
]
