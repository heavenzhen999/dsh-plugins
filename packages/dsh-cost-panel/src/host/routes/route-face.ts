/**
 * 路由面共用助手：响应信封、loopback + 方法守卫与依赖面。
 *
 * @module dsh-cost-panel/host/routes/route-face
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createRouteErrorWriter, guardRoute, type RouteErrorWriter } from '@heavenzhen999/dsh-plugin-shared'
import type { BalanceView, ChannelId, ConfigValues, ConfigProviderInstance } from '../../shared/types/index.ts'
import type { InstanceQuotaView } from '../../shared/protocol.ts'
import type { RouteConfig, RouteVerdict } from '../../shared/route.ts'
import type { HarnessActiveProviders, HarnessDiscovery } from '../behaviors/harness-providers.ts'
import type { RouteConfigStore } from '../behaviors/route-config.ts'
import type { RouteStore } from '../behaviors/route-store.ts'

/** `/state` 单家凭据状态（host 侧只读解析结果；**恒不含明文**）。 */
export interface CredentialStateSource {
  configured: boolean
  /** 解析链命中的**引用名**（仅 ref 名，永不含值）；未命中/未配置则缺省。 */
  ref?: string
  /** credentials 描述来源（如 `env` / `credentials-file`）。 */
  source?: string
  /** 宿主凭据描述给出的掩码（本包不生成）；未配置 = null。 */
  masked: string | null
  /** 该 ref 是否可写（风险 2 降级开关的展示面）。 */
  writable: boolean
}

/** 宿主模型能力目录的**最小结构面**（DSH `ModelCatalog` 的子集）。 */
export interface ModelCatalogLike {
  groups: readonly {
    /** 通道标识（DSH provider id 原值，如 `deepseek-official` / `opencode-go-2`），与候选的 `provider` 同域，直接比对。 */
    id: string
    models: readonly {
      id: string
      reasoning?: {
        efforts: readonly { id: string; name: string }[]
        defaultEffort?: string
      }
    }[]
  }[]
}

/** 宿主模型能力目录的读取缝（组合根注入 `sessionController`）。 */
export interface SessionModelCatalogSource {
  modelCatalog(): Promise<ModelCatalogLike>
}

/** makeRoutes 注入依赖（全部 IO 由组合根注入，测试可替换）。 */
export interface CostPanelRoutesDeps {
  /** 当前配置（每次现取：领域就绪取快照，未就绪回落插件配置投影）。 */
  getConfig(): ConfigValues
  /** 逐实例额度读数（缺省 = 本面不下发读数、不补 0）；三条出口由同一份 `buildInstanceViews` 组装。 */
  getInstanceQuota?(instanceId: string): InstanceQuotaView | undefined
  /** 当前 active 探测结果（scheduler tick 前刷新）。**一次组装内只取一次**：`/state` 的 provider 候选表（`providerCandidates`）与不可选条目 （`providerUnavailable`）都由该快照派生，后续损坏态判定同样读它——三个派生态共用同一份 发现结果，任何组装点都不得再发第二次发现。 */
  getActive(): HarnessActiveProviders
  getBalances(): BalanceView[]
  /** 立即刷新并返回余额（POST /refresh）。 */
  refreshNow(): Promise<BalanceView[]>
  /** 单家刷新并返回余额（POST /refresh?provider=<id>）；只打该家通道。 */
  refreshProvider(providerId: ChannelId): Promise<BalanceView[]>
  /** 逐通道凭据状态（`ProviderCredentialState` 的只读来源）。 */
  getCredentialState?(channelId: ChannelId): CredentialStateSource | Promise<CredentialStateSource>
  /** 实例数组的写缝：把下一个 `configProviders` 数组经领域存储持久化；缺省（组合根未注入）= 不可写，三个写端点一律 500 `write-failed`。
   * 语义三条：恒写全量数组（`next` 是写完后的值，不是补丁）；删最后一个实例写 `[]` 而不得整键 `unset`（否则迁移闸门重开、旧 providers 痕迹整批复活）；要么全落、要么不动。 */
  writeConfigProviders?(next: ConfigProviderInstance[]): Promise<void>
  /** 新实例 id 生成器（写端点用）。缺省 = 内部随机 id（`crypto.randomUUID`）；注入缝存在只为让用例拿到确定 id。生成的 id 必须**不复用**已删实例的 id（ 的稳定 id 语义）。 */
  newInstanceId?(): string
  /** 额度路由的**配置读写面**（条目增删改序 + 限制模式）。 */
  routeConfig?: RouteConfigStore
  /** 结论内存态（与工具面 `cost_route_pick` 是**同一个实例**，故两面读同一份结论）。 */
  routeStore?: RouteStore
  /** 现算一份结论：入参是**权威配置**。写端点传的是写入口的返回值（不是重读——重读可能拿到尚未提交的旧值）；读端点传读面 投影。 */
  evaluateRoute?(routeConfig: RouteConfig, discovery?: HarnessActiveProviders): RouteVerdict
  /** 一次发现快照：`(provider, model)` 候选与 `activeChannels` 出自同一份发现；缺省退回 `getActive` 快照 + 空候选。 */
  getDiscovery?(): HarnessDiscovery
  /** 宿主模型能力目录（条目弹窗「思考等级」下拉的唯一来源）。缺省 / 返回 `undefined` / 抛错 → 候选不带 `efforts`（界面只出「默认（不指定）」），读端点照常 200——能力面失败不得让路由读面整体失败。组合根注入 `sessionController.modelCatalog`。 */
  getModelCatalog?(): Promise<ModelCatalogLike | undefined>
  /** 等待已发起的路由配置落盘（写端点用）。 */
  awaitRouteWrite?(): Promise<void>
  /** 信任围栏（测试缝）；缺省 `isTrustedRequest`。 */
  isLoopback?: (req: IncomingMessage) => boolean
  /** 计费档判定基准时刻（epoch ms，测试缝）；缺省 `Date.now`。 */
  now?: () => number
}

/** 本包路由面的错误码闭集（每个码在 {@link ROUTE_ERROR_STATUS} 里都有且只有一个状态码）。 */
export type RouteErrorCode =
  | 'bad-request'
  | 'invalid-field'
  | 'unknown-kind'
  | 'immutable-field'
  | 'invalid-instance-id'
  | 'instance-not-found'
  | 'write-failed'
  | 'internal-error'
  | 'loopback-denied'
  | 'method-not-allowed'

/** 错误码 → HTTP 状态码满键表（实例面口径：`instance-not-found` = 404）。 */
export const ROUTE_ERROR_STATUS: Readonly<Record<RouteErrorCode, number>> = {
  'bad-request': 400,
  'invalid-field': 400,
  'unknown-kind': 400,
  'immutable-field': 400,
  'invalid-instance-id': 400,
  // 读面未找到回 404；同一 wire 码在写面（改指 / 引用的实例不存在）回 409，状态由调用点选，见 ROUTE_CONFLICT_STATUS。
  'instance-not-found': 404,
  'write-failed': 500,
  'internal-error': 500,
  'loopback-denied': 403,
  'method-not-allowed': 405,
}

/** 错误信封写出器（`{ error: { code, detail? } }`，状态码取自 {@link ROUTE_ERROR_STATUS}）：信封形状与「空 detail 不写出」由共享包承担。 */
export const sendError: RouteErrorWriter<RouteErrorCode> = createRouteErrorWriter(ROUTE_ERROR_STATUS)

/** 路由写面（条目 / 限制模式）的冲突码：`instance-not-found` 在这两面表示「改指 / 引用的实例 不存在」，回 **409**；实例单项面同一线缆码表示「路径里的实例不存在」，回 404。同一线缆码的两种状态压不进一张表，故按面各持一张满键表（都只有一格，同样不缺键）。 */
export const ROUTE_CONFLICT_STATUS: Readonly<Record<'instance-not-found', number>> = {
  'instance-not-found': 409,
}

/** 冲突码写出器（信封形状同 {@link sendError}）。 */
export const sendConflict: RouteErrorWriter<'instance-not-found'> = createRouteErrorWriter(ROUTE_CONFLICT_STATUS)

/** 统一前置守卫工厂：信任围栏 + 方法校验（单方法与多方法同一份）。判定顺序由共享 `guardRoute` 承担（围栏 → 403，方法不在允许集 → 405）；本工厂只把本包的 依赖缝与路由自己的方法集接上——单方法端点传只含一个元素的数组即可。 */
export function createMethodGuard(
  deps: Pick<CostPanelRoutesDeps, 'isLoopback'>,
  methods: readonly string[],
): (req: IncomingMessage, res: ServerResponse) => boolean {
  return (req, res) =>
    guardRoute(req, res, sendError, {
      loopbackDenied: 'loopback-denied',
      methodNotAllowed: 'method-not-allowed',
      methods,
      isLoopback: deps.isLoopback,
    })
}
