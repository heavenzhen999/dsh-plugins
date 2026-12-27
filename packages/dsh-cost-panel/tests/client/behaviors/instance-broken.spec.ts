/**
 * client 侧不再自行推算损坏态：唯一判据是 host 下发的 `InstanceStateView.broken`，取数结果与候选面都不参与；任何回退到「候选表求交」或「无读数即坏」的实现都会在第二条断言上翻面。
 *
 * @module dsh-cost-panel/tests/client/behaviors/instance-broken
 */
import { describe, expect, it } from 'vitest'
import type { InstanceStateView } from '../../../src/shared/protocol.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { isInstanceBroken } from '../../../src/client/behaviors/instance-kind.ts'

/** 一条 host 已下发 `broken: false` 的实例（订阅窗口类，本轮读数正常）。 */
const BASE: InstanceStateView = {
  id: 'inst-a',
  label: '个人',
  sourceProviderId: 'opencode-go',
  kind: 'opencode-go',
  thresholds: { ...DEFAULT_QUOTA_CONFIG },
  quota: { status: 'ok', fetchedAt: 1, windows: [] },
}

describe('14.3 损坏态读 host 下发的 broken', () => {
  it('broken=true → 损坏（通道已从 DSH 配置消失）', () => {
    expect(isInstanceBroken({ ...BASE, broken: true })).toBe(true)
  })

  it('broken=false 且本轮取不到数 → 不损坏（4.6：读数缺失只说明无数据）', () => {
    expect(isInstanceBroken({ ...BASE, broken: false, quota: { status: 'no-credentials', fetchedAt: 0 } })).toBe(false)
  })

  it('旧 host 缺席 broken → 不损坏（不知道 ≠ 坏）', () => {
    const legacy: InstanceStateView = { ...BASE, quota: undefined }
    expect(isInstanceBroken(legacy)).toBe(false)
  })
})
