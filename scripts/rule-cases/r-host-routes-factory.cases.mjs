/**
 * 规则负例：`R-HOST-ROUTES-FACTORY`。
 *
 * @module scripts/rule-cases/r-host-routes-factory
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/routes/rule-case.ts':
        'export function makeRoutes() {\n  ctx.webServer.register({})\n  return { routes: [] }\n}\n',
    },
  },
]
