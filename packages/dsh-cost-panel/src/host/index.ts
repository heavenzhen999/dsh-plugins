/**
 * dsh-cost-panel 的 host half 组合根（唯一装配点）。
 *
 * @module dsh-cost-panel/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { readConfigValues } from '../shared/config-runtime.ts'
import type { Config } from '../shared/types/index.ts'
import { Config as ConfigSchema } from './behaviors/config.ts'
import type { ConfigValues } from '../shared/types/index.ts'
import {
  createHarnessProviderProbe,
  resolveDshHome,
  type LlmCatalogSeam,
  type SettingsDescribeSeam,
} from './behaviors/harness-providers.ts'
import { createCredentialResolver, type CredentialSeam } from './behaviors/credentials.ts'
import { readAmrProfile } from './behaviors/amr-config.ts'
import { createCredentialStateReader } from './behaviors/credential-state.ts'
import { createScheduler, type BalanceScheduler } from './behaviors/balance-scheduler.ts'
import { createCredentialKeyResolver } from './behaviors/registry.ts'
import { fetchAccountBalance, type AccountBalanceClient } from './behaviors/account.ts'
import { createRouteConfig } from './behaviors/route-config.ts'
import { createRouteStore } from './behaviors/route-store.ts'
import { makeRoutes } from './routes/index.ts'
import { createRouteEvaluator, resolveRouteTier } from './routes/route-domain.ts'
import type { SessionModelCatalogSource } from './routes/route-face.ts'
import { createConfigProvidersWriter, createRouteConfigWriter } from './behaviors/config-write.ts'
import {
  COST_PANEL_DOMAIN_NAME,
  createCostPanelStore,
  type StorageDomainFacilitySeam,
} from './behaviors/storage-domain.ts'
import {
  createLegacyStorageMigration,
  type ConfigEditorLike,
  type RawEntryConfig,
} from './behaviors/storage-migration.ts'
import { registerTools } from './tools/index.ts'
import { installActiveSessionTracker, type ActiveSessionTrackerContext } from './behaviors/install.ts'
import type { SessionEventLike } from './behaviors/event-source.ts'
import { createUsageReader, type SessionEventLog, type SessionHandle } from './behaviors/usage-reader.ts'
import type { SessionProjectionsLike } from './behaviors/usage-projection.ts'
import { createRollup, type DescendantEnumerator } from './behaviors/rollup.ts'

/** 服务依赖：装配期必需的服务都写进 `inject`（`webServer` 七条 REST 路由、`tools` 两个只读工具、`sessionQuery` 后代枚举）。
 * `settings` / `sessions` / `credentials` 不占 `inject`：只在调用期经 `ctx.get(...)` 惰性读取，拿不到即走各自降级面。 */
export const inject = ['webServer', 'tools', 'sessionQuery']

/** 设置表单 schema + 其值面接口（loader 从模块根导出读 `Config`，与 `llm-deepseek` 等官方函数式插件同款形态）：`resolveConfig(fiber.runtime, …)` 用它解析实例配置，`dsh-settings` 再投影其中的 volatile 字段派生设置表单。 */
export { Config } from './behaviors/config.ts'
/** 插件配置值面（`readConfigValues` 的产物；供 host 侧消费与测试注入）。 */
export type { ConfigValues } from '../shared/types/index.ts'

// `sessionQuery` 返回形状的宽松投影（SDK 未发布其类型包，按消费面本地声明）

interface SessionRecordLike {
  header?: { id?: unknown }
}

interface SessionLineageNodeLike {
  session?: SessionRecordLike
  descendants?: readonly SessionLineageNodeLike[]
}

/** lineage trace 的返回形状（权威：`deepseek-harness` 的 `session-query/src/types.ts` `SessionLineageTrace`）：`complete:false` 时带 `unresolvedParentId`（祖先链断裂，ids 不是全集——**不得**假装全量）。 */
interface SessionLineageTraceLike {
  target?: SessionRecordLike
  /** 后代树（`buildDescendants` 的稳定顺序：父→子、同级按 createdAt）。 */
  descendants?: readonly SessionLineageNodeLike[]
  complete?: boolean
  unresolvedParentId?: unknown
}

interface SessionQuerySource {
  traceSession(sessionId: string, signal?: AbortSignal): Promise<SessionLineageTraceLike>
  /** 完整原始日志快照（宿主当前返回 `{ session, events }`，此处兼容 `header` 别名）。 */
  readSession?(
    sessionId: string,
    signal?: AbortSignal,
  ): Promise<{ session?: unknown; header?: unknown; events?: readonly SessionEventLike[] } | undefined>
  /** 逻辑会话过滤：按 id 取首个记录（每条记录带 `header`）。 */
  filterSessions?(
    filters: readonly { kind: 'id'; values: readonly string[] }[],
    signal?: AbortSignal,
  ): Promise<readonly { header?: unknown }[]>
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** 宿主会话查询服务（装配期必需，由 `inject` 注入后直接读取）。 */
    sessionQuery: SessionQuerySource
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 从 lineage trace 收集「本会话 + 全部后代」的 id（含 origin 为 fork 与 subagent 的后代）。祖先链**不计入**：归集只关心本会话与其后代。顺序 = target → 后代前序，与 `DescendantEnumerator` 契约（已去重、父→子）一致。 */
function collectTraceIds(trace: SessionLineageTraceLike): string[] {
  const ids: string[] = []
  const seen = new Set<string>()
  const push = (record: SessionRecordLike | undefined): void => {
    const id = record?.header?.id
    if (typeof id !== 'string' || id.length === 0 || seen.has(id)) return
    seen.add(id)
    ids.push(id)
  }
  push(trace.target)
  const walk = (nodes: readonly SessionLineageNodeLike[] | undefined): void => {
    for (const node of nodes ?? []) {
      push(node.session)
      walk(node.descendants)
    }
  }
  walk(trace.descendants)
  return ids
}

/** 宿主凭据引用更新事件的结构面（`ctx.credentials` 命名的 cordis 事件；不 import 宿主凭据包）。 */
interface CredentialsUpdatedEventSeam {
  on(event: 'credentials/reference-updated', handler: (ref: unknown) => void): unknown
}

/** 域写入事件载荷：本组合根只消费 `domain`，其余字段按宿主实际投递的最小面声明。 */
interface DomainChangeLike {
  domain: string
  table: string
  key: string
  operation: 'put' | 'deleted'
  value?: unknown
}

/** 宿主 `domain/changed` 事件的结构面（storage-domain 的域写入事件；不 import 宿主类型包）。 */
interface DomainChangedEventSeam {
  on(event: 'domain/changed', handler: (change: DomainChangeLike) => void): unknown
}

/** apply：插件装配入口；事件订阅、路由与定时器都在 `ctx.effect` 内创建，插件卸载或重载时随 effect 一并释放。
 * 装配是异步的：先等领域存储首次就绪（服务缺席时不阻塞、只告警），再注册路由、工具与调度器。 */
export async function apply(ctx: Context, config?: Config): Promise<void> {
  /** 权威 volatile 引用（读即时值一律经 `.get`，不缓存快照）。 */
  const cfg: Config = config ?? ConfigSchema({})

  /** 诊断出口：宿主 logger 缺失（或 stub ctx）时静默——诊断不得反过来影响归集。 */
  const warn = (message: string, ...rest: unknown[]): void => {
    try {
      ;(ctx as unknown as { logger?: { warn(m: string, ...r: unknown[]): void } }).logger?.warn(message, ...rest)
    } catch {}
  }

  /** 凭据服务缝：加载期可能尚未挂载，故延迟到调用时读取。
   * host 侧 `credentials` 命名空间由 `@deepseek-ai/dsh-api-settings-controller` 静态注册、gateway 无插件身份白名单；未挂该 controller 时 `describe` 缺失 → `writable:false`（设置卡退化为只读）。 */
  const credentialsSeam = (): CredentialSeam | undefined => {
    try {
      return ctx.get('credentials') as CredentialSeam | undefined
    } catch {
      return undefined
    }
  }

  /** 宿主设置服务（`ctx.settings`）的惰性读取：非敏感配置与模型配置的唯一来源（`describe({ redactSecrets: true })`）。
   * 类型面用结构化最小面而非类：值 import 该包会把旧 SDK 内联进产物。 */
  const settingsService = (): SettingsDescribeSeam | undefined => {
    try {
      return ctx.get('settings') as SettingsDescribeSeam | undefined
    } catch {
      return undefined
    }
  }

  /** 宿主 llm 目录服务（`ctx.llm`）的惰性读取：通道存在性、设置定位与模型目录的唯一来源。与其它宿主服务同一范式（加载期可能尚未挂载）。 */
  const llmService = (): LlmCatalogSeam | undefined => {
    try {
      return ctx.get('llm') as LlmCatalogSeam | undefined
    } catch {
      return undefined
    }
  }

  /** 宿主账号服务（`ctx.deepseekAccount`）的惰性读取：账号登录类通道的余额来源。与 `credentials` / `settings` 同一范式（加载期可能尚未挂载，读不到即走降级面）；类型面用最小结构面 `AccountBalanceClient`，不 import 宿主账号包。 */
  const accountService = (): AccountBalanceClient | undefined => {
    try {
      return ctx.get('deepseekAccount') as AccountBalanceClient | undefined
    } catch {
      return undefined
    }
  }

  const modelCatalogSeam = (): SessionModelCatalogSource | undefined => {
    try {
      return ctx.get('sessionController') as SessionModelCatalogSource | undefined
    } catch {
      return undefined
    }
  }

  /** 宿主领域存储设施（`ctx.storageDomain`）的惰性读取：装配期可能尚未挂载，故每次现取。
   * 拿不到即走只读回落（读旧配置投影、写拒绝），登记能力键 `cost-panel-storage-domain`。 */
  const storageDomainSeam = (): StorageDomainFacilitySeam | undefined => {
    try {
      return ctx.get('storageDomain') as StorageDomainFacilitySeam | undefined
    } catch {
      return undefined
    }
  }

  /** loader 条目：由 `cordis-plugin-loader` 的 `internal/plugin` 钩子挂到 fiber 上；非 loader 装配（含单测替身）没有它。 */
  const loaderEntry = (): unknown => (ctx.fiber as { entry?: unknown } | undefined)?.entry

  /** 条目上的原始配置（未经 schema 解析）：`route` 的解析默认值使解析后配置恒有该键，旧键是否仍在只能看原始值。 */
  const rawEntryConfig = (): RawEntryConfig | undefined => {
    const raw = (loaderEntry() as { options?: { config?: unknown } } | undefined)?.options?.config
    if (typeof raw !== 'object' || raw === null) return undefined
    return raw as RawEntryConfig
  }

  /** 宿主配置编辑服务（`ctx.configEditor`）的惰性读取：只用于删除升级期的旧配置键（登记能力键 `cost-panel-config-editor`）。 */
  const configEditorSeam = (): ConfigEditorLike | undefined => {
    try {
      return ctx.get('configEditor') as ConfigEditorLike | undefined
    } catch {
      return undefined
    }
  }

  /** 旧值迁移：首次导入规划、清旧键调度与成功写后的重试（本身不写领域记录）。 */
  const migration = createLegacyStorageMigration({
    oldConfig: cfg,
    projectOldConfig: readConfigValues,
    rawEntryConfig,
    configEditor: configEditorSeam,
    entry: loaderEntry,
    warn,
  })

  /** 领域存储：实例与路由的唯一读写通路；首次打开时完成旧值导入。 */
  const store = createCostPanelStore({
    storageDomain: storageDomainSeam,
    planImport: (existing) => migration.planImport(existing),
    warn,
  })

  // 首次就绪：就绪后注册路由/工具/调度器；服务缺席或打开失败只告警，装配继续（读回落旧投影、写拒绝）。
  if (!(await store.ensureReady())) {
    warn(
      'cost_panel 领域存储首次未就绪，本次装配按只读回落进行：读取回落旧配置投影，实例与路由写入将失败',
      store.lastError(),
    )
  }

  /** 装配期卸载检查：`await store.ensureReady()` 等待期间 fiber 可能已被销毁，此后的 effect / 服务注册都会抛 `INACTIVE_EFFECT`。 */
  const fiberActive = (): boolean => {
    const fiber = ctx.fiber as { assertActive?: () => void } | undefined
    // 非 cordis 装配的替身 ctx 没有 `assertActive`：按活跃处理，只有宿主明确报未激活才算已卸载。
    if (fiber === undefined || typeof fiber.assertActive !== 'function') return true
    try {
      fiber.assertActive()
      return true
    } catch {
      return false
    }
  }

  if (!fiberActive()) {
    // 已卸载：不再注册 effect（会抛 `INACTIVE_EFFECT`），先交出领域句柄——否则下一次装配命中 `already-open`、读写永久降级。
    warn('cost_panel 装配等待领域就绪期间插件已被卸载，跳过服务注册并释放领域句柄')
    await store.close()
    return
  }

  // 装配段统一兜底：任何注册失败都在上抛前释放已打开的领域句柄，不残留句柄（重载后不撞 `already-open`）。
  try {
    /** 现值快照：领域就绪时按记录投影（缺字段仍走旧 `providers` 行迁移与默认路由副本），未就绪时回落旧解析配置；
     * 未就绪且服务已出现时顺手触发一次惰性打开（迟到的就绪经 `store.onReady` 在装配完成后生效）。 */
    const getConfig = (): ConfigValues => {
      const snapshot = store.snapshot()
      if (snapshot.ready) return readConfigValues(cfg, snapshot.state)
      if (storageDomainSeam() !== undefined) void store.ensureReady()
      return readConfigValues(cfg)
    }

    /** 数据目录根 = DSH_HOME。 */
    const getDataDir = (): string => resolveDshHome()

    /** Harness provider 发现探针：通道存在性取宿主 llm 目录，非敏感配置取脱敏设置描述（判定见 `host/behaviors/harness-providers.ts`）。两个服务按调用现取（异步挂载，首 tick 可能还没到）。 */
    const probe = createHarnessProviderProbe({ llm: llmService, settings: settingsService })
    probe.refreshActive()

    /** 成功写入后的清键重试：只影响旧键清理时机（异常由迁移层自管，不写领域、不构成事件回环）。 */
    const onCommitted = (): void => {
      void migration.retryCleanup()
    }

    /** 实例数组的写缝（三个写端点的唯一落盘通路）：经领域存储写入；未就绪 / 校验失败 / 后端失败一律上抛。 */
    const writeConfigProviders = createConfigProvidersWriter({ store, onCommitted })

    /** 路由配置的写缝（`route` 子树）：接受 / 提交分离——`route-config` 的写入口同步返回 「已受理」，写端点在**同一请求内** `settled` 等这一次落盘。 */
    const writeRouteConfig = createRouteConfigWriter({ store, onCommitted })

    /** 首 tick 期间「服务首次就绪」的一次性刷新闸门。 */
    let readyRefreshArmed = true
    let readyRefreshFired = false
    const bumpReadyRefresh = (): void => {
      if (!readyRefreshArmed || readyRefreshFired) return
      const target = schedulerRef
      if (target === undefined) return
      readyRefreshFired = true
      void target.refreshNow().catch(() => undefined)
    }

    const credentialResolver = createCredentialResolver({
      credentials: credentialsSeam,
      // 引用名只来自发现结果（通道 profile 的 `apiKeyEnv`），组合根不另立通道→引用映射。
      credentialRefOf: (id) => probe.credentialRefOf(id),
      amrProfile: () => readAmrProfile(process.env),
      onServiceAvailable: bumpReadyRefresh,
    })

    let schedulerRef: { refreshNow(): Promise<unknown> } | undefined

    /** 宿主凭据引用更新事件的订阅：只用于触发一次余额刷新——payload 不落盘、不输出。
     * `ctx.on` 本身随 fiber 自动解绑；套 `ctx.effect` 是为了在卸载时丢弃已排队但未执行的合并刷新。 */
    const credentialsEventOn = ctx.on as unknown as CredentialsUpdatedEventSeam['on']
    ctx.effect(() => {
      let queued = false
      let disposed = false
      const flush = (): void => {
        queued = false
        if (disposed) return
        try {
          const target = schedulerRef
          // 调度器尚未构造（首 tick / 卸载后）时安全忽略。
          if (target === undefined) return
          void target.refreshNow().catch(() => undefined)
        } catch {}
      }
      const off = credentialsEventOn('credentials/reference-updated', (ref: unknown) => {
        try {
          // 非法载荷与无关引用都不触发取数：只有当前发现结果真正引用的凭据变化才值得再请求一次余额。
          if (typeof ref !== 'string' || ref.length === 0) return
          if (!probe.credentialRefs().includes(ref)) return
          // 同一微任务窗口内的多次事件合并成一次刷新。
          if (queued) return
          queued = true
          queueMicrotask(flush)
        } catch {}
      })
      return () => {
        disposed = true
        queued = false
        if (typeof off === 'function') off()
      }
    }, 'cost-panel: credentials-reference-updated')

    /** `ctx.on` 的类型化出口：宿主 `session/event` 的 handler 形参是 `(session, event)`，且 cordis fiber 卸载时**自动解绑**——**不要**额外套 `ctx.effect`。 */
    const hostOn = ctx.on as unknown as ActiveSessionTrackerContext['on']

    /** live 会话枚举：`ctx.sessions.list`（宿主 `SessionStore`）。服务未挂载 / 结构不符 → 空数组。 */
    const readLiveSessions = (): SessionHandle[] => {
      try {
        const store = ctx.get('sessions') as { list?: () => SessionHandle[] } | undefined
        const listed = store?.list?.()
        return Array.isArray(listed) ? listed : []
      } catch {
        return []
      }
    }

    /** 后代身份枚举：真实实现包装 `ctx.sessionQuery.traceSession`；抛错/畸形 fail-open 为空枚举（logger.warn 一次，不抛出）。 */
    const descendantEnumerator: DescendantEnumerator = {
      async list(sessionId, signal) {
        try {
          const trace: unknown = await ctx.sessionQuery.traceSession(sessionId, signal)
          if (!isRecord(trace)) {
            warn('cost-panel: traceSession 返回畸形结果，已按空枚举处理')
            return { ids: [], complete: false }
          }
          const typed = trace as SessionLineageTraceLike
          const ids = collectTraceIds(typed)
          const unresolved = typed.unresolvedParentId
          if (typed.complete === false) {
            return typeof unresolved === 'string'
              ? { ids, complete: false, unresolvedParentId: unresolved }
              : { ids, complete: false }
          }
          return { ids, complete: true }
        } catch (error) {
          warn('cost-panel: traceSession 调用失败，已按空枚举处理', error)
          return { ids: [], complete: false }
        }
      },
    }

    ctx.effect(() => {
      /** 条目与限制模式的读写面（`route` 子树的唯一写入口）。 */
      const routeConfig = createRouteConfig({
        read: () => getConfig().route,
        write: (next) => writeRouteConfig.write(next),
        // 只给 id / label：`route-config` 用它们做投影剔除与写入口的实例存在性判定，**不消费** `broken`（损坏判据只在判定装配里用）。故本处不取发现结果—— 「一次组装一次发现」因此不被配置面重复消费。
        instances: () =>
          (getConfig().configProviders ?? []).map((instance) => ({
            id: instance.id,
            label: instance.label,
            broken: false,
          })),
      })

      /** 判定装配（三条出口与刷新链的**唯一**口径）。实例读数取调度器的实例级投影；调度器在下方构造，故这里走惰性闭包（构造期不求值）。 */
      let routeScheduler: Pick<BalanceScheduler, 'getInstanceQuotas'> | undefined
      const evaluateRoute = createRouteEvaluator({
        getConfig,
        // 取探针**已缓存**的那份发现（`getActive`），不再促发刷新：调度器每轮 tick 前已 `refreshActive` 刷新同一份，`onRound` 的重算因此与那一轮看到的是同一份快照，也不会为一轮重算多发一次发现。
        getActive: () => probe.getActive(),
        getInstanceQuota: (instanceId) => routeScheduler?.getInstanceQuotas().get(instanceId),
        now: () => Date.now(),
      })

      /** 结论内存态（每进程一份）：端点面与工具面注入的是**同一个实例**。`compute` 走同一份 `evaluateRoute` + 读面投影，故刷新链重算与端点现算给出的是同一 判定口径（`onRound` 见下方 `createScheduler` 的接线）。 */
      const routeStore = createRouteStore({ compute: () => evaluateRoute(routeConfig.readRouteConfig()) })

      const scheduler = createScheduler({
        getConfig,
        credentialResolver,
        // 损坏态的判据 = 本轮 `probe.refreshActive` 的 `activeChannels`：不在里面即不进队列、零请求；凭据不可解析不参与（那是读数层的 `no-credentials`）。
        // `/state` 与 `/route` 各在一次发现里派生 `instances[].broken`，故宿主调度与渲染不会给出相反结论。
        getActive: () => probe.refreshActive(),
        // 余额请求必须走 `host/behaviors/credentials.ts` 的凭据解析链（按通道引用经宿主凭据服务取值），与 `/state` 投影同源，避免「报 configured 但取数 no-credentials」。实例形态与无实例形态共用本条：解析入口只收 `providerId`。
        keyResolver: createCredentialKeyResolver(credentialResolver),
        // 账号登录类通道的读数：宿主 `deepseekAccount.getBalance`（平台钱包接口），不走通道端点、不走 API key；服务未挂载 / 未登录 → `no-credentials`。
        getAccountBalance: (channelId) => fetchAccountBalance(accountService(), channelId),
        // 余额快照落盘缓存（构造期同步读一次 → 首帧即上次值；每轮成功视图原子覆盖）。
        getDataDir,
        // 首 tick 结束后补一次就绪判定（与解析链钩子共用同一闸门，至多补一次刷新）。
        onCredentialsReady: bumpReadyRefresh,
        // 每轮余额刷新（定时与手动各一次）后重算路由结论并覆盖内存态：结论是派生数据，重算失败不得影响本轮取数（调度器内部吞错）。单家刷新无新数据，不经过本回调。
        onRound: () => {
          routeStore.recompute()
        },
      })
      schedulerRef = scheduler
      routeScheduler = scheduler

      const credentialState = createCredentialStateReader({
        resolver: credentialResolver,
        // 读取口保持惰性：启动期快照会永久钉住「凭据服务尚未挂载」的那一刻。
        credentials: credentialsSeam,
        credentialRefOf: (id) => probe.credentialRefOf(id),
      })

      /** 活跃会话追踪：`session/event` 订阅的唯一消费方（读数层不再订阅事件流）。 */
      const tracker = installActiveSessionTracker({ on: hostOn })

      /** 当前会话 id（`deps.currentSessionId` 的取值来源）：活跃追踪器 → live 列表末尾 → 空串（读数层按不可读会话给零值，不伪造数字）。 */
      const resolveCurrentSessionId = (): string => {
        const active = tracker.activeSessionId()
        if (active !== undefined) return active
        const live = readLiveSessions()
        const last = live[live.length - 1]
        return typeof last?.id === 'string' ? last.id : ''
      }

      /** 宿主投影服务（`ctx.get` 惰性，每次现取，不缓存失效服务）。 */
      const projectionsSeam = (): SessionProjectionsLike | undefined => {
        try {
          return (ctx.get('sessionProjections') as SessionProjectionsLike | undefined) ?? undefined
        } catch {
          return undefined
        }
      }

      /** live 会话查找：单次调用内建立 id→Session 映射。 */
      const liveSession = (sessionId: string): SessionHandle | undefined => {
        const byId = new Map<string, SessionHandle>()
        for (const session of readLiveSessions()) {
          const id = session?.id
          if (typeof id === 'string' && id.length > 0) byId.set(id, session)
        }
        return byId.get(sessionId)
      }

      /** 冷会话 header 解析：live `session.header`（存在且带 id）优先，否则 `filterSessions` 按 id 取首个 header；失败/不存在返回 undefined。 */
      const resolveHeader = async (sessionId: string): Promise<unknown> => {
        const liveHeader = liveSession(sessionId)?.header
        if (isRecord(liveHeader) && typeof liveHeader.id === 'string' && liveHeader.id.length > 0) return liveHeader
        try {
          const query = ctx.sessionQuery
          if (typeof query.filterSessions !== 'function') return undefined
          const records = await query.filterSessions([{ kind: 'id', values: [sessionId] }])
          const first = Array.isArray(records) ? records[0] : undefined
          return isRecord(first) ? first.header : undefined
        } catch {
          return undefined
        }
      }

      /** 完整事件日志：`sessionQuery.readSession(id)`（宿主返回 `{ session, events }`，归一为 `{ header, events }`）；失败/缺失返回 undefined。 */
      const readLog = async (sessionId: string): Promise<SessionEventLog | undefined> => {
        try {
          const query = ctx.sessionQuery
          if (typeof query.readSession !== 'function') return undefined
          const raw: unknown = await query.readSession(sessionId)
          if (!isRecord(raw) || !Array.isArray(raw.events)) return undefined
          const header = raw.header !== undefined ? raw.header : raw.session
          return {
            ...(header === undefined ? {} : { header }),
            events: raw.events as readonly SessionEventLike[],
          }
        } catch {
          return undefined
        }
      }

      const reader = createUsageReader({
        now: () => Date.now(),
        liveSession,
        resolveHeader,
        readLog,
        projections: projectionsSeam,
      })
      const rollup = createRollup({ index: reader, enumerator: descendantEnumerator, logger: { warn } })

      // 生产组合根**确实**完成工具注册——注册本体 （`ctx.tools.register`）在各动作文件内部，返回值随 fiber 自动卸载。两个只读工具一次装配：面清单顺序 = `session_usage` → `cost_route_pick`。
      registerTools(ctx, {
        currentSessionId: resolveCurrentSessionId,
        read: (input) =>
          rollup.read(input.sessionId, {
            scope: input.scope,
            delta: input.mode === 'delta',
          }),
        // 只读工具 #2（`cost_route_pick`）的依赖：结论内存态**直读** + 缺失时的档位回显；**不**重算、不触发刷新、不落盘，与 `session_usage` 的纪律一致（工具调用不得有副作用）。
        getVerdict: () => routeStore.current(),
        currentTier: () => resolveRouteTier(getConfig().configProviders ?? [], Date.now()),
      })

      const disposers = makeRoutes({
        getConfig,
        writeConfigProviders,
        // 发现面只在读 /state 时消费，故按读刷新（低频、容忍）。
        getActive: () => probe.refreshActive(),
        getBalances: () => scheduler.getBalances(),
        refreshNow: () => scheduler.refreshNow(),
        refreshProvider: (providerId) => scheduler.refreshProvider(providerId),
        // `/state` 的凭据只读投影：先 await 刷新缓存、再同步取快照——缺了 await 会让首帧恒 `configured:false`（client 的 isUsable 会排除有凭据的家最长一个 refreshMs）。
        // 红线：出口仅 configured / source / writable / masked。
        getCredentialState: async (providerId) => {
          await credentialState.refresh(providerId)
          return credentialState.peek(providerId)
        },
        // 逐实例读数：`/state`、实例写端点与 `/refresh` 三条出口都从这里取，故三面一致 在 host 侧就成立（client 侧不必各自 join）。
        getInstanceQuota: (instanceId) => scheduler.getInstanceQuotas().get(instanceId),
        // 额度路由三条端点：与刷新链共用同一份配置读写面、判定装配与结论内存态。
        routeConfig,
        routeStore,
        evaluateRoute,
        // 一次读组装只刷新一次发现：模型候选（条目弹窗的来源）与损坏态判据同出这一份快照。
        getDiscovery: () => probe.refreshActive(),
        // 思考等级的来源：模型能力目录。服务按调用现取（异步挂载），读失败由端点降级。
        getModelCatalog: async () => {
          const seam = modelCatalogSeam()
          return seam === undefined ? undefined : await seam.modelCatalog()
        },
        // 写端点等待自己那一份落盘（接受 / 提交分离，失败即 500 write-failed）。
        awaitRouteWrite: () => writeRouteConfig.settled(),
      }).routes.map((route) => ctx.webServer.register(route))

      scheduler.start()

      /** 领域就绪后的装配动作：重算路由结论、补一次就绪刷新、调度旧键清理（清键只在原始配置确有旧键时发起）。 */
      const onDomainReady = (): void => {
        routeStore.recompute()
        bumpReadyRefresh()
        migration.scheduleCleanup()
      }

      /** 域写入事件：只过滤本域后做纯重算——不写领域、不触发清理，自身异常吞掉（写入结果不受影响）。 */
      const domainChangedOn = ctx.on as unknown as DomainChangedEventSeam['on']
      const offDomainChanged = domainChangedOn('domain/changed', (change: DomainChangeLike) => {
        try {
          if (change?.domain !== COST_PANEL_DOMAIN_NAME) return
          routeStore.recompute()
        } catch (error) {
          warn('cost_panel 领域变更事件处理失败，已忽略', error)
        }
      })

      // 监听在装配完成后注册：初始打开不会被重复触发；迟到的就绪（服务后到、失败后重开）走同一组动作。
      const offDomainReady = store.onReady(onDomainReady)
      if (store.status() === 'ready') onDomainReady()

      return async () => {
        // 闸门红线：摘钩子（卸载后解析链即便再被调用也不得补刷新）。
        readyRefreshArmed = false
        schedulerRef = undefined
        offDomainReady()
        if (typeof offDomainChanged === 'function') offDomainChanged()
        migration.dispose()
        scheduler.stop()
        for (const dispose of disposers) dispose()
        // 先卸下对外写面（上面已停调度与订阅）再关领域：等 domain 排空在途写并释放域名称，重载后的 open 不撞 already-open。
        await store.close()
      }
    }, 'cost-panel: host-services')
  } catch (error) {
    // 装配段任何失败都在上抛前释放领域句柄：不残留已打开的领域，重载后不撞 `already-open`。
    await store.close()
    throw error
  }
}
