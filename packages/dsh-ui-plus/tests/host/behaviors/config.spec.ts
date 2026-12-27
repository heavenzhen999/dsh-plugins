import { describe, expect, it } from 'vitest'
import { Config } from '../../../src/host/behaviors/config.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import type { Config as ConfigFace, ConfigValues } from '../../../src/shared/types/index.ts'

const KEYS = ['enabled'] as const

type Key = (typeof KEYS)[number]

type FaceKeysAligned = [keyof ConfigFace] extends [keyof ConfigValues]
  ? [keyof ConfigValues] extends [keyof ConfigFace]
    ? true
    : never
  : never

const FACE_KEYS_ALIGNED: FaceKeysAligned = true

type Parsed = Record<string, unknown> & Record<Key, { get(): unknown }>

const parse = (raw: unknown): Parsed => (Config as unknown as (value: unknown) => Parsed)(raw)

type Dict = Record<string, { meta?: { volatile?: boolean; default?: unknown } }>

const dict = (): Dict => (Config as unknown as { dict: Dict }).dict

describe('Config schema（单键：总开关）', () => {
  it('值面键集恰为 enabled 一个键（漏键 / 多键都算越界）', () => {
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual([...KEYS])
  })

  it('值面两个接口的键集互换可赋值（编译期咬合；此处取值仅为消除未使用告警）', () => {
    expect(FACE_KEYS_ALIGNED).toBe(true)
  })

  it('根 dict 的键集与值面键集逐键一致（schema 不声明模型徽章键）', () => {
    expect(Object.keys(dict())).toEqual([...KEYS])
  })

  it('enabled 带 volatile 标记（漏标 → 不进设置表单 → 设置页空表单）', () => {
    expect(dict().enabled.meta?.volatile).toBe(true)
  })

  it('enabled 的 schema default 引用 CONFIG_DEFAULTS（不复制字面量）', () => {
    expect(dict().enabled.meta?.default).toBe(CONFIG_DEFAULTS.enabled)
  })

  it('总开关默认值为 true', () => {
    expect(CONFIG_DEFAULTS.enabled).toBe(true)
  })
})

describe('Config 取值面（volatile 字段输出 Volatile 引用，读值经 .get()）', () => {
  it('缺省输入 → 输出键集与值面一致，且 enabled 取默认值', () => {
    const value = parse({})
    expect(Object.keys(value)).toEqual([...KEYS])
    expect(value.enabled.get()).toBe(CONFIG_DEFAULTS.enabled)
  })

  it('round-trip：总开关的显式 false 被保留（不被默认值覆盖）', () => {
    const value = parse({ enabled: false })
    expect(value.enabled.get()).toBe(false)
  })

  it('拒绝非法值：布尔键拒收字符串（写入校验面必须拒）', () => {
    expect(() => parse({ enabled: 'yes' })).toThrow()
  })

  it('残留模型徽章键（三个历史取值）解析不抛错，enabled 取值不变', () => {
    for (const mode of ['always', 'mainOnly', 'never']) {
      const value = parse({ enabled: false, modelBadge: mode })
      expect(value.enabled.get(), mode).toBe(false)
    }
  })

  it('残留模型徽章键为任意非法值时解析不抛错，enabled 回落到默认值', () => {
    for (const residual of ['toggled', true, 0, null, { nested: 1 }, ['x']]) {
      const value = parse({ modelBadge: residual })
      expect(value.enabled.get(), String(residual)).toBe(CONFIG_DEFAULTS.enabled)
    }
  })

  it('解析不改写入参：调用方对象里的残留键原样保留', () => {
    const input: Record<string, unknown> = { enabled: false, modelBadge: 'always' }
    parse(input)
    expect(input).toEqual({ enabled: false, modelBadge: 'always' })
  })

  it('解析输出仍保留残留键、取值原样，且未变成 Volatile 字段（不主动改写，也不进入值面）', () => {
    for (const residual of ['always', 'mainOnly', 'never', 'toggled', 42, null]) {
      const value = parse({ modelBadge: residual })
      expect(Object.keys(value).sort(), String(residual)).toEqual(['enabled', 'modelBadge'])
      expect(value.modelBadge, String(residual)).toBe(residual)
      expect((value.modelBadge as { get?: unknown } | null)?.get, String(residual)).toBeUndefined()
    }
  })
})
