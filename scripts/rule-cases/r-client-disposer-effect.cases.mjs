/**
 * 规则负例：`R-CLIENT-DISPOSER-EFFECT`。
 *
 * @module scripts/rule-cases/r-client-disposer-effect
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/behaviors/rule-case.ts':
        'export function registerRuleCase(): () => void {\n  return () => {}\n}\n',
      'packages/dsh-rule-case/src/client/index.ts':
        "import { registerRuleCase } from './behaviors/rule-case'\nexport const name = 'dsh-rule-case'\nexport const inject = []\nexport function apply() {\n  registerRuleCase()\n}\n",
    },
  },
]
