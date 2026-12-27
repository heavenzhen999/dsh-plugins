/**
 * 规则负例：`R-HOST-EFFECT-DISPOSER`。
 *
 * @module scripts/rule-cases/r-host-effect-disposer
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/behaviors/rule-case.ts':
        'export function apply(ctx) {\n  ctx.effect(() => {\n    ctx.webServer.register({})\n  })\n}\n',
    },
  },
]
