/**
 * 规则负例：`R-HOST-DEFAULT-SCHEMA`。
 *
 * @module scripts/rule-cases/r-host-default-schema
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/behaviors/config.ts':
        "import z from '@deepseek-ai/schemastery'\nexport const Config = z.object({ enabled: z.boolean().default(true) })\n",
      'packages/dsh-rule-case/src/host/behaviors/rule-case.ts':
        'export function ruleCase(config) {\n  return config.enabled ?? false\n}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/behaviors/config.ts':
        "import z from '@deepseek-ai/schemastery'\nexport const Config = z.object({ enabled: z.boolean().default(true) })\n",
      'packages/dsh-rule-case/src/host/behaviors/rule-case.ts':
        'export function ruleCase() {\n  const defaultConfig = { enabled: false }\n  return ConfigSchema(defaultConfig)\n}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/host/behaviors/config.ts':
        "import z from '@deepseek-ai/schemastery'\nexport const Config = z.object({})\n",
      'packages/dsh-rule-case/src/host/behaviors/rule-case.ts':
        'export function ruleCase() {\n  const defaultConfig = { enabled: false }\n  return ConfigSchema(defaultConfig)\n}\n',
    },
  },
]
