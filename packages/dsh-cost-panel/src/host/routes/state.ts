/**
 * 路由面动作文件：`GET /api/dsh-cost-panel/state`，出口只含白名单字段，不得含 apiKey。
 *
 * @module dsh-cost-panel/host/routes/state
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import type {
  BalanceView,
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
  ProviderPriceTierName,
  StateView,
} from '../../shared/types/index.ts'
import { CHANNEL_LABELS, PANEL_PROVIDERS } from '../../shared/constants.ts'
import { PATH_STATE, REASON_PENDING, normalizeProviderCardConfig } from '../../shared/protocol.ts'
import { normalizeChannelId } from '../../shared/config-runtime.ts'
import type {
  InstanceListResponse,
  InstanceQuotaView,
  InstanceStateView,
  ProviderCandidate,
  ProviderCredentialState,
  ProviderState,
  ProviderUnavailableView,
} from '../../shared/protocol.ts'
// 类型与真源常量同模块：合并成一条（值导入 + 内联 type 导入，与 `shared/types/index.ts` 同款）。
import {
  isInstanceDiscovered,
  type DiscoveredChannel,
  type HarnessActiveProviders,
} from '../behaviors/harness-providers.ts'
import { DEFAULT_IDLE_BUSY, tierAt } from '../behaviors/pricing.ts'
import { PROVIDER_PRESETS } from '../behaviors/pricing-table.ts'
import { createMethodGuard, sendError, type CostPanelRoutesDeps, type CredentialStateSource } from './route-face.ts'
import { UNCONFIGURED_CREDENTIAL_STATE } from '../behaviors/credential-state.ts'
import { buildQuickAddSuggestions } from '../behaviors/quick-add.ts'

const UNCONFIGURED: CredentialStateSource = UNCONFIGURED_CREDENTIAL_STATE

/** 候选构造的输入：本次发现快照的通道全集 + 逐通道凭据结论。两张表只读这一份输入，故不存在「候选按 A 算、不可选按 B 算」的口径漂移，也不触发 第二次发现。 */
export interface CandidateBuildInput {
  readonly channels: readonly DiscoveredChannel[]
  readonly credentials: ReadonlyMap<ChannelId, { readonly configured: boolean }>
}

/** 候选与不可选：两张互斥且互补的表（每个发现通道恰在一边）。 */
export interface CandidateBuildResult {
  readonly candidates: readonly ProviderCandidate[]
  readonly unavailable: readonly ProviderUnavailableView[]
}

/** 发现通道 → 候选与不可选两张表（`/state` 的唯一产出点）。 */
export function buildCandidates(input: CandidateBuildInput): CandidateBuildResult {
  const candidates: ProviderCandidate[] = []
  const unavailable: ProviderUnavailableView[] = []
  for (const channel of input.channels) {
    // 展示名只影响显示：未登记的通道回落通道名原值（`shared/types/index.ts` 的 CHANNEL_LABELS 约定）。
    const label = CHANNEL_LABELS[channel.id] ?? channel.id
    // 账号登录通道直接可选：它没有 API key 门（读数走宿主账号服务）；未登录由读数层 归一为 `no-credentials`，不再是「不可建」。
    if (channel.account) {
      candidates.push({ providerId: channel.id, label })
      continue
    }
    if (input.credentials.get(channel.id)?.configured !== true) {
      unavailable.push({ providerId: channel.id, label, reason: 'no-credentials' })
      continue
    }
    candidates.push({ providerId: channel.id, label })
  }
  return { candidates, unavailable }
}

/** 构造 `/state` 的逐实例投影：只搬运实例自身字段与 `broken` / `quota` 两个派生态，凭据不参与（按通道解析）。 */
export function buildInstanceState(
  instance: ConfigProviderInstance,
  quota?: InstanceQuotaView,
  broken?: boolean,
): InstanceStateView {
  return {
    id: instance.id,
    label: instance.label,
    sourceProviderId: instance.sourceProviderId,
    kind: instance.kind,
    thresholds: { ...instance.thresholds },
    // 损坏态：唯一判据 = 关联通道是否仍在发现快照里（凭据不参与）。
    ...(broken === undefined ? {} : { broken }),
    // 读数随实例走（键恒在但可缺省：取值器缺席 = 本面不下发，client 按无数据态渲染）。
    ...(quota === undefined ? {} : { quota }),
  }
}

/** 逐实例投影（实例数组 → `InstanceStateView[]`）：包内唯一的组装点，`/state`、`/refresh` 与实例列表 / 写端点回包共用一份形状。 */
export async function buildInstanceViews(
  instances: readonly ConfigProviderInstance[],
  deps: Pick<CostPanelRoutesDeps, 'getInstanceQuota'>,
  active?: HarnessActiveProviders,
): Promise<InstanceStateView[]> {
  return instances.map((instance) =>
    buildInstanceState(
      instance,
      deps.getInstanceQuota?.(instance.id),
      active === undefined ? undefined : !isInstanceDiscovered(instance, active),
    ),
  )
}

/** 写端点落盘后的**新状态**响应：与实例列表端点同形（`InstanceListResponse`）。 */
export async function buildInstanceListResponse(
  instances: readonly ConfigProviderInstance[],
  deps: Pick<CostPanelRoutesDeps, 'getInstanceQuota'>,
): Promise<InstanceListResponse> {
  return { instances: await buildInstanceViews(instances, deps) }
}

/** Promise 判定（同步兜底读取面无法等待异步实现）。 */
function isThenable(value: unknown): value is Promise<unknown> {
  return value !== null && typeof value === 'object' && typeof (value as { then?: unknown }).then === 'function'
}

/** 构造 `/state` 的单家条目（`ProviderState`）。红线：`credential` 只搬运 `configured/source/writable/masked`—— **没有** 明文字段可填，`masked` 只取自宿主凭据描述。 */
export function buildProviderState(
  providerId: PanelProviderId,
  config: ConfigValues,
  balances: readonly BalanceView[],
  deps: Pick<CostPanelRoutesDeps, 'getCredentialState' | 'now'>,
  resolvedCredential?: CredentialStateSource,
): ProviderState {
  const row = config.providers[providerId]
  let source: CredentialStateSource
  if (resolvedCredential !== undefined) {
    source = resolvedCredential
  } else {
    // 同步兜底（handler 未覆盖到的调用方）：异步实现（Promise）无法在此同步等待 → 降级为「未配置」；`/state` handler 自己 `await` 并显式传 resolvedCredential。读取面抛错一律降级为「未配置」（绝不把凭据错误放大成 500）。
    try {
      const read = deps.getCredentialState?.(normalizeChannelId(providerId))
      source = read === undefined || isThenable(read) ? UNCONFIGURED : read
    } catch {
      source = UNCONFIGURED
    }
  }
  const credential: ProviderCredentialState = {
    // ref 名仅来自解析链发现的引用（`explicit-key` / 未配置 = 空串）。
    ref: source.ref ?? '',
    configured: source.configured,
    ...(source.source !== undefined ? { source: source.source } : {}),
    writable: source.writable,
    masked: source.configured ? source.masked : null,
  }
  return {
    providerId,
    // 唯一判据 = 有凭据（不存在通道开关一类的附加条件）。
    usable: credential.configured,
    credential,
    // 卡片输入的生产通路 = config 行 → host 归一/判定 → `/state`。
    cardConfig: normalizeProviderCardConfig(row),
    tier: tierOf(providerId, row, deps.now?.() ?? Date.now()),
    // 兜底占位与调度器骨架同形（首轮尚未返回 = 加载态，非「失败」也非「禁用」）。
    balance: balances.find((view) => view.providerId === providerId) ?? {
      providerId,
      currency: null,
      status: 'error',
      fetchedAt: 0,
      reason: REASON_PENDING,
    },
  }
}

/** 当前计费档：**host 侧**按配置 + 预设闲时窗口判定后下发，client 不复刻时窗/价格逻辑。预设 `offPeak === null`（无闲忙差异，如 openrouter） → `'flat'`（不显示忙/闲标签）。 */
function tierOf(
  providerId: PanelProviderId,
  row: ConfigValues['providers'][PanelProviderId] | undefined,
  atMs: number,
): ProviderPriceTierName {
  const preset = PROVIDER_PRESETS.find((item) => item.providerId === providerId)
  if (preset?.offPeak === null || preset?.offPeak === undefined) return 'flat'
  return tierAt(atMs, DEFAULT_IDLE_BUSY, preset.offPeak)
}

/** dataAsOf：最新一次成功取值的 epoch ms（无 = 0）。 */
function dataAsOf(balances: readonly BalanceView[]): number {
  let latest = 0
  for (const view of balances) {
    if (view.status === 'ok' && view.fetchedAt > latest) latest = view.fetchedAt
  }
  return latest
}

/** 单条路由装配：`GET /state` → 200 `StateView`（本动作唯一路由定义）。 */
export function makeStateRoute(deps: CostPanelRoutesDeps): WebRoute {
  const guard = createMethodGuard(deps, ['GET'])
  const handler = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!guard(req, res)) return
    try {
      // 发现结果只取一次：候选表、不可选条目、实例损坏态与 `activeChannels` 都由本快照派生，全组装点不存在第二个发现来源。
      const active = deps.getActive()
      const channels = active.activeChannels
      const balances = deps.getBalances()
      // 凭据面只解析这一张表：发现到的每条通道各一次（候选判据要读它），外加旧投影 （设置卡的 `providers[]` 五行）**对应的现通道**——方案名不是通道名（`deepseek` 对应的 通道是 `deepseek-official`），故按 `normalizeChannelId` 归一后再问凭据缝。
      const credentialStates = new Map<ChannelId, CredentialStateSource>()
      const credentialTargets = new Set<ChannelId>([
        ...PANEL_PROVIDERS.map((providerId) => normalizeChannelId(providerId)),
        ...channels.map((channel) => channel.id),
      ])
      await Promise.all(
        [...credentialTargets].map(async (channelId) => {
          try {
            credentialStates.set(channelId, (await deps.getCredentialState?.(channelId)) ?? UNCONFIGURED)
          } catch {
            credentialStates.set(channelId, UNCONFIGURED)
          }
        }),
      )
      // 实例投影不带凭据面：凭据按通道解析（上面的 `credentialStates` 即唯一解析结果），实例只搬运自身字段 + 读数 + 损坏态派生。
      const instances = deps.getConfig().configProviders
      // 候选表与不可选条目**同一次遍历**产出、互为补集：一次分流即定归属，不另算差集。
      const { candidates, unavailable } = buildCandidates({ channels, credentials: credentialStates })
      // 快速添加建议复用这一份发现快照、同一份候选表与当前实例列表（不触发第二次发现）。
      const quickAddSuggestions = buildQuickAddSuggestions({ candidates, channels, instances })
      const payload: StateView = {
        // 接口形状唯一真源；无实例 = `[]`（键恒在，不省略）。逐实例字段只走一处组装（`buildInstanceViews`），损坏态读上面同一份 `active` 快照。
        instances: await buildInstanceViews(instances, deps, active),
        // 候选表 = 发现通道里「非账号类 ∧ 凭据可解析」的那些（空发现 = `[]`，键恒在）：与不可选条目同一次遍历产出，过滤只读上面那份已解析的凭据快照（不重复解析）。
        providerCandidates: [...candidates],
        // 建议 = 候选里能确定匹配方案且尚未建实例的那些；每项只含 providerId / label / kind（不带凭据、不带地址）。
        quickAddSuggestions,
        // 不可选条目 = 其余通道（两档原因由 `buildCandidates` 分流）：同一份快照、同一次遍历，与候选表互斥且互补，且不触发第二次发现。
        providerUnavailable: [...unavailable],
        // 发现快照原样下发（诊断与损坏态同源）：client 不必再发现一次。
        activeChannels: channels.map((channel) => ({
          id: channel.id,
          baseUrl: channel.baseUrl,
          account: channel.account,
        })),
        providers: PANEL_PROVIDERS.map((providerId) =>
          buildProviderState(
            providerId,
            deps.getConfig(),
            balances,
            deps,
            credentialStates.get(normalizeChannelId(providerId)),
          ),
        ),
        presets: [...PROVIDER_PRESETS],
        // 兼容面：client 半区仍从顶层 `balances` 取数，故保留。
        balances,
        // 轮播成员 = 全部 `PANEL_PROVIDERS`（无 enabled / force 过滤），顺序固定。
        members: [...PANEL_PROVIDERS],
        refreshMs: deps.getConfig().refreshMs,
        activeHarnessRoutes: [...active.activeRoutes],
        dataAsOf: dataAsOf(balances),
      }
      writeJson(res, 200, payload)
    } catch {
      sendError(res, 'internal-error')
    }
  }
  return { kind: 'exact', path: PATH_STATE, handler }
}
