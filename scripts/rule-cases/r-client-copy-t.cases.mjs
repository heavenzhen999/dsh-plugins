/**
 * 规则负例：`R-CLIENT-COPY-T`。
 *
 * @module scripts/rule-cases/r-client-copy-t
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        'export function RuleCase() {\n  return <div>你好</div>\n}\n',
    },
  },
]
