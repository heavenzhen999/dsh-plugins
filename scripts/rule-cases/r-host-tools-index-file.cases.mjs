/**
 * 规则负例：`R-HOST-TOOLS-INDEX-FILE`。
 *
 * @module scripts/rule-cases/r-host-tools-index-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/tools/index.ts': 'export const bad = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/tools/index.ts':
        "import { register } from './missing'\nexport const TOOL_UNITS = []\nexport const registerTools = register\n",
    },
  },
]
