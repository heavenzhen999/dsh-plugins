/**
 * 规则负例：`R-HOST-CREDENTIAL-EGRESS`。
 *
 * @module scripts/rule-cases/r-host-credential-egress
 */

const PACKAGE = {
  'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
  'packages/dsh-rule-case/src/host/behaviors/config.ts':
    "import z from '@deepseek-ai/schemastery'\nexport const Config = z.object({ provider: z.object({ apiKey: z.string().role('secret').default('') }) })\n",
}

export default [
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/behaviors/rule-case.ts':
        "export function ruleCase(ctx, config, logger) {\n  ctx.logger.info(config.provider.apiKey)\n  logger.warn(config.provider['apiKey'])\n}\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/behaviors/rule-case.ts':
        'export function ruleCase(config) {\n  return { detail: config.provider.apiKey, message: config.provider.apiKey }\n}\n',
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/behaviors/rule-case.ts':
        "import fs, { writeFileSync as writeNamed } from 'node:fs'\nexport function ruleCase(config) {\n  writeFileAtomicSync('/tmp/rule-case.json', config.provider.apiKey)\n  fs.writeFileSync('/tmp/rule-case-2.json', config.provider.apiKey)\n  writeNamed('/tmp/rule-case-3.json', config.provider.apiKey)\n  fs.promises.appendFile('/tmp/rule-case-4.json', config.provider.apiKey)\n}\n",
    },
  },
]
