/**
 * 规则负例：`R-CONFIG-SETTINGS-REGISTER-FILE`。
 *
 * @module scripts/rule-cases/r-config-settings-register-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/components/settings/register.ts':
        'export function registerSettingsCard(ctx: ConfigSlotContext): () => void { return () => undefined }\n',
      'packages/dsh-rule-case/src/client/components/settings/fields.ts': 'export const FIELDS = []\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/components/settings/register.ts':
        "import { registerBundleConfigPage } from '@heavenzhen999/dsh-plugin-shared/client'\nexport const PLUGIN_PACKAGE_NAME = '@wrong'\nexport function registerSettingsCard(ctx: ConfigSlotContext): () => void {\n  return registerBundleConfigPage(ctx, { packageName: PLUGIN_PACKAGE_NAME })\n}\n",
      'packages/dsh-rule-case/src/client/components/settings/fields.ts': 'export const OTHER = []\n',
      'packages/dsh-rule-case/src/client/components/settings/rule-case-settings-card.tsx':
        'export function RuleCaseSettingsCard() { return null }\n',
    },
  },
]
