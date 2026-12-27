/**
 * 规则负例：`R-CODE-SHARED-TYPES-CONFIG-FILE`。
 *
 * @module scripts/rule-cases/r-code-shared-types-config-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/types/config.ts': 'export type Config = { enabled: boolean }\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/types/config.ts':
        'export interface ConfigValues { a: string }\nexport interface Config { b: string }\n',
    },
  },
]
