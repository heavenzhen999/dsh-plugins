/**
 * 规则负例：`R-CLIENT-STYLES-MODULES`。
 *
 * @module scripts/rule-cases/r-client-styles-modules
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/rule-case.tsx':
        "export function RuleCase() {\n  const style = document.createElement('style')\n  style.textContent = 'x'\n  return <div />\n}\n",
    },
  },
]
