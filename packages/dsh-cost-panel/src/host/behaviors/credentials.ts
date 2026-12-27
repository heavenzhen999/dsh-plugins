/**
 * host 侧凭据解析：按通道凭据引用经宿主凭据服务取数；`open-design` 只认本地 AMR 控制密钥。
 *
 * @module dsh-cost-panel/host/behaviors/credentials
 */
import type { ChannelId } from '../../shared/types/index.ts'
import { readAmrProfile, type AmrProfile } from './amr-config.ts'

// ref 语法（内联复刻 @deepseek-ai/dsh-credentials）

/** 凭据引用名语法——与 DSH 侧 `REF_PATTERN` 逐字一致（`/^[A-Za-z_][A-Za-z0-9_]*$/`）。
 * 不用大写专用的写法：否则小写但合法的 ref 会被误判为「未设置」而漏抓。 */
export const CREDENTIAL_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

/** 是否是合法凭据引用名（非法名读作「未设置」，不抛错）。 */
export function isCredentialRefName(value: unknown): value is string {
  return typeof value === 'string' && CREDENTIAL_REF_PATTERN.test(value)
}

/** brand 一个合法引用名。 */
export function credentialRef(value: string): string {
  if (!isCredentialRefName(value)) {
    throw new TypeError(`credential ref "${value}" must match ${String(CREDENTIAL_REF_PATTERN)}`)
  }
  return value
}

/** 解析来源：宿主凭据服务返回的 `source` 字符串（缺失回落 `'discovered'`）；Open Design 固定 `'amr-profile'`；无凭据 `'none'`。 */
export type CredentialSource = string

/** 一次解析的**内部**结果（含明文）；明文只出现在这里与 `withSecret` 的回调参数内。 */
export interface CredentialResolution {
  /** 命中的引用名；`amr-profile` / `none` 为 null。 */
  ref: string | null
  value: string | null
  source: CredentialSource
  /** `value !== null` 的稳定只读投影。 */
  configured: boolean
}

/** 对外可见的解析结论（`resolve` 的出口，**不含明文**）。 */
export type ProviderCredentialResolution =
  | { state: 'configured'; ref: string | null; source: Exclude<CredentialSource, 'none'> }
  | { state: 'no-credentials' }

/** 宿主 `credentials.resolve` 的返回值（与设计 `ResolvedCredentialLike` 同构）。 */
export interface ResolvedCredentialLike {
  readonly value?: string
  readonly source?: string
}

/** `describe` 的只读描述（不含值），供 `/state` 报 `configured`。 */
export interface CredentialDescription {
  readonly configured: boolean
  readonly source?: string
  readonly writable?: boolean
  /** 宿主计算的掩码；宿主未提供时面板侧输出 `null`，不自行生成。 */
  readonly masked?: string
}

/** 凭据服务缝（`ctx.credentials`）。 */
export interface CredentialSeam {
  resolve?(ref: unknown): ResolvedCredentialLike | undefined | Promise<ResolvedCredentialLike | undefined>
  describe?(ref: unknown): CredentialDescription | undefined | Promise<CredentialDescription | undefined>
}

/** 解析器接口（调度层每周期按实例绑定的通道调用一次）。 */
export interface ProviderCredentialResolver {
  /** 解析结论（不含明文；永不抛错）。 */
  resolve(channelId: ChannelId): Promise<ProviderCredentialResolution>
  /** 在回调内使用明文（取数请求鉴权）。明文经**参数**交给 `consume`，不进入返回对象；`consume` 抛错向上传播（调用方自己决定降级），解析链本身仍不抛错。 */
  withSecret<T>(channelId: ChannelId, consume: (resolution: CredentialResolution) => T | Promise<T>): Promise<T>
  /** 重试「首次服务就绪」判定（幂等；已触发过则直接返回 `true`）。组合根在**没有凭据消费点**的启动路径上用它兜底，保证一次性刷新不被吞掉。 */
  probeReadiness?(): boolean
}

/** `createCredentialResolver` 依赖（均惰性现取，服务可能晚于组装挂载）。**刻意不含配置或设置读面**：凭据只有一个来源（宿主凭据服务）。 */
export interface CredentialResolverDeps {
  /** `ctx.get('credentials')` 的**惰性**读取（每次解析现取）。 */
  credentials?: () => CredentialSeam | undefined
  /** 通道 → 凭据引用名（发现探针的 `credentialRefOf`；`open-design` 恒为 `null`）。 */
  credentialRefOf?: (channelId: ChannelId) => string | null
  /** AMR 本地档案的读取缝（**仅** `open-design`）：缺省读 `{AMR_HOME 或 ~/.amr}/config.json` 的 `prod.controlKey`。 */
  amrProfile?: () => AmrProfile | null
  /** **一次性**服务就绪通知（启动刷新用）。 */
  onServiceAvailable?: () => void
}

/** 宿主未给 `source` 时的回落来源。 */
const HOST_SOURCE_FALLBACK = 'discovered'

const NO_CREDENTIAL: CredentialResolution = { ref: null, value: null, source: 'none', configured: false }

const NO_CHANNEL_CREDENTIAL: ProviderCredentialResolution = { state: 'no-credentials' }

/** 惰性取凭据缝：缺失/抛错一律读作不可得（永不冒泡）。 */
function seamOf(deps: Pick<CredentialResolverDeps, 'credentials'>): CredentialSeam | undefined {
  try {
    return deps.credentials?.()
  } catch {
    return undefined
  }
}

/** 现取通道的凭据引用名：缺失/抛错/空白/非法一律 `null`（永不冒泡）。 */
function refOf(deps: Pick<CredentialResolverDeps, 'credentialRefOf'>, channelId: ChannelId): string | null {
  try {
    const raw = deps.credentialRefOf?.(channelId)
    if (typeof raw !== 'string') return null
    const ref = raw.trim()
    return isCredentialRefName(ref) ? ref : null
  } catch {
    return null
  }
}

/** 经宿主凭据服务解析一个 ref：未配置/空值/抛错一律无凭据（永不冒泡）。 */
async function resolveViaHost(seam: CredentialSeam | undefined, ref: string): Promise<CredentialResolution> {
  if (seam?.resolve === undefined) return { ...NO_CREDENTIAL }
  try {
    const resolved = await seam.resolve(credentialRef(ref))
    const raw = resolved?.value
    if (typeof raw !== 'string') return { ...NO_CREDENTIAL }
    const value = raw.trim()
    if (value === '') return { ...NO_CREDENTIAL }
    const hostSource = resolved?.source
    const source = typeof hostSource === 'string' && hostSource.trim() !== '' ? hostSource.trim() : HOST_SOURCE_FALLBACK
    return { ref, value, source, configured: true }
  } catch {
    return { ...NO_CREDENTIAL }
  }
}

/** 安全读本地 AMR 档案：抛错/非对象一律读作「不可用」（永不冒泡）。 */
function safeAmrProfile(read: () => AmrProfile | null): AmrProfile | null {
  try {
    const profile = read()
    return profile !== null && typeof profile === 'object' ? profile : null
  } catch {
    return null
  }
}

function profileOf(deps: Pick<CredentialResolverDeps, 'amrProfile'>): AmrProfile | null {
  const read = deps.amrProfile ?? ((): AmrProfile | null => readAmrProfile(process.env))
  return safeAmrProfile(read)
}

/** Open Design 通道：唯一走本机 AMR 档案的通道（宿主凭据引用对它不生效）。 */
const OPEN_DESIGN_CHANNEL = 'open-design'

/** 读本地 AMR 档案的 `prod.controlKey`（`open-design` 的唯一凭据来源）。 */
function amrOnly(deps: CredentialResolverDeps): CredentialResolution {
  const profile = profileOf(deps)
  const controlKey = typeof profile?.controlKey === 'string' ? profile.controlKey.trim() : ''
  if (controlKey !== '') return { ref: null, value: controlKey, source: 'amr-profile', configured: true }
  return { ...NO_CREDENTIAL }
}

/** 跑一次解析：`open-design` 走 AMR 例外，其余只按发现引用经宿主凭据服务取数。
 * 容忍边界：各缝自身 try，失败口径稳定为「不可解析返回统一结论、永不抛错」。 */
async function runChain(deps: CredentialResolverDeps, channelId: ChannelId): Promise<CredentialResolution> {
  if (channelId === OPEN_DESIGN_CHANNEL) return amrOnly(deps)
  const ref = refOf(deps, channelId)
  if (ref === null) return { ...NO_CREDENTIAL }
  return resolveViaHost(seamOf(deps), ref)
}

/** 建解析器（provider 级单链）。 */
export function createCredentialResolver(deps: CredentialResolverDeps): ProviderCredentialResolver {
  /** 服务就绪是一次性事件（挂载可能晚于 `apply`，也可能早于本解析器构造）。 */
  let readyFired = false

  /** 每次解析 / 就绪探测时现取：凭据服务可得即就绪，首次就绪触发一次回调；不缓存负结果。 */
  const observeServices = (): boolean => {
    const available = seamOf(deps) !== undefined
    if (!readyFired && available) {
      readyFired = true
      try {
        deps.onServiceAvailable?.()
      } catch {
        // 钩子只做「补一次刷新」，抛错不得污染解析链。
      }
    }
    return readyFired
  }

  const useSecret = async <T>(
    channelId: ChannelId,
    consume: (resolution: CredentialResolution) => T | Promise<T>,
  ): Promise<T> => {
    observeServices()
    return consume(await runChain(deps, channelId))
  }

  return {
    /** 解析结论：**不含明文**。每次调用都观察一次服务可得性（同时驱动一次性就绪钩子）。 */
    async resolve(channelId: ChannelId): Promise<ProviderCredentialResolution> {
      const internal = await useSecret(channelId, (resolution) => resolution)
      if (!internal.configured || internal.value === null || internal.source === 'none') {
        return { ...NO_CHANNEL_CREDENTIAL }
      }
      return { state: 'configured', ref: internal.ref, source: internal.source }
    },

    /** 在回调内使用明文：明文只经参数出现，不进入本方法的返回值。 */
    withSecret<T>(channelId: ChannelId, consume: (resolution: CredentialResolution) => T | Promise<T>): Promise<T> {
      return useSecret(channelId, consume)
    },

    /** 供组合根在调度空转期间重试「首次就绪」判定（惰性 getter 现取；不触发网络）。 */
    probeReadiness(): boolean {
      return observeServices()
    },
  }
}
