/**
 * host 侧快速添加匹配（纯计算，不做 I/O、不抛错）：官方通道只按身份映射读数方案；自定义通道只在地址
 * 规范化后精确命中已登记的官方端点时匹配；空地址、未知、多命中与中转/自建网关一律省略。
 *
 * @module dsh-cost-panel/host/behaviors/quick-add
 */
import type { ChannelId, ConfigProviderInstance, ConfigProviderKind } from '../../shared/types/index.ts'
import type { ProviderCandidate, QuickAddSuggestion } from '../../shared/protocol.ts'
import type { DiscoveredChannel } from './harness-providers.ts'

/** 官方通道身份（DSH 内置 provider 条目的 id）。官方通道只认这张表，不读取也不校验通道地址。 */
export type OfficialChannelId =
  | 'deepseek-official'
  | 'deepseek-account'
  | 'opencode-go'
  | 'openrouter'
  | 'command-code'
  | 'open-design'

/** 官方通道身份 → 读数方案。 */
export const OFFICIAL_CHANNEL_KINDS: Readonly<Record<OfficialChannelId, ConfigProviderKind>> = {
  'deepseek-official': 'deepseek',
  'deepseek-account': 'deepseek',
  'opencode-go': 'opencode-go',
  openrouter: 'openrouter',
  'command-code': 'command-code',
  'open-design': 'open-design',
}

/** 自定义通道可命中的官方端点规则。 */
export interface OfficialEndpointRule {
  readonly kind: ConfigProviderKind
  readonly endpoint: string
}

/** 官方端点表：只登记可直接复用既有读数路径的地址；Open Design 不设地址规则，自定义地址永不匹配它。 */
export const OFFICIAL_ENDPOINT_RULES: readonly OfficialEndpointRule[] = [
  { kind: 'deepseek', endpoint: 'https://api.deepseek.com' },
  { kind: 'openrouter', endpoint: 'https://openrouter.ai/api/v1' },
  { kind: 'command-code', endpoint: 'https://api.commandcode.ai/provider/v1' },
  { kind: 'opencode-go', endpoint: 'https://opencode.ai/zen/go/v1' },
  { kind: 'opencode-go', endpoint: 'https://opencode.ai/inference/go/v1' },
]

/** 匹配输入：候选表（已按既有候选规则过滤）、同一份发现快照的通道、当前实例列表。 */
export interface QuickAddInput {
  readonly candidates: readonly ProviderCandidate[]
  readonly channels: readonly DiscoveredChannel[]
  readonly instances: readonly Pick<ConfigProviderInstance, 'sourceProviderId'>[]
}

/** 端点规范化：只接受无凭据、无查询串/片断的 https 绝对地址，主机小写、去默认端口、路径去尾斜杠。 */
export function normalizeEndpointBase(raw: string | null | undefined): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : ''
  if (trimmed === '') return null
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  if (parsed.username !== '' || parsed.password !== '') return null
  if (parsed.search !== '' || parsed.hash !== '') return null
  const path = parsed.pathname.replace(/\/+$/u, '')
  return `https://${parsed.host}${path}`
}

/** 自定义通道地址 → 唯一命中的方案；无命中或命中多套方案均返回 `null`。 */
export function matchEndpointKind(
  baseUrl: string | null | undefined,
  rules: readonly OfficialEndpointRule[] = OFFICIAL_ENDPOINT_RULES,
): ConfigProviderKind | null {
  const normalized = normalizeEndpointBase(baseUrl)
  if (normalized === null) return null
  const matched = new Set<ConfigProviderKind>()
  for (const rule of rules) {
    if (normalizeEndpointBase(rule.endpoint) === normalized) matched.add(rule.kind)
  }
  if (matched.size !== 1) return null
  for (const kind of matched) return kind
  return null
}

function officialKindOf(providerId: string): ConfigProviderKind | null {
  if (!Object.hasOwn(OFFICIAL_CHANNEL_KINDS, providerId)) return null
  return OFFICIAL_CHANNEL_KINDS[providerId as OfficialChannelId]
}

/** 候选通道与实例列表 → 可确定的快速添加建议；顺序沿用候选表，已有实例或匹配不确定的通道省略。 */
export function buildQuickAddSuggestions(input: QuickAddInput): QuickAddSuggestion[] {
  const candidates: readonly ProviderCandidate[] = Array.isArray(input.candidates) ? input.candidates : []
  const channels: readonly DiscoveredChannel[] = Array.isArray(input.channels) ? input.channels : []
  const instances: readonly Pick<ConfigProviderInstance, 'sourceProviderId'>[] = Array.isArray(input.instances)
    ? input.instances
    : []

  const baseUrlById = new Map<ChannelId, string | null>()
  for (const entry of channels) {
    if (typeof entry !== 'object' || entry === null || typeof entry.id !== 'string') continue
    baseUrlById.set(entry.id, typeof entry.baseUrl === 'string' ? entry.baseUrl : null)
  }

  const occupied = new Set<string>()
  for (const instance of instances) {
    if (typeof instance !== 'object' || instance === null || typeof instance.sourceProviderId !== 'string') continue
    occupied.add(instance.sourceProviderId.trim())
  }

  const suggestions: QuickAddSuggestion[] = []
  const emitted = new Set<string>()
  for (const entry of candidates) {
    if (typeof entry !== 'object' || entry === null) continue
    const providerId = typeof entry.providerId === 'string' ? entry.providerId.trim() : ''
    if (providerId === '' || occupied.has(providerId) || emitted.has(providerId)) continue
    const kind = officialKindOf(providerId) ?? matchEndpointKind(baseUrlById.get(providerId) ?? null)
    if (kind === null) continue
    const label = typeof entry.label === 'string' && entry.label.trim() !== '' ? entry.label : providerId
    emitted.add(providerId)
    suggestions.push({ providerId, label, kind })
  }
  return suggestions
}
