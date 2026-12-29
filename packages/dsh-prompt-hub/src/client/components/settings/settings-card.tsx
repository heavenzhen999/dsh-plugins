/**
 * dsh-prompt-hub — 包详情页的配置卡（单行：词库按钮开关）。
 *
 * @module dsh-prompt-hub/client/components/settings/settings-card
 */
import type { JSX } from 'react'
import { createBooleanOnlySettingsCard, type ConfigCardProps } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY } from '../../i18n/index.ts'
import { FIELDS } from './fields.ts'

/** 共享工厂按本包字段表与根标记造出的卡体（内部组件，不单独对外导出）；复位 / 非法值两键取本包字典，凭据四项由共享口径给空串。 */
const PromptHubCard = createBooleanOnlySettingsCard({
  fields: FIELDS,
  rootAttribute: 'data-prompt-hub-settings-card',
  resetLabelKey: KEY.settingsResetDefault,
  invalidLabelKey: KEY.settingsInvalidValue,
})

/** 渲染单行配置卡。 */
export function SettingsCard(props: ConfigCardProps): JSX.Element {
  return <PromptHubCard {...props} />
}
