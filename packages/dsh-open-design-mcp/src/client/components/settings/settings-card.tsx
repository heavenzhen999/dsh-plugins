/**
 * 包详情页的配置卡（两段：参数 → 验证）：参数段只渲染启用字段；验证段只渲染连接测试 split 操作行（描述行承载测试结果句、读取失败句或状态读数档位句）。卡内不存草稿副本（唯一来源是字段面，编辑 / 复位都经 `actions.edit` / `actions.reset`），不写盘，保存的唯一入口是宿主 `SettingsForm`；测试先读最新安装信息，再以最新配置格式化体发测试。
 *
 * @module dsh-open-design-mcp/client/components/settings/settings-card
 */
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import {
  ActionRow,
  SettingsFieldRow,
  type ConfigCardProps,
  type SettingsFieldRowLabels,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY } from '../../i18n/index.ts'
import { createCardApi } from './card-api.ts'
import { createCardStore, type Translate } from './card-model.ts'
import { openDesignConnectionViewOf } from './connection-view.ts'
import { ENABLED_FIELD, enabledFieldSpecFor } from './fields.ts'
import { EMPTY_SAVE_GATE, type SaveGate } from './save-gate.ts'
import styles from './settings-card.module.css'

/** 卡的 props 面：共享包装组件派生的整页状态 + 可选的插件行启用态与注册期保存读取失败容器。 */
export type SettingsCardProps = ConfigCardProps & {
  /** 插件行是否开启（缺省为真）：宿主的按包配置槽不下发插件行启用态，本仓插件清单也未声明 remote 访问，故生产路径拿不到这份信号时按「行开」渲染（实机缺口登记在 limits 文档）。 */
  pluginRowEnabled?: boolean
  /** 注册期创建的保存读取失败容器；未注入时按无失败态渲染。 */
  saveGate?: SaveGate
}

/** 段落标记的属性名：两段各一处，供结构断言与样式定位。 */
const SECTION_ATTR = 'data-config-section'

/** 配置卡：两段配置页（参数段只有启用字段，验证段只有连接测试操作行）。 */
export function SettingsCard({ state, actions, t, pluginRowEnabled = true, saveGate }: SettingsCardProps) {
  const translate: Translate = t
  // 通道与容器都只建一次：重渲染不得重发请求、也不得丢在途状态。
  const api = useMemo(() => createCardApi(), [])
  const store = useMemo(() => createCardStore(api), [api])
  const model = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const gate = saveGate ?? EMPTY_SAVE_GATE
  const gateSnapshot = useSyncExternalStore(gate.subscribe, gate.getSnapshot, gate.getSnapshot)

  /** 启用行的已保存取值（`state.value` 的叶值）。 */
  const savedEnabled = state.value.enabled === true
  /** 启用行的草稿文本：唯一来源是宿主字段面 `state.field(field).text`。 */
  const enabledField = state.field(ENABLED_FIELD.field)
  /** 启用行的规格：行关且启用草稿为真时叠加不可用态（禁用 + 就地原因），其余情况同一份登记规格。 */
  const enabledSpec = enabledFieldSpecFor(pluginRowEnabled, enabledField.text)

  // 重新进入页面清除上一次保存读取失败；下一次测试 / 保存尝试会各自清除。
  useEffect(() => {
    gate.clear()
  }, [gate])

  useEffect(() => {
    void store.refreshStatus()
  }, [store])

  // 保存落定（`saving` 由真转假）后重拉一次状态读数：宿主表单是保存的唯一入口。
  const wasSaving = useRef(state.saving)
  useEffect(() => {
    if (wasSaving.current && !state.saving) void store.refreshStatus()
    wasSaving.current = state.saving
  }, [state.saving, store])

  const { status, probe, probeError, readFailure } = model
  const busyState = model.busy !== 'idle' ? model.busy : state.saving ? 'saving' : 'idle'
  const editable = state.writable && !state.saving

  /** 描述行取句与按钮态统一由连接视图给出。 */
  const view = openDesignConnectionViewOf({
    busy: busyState,
    probe,
    probeError,
    readFailure,
    saveFailure: gateSnapshot.failure,
    status,
    t: translate,
  })

  /** 字段行的控件文案（行组件不内建中文；复位文案逐字取字典的「恢复默认」）。 */
  const labels: SettingsFieldRowLabels = {
    reset: translate(KEY.buttonReset),
    invalid: translate(KEY.fieldInvalid),
    secretConfigured: translate(KEY.secretConfigured),
    secretUnconfigured: translate(KEY.secretUnconfigured),
    secretShow: translate(KEY.secretShow),
    secretHide: translate(KEY.secretHide),
  }

  /** 启用位：只交布尔草稿，并重拉一次状态读数。 */
  const editEnabled = (value: unknown): void => {
    actions.edit(ENABLED_FIELD.field, value === true || value === 'true')
    void store.refreshStatus()
  }
  const resetEnabled = (): void => {
    actions.reset(ENABLED_FIELD.field)
  }

  /** 测试：清除旧保存读取失败，先读最新安装信息，再以最新配置格式化体测试。 */
  const runTest = (): void => {
    if (busyState !== 'idle') return
    gate.clear()
    void store.runTest()
  }

  return (
    <div className={styles.sections} data-open-design-settings-card="">
      <section className={styles.section} {...{ [SECTION_ATTR]: 'parameters' }}>
        {/* 启用字段：独立成行、带说明；行关且启用为真时改走不可用态。 */}
        <SettingsFieldRow
          key={ENABLED_FIELD.field}
          spec={enabledSpec}
          value={savedEnabled}
          text={enabledField.text}
          invalid={enabledField.invalid}
          disabled={!editable}
          labels={labels}
          t={translate}
          onEdit={editEnabled}
          onReset={resetEnabled}
        />
      </section>

      <section className={styles.section} {...{ [SECTION_ATTR]: 'verify' }}>
        {/* 连接测试操作行：split 形态（左标题行 + 状态点与描述句，右侧唯一「测试」按钮）。 */}
        <ActionRow
          variant="split"
          title={translate(KEY.verifyTitle)}
          description={view.description}
          statusTier={view.statusTier}
          action={{
            label: view.buttonLabel,
            disabled: view.buttonDisabled,
            onClick: runTest,
          }}
        />
      </section>
    </div>
  )
}
