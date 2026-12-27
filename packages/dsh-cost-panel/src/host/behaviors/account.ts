/**
 * DeepSeek 账号通道的余额适配器：只搬运钱包余额，不接触 token / 账号资料 / 掩码值。
 *
 * @module dsh-cost-panel/host/behaviors/account
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { BalanceView, ChannelId } from '../../shared/types/index.ts'
import { asCurrency, failureView, okView, parseAmount } from './adapter.ts'

/** 宿主账号服务的客户端元数据（与 `deepseek-account` 的 `AccountClientMetadata` 同形）。 */
export interface AccountClientMetadata {
  readonly version: string
  /** UI 语言（只取主语言标记上送平台）。 */
  readonly locale: string
  readonly timezoneOffsetSeconds: number
}

/** 钱包余额条目：币种与金额都是字符串（金额交由 {@link parseAmount} 解析）。 */
export interface AccountWallet {
  readonly currency: string
  readonly balance: string
}

/** 宿主 `getBalance` 的结果两态；`null` = 未登录（不在此类型里，由调用方另判）。 */
export type AccountBalanceResult =
  | {
      readonly status: 'ready'
      readonly value: readonly AccountWallet[]
      readonly bonusWallets?: readonly AccountWallet[]
    }
  | { readonly status: 'failed' }

/** 宿主账号服务的最小结构面（只取 `getBalance`；登录/资料/通知等能力不消费）。 */
export interface AccountBalanceClient {
  getBalance(client: AccountClientMetadata): Promise<AccountBalanceResult | null>
}

/** 账号通道的失败原因码（宿主原码缺失时的本地归一档）。 */
export const REASON_ACCOUNT_QUERY_FAILED = 'account-query-failed'

/** 从本包 package.json 读取当前版本：向上找到最近的 package.json，源码与构建产物都适用。 */
function packageVersion(): string {
  let dir = dirname(fileURLToPath(import.meta.url))
  while (!existsSync(join(dir, 'package.json'))) {
    const parent = dirname(dir)
    if (parent === dir) throw new Error('无法定位 dsh-cost-panel 的 package.json')
    dir = parent
  }
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version?: unknown }
  if (typeof pkg.version !== 'string') throw new Error('dsh-cost-panel 的 package.json 缺少字符串 version')
  return pkg.version
}

/** 本适配器上送平台的客户端元数据（版本取本包 package.json；时区在调用时现算）。 */
function accountClientMetadata(): AccountClientMetadata {
  return {
    version: packageVersion(),
    locale: 'zh-CN',
    timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
  }
}

/** 读一次账号余额并归一为读数视图（永不抛错）。 */
export async function fetchAccountBalance(
  client: AccountBalanceClient | undefined,
  channelId: ChannelId,
  now: () => number = Date.now,
): Promise<BalanceView> {
  if (client === undefined) return failureView(channelId, 'no-credentials', 'no-credentials')
  let result: AccountBalanceResult | null
  try {
    result = await client.getBalance(accountClientMetadata())
  } catch {
    return failureView(channelId, 'error', REASON_ACCOUNT_QUERY_FAILED)
  }
  if (result === null) return failureView(channelId, 'no-credentials', 'no-credentials')
  if (result.status === 'failed') return failureView(channelId, 'error', REASON_ACCOUNT_QUERY_FAILED)
  const wallet = result.value[0]
  if (wallet === undefined) return failureView(channelId, 'error', 'no-balance-info')
  const total = parseAmount(wallet.balance)
  if (total === undefined) return failureView(channelId, 'error', 'invalid-balance')
  return okView(channelId, asCurrency(wallet.currency), now(), { total })
}
