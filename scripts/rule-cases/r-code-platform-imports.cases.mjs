/**
 * 规则负例：`R-CODE-PLATFORM-IMPORTS`。
 *
 * @module scripts/rule-cases/r-code-platform-imports
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        "import { t } from '@deepseek-ai/dsh-client-locale'\nexport const ruleCase = t\n",
    },
  },
]
