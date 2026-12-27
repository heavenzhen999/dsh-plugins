/**
 * 规则负例：`R-CLIENT-CSS-MODULES-FILE`。
 *
 * @module scripts/rule-cases/r-client-css-modules-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/contracts/css-modules.d.ts': 'export const ruleCase = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/contracts/css-modules.d.ts':
        "declare module '*.module.css' {}\ndeclare module '*.css' {}\n",
    },
  },
]
