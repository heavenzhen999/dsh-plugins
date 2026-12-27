/**
 * 规则负例：`R-HOST-CONFIG-FILE`。
 *
 * @module scripts/rule-cases/r-host-config-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/behaviors/config.ts': 'export const Config = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/behaviors/config.ts': 'export const Config = 1\n',
    },
  },
]
