/**
 * 规则负例：`R-PKG-INJECT-CLIENT`。
 *
 * @module scripts/rule-cases/r-pkg-inject-client
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case","dsh":{"client":{}}}\n',
      'packages/dsh-rule-case/src/client/rule-case.ts':
        "import { t } from '@deepseek-ai/dsh-client-locale'\nexport const ruleCase = t\n",
    },
  },
]
