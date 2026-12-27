/**
 * 规则负例：`R-HOST-PATH-SHARED`。
 *
 * @module scripts/rule-cases/r-host-path-shared
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/routes/rule-case.ts': "export const ruleCase = '/api/dsh-rule-case/action'\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': "export const ROUTES = { action: '/api/dsh-rule-case/action' }\n",
    },
  },
]
