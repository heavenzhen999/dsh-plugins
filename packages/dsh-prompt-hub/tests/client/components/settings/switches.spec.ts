import { describe, expect, it, vi } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import type { ConfigValues } from '../../../../src/shared/types/config.ts'
import { readPromptHubConfig, type SettingsSnapshotRead } from '../../../../src/client/components/settings/switches.ts'

const FULL_CONFIG: ConfigValues = {
  promptButtonEnabled: false,
  clipButtonEnabled: false,
}

const TWO_KEYS = ['clipButtonEnabled', 'promptButtonEnabled']

/** 带旧锚点方向键的注入值（历史配置或外部写入）。 */
function legacyValue(legacy: unknown): Record<string, unknown> {
  return { ...FULL_CONFIG, clipAnchorDirection: legacy }
}

function scopeOf(getSnapshot: () => unknown): SettingsSnapshotRead {
  return { getSnapshot } as unknown as SettingsSnapshotRead
}

function readyScope(value: unknown): SettingsSnapshotRead {
  return scopeOf(() => ({ status: 'ready', revision: 3, value }))
}

describe('readPromptHubConfig · 合法读取', () => {
  it('ready 快照按两项原样读出，结果只含两项', () => {
    const result = readPromptHubConfig(readyScope(FULL_CONFIG))
    expect(result).toEqual(FULL_CONFIG)
    expect(Object.keys(result).sort()).toEqual(TWO_KEYS)
  })
})

describe('readPromptHubConfig · 旧锚点方向键忽略', () => {
  it.each(['up', 'down', 'left', 'right', 'diagonal', '', 42, null, undefined])(
    '注入值残留 clipAnchorDirection=%j 时忽略该键且不报错',
    (legacy) => {
      const result = readPromptHubConfig(readyScope(legacyValue(legacy)))
      expect(result).toEqual(FULL_CONFIG)
      expect(Object.keys(result).sort()).toEqual(TWO_KEYS)
    },
  )

  it('只有旧键时两项回默认，不因旧键报错', () => {
    expect(readPromptHubConfig(readyScope({ clipAnchorDirection: 'left' }))).toEqual(CONFIG_DEFAULTS)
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
    expect(readPromptHubConfig(readyScope({ clipButtonEnabled: true }))).toEqual({
      promptButtonEnabled: CONFIG_DEFAULTS.promptButtonEnabled,
      clipButtonEnabled: true,
    })
  })

  it('布尔字段类型不符时回落默认，合法成员保留', () => {
    const config = { promptButtonEnabled: 'false', clipButtonEnabled: 0 }
    expect(readPromptHubConfig(readyScope(config))).toEqual(CONFIG_DEFAULTS)

    const partial = { promptButtonEnabled: false, clipButtonEnabled: 'no' }
    expect(readPromptHubConfig(readyScope(partial))).toEqual({
      promptButtonEnabled: false,
      clipButtonEnabled: CONFIG_DEFAULTS.clipButtonEnabled,
    })
  })
})

describe('readPromptHubConfig · 保存后实时生效', () => {
  it('保存后再次读取立即反映新值（读取面无缓存、无订阅）', () => {
    const holder: { value: ConfigValues } = { value: { promptButtonEnabled: true, clipButtonEnabled: false } }
    const scope = scopeOf(() => ({ status: 'ready', revision: 1, value: holder.value }))

    expect(readPromptHubConfig(scope)).toEqual({ promptButtonEnabled: true, clipButtonEnabled: false })

    holder.value = { promptButtonEnabled: false, clipButtonEnabled: true }
    expect(readPromptHubConfig(scope)).toEqual({ promptButtonEnabled: false, clipButtonEnabled: true })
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
