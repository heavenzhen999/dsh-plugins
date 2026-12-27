/**
 * 规则负例：`R-CLIENT-INJECTED-API`。
 *
 * @module scripts/rule-cases/r-client-injected-api
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        "export function RuleCase() {\n  void fetch('/api/rule-case')\n  return <div />\n}\n",
    },
  },
]
