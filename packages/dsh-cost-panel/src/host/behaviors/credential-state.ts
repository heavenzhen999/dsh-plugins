/**
 * `/state` 的只读凭据投影：出口只有 `{configured, ref, source, masked, writable}`，掩码与来源均取自宿主凭据服务。
 *
 * @module dsh-cost-panel/host/behaviors/credential-state
 */

import type { ChannelId } from '../../shared/types/index.ts'
import {
  credentialRef,
  type CredentialDescription,
  type CredentialSeam,
  type ProviderCredentialResolver,
} from './credentials.ts'

/** Open Design 通道：凭据只来自本地 AMR 档案，不参与宿主凭据引用。 */
const OPEN_DESIGN_CHANNEL = 'open-design'

/** `/state` 单家凭据投影（与 `shared/protocol.ts` `CredentialStateSource` 同形）。 */
export interface CredentialStateView {
  configured: boolean
  /** 命中的凭据引用名；只给引用名，永不含值。 */
  ref?: string
  /** 宿主凭据描述里的来源；Open Design 固定 `amr-profile`。 */
  source?: string
  /** 宿主计算的掩码；宿主未提供即 `null`，面板侧不生成、不占位。 */
  masked: string | null
  /** 该 ref 是否可写（宿主未声明 = false）。 */
  writable: boolean
}

/** 未配置的常量投影（不泄漏任何信息）；`/state` 的同一结论也读这一处。 */
export const UNCONFIGURED_CREDENTIAL_STATE: CredentialStateView = { configured: false, masked: null, writable: false }

/** 建投影器依赖（凭据服务为调用期惰性读取，支持延迟挂载）。 */
export interface CredentialStateReaderDeps {
  /** 凭据解析器（只用于 Open Design 的 AMR 结论，不取其明文）。 */
  resolver: ProviderCredentialResolver
  /** `ctx.credentials` 的惰性读取：每次投影现取，不缓存服务实例、不缓存负结果。 */
  credentials?: () => CredentialSeam | undefined
  /** 通道 → 宿主凭据引用名（发现探针的 `credentialRefOf`）。 */
  credentialRefOf?: (channelId: ChannelId) => string | null
}

/** `/state` 只读凭据投影入口（键是通道标识，不是读数方案）。 */
export interface CredentialStateReader {
  /** 逐通道投影（永不抛错）。 */
  get(channelId: ChannelId): Promise<CredentialStateView>
  /** 同步只读缓存快照（`/state` 是同步 handler；未填充 = 未配置）。 */
  peek(channelId: ChannelId): CredentialStateView
  /** 刷新某条通道的快照（`/state` handler 前调用；通道集合由发现面决定）。 */
  refresh(channelId: ChannelId): Promise<void>
}

/** 现取凭据缝：缺失/抛错一律读作不可得（永不冒泡）。 */
function seamOf(deps: CredentialStateReaderDeps): CredentialSeam | undefined {
  try {
    return deps.credentials?.()
  } catch {
    return undefined
  }
}

/** 现取通道的宿主凭据引用：缺失/非字符串/空串/抛错一律无引用。 */
function refOf(deps: CredentialStateReaderDeps, channelId: ChannelId): string | null {
  try {
    const ref = deps.credentialRefOf?.(channelId)
    return typeof ref === 'string' && ref !== '' ? ref : null
  } catch {
    return null
  }
}

/** 调宿主 `describe`：方法缺失/抛错/无返回值一律读作「无描述」。 */
async function describeOf(seam: CredentialSeam, ref: string): Promise<CredentialDescription | null> {
  try {
    return (await seam.describe?.(credentialRef(ref))) ?? null
  } catch {
    return null
  }
}

/** Open Design：只认解析器给出的 AMR 结论；无宿主引用、无宿主掩码、不可写。 */
async function openDesignState(deps: CredentialStateReaderDeps): Promise<CredentialStateView> {
  try {
    const resolution = await deps.resolver.resolve(OPEN_DESIGN_CHANNEL)
    return resolution.state === 'configured'
      ? { configured: true, source: 'amr-profile', masked: null, writable: false }
      : { ...UNCONFIGURED_CREDENTIAL_STATE }
  } catch {
    return { ...UNCONFIGURED_CREDENTIAL_STATE }
  }
}

/** 宿主凭据引用通道：`configured/source/masked/writable` 逐项透传 `describe`。 */
async function hostRefState(deps: CredentialStateReaderDeps, channelId: ChannelId): Promise<CredentialStateView> {
  const ref = refOf(deps, channelId)
  if (ref === null) return { ...UNCONFIGURED_CREDENTIAL_STATE }

  const seam = seamOf(deps)
  if (seam?.describe === undefined) return { ...UNCONFIGURED_CREDENTIAL_STATE }

  const described = await describeOf(seam, ref)
  if (described === null || described.configured !== true) return { ...UNCONFIGURED_CREDENTIAL_STATE }

  const source = typeof described.source === 'string' && described.source !== '' ? described.source : undefined
  return {
    configured: true,
    ref,
    ...(source !== undefined ? { source } : {}),
    masked: typeof described.masked === 'string' ? described.masked : null,
    writable: described.writable === true,
  }
}

/** 建 `/state` 只读凭据投影器。 */
export function createCredentialStateReader(deps: CredentialStateReaderDeps): CredentialStateReader {
  const snapshot = new Map<ChannelId, CredentialStateView>()

  const compute = async (channelId: ChannelId): Promise<CredentialStateView> =>
    channelId === OPEN_DESIGN_CHANNEL ? openDesignState(deps) : hostRefState(deps, channelId)

  return {
    async get(channelId: ChannelId): Promise<CredentialStateView> {
      try {
        return await compute(channelId)
      } catch {
        return { ...UNCONFIGURED_CREDENTIAL_STATE }
      }
    },

    peek(channelId: ChannelId): CredentialStateView {
      return snapshot.get(channelId) ?? { ...UNCONFIGURED_CREDENTIAL_STATE }
    },

    async refresh(channelId: ChannelId): Promise<void> {
      try {
        snapshot.set(channelId, await compute(channelId))
      } catch {
        snapshot.set(channelId, { ...UNCONFIGURED_CREDENTIAL_STATE })
      }
    },
  }
}
