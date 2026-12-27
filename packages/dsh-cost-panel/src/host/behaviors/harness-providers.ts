/**
 * host 侧 Harness 探针：通道存在性来自宿主 provider 目录（`ctx.llm.listProviders()`），非敏感配置按目录声明的
 * 设置命名空间与路径从脱敏设置投影（`ctx.settings.describe({ redactSecrets: true })`）读取。
 *
 * @module dsh-cost-panel/host/behaviors/harness-providers
 */

import { DSH_HOME_DIR_NAME, DSH_HOME_ENV, resolveDshHome } from '@heavenzhen999/dsh-plugin-shared'
import type { ChannelId, ConfigProviderInstance, ModelCandidate } from '../../shared/types/index.ts'
import { DEEPSEEK_OFFICIAL_CHANNEL } from '../../shared/config-runtime.ts'

/** 账号登录类通道的显式登记表（账号类判据的两支之一）。 */
export const ACCOUNT_CHANNEL_IDS: readonly ChannelId[] = ['deepseek-account']

const ACCOUNT_CHANNEL_SUFFIX = '-account'

/** Open Design 通道：凭据只来自本机 AMR 档案，不进入宿主凭据引用映射。 */
const OPEN_DESIGN_CHANNEL = 'open-design'

function isAccountChannel(channelId: ChannelId): boolean {
  const id = channelId.trim()
  return ACCOUNT_CHANNEL_IDS.includes(id) || id.endsWith(ACCOUNT_CHANNEL_SUFFIX)
}

/** 凭据引用名语法：与宿主 `REF_PATTERN`（及本包 `packages/dsh-cost-panel/src/host/behaviors/credentials.ts` 的同名常量）逐字一致。 */
const CREDENTIAL_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

const API_KEY_ENV_FIELD = 'apiKeyEnv'

const BASE_URL_FIELD = 'baseURL'

/** 宿主全局模型配置命名空间（全局项，不是 provider 配置命名空间）。 */
const AGENT_DEFAULT_MODEL_NS = 'agent-default-model'

const SUBAGENT_MODELS_NS = 'subagent-model-selection-settings'

const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com/anthropic'

const DEFAULT_DEEPSEEK_BASE_URL_ORIGIN = 'https://api.deepseek.com'

/** 共享包的 DSH_HOME 解析原样再导出（组合根的本地数据目录用途；发现本身不读任何配置文件）。 */
export { DSH_HOME_DIR_NAME, DSH_HOME_ENV, resolveDshHome }

function endpointOriginOf(raw: string | undefined): string | null {
  const trimmed = (raw ?? '').trim()
  if (trimmed === '') return null
  try {
    return new URL(trimmed).origin
  } catch {
    return null
  }
}

/** 官方直连通道的余额根：配置端点取 origin，未配置 / 非法回落宿主默认。 */
function deepseekBalanceRoot(configured: string | undefined): string {
  return endpointOriginOf(configured) ?? endpointOriginOf(DEFAULT_DEEPSEEK_BASE_URL) ?? DEFAULT_DEEPSEEK_BASE_URL_ORIGIN
}

// 宿主服务最小结构面（本包不依赖宿主 llm / settings 包，按镜像惯例本地声明）

/** 宿主 `ctx.llm.listProviders()` 的元素面。 */
export interface LlmProviderInfoLike {
  readonly id: string
  readonly name?: string
}

/** 宿主 `ctx.llm.listConfigurableProviders()` 的元素面（只用到定位设置的三项）。 */
export interface LlmConfigurableProviderLike {
  readonly provider: string
  readonly displayName?: string
  readonly settingsNs: string
  readonly settingsPath: readonly string[]
  readonly declared?: boolean
  readonly defaultBaseURL?: string
  readonly baseURLEnv?: readonly string[]
  readonly nativeAuth?: { readonly env: readonly string[]; readonly oauth: boolean }
  readonly error?: string
}

/** 宿主 provider 目录读面（`ctx.llm`）。 */
export interface LlmCatalogSeam {
  listProviders?(): readonly LlmProviderInfoLike[]
  listConfigurableProviders?(): readonly LlmConfigurableProviderLike[]
}

/** `ctx.settings.describe` 返回项的最小结构面。 */
export interface SettingsDescriptorLike {
  readonly ns: string
  readonly value?: unknown
  readonly secrets?: readonly { readonly path: readonly string[]; readonly set: boolean }[]
}

/** 宿主设置读面（`ctx.settings`）。 */
export interface SettingsDescribeSeam {
  describe?(options?: { readonly redactSecrets?: boolean }): readonly SettingsDescriptorLike[]
}

/** 探针依赖：两个宿主服务都按调用现取（异步挂载），可缺失、可抛错。 */
export interface HarnessProviderProbeDeps {
  llm?: () => LlmCatalogSeam | undefined
  settings?: () => SettingsDescribeSeam | undefined
}

/** 惰性取服务：getter 缺失 / 抛错一律视为服务不可用。 */
function serviceOf<T>(getter: (() => T | undefined) | undefined): T | undefined {
  if (getter === undefined) return undefined
  try {
    return getter() ?? undefined
  } catch {
    return undefined
  }
}

/** 读目录里的通道 id：字典序去重；方法缺失 / 抛错 / 结构不符 → 空集合。 */
function providerIdsOf(catalog: LlmCatalogSeam | undefined): string[] {
  if (catalog === undefined || typeof catalog.listProviders !== 'function') return []
  let providers: readonly LlmProviderInfoLike[]
  try {
    providers = catalog.listProviders()
  } catch {
    return []
  }
  if (!Array.isArray(providers)) return []
  const ids = new Set<string>()
  for (const provider of providers as readonly unknown[]) {
    if (provider === null || typeof provider !== 'object') continue
    const raw: unknown = (provider as { id?: unknown }).id
    if (typeof raw !== 'string') continue
    const id = raw.trim()
    if (id !== '') ids.add(id)
  }
  return [...ids].sort()
}

function isSettingsPath(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((segment) => typeof segment === 'string')
}

/** 目录条目按 provider 建索引：只收能定位到设置（命名空间非空、路径为字符串数组）的条目。 */
function configurableIndexOf(catalog: LlmCatalogSeam | undefined): ReadonlyMap<string, LlmConfigurableProviderLike> {
  const index = new Map<string, LlmConfigurableProviderLike>()
  if (catalog === undefined || typeof catalog.listConfigurableProviders !== 'function') return index
  let entries: readonly LlmConfigurableProviderLike[]
  try {
    entries = catalog.listConfigurableProviders()
  } catch {
    return index
  }
  if (!Array.isArray(entries)) return index
  for (const entry of entries as readonly unknown[]) {
    if (entry === null || typeof entry !== 'object') continue
    const record = entry as Record<string, unknown>
    const provider = typeof record.provider === 'string' ? record.provider.trim() : ''
    const settingsNs = typeof record.settingsNs === 'string' ? record.settingsNs.trim() : ''
    if (provider === '' || settingsNs === '' || index.has(provider)) continue
    const settingsPath = record.settingsPath
    if (!isSettingsPath(settingsPath)) continue
    index.set(provider, { provider, settingsNs, settingsPath })
  }
  return index
}

/** 一次刷新只读一次脱敏投影：方法缺失 / 抛错 / 结构不符 → 空集合。 */
function describeSettings(service: SettingsDescribeSeam | undefined): readonly SettingsDescriptorLike[] {
  if (service === undefined || typeof service.describe !== 'function') return []
  try {
    const described = service.describe({ redactSecrets: true })
    return Array.isArray(described) ? described : []
  } catch {
    return []
  }
}

function descriptorValueOf(descriptors: readonly SettingsDescriptorLike[], ns: string): unknown {
  for (const descriptor of descriptors as readonly unknown[]) {
    if (descriptor === null || typeof descriptor !== 'object') continue
    const record = descriptor as { ns?: unknown; value?: unknown }
    if (record.ns === ns) return record.value
  }
  return undefined
}

/** 按 `settingsNs` + `settingsPath` 逐层取 profile：命中且为对象才返回，否则 null（不抛）。 */
function profileOf(
  descriptors: readonly SettingsDescriptorLike[],
  settingsNs: string,
  settingsPath: readonly string[],
): Record<string, unknown> | null {
  let cursor = descriptorValueOf(descriptors, settingsNs)
  for (const segment of settingsPath) {
    if (cursor === null || typeof cursor !== 'object' || Array.isArray(cursor)) return null
    cursor = (cursor as Record<string, unknown>)[segment]
  }
  if (cursor === null || typeof cursor !== 'object' || Array.isArray(cursor)) return null
  return cursor as Record<string, unknown>
}

/** profile 上的字符串字段：非字符串或空白一律读作未配置。 */
function stringFieldOf(profile: Record<string, unknown> | null, field: string): string | undefined {
  if (profile === null) return undefined
  const raw: unknown = profile[field]
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return trimmed === '' ? undefined : trimmed
}

/** 通道端点：官方直连保留 origin 兼容口径，其余通道只认自己配置的地址（不用目录默认地址改写）。 */
function baseUrlOf(channelId: ChannelId, profile: Record<string, unknown> | null): string | null {
  const configured = stringFieldOf(profile, BASE_URL_FIELD)
  if (channelId === DEEPSEEK_OFFICIAL_CHANNEL) return deepseekBalanceRoot(configured)
  return configured ?? null
}

/** profile 上的凭据引用名：只收匹配引用语法的字符串，其余（含非法名）读作「未配置」。 */
function credentialRefOf(profile: Record<string, unknown> | null): string | null {
  const raw = stringFieldOf(profile, API_KEY_ENV_FIELD)
  if (raw === undefined) return null
  return CREDENTIAL_REF_PATTERN.test(raw) ? raw : null
}

/** 一条 `(provider, model)` 原始对（尚未映射到面板成员）。 */
export interface ModelPair {
  provider: string
  model: string
}

function providerModelPairOf(value: unknown): ModelPair | null {
  if (value === null || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const provider = record.provider
  const model = record.model
  if (typeof provider !== 'string' || typeof model !== 'string') return null
  const trimmedProvider = provider.trim()
  const trimmedModel = model.trim()
  if (trimmedProvider === '' || trimmedModel === '') return null
  return { provider: trimmedProvider, model: trimmedModel }
}

/** 模型候选只来自两个宿主全局模型配置命名空间的脱敏投影。 */
function modelsOf(descriptors: readonly SettingsDescriptorLike[]): ModelCandidate[] {
  const pairs: ModelPair[] = []

  const defaultPair = providerModelPairOf(descriptorValueOf(descriptors, AGENT_DEFAULT_MODEL_NS))
  if (defaultPair !== null) pairs.push(defaultPair)

  const subagent = descriptorValueOf(descriptors, SUBAGENT_MODELS_NS)
  if (subagent !== null && typeof subagent === 'object') {
    const allowed = (subagent as Record<string, unknown>).allowedModels
    if (Array.isArray(allowed)) {
      for (const entry of allowed) {
        const pair = providerModelPairOf(entry)
        if (pair !== null) pairs.push(pair)
      }
    }
  }

  return toModelCandidates(pairs)
}

/** 一条被发现到的通道：宿主目录里的一个 provider。 */
export interface DiscoveredChannel {
  readonly id: ChannelId
  /** 端点地址：读自该 provider 自己的设置位置；读不到即 `null`。 */
  readonly baseUrl: string | null
  readonly account: boolean
}

/** 探针输出：命中的 Harness 路由 + 由它们派生的通道全集。 */
export interface HarnessActiveProviders {
  activeRoutes: string[]
  /** 可看数对象全集：宿主目录里当前存在的每个通道，按 `id` 字典序去重。 */
  activeChannels: DiscoveredChannel[]
}

/** {@link HarnessActiveProviders} 加模型候选；放宽在子类型上，免得给基类型加必填字段而改动各处构造点。 */
export interface HarnessDiscovery extends HarnessActiveProviders {
  /** `(provider, model)` 候选（`agent-default-model` 与 `allowedModels[]` 两处，去重后排序）；绝不含凭据片段。 */
  models: ModelCandidate[]
}

const EMPTY_ACTIVE: HarnessDiscovery = { activeRoutes: [], activeChannels: [], models: [] }

/** 通道是否仍在发现结果里（host 侧损坏态的唯一判据）：只看在不在 `activeChannels`，凭据不可解析不参与。 */
export function isChannelDiscovered(channelId: ChannelId, active: HarnessActiveProviders): boolean {
  return active.activeChannels.some((channel) => channel.id === channelId)
}

/** 实例是否仍被 DSH 发现：判据只有 {@link isChannelDiscovered} 一处。 */
export function isInstanceDiscovered(
  instance: Pick<ConfigProviderInstance, 'sourceProviderId'>,
  active: HarnessActiveProviders,
): boolean {
  return isChannelDiscovered(instance.sourceProviderId, active)
}

/** 原始对 → 面板模型候选；出口不含任何凭据片段。 */
export function toModelCandidates(pairs: readonly ModelPair[]): ModelCandidate[] {
  const seen = new Set<string>()
  const collected: ModelCandidate[] = []
  for (const pair of pairs) {
    const provider = pair.provider.trim()
    const model = pair.model.trim()
    if (provider === '' || model === '') continue
    const key = `${provider}\u0000${model}`
    if (seen.has(key)) continue
    seen.add(key)
    collected.push({ provider, model })
  }
  return collected.sort((a, b) => {
    if (a.provider !== b.provider) return a.provider < b.provider ? -1 : 1
    if (a.model < b.model) return -1
    return a.model > b.model ? 1 : 0
  })
}

/** 路由集合 → 发现结果：路由与通道同源同序、字典序去重。 */
export function toActiveProviders(
  routes: readonly string[],
  models: readonly ModelCandidate[] = [],
  baseUrls: ReadonlyMap<string, string> = new Map(),
): HarnessDiscovery {
  const activeRoutes = [...new Set(routes.map((route) => route.trim()).filter((route) => route !== ''))].sort()
  return {
    activeRoutes,
    activeChannels: activeRoutes.map((id) => ({
      id,
      baseUrl: baseUrls.get(id) ?? null,
      account: isAccountChannel(id),
    })),
    models: models.map((candidate) => ({ ...candidate })),
  }
}

/** 启用的 Harness 路由探针。 */
export interface HarnessProviderProbe {
  /** 从宿主目录与脱敏设置重新生成发现快照并返回副本（调度 tick 前调用）。 */
  refreshActive(): HarnessDiscovery
  /** 最近一次发现快照的副本。 */
  getActive(): HarnessDiscovery
  /** 通道到凭据引用名的映射；账号类、Open Design 与非合法引用名一律 `null`。 */
  credentialRefOf(channelId: ChannelId): string | null
  /** 当前发现结果引用的凭据名集合（去重、字典序）；不含账号类与 Open Design 通道。 */
  credentialRefs(): readonly string[]
}

const copyActive = (value: HarnessDiscovery): HarnessDiscovery => ({
  activeRoutes: [...value.activeRoutes],
  activeChannels: value.activeChannels.map((channel) => ({
    id: channel.id,
    baseUrl: channel.baseUrl,
    account: channel.account,
  })),
  models: value.models.map((candidate) => ({ provider: candidate.provider, model: candidate.model })),
})

/** 创建探针：通道存在性只来自宿主目录；目录或设置不可用即降级为可观测的空 / 部分结果，永不抛错。 */
export function createHarnessProviderProbe(deps: HarnessProviderProbeDeps = {}): HarnessProviderProbe {
  let current: HarnessDiscovery = EMPTY_ACTIVE
  let references: ReadonlyMap<ChannelId, string> = new Map()

  return {
    refreshActive(): HarnessDiscovery {
      const catalog = serviceOf(deps.llm)
      const channelIds = providerIdsOf(catalog)
      if (catalog === undefined || channelIds.length === 0) {
        current = { ...EMPTY_ACTIVE }
        references = new Map()
        return copyActive(current)
      }

      const descriptors = describeSettings(serviceOf(deps.settings))
      const configurable = configurableIndexOf(catalog)
      const baseUrls = new Map<string, string>()
      const refs = new Map<ChannelId, string>()
      for (const channelId of channelIds) {
        const entry = configurable.get(channelId)
        const profile = entry === undefined ? null : profileOf(descriptors, entry.settingsNs, entry.settingsPath)
        const baseUrl = baseUrlOf(channelId, profile)
        if (baseUrl !== null) baseUrls.set(channelId, baseUrl)
        const ref = credentialRefOf(profile)
        if (ref !== null && !isAccountChannel(channelId) && channelId !== OPEN_DESIGN_CHANNEL) {
          refs.set(channelId, ref)
        }
      }

      current = toActiveProviders(channelIds, modelsOf(descriptors), baseUrls)
      references = refs
      return copyActive(current)
    },
    getActive(): HarnessDiscovery {
      return copyActive(current)
    },
    credentialRefOf(channelId: ChannelId): string | null {
      return references.get(channelId.trim()) ?? null
    },
    credentialRefs(): readonly string[] {
      return [...new Set(references.values())].sort()
    },
  }
}
