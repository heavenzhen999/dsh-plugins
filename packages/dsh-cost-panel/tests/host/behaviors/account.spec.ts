/**
 * 账号通道余额适配器：宿主钱包余额 → 读数视图，四档结果各落一档状态、金额不补 0。
 *
 * @module dsh-cost-panel/tests/host/behaviors/account
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  fetchAccountBalance,
  type AccountBalanceClient,
  type AccountBalanceResult,
  type AccountClientMetadata,
} from '../../../src/host/behaviors/account.ts'

const NOW = 1_700_000_000_000
const now = (): number => NOW

function client(result: AccountBalanceResult | null): AccountBalanceClient {
  return { getBalance: async () => result }
}

describe('账号余额适配器（钱包余额 → 读数视图）', () => {
  it('ready：取第一个钱包的余额与币种，fetchedAt 取时钟', async () => {
    const view = await fetchAccountBalance(
      client({ status: 'ready', value: [{ currency: 'CNY', balance: '82.40' }], bonusWallets: [] }),
      'deepseek-account',
      now,
    )
    expect(view).toEqual({
      providerId: 'deepseek-account',
      currency: 'CNY',
      status: 'ok',
      fetchedAt: NOW,
      total: 82.4,
    })
  })

  it('null（未登录）→ no-credentials，不补 0', async () => {
    const view = await fetchAccountBalance(client(null), 'deepseek-account', now)
    expect(view.status).toBe('no-credentials')
    expect(view.total).toBeUndefined()
  })

  it('failed（平台查询失败）→ error，原因 account-query-failed', async () => {
    const view = await fetchAccountBalance(client({ status: 'failed' }), 'deepseek-account', now)
    expect(view.status).toBe('error')
    expect(view.reason).toBe('account-query-failed')
  })

  // degrade: cost-panel-deepseek-account
  it('服务缺席 → no-credentials（无来源不是异常）', async () => {
    const view = await fetchAccountBalance(undefined, 'deepseek-account', now)
    expect(view.status).toBe('no-credentials')
    expect(view.reason).toBe('no-credentials')
  })

  it('金额不可解析 → error（invalid-balance，绝不写 0）', async () => {
    const view = await fetchAccountBalance(
      client({ status: 'ready', value: [{ currency: 'CNY', balance: 'oops' }] }),
      'deepseek-account',
      now,
    )
    expect(view.status).toBe('error')
    expect(view.reason).toBe('invalid-balance')
    expect(view.total).toBeUndefined()
  })

  it('钱包为空 → error（no-balance-info）', async () => {
    const view = await fetchAccountBalance(client({ status: 'ready', value: [] }), 'deepseek-account', now)
    expect(view.reason).toBe('no-balance-info')
  })

  it('上送元数据的 version 取本包 package.json 的 version', async () => {
    const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as {
      version: string
    }
    let seen: AccountClientMetadata | undefined
    const getBalance: AccountBalanceClient['getBalance'] = async (metadata) => {
      seen = metadata
      return { status: 'ready', value: [{ currency: 'CNY', balance: '1' }] }
    }
    await fetchAccountBalance({ getBalance }, 'deepseek-account', now)
    expect(seen?.version).toBe(pkg.version)
  })
})
