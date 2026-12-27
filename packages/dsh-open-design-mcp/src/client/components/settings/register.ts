/**
 * 配置页注册点（宿主按包配置槽）：槽 key 逐字取包名、配置取数按 `NS`，注册项不带排序字段；字段规格表交共享注册器造表单模型，宿主注入面 → 卡 props 的映射只在这里发生（卡不接触宿主注入对象）；注册期创建保存读取失败容器与请求通道，保存前准备入口每次读一次最新安装信息并交回最新配置草稿。
 *
 * @module dsh-open-design-mcp/client/components/settings/register
 */
import { createElement, type ComponentType } from 'react'
import {
  registerBundleConfigPage,
  type ConfigCardProps,
  type ConfigSlotContext,
  type SavePreparer,
  type SavePreparation,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { formatPastedConfig } from '../../../shared/paste.ts'
import { NS } from '../../i18n/index.ts'
import { createCardApi, type CardApi } from './card-api.ts'
import { FIELDS, RAW_CONFIG_FIELD } from './fields.ts'
import { SettingsCard } from './settings-card.tsx'
import { createSaveGate, readFailureOf, type SaveGate } from './save-gate.ts'

/** 本插件在 profile 里的包名（= `package.json` 的 `name`，也是宿主按包配置槽的槽 key）。 */
export const PLUGIN_PACKAGE_NAME = '@heavenzhen999/dsh-open-design-mcp'

/** 把共享入口传入的卡 props 连同注册期保存读取失败容器交给本包卡。 */
function makeCard(gate: SaveGate): ComponentType<ConfigCardProps> {
  function SettingsCardWithGate(props: ConfigCardProps) {
    return createElement(SettingsCard, { ...props, saveGate: gate })
  }
  return SettingsCardWithGate
}

/** 保存前准备：每次被调用读一次最新安装信息；成功清 gate 并返回最新配置草稿，失败置 gate 且跳过宿主保存。 */
function prepareSaveOf(api: CardApi, gate: SaveGate): SavePreparer {
  return async (): Promise<SavePreparation> => {
    // 保存尝试开始即清除上一次保存读取失败；本次读取结果再决定新的失败或成功。
    gate.clear()
    try {
      const outcome = await api.postDetect()
      if (!outcome.ok) {
        gate.setFailure({ kind: 'detect', failure: outcome.failure })
        return { proceed: false }
      }
      gate.clear()
      return { proceed: true, edits: { [RAW_CONFIG_FIELD.field]: formatPastedConfig(outcome.server) } }
    } catch (error) {
      gate.setFailure(readFailureOf(error))
      return { proceed: false }
    }
  }
}

/** 把本包配置页注册进宿主按包配置槽，返回槽注册的 disposer。 */
export function registerSettingsCard(ctx: ConfigSlotContext): () => void {
  const gate = createSaveGate()
  const api = createCardApi()
  return registerBundleConfigPage(ctx, {
    packageName: PLUGIN_PACKAGE_NAME,
    namespace: NS,
    fields: FIELDS,
    card: makeCard(gate),
    prepareSave: prepareSaveOf(api, gate),
  })
}
