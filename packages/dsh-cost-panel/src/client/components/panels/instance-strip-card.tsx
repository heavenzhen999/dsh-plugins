/**
 * Sidebar 常驻单行额度条 `InstanceStripCard`：宽跟随槽位、高 `--dcp-card-h`。
 *
 * @module dsh-cost-panel/client/components/panels/instance-strip-card
 */
import { Fragment, useEffect, useState } from 'react'
import type { JSX } from 'react'
import { StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import type { ChannelId, ProviderQuotaConfig, WindowDimension } from '../../../shared/types/index.ts'
import type { InstanceStateView } from '../../../shared/protocol.ts'
import { KEY, type CostPanelKey } from '../../i18n/index.ts'
import { CAROUSEL_MS, formatClock, formatPercent } from './view.ts'
import type { StripQuotaReading, StripWindowReading } from '../../behaviors/instance-quota.ts'
import { usableWindowsOf } from '../../behaviors/instance-quota.ts'
import { channelLabel } from '../../behaviors/channel-label.ts'
import {
  DOT_STATE_OF_TIER,
  TAG_TONE_OF_TIER,
  TIER_OF_READOUT,
  TIER_OF_VALUE_TONE,
  type ValueTone,
} from '../../behaviors/status-tier.ts'
import css from './instance-strip-card.module.css'

export type { StripQuotaReading, StripQuotaStatus, StripWindowReading } from '../../behaviors/instance-quota.ts'

/** 本组件的翻译函数面。 */
export type StripT = (key: CostPanelKey, params?: Record<string, unknown>) => string

/** 状态点四档（设计台 `.dot`）：`ok` 可用 / `warn` 有窗口低于下限 / `danger` 有窗口归零 / `idle` 无数据。
 * 渲染色经 `host/behaviors/status-tier.ts` 落到宿主 `StateDot`。 */
export type StripDot = 'ok' | 'warn' | 'danger' | 'idle'

/** 单个窗口的数值着色档。`normal` = 正文色；`hot` = 低于阈值（`--dcp-warn`）；`out` = 已耗尽（`--dcp-danger`）。三档在渲染面**互斥**（`<b>` 同时只挂一个类），故不存在同特异性覆盖的书写顺序依赖。 */
export type StripTone = ValueTone

/** 读数投影的三个类型（`StripQuotaStatus` / `StripWindowReading` / `StripQuotaReading`） 归口在 `client/behaviors/instance-quota.ts`：那份投影被设置卡「当前值」列、本额度条与 详情弹层三处共用，同一条读数在三面不能各有各的形状。此处**再导出**，本模块既有引用点 （`register.ts` / `client/panels/sidebar-strip-panel.tsx` / 详情弹层 / 各 spec）逐字不变。 */

export interface StripWindowCell {
  dimension: WindowDimension
  /** 窗口短名（`5h` / `周` / `月`，取本包字典）。 */
  label: string
  /** 数值文本（`8%`）或破折号。 */
  text: string
  /** 该窗口是否有可用数值（`false` = 破折号，不参与状态点汇总）。 */
  hasValue: boolean
  tone: StripTone
}

/** 整条额度条的渲染投影（纯函数产物，可单独断言）。 */
export interface StripReadout {
  dot: StripDot
  /** 次行的窗口单元（有序）。 */
  cells: readonly StripWindowCell[]
  /** 绝对余额类通道的金额文本（与 `cells` 互斥）。 */
  amount?: string
  /** 次行写原因而不是数值时的原因文本（与 `cells` / `amount` 互斥）。 */
  reason?: string
  /** 追加在窗口单元之后的金额档文本（如 `月 41.75 credits`）；无该档时缺席。 */
  extra?: string
  /** 右上角时间位文本（`14:05` / `刷新中` / 破折号）。 */
  when: string
}

/** 窗口维度 → 实例三窗口阈值字段（`satisfies` 保证六个维度不漏）。 */
const WINDOW_THRESHOLD_KEY = {
  rolling: 'rollingMinAvailablePercent',
  weekly: 'weeklyMinAvailablePercent',
  monthly: 'monthlyMinAvailablePercent',
} as const satisfies Record<WindowDimension, keyof ProviderQuotaConfig>

/** 窗口维度 → 短名文案键（真源是本包字典；与旧面板 `client/panels/view.ts` 的同名表同源）。 */
const WINDOW_LABEL_KEY = {
  rolling: KEY.cardWindowRolling,
  weekly: KEY.cardWindowWeekly,
  monthly: KEY.cardWindowMonthly,
} as const satisfies Record<WindowDimension, string>

/** 数值着色档 → 类名。基类 `quotaValue` **恒挂**，档位类追加在其后：样式表里的着色规则写成复合选择器 `.quotaValue.hot` / `.quotaValue.out`，特异性相同，故不存在「谁写在后面谁生效」的 书写顺序依赖（换序也不会改变取色）。 */
const TONE_CLASS: Record<StripTone, string> = {
  normal: css.quotaValue,
  hot: `${css.quotaValue} ${css.hot}`,
  out: `${css.quotaValue} ${css.out}`,
}

/** 数值着色档 → 类名（**导出给其它渲染面复用**：详情弹层 `client/panels/instance-dialog.tsx` 的读数 `<b>` 与本条挂同一批哈希类名，故两处取色不可能分叉）。 */
export function toneClassOf(tone: StripTone): string {
  return TONE_CLASS[tone]
}

/** 实例的展示名：有自定义名用自定义名，未命名（空串）回落到该实例关联的**通道显示名**。 */
function instanceDisplayName(instance: InstanceStateView, peers: readonly ChannelId[]): string {
  return instance.label === '' ? channelLabel(instance.sourceProviderId, peers) : instance.label
}

/** 单窗口着色判定。阈值为 `0` 时该窗口不判低额（沿用既有 `headerStateOf` 的「0 = 不开启」口径），否则新装默认阈值会把这些通道整片染成暖色。 */
export function toneOfWindow(thresholds: ProviderQuotaConfig, window: StripWindowReading): StripTone {
  const remaining = window.remainingPercent
  if (remaining === undefined) return 'normal'
  if (remaining <= 0) return 'out'
  const floor = thresholds[WINDOW_THRESHOLD_KEY[window.dimension]]
  return floor > 0 && remaining < floor ? 'hot' : 'normal'
}

/** 档位汇总的**唯一优先级**：`out` 压过 `hot`，两者都没有则 `ok`。已耗尽压过低于阈值，因为「这一家此刻不能用」比「快用完了」更需要一眼看到。 */
function tierOfTones(tones: readonly StripTone[]): StripDot {
  if (tones.includes('out')) return 'danger'
  if (tones.includes('hot')) return 'warn'
  return 'ok'
}

/** 状态点档位汇总。 */
export function dotOfCells(cells: readonly StripWindowCell[]): StripDot {
  const valued = cells.filter((cell) => cell.hasValue)
  return valued.length === 0 ? 'idle' : tierOfTones(valued.map((cell) => cell.tone))
}

/** 实例读数 → 状态点档位（**不产类名**的纯判据）：与 {@link stripReadoutOf} 同一套口径。
 * 单列此入口是因为设置卡实例卡也要出 `StateDot`，而那一面不得经过 `toneClassOf`（三面一致性要求设置卡不染色）。 */
export function readoutTierOf(thresholds: ProviderQuotaConfig, reading: StripQuotaReading | undefined): StripDot {
  const windows = usableWindowsOf(reading)
  if (windows.length === 0) return reading?.amountText === undefined ? 'idle' : 'ok'
  return tierOfTones(windows.map((window) => toneOfWindow(thresholds, window)))
}

/** 额度条渲染投影。 */
export function stripReadoutOf(
  instance: InstanceStateView,
  quota: StripQuotaReading | undefined,
  t: StripT,
): StripReadout {
  const dash = t(KEY.panelUnavailable)
  if (quota === undefined) return { dot: 'idle', cells: [], reason: dash, when: dash }

  const loading = quota.status === 'loading'
  const when = loading ? t(KEY.instanceRefreshing) : quota.fetchedAt > 0 ? formatClock(quota.fetchedAt) : dash
  // 「这一格有没有可用读数」取自 `client/behaviors/instance-quota.ts` 的 `usableWindowsOf`——与设置卡 当前值列**同一份判据**（本文件不自己再比一遍 `status === 'ok'`）。
  const usable = usableWindowsOf(quota)
  const cellOf = (window: StripWindowReading): StripWindowCell => {
    const remaining = usable.find((entry) => entry.dimension === window.dimension)?.remainingPercent
    return {
      dimension: window.dimension,
      label: t(WINDOW_LABEL_KEY[window.dimension]),
      text: remaining === undefined ? dash : formatPercent(remaining),
      hasValue: remaining !== undefined,
      tone: toneOfWindow(instance.thresholds, { dimension: window.dimension, remainingPercent: remaining }),
    }
  }

  if (quota.status === 'ok') {
    const cells = (quota.windows ?? []).map(cellOf)
    const extra =
      typeof quota.monthlyRemaining === 'number' && Number.isFinite(quota.monthlyRemaining)
        ? `${t(KEY.cardWindowMonthly)} ${Math.round(quota.monthlyRemaining * 100) / 100} ${t(KEY.unitCredits)}`
        : undefined
    if (cells.length > 0) return { dot: dotOfCells(cells), cells, when, ...(extra === undefined ? {} : { extra }) }
    if (quota.amountText !== undefined) return { dot: 'ok', cells: [], amount: quota.amountText, when }
    // 结论是 ok 却既无窗口也无金额：位置未知而不是零额度，按无数据态渲染。
    return { dot: 'idle', cells: [], reason: dash, when }
  }

  // 非 ok：**数值一律不落地**——窗口位置照旧保留（设计台的刷新中 / 无数据屏都留着三个窗口位），但读数占位破折号、不参与着色汇总，故不存在「上一次的旧数值在失败态下继续染色」这条路 （取不到额度按无数据态显示，不得给危险色）。
  const stale = (quota.windows ?? []).map(cellOf)
  if (stale.length > 0) {
    // ：三档原因（无可用读法 / 凭据不可解析 / 读取失败）必须各自可见。旧窗口位可以 保留（设计台的刷新中 / 无数据屏都留着三个窗口位），但**不得把原因顶掉**——原因与窗口位 同排并列；刷新中不写原因（三格破折号本身即「还没有读数」）。
    const reason = loading ? undefined : quota.reason
    return { dot: 'idle', cells: stale, ...(reason === undefined ? {} : { reason }), when }
  }
  return { dot: 'idle', cells: [], reason: loading ? dash : (quota.reason ?? dash), when }
}

function StripRead(props: { readout: StripReadout; t: StripT }): JSX.Element {
  const { readout, t } = props
  if (readout.cells.length > 0) {
    return (
      <span className={css.quotaRead} data-strip-read="windows">
        {readout.cells.map((cell, index) => (
          <Fragment key={cell.dimension}>
            {index > 0 && <span className={css.sep} data-strip-sep aria-hidden="true" />}
            <span data-window={cell.dimension}>
              {`${cell.label} `}
              {/* 「按档着色的取值」挂状态点的同一套色调：只有真正着色的档（hot / out）才带 `data-tone`，正文色档不是状态档、不参与同档判定。*/}
              <b
                className={TONE_CLASS[cell.tone]}
                data-window-tone={cell.tone}
                {...(cell.tone === 'normal' ? {} : { 'data-tone': TAG_TONE_OF_TIER[TIER_OF_VALUE_TONE[cell.tone]] })}
              >
                {cell.text}
              </b>
            </span>
          </Fragment>
        ))}
        {readout.extra !== undefined && (
          <>
            <span className={css.sep} data-strip-sep aria-hidden="true" />
            <span data-strip-extra>{readout.extra}</span>
          </>
        )}
        {readout.reason === undefined ? null : (
          <>
            <span className={css.sep} data-strip-sep aria-hidden="true" />
            <span data-strip-reason>{readout.reason}</span>
          </>
        )}
      </span>
    )
  }
  if (readout.amount !== undefined) {
    return (
      <span className={css.quotaRead} data-strip-read="amount">
        <span data-window="balance">
          {`${t(KEY.panelBalance)} `}
          <b className={css.quotaValue} data-window-tone="normal">
            {readout.amount}
          </b>
        </span>
      </span>
    )
  }
  return (
    <span className={css.quotaRead} data-strip-read="reason">
      <span data-strip-reason>{readout.reason ?? t(KEY.panelUnavailable)}</span>
    </span>
  )
}

/** 额度条 props（宿主接线面）。 */
export interface InstanceStripCardProps {
  /** 实例集合的**原生顺序**（`/state` 的 `instances`，即配置顺序）。 */
  instances: readonly InstanceStateView[]
  /** 按实例 id 取额度读数投影；未命中 / 未接线 = 无数据态。 */
  quotaOf?: ((instanceId: string) => StripQuotaReading | undefined) | undefined
  /** 翻译函数（`ctx.locale.bind(NS)` 座位；形参即 {@link StripT}）。 */
  t: StripT
  /** 点击额度条 → 打开实例详情。 */
  onOpenDetail?: ((instanceId: string) => void) | undefined
  /** 空态的「前往设置」入口。缺席 = 空态静态化（虚线框仍在，但不可点）。 */
  onOpenSettings?: (() => void) | undefined
  /** 轮播间隔（ms）；`0` = 不自动轮播（停在当前位）。缺省 = 既有 `CAROUSEL_MS`。 */
  carouselMs?: number
}

/** Sidebar 常驻单行额度条。 */
export function InstanceStripCard(props: InstanceStripCardProps): JSX.Element {
  const { instances, quotaOf, t, onOpenDetail, onOpenSettings, carouselMs = CAROUSEL_MS } = props
  const count = instances.length
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (count <= 1 || carouselMs <= 0) return
    const timer = setInterval(() => {
      setIndex((previous) => (previous + 1) % count)
    }, carouselMs)
    return () => {
      clearInterval(timer)
    }
  }, [count, carouselMs])

  if (count === 0) {
    const staticEmpty = onOpenSettings === undefined
    const emptyClass = staticEmpty
      ? `${css.quota} ${css.quotaEmpty} ${css.quotaStatic}`
      : `${css.quota} ${css.quotaEmpty}`
    return (
      <button
        type="button"
        className={emptyClass}
        data-strip="empty"
        data-static={staticEmpty ? 'true' : 'false'}
        onClick={() => {
          onOpenSettings?.()
        }}
      >
        <span data-strip-empty-text>{t(KEY.instanceEmpty)}</span>
        <span className={css.emptyLink} data-strip-empty-link>
          {t(KEY.instanceToSettings)}
        </span>
      </button>
    )
  }

  // 实例数变少时把索引收敛到合法范围（实例删到只剩一个时不至于指向空位）。
  const active = Math.min(index, count - 1)
  const instance = instances[active]
  const readout = stripReadoutOf(instance, quotaOf?.(instance.id), t)
  const displayName = instanceDisplayName(
    instance,
    instances.map((item) => item.sourceProviderId),
  )
  const clickable = onOpenDetail !== undefined
  const quotaClass = clickable ? css.quota : `${css.quota} ${css.quotaStatic}`

  return (
    <button
      type="button"
      className={quotaClass}
      data-strip="quota"
      data-instance-id={instance.id}
      data-instance-count={String(count)}
      data-static={clickable ? 'false' : 'true'}
      onClick={() => {
        onOpenDetail?.(instance.id)
      }}
    >
      {/* 左缘竖条：只在多实例时出现（「这个位置有多条」），高度恒为条的 48 减去上下各 12。*/}
      {count > 1 && <span className={css.ring} data-strip-ring aria-hidden="true" />}
      <span className={css.quotaName}>
        {/* 状态点 = 宿主 `StateDot`：档位经 status-tier 的唯一映射 落到 `data-state`，渲染色由宿主承载，本包不再写点的色值。包内 `span` 只挂 布局类与档位钩子（宿主组件不透传任意属性）。*/}
        <span className={css.dotSlot} data-dot-state={readout.dot}>
          <StateDot state={DOT_STATE_OF_TIER[TIER_OF_READOUT[readout.dot]]} size={6} />
        </span>
        <span className={css.label} data-strip-name>
          {displayName}
        </span>
      </span>
      <span className={css.quotaWhen} data-strip-when>
        {readout.when}
      </span>
      <StripRead readout={readout} t={t} />
      {/* 当前位置与总条数：**可访问名**（ 的「标出当前位置与总条数」不能只靠视觉点列）。*/}
      {count > 1 && (
        <span className={css.pagerLabel} data-strip-pager-label>
          {t(KEY.instancePager, { index: active + 1, total: count })}
        </span>
      )}
      {count > 1 && (
        <span className={css.pager} data-strip-pager aria-hidden="true">
          {instances.map((item, position) => (
            <i
              key={item.id}
              className={position === active ? `${css.pagerDot} ${css.pagerOn}` : css.pagerDot}
              data-pager-index={String(position)}
              data-pager-on={position === active ? 'true' : 'false'}
            />
          ))}
        </span>
      )}
    </button>
  )
}
