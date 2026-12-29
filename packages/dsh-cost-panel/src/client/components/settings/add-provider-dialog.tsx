/**
 * 设置卡的新增实例弹窗：通道 → 读数方案两级选择；`api.createInstance` 与关窗由调用方承担。
 *
 * @module dsh-cost-panel/client/components/settings/add-provider-dialog
 */
import { useState } from 'react'
import type { JSX } from 'react'
import { Button, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import { Select } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ProviderCandidate, ProviderUnavailableView } from '../../../shared/protocol.ts'
import { type ChannelId, type ConfigProviderKind } from '../../../shared/types/index.ts'
import { PROVIDER_LABELS } from '../../../shared/constants.ts'
import { KEY, type CostPanelKey } from '../../i18n/index.ts'
import { fill } from './settings-model.ts'
import css from './add-provider-dialog.module.css'

/** 确认新增时交回的两项选择（与 `CreateInstancePayload` 的不可变两键同域）。 */
export interface AddProviderChoice {
  sourceProviderId: ChannelId
  kind: ConfigProviderKind
}

/** 新增实例弹窗 props（名字对齐终态契约）。 */
export interface AddProviderDialogProps {
  /** 第一级候选：DSH 已配置的通道（`/state` 的 `providerCandidates` 投影）。缺席 = 无候选。 */
  providers?: readonly ProviderCandidate[] | undefined
  /** 第二级候选：读数方案，一律手选、不按通道推断、不按通道收窄。 */
  kinds?: readonly ConfigProviderKind[] | undefined
  /** 不可选条目（`/state` 的 `providerUnavailable` 原样）：说明行的**唯一**数据源。缺席 = 旧 host 不认该字段，按空数组处理（说明行不出现）；弹窗不自行推算差集。 */
  unavailable?: readonly ProviderUnavailableView[] | undefined
  /** 平台按 `locale: NS` 合成的翻译函数（全部文案的唯一取值入口）。 */
  t: (key: string) => string
  /** 确认新增（两项齐备才会触发；载荷只含这两键，不含名称 / 凭据 / 阈值）。 */
  onConfirm?: ((choice: AddProviderChoice) => void) | undefined
  /** 取消 / 关闭（不改任何配置、不发任何请求）。 */
  onCancel: () => void
}

/** 读数方案的展示名：取品牌名真源 `PROVIDER_LABELS`，缺行回落 id 原文——品牌名不翻译，故不走 locale 字典。 */
function kindLabelOf(kind: ConfigProviderKind): string {
  return PROVIDER_LABELS[kind] ?? kind
}

/** 原因码 → 文案键（两档口径：`account-credential` = 账号登录通道、不是 API key 通道；`no-credentials` = 凭据不可解析）。联合类型只有两个取值，故不写 兜底默认分支。 */
function reasonKeyOf(reason: ProviderUnavailableView['reason']): CostPanelKey {
  return reason === 'account-credential'
    ? KEY.instanceUnavailableReasonAccountCredential
    : KEY.instanceUnavailableReasonNoCredentials
}

/** 新增实例弹窗（两级选择本体；关窗与重读由调用方承接）。 */
export function AddProviderDialog(props: AddProviderDialogProps): JSX.Element {
  const { t, onCancel, onConfirm } = props
  const providers = props.providers ?? []
  const kinds = props.kinds ?? []
  const unavailable = props.unavailable ?? []
  const title = t(KEY.instanceAddTitle)
  // 两个选择器各自的初值都是空串 = 未选。读数方案**不**由通道派生，故这是两个独立 状态：选 provider 的动作不触碰 `kind`（「不得预填或推断」）。
  const [providerId, setProviderId] = useState<ChannelId | ''>('')
  const [kind, setKind] = useState<ConfigProviderKind | ''>('')

  const ready = providerId !== '' && kind !== ''

  /** 确认：两项齐备才交回；半齐状态在这里也不发（按钮关态是第一道闸，本判断是第二道）。 */
  function confirm(): void {
    if (providerId === '' || kind === '') return
    onConfirm?.({ sourceProviderId: providerId, kind })
  }

  return (
    // 宿主 `Modal`：门户到 frame 根、遮罩、`Esc` 与遮罩关闭、标题 / 关闭钮 / 脚行都由宿主承载 。本组件只交体部内容与脚上两枚宿主 `Button`。
    <Modal
      open
      title={title}
      closeLabel={t(KEY.instanceClose)}
      onClose={onCancel}
      footer={
        <>
          <Button variant="outline" size="sm" type="button" data-add-dialog-action="cancel" onClick={onCancel}>
            {t(KEY.instanceCancel)}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="button"
            data-add-dialog-action="confirm"
            disabled={!ready}
            onClick={confirm}
          >
            {t(KEY.instanceConfirm)}
          </Button>
        </>
      }
    >
      <div className={css.body} data-add-dialog-body="">
        <div className={css.field} data-add-dialog-field="provider">
          <span className={css.label}>{t(KEY.instancePickProvider)}</span>
          <Select
            label={t(KEY.instancePickProvider)}
            testId="add-dialog-provider"
            value={providerId}
            placeholder={t(KEY.instancePickProvider)}
            options={providers.map((candidate) => ({ value: candidate.providerId, label: candidate.label }))}
            onChange={(next) => {
              setProviderId(next)
            }}
          />
          {providers.length === 0 && (
            <p className={css.missing} data-add-dialog-missing="providers">
              {t(KEY.instanceNoProviders)}
            </p>
          )}
        </div>

        <div className={css.field} data-add-dialog-field="kind">
          <span className={css.label}>{t(KEY.instancePickKind)}</span>
          <Select
            label={t(KEY.instancePickKind)}
            testId="add-dialog-kind"
            value={kind}
            placeholder={t(KEY.instancePickerPlaceholder)}
            options={kinds.map((entry) => ({ value: entry, label: kindLabelOf(entry) }))}
            onChange={(next) => {
              setKind(next as ConfigProviderKind | '')
            }}
          />
          {kinds.length === 0 && (
            <p className={css.missing} data-add-dialog-missing="kinds">
              {t(KEY.instanceNoKinds)}
            </p>
          )}
        </div>

        {unavailable.length > 0 && (
          <p className={css.unavailable} data-add-dialog-unavailable="">
            <span className={css.unavailableLine}>{t(KEY.instanceUnavailableLead)}</span>
            {unavailable.map((entry) => (
              <span key={entry.providerId} className={css.unavailableLine} data-add-dialog-unavailable-item="">
                {fill(t(KEY.instanceUnavailableItem), {
                  label: entry.label,
                  reason: t(reasonKeyOf(entry.reason)),
                })}
              </span>
            ))}
          </p>
        )}

        <p className={css.hint}>{t(KEY.instancePickerHint)}</p>
      </div>
    </Modal>
  )
}
