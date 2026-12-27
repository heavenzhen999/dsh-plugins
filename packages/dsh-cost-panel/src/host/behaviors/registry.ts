/**
 * 读数方案 registry：每项只描述相对路径与解析方式，端点由 `billingBaseOf` 在运行期解析。
 *
 * @module dsh-cost-panel/host/behaviors/registry
 */
import type { BalanceView, ChannelId, ReadingSchemeId, WindowDimension } from '../../shared/types/index.ts'
import { PANEL_PROVIDERS } from '../../shared/constants.ts'
import type { AmrProfile } from './amr-config.ts'
import { readAmrProfile } from './amr-config.ts'
import type { ProviderCredentialResolver } from './credentials.ts'
import type { AdapterContext } from './adapter.ts'
import { REASON_NO_CREDENTIALS, REASON_NO_ENDPOINT, failureView, toFailure } from './adapter.ts'
import { billingBaseOf } from './billing-base.ts'
import { DEFAULT_TIMEOUT_MS } from './http.ts'
import { fetchCommandCodeBalance } from './command-code.ts'
import { fetchDeepseekBalance } from './deepseek.ts'
import { fetchOpenDesignBalance } from './open-design.ts'
import { fetchOpencodeGoBalance } from './opencode-go.ts'
import { fetchOpenrouterBalance } from './openrouter.ts'

/** 读数方案：只决定「打哪个相对路径、怎么解析」，不含端点与凭据。 */
export interface ReadingScheme {
  scheme: ReadingSchemeId
}

/** 方案表（顺序 = `PANEL_PROVIDERS` 成员顺序）。 */
export const CHANNELS: readonly ReadingScheme[] = [
  { scheme: 'deepseek' },
  { scheme: 'opencode-go' },
  { scheme: 'openrouter' },
  { scheme: 'command-code' },
  { scheme: 'open-design' },
] as const

/** 供 UI 排序的方案顺序。 */
export const balance = { providerIds: PANEL_PROVIDERS } as const

/** 一次读数请求的绑定：实例的两个外键 + 通道自己的端点。 */
export interface ChannelBinding {
  readonly channelId: ChannelId
  readonly scheme: ReadingSchemeId
  readonly baseUrl: string | null
}

/** Key 回退链由调用方注入；返回空串/undefined/null 均视为无凭据。 */
export type KeyResolver = (binding: ChannelBinding) => string | undefined | null | Promise<string | undefined | null>

/** 把 `host/behaviors/credentials.ts` 的通道级解析链包装成 registry 的 `KeyResolver`。解析链自身永不抛错；本包装再兜一层（异常 → 无凭据），保证「无 key → 适配器返回 失败视图、永不抛错」的既有语义。 */
export function createCredentialKeyResolver(resolver: ProviderCredentialResolver): KeyResolver {
  return async (binding: ChannelBinding): Promise<string | undefined> => {
    try {
      // 明文只在回调参数里出现，不进入 `withSecret` 的返回值。
      return await resolver.withSecret(binding.channelId, (resolution) => {
        const value = resolution.value
        return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
      })
    } catch {
      return undefined
    }
  }
}

/** `fetchBalance` 可注入依赖（超时/now/fetchImpl 供测试与调度层覆盖）。 */
export interface FetchBalanceOptions {
  timeoutMs?: number
  fetchImpl?: typeof fetch
  now?: () => number
  /** 主进度条维度（`providers[p].progress.dimension`，由调度层第三参透传）；缺省由适配器回落 `rolling`。 */
  dimension?: WindowDimension
  /** AMR 档案读取（仅 `open-design` 使用）；缺省现读真实档案，测试注入替身。 */
  amrProfile?: () => AmrProfile | null
}

type BalanceAdapter = (ctx: AdapterContext) => Promise<BalanceView>

const ADAPTERS: Record<ReadingSchemeId, BalanceAdapter> = {
  deepseek: fetchDeepseekBalance,
  'opencode-go': fetchOpencodeGoBalance,
  openrouter: fetchOpenrouterBalance,
  'command-code': fetchCommandCodeBalance,
  'open-design': fetchOpenDesignBalance,
}

/** 五套读数方案（浅拷贝）。 */
export function listChannels(): ReadingScheme[] {
  return CHANNELS.map((channel) => ({ ...channel }))
}

/** 按一次绑定拉取余额。 */
export async function fetchBalance(
  binding: ChannelBinding,
  keyResolver: KeyResolver,
  options: FetchBalanceOptions = {},
): Promise<BalanceView> {
  const baseUrl = billingBaseOf(
    binding.scheme,
    normalizeBaseUrl(binding.baseUrl),
    options.amrProfile ?? readAmrProfileNow,
  )
  if (baseUrl === null) {
    return failureView(binding.channelId, 'error', REASON_NO_ENDPOINT)
  }

  const apiKey = await resolveKey(binding, keyResolver)
  if (apiKey === undefined) {
    return failureView(binding.channelId, 'no-credentials', REASON_NO_CREDENTIALS)
  }

  const adapter = ADAPTERS[binding.scheme]
  const ctx: AdapterContext = {
    channelId: binding.channelId,
    spec: { scheme: binding.scheme },
    apiKey,
    baseUrl,
    timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    fetchImpl: options.fetchImpl ?? fetch,
    now: options.now ?? Date.now,
    ...(options.dimension === undefined ? {} : { dimension: options.dimension }),
  }

  try {
    return await adapter(ctx)
  } catch (error) {
    return toFailure(binding.channelId, error)
  }
}

/** 解析凭据：resolver 抛错或返回空白串一律视为无凭据（不发请求）。 */
async function resolveKey(binding: ChannelBinding, keyResolver: KeyResolver): Promise<string | undefined> {
  let raw: string | undefined | null
  try {
    raw = await keyResolver(binding)
  } catch {
    return undefined
  }
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  return trimmed === '' ? undefined : trimmed
}

/** 缺省 AMR 读取：现读真实档案（惰性——只有 `open-design` 分支会调用）。 */
function readAmrProfileNow(): AmrProfile | null {
  return readAmrProfile(process.env)
}

function normalizeBaseUrl(raw: string | null): string | null {
  const trimmed = raw?.trim() ?? ''
  if (trimmed === '') return null
  return trimmed.replace(/\/+$/, '')
}
