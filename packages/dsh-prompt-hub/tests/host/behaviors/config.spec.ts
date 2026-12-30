import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { ConfigValues } from '../../../src/shared/types/index.ts'
import * as hostEntry from '../../../src/host/index.ts'
import * as schemaFace from '../../../src/host/behaviors/config.ts'
import * as valueFace from '../../../src/shared/config.ts'
import * as anchorFace from '../../../src/shared/clip-anchor.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(HERE, '..', '..', '..')
const VALUE_FACE = join(PKG_ROOT, 'src', 'shared', 'config.ts')
const SCHEMA_FACE = join(PKG_ROOT, 'src', 'host', 'behaviors', 'config.ts')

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

describe('配置值面：字段的默认值', () => {
  it('CONFIG_DEFAULTS 含三项配置', () => {
    expect(defaults).toBeTypeOf('object')
    expect(Object.keys(defaults).sort()).toEqual(['clipAnchorDirection', 'clipButtonEnabled', 'promptButtonEnabled'])
  })

  it('「提示词」按钮开关与剪藏入口开关默认开，锚点方向默认 down', () => {
    expect(defaults.promptButtonEnabled).toBe(true)
    expect(defaults.clipButtonEnabled).toBe(true)
    expect(defaults.clipAnchorDirection).toBe('down')
  })

  it('四向枚举常量与守卫', () => {
    expect(anchorFace.CLIP_ANCHOR_DIRECTIONS).toEqual(['up', 'down', 'left', 'right'])
    for (const direction of anchorFace.CLIP_ANCHOR_DIRECTIONS) {
      expect(anchorFace.isClipAnchorDirection(direction)).toBe(true)
    }
    for (const invalid of ['diagonal', 'UP', '', null, undefined, 1, true]) {
      expect(anchorFace.isClipAnchorDirection(invalid)).toBe(false)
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

describe('配置 schema 面：方向枚举与默认值解析', () => {
  type ParsedConfig = Record<string, { get(): unknown }>
  const parse = (raw: Record<string, unknown>): ParsedConfig =>
    (schemaFace.Config as unknown as (value: Record<string, unknown>) => ParsedConfig)(raw)

  it('不传值时三项均回落到 CONFIG_DEFAULTS', () => {
    const parsed = parse({})
    expect(parsed.promptButtonEnabled?.get()).toBe(defaults.promptButtonEnabled)
    expect(parsed.clipButtonEnabled?.get()).toBe(defaults.clipButtonEnabled)
    expect(parsed.clipAnchorDirection?.get()).toBe(defaults.clipAnchorDirection)
  })

  it('clipAnchorDirection 接受四向枚举值', () => {
    for (const direction of anchorFace.CLIP_ANCHOR_DIRECTIONS) {
      expect(parse({ clipAnchorDirection: direction }).clipAnchorDirection?.get()).toBe(direction)
    }
  })

  it('clipAnchorDirection 拒绝非法值', () => {
    for (const invalid of ['diagonal', 'UP', '', 'north']) {
      expect(() => parse({ clipAnchorDirection: invalid })).toThrow()
    }
  })
})

describe('宿主入口再导出', () => {
  it('src/host/index.ts 原样再导出同一份 Config schema 实例', () => {
    expect(hostEntry.Config).toBe(schemaFace.Config)
  })
})
