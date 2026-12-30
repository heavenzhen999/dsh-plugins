/**
 * 快速添加弹窗：候选勾选（默认全选）、提交中与失败反馈；创建与刷新由调用方承接，本组件不发请求。
 *
 * @module dsh-cost-panel/client/components/settings/quick-add-dialog
 */
import type { JSX } from 'react'
import { useState } from 'react'
import { Button, Checkbox, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { QuickAddSuggestion } from '../../../shared/protocol.ts'
import type { ChannelId, ConfigProviderKind } from '../../../shared/types/index.ts'
import { PROVIDER_LABELS } from '../../../shared/constants.ts'
import { KEY } from '../../i18n/index.ts'
import { fill } from './settings-model.ts'
import css from './quick-add-dialog.module.css'

/** 一轮创建的失败摘要：成功数与失败候选（失败项仍在候选中，可再次勾选重试）。 */
export interface QuickAddFailure {
  /** 本轮已成功创建的实例数。 */
  added: number
  /** 本轮失败的候选，按候选顺序；带展示名，故摘要不依赖列表当前内容。 */
  failed: readonly QuickAddSuggestion[]
}

/** 快速添加弹窗 props（选择态在本组件，提交态与失败摘要由调用方受控）。 */
export interface QuickAddDialogProps {
  /** 候选项（`/state` 的 `quickAddSuggestions` 投影）。缺席 = 无候选 = 空态。 */
  suggestions?: readonly QuickAddSuggestion[] | undefined
  /** 平台按 `locale: NS` 合成的翻译函数（全部文案的唯一取值入口）。 */
  t: (key: string) => string
  /** 创建请求进行中：复选框与两枚按钮全禁用，确认文案切「添加中…」。 */
  submitting?: boolean | undefined
  /** 上一轮的失败摘要（部分失败看 `added`，全部失败复用同一告警位与全部失败文案）。 */
  failure?: QuickAddFailure | undefined
  /** 确认创建：只交回仍勾选的候选，顺序 = 候选顺序。 */
  onConfirm?: ((selected: readonly QuickAddSuggestion[]) => void) | undefined
  /** 取消 / 关闭（不改任何配置、不发任何请求）。 */
  onCancel: () => void
}

/** 读数方案的展示名：取品牌名真源 `PROVIDER_LABELS`，缺行回落 id 原文——品牌名不翻译。 */
function kindLabelOf(kind: ConfigProviderKind): string {
  return PROVIDER_LABELS[kind] ?? kind
}

/** 候选行的可访问名与可见文案：通道名 + 自动匹配到的读数方案名。 */
function rowLabelOf(suggestion: QuickAddSuggestion): string {
  return `${suggestion.label} — ${kindLabelOf(suggestion.kind)}`
}

/** 快速添加弹窗（候选多选本体；创建、刷新与失败摘要组装归调用方）。 */
export function QuickAddDialog(props: QuickAddDialogProps): JSX.Element {
  const { t, onCancel, onConfirm } = props
  const suggestions = props.suggestions ?? []
  const submitting = props.submitting ?? false
  const failure = props.failure
  // 选择态记「被取消勾选的 id」而非「被勾选的 id」：默认全选 = 空集，候选随父组件增删时
  // 无需同步——已消失的 id 自然失效，仍存在的 id 保留用户勾选。
  const [deselected, setDeselected] = useState<ReadonlySet<ChannelId>>(() => new Set())
  const selected = suggestions.filter((suggestion) => !deselected.has(suggestion.providerId))
  const empty = suggestions.length === 0
  const canSubmit = !submitting && selected.length > 0
  const failedIds = new Set((failure?.failed ?? []).map((item) => item.providerId))

  /** 关闭：提交期间一律忽略（与按钮禁用同一道闸，宿主 `Esc` / 遮罩 / 关闭钮都经这里）。 */
  function close(): void {
    if (submitting) return
    onCancel()
  }

  function toggle(providerId: ChannelId, next: boolean): void {
    setDeselected((previous) => {
      const copy = new Set(previous)
      if (next) copy.delete(providerId)
      else copy.add(providerId)
      return copy
    })
  }

  function confirm(): void {
    if (!canSubmit) return
    onConfirm?.(selected)
  }

  return (
    <Modal
      open
      title={t(KEY.quickAddTitle)}
      closeLabel={t(KEY.instanceClose)}
      onClose={close}
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            type="button"
            data-quick-add-action="cancel"
            disabled={submitting}
            onClick={close}
          >
            {t(KEY.quickAddCancel)}
          </Button>
          {!empty && (
            <Button
              variant="primary"
              size="sm"
              type="button"
              data-quick-add-action="confirm"
              disabled={!canSubmit}
              onClick={confirm}
            >
              {t(submitting ? KEY.quickAddSubmitting : KEY.quickAddConfirm)}
            </Button>
          )}
        </>
      }
    >
      <div className={css.body} data-quick-add-body="">
        {/* 引导句只在有候选时出现：空态「只显示空态文案与引导」，不叠加「已自动识别…请选择」这类选前提示。 */}
        {!empty && (
          <p className={css.lead} data-quick-add-lead="">
            {t(KEY.quickAddLead)}
          </p>
        )}

        {submitting && (
          <p className={css.notice} data-quick-add-notice="">
            {fill(t(KEY.quickAddCreatingNotice), { count: selected.length })}
          </p>
        )}

        {failure !== undefined && failure.failed.length > 0 && (
          <p className={css.alert} role="alert" data-quick-add-failure="">
            {failure.added > 0
              ? fill(t(KEY.quickAddPartialFailure), {
                  added: failure.added,
                  failed: failure.failed.length,
                  channels: failure.failed.map((item) => item.label).join(' · '),
                })
              : fill(t(KEY.quickAddAllFailed), {
                  failed: failure.failed.length,
                  channels: failure.failed.map((item) => item.label).join(' · '),
                })}
          </p>
        )}

        {empty ? (
          <div className={css.empty} data-quick-add-empty="">
            <p className={css.emptyTitle}>{t(KEY.quickAddEmptyTitle)}</p>
            <p className={css.emptyHint}>{t(KEY.quickAddEmptyHint)}</p>
          </div>
        ) : (
          <ul className={css.list} data-quick-add-list="">
            {suggestions.map((suggestion) => (
              <li key={suggestion.providerId} className={css.row} data-quick-add-row={suggestion.providerId}>
                <Checkbox
                  checked={!deselected.has(suggestion.providerId)}
                  disabled={submitting}
                  label={rowLabelOf(suggestion)}
                  onChange={(next) => {
                    toggle(suggestion.providerId, next)
                  }}
                />
                {failedIds.has(suggestion.providerId) && (
                  <span className={css.failedTag} data-quick-add-failed-tag="">
                    {t(KEY.quickAddFailedTag)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
