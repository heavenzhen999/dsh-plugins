/**
 * 余额调度器：一次读数 = 一份「方案 × 通道」绑定，端点只来自通道发现结果，凭据只走注入的解析链。
 *
 * @module dsh-cost-panel/host/behaviors/balance-scheduler
 */

import type {
  BalanceView,
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
  WindowDimension,
} from '../../shared/types/index.ts'
import { MAX_REFRESH_MS, MIN_REFRESH_MS, PANEL_PROVIDERS } from '../../shared/constants.ts'
import type { InstanceQuotaView, InstanceQuotaWindowView } from '../../shared/protocol.ts'
import { REASON_PENDING } from '../../shared/protocol.ts'
import { isInstanceDiscovered, type HarnessActiveProviders } from './harness-providers.ts'
import type { ProviderCredentialResolver } from './credentials.ts'
import { createBalanceCacheIo, type BalanceCacheIo } from './balance-cache.ts'
import { fetchBalance, type ChannelBinding, type FetchBalanceOptions, type KeyResolver } from './registry.ts'
import { DEFAULT_PROGRESS } from '../../shared/config-runtime.ts'

/** 连续失败达到该次数后按 `refreshMs × 2^k` 指数退避（上限 `MAX_REFRESH_MS`）；一次成功、配置签名变化或 `refreshNow` 均清零。 */
const FAIL_STREAK_BACKPRESSURE = 3

/** 退避期间且从未成功过的占位 reason code。 */
const REASON_BACKPRESSURE = 'backpressure'

/** 追加给 `registry.fetchBalance` 的第三参：只声明本模块追加的字段，不复制 registry 的 options 形状。 */
export interface BalanceFetchOptions {
  dimension?: WindowDimension
}

type ProviderRow = ConfigValues['providers'][PanelProviderId]

function hasAccountFlag(active: HarnessActiveProviders, channelId: ChannelId): boolean {
  return active.activeChannels.some((entry) => entry.id === channelId && entry.account)
}

/** 行键域仍是 `PANEL_PROVIDERS`（schema 未对任意通道放宽）。 */
function isProviderRowKey(channelId: ChannelId): channelId is PanelProviderId {
  return (PANEL_PROVIDERS as readonly string[]).includes(channelId)
}

/** 读 config 行的进度维度（缺失/非法一律回落缺省，不抛）。 */
export function progressDimensionOf(row: ProviderRow | undefined): WindowDimension {
  const value = row?.progress?.dimension
  return value === 'rolling' || value === 'weekly' || value === 'monthly' ? value : DEFAULT_PROGRESS.dimension
}

/** 单次绑定的拉取函数（缺省 = registry 的 `fetchBalance`；测试注入假实现）。 */
export type FetchBalanceFn = (
  binding: ChannelBinding,
  keyResolver: KeyResolver,
  options?: FetchBalanceOptions & BalanceFetchOptions,
) => Promise<BalanceView>

/** 余额调度器依赖。 */
export interface BalanceSchedulerDeps {
  /** 当前插件配置（每次 tick 现取，支持运行期改 refreshMs/baseUrl）。 */
  getConfig(): ConfigValues
  /** 凭据解析；缺省 {@link createKeyResolver}（只读面板旧行 `apiKey`）。 */
  keyResolver?: KeyResolver
  fetchBalance?: FetchBalanceFn
  now?: () => number
  /** 单次读数异常回调（fetchBalance 按契约不抛；此处兜底，绝不打印凭据）。 */
  onError?: (error: unknown, info: { channelId: ChannelId }) => void
  /** provider 级凭据解析器（`host/behaviors/credentials.ts`）；仅用于「服务就绪」一次性探测。 */
  credentialResolver?: ProviderCredentialResolver
  /** 数据根目录（`index.ts` 注入 `DSH_HOME` 根）；提供时启用**余额快照缓存**。 */
  getDataDir?: () => string
  balanceCache?: BalanceCacheIo
  /** 首次观察到凭据服务就绪时的一次性回调（至多一次，`stop` 后不再触发）。 */
  onCredentialsReady?: () => void | Promise<void>
  /** 本轮取数前的**发现结果快照**（`host/behaviors/harness-providers.ts`）。 */
  getActive?: () => HarnessActiveProviders
  /** 账号通道的余额读取器：读宿主账号服务钱包接口，缺省落 `no-credentials`。 */
  getAccountBalance?: (channelId: ChannelId) => Promise<BalanceView>
  /** 一轮取数结束后的回调（`route-store` 结论重算注入点）：一轮至多一次，抛错被吞。 */
  onRound?: () => void
}

/** 余额调度器对外入口。 */
export interface BalanceScheduler {
  /** 启动：立即跑一轮（后台），随后按 `refreshMs` 定时；重复调用幂等。 */
  start(): void
  stop(): void
  /** 立即执行一轮并返回结果（供 POST /refresh）。 */
  refreshNow(): Promise<BalanceView[]>
  /** 单家刷新（`POST /refresh?provider=<id>`）：只打该家，其余沿用最近快照。 */
  refreshProvider(providerId: ChannelId): Promise<BalanceView[]>
  /** 最近一轮快照（未跑过 = 按当前 config 生成的占位骨架，不发网络请求）。 */
  getBalances(): BalanceView[]
  /** 诊断：当前连续失败计数快照（**provider 口径**；空实例形态的退避账本）。 */
  getFailStreak(): ReadonlyMap<ChannelId, number>
  /** 最近一轮的逐实例读数（键 = 实例 id，顺序 = 配置顺序）。 */
  getInstanceQuotas(): ReadonlyMap<string, InstanceQuotaView>
  /** 诊断：当前逐实例连续失败计数快照（**实例口径**，退避按实例各自独立）。 */
  getInstanceFailStreak(): ReadonlyMap<string, number>
}

/** 默认凭据解析：面板旧行 `config.providers[channelId].apiKey`（非空白）。 */
export function createKeyResolver(getConfig: () => ConfigValues): KeyResolver {
  return (binding: ChannelBinding): string | undefined => {
    let configured: string | undefined
    try {
      // 行表键域是五家 `PanelProviderId`：显式放宽成只读查找，表里没有即 `undefined`，不造行、不回落。
      const rows = getConfig().providers as Readonly<Record<string, ProviderRow | undefined>>
      configured = rows[binding.channelId]?.apiKey
    } catch {
      configured = undefined
    }
    if (typeof configured === 'string' && configured.trim().length > 0) return configured
    return undefined
  }
}

/** 取绑定通道自己的端点（`llm-pi-ai.providers.<id>.baseURL`）；没有 → `null`，绝不回落方案默认值。 */
function channelBaseUrlOf(active: HarnessActiveProviders, channelId: ChannelId): string | null {
  const channel = active.activeChannels.find((entry) => entry.id === channelId)
  return channel?.baseUrl ?? null
}

/** 一次读数的缓存键：`[channelId, scheme, baseUrl, dimension]`（NUL 分隔）。 */
export function readCacheKeyOf(binding: ChannelBinding, dimension: WindowDimension): string {
  return [binding.channelId, binding.scheme, binding.baseUrl ?? '', dimension].join('\u0000')
}

function failureView(channelId: ChannelId, reason: string): BalanceView {
  return { providerId: channelId, currency: null, status: 'error', fetchedAt: 0, reason }
}

/** 三家占位骨架（不发请求，恒为 `REASON_PENDING`）。 */
function buildPlaceholder(): BalanceView[] {
  return PANEL_PROVIDERS.map((providerId) => failureView(providerId, REASON_PENDING))
}

/** 订阅窗口的渲染顺序（`rolling` 5h / `weekly` 周 / `monthly` 月）。与设置卡列序、额度条次行顺序、详情段读数列序一致——一处顺序错了三面会各排一种序。 */
const WINDOW_ORDER: readonly WindowDimension[] = ['rolling', 'weekly', 'monthly']

/** 逐窗口剩余切片（「已用」→「剩余」，缺窗省略）。 */
function windowsOf(view: BalanceView, dimension: WindowDimension): InstanceQuotaWindowView[] {
  const out: InstanceQuotaWindowView[] = []
  const byWindow = view.percentByWindow
  if (byWindow !== undefined) {
    for (const key of WINDOW_ORDER) {
      const usage = byWindow[key]
      if (usage === undefined || !Number.isFinite(usage.percentUsed)) continue
      out.push({ dimension: key, remainingPercent: Math.min(100, Math.max(0, 100 - usage.percentUsed)) })
    }
    if (out.length > 0) return out
  }
  // 兜底：只有 `percentUsed` 时按主维度出一个窗口位，不伪造其余两个。
  if (typeof view.percentUsed === 'number' && Number.isFinite(view.percentUsed)) {
    out.push({ dimension, remainingPercent: Math.min(100, Math.max(0, 100 - view.percentUsed)) })
  }
  return out
}

/** `BalanceView`（**provider** 口径）→ `InstanceQuotaView`（**实例**口径）。 */
export function instanceQuotaOf(view: BalanceView, dimension: WindowDimension): InstanceQuotaView {
  const quota: InstanceQuotaView = { status: view.status, fetchedAt: view.fetchedAt }
  if (view.reason !== undefined) quota.reason = view.reason
  const windows = windowsOf(view, dimension)
  if (windows.length > 0) quota.windows = windows
  // 金额口径：`remaining`（OpenRouter = 总额 − 用量）优先，DeepSeek 系只有 `total`（可用余额）。
  const remaining = typeof view.remaining === 'number' ? view.remaining : view.total
  if (remaining !== undefined && Number.isFinite(remaining)) quota.remaining = remaining
  if (view.currency !== null) quota.currency = view.currency
  if (typeof view.monthlyRemaining === 'number' && Number.isFinite(view.monthlyRemaining)) {
    quota.monthlyRemaining = view.monthlyRemaining
  }
  return quota
}

/** 把 config.refreshMs 钳制到 schema 区间（防御：绕过 schema 的注入值）。 */
function clampRefreshMs(value: number): number {
  if (!Number.isFinite(value)) return MIN_REFRESH_MS
  return Math.min(Math.max(value, MIN_REFRESH_MS), MAX_REFRESH_MS)
}

/** 连败达到阈值后的下一次重试时刻：`2^k × refreshMs`，封顶 `MAX_REFRESH_MS`。 */
function backoffNotBefore(streak: number, refreshMs: number, at: number): number {
  const factor = 2 ** (streak - FAIL_STREAK_BACKPRESSURE + 1)
  return at + Math.min(clampRefreshMs(refreshMs) * factor, MAX_REFRESH_MS)
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16)
}

/** 通道尝试签名（端点 + apiKey 摘要 + 进度维度）：变化即清零该家退避；apiKey 只以摘要参与，不留明文。 */
function attemptSignature(row: ProviderRow | undefined, baseUrl: string | null): string {
  const apiKey = typeof row?.apiKey === 'string' ? row.apiKey : ''
  const parts = [
    baseUrl ?? '',
    apiKey.length,
    fnv1a(apiKey),
    // 进度维度变化必须清背压并立即重取（否则新维度要等退避到点）。
    progressDimensionOf(row),
  ]
  return parts.join('|')
}

/** 创建余额调度器：并发拉取，失败回填上次成功值，连续失败 ≥ 阈值进入指数退避（到点仍重试，不永久跳过）。 */
export function createScheduler(deps: BalanceSchedulerDeps): BalanceScheduler {
  const keyResolver = deps.keyResolver ?? createKeyResolver(deps.getConfig)
  const fetchBalanceFn: FetchBalanceFn = deps.fetchBalance ?? fetchBalance
  const now = deps.now ?? Date.now
  /** 最近一次成功视图缓存（失败回填来源；键 = 通道标识）。 */
  const lastByProvider = new Map<ChannelId, BalanceView>()
  const failStreak = new Map<ChannelId, number>()
  /** 退避到期时间（epoch ms）；缺失 = 可立即尝试。 */
  const retryNotBefore = new Map<ChannelId, number>()
  /** 上次尝试时的配置签名；变化即清零该家背压（恢复路径）。 */
  const lastSignature = new Map<ChannelId, string>()

  /** 逐实例账本：连败与退避按实例 id 记，上次成功值按 {@link readCacheKeyOf} 的四分量键记。 */
  const lastReadByKey = new Map<string, InstanceQuotaView>()
  const instanceFailStreak = new Map<string, number>()
  const instanceRetryNotBefore = new Map<string, number>()
  const instanceSignature = new Map<string, string>()
  /** 最近一轮的逐实例读数（顺序 = 配置顺序）。 */
  let instanceSnapshot = new Map<string, InstanceQuotaView>()

  /** 余额快照缓存缝（`getDataDir` 或显式 `balanceCache` 提供时才启用）。 */
  const cache: BalanceCacheIo | undefined =
    deps.balanceCache ?? (deps.getDataDir === undefined ? undefined : createBalanceCacheIo(deps.getDataDir, now))

  /** 首帧快照 = 占位骨架 ⊕ 同步读回的缓存值（重启首帧即显示上次余额）。 */
  let snapshot: BalanceView[] = ((): BalanceView[] => {
    const skeleton = buildPlaceholder()
    const cached = cache?.load() ?? null
    if (cached === null || cached.length === 0) return skeleton
    const byProvider = new Map(cached.map((view) => [view.providerId, view]))
    return skeleton.map((view) => {
      const seeded = byProvider.get(view.providerId)
      if (seeded === undefined) return view
      // 双落点：同时写 `lastByProvider`，让首轮失败有历史可回落；两者共享同一引用。
      lastByProvider.set(view.providerId, seeded)
      return seeded
    })
  })()

  let timer: ReturnType<typeof setInterval> | undefined
  /** 当前 interval 使用的间隔（用于运行期 refreshMs 变更后重排）。 */
  let timerMs = 0
  let inFlight: Promise<BalanceView[]> | undefined
  /** `start` 已进入（含首 tick 在途）：就绪回调只在这个窗口内允许触发。 */
  let started = false
  /** 就绪回调是否已触发（幂等；`dispose`/`stop` 后不再触发）。 */
  let credentialsReadyFired = false

  /** 一次性就绪探测：同一轮内再探一次即可判定服务是否已挂载，不自建轮询。 */
  const notifyIfServiceReady = (): void => {
    if (credentialsReadyFired || !started) return
    const resolver = deps.credentialResolver
    if (resolver?.probeReadiness === undefined) return
    let ready = false
    try {
      ready = resolver.probeReadiness()
    } catch {
      ready = false
    }
    if (!ready) return
    credentialsReadyFired = true
    try {
      void Promise.resolve(deps.onCredentialsReady?.()).catch(() => undefined)
    } catch {
      // 回调只做「补一次刷新」，抛错不得影响本轮结果。
    }
  }

  const clearBackpressure = (providerId: ChannelId): void => {
    failStreak.set(providerId, 0)
    retryNotBefore.delete(providerId)
  }

  const runProvider = async (
    channelId: PanelProviderId,
    config: ConfigValues,
    active: HarnessActiveProviders,
  ): Promise<BalanceView> => {
    const row = (config.providers as Readonly<Record<string, ProviderRow | undefined>>)[channelId]
    const binding: ChannelBinding = { channelId, scheme: channelId, baseUrl: channelBaseUrlOf(active, channelId) }

    // 通道端点 / 面板旧行变化 → 用户已修正，立即重试并清零背压。
    const signature = attemptSignature(row, binding.baseUrl)
    if (lastSignature.get(channelId) !== signature) {
      lastSignature.set(channelId, signature)
      clearBackpressure(channelId)
    }

    const streak = failStreak.get(channelId) ?? 0
    const due = retryNotBefore.get(channelId)
    if (streak >= FAIL_STREAK_BACKPRESSURE && due !== undefined && now() < due) {
      const previous = lastByProvider.get(channelId)
      // 退避期回上次视图副本（数值是上一次成功的，`fetchedAt` 自证）。
      return previous ? { ...previous, status: previous.status } : failureView(channelId, REASON_BACKPRESSURE)
    }

    let view: BalanceView
    try {
      // 参数缝：主进度条维度按家现取（opencode-go 消费，其余家忽略）。
      const fetchOptions: FetchBalanceOptions & BalanceFetchOptions = { dimension: progressDimensionOf(row) }
      view = await fetchBalanceFn(binding, keyResolver, fetchOptions)
    } catch (error) {
      deps.onError?.(error, { channelId })
      view = failureView(channelId, 'unexpected-error')
    }

    if (view.status === 'ok') {
      clearBackpressure(channelId)
      lastByProvider.set(channelId, view)
      return view
    }

    const next = streak + 1
    failStreak.set(channelId, next)
    if (next >= FAIL_STREAK_BACKPRESSURE) {
      // 指数退避（到点必再试，不会永久冻结）。
      retryNotBefore.set(channelId, backoffNotBefore(next, config.refreshMs, now()))
    } else {
      retryNotBefore.delete(channelId)
    }
    const previous = lastByProvider.get(channelId)
    // 失败但有历史成功值：数值与 `fetchedAt` 保留，只换本轮状态。
    return previous ? { ...previous, status: view.status } : view
  }

  /** 落一轮结果：成功视图原子覆盖快照与缓存；失败态不入库，写盘失败静默跳过。 */
  const commit = (results: BalanceView[]): BalanceView[] => {
    snapshot = results
    const savableViews = results.filter((view) => view.status === 'ok')
    if (cache !== undefined && savableViews.length > 0) cache.save(savableViews)
    notifyIfServiceReady()
    return snapshot.map((view) => ({ ...view }))
  }

  /** 执行一轮（并发 5 家，顺序 = `PANEL_PROVIDERS`）；仅在实例数组为空时被 `tick` 选中。 */
  const execute = async (): Promise<BalanceView[]> => {
    // 一份发现结果供本轮全部绑定使用：端点不会在同一轮里一半新一半旧。
    const active = discovery()
    const results = await Promise.all(
      PANEL_PROVIDERS.map((channelId) => runProvider(channelId, deps.getConfig(), active)),
    )
    return commit(results)
  }

  /** 单家刷新：只打该家通道，再把结果并回快照（其余家与顺序不变）。 */
  const refreshOne = async (providerId: ChannelId): Promise<BalanceView[]> => {
    if (!isProviderRowKey(providerId)) return snapshot.map((view) => ({ ...view }))
    const view = await runProvider(providerId, deps.getConfig(), discovery())
    const current = snapshot.length === 0 ? buildPlaceholder() : snapshot
    return commit(current.map((entry) => (entry.providerId === providerId ? view : entry)))
  }

  const clearInstanceBackpressure = (instanceId: string): void => {
    instanceFailStreak.set(instanceId, 0)
    instanceRetryNotBefore.delete(instanceId)
  }

  /** 单实例一轮：方案取 `instance.kind`，端点与凭据取绑定通道；失败只写该实例的退避账。 */
  const runInstance = async (
    instance: ConfigProviderInstance,
    config: ConfigValues,
    active: HarnessActiveProviders,
  ): Promise<InstanceQuotaView> => {
    const id = instance.id
    // 维度按实例选定的方案取；通道与方案两域正交，自建通道也随方案走。
    const dimension = progressDimensionOf(config.providers[instance.kind])
    const binding: ChannelBinding = {
      channelId: instance.sourceProviderId,
      scheme: instance.kind,
      baseUrl: channelBaseUrlOf(active, instance.sourceProviderId),
    }
    const cacheKey = readCacheKeyOf(binding, dimension)

    // 绑定键变化（方案 / 通道 / 端点 / 维度）→ 用户已修正，清零该实例背压。
    if (instanceSignature.get(id) !== cacheKey) {
      instanceSignature.set(id, cacheKey)
      clearInstanceBackpressure(id)
    }

    const streak = instanceFailStreak.get(id) ?? 0
    const due = instanceRetryNotBefore.get(id)
    if (streak >= FAIL_STREAK_BACKPRESSURE && due !== undefined && now() < due) {
      const previous = lastReadByKey.get(cacheKey)
      return previous ?? { status: 'error', reason: REASON_BACKPRESSURE, fetchedAt: 0 }
    }

    let view: BalanceView
    try {
      // 分派第一档：账号通道走宿主账号服务，无需端点与 key。
      if (hasAccountFlag(active, binding.channelId)) {
        view =
          deps.getAccountBalance === undefined
            ? {
                providerId: binding.channelId,
                currency: null,
                status: 'no-credentials',
                fetchedAt: 0,
                reason: 'no-credentials',
              }
            : await deps.getAccountBalance(binding.channelId)
      } else {
        // 分派第二档：API key 通道；解析不到凭据即 `no-credentials` 早返回，零网络请求。
        const fetchOptions: FetchBalanceOptions & BalanceFetchOptions = { dimension }
        view = await fetchBalanceFn(binding, keyResolver, fetchOptions)
      }
    } catch (error) {
      deps.onError?.(error, { channelId: binding.channelId })
      view = failureView(binding.channelId, 'unexpected-error')
    }

    if (view.status === 'ok') {
      clearInstanceBackpressure(id)
      const quota = instanceQuotaOf(view, dimension)
      lastReadByKey.set(cacheKey, quota)
      return quota
    }

    const next = streak + 1
    instanceFailStreak.set(id, next)
    if (next >= FAIL_STREAK_BACKPRESSURE) {
      // 与 provider 账同一公式（见 `backoffNotBefore`），到点必再试。
      instanceRetryNotBefore.set(id, backoffNotBefore(next, config.refreshMs, now()))
    } else {
      instanceRetryNotBefore.delete(id)
    }
    const failed = instanceQuotaOf(view, dimension)
    const previous = lastReadByKey.get(cacheKey)
    if (previous === undefined) return failed
    // 失败但有历史成功值：只换本轮状态与原因（新鲜度由 `fetchedAt` 自证）。
    return { ...previous, status: failed.status, ...(failed.reason !== undefined ? { reason: failed.reason } : {}) }
  }

  const hasInstances = (): boolean => deps.getConfig().configProviders.length > 0

  const discovery = (): HarnessActiveProviders => deps.getActive?.() ?? { activeRoutes: [], activeChannels: [] }

  /** 实例形态的一轮：损坏实例不进队列（余额位留 `disabled`、零请求）。 */
  const executeInstances = async (): Promise<BalanceView[]> => {
    const instances = deps.getConfig().configProviders
    const active = discovery()
    const quotas = new Map<string, InstanceQuotaView>()
    for (const instance of instances) {
      if (isInstanceDiscovered(instance, active)) continue
      // 损坏：不发请求；同时清掉它的退避账，使 provider 恢复后第一轮就能取数。
      clearInstanceBackpressure(instance.id)
      quotas.set(instance.id, { status: 'disabled', fetchedAt: 0 })
    }
    const settled = await Promise.all(
      instances
        .filter((instance) => quotas.get(instance.id) === undefined)
        .map(async (instance) => ({ id: instance.id, quota: await runInstance(instance, deps.getConfig(), active) })),
    )
    for (const entry of settled) quotas.set(entry.id, entry.quota)
    // 出口按配置顺序重建（`Promise.all` 的完成序不是承诺），顺带清掉已删实例的残留。
    instanceSnapshot = new Map(
      instances.map((instance) => [instance.id, quotas.get(instance.id) ?? { status: 'loading', fetchedAt: 0 }]),
    )
    notifyIfServiceReady()
    return snapshot.map((view) => ({ ...view }))
  }

  /** 串行化：前一轮未完成则复用其结果（不并发、手动 refresh 不丢）。 */
  const tick = (): Promise<BalanceView[]> => {
    if (inFlight !== undefined) return inFlight
    const run = (hasInstances() ? executeInstances() : execute()).finally(() => {
      inFlight = undefined
      // 本轮读数已就位 → 结论重算（`route-store` 的唯一触发点）；在 settle 前调完，调用方拿到结果时结论已同步。
      try {
        deps.onRound?.()
      } catch {
        // 派生动作的失败不得影响取数结果的返回。
      }
    })
    inFlight = run
    return run
  }

  /** 按当前 config.refreshMs 建（或重排）interval；运行期改频率在下一 tick 生效。 */
  const scheduleInterval = (): void => {
    const next = clampRefreshMs(deps.getConfig().refreshMs)
    if (timer !== undefined) clearInterval(timer)
    timerMs = next
    timer = setInterval(() => {
      void tick().catch(() => undefined)
      // 运行期 refreshMs 变更 → 下一 tick 重排（客户端轮询提速后 host 同步跟上）。
      if (clampRefreshMs(deps.getConfig().refreshMs) !== timerMs) scheduleInterval()
    }, next)
  }

  return {
    start(): void {
      if (timer !== undefined) return
      // `started` 必须早于首 tick 置位：首 tick 在途期间服务才挂载时，就绪回调要能触发。
      started = true
      void tick().catch(() => undefined)
      scheduleInterval()
    },

    stop(): void {
      started = false
      if (timer === undefined) return
      clearInterval(timer)
      timer = undefined
      timerMs = 0
    },

    refreshNow(): Promise<BalanceView[]> {
      // 用户显式动作 → 只清退避到期时间、不清连败计数（否则轮询反复 refreshNow 会让退避永不生效）。
      for (const providerId of PANEL_PROVIDERS) retryNotBefore.delete(providerId)
      // 实例形态的退避账同样只清到期时间、不清连败计数（理由同上）。
      instanceRetryNotBefore.clear()
      return tick()
    },

    refreshProvider(providerId: ChannelId): Promise<BalanceView[]> {
      // 实例形态下 provider 级快照不是数据面：原样返回快照、不发请求。
      if (hasInstances()) return Promise.resolve(snapshot.map((view) => ({ ...view })))
      retryNotBefore.delete(providerId)
      return refreshOne(providerId)
    },

    getBalances(): BalanceView[] {
      if (snapshot.length === 0) snapshot = buildPlaceholder()
      // 不按 `now - fetchedAt > refreshMs` 重算过期：新鲜度由 `fetchedAt` 自证（UI 只用它显示「更新于」）。
      return snapshot.map((view) => ({ ...view }))
    },

    getFailStreak(): ReadonlyMap<ChannelId, number> {
      return new Map(failStreak)
    },

    getInstanceQuotas(): ReadonlyMap<string, InstanceQuotaView> {
      return new Map(instanceSnapshot)
    },

    getInstanceFailStreak(): ReadonlyMap<string, number> {
      return new Map(instanceFailStreak)
    },
  }
}
