/**
 * 规则负例：`R-CODE-LAYER-DIRECTION`。
 *
 * @module scripts/rule-cases/r-code-layer-direction
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        "import { x } from '../host/behaviors/config'\nexport const ruleCase = x\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/host/rule-case.ts':
        "import { x } from '../client/index.ts'\nexport const ruleCase = x\n",
    },
  },
]
