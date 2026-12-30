import { describe, expect, it, vi } from 'vitest'
import { CLIP_ANCHOR_DIRECTIONS } from '../../../../src/shared/clip-anchor.ts'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import type { ConfigValues } from '../../../../src/shared/types/config.ts'
import { readPromptHubConfig, type SettingsSnapshotRead } from '../../../../src/client/components/settings/switches.ts'

const FULL_CONFIG: ConfigValues = {
  promptButtonEnabled: false,
  clipButtonEnabled: false,
  clipAnchorDirection: 'left',
}

function scopeOf(getSnapshot: () => unknown): SettingsSnapshotRead {
  return { getSnapshot } as unknown as SettingsSnapshotRead
}

function readyScope(value: unknown): SettingsSnapshotRead {
  return scopeOf(() => ({ status: 'ready', revision: 3, value }))
}

describe('readPromptHubConfig · 合法读取', () => {
  it('ready 快照按三项原样读出', () => {
    expect(readPromptHubConfig(readyScope(FULL_CONFIG))).toEqual(FULL_CONFIG)
  })

  it.each(CLIP_ANCHOR_DIRECTIONS)('合法四向方向 %s 原样返回', (direction) => {
    const config = { promptButtonEnabled: true, clipButtonEnabled: true, clipAnchorDirection: direction }
    expect(readPromptHubConfig(readyScope(config)).clipAnchorDirection).toBe(direction)
  })
})

describe('readPromptHubConfig · 不可读时回落默认值', () => {
  it('scope 缺失回落全部默认', () => {
    expect(readPromptHubConfig(undefined)).toEqual(CONFIG_DEFAULTS)
  })

  it('getSnapshot 抛错回落全部默认', () => {
    const scope = scopeOf(() => {
      throw new Error('boom')
    })
    expect(readPromptHubConfig(scope)).toEqual(CONFIG_DEFAULTS)
  })

  it.each(['loading', 'unavailable'] as const)('状态 %s 未就绪回落全部默认', (status) => {
    const scope = scopeOf(() => ({ status, revision: 1, value: FULL_CONFIG }))
    expect(readPromptHubConfig(scope)).toEqual(CONFIG_DEFAULTS)
  })

  it.each([undefined, null, 'ready', 42, [] as unknown[]])('值缺失或非对象 %j 回落全部默认', (value) => {
    expect(readPromptHubConfig(readyScope(value))).toEqual(CONFIG_DEFAULTS)
  })

  it('字段缺失的成员各自回落默认', () => {
    expect(readPromptHubConfig(readyScope({}))).toEqual(CONFIG_DEFAULTS)
    expect(readPromptHubConfig(readyScope({ clipAnchorDirection: 'right' }))).toEqual({
      promptButtonEnabled: CONFIG_DEFAULTS.promptButtonEnabled,
      clipButtonEnabled: CONFIG_DEFAULTS.clipButtonEnabled,
      clipAnchorDirection: 'right',
    })
  })

  it('布尔字段类型不符时回落默认，合法成员保留', () => {
    const config = { promptButtonEnabled: 'false', clipButtonEnabled: 0, clipAnchorDirection: 'up' }
    expect(readPromptHubConfig(readyScope(config))).toEqual({
      promptButtonEnabled: CONFIG_DEFAULTS.promptButtonEnabled,
      clipButtonEnabled: CONFIG_DEFAULTS.clipButtonEnabled,
      clipAnchorDirection: 'up',
    })
  })

  it.each(['diagonal', 'UP', '', null, 1, undefined])('非法方向 %j 回落 down', (direction) => {
    const config = { ...FULL_CONFIG, clipAnchorDirection: direction }
    const result = readPromptHubConfig(readyScope(config))
    expect(result.clipAnchorDirection).toBe(CONFIG_DEFAULTS.clipAnchorDirection)
    expect(result.clipAnchorDirection).toBe('down')
    expect(result.promptButtonEnabled).toBe(false)
    expect(result.clipButtonEnabled).toBe(false)
  })
})

describe('readPromptHubConfig · 只读', () => {
  it('只调用 getSnapshot，不写配置、不订阅、不改快照值', () => {
    const value = Object.freeze({ ...FULL_CONFIG })
    const snapshot = Object.freeze({ status: 'ready' as const, revision: 1, value })
    const getSnapshot = vi.fn(() => snapshot)
    const subscribe = vi.fn(() => () => {})
    const mutate = vi.fn(async () => true)
    const set = vi.fn(async () => true)
    const unset = vi.fn(async () => true)
    const scope = { getSnapshot, subscribe, mutate, set, unset } as unknown as SettingsSnapshotRead

    const result = readPromptHubConfig(scope)

    expect(result).toEqual(FULL_CONFIG)
    expect(result).not.toBe(value)
    expect(value).toEqual(FULL_CONFIG)
    expect(getSnapshot).toHaveBeenCalledTimes(1)
    expect(subscribe).not.toHaveBeenCalled()
    expect(mutate).not.toHaveBeenCalled()
    expect(set).not.toHaveBeenCalled()
    expect(unset).not.toHaveBeenCalled()
  })
})
