/**
 * 规则负例：`R-CLIENT-SLOT-CONSTANTS`。
 *
 * @module scripts/rule-cases/r-client-slot-constants
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/behaviors/rule-case.ts': "export const slot = 'settings.plugin.item'\n",
    },
  },
]
