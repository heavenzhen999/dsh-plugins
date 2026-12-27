/**
 * 规则负例：`R-CODE-WORKSPACE-IMPORT`。
 *
 * @module scripts/rule-cases/r-code-workspace-import
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        "import { x } from '@heavenzhen999/dsh-cost-panel'\nexport const ruleCase = x\n",
    },
  },
]
