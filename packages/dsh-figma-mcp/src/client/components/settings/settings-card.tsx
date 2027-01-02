/**
 * 一级页配置卡：参数段（启用字段）→ 验证段（连接测试 split 操作行），两段之间的顶层分隔线由本卡样式模块给出；请求全在 `packages/dsh-figma-mcp/src/client/components/settings/card-api.ts`（本文件不出现 `fetch`），写入只走 `actions.edit` / `actions.reset`，文案一律走 `t`。
 *
 * @module dsh-figma-mcp/client/components/settings/settings-card
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import {
  ActionRow,
  SettingsFieldRow,
  booleanOnlyFieldRowLabels,
  type ConfigCardProps,
  type ConfigFieldSpec,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { BridgeStatusSnapshot } from '../../../shared/protocol.ts'
import { KEY } from '../../i18n/index.ts'
import { createFigmaMcpCardApi, type FigmaMcpProbeResult } from './card-api.ts'
import { enabledFieldSpecFor } from './fields.ts'
import { figmaConnectionViewOf } from './connection-view.ts'
import css from './settings-card.module.css'

/** figma 一级页配置卡：参数段 → 验证段。 */
export function SettingsCard({ state, actions, t }: ConfigCardProps): ReactElement {
  // 取数面按挂载实例建一次：无模块级可变状态，卡卸载即丢；请求与应答收窄在 `packages/dsh-figma-mcp/src/client/components/settings/card-api.ts`。
  const api = useMemo(() => createFigmaMcpCardApi(), [])
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<FigmaMcpProbeResult | null>(null)
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatusSnapshot | null>(null)
  /** 挂载那次读数是否还在飞：只由 {@link refreshBridgeStatus} 落定第一次时转假。 */
  const [loading, setLoading] = useState(true)
  /** 卸载后不再写本地状态（状态拉取与测试结果共用）。 */
  const liveRef = useRef(true)
  /** 在飞判据：同一轮里连点两次也只发一次探测（按钮禁用之外的第二道门）。 */
  const inFlightRef = useRef(false)

  /** 重拉一次桥档读数并落本地（唯一的读数通道）：只写 `bridgeStatus` 与 `loading`，不碰测试结果；卸载后不写 state。 */
  const refreshBridgeStatus = useCallback(async (): Promise<void> => {
    const next = await api.readBridgeStatus()
    if (!liveRef.current) return
    setBridgeStatus(next)
    setLoading(false)
  }, [api])

  // 卡挂载即拉一次读数（只读，不触发桥挂载）。卸载时关门，异步落定不再写 state。
  useEffect(() => {
    liveRef.current = true
    void refreshBridgeStatus()
    return () => {
      liveRef.current = false
    }
  }, [refreshBridgeStatus])

  /** 跑一次探测后重拉读数（读数通道不由测试结果回填）；重拉放在复位之前，新读数与复位同批提交。 */
  const runTest = async (): Promise<void> => {
    if (inFlightRef.current) return
    inFlightRef.current = true
    setTesting(true)
    setResult(null)
    try {
      const next = await api.runProbe()
      if (!liveRef.current) return
      setResult(next)
      await refreshBridgeStatus()
    } finally {
      inFlightRef.current = false
      if (liveRef.current) setTesting(false)
    }
  }

  const enabledDraft = state.field('enabled')
  // 说明位只按当前草稿选：拨开关到保存之间也立刻切到对应说明，不读已保存值。
  const spec: ConfigFieldSpec = enabledFieldSpecFor(enabledDraft.text)
  // 行内文案只用复位键（宿主词典「恢复默认」）；布尔草稿只可能 'true' / 'false'，非法位不可达，按共享口径给空串。
  const labels = booleanOnlyFieldRowLabels(t(KEY.buttonReset), '')
  const controlsDisabled = !state.writable || state.saving
  const view = figmaConnectionViewOf({ bridgeStatus, loading, testing, result, controlsDisabled, t })

  return (
    <div data-figma-settings-card="">
      <section data-config-section="params">
        <SettingsFieldRow
          spec={spec}
          value={state.value.enabled}
          text={enabledDraft.text}
          invalid={enabledDraft.invalid}
          disabled={controlsDisabled}
          labels={labels}
          t={t}
          onEdit={(next) => {
            actions.edit('enabled', next === 'true')
          }}
          onReset={() => {
            actions.reset('enabled')
          }}
        />
      </section>

      <section data-config-section="verify" className={css.divider}>
        <ActionRow
          variant="split"
          title={t(KEY.verifyTitle)}
          description={view.description}
          statusTier={view.statusTier}
          action={{
            label: view.buttonLabel,
            disabled: view.buttonDisabled,
            onClick: () => {
              void runTest()
            },
          }}
        />
      </section>
    </div>
  )
}
