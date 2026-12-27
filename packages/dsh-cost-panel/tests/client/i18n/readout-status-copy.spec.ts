/**
 * 读数四态与两档不可选原因的文案契约：五态各映射到本档文案且两两不等（合并成一条、写反或漏档时 Set 大小与逐档断言同时转红），账号通道与「凭据不可解析」各成一档。
 *
 * @module dsh-cost-panel/tests/client/i18n/readout-status-copy
 */
import { describe, expect, it } from 'vitest'
import { KEY, zh } from '../../../src/client/i18n/index.ts'
import type { InstanceQuotaStatus } from '../../../src/shared/protocol.ts'
import { stripReadingOf } from '../../../src/client/behaviors/instance-quota.ts'

const t = (key: string): string => zh[key as keyof typeof zh] ?? key

function reasonOf(status: InstanceQuotaStatus): string | undefined {
  return stripReadingOf(t, { status, fetchedAt: 0 })?.reason
}

describe('读数失败态文案（需求 3.4 / 10.5）', () => {
  it('S1 三档失败态各自映射到本档文案（合并或写反即红）', () => {
    expect(reasonOf('no-credentials')).toBe(zh[KEY.panelNoCredentials])
    expect(reasonOf('unauthorized')).toBe(zh[KEY.panelUnauthorized])
    expect(reasonOf('error')).toBe(zh[KEY.panelError])
  })

  it('S1b 无可用读法（`error` + `no-endpoint`）单成一段，不并入「读取失败」', () => {
    const noEndpoint = stripReadingOf(t, { status: 'error', reason: 'no-endpoint', fetchedAt: 0 })?.reason
    expect(noEndpoint).toBe(zh[KEY.panelNoReadout])
    expect(noEndpoint).not.toBe(zh[KEY.panelError])
    const timeout = stripReadingOf(t, { status: 'error', reason: 'timeout', fetchedAt: 0 })?.reason
    expect(timeout).toBe(zh[KEY.panelError])
  })

  it('S2 五态文案两两不等（第五态取损坏态文案）', () => {
    const copies = [
      zh[KEY.panelNoReadout],
      zh[KEY.panelNoCredentials],
      zh[KEY.panelUnauthorized],
      zh[KEY.panelError],
      zh[KEY.instanceBroken],
    ]
    expect(new Set(copies).size, `五态文案有重复：${copies.join(' / ')}`).toBe(copies.length)
  })

  it('S3 五态文案各自点明本档语义（读法 / 凭据 / 授权 / 读取 / 损坏）', () => {
    expect(zh[KEY.panelNoReadout]).toContain('读法')
    expect(zh[KEY.panelNoCredentials]).toContain('凭据')
    expect(zh[KEY.panelUnauthorized]).toContain('未授权')
    expect(zh[KEY.panelError]).toContain('读取')
    expect(zh[KEY.instanceBroken]).toContain('损坏')
  })
})

describe('两档不可选原因文案（需求 2.3）', () => {
  it('S6 账号通道文案存在、点明「账号登录 / API key」，且与凭据不可解析不同值', () => {
    const account = zh[KEY.instanceUnavailableReasonAccountCredential]
    const noCredentials = zh[KEY.instanceUnavailableReasonNoCredentials]
    expect(account).not.toBe(noCredentials)
    expect(account).toContain('账号')
    expect(account).toContain('API key')
    expect(account).not.toContain('不支持')
  })
})
