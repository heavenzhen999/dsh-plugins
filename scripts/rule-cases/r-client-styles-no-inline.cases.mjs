/**
 * 规则负例：`R-CLIENT-STYLES-NO-INLINE`。
 *
 * @module scripts/rule-cases/r-client-styles-no-inline
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        "export function RuleCase() {\n  return <div style={{ color: 'red' }} />\n}\n",
    },
  },
]
