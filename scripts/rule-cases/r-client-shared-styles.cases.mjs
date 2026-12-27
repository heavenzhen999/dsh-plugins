/**
 * 规则负例：`R-CLIENT-SHARED-STYLES`。
 *
 * @module scripts/rule-cases/r-client-shared-styles
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.module.css':
        '.ruleCase :global(.dsh-plugin-shared-card) {\n  color: red;\n}\n',
    },
  },
]
