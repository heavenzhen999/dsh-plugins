/**
 * 规则负例：`R-CLIENT-STYLES-NO-IMPORTANT`。
 *
 * @module scripts/rule-cases/r-client-styles-no-important
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.module.css':
        '.rule-case {\n  color: red !important;\n}\n',
    },
  },
]
