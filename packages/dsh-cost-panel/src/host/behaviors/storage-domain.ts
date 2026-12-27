/**
 * `cost_panel` 持久化领域声明与记录校验：领域身份与版本、单表 `state` 的固定键 `current`、
 * 镜像既有实例/路由字段语义的 zod 记录 schema，以及写入前与导入前共用的校验入口；
 * 同文件提供该领域的 store：状态机、幂等单开、就绪前导入、同步读快照、经本地队列串行的异步写与幂等关闭。
 *
 * @module dsh-cost-panel/host/behaviors/storage-domain
 */
import { defineDomain, domainTable, type Domain } from '@deepseek-ai/dsh-storage-domain'
// zod 经 `zod` 别名调用：本文件是 design 指定的 zod 记录 schema，不属 `Config` schema 主体，避免按字面 `z.object` 误落 `Config` schema 判据。
import { z as zod } from 'zod'
import { DEFAULT_INSTANCE_LABEL, DEFAULT_QUOTA_CONFIG } from '../../shared/config-runtime.ts'
import { DEFAULT_ROUTE_WINDOW, LIMIT_MODES, ROUTE_WINDOWS, type RouteConfig } from '../../shared/route.ts'
import { type ConfigProviderInstance } from '../../shared/types/index.ts'
import { CONFIG_PROVIDER_KINDS } from '../../shared/constants.ts'

/** 领域名：宿主按 `UNIT_NAME_RE`（`[a-z][a-z0-9_]*`）校验，不允许连字符。 */
export const COST_PANEL_DOMAIN_NAME = 'cost_panel'

/** 领域格式版本：本版不声明兼容旧版本，未来 schema 变更靠升版本或另设迁移。 */
export const COST_PANEL_DOMAIN_VERSION = 1

/** 唯一的表名。 */
export const STATE_TABLE = 'state'

/** 唯一的记录键：整份状态是一张记录，不随数据变化。 */
export const STATE_KEY = 'current'

const instanceThresholdsSchema = zod.object({
  rollingMinAvailablePercent: zod.number().min(0).max(100).default(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent),
  weeklyMinAvailablePercent: zod.number().min(0).max(100).default(DEFAULT_QUOTA_CONFIG.weeklyMinAvailablePercent),
  monthlyMinAvailablePercent: zod.number().min(0).max(100).default(DEFAULT_QUOTA_CONFIG.monthlyMinAvailablePercent),
})

/** 单张实例 schema：`id` / `sourceProviderId` / `kind` 必填，`label` 与 `thresholds` 带默认（键序同 `ConfigProviderInstance`）。 */
export const configProviderInstanceSchema = zod.object({
  id: zod.string(),
  label: zod.string().default(DEFAULT_INSTANCE_LABEL),
  sourceProviderId: zod.string().min(1),
  kind: zod.enum(CONFIG_PROVIDER_KINDS),
  thresholds: instanceThresholdsSchema.default(() => ({ ...DEFAULT_QUOTA_CONFIG })),
})

const routeEntrySchema = zod.object({
  id: zod.string(),
  instanceId: zod.string(),
  model: zod.string(),
  /** 缺省 = 该模型默认档，不伪造具体等级。 */
  reasoningEffort: zod.string().optional(),
  window: zod.enum(ROUTE_WINDOWS).default(DEFAULT_ROUTE_WINDOW),
})

/** 路由 schema：条目数组顺序即优先级；限制模式映射的孤儿键（实例已删）原样保留，不在此清理。 */
export const routeConfigSchema = zod.object({
  entries: zod.array(routeEntrySchema).default(() => []),
  limitModeByInstance: zod.record(zod.string(), zod.enum(LIMIT_MODES)).default(() => ({})),
})

/**
 * 状态记录 schema：`configProviders` 与 `route` 都**不带默认值**——字段缺失表示「从未持久化」
 * （旧 `providers` 行迁移规则仍生效、路由取默认），与已持久化的空数组/空映射严格区分。
 */
export const costPanelDomainStateSchema = zod.object({
  configProviders: zod.array(configProviderInstanceSchema).optional(),
  route: routeConfigSchema.optional(),
})

/** 持久化记录（`state/current` 的值）：任一字段缺失与 `[]` 语义不同。 */
export type CostPanelDomainState = zod.infer<typeof costPanelDomainStateSchema>

/**
 * 写入前与导入前共用的记录校验入口。
 *
 * @param value - 待校验的记录（未知键按 zod 默认剥离）。
 * @returns 校验后的记录；字段缺失保持缺失，不做默认值填充。
 * @throws zod 的校验错误：`issues[].path` 指向出错字段，调用方可原样上抛或映射领域错误。
 */
export function parseCostPanelDomainState(value: unknown): CostPanelDomainState {
  return costPanelDomainStateSchema.parse(value)
}

/** `cost_panel` 领域声明：版本 1、单表 `state`（唯一键 `current`）。存量记录不合法时 `open` 直接拒绝，不备份跳过。 */
export const costPanelDomainSpec = defineDomain({
  name: COST_PANEL_DOMAIN_NAME,
  version: COST_PANEL_DOMAIN_VERSION,
  tables: {
    [STATE_TABLE]: domainTable<typeof STATE_KEY, CostPanelDomainState>(costPanelDomainStateSchema),
  },
})

/** 宿主领域设施的最小面：store 只用 `open`，真实设施与内存夹具都满足。 */
export interface StorageDomainFacilitySeam {
  open(spec: typeof costPanelDomainSpec): Promise<Domain<typeof costPanelDomainSpec>>
}

/** store 状态机：`unavailable` 含服务缺席与已关闭，`failed` 表示同一实例内保持可观测失败。 */
export type CostPanelStoreStatus = 'unavailable' | 'opening' | 'ready' | 'failed'

/** 同步读快照：就绪时给出域表当前记录（缺记录为空记录），否则只报未就绪。 */
export type CostPanelStoreSnapshot =
  | { readonly ready: true; readonly state: CostPanelDomainState }
  | { readonly ready: false }

/** store 的外部依赖：惰性取服务、导入规划、告警出口与就绪回调。 */
export interface CostPanelDomainStoreDeps {
  storageDomain(): StorageDomainFacilitySeam | undefined
  planImport(existing: CostPanelDomainState | undefined): CostPanelDomainState | undefined
  warn(message: string, error?: unknown): void
  onReady?(): void
}

/** 领域存储对外服务：状态、同步快照、幂等单开/关闭、就绪监听与两个写面。 */
export interface CostPanelDomainStore {
  status(): CostPanelStoreStatus
  lastError(): unknown
  ensureReady(): Promise<boolean>
  onReady(listener: () => void): () => void
  snapshot(): CostPanelStoreSnapshot
  writeConfigProviders(next: ConfigProviderInstance[]): Promise<void>
  writeRoute(next: RouteConfig): Promise<void>
  close(): Promise<void>
}

/** 读取错误对象上的稳定错误码（域层与后端错误的共同字段），无码时返回 `undefined`。 */
function errorCodeOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined
  const { code } = error as { code?: unknown }
  return typeof code === 'string' ? code : undefined
}

/**
 * 建一个领域 store：惰性取宿主设施、单开幂等、就绪前单次导入、同步读快照与幂等关闭。
 *
 * @param deps - 服务读取、导入规划、告警出口与就绪回调。
 * @returns 新的 store 实例；同一实例至多持有一个打开的领域句柄。
 */
export function createCostPanelStore(deps: CostPanelDomainStoreDeps): CostPanelDomainStore {
  let phase: CostPanelStoreStatus = 'unavailable'
  let failure: unknown
  let retryableFailure = false
  let handle: Domain<typeof costPanelDomainSpec> | undefined
  let opening: Promise<boolean> | undefined
  let closing: Promise<void> | undefined
  let releasing: Promise<void> | undefined
  let disposeRequested = false
  let warnedMissingService = false
  let queue: Promise<void> = Promise.resolve()
  const readyListeners = new Set<() => void>()

  function notifyReady(): void {
    for (const listener of [...readyListeners]) {
      try {
        listener()
      } catch (error) {
        deps.warn('cost_panel 领域就绪监听器抛错，已忽略', error)
      }
    }
    try {
      deps.onReady?.()
    } catch (error) {
      deps.warn('cost_panel 领域就绪回调抛错，已忽略', error)
    }
  }

  function markFailed(message: string, error: unknown, retryable: boolean): void {
    if (disposeRequested) {
      deps.warn(message, error)
      return
    }
    failure = error
    retryableFailure = retryable
    phase = 'failed'
    deps.warn(message, error)
  }

  function releaseHandle(reason: string): void {
    const current = handle
    handle = undefined
    if (current === undefined) return
    releasing = current.close().catch((error: unknown) => {
      deps.warn(`${reason}：关闭领域句柄失败`, error)
    })
  }

  async function importInto(opened: Domain<typeof costPanelDomainSpec>): Promise<boolean> {
    let existing: CostPanelDomainState | undefined
    try {
      existing = opened.table(STATE_TABLE).get(STATE_KEY)
    } catch (error) {
      markFailed('cost_panel 领域当前记录读取失败', error, errorCodeOf(error) === 'unknown-state')
      releaseHandle('读取失败')
      return false
    }

    let planned: CostPanelDomainState | undefined
    try {
      planned = deps.planImport(existing)
    } catch (error) {
      markFailed('cost_panel 旧值导入规划失败，旧配置键保留', error, false)
      return false
    }
    if (planned === undefined) return true

    let parsed: CostPanelDomainState
    try {
      parsed = costPanelDomainStateSchema.parse(planned)
    } catch (error) {
      markFailed('cost_panel 导入记录未通过校验，旧配置键保留', error, false)
      return false
    }

    try {
      await opened.table(STATE_TABLE).put(STATE_KEY, parsed)
    } catch (error) {
      const quarantined = errorCodeOf(error) === 'unknown-state'
      markFailed('cost_panel 导入记录持久化失败，旧配置键保留', error, quarantined)
      if (quarantined) releaseHandle('导入失败')
      return false
    }
    return true
  }

  async function openDomain(): Promise<boolean> {
    const facility = deps.storageDomain()
    if (facility === undefined) {
      phase = 'unavailable'
      if (!warnedMissingService) {
        warnedMissingService = true
        deps.warn('宿主未提供领域存储服务：实例与路由的读写暂不可用，读取回落旧配置')
      }
      return false
    }

    if (releasing !== undefined) {
      await releasing
      releasing = undefined
    }
    phase = 'opening'
    let opened: Domain<typeof costPanelDomainSpec>
    try {
      opened = await facility.open(costPanelDomainSpec)
    } catch (error) {
      markFailed(`cost_panel 领域打开失败（${errorCodeOf(error) ?? 'unknown'}）`, error, false)
      return false
    }
    handle = opened

    if (!(await importInto(opened))) return false
    if (disposeRequested) {
      phase = 'unavailable'
      return false
    }

    failure = undefined
    retryableFailure = false
    phase = 'ready'
    notifyReady()
    return true
  }

  function ensureReady(): Promise<boolean> {
    if (disposeRequested) return Promise.resolve(false)
    if (phase === 'ready') return Promise.resolve(true)
    if (phase === 'failed' && !retryableFailure) return Promise.resolve(false)
    if (opening !== undefined) return opening
    const attempt = openDomain()
      .catch((error: unknown) => {
        markFailed('cost_panel 领域打开过程抛错', error, false)
        return false
      })
      .finally(() => {
        if (opening === attempt) opening = undefined
      })
    opening = attempt
    return attempt
  }

  function snapshot(): CostPanelStoreSnapshot {
    if (disposeRequested || phase !== 'ready' || handle === undefined) return { ready: false }
    try {
      return { ready: true, state: handle.table(STATE_TABLE).get(STATE_KEY) ?? {} }
    } catch (error) {
      markFailed('cost_panel 领域当前记录读取失败', error, errorCodeOf(error) === 'unknown-state')
      releaseHandle('读取失败')
      return { ready: false }
    }
  }

  function notReady(): Error {
    return new Error('cost_panel 领域未就绪：实例与路由的写入暂不可用')
  }

  /** 合并单字段补丁：补丁由写入前校验产出、只含本次字段，另一字段取当前记录。 */
  function mergeField(current: CostPanelDomainState, patch: CostPanelDomainState): CostPanelDomainState {
    if (patch.configProviders !== undefined) return { ...current, configProviders: patch.configProviders }
    if (patch.route !== undefined) return { ...current, route: patch.route }
    return current
  }

  function enqueueWrite(job: () => Promise<void>): Promise<void> {
    if (disposeRequested) return Promise.reject(notReady())
    const run = queue.then(job)
    queue = run.then(
      () => {},
      () => {},
    )
    return run
  }

  /** 队列槽位内的提交：现有记录走 `update` 原子读改写，首次写入走 `put` 整体创建。 */
  async function commitField(mutate: (current: CostPanelDomainState) => CostPanelDomainState): Promise<void> {
    const domain = handle
    if (domain === undefined) throw notReady()
    const table = domain.table(STATE_TABLE)
    try {
      if (table.get(STATE_KEY) === undefined) {
        await table.put(STATE_KEY, costPanelDomainStateSchema.parse(mutate({})))
      } else {
        await table.update(STATE_KEY, (current) => costPanelDomainStateSchema.parse(mutate(current)))
      }
    } catch (error) {
      if (errorCodeOf(error) === 'unknown-state') {
        markFailed('cost_panel 领域写入遇到未知状态，已标记失败并尽力释放句柄', error, true)
        releaseHandle('写入失败')
      } else {
        deps.warn('cost_panel 领域写入失败，内存保持写入前状态', error)
      }
      throw error
    }
  }

  async function writeConfigProviders(next: ConfigProviderInstance[]): Promise<void> {
    if (!(await ensureReady())) throw notReady()
    const patch = costPanelDomainStateSchema.parse({ configProviders: next })
    await enqueueWrite(() => commitField((current) => mergeField(current, patch)))
  }

  async function writeRoute(next: RouteConfig): Promise<void> {
    if (!(await ensureReady())) throw notReady()
    const patch = costPanelDomainStateSchema.parse({ route: next })
    await enqueueWrite(() => commitField((current) => mergeField(current, patch)))
  }

  function onReady(listener: () => void): () => void {
    readyListeners.add(listener)
    return () => {
      readyListeners.delete(listener)
    }
  }

  function close(): Promise<void> {
    if (closing !== undefined) return closing
    disposeRequested = true
    phase = 'unavailable'
    readyListeners.clear()
    closing = (async () => {
      try {
        const pendingOpen = opening
        if (pendingOpen !== undefined) await pendingOpen.catch(() => false)
        await queue.catch(() => {})
        if (releasing !== undefined) await releasing
        const current = handle
        handle = undefined
        if (current !== undefined) {
          await current.close().catch((error: unknown) => {
            deps.warn('cost_panel 领域关闭失败', error)
          })
        }
      } finally {
        phase = 'unavailable'
        failure = undefined
        retryableFailure = false
      }
    })()
    return closing
  }

  return {
    status: () => phase,
    lastError: () => failure,
    ensureReady,
    onReady,
    snapshot,
    writeConfigProviders,
    writeRoute,
    close,
  }
}
