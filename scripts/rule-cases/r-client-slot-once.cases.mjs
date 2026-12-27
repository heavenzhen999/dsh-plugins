/**
 * 规则负例：`R-CLIENT-SLOT-ONCE`。
 *
 * @module scripts/rule-cases/r-client-slot-once
 */

export default [
  {
    files: {
      'packages/dsh-figma-mcp/src/client/orphan-slot-fixture.ts':
        "export function registerOrphan(ctx: { slots: { inject(name: string): void } }): void {\n  ctx.slots.inject('settings.plugin.item')\n}\n",
    },
  },
]
