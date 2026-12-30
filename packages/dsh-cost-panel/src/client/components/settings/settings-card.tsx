/**
 * 设置卡（宿主按包配置槽 `plugins.bundle.config`）：宿主表单模型 + 单个保存。
 *
 * @module dsh-cost-panel/client/components/settings/settings-card
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  ActionRow,
  SettingsFieldRow,
  rowStatusTextOf,
  type ConfigCardProps,
  type FieldStatus,
  type SettingsFieldRowLabels,
  type StatusTier,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { ApiClient } from '../../behaviors/api.ts'
import { KEY } from '../../i18n/index.ts'
import { getCostPanelStore, useCostPanelState } from '../../behaviors/store.ts'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../shared/config-runtime.ts'
import { CONFIG_PROVIDER_KINDS } from '../../../shared/constants.ts'
import type { ProviderQuotaConfig, WindowDimension } from '../../../shared/types/index.ts'
import type { InstanceStateView, QuickAddSuggestion, UpdateInstancePayload } from '../../../shared/protocol.ts'
import { DEFAULT_LIMIT_MODE, type LimitMode } from '../../../shared/route.ts'
import { createRouteApi, type RouteApiClient } from '../../behaviors/route-api.ts'
import { ConfigProviderCard, type CardField } from './config-provider-card.tsx'
import { RoutePanel } from './route-panel.tsx'
import { AddProviderDialog, type AddProviderChoice } from './add-provider-dialog.tsx'
import { QuickAddDialog, type QuickAddFailure } from './quick-add-dialog.tsx'
import { isInstanceBroken, isPercentKind } from '../../behaviors/instance-kind.ts'
import { INSTANCE_DRAFT_FIELD, REFRESH_SELECT_FIELD } from './fields.ts'
import type { ThresholdKey } from './settings-model.ts'
import {
  createInstanceDraftControl,
  draftKeyOf,
  EMPTY_INSTANCE_DRAFT_STATE,
  isThresholdDraftValid,
  parseThresholdDraft,
  THRESHOLD_FIELD_BY_DIMENSION,
  type InstanceDraftControl,
  type InstanceDraftEntry,
  type InstanceDraftField,
  type InstanceDraftState,
} from './instance-draft.ts'
import css from './settings-card.module.css'

/** 卡 props：注册器派生的整页状态 / 草稿动作 / 取词，加上本包注入的 REST 面。 */
export interface SettingsCardProps extends ConfigCardProps {
  /** REST client（「刷新」、实例写面与删除经它使用）。 */
  api: ApiClient
  /** 额度路由 REST 面（缺省由 `createRouteApi` 建真实 client）。 */
  route?: RouteApiClient
  /** 页面模型注入的实例草稿控制桥（缺省时卡内自建，供直接挂载场景）。 */
  draftControl?: InstanceDraftControl
}

function errorCodeOf(reason: unknown): string {
  if (typeof reason === 'object' && reason !== null) {
    const code = (reason as { code?: unknown }).code
    if (typeof code === 'string' && code !== '') return code
  }
  return reason instanceof Error ? reason.message : String(reason)
}

/** 404 判定：同一条目上的第二次删除（双击）命中「后端已无该条目」——这是幂等的**已删**，不是失败。
 * 按 `status` 认，不 value-import 具体类（与 {@link errorCodeOf} 同纪律）。 */
function isAlreadyDeleted(reason: unknown): boolean {
  if (typeof reason !== 'object' || reason === null) return false
  return (reason as { status?: unknown }).status === 404
}

/** 「已更新」提示的存活时长（毫秒）：到时自动回 `idle`，与共享卡壳 `settings-card-shell.tsx` 的 `SAVED_HOLD_MS` 同值同纪律。 */
const SAVED_HOLD_MS = 2000

/** 行内反馈：状态 + 可选的失败原因文案。 */
interface RowFeedback {
  status: FieldStatus
  text?: string
}

/** 行内状态的记账键：同一实例的不同字段（三窗口阈值 + 实例名 + 限制模式）互不覆盖。 */
function slotOf(id: string, field: CardField): string {
  return `${id}:${field}`
}

/** 草稿字段 → 卡面行内状态键。 */
function cardFieldOfDraftField(field: InstanceDraftField): CardField {
  if (field === 'name') return 'label'
  if (field === 'limitMode') return 'limitMode'
  return THRESHOLD_FIELD_BY_DIMENSION[field]
}

/** 阈值键 → 窗口维度（与 {@link THRESHOLD_FIELD_BY_DIMENSION} 互逆）。 */
const DIMENSION_BY_THRESHOLD_FIELD: Readonly<Record<ThresholdKey, WindowDimension>> = {
  rollingMinAvailablePercent: 'rolling',
  weeklyMinAvailablePercent: 'weekly',
  monthlyMinAvailablePercent: 'monthly',
}

/** 实例卡字段行的个数（分组标题门槛的计数：订阅窗口类 5，绝对余额类 2）。损坏卡不渲染字段区，故计 0 —— 否则「只有损坏卡」的列表会凭空多出一个空标题。 */
function instanceFieldCountOf(instance: InstanceStateView): number {
  if (isInstanceBroken(instance)) return 0
  return (isPercentKind(instance) ? 3 : 0) + 2
}

/** 设置卡：刷新频率字段行 + 实例列表 + 额度路由列表。 */
export function SettingsCard(props: SettingsCardProps): JSX.Element {
  const { state, actions, t, api, route, draftControl: injectedDraftControl } = props
  const value = state.value ?? {}
  const editable = state.writable && !state.saving
  const savedRefresh = value['refreshMs']
  const refreshMs = typeof savedRefresh === 'number' ? savedRefresh : CONFIG_DEFAULTS.refreshMs
  /** 刷新频率的**草稿态**：控件渲染 `text`，复位启用态也按它判。已保存取值（`refreshMs`）只用于默认值回落，不占控件的取值位——否则选新档会弹回原档。 */
  const refreshField = state.field('refreshMs')

  /** 字段行控件文案（复位 / 非法 / 凭据状态）：全部取自本包字典。 */
  const labels: SettingsFieldRowLabels = {
    reset: t(KEY.settingsResetDefault),
    invalid: t(KEY.settingsInvalidValue),
    secretConfigured: t(KEY.settingsSecretConfigured),
    secretUnconfigured: t(KEY.settingsSecretUnconfigured),
    secretShow: t(KEY.settingsSecretShow),
    secretHide: t(KEY.settingsSecretHide),
  }

  const fallbackDraftControlRef = useRef<InstanceDraftControl | undefined>(undefined)
  const draftControl = injectedDraftControl ?? (fallbackDraftControlRef.current ??= createInstanceDraftControl())
  const storeState = useCostPanelState()
  const channelPeers = storeState.instances.map((instance) => instance.sourceProviderId)
  const [refreshNote, setRefreshNote] = useState<string | null>(null)
  /** 刷新结果的状态点档位（成功绿 / 失败红）：状态点与结果句同处动作行下的结果行。 */
  const [refreshTier, setRefreshTier] = useState<StatusTier | null>(null)
  const [deleteNote, setDeleteNote] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  /** 路由列表的重读节拍：限制模式落库后、以及「刷新」成功后各 +1。 */
  const [routeEpoch, setRouteEpoch] = useState(0)
  /** 写成功后的本地已保存值（命名空间快照不含实例，重读前先以本次写入结果为准）。 */
  const [savedNames, setSavedNames] = useState<Readonly<Record<string, string>>>({})
  const [savedThresholds, setSavedThresholds] = useState<Readonly<Record<string, ProviderQuotaConfig>>>({})
  const [rowStatus, setRowStatus] = useState<Readonly<Record<string, RowFeedback>>>({})
  const [draftState, setDraftState] = useState<InstanceDraftState>(EMPTY_INSTANCE_DRAFT_STATE)
  const draftSavingRef = useRef(false)
  const [addOpen, setAddOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddSubmitting, setQuickAddSubmitting] = useState(false)
  const [quickAddFailure, setQuickAddFailure] = useState<QuickAddFailure | undefined>(undefined)
  /** 本轮已成功创建的通道：立即从当前候选剔除，重读失败时继续挡住重复提交。 */
  const [quickAddAdded, setQuickAddAdded] = useState<ReadonlySet<string>>(() => new Set())
  /** 打开前的重读闸：状态是异步的，只有 ref 拦得住同帧连点。 */
  const quickAddOpeningRef = useRef(false)
  /** 提交闸：整轮创建（含其后的重读）期间忽略再次触发。 */
  const quickAddSubmitRef = useRef(false)
  const holdTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const liveRef = useRef(true)

  useEffect(
    () => () => {
      liveRef.current = false
      for (const timer of Object.values(holdTimersRef.current)) clearTimeout(timer)
      holdTimersRef.current = {}
    },
    [],
  )

  const markRow = useCallback((slot: string, status: FieldStatus, options: { text?: string; holdMs?: number } = {}) => {
    if (!liveRef.current) return
    const existing = holdTimersRef.current[slot]
    if (existing !== undefined) {
      clearTimeout(existing)
      delete holdTimersRef.current[slot]
    }
    const feedback: RowFeedback = options.text === undefined ? { status } : { status, text: options.text }
    setRowStatus((previous) => ({ ...previous, [slot]: feedback }))
    if (options.holdMs === undefined) return
    holdTimersRef.current[slot] = setTimeout(() => {
      delete holdTimersRef.current[slot]
      if (!liveRef.current) return
      setRowStatus((previous) => ({ ...previous, [slot]: { status: 'idle' } }))
    }, options.holdMs)
  }, [])

  const setNote = useCallback((text: string | null) => {
    if (!liveRef.current) return
    setDeleteNote(text)
  }, [])

  /** 刷新：进行中 disable；成功后让路由列表重读一次。 */
  const refreshNow = useCallback(async (): Promise<void> => {
    setRefreshing(true)
    setRefreshNote(null)
    setRefreshTier(null)
    try {
      await api.postRefresh()
      if (liveRef.current) setRouteEpoch((previous) => previous + 1)
      setRefreshNote(t(KEY.settingsRefreshDone))
      setRefreshTier('green')
    } catch (reason: unknown) {
      setRefreshNote(`${t(KEY.settingsRefreshFailed).replace('{code}', errorCodeOf(reason))}`)
      setRefreshTier('red')
    } finally {
      setRefreshing(false)
    }
  }, [api, t])

  const routeClient = useMemo<RouteApiClient>(() => route ?? createRouteApi(), [route])
  const [limitModes, setLimitModes] = useState<Readonly<Record<string, LimitMode>>>({})

  useEffect(() => {
    let live = true
    void routeClient
      .getRoute()
      .then((next) => {
        if (!live || !liveRef.current) return
        setLimitModes(next.config.limitModeByInstance)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [routeClient])

  const thresholdsOf = (instance: InstanceStateView): ProviderQuotaConfig => ({
    ...DEFAULT_QUOTA_CONFIG,
    ...instance.thresholds,
    ...savedThresholds[instance.id],
  })

  const savedLabelOf = (instance: InstanceStateView): string => savedNames[instance.id] ?? instance.label

  let draftInvalid = false
  for (const entry of draftState.values.values()) {
    if (entry.thresholds === undefined) continue
    for (const text of Object.values(entry.thresholds)) {
      if (text !== undefined && !isThresholdDraftValid(text)) {
        draftInvalid = true
        break
      }
    }
    if (draftInvalid) break
  }
  const draftDirty = draftState.dirty.size > 0

  const actionsRef = useRef(actions)
  actionsRef.current = actions
  const stagedModeRef = useRef<'none' | 'dirty' | 'invalid'>('none')
  useEffect(() => {
    if (!state.writable) return
    const mode: 'none' | 'dirty' | 'invalid' = draftInvalid ? 'invalid' : draftDirty ? 'dirty' : 'none'
    if (mode === stagedModeRef.current || state.saving) return
    if (mode === 'invalid') actionsRef.current.edit(INSTANCE_DRAFT_FIELD, '2')
    else if (mode === 'dirty') actionsRef.current.edit(INSTANCE_DRAFT_FIELD, '1')
    else actionsRef.current.reset(INSTANCE_DRAFT_FIELD)
    stagedModeRef.current = mode
  }, [state.writable, state.saving, draftDirty, draftInvalid])

  const clearDraftFields = (id: string, fields: readonly InstanceDraftField[]): void => {
    setDraftState((previous) => {
      const entry = previous.values.get(id)
      if (entry === undefined) return previous
      const nextEntry: InstanceDraftEntry = { ...entry }
      const nextDirty = new Set(previous.dirty)
      for (const field of fields) {
        nextDirty.delete(draftKeyOf(id, field))
        if (field === 'name') {
          delete nextEntry.name
        } else if (field === 'limitMode') {
          delete nextEntry.limitMode
        } else if (nextEntry.thresholds !== undefined) {
          const nextThresholds = { ...nextEntry.thresholds }
          delete nextThresholds[field]
          if (Object.keys(nextThresholds).length === 0) delete nextEntry.thresholds
          else nextEntry.thresholds = nextThresholds
        }
      }
      const nextValues = new Map(previous.values)
      if (nextEntry.name === undefined && nextEntry.limitMode === undefined && nextEntry.thresholds === undefined) {
        nextValues.delete(id)
      } else {
        nextValues.set(id, nextEntry)
      }
      return { values: nextValues, dirty: nextDirty }
    })
  }

  const saveFailedText = (reason: unknown): string => t(KEY.instanceUpdateFailed).replace('{code}', errorCodeOf(reason))

  const saveInstanceDrafts = async (): Promise<boolean> => {
    if (draftSavingRef.current) return false
    if (draftState.dirty.size === 0) return true
    if (draftInvalid) return false
    interface DraftPlan {
      instance: InstanceStateView
      label?: string
      thresholds?: ProviderQuotaConfig
      limitMode?: LimitMode
      fields: InstanceDraftField[]
    }
    const plans: DraftPlan[] = []
    for (const instance of storeState.instances) {
      const entry = draftState.values.get(instance.id)
      if (entry === undefined) continue
      const fields: InstanceDraftField[] = []
      let label: string | undefined
      let thresholds: ProviderQuotaConfig | undefined
      let limitMode: LimitMode | undefined
      if (entry.name !== undefined && draftState.dirty.has(draftKeyOf(instance.id, 'name'))) {
        const nextLabel = entry.name.trim()
        if (nextLabel !== savedLabelOf(instance)) {
          label = nextLabel
          fields.push('name')
        }
      }
      if (entry.limitMode !== undefined && draftState.dirty.has(draftKeyOf(instance.id, 'limitMode'))) {
        const savedMode = limitModes[instance.id] ?? DEFAULT_LIMIT_MODE
        if (entry.limitMode !== savedMode) {
          limitMode = entry.limitMode
          fields.push('limitMode')
        }
      }
      if (entry.thresholds !== undefined) {
        const currentSaved = thresholdsOf(instance)
        let nextThresholds: ProviderQuotaConfig | undefined
        for (const dimension of Object.keys(entry.thresholds) as WindowDimension[]) {
          if (!draftState.dirty.has(draftKeyOf(instance.id, dimension))) continue
          const text = entry.thresholds[dimension]
          if (text === undefined) continue
          const field = THRESHOLD_FIELD_BY_DIMENSION[dimension]
          const parsed = parseThresholdDraft(text)
          if (parsed === undefined) return false
          if (parsed === currentSaved[field]) continue
          nextThresholds ??= { ...currentSaved }
          nextThresholds[field] = parsed
          fields.push(dimension)
        }
        thresholds = nextThresholds
      }
      if (fields.length > 0) {
        plans.push({
          instance,
          ...(label === undefined ? {} : { label }),
          ...(thresholds === undefined ? {} : { thresholds }),
          ...(limitMode === undefined ? {} : { limitMode }),
          fields,
        })
      }
    }
    if (plans.length === 0) return true
    draftSavingRef.current = true
    let allOk = true
    try {
      for (const plan of plans) {
        const id = plan.instance.id
        const updateFields = plan.fields.filter((field) => field !== 'limitMode')
        const labelPatch = plan.label
        const thresholdsPatch = plan.thresholds
        if (labelPatch !== undefined || thresholdsPatch !== undefined) {
          const patch: UpdateInstancePayload = {
            ...(labelPatch === undefined ? {} : { label: labelPatch }),
            ...(thresholdsPatch === undefined ? {} : { thresholds: thresholdsPatch }),
          }
          try {
            await api.updateInstance(id, patch)
            if (labelPatch !== undefined) setSavedNames((previous) => ({ ...previous, [id]: labelPatch }))
            if (thresholdsPatch !== undefined)
              setSavedThresholds((previous) => ({ ...previous, [id]: thresholdsPatch }))
            clearDraftFields(id, updateFields)
            for (const field of updateFields) {
              markRow(slotOf(id, cardFieldOfDraftField(field)), 'saved', { holdMs: SAVED_HOLD_MS })
            }
          } catch (reason: unknown) {
            allOk = false
            const text = saveFailedText(reason)
            for (const field of updateFields) {
              markRow(slotOf(id, cardFieldOfDraftField(field)), 'error', { text })
            }
          }
        }
        const limitPatch = plan.limitMode
        if (limitPatch !== undefined) {
          try {
            const next = await routeClient.postLimitMode({ instanceId: id, mode: limitPatch })
            if (liveRef.current) {
              setLimitModes(next.config.limitModeByInstance)
              setRouteEpoch((previous) => previous + 1)
            }
            clearDraftFields(id, ['limitMode'])
            markRow(slotOf(id, 'limitMode'), 'saved', { holdMs: SAVED_HOLD_MS })
          } catch (reason: unknown) {
            allOk = false
            markRow(slotOf(id, 'limitMode'), 'error', { text: saveFailedText(reason) })
          }
        }
      }
    } finally {
      draftSavingRef.current = false
    }
    return allOk
  }

  const saveDraftRef = useRef<() => Promise<boolean>>(async () => false)
  saveDraftRef.current = saveInstanceDrafts
  useEffect(() => {
    draftControl.setSave(() => saveDraftRef.current())
    return () => {
      draftControl.setSave(null)
    }
  }, [draftControl])

  const editNameDraft = (id: string, text: string): void => {
    const instance = storeState.instances.find((candidate) => candidate.id === id)
    if (instance === undefined) return
    setDraftState((previous) => {
      const entry: InstanceDraftEntry = { ...previous.values.get(id), name: text }
      const dirty = new Set(previous.dirty)
      const key = draftKeyOf(id, 'name')
      if (text.trim() === savedLabelOf(instance)) dirty.delete(key)
      else dirty.add(key)
      const values = new Map(previous.values)
      values.set(id, entry)
      return { values, dirty }
    })
  }

  const editLimitModeDraft = (id: string, mode: LimitMode): void => {
    const savedMode = limitModes[id] ?? DEFAULT_LIMIT_MODE
    setDraftState((previous) => {
      const entry: InstanceDraftEntry = { ...previous.values.get(id), limitMode: mode }
      const dirty = new Set(previous.dirty)
      const key = draftKeyOf(id, 'limitMode')
      if (mode === savedMode) dirty.delete(key)
      else dirty.add(key)
      const values = new Map(previous.values)
      values.set(id, entry)
      return { values, dirty }
    })
  }

  const editThresholdDraft = (id: string, field: ThresholdKey, text: string): void => {
    const instance = storeState.instances.find((candidate) => candidate.id === id)
    if (instance === undefined) return
    const dimension = DIMENSION_BY_THRESHOLD_FIELD[field]
    const saved = thresholdsOf(instance)[field]
    const normalized = text.replaceAll('\u200B', '')
    setDraftState((previous) => {
      const existing = previous.values.get(id) ?? {}
      const thresholds = { ...existing.thresholds, [dimension]: normalized }
      const entry: InstanceDraftEntry = { ...existing, thresholds }
      const dirty = new Set(previous.dirty)
      const key = draftKeyOf(id, dimension)
      const parsed = parseThresholdDraft(normalized)
      if (parsed !== undefined && parsed === saved) dirty.delete(key)
      else dirty.add(key)
      const values = new Map(previous.values)
      values.set(id, entry)
      return { values, dirty }
    })
  }

  const resetDraftField = (id: string, field: InstanceDraftField): void => {
    const instance = storeState.instances.find((candidate) => candidate.id === id)
    if (instance === undefined) return
    setDraftState((previous) => {
      const existing = previous.values.get(id) ?? {}
      const entry: InstanceDraftEntry = { ...existing }
      const dirty = new Set(previous.dirty)
      const key = draftKeyOf(id, field)
      if (field === 'name') {
        entry.name = ''
        if (savedLabelOf(instance) === '') dirty.delete(key)
        else dirty.add(key)
      } else if (field === 'limitMode') {
        entry.limitMode = DEFAULT_LIMIT_MODE
        if ((limitModes[id] ?? DEFAULT_LIMIT_MODE) === DEFAULT_LIMIT_MODE) dirty.delete(key)
        else dirty.add(key)
      } else {
        const thresholdField = THRESHOLD_FIELD_BY_DIMENSION[field]
        const defaultText = String(DEFAULT_QUOTA_CONFIG[thresholdField])
        entry.thresholds = { ...existing.thresholds, [field]: defaultText }
        if (thresholdsOf(instance)[thresholdField] === DEFAULT_QUOTA_CONFIG[thresholdField]) dirty.delete(key)
        else dirty.add(key)
      }
      const values = new Map(previous.values)
      values.set(id, entry)
      return { values, dirty }
    })
  }

  /** 确认新增：创建 → 重读 `/state` → 关窗（顺序固定）。 */
  const createInstance = useCallback(
    (choice: AddProviderChoice): void => {
      void api
        .createInstance({ sourceProviderId: choice.sourceProviderId, kind: choice.kind })
        .then(async () => {
          await getCostPanelStore()?.reload()
          setAddOpen(false)
        })
        .catch(() => {})
    },
    [api],
  )

  /** 打开快速添加：先重读 `/state` 拿最新候选与实例（刷新期间忽略重复点击），再开窗；不开窗就不创建。 */
  const openQuickAdd = useCallback(async (): Promise<void> => {
    if (quickAddOpeningRef.current) return
    quickAddOpeningRef.current = true
    const store = getCostPanelStore()
    try {
      await store?.reload()
    } finally {
      quickAddOpeningRef.current = false
    }
    if (!liveRef.current) return
    // 重读成功即回到「host 说了算」：本地成功集合只在重读失败期间兜底，不把后来删掉的通道永久藏住。
    if (store?.getState().status !== 'error') setQuickAddAdded(new Set())
    setQuickAddFailure(undefined)
    setQuickAddOpen(true)
  }, [])

  /** 确认创建：按候选顺序逐条 POST，单项失败不中断；成功项先记入本地集合并剔出当前候选，全部成功关窗，有失败则留在弹窗可重试。 */
  const createQuickAdd = useCallback(
    async (selected: readonly QuickAddSuggestion[]): Promise<void> => {
      if (quickAddSubmitRef.current || selected.length === 0) return
      quickAddSubmitRef.current = true
      setQuickAddSubmitting(true)
      setQuickAddFailure(undefined)
      const added: QuickAddSuggestion[] = []
      const failed: QuickAddSuggestion[] = []
      try {
        for (const suggestion of selected) {
          try {
            await api.createInstance({ sourceProviderId: suggestion.providerId, kind: suggestion.kind })
            added.push(suggestion)
          } catch {
            failed.push(suggestion)
          }
        }
        if (added.length > 0 && liveRef.current) {
          setQuickAddAdded((previous) => {
            const next = new Set(previous)
            for (const suggestion of added) next.add(suggestion.providerId)
            return next
          })
        }
        // 一条都没成功时实例列表未变：不重读，直接由弹窗给出「全部失败」提示。
        if (added.length > 0) {
          const store = getCostPanelStore()
          await store?.reload()
          const snapshot = store?.getState()
          if (snapshot !== undefined && snapshot.status === 'error') {
            setNote(
              `${t(KEY.instanceReloadFailed).replace('{code}', errorCodeOf(snapshot.lastError ?? 'unknown-error'))}`,
            )
          } else if (liveRef.current) {
            // 重读成功：候选以 host 的新快照为准，本地兜底集合退场。
            setQuickAddAdded(new Set())
          }
        }
      } finally {
        quickAddSubmitRef.current = false
        if (liveRef.current) setQuickAddSubmitting(false)
      }
      if (!liveRef.current) return
      if (failed.length === 0) {
        setQuickAddOpen(false)
        setQuickAddFailure(undefined)
        return
      }
      setQuickAddFailure({ added: added.length, failed })
    },
    [api, setNote, t],
  )

  /** 删除：端点 → 本地摘除 → 重读；失败不摘卡、不重读，只留一条原因说明。 */
  const removeInstance = useCallback(
    (id: string): void => {
      setNote(null)
      void api
        .removeInstance(id)
        .then(async () => {
          const store = getCostPanelStore()
          store?.dropInstance(id)
          await store?.reload()
          const snapshot = store?.getState()
          if (snapshot !== undefined && snapshot.status === 'error') {
            setNote(
              `${t(KEY.instanceReloadFailed).replace('{code}', errorCodeOf(snapshot.lastError ?? 'unknown-error'))}`,
            )
          }
        })
        .catch((reason: unknown) => {
          // 双击的第二次落在 404：条目已被前一次删除落盘，判为「已删」，不给假失败提示。
          if (isAlreadyDeleted(reason)) {
            setNote(null)
            return
          }
          setNote(`${t(KEY.instanceDeleteFailed).replace('{code}', errorCodeOf(reason))}`)
        })
    },
    [api, setNote, t],
  )

  /** 弹窗候选项：`/state` 的建议投影减去本轮已成功创建的通道（不依赖重读成功）。 */
  const quickAddCandidates = storeState.quickAddSuggestions.filter(
    (suggestion) => !quickAddAdded.has(suggestion.providerId),
  )

  /** 分组标题门槛：所辖字段（各实例卡字段行合计）超过五个才出现。 */
  const instanceFieldCount = storeState.instances.reduce((sum, instance) => sum + instanceFieldCountOf(instance), 0)

  return (
    <div className={css.card} data-cost-panel-card="">
      {/* 刷新频率：字段行（下拉），进宿主草稿、点底部「保存」才落盘。*/}
      <SettingsFieldRow
        spec={REFRESH_SELECT_FIELD}
        value={refreshMs}
        text={refreshField.text}
        invalid={refreshField.invalid}
        disabled={!editable}
        labels={labels}
        t={t}
        onEdit={(next) => {
          actions.edit('refreshMs', next)
        }}
        onReset={() => {
          actions.reset('refreshMs')
        }}
      />

      {/* 刷新：运行期动作（不经配置草稿）。行形态由共享 `ActionRow` 唯一产出：行内只有一枚动作按钮，状态点与结果句落动作行下的结果行。
          它仍是卡的顶层子节点；顶边那条分隔线由样式模块直接挂在它身上（本卡唯一一条顶层线）。*/}
      <ActionRow
        result={refreshNote ?? undefined}
        statusTier={refreshTier ?? undefined}
        action={{
          label: t(KEY.settingsRefreshNow),
          disabled: refreshing,
          onClick: () => {
            void refreshNow()
          },
        }}
      />

      {instanceFieldCount > 5 && (
        <h3 className={css.groupTitle} data-group-title="">
          {t(KEY.settingsProvidersTitle)}
        </h3>
      )}

      <div className={css.instanceList} data-instance-list="">
        {storeState.instances.length === 0 ? (
          <p className={css.empty} data-instance-empty="">
            {t(KEY.instanceEmpty)}
          </p>
        ) : (
          storeState.instances.map((instance) => {
            const savedName = savedNames[instance.id]
            const effectiveInstance = savedName === undefined ? instance : { ...instance, label: savedName }
            return (
              <ConfigProviderCard
                key={instance.id}
                instance={effectiveInstance}
                peers={channelPeers}
                thresholds={thresholdsOf(instance)}
                t={t}
                disabled={!editable}
                statusOf={(field) => {
                  const feedback = rowStatus[slotOf(instance.id, field)]
                  const status: FieldStatus = feedback?.status ?? 'idle'
                  return { status, statusText: feedback?.text ?? rowStatusTextOf(t, status) }
                }}
                draft={draftState.values.get(instance.id)}
                onNameDraft={editNameDraft}
                onLimitModeDraft={editLimitModeDraft}
                onThresholdDraft={editThresholdDraft}
                onResetDraft={resetDraftField}
                onDelete={removeInstance}
                limitMode={limitModes[instance.id]}
              />
            )
          })
        )}
        {deleteNote !== null && (
          <p className={css.listNote} role="alert" data-instance-delete-note="">
            <span>{deleteNote}</span>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              data-instance-delete-note-close=""
              onClick={() => {
                setNote(null)
              }}
            >
              {t(KEY.instanceClose)}
            </Button>
          </p>
        )}
        {/* 入口行：手动新增与快速添加同处一行、同一层级；快速添加先重读再开窗，取消/关闭不创建。 */}
        <div className={css.addSlot} data-instance-actions="">
          <Button
            variant="outline"
            size="sm"
            type="button"
            data-instance-add=""
            disabled={!editable}
            onClick={() => {
              setAddOpen(true)
            }}
          >
            {t(KEY.instanceAdd)}
          </Button>
          <Button
            variant="outline"
            size="sm"
            type="button"
            data-instance-quick-add=""
            disabled={!editable}
            onClick={() => {
              void openQuickAdd()
            }}
          >
            {t(KEY.quickAdd)}
          </Button>
        </div>
      </div>

      <RoutePanel key={routeEpoch} t={t} disabled={!editable} route={routeClient} />

      {addOpen && (
        <AddProviderDialog
          providers={storeState.providerCandidates}
          kinds={CONFIG_PROVIDER_KINDS}
          unavailable={storeState.providerUnavailable}
          t={t}
          onConfirm={createInstance}
          onCancel={() => {
            setAddOpen(false)
          }}
        />
      )}

      {quickAddOpen && (
        <QuickAddDialog
          suggestions={quickAddCandidates}
          t={t}
          submitting={quickAddSubmitting}
          failure={quickAddFailure}
          onConfirm={(selected) => {
            void createQuickAdd(selected)
          }}
          onCancel={() => {
            setQuickAddOpen(false)
            setQuickAddFailure(undefined)
          }}
        />
      )}
    </div>
  )
}
