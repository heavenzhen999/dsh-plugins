/**
 * 规则负例：`R-CLIENT-ONE-COMPONENT`。
 *
 * @module scripts/rule-cases/r-client-one-component
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        'export function RuleCase() {\n  return <div />\n}\nexport function OtherCase() {\n  return <span />\n}\n',
    },
  },
]
