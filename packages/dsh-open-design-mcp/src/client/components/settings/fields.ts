/**
 * 配置页字段规格表（`enabled` 展示字段 + 内部 `rawConfig` 注册字段）：字段名与默认值取自 `shared/config.ts` 的字段表；`enabled` 的文案键按字典索引，`rawConfig` 只供宿主保存解析与写入，不进渲染树、不计配置项，故不带展示文案键。
 *
 * @module dsh-open-design-mcp/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_FIELDS, type ConfigFieldName } from '../../../shared/fields.ts'
import { KEY } from '../../i18n/index.ts'

type DisplayFieldName = Exclude<ConfigFieldName, 'rawConfig'>

function fieldSpecOf<Name extends DisplayFieldName>(name: Name): ConfigFieldSpec & { field: Name } {
  const entry = CONFIG_FIELDS[name]
  return {
    ...entry,
    field: name,
    // 文案键按字典索引而非裸串：表里登记的键名与 `KEY` 漂移时在编译期报错。
    labelKey: KEY[entry.labelKey],
    hintKey: KEY[entry.hintKey],
  }
}

/** 配置原文（多行文本）：内部只供宿主解析与保存写入（不进入渲染树、不计配置项），默认空串；清除原文与复位是同一个手势。 */
export const RAW_CONFIG_FIELD = {
  kind: CONFIG_FIELDS.rawConfig.kind,
  field: 'rawConfig',
  defaultValue: CONFIG_FIELDS.rawConfig.defaultValue,
  labelKey: '',
} satisfies Extract<ConfigFieldSpec, { kind: 'multiline' }> & { field: 'rawConfig' }

/** 工具注册开关（布尔）：带说明、独立成行，走草稿点保存才落盘；未编辑它时保存入参不含 `enabled`。 */
export const ENABLED_FIELD = fieldSpecOf('enabled')

/** 注册点声明的字段规格表：保留内部配置原文供宿主保存解析与写入（渲染树只渲染 `enabled`，原文不计配置项）。 */
export const FIELDS: readonly ConfigFieldSpec[] = [RAW_CONFIG_FIELD, ENABLED_FIELD]

/** 启用字段的默认草稿文本（默认值取自共享字段表；空草稿按清除记，同属默认态）。 */
const ENABLED_DEFAULT_DRAFT = String(CONFIG_FIELDS.enabled.defaultValue)

/** 启用字段的显示规格：说明位先按启用草稿选常态 / 假态（去空白后为 `false` 即假态说明，其余走登记的常态说明），再叠加「插件行关闭」不可用态——行关且草稿偏离默认值时两项开关互相矛盾，故附 `disabledReasonKey` 走字段行不可用态（显示优先于说明）；行关但草稿为默认态时行关原因不覆盖说明。宿主的按包配置槽不下发插件行启用态，故实机半区仍是缺口，本函数只给组件级可断言的形态。 */
export function enabledFieldSpecFor(pluginRowEnabled: boolean, draft: string): ConfigFieldSpec {
  const text = draft.trim()
  const base: ConfigFieldSpec = text === 'false' ? { ...ENABLED_FIELD, hintKey: KEY.hintEnabledOff } : ENABLED_FIELD
  if (pluginRowEnabled || text === '' || text === ENABLED_DEFAULT_DRAFT) return base
  return { ...base, disabledReasonKey: KEY.hintPluginRowOff }
}
