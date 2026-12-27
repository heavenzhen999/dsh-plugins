/**
 * 规则负例：`R-CLIENT-EXPORT-NAME`。
 *
 * @module scripts/rule-cases/r-client-export-name
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        'export function WrongName() {\n  return <div />\n}\n',
    },
  },
]
