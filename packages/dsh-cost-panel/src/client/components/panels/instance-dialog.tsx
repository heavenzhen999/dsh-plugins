/**
 * 实例详情弹层 `InstanceDialog`：弹层壳（门户 / 遮罩 / Esc）归宿主 `Modal`，本模块只给头 / 列表 / 脚三段版式。
 *
 * @module dsh-cost-panel/client/components/panels/instance-dialog
 */
import { Fragment } from 'react'
import type { JSX } from 'react'
import { Button, Modal, StateDot, Tag } from '@deepseek-ai/dsh-client-ui-primitives'
import type { CostPanelKey } from '../../i18n/index.ts'
import {
  type ChannelId,
  type PanelProviderId,
  type ProviderQuotaConfig,
  type WindowDimension,
} from '../../../shared/types/index.ts'
import { PROVIDER_WINDOWS } from '../../../shared/constants.ts'
import type { InstanceStateView } from '../../../shared/protocol.ts'
import { KEY } from '../../i18n/index.ts'
import { isInstanceBroken, isPercentKind, kindLabelKeyOf } from '../../behaviors/instance-kind.ts'
import { channelLabel } from '../../behaviors/channel-label.ts'
import { stripReadoutOf, toneClassOf, type StripQuotaReading, type StripT } from './instance-strip-card.tsx'
import { DOT_STATE_OF_TIER, TAG_TONE_OF_TIER, TIER_OF_READOUT } from '../../behaviors/status-tier.ts'
import { formatPercent } from './view.ts'
import css from './instance-dialog.module.css'
import stripCss from './instance-strip-card.module.css'

/** 三窗口阈值的渲染序（`5h` / `周` / `月`，与设置卡列序一致）。 */
const WINDOW_ROWS: readonly {
  field: keyof ProviderQuotaConfig
  labelKey: CostPanelKey
  dimension: WindowDimension
}[] = [
  { field: 'rollingMinAvailablePercent', labelKey: KEY.cardWindowRolling, dimension: 'rolling' },
  { field: 'weeklyMinAvailablePercent', labelKey: KEY.cardWindowWeekly, dimension: 'weekly' },
  { field: 'monthlyMinAvailablePercent', labelKey: KEY.cardWindowMonthly, dimension: 'monthly' },
] as const

/** 详情弹层 props。 */
export interface InstanceDialogProps {
  /** 逐实例投影（顺序 = 配置顺序；空数组 = 无实例）。 */
  instances: readonly InstanceStateView[]
  /** 按实例 id 取额度读数投影；未命中 = 无数据态（写原因或破折号，不写 0）。 */
  quotaOf?: ((instanceId: string) => StripQuotaReading | undefined) | undefined
  /** 翻译函数（`ctx.locale.bind(NS)` 座位；形参即 {@link StripT}）。 */
  t: StripT
  /** 脚上「刷新余额」（读操作）；缺席 = 该钮为关态。 */
  onRefresh?: (() => void | Promise<void>) | undefined
  /** 脚上「打开设置」（导航，不改任何实例配置）；缺席 = 该钮为关态。 */
  onOpenSettings?: (() => void) | undefined
  /** 关闭弹层（遮罩点击 / `Esc`）；缺席 = 两个关闭路径都不生效。 */
  onClose?: (() => void) | undefined
}

/** 阈值行文本：`阈值 5h ≥ 20% · 周 ≥ 10% · 月 ≥ 10%`（设计稿 `.item-limit` 逐字同构）。 */
export function thresholdTextOf(thresholds: ProviderQuotaConfig, providerId: PanelProviderId, t: StripT): string {
  const windows = PROVIDER_WINDOWS[providerId]
  const parts = WINDOW_ROWS.filter((row) => windows.includes(row.dimension)).map(
    (row) => `${t(row.labelKey)} ≥ ${formatPercent(thresholds[row.field])}`,
  )
  return `${t(KEY.instanceThreshold)} ${parts.join(' · ')}`
}

/** 名字的两段：通道显示名 + 实例名。通道段恒取 `channelLabel(...)`（通道名不翻译、也不受实例名影响，的口径 在详情里同样成立）；实例段未命名（空串）时不重复写通道名——此时整段名字只有通道名，与设置卡「未命名回落通道名」一致，不出现 `OpenCode Go · OpenCode Go`。 */
function NameParts(props: { instance: InstanceStateView; peers: readonly ChannelId[] }): JSX.Element {
  const { instance } = props
  const providerName = channelLabel(instance.sourceProviderId, props.peers)
  if (instance.label === '') {
    return <span data-dialog-provider={instance.sourceProviderId}>{providerName}</span>
  }
  return (
    <>
      <span data-dialog-provider={instance.sourceProviderId}>{providerName}</span>
      <span aria-hidden="true">{' · '}</span>
      <span data-dialog-name>{instance.label}</span>
    </>
  )
}

/** 读数行（窗口口径 / 绝对余额口径二选一；两者的 `<b>` 数不同，正是「不做同构表格」的落点）。 */
function ReadRow(props: { readout: ReturnType<typeof stripReadoutOf>; t: StripT }): JSX.Element {
  const { readout, t } = props
  if (readout.cells.length > 0) {
    return (
      <div className={css.itemRead} data-dialog-read="windows">
        {readout.cells.map((cell, index) => (
          <Fragment key={cell.dimension}>
            {/* 窗口间的 2×2 圆点：与设计稿 `.item-read .sep` 同位置（读数行的直接子项，不是窗口单元的一部分），样式取额度条那份 `.sep`。*/}
            {index > 0 && <span className={stripCss.sep} data-dialog-sep aria-hidden="true" />}
            <span data-window={cell.dimension}>
              {`${cell.label} `}
              <b className={toneClassOf(cell.tone)} data-window-tone={cell.tone}>
                {cell.text}
              </b>
            </span>
          </Fragment>
        ))}
        {readout.extra !== undefined && (
          <>
            <span className={stripCss.sep} data-dialog-sep aria-hidden="true" />
            <span data-dialog-extra>{readout.extra}</span>
          </>
        )}
      </div>
    )
  }
  return (
    <div className={css.itemRead} data-dialog-read="amount">
      <span data-window="balance">
        {`${t(KEY.panelBalance)} `}
        <b className={toneClassOf('normal')} data-window-tone="normal">
          {readout.amount ?? t(KEY.panelUnavailable)}
        </b>
      </span>
    </div>
  )
}

function DialogItem(props: {
  instance: InstanceStateView
  broken: boolean
  quota: StripQuotaReading | undefined
  t: StripT
  peers: readonly ChannelId[]
}): JSX.Element {
  const { instance, broken, quota, t, peers } = props

  if (broken) {
    return (
      <div className={css.item} data-dialog-item={instance.id} data-dialog-broken="true">
        <div className={css.itemTop}>
          {/* 损坏徽标 = 宿主 `Tag`（红档），与好段同一种渲染色载体；钩子挂包内 `span`。*/}
          <span data-dialog-broken-badge>
            <Tag tone={TAG_TONE_OF_TIER.red}>{t(KEY.instanceBroken)}</Tag>
          </span>
          <h3 className={`${css.name} ${css.nameMuted}`}>
            <NameParts instance={instance} peers={peers} />
          </h3>
        </div>
        <p className={css.note} data-dialog-note>
          {t(KEY.instanceBrokenNote)}
        </p>
      </div>
    )
  }

  const readout = stripReadoutOf(instance, quota, t)
  /** 读数档 → 渲染色档：状态点与徽章由同一档派生（ 同档）。 */
  const statusTier = TIER_OF_READOUT[readout.dot]
  const percent = isPercentKind(instance)
  // 读数行的两种落点：有窗口位（含「本轮在飞 / 上一次失败但仍留着窗口位」——此时窗口内是 破折号）或绝对余额有金额时出读数行；两者都没有（无公开接口、无凭据、从未取到数）写原因。破折号与原因都出自投影，**绝不补 0**、绝不给危险色（stripReadoutOf 已定死这条口径）。
  const hasReadRow = readout.cells.length > 0 || readout.amount !== undefined
  const reason = readout.reason ?? t(KEY.panelUnavailable)

  return (
    <div
      className={css.item}
      data-dialog-item={instance.id}
      data-dialog-broken="false"
      data-dialog-kind={percent ? 'windows' : 'amount'}
    >
      <div className={css.itemTop}>
        {/* 状态点 = 宿主 `StateDot`（渲染色由宿主组件承载）。*/}
        <span data-dialog-dot={readout.dot}>
          <StateDot state={DOT_STATE_OF_TIER[statusTier]} size={6} />
        </span>
        <h3 className={css.name}>
          <NameParts instance={instance} peers={peers} />
        </h3>
        {/* 徽章 = 宿主 `Tag`，色调与状态点同档（不允许徽章绿、点灰）。钩子挂在包内 `span` 上：宿主 `Tag` 只解构 `tone` / `className` / `children`，挂在它身上的 `data-*` 在真机上不会出现在 DOM 里。*/}
        <span className={css.kindSlot} data-dialog-kind-pill>
          <Tag tone={TAG_TONE_OF_TIER[statusTier]}>{t(kindLabelKeyOf(instance))}</Tag>
        </span>
        {/* 段内最近刷新时间（9.1：各实例取数时刻不再同步，故时间位由头部挪到每段）。*/}
        <span className={`${css.when} ${css.itemWhen}`} data-dialog-when={instance.id}>
          {readout.when}
        </span>
      </div>
      {hasReadRow ? (
        <ReadRow readout={readout} t={t} />
      ) : (
        <p className={css.note} data-dialog-note>
          {reason}
        </p>
      )}
      {percent && (
        <p className={css.limit} data-dialog-limit>
          {thresholdTextOf(instance.thresholds, instance.kind, t)}
        </p>
      )}
    </div>
  )
}

/** 实例详情弹层。 */
export function InstanceDialog(props: InstanceDialogProps): JSX.Element {
  const { instances, quotaOf, t, onRefresh, onOpenSettings, onClose } = props

  // 关闭路径（`Esc` / 遮罩点击）由宿主 `Modal` 承担：本组件不再自挂键盘监听，也不自绘遮罩层——两条出口与宿主其它弹窗同一条实现（。分组只为让「实例数」与「订阅窗口类 / 绝对余额类」两个口径各自可读；顺序恒等于传入序。
  const ordered = instances.map((instance) => ({ instance, broken: isInstanceBroken(instance) }))
  // 撞名后缀的判据面：同一列表里的全部通道标识。
  const peers = instances.map((instance) => instance.sourceProviderId)

  return (
    // 宿主 `Modal`（headless + className）：卡片骨架、门户到 frame 根、`Esc` 与遮罩关闭都由宿主承载；headless 让稿件里的 sheet 版式（头 / 列表 / 脚三段）原样保留。
    <Modal
      open
      headless
      title={t(KEY.instanceDetailTitle)}
      className={css.sheet}
      onClose={() => {
        onClose?.()
      }}
    >
      <div className={css.head}>
        <h2 className={css.title}>{t(KEY.instanceDetailTitle)}</h2>
      </div>

      <div className={css.list} data-dialog-list>
        {ordered.length === 0 ? (
          <p className={`${css.note} ${css.empty}`} data-dialog-empty>
            {t(KEY.instanceEmpty)}
          </p>
        ) : (
          ordered.map(({ instance, broken }) => (
            <DialogItem
              key={instance.id}
              instance={instance}
              broken={broken}
              quota={quotaOf?.(instance.id)}
              t={t}
              peers={peers}
            />
          ))
        )}
      </div>

      {/* 脚两钮改宿主 `Button`（样式收口：本文件只留「各占一半」的布局类）。*/}
      <div className={css.foot}>
        <Button
          variant="outline"
          className={css.footButton}
          data-dialog-action="refresh"
          disabled={onRefresh === undefined}
          onClick={() => {
            void onRefresh?.()
          }}
        >
          {t(KEY.cardRefresh)}
        </Button>
        <Button
          variant="primary"
          className={css.footButton}
          data-dialog-action="settings"
          disabled={onOpenSettings === undefined}
          onClick={() => {
            onOpenSettings?.()
          }}
        >
          {t(KEY.instanceDetailOpenSettings)}
        </Button>
      </div>
    </Modal>
  )
}
