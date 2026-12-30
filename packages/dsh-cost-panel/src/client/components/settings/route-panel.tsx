/**
 * 设置卡的额度路由优先级列表：一行两段（序号 + 实例名 / 判定结果），增删改序写回宿主。
 *
 * @module dsh-cost-panel/client/components/settings/route-panel
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import { Select } from '@heavenzhen999/dsh-plugin-shared/client'
import {
  ROUTE_CONFIG_DEFAULTS,
  ROUTE_WINDOWS,
  type RouteConfig,
  type RouteEntry,
  type RouteSkipReason,
  type RouteVerdict,
  type RouteWindow,
} from '../../../shared/route.ts'
import {
  type ConfigProviderKind,
  type ModelCandidate,
  type ProviderPriceTierName,
} from '../../../shared/types/index.ts'
import { CHANNEL_LABELS, PROVIDER_KINDS } from '../../../shared/constants.ts'
import {
  createRouteApi,
  type NewRouteEntry,
  type RouteApiClient,
  type RouteEntryRequest,
  type RouteInstanceOption,
  type RouteReadResponse,
} from '../../behaviors/route-api.ts'
import { useCostPanelState } from '../../behaviors/store.ts'
import { KEY, type CostPanelKey } from '../../i18n/index.ts'
import { fill } from './settings-model.ts'
import css from './route-panel.module.css'

/** 权限卡 props。 */
export interface RoutePanelProps {
  /** 平台按 `locale: NS` 合成的翻译函数。 */
  t: (key: string) => string
  /** 不可编辑态（宿主裁剪写面 / 有写在飞）：一并锁住增删改序入口。 */
  disabled?: boolean
  /** REST 面替身；缺省建真实 client。 */
  route?: RouteApiClient
}

/** 时限声明的文案键（顺序与段控件一致：仅闲时 / 仅忙时 / 两者皆可）。 */
const WINDOW_KEYS: Readonly<Record<RouteWindow, CostPanelKey>> = {
  offPeak: KEY.routeWindowOffPeak,
  peak: KEY.routeWindowPeak,
  both: KEY.routeWindowBoth,
}

/** 档位的文案键（卡头「当前：{tier}」的插值来源）。 */
const TIER_KEYS: Readonly<Record<ProviderPriceTierName, CostPanelKey>> = {
  peak: KEY.routeTierPeak,
  offPeak: KEY.routeTierOffPeak,
  // 无法判定峰谷（该家无峰谷差异或无预设）：不回显忙/闲，给中性的「通用」。
  flat: KEY.routeTierFlat,
}

/** 六值原因各自的文案键——一一对应，不合并不缩写（ / 顺序语义）。 */
const SKIP_KEYS: Readonly<Record<RouteSkipReason, CostPanelKey>> = {
  'threshold-reached': KEY.routeSkipThreshold,
  unavailable: KEY.routeSkipUnavailable,
  'status-missing': KEY.routeSkipStatusMissing,
  'out-of-window': KEY.routeSkipOutOfWindow,
  'instance-broken': KEY.routeSkipBroken,
  'lower-priority': KEY.routeSkipLowerPriority,
}

/** 六值原因的视觉档位：可调阈值的「达到阈值」用警示色，额度确实不可用用危险色，其余（状态缺失 / 不在时段 / 已损坏 / 位次靠后）是中性提示。 */
const SKIP_TONES: Readonly<Record<RouteSkipReason, 'warn' | 'danger' | 'idle'>> = {
  'threshold-reached': 'warn',
  unavailable: 'danger',
  'status-missing': 'idle',
  'out-of-window': 'idle',
  'instance-broken': 'idle',
  'lower-priority': 'idle',
}

type Judgment = { readonly kind: 'recommended' } | { readonly kind: 'skipped'; readonly reason: RouteSkipReason }

/** 结论 → 以条目标识为键的判定表（**不按下标**建立，换序后仍然指向正确的条目）。 */
function judgmentsOf(verdict: RouteVerdict | undefined): ReadonlyMap<string, Judgment> {
  const map = new Map<string, Judgment>()
  if (verdict === undefined) return map
  // 先贴跳过原因，再贴推荐：同一标识同时出现时推荐优先（结论契约上二者互斥，这层顺序只为让数据异常时显示「当选」而不是「被跳过」）。
  for (const skip of verdict.skipped) map.set(skip.entryId, { kind: 'skipped', reason: skip.skipReason })
  if (verdict.recommended !== undefined) setRecommended(map, verdict.recommended.entryId)
  return map
}

function setRecommended(map: Map<string, Judgment>, entryId: string): void {
  map.set(entryId, { kind: 'recommended' })
}

/** 实例选择项自身的展示名：实例名优先，空串回落通道名（与设置卡的派生口径一致）。 */
function optionNameOf(option: RouteInstanceOption): string {
  if (option.label !== '') return option.label
  return CHANNEL_LABELS[option.sourceProviderId] ?? option.sourceProviderId
}

/** 行的实例名：选择项缺席（实例已从列表消失）时回落条目标识，不伪造名字。 */
function instanceNameOf(option: RouteInstanceOption | undefined, entry: RouteEntry): string {
  return option === undefined ? entry.instanceId : optionNameOf(option)
}

/** 额度类型的文案键（绝对余额 / 订阅窗口两档，与实例卡同一取法）。 */
function kindKeyOf(kind: ConfigProviderKind): CostPanelKey {
  return PROVIDER_KINDS[kind] === 'money' ? KEY.instanceKindBalance : KEY.instanceKindSubscription
}

/** 错误码提取（ApiError 结构面；不 value-import client/behaviors/api.ts 的具体类）。 */
function errorCodeOf(reason: unknown): string {
  if (typeof reason === 'object' && reason !== null) {
    const code = (reason as { code?: unknown }).code
    if (typeof code === 'string' && code !== '') return code
  }
  return messageOf(reason)
}

/** 权限卡：读取 → 列表 → 增删改序。读失败时不出空态（无法区分「配置为空」与「没读到」），只留一条「重读失败」说明；写失败时删除走「删除失败：{code}」，其余写操作保持原状不提示（字典无对应键，本票不新增键）。 */
export function RoutePanel(props: RoutePanelProps): JSX.Element {
  const { t } = props
  const disabled = props.disabled ?? false
  const client = useMemo<RouteApiClient>(() => props.route ?? createRouteApi(), [props.route])
  /** 刷新节拍：定时轮询与手动刷新都经 store 写入新快照（`client/behaviors/store.ts` 的轮询链与 `refreshNow`），这里订阅同一份快照并进读取依赖——快照一换就重读 `/route`。节拍本身就是既有刷新链，故不新增定时器、不造事件总线。 */
  const refreshTick = useCostPanelState()

  const [snapshot, setSnapshot] = useState<RouteReadResponse | null>(null)
  /** 首读失败的错误码（**存码不存文案**：文案在渲染期插值，effect 不依赖 `t`）。 */
  const [readErrorCode, setReadErrorCode] = useState<string | null>(null)
  const [writeNote, setWriteNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [addOpen, setAddOpen] = useState(false)

  // 依赖是 client 与刷新快照：`t` 若逐渲染换引用（平台的 locale 座位不保证稳定）会把这个 effect 变成「每次渲染重新取数」——故失败文案不在这里拼，只存错误码。`refreshTick` 只在 store 真正写入时换引用，于是重读节奏＝既有刷新节奏（轮询 / 手动刷新各一次）。
  useEffect(() => {
    let live = true
    setReadErrorCode(null)
    void client
      .getRoute()
      .then((next) => {
        if (!live) return
        setSnapshot(next)
      })
      .catch((reason: unknown) => {
        if (!live) return
        setReadErrorCode(errorCodeOf(reason))
      })
    return () => {
      live = false
    }
  }, [client, refreshTick])

  const readNote = readErrorCode === null ? null : fill(t(KEY.instanceReloadFailed), { code: readErrorCode })

  const config: RouteConfig = snapshot?.config ?? ROUTE_CONFIG_DEFAULTS
  const entries = config.entries
  const judgments = useMemo(() => judgmentsOf(snapshot?.verdict), [snapshot])
  const instanceById = useMemo(() => {
    const map = new Map<string, RouteInstanceOption>()
    for (const option of snapshot?.instances ?? []) map.set(option.id, option)
    return map
  }, [snapshot])

  /** 写端点的一次调用：成功即用同一份响应替换顺序与结论（同源），失败按 op 分档提示。 */
  const submit = useCallback(
    async (request: RouteEntryRequest): Promise<boolean> => {
      setBusy(true)
      setWriteNote(null)
      try {
        const next = await client.postEntry(request)
        setSnapshot((previous) =>
          previous === null ? previous : { ...previous, config: next.config, verdict: next.verdict },
        )
        return true
      } catch (reason: unknown) {
        if (request.op === 'remove') {
          setWriteNote(fill(t(KEY.instanceDeleteFailed), { code: errorCodeOf(reason) }))
        }
        return false
      } finally {
        setBusy(false)
      }
    },
    [client, t],
  )

  /** 上移 / 下移：载荷只带标识与位移（不传下标，换序后不会算错位）。 */
  const move = useCallback(
    (entryId: string, delta: -1 | 1): void => {
      void submit({ op: 'move', entry: { id: entryId, delta } })
    },
    [submit],
  )

  /** 删除：载荷只带标识。 */
  const remove = useCallback(
    (entryId: string): void => {
      void submit({ op: 'remove', entry: { id: entryId } })
    },
    [submit],
  )

  /** 新增确认：落队尾由 host 保证顺序，成功后关窗。 */
  const addEntry = useCallback(
    (entry: NewRouteEntry): void => {
      void submit({ op: 'add', entry }).then((saved) => {
        if (saved) setAddOpen(false)
      })
    },
    [submit],
  )

  const locked = disabled || busy

  return (
    <section className={css.panel} data-route-panel="">
      <div className={css.head}>
        <h3 className={css.title}>{t(KEY.routeTitle)}</h3>
        {snapshot !== null && (
          <span className={css.meta} data-route-meta="">
            {fill(t(KEY.routeCardMeta), { tier: t(TIER_KEYS[snapshot.tier]) })}
          </span>
        )}
      </div>
      <p className={css.desc}>{t(KEY.routeCardDesc)}</p>

      {snapshot !== null && entries.length > 0 && (
        <div className={css.list} data-route-list="">
          {entries.map((entry, index) => (
            <RouteRow
              key={entry.id}
              t={t}
              entry={entry}
              index={index}
              total={entries.length}
              judgment={judgments.get(entry.id)}
              instance={instanceById.get(entry.instanceId)}
              locked={locked}
              onMove={move}
              onRemove={remove}
            />
          ))}
        </div>
      )}

      {snapshot !== null && entries.length === 0 && (
        <p className={css.empty} data-route-empty="">
          {t(KEY.routeEmpty)}
        </p>
      )}

      {readNote !== null && (
        <p className={css.note} role="status" data-route-note="read">
          {readNote}
        </p>
      )}
      {writeNote !== null && (
        <p className={css.note} role="alert" data-route-note="write">
          {writeNote}
        </p>
      )}

      <button
        type="button"
        className={css.addRow}
        data-route-add=""
        disabled={locked || snapshot === null}
        onClick={() => {
          setAddOpen(true)
        }}
      >
        {t(KEY.routeAdd)}
      </button>

      {addOpen && snapshot !== null && (
        <AddRouteDialog
          t={t}
          instances={snapshot.instances}
          models={snapshot.models}
          onCancel={() => {
            setAddOpen(false)
          }}
          onConfirm={addEntry}
        />
      )}
    </section>
  )
}

/** 单行 props：判定与实例都由面板按 `entryId` / `instanceId` 查表下发，行本身无状态。 */
interface RouteRowProps {
  t: (key: string) => string
  entry: RouteEntry
  index: number
  total: number
  /** 本条的判定（缺省 = 结论里还没出现该条目）。 */
  judgment: Judgment | undefined
  /** 本条指向的实例选择项（缺省 = 实例已不在列表里）。 */
  instance: RouteInstanceOption | undefined
  /** 写面锁（不可编辑态或已有写在飞）。 */
  locked: boolean
  /** 上移 / 下移（delta：-1 上移、1 下移）。 */
  onMove: (entryId: string, delta: -1 | 1) => void
  onRemove: (entryId: string) => void
}

function classes(...names: string[]): string {
  return names.filter((name) => name !== '').join(' ')
}

function RouteRow(props: RouteRowProps): JSX.Element {
  const { t, entry, index, total, judgment, instance, locked, onMove, onRemove } = props
  const first = index === 0
  const recommended = judgment?.kind === 'recommended'
  const broken = instance?.broken === true
  /** 判定给出的原始原因（= 该实例的额度原因；推荐 / 无判定时缺省）。 */
  const quotaReason: RouteSkipReason | undefined = judgment?.kind === 'skipped' ? judgment.reason : undefined
  /** 实际展示的原因：实例已损坏时恒为 `instance-broken`。 */
  const shownReason: RouteSkipReason | undefined = broken ? 'instance-broken' : quotaReason
  const tone: 'ok' | 'warn' | 'danger' | 'idle' = broken
    ? 'idle'
    : recommended
      ? 'ok'
      : quotaReason === undefined
        ? 'idle'
        : SKIP_TONES[quotaReason]
  const verdictText = shownReason !== undefined ? t(SKIP_KEYS[shownReason]) : recommended ? t(KEY.routeRecommended) : ''
  const effort = entry.reasoningEffort

  return (
    <div
      className={classes(css.row, first ? css.first : '', recommended ? css.recommended : '')}
      data-route-row=""
      data-route-entry-id={entry.id}
      data-route-first={first ? '' : undefined}
      data-route-recommended={recommended ? '' : undefined}
      data-route-broken={broken ? 'true' : 'false'}
    >
      <span className={css.idx} data-route-index="">
        {index + 1}
      </span>
      <div className={css.who}>
        <span
          className={classes(css.name, broken ? css.nameMuted : '')}
          data-route-instance=""
          data-route-name-muted={broken ? '' : undefined}
        >
          {instanceNameOf(instance, entry)}
        </span>
        {/* 次行三要素：模型 · 思考等级 · 时段声明；等级缺省（= 该模型默认档）时不伪造等级。*/}
        <span className={css.sub} data-route-sub="">
          <span className={css.mono}>{entry.model}</span>
          {effort !== undefined && effort !== '' && (
            <>
              <span className={css.sep}>{' · '}</span>
              <span>{effort}</span>
            </>
          )}
          <span className={css.sep}>{' · '}</span>
          <span>{t(WINDOW_KEYS[entry.window])}</span>
        </span>
      </div>
      <span
        className={classes(css.verdict, css[tone])}
        data-route-verdict=""
        data-route-reason={shownReason}
        data-route-quota-reason={quotaReason}
      >
        <span className={css.dot} />
        {verdictText}
      </span>
      <div className={css.ops}>
        {/* 箭头符号不带语言文案（字典没有上移/下移两键，本票不改 i18n 源文件）。*/}
        <button
          type="button"
          className={css.op}
          data-route-action="up"
          disabled={locked || first}
          onClick={() => {
            onMove(entry.id, -1)
          }}
        >
          ↑
        </button>
        <button
          type="button"
          className={css.op}
          data-route-action="down"
          disabled={locked || index === total - 1}
          onClick={() => {
            onMove(entry.id, 1)
          }}
        >
          ↓
        </button>
        <button
          type="button"
          className={classes(css.op, css.remove)}
          data-route-action="remove"
          disabled={locked}
          onClick={() => {
            onRemove(entry.id)
          }}
        >
          {t(KEY.instanceDelete)}
        </button>
      </div>
    </div>
  )
}

/** 新增弹窗 props：候选与写面都由面板下发，弹窗只做四步选择并交回一条新条目。 */
interface AddRouteDialogProps {
  t: (key: string) => string
  /** 实例选择项（第一级候选；额度类型作副标）。 */
  instances: readonly RouteInstanceOption[]
  /** `(provider, model)` 候选（第二级按所选实例的 provider 过滤）。 */
  models: readonly ModelCandidate[]
  /** 确认新增：交回一条**不含 id** 的新条目（id 由 host 生成）。 */
  onConfirm: (entry: NewRouteEntry) => void
  /** 取消：不改配置、不发请求。 */
  onCancel: () => void
}

function AddRouteDialog(props: AddRouteDialogProps): JSX.Element {
  const { t, instances, models, onConfirm, onCancel } = props
  const [instanceId, setInstanceId] = useState('')
  const [model, setModel] = useState('')
  const [effort, setEffort] = useState('')
  const [window, setWindow] = useState<RouteWindow>('both')

  const selected = instances.find((option) => option.id === instanceId)
  const candidates =
    selected === undefined ? [] : models.filter((candidate) => candidate.provider === selected.sourceProviderId)
  const ready = selected !== undefined && model !== '' && candidates.length > 0
  const noModels = selected !== undefined && candidates.length === 0
  /** 当前模型的思考等级候选（缺省 = 该模型没有等级可选）。 */
  const efforts = candidates.find((candidate) => candidate.model === model)?.efforts ?? []

  /** 确认：四步齐备才交回；`reasoningEffort` 留空则整键不出现（默认档）。 */
  function confirm(): void {
    if (!ready || selected === undefined) return
    const trimmed = effort.trim()
    onConfirm({
      instanceId: selected.id,
      model,
      ...(trimmed === '' ? {} : { reasoningEffort: trimmed }),
      window,
    })
  }

  return (
    <div className={css.overlay} data-route-add-dialog="">
      <div className={css.sheet} role="dialog" aria-label={t(KEY.routeAdd)}>
        <div className={css.sheetHead}>
          <h2 className={css.sheetTitle}>{t(KEY.routeAdd)}</h2>
        </div>

        <div className={css.body}>
          <div className={css.field} data-route-add-field="instance">
            <span className={css.fieldLabel}>{t(KEY.routePickInstance)}</span>
            <Select
              label={t(KEY.routePickInstance)}
              testId="route-add-instance"
              value={instanceId}
              placeholder={t(KEY.routePickInstance)}
              options={instances.map((option) => ({ value: option.id, label: optionNameOf(option) }))}
              onChange={(next) => {
                setInstanceId(next)
                setModel('')
                setEffort('')
              }}
            />
            {selected !== undefined && (
              <span className={css.subLabel} data-route-add-kind="">
                {t(kindKeyOf(selected.kind))}
              </span>
            )}
            {noModels && (
              <p className={css.missing} data-route-add-missing="models">
                {t(KEY.routeNoModels)}
              </p>
            )}
          </div>

          <div className={css.field} data-route-add-field="model">
            <span className={css.fieldLabel}>{t(KEY.routePickModel)}</span>
            <Select
              label={t(KEY.routePickModel)}
              testId="route-add-model"
              value={model}
              placeholder={t(KEY.routePickModel)}
              disabled={selected === undefined || candidates.length === 0}
              options={candidates.map((candidate) => ({ value: candidate.model, label: candidate.model }))}
              onChange={(next) => {
                setModel(next)
                setEffort('')
              }}
            />
          </div>

          <div className={css.field} data-route-add-field="effort">
            <span className={css.fieldLabel}>{t(KEY.routePickEffort)}</span>
            <select
              className={css.input}
              aria-label={t(KEY.routePickEffort)}
              data-route-add-effort=""
              value={effort}
              disabled={efforts.length === 0}
              onChange={(event) => {
                setEffort(event.target.value)
              }}
            >
              <option value="">{t(KEY.routeEffortDefault)}</option>
              {efforts.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>

          {/* —— 第四级：适用时段（三选一段控件，默认两者皆可） —— */}
          <div className={css.field} data-route-add-field="window">
            <span className={css.fieldLabel}>{t(KEY.routePickWindow)}</span>
            <div className={css.seg} role="group" aria-label={t(KEY.routePickWindow)}>
              {ROUTE_WINDOWS.map((candidate) => (
                <button
                  key={candidate}
                  type="button"
                  className={classes(css.segButton, candidate === window ? css.segActive : '')}
                  data-route-window={candidate}
                  aria-pressed={candidate === window}
                  onClick={() => {
                    setWindow(candidate)
                  }}
                >
                  {t(WINDOW_KEYS[candidate])}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={css.foot}>
          <button type="button" className={css.cancelButton} data-route-add-action="cancel" onClick={onCancel}>
            {t(KEY.instanceCancel)}
          </button>
          <button
            type="button"
            className={css.confirmButton}
            data-route-add-action="confirm"
            disabled={!ready}
            onClick={confirm}
          >
            {t(KEY.instanceConfirm)}
          </button>
        </div>
      </div>
    </div>
  )
}
