/**
 * 规则负例：`R-PKG-SHARED-CONFIG-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-shared-config-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/config.ts': 'export const CONFIG_DEFAULTS = {}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/config.ts': "export const CONFIG_DEFAULTS = { b: 'x' } as const\n",
      'packages/dsh-rule-case/src/shared/types/config.ts':
        'export interface ConfigValues { a: string }\nexport interface Config { a: string }\n',
    },
  },
]
