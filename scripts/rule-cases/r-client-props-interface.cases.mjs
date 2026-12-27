/**
 * 规则负例：`R-CLIENT-PROPS-INTERFACE`。
 *
 * @module scripts/rule-cases/r-client-props-interface
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        'export const RuleCase: React.FC = () => null\n',
    },
  },
]
