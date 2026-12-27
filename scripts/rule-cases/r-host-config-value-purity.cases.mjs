/**
 * 规则负例：`R-HOST-CONFIG-VALUE-PURITY`。
 *
 * @module scripts/rule-cases/r-host-config-value-purity
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        "import { Schema } from '@deepseek-ai/schemastery'\nexport const ruleCase = Schema\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/host/index.ts':
        "export function apply() {}\nexport { Config } from './wrong/config.ts'\n",
    },
  },
]
