/**
 * 配置面 schema 契约：键集、volatile 标记、默认值与包根原样再导出（`toBe` 同一实例）；volatile 断言走 `Config.dict.<k>.meta.volatile`，刻意不经 `toJSON()`——它不携带 `meta`。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/config
 */
import { describe, expect, it } from 'vitest'
import { Config as ConfigFromRoot } from '../../../src/host/index.ts'
import { Config } from '../../../src/host/behaviors/config.ts'

const CONFIG_KEYS = ['enabled', 'rawConfig'] as const

interface FieldMeta {
  readonly volatile?: boolean
  readonly default?: unknown
}

interface FieldDef {
  readonly meta?: FieldMeta
}

const dict = (): Record<string, FieldDef> => (Config as unknown as { dict: Record<string, FieldDef> }).dict

const parse = (raw: unknown): Record<string, { get(): unknown }> =>
  (Config as unknown as (value: unknown) => Record<string, { get(): unknown }>)(raw)

describe('字段面（设计与 schema 的键集逐键对应）', () => {
  it('根 dict 恰两个字段 enabled 与 rawConfig', () => {
    expect(Object.keys(dict()).sort()).toEqual([...CONFIG_KEYS].sort())
  })
})

describe('默认值（设置页首屏与未配置时的取值）', () => {
  it('enabled 默认 false（插件默认不启用）', () => {
    expect(dict().enabled?.meta?.default).toBe(false)
  })

  it('rawConfig 默认空串（未粘贴前无可解析的原文）', () => {
    expect(dict().rawConfig?.meta?.default).toBe('')
  })

  it('空对象过 schema 后落默认值（volatile 引用经 .get() 读即时值）', () => {
    const resolved = parse({})
    expect(resolved.enabled?.get()).toBe(false)
    expect(resolved.rawConfig?.get()).toBe('')
  })

  it('显式值 round-trip（含 enabled 的 true：开启态不得被默认值吞掉）', () => {
    const resolved = parse({ enabled: true, rawConfig: '{"mcpServers":{}}' })
    expect(resolved.enabled?.get()).toBe(true)
    expect(resolved.rawConfig?.get()).toBe('{"mcpServers":{}}')
  })

  it('类型面拒绝（写入校验面）', () => {
    expect(() => parse({ enabled: 'yes' })).toThrow()
    expect(() => parse({ rawConfig: 1 })).toThrow()
  })
})

describe('volatile 语义（设置页只投影 volatile 字段）', () => {
  it('enabled **必须**带 volatile 标记（漏标 = 设置页写不进）', () => {
    expect(dict().enabled?.meta?.volatile, 'enabled 必须 volatile').toBe(true)
  })

  it('rawConfig **必须**带 volatile 标记（漏标 = 设置页写不进）', () => {
    expect(dict().rawConfig?.meta?.volatile, 'rawConfig 必须 volatile').toBe(true)
  })
})

describe('包根原样再导出（loader 经模块根读 schema 实例）', () => {
  it('`Config` 从 src/host/index.ts 导出，且与 host/behaviors/config.ts 是**同一实例**', () => {
    expect(ConfigFromRoot).toBe(Config)
  })
})
