/**
 * 规则负例：`R-HOST-CURRENT-VALUE`。
 *
 * @module scripts/rule-cases/r-host-current-value
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        "import { readConfigValues } from '@heavenzhen999/dsh-plugin-shared'\nexport const ruleCase = readConfigValues\n",
    },
  },
]
