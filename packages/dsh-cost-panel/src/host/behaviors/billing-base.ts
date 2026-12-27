/**
 * 计费端点规则（`billingBaseOf`）。
 *
 * @module dsh-cost-panel/host/behaviors/billing-base
 */

import type { ReadingSchemeId } from '../../shared/types/index.ts'
import type { AmrProfile } from './amr-config.ts'

/** Command Code 的计费根：其推理地址为 /provider/v1，计费在 /alpha/billing。 */
export const COMMAND_CODE_BILLING_BASE = 'https://api.commandcode.ai/alpha/billing'

/** OpenRouter 未配置通道地址时使用 DSH 的默认地址。 */
export const OPENROUTER_DEFAULT_BASE = 'https://openrouter.ai/api/v1'

function normalizedBase(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const normalized = value.trim().replace(/\/+$/, '')
  return normalized.length > 0 ? normalized : null
}

/** 解析某读数方案的计费端点。 */
export function billingBaseOf(
  scheme: ReadingSchemeId,
  channelBaseUrl: string | null,
  readAmrProfile: () => AmrProfile | null,
): string | null {
  switch (scheme) {
    case 'deepseek':
    case 'opencode-go':
      // 计费与推理同域：原样使用通道地址。
      return normalizedBase(channelBaseUrl)
    case 'command-code':
      // 固定计费根，与通道地址无关。
      return COMMAND_CODE_BILLING_BASE
    case 'open-design':
      // 端点与凭据同源：只在命中本方案时读本地账户档案。
      return normalizedBase(readAmrProfile()?.apiUrl)
    case 'openrouter':
      return normalizedBase(channelBaseUrl) ?? OPENROUTER_DEFAULT_BASE
    default: {
      // 穷举兜底：新增方案时在此处编译期报错。
      const exhaustive: never = scheme
      return exhaustive
    }
  }
}
