/**
 * 五字段配置卡（宿主按包配置槽，草稿 + 单一保存）；卡体在共享工厂，本文件只声明字段表、根标记与两枚文案键。
 *
 * @module dsh-git-worktree/client/components/settings/settings-card
 */
import type { JSX } from 'react'
import { createBooleanOnlySettingsCard, type ConfigCardProps } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY } from '../../i18n/index.ts'
import { FIELDS } from './fields.ts'

/** 共享工厂按本包字段表与根标记造出的卡体（内部组件，不单独对外导出）；复位 / 非法值两键取本包字典。 */
const WorktreeCard = createBooleanOnlySettingsCard({
  fields: FIELDS,
  rootAttribute: 'data-worktree-settings-card',
  resetLabelKey: KEY.settingsResetDefault,
  invalidLabelKey: KEY.settingsInvalidValue,
})

/** 渲染五字段配置卡；五个布尔字段行各带常驻「恢复默认」文字按钮。 */
export function SettingsCard(props: ConfigCardProps): JSX.Element {
  return <WorktreeCard {...props} />
}
