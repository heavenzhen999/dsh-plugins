/**
 * 规则负例：`R-HOST-COMMANDS-INDEX-FILE`。
 *
 * @module scripts/rule-cases/r-host-commands-index-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/commands/index.ts': 'export const bad = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/commands/index.ts':
        "import { register } from './missing'\nexport const COMMAND_UNITS = []\nexport const registerCommands = register\n",
    },
  },
]
