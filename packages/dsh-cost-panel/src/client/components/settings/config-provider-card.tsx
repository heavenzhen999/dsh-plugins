/**
 * 设置卡单张实例卡：首行状态点 / 通道 / 徽章 / 删除，字段一律经宿主字段行渲染。
 *
 * @module dsh-cost-panel/client/components/settings/config-provider-card
 */
import { type ReactNode } from 'react'
import type { JSX } from 'react'
import { Button, StateDot, Tag } from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  ConfigFieldSpec,
  ConfigPageTranslate,
  FieldStatus,
  SettingsFieldRowLabels,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { SettingsFieldRow } from '@heavenzhen999/dsh-plugin-shared/client'
import { type ChannelId, type ProviderQuotaConfig, type WindowDimension } from '../../../shared/types/index.ts'
import { PROVIDER_WINDOWS } from '../../../shared/constants.ts'
import type { InstanceStateView } from '../../../shared/protocol.ts'
import { DEFAULT_LIMIT_MODE, type LimitMode } from '../../../shared/route.ts'
import { KEY, type CostPanelKey } from '../../i18n/index.ts'
import { isInstanceBroken, isPercentKind, kindLabelKeyOf } from '../../behaviors/instance-kind.ts'
import { channelLabel } from '../../behaviors/channel-label.ts'
import { readoutText } from './readout.ts'
import { readoutTierOf } from '../panels/instance-strip-card.tsx'
import { stripReadingOf } from '../../behaviors/instance-quota.ts'
import { DOT_STATE_OF_TIER, TAG_TONE_OF_TIER, TIER_OF_READOUT } from '../../behaviors/status-tier.ts'
import { INSTANCE_NAME_FIELD, LIMIT_MODE_FIELD, THRESHOLD_FIELDS, scopedFieldSpec, thresholdFieldOf } from './fields.ts'
import type { ThresholdKey } from './settings-model.ts'
import { isThresholdDraftValid, type InstanceDraftEntry, type InstanceDraftField } from './instance-draft.ts'
import css from './settings-card.module.css'

/** 实例卡的可写字段：三窗口阈值 + 实例名 + 限制模式。 */
export type CardField = ThresholdKey | 'label' | 'limitMode'

/** 单字段行内状态（`statusText` 由卡体按 `status` 翻文案）。 */
export interface CardFieldStatus {
  status: FieldStatus
  statusText: string | undefined
}

/** 读数列（顺序 = 卡面列序 = 设计稿 5h / 周 / 月）。 */
const READOUT_COLUMNS: readonly {
  field: ThresholdKey
  shortKey: CostPanelKey
  dimension: WindowDimension
}[] = [
  { field: 'rollingMinAvailablePercent', shortKey: KEY.cardWindowRolling, dimension: 'rolling' },
  { field: 'weeklyMinAvailablePercent', shortKey: KEY.cardWindowWeekly, dimension: 'weekly' },
  { field: 'monthlyMinAvailablePercent', shortKey: KEY.cardWindowMonthly, dimension: 'monthly' },
]

/** 额度类型标签文本（设置卡内部用的成品形态，与 {@link kindLabelKeyOf} 同源）。 */
function kindLabelOf(t: (key: CostPanelKey) => string, instance: InstanceStateView): string {
  return t(kindLabelKeyOf(instance))
}

/** 行内两态 → `role`：失败是 `alert`（强提示），其余是 `status`（轻提示）。 */
function roleOf(status: FieldStatus): 'alert' | 'status' {
  return status === 'error' ? 'alert' : 'status'
}

/** 已保存取值 → 草稿文本（与共享 `draftTextOf` 同口径：`undefined` / `null` 视同空草稿）。 */
function savedTextOf(value: unknown): string {
  return value === undefined || value === null ? '' : String(value)
}

interface DraftFieldRowProps {
  /** 字段规格（可编辑形态；`field` 已按实例 id 加前缀）。 */
  spec: ConfigFieldSpec & { field: string }
  /** 已保存取值：只用于「已配置」位与复位回落；控件渲染的是受控草稿文本。 */
  value: unknown
  text: string
  invalid: boolean
  disabled: boolean
  labels: SettingsFieldRowLabels
  t: ConfigPageTranslate
  onEdit(next: unknown): void
  onReset(): void
  /** 该字段的行内两态文案（缺省不渲染提示）。 */
  status?: CardFieldStatus
  /** 行根上的测试锚点（如实例名栅格的 `data-instance-label`）。 */
  marker?: Readonly<Record<string, string>>
}

/** 空草稿的共享字段行占位字符：共享判定把空文本当 clear（复位键禁用）；用不可见字符让复位键保持可点。 */
const EMPTY_DRAFT_DISPLAY = '\u200B'

function DraftFieldRow(props: DraftFieldRowProps): JSX.Element {
  const { spec, value, text, invalid, disabled, labels, t, onEdit, onReset, status, marker } = props

  return (
    <div data-instance-field-row={spec.field} {...(marker ?? {})}>
      <SettingsFieldRow
        spec={spec}
        value={value}
        text={text}
        invalid={invalid}
        disabled={disabled}
        labels={labels}
        t={t}
        onEdit={(next) => {
          if (!disabled) onEdit(next)
        }}
        onReset={onReset}
      />
      {status !== undefined && status.statusText !== undefined && (
        <span className={css.rowNote} role={roleOf(status.status)}>
          {status.statusText}
        </span>
      )}
    </div>
  )
}

/** 通道前缀段（只读展示）。props 只有 `providerId` / `instanceId` / `peers`——没有 `label`、没有编辑回调，故「改名连带改写前缀」与「给前缀接一个编辑入口」在类型层面都不可表达。 */
function ProviderNameSegment(props: {
  providerId: ChannelId
  instanceId: string
  peers: readonly ChannelId[]
}): ReactNode {
  const providerName = channelLabel(props.providerId, props.peers)
  return (
    <span className={css.instanceProvider} data-head-part="provider" data-instance-provider={props.instanceId}>
      {providerName}
    </span>
  )
}

/** 实例卡 props。 */
export interface ConfigProviderCardProps {
  /** store 下发的实例投影（只读）。 */
  instance: InstanceStateView
  /** 同一列表内各实例的通道标识（撞名后缀判据面）。 */
  peers?: readonly ChannelId[]
  /** 卡面已保存阈值（草稿态由 `draft` 承载）。 */
  thresholds: ProviderQuotaConfig
  t: ConfigPageTranslate
  disabled: boolean
  /** 按字段取行内状态（键由卡体持有）。 */
  statusOf: (field: CardField) => CardFieldStatus
  /** 本实例的草稿（缺省 = 未编辑，控件显示已保存值）。 */
  draft?: InstanceDraftEntry
  /** 实例名草稿编辑。 */
  onNameDraft: (id: string, text: string) => void
  /** 限制模式草稿编辑。 */
  onLimitModeDraft: (id: string, mode: LimitMode) => void
  /** 阈值草稿编辑（原始输入文本）。 */
  onThresholdDraft: (id: string, field: ThresholdKey, text: string) => void
  /** 恢复默认：只改对应字段草稿。 */
  onResetDraft: (id: string, field: InstanceDraftField) => void
  onDelete: (id: string) => void
  /** 该实例当前的限制模式（缺席 = 映射里没有该键 = 阈值档）。 */
  limitMode?: LimitMode
}

/** 一张实例卡。 */
export function ConfigProviderCard(props: ConfigProviderCardProps): JSX.Element {
  const { instance, thresholds, t, disabled, statusOf, draft, onDelete, onResetDraft } = props
  const broken = isInstanceBroken(instance)
  const locked = disabled || broken
  const peers = props.peers ?? []
  const percent = isPercentKind(instance)
  /** 读数档位（`ok` / `warn` / `danger` / `idle`）：阈值用**已保存阈值**，投影走额度条那份纯判据（`readoutTierOf`），不在本卡另写一套阈值比较。 */
  const readoutTier = readoutTierOf(
    thresholds,
    stripReadingOf((key: CostPanelKey) => t(key), instance.quota),
  )
  /** 渲染色档：状态点与徽章由同一档派生（ 同档）。 */
  const statusTier = TIER_OF_READOUT[readoutTier]
  const savedLimitMode = props.limitMode ?? DEFAULT_LIMIT_MODE
  const shownLimitMode = draft?.limitMode ?? savedLimitMode
  const nameStatus = statusOf('label')
  const limitStatus = statusOf('limitMode')
  const nameText = draft?.name ?? instance.label

  /** 本卡字段行共用的一份控件文案（复位 / 非法 / 凭据状态）。 */
  const labels: SettingsFieldRowLabels = {
    reset: t(KEY.settingsResetDefault),
    invalid: t(KEY.settingsInvalidValue),
    secretConfigured: t(KEY.settingsSecretConfigured),
    secretUnconfigured: t(KEY.settingsSecretUnconfigured),
    secretShow: t(KEY.settingsSecretShow),
    secretHide: t(KEY.settingsSecretHide),
  }

  // 实例名：单行文本字段（默认空串 = 未命名；说明位提示空名回落通道名）。
  const nameSpec = scopedFieldSpec(INSTANCE_NAME_FIELD, instance.id)
  const limitSpec = scopedFieldSpec(LIMIT_MODE_FIELD, instance.id)

  return (
    <div
      className={broken ? `${css.instanceCard} ${css.instanceBroken}` : css.instanceCard}
      data-instance={instance.id}
      data-broken={broken ? 'true' : 'false'}
    >
      <div className={css.instanceHead} data-instance-head={instance.id}>
        {broken && (
          // 首行钩子一律挂在包内 `span` 上：宿主 `Tag` 只解构 `tone` / `className` / `children`，挂在它身上的 `data-*` 在真机上不会出现在 DOM 里。
          <span data-head-part="broken">
            <Tag tone="danger">{t(KEY.instanceBroken)}</Tag>
          </span>
        )}
        {!broken && (
          <span data-head-part="dot" data-dot-state={readoutTier}>
            {/* 状态点 = 宿主 `StateDot`，档位由渲染色表派生（。*/}
            <StateDot state={DOT_STATE_OF_TIER[statusTier]} size={6} />
          </span>
        )}
        <ProviderNameSegment providerId={instance.sourceProviderId} instanceId={instance.id} peers={peers} />
        {!broken && (
          // 徽章 = 宿主 `Tag`，色调与状态点同档（不允许徽章绿、点灰）。
          <span data-head-part="kind" data-instance-kind={instance.kind}>
            <Tag tone={TAG_TONE_OF_TIER[statusTier]}>{kindLabelOf(t, instance)}</Tag>
          </span>
        )}
        <Button
          variant="ghost"
          size="sm"
          type="button"
          data-head-part="delete"
          disabled={disabled}
          onClick={() => {
            onDelete(instance.id)
          }}
        >
          {t(KEY.instanceDelete)}
        </Button>
      </div>

      {/* 读数行：窗口名 + 当前值（唯一取值点 = `readoutText`，无数据写 `—`）。*/}
      <dl
        className={percent ? css.readoutGrid : `${css.readoutGrid} ${css.readoutGridSingle}`}
        data-instance-readout={instance.id}
      >
        {(percent
          ? READOUT_COLUMNS.filter((column) => PROVIDER_WINDOWS[instance.kind].includes(column.dimension))
          : [READOUT_COLUMNS[0]]
        ).map((column) => (
          <div
            key={percent ? column.field : 'balance'}
            className={css.readoutCell}
            data-thr-cell={percent ? column.field : 'balance'}
          >
            <dt className={css.readoutLabel}>{t(percent ? column.shortKey : KEY.panelBalance)}</dt>
            <dd className={css.readoutValue} data-thr-value>
              {readoutText(t, instance.quota, percent ? column.dimension : 'balance')}
            </dd>
          </div>
        ))}
      </dl>

      {!broken && (
        <div className={css.instanceFields} data-instance-fields={instance.id}>
          <DraftFieldRow
            spec={nameSpec}
            value={instance.label}
            text={nameText}
            invalid={false}
            disabled={locked}
            labels={labels}
            t={t}
            marker={{ 'data-instance-label': instance.id }}
            status={nameStatus}
            onEdit={(next) => {
              props.onNameDraft(instance.id, typeof next === 'string' ? next : '')
            }}
            onReset={() => {
              onResetDraft(instance.id, 'name')
            }}
          />

          <DraftFieldRow
            spec={limitSpec}
            value={savedLimitMode}
            text={shownLimitMode}
            invalid={false}
            disabled={locked}
            labels={labels}
            t={t}
            marker={{ 'data-instance-limit-mode': instance.id }}
            status={limitStatus}
            onEdit={(next) => {
              if (typeof next !== 'string' || next === shownLimitMode) return
              props.onLimitModeDraft(instance.id, next as LimitMode)
            }}
            onReset={() => {
              if (shownLimitMode === DEFAULT_LIMIT_MODE) return
              onResetDraft(instance.id, 'limitMode')
            }}
          />

          {/* 三窗口阈值：数字字段（草稿越界或为空时不提交，由共享字段行出行内提示）。*/}
          {percent &&
            THRESHOLD_FIELDS.filter((entry) => PROVIDER_WINDOWS[instance.kind].includes(dimensionOf(entry.field))).map(
              (entry) => {
                const feedback = statusOf(entry.field)
                const dimension = dimensionOf(entry.field)
                const draftText = draft?.thresholds?.[dimension]
                const savedText = savedTextOf(thresholds[entry.field])
                const invalid = draftText !== undefined && !isThresholdDraftValid(draftText)
                const shownText = invalid && draftText.trim() === '' ? EMPTY_DRAFT_DISPLAY : (draftText ?? savedText)
                return (
                  <DraftFieldRow
                    key={entry.field}
                    spec={thresholdFieldOf(entry, `${instance.id}.${entry.field}`)}
                    value={thresholds[entry.field]}
                    text={shownText}
                    invalid={invalid}
                    disabled={locked}
                    labels={labels}
                    t={t}
                    status={feedback}
                    onEdit={(next) => {
                      props.onThresholdDraft(
                        instance.id,
                        entry.field,
                        typeof next === 'string' ? next : savedTextOf(next),
                      )
                    }}
                    onReset={() => {
                      onResetDraft(instance.id, dimension)
                    }}
                  />
                )
              },
            )}
        </div>
      )}

      {/* 恢复说明：损坏态只在卡末补一句，不提供任何就地修复操作。*/}
      {broken && (
        <p className={css.brokenNote} data-instance-broken-note={instance.id}>
          {t(KEY.instanceBrokenNote)}
        </p>
      )}
    </div>
  )
}

function dimensionOf(field: ThresholdKey): WindowDimension {
  const column = READOUT_COLUMNS.find((candidate) => candidate.field === field)
  return column === undefined ? 'rolling' : column.dimension
}
