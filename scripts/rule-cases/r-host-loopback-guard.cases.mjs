/**
 * 规则负例：`R-HOST-LOOPBACK-GUARD`。
 *
 * @module scripts/rule-cases/r-host-loopback-guard
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/routes/rule-case.ts':
        'export function handler(req) {\n  const body = readJsonBody(req)\n  guardRoute(req)\n  return body\n}\n',
    },
  },
]
