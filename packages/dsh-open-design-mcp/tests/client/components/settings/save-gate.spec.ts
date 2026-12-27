/**
 * 保存读取失败状态容器：失败落位、订阅通知、清除与重复清除不通知；异常到失败类型的映射保留可读原因（`CardApiError` 留字典键）。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/save-gate
 */
import { describe, expect, it } from 'vitest'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { CardApiError } from '../../../../src/client/components/settings/card-api.ts'
import {
  createSaveGate,
  readFailureOf,
  type SaveFailure,
} from '../../../../src/client/components/settings/save-gate.ts'

describe('SaveGate · 失败状态容器', () => {
  it('初始快照 failure 为空，未变更时 getSnapshot 返回同一引用', () => {
    const gate = createSaveGate()
    const first = gate.getSnapshot()
    expect(first.failure).toBeNull()
    expect(gate.getSnapshot()).toBe(first)
  })

  it('setFailure 落位并通知订阅者，clear 清空并通知；已清空时重复 clear 不再通知', () => {
    const gate = createSaveGate()
    let notified = 0
    gate.subscribe(() => {
      notified += 1
    })
    const noInstall: SaveFailure = { kind: 'detect', failure: { kind: 'no-install', detail: '未找到' } }

    gate.setFailure(noInstall)
    expect(gate.getSnapshot().failure).toBe(noInstall)
    expect(notified).toBe(1)

    gate.setFailure({ kind: 'transport', message: 'fetch failed' })
    expect(gate.getSnapshot().failure).toEqual({ kind: 'transport', message: 'fetch failed' })
    expect(notified).toBe(2)

    gate.clear()
    expect(gate.getSnapshot().failure).toBeNull()
    expect(notified).toBe(3)

    gate.clear()
    expect(notified).toBe(3)
  })

  it('取消订阅后不再收到通知', () => {
    const gate = createSaveGate()
    let notified = 0
    const unsubscribe = gate.subscribe(() => {
      notified += 1
    })
    unsubscribe()

    gate.setFailure({ kind: 'transport', message: 'boom' })
    expect(notified).toBe(0)
  })
})

describe('readFailureOf · 异常到失败类型', () => {
  it('普通异常保留可读 message', () => {
    expect(readFailureOf(new Error('network down'))).toEqual({ kind: 'transport', message: 'network down' })
  })

  it('CardApiError 保留字典键作为原因，不丢原始键', () => {
    expect(readFailureOf(new CardApiError(KEY.fetchUnavailable))).toEqual({
      kind: 'transport',
      message: KEY.fetchUnavailable,
    })
  })
})
