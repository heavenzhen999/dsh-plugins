/**
 * 规则负例：`R-HOST-ROUTES-INDEX-FILE`。
 *
 * @module scripts/rule-cases/r-host-routes-index-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/routes/index.ts': 'export const bad = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/routes/index.ts':
        "import { routes } from './missing'\nexport const makeRoutes = () => ({ routes })\n",
    },
  },
]
