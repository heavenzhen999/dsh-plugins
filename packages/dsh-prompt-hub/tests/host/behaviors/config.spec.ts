import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { ConfigValues } from '../../../src/shared/types/index.ts'
import * as hostEntry from '../../../src/host/index.ts'
import * as schemaFace from '../../../src/host/behaviors/config.ts'
import * as valueFace from '../../../src/shared/config.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(HERE, '..', '..', '..')
const VALUE_FACE = join(PKG_ROOT, 'src', 'shared', 'config.ts')
const SCHEMA_FACE = join(PKG_ROOT, 'src', 'host', 'behaviors', 'config.ts')
const TYPE_FACE = join(PKG_ROOT, 'src', 'shared', 'types', 'config.ts')
const TYPES_ENTRY = join(PKG_ROOT, 'src', 'shared', 'types', 'index.ts')
const DIRECTION_CONST_FACE = join(PKG_ROOT, 'src', 'shared', 'clip-anchor.ts')
const DIRECTION_TYPE_FACE = join(PKG_ROOT, 'src', 'shared', 'types', 'clip-anchor.ts')

/** 两项配置的键集（排序后比较用）。 */
const TWO_KEYS = ['clipButtonEnabled', 'promptButtonEnabled']

const defaults: ConfigValues = valueFace.CONFIG_DEFAULTS

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/.*$/gm, '$1')
}

type SchemaField = { meta?: { volatile?: boolean; default?: unknown } }
const schemaDict = (): Record<string, SchemaField> =>
  (schemaFace.Config as unknown as { dict: Record<string, SchemaField> }).dict

const volatileKeys = (): string[] =>
  Object.entries(schemaDict())
    .filter(([, field]) => field.meta?.volatile === true)
    .map(([key]) => key)
    .sort()

const valueFaceKeys = (): string[] => Object.keys(defaults).sort()

const schemaSource = stripComments(readFileSync(SCHEMA_FACE, 'utf8'))

const countOf = (pattern: RegExp): number => schemaSource.match(pattern)?.length ?? 0

/** 配置面四个源码文件（类型出口也在内）。 */
const CONFIG_SURFACE_FACES = [VALUE_FACE, SCHEMA_FACE, TYPE_FACE, TYPES_ENTRY]

describe('配置值面：字段的默认值', () => {
  it('CONFIG_DEFAULTS 只含两项配置', () => {
    expect(defaults).toBeTypeOf('object')
    expect(Object.keys(defaults).sort()).toEqual(TWO_KEYS)
  })

  it('两项开关默认开', () => {
    expect(defaults.promptButtonEnabled).toBe(true)
    expect(defaults.clipButtonEnabled).toBe(true)
  })

  it('仅服务锚点方向的取值全集与守卫文件已删除', () => {
    expect(existsSync(DIRECTION_CONST_FACE)).toBe(false)
    expect(existsSync(DIRECTION_TYPE_FACE)).toBe(false)
  })

  it('配置面源码里不再出现旧锚点方向配置键', () => {
    for (const face of CONFIG_SURFACE_FACES) {
      expect(stripComments(readFileSync(face, 'utf8'))).not.toContain('clipAnchorDirection')
    }
  })
})

describe('配置值面纯度', () => {
  it('值面不导入 schema 校验库，也不持有 schema 定义', () => {
    const code = stripComments(readFileSync(VALUE_FACE, 'utf8'))
    expect(code).not.toContain('@deepseek-ai/schemastery')
    expect(code).not.toMatch(/\bz\s*\.\s*(object|boolean|string)\s*\(/)
  })

  it('值面只做类型导入：零 IO、无 node: 内建模块', () => {
    const code = stripComments(readFileSync(VALUE_FACE, 'utf8'))
    const importLines = code.split('\n').filter((line) => line.trimStart().startsWith('import '))
    expect(importLines.length).toBeGreaterThan(0)
    for (const line of importLines) expect(line).toContain('import type')
    expect(code).not.toMatch(/from\s+['"]node:/)
  })
})

describe('配置 schema 面：volatile 字段集与值面键集一一对应', () => {
  it('schema 侧没有值面之外的 volatile 键（schema 减值面的差集为空）', () => {
    const extra = volatileKeys().filter((key) => !valueFaceKeys().includes(key))
    expect(extra).toEqual([])
  })

  it('值面没有漏标 volatile 的键（值面减 schema 的差集为空）', () => {
    const missing = valueFaceKeys().filter((key) => !volatileKeys().includes(key))
    expect(missing).toEqual([])
  })

  it('每个 volatile 字段的缺省值等于 CONFIG_DEFAULTS 的同名键', () => {
    for (const key of Object.keys(defaults) as (keyof ConfigValues)[]) {
      expect(schemaDict()[key]?.meta?.default).toBe(defaults[key])
    }
  })

  it('缺省值只引自 CONFIG_DEFAULTS：代码面没有字面量，字段全部标了 volatile', () => {
    const total = countOf(/\.default\(/g)
    const fromConstant = countOf(/\.default\(\s*CONFIG_DEFAULTS\./g)
    const volatileMarked = countOf(/\.volatile\(\)/g)
    expect(fromConstant).toBe(valueFaceKeys().length)
    expect(total).toBe(fromConstant)
    expect(volatileMarked).toBe(valueFaceKeys().length)
  })
})

describe('配置 schema 面：两布尔解析与旧键忽略', () => {
  type ParsedConfig = Record<string, { get(): unknown }>
  const parse = (raw: Record<string, unknown>): ParsedConfig =>
    (schemaFace.Config as unknown as (value: Record<string, unknown>) => ParsedConfig)(raw)

  it('不传值时两项均回落到 CONFIG_DEFAULTS', () => {
    const parsed = parse({})
    expect(parsed.promptButtonEnabled?.get()).toBe(defaults.promptButtonEnabled)
    expect(parsed.clipButtonEnabled?.get()).toBe(defaults.clipButtonEnabled)
  })

  it('两项布尔按注入值原样解析', () => {
    const parsed = parse({ promptButtonEnabled: false, clipButtonEnabled: false })
    expect(parsed.promptButtonEnabled?.get()).toBe(false)
    expect(parsed.clipButtonEnabled?.get()).toBe(false)
  })

  it('旧 clipAnchorDirection 键不是 schema 字段', () => {
    expect('clipAnchorDirection' in schemaDict()).toBe(false)
    expect(volatileKeys()).toEqual(TWO_KEYS)
  })

  it.each(['up', 'down', 'left', 'right', 'diagonal', '', 42, null])('注入值残留旧键 %j 时被忽略且不报错', (legacy) => {
    const parsed = parse({ promptButtonEnabled: false, clipAnchorDirection: legacy })
    expect(parsed.promptButtonEnabled?.get()).toBe(false)
    expect(parsed.clipButtonEnabled?.get()).toBe(defaults.clipButtonEnabled)
    // 旧键即使被 schema 原样合并保留，也不成为可读写的配置成员。
    expect(parsed.clipAnchorDirection?.get).toBeUndefined()
  })
})

describe('宿主入口再导出', () => {
  it('src/host/index.ts 原样再导出同一份 Config schema 实例', () => {
    expect(hostEntry.Config).toBe(schemaFace.Config)
  })
})
