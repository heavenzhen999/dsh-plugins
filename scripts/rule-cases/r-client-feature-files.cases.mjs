/**
 * 规则负例：`R-CLIENT-FEATURE-FILES`。
 *
 * @module scripts/rule-cases/r-client-feature-files
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        "export function RuleCase() {\n  slots.register('rule.case', () => null)\n  return <div />\n}\n",
    },
  },
]
