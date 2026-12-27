/**
 * cost-route-pick.spec.ts — `cost_route_pick` 只读结论工具的契约测试。
 *
 * 判定口径由 `host/behaviors/route.ts` + `host/behaviors/route-store.ts` 负责，这里只考四件事：
 * 「注册单元 / 无入参 / schema 白名单 / 出参投影」——工具层不得自造口径，也不得让
 * 结论之外的东西（余额视图、凭据、请求头、完整响应体）穿透到模型侧。
 *
 * 白名单的**真源**是 `packages/dsh-cost-panel/src/host/behaviors/route-store.ts` 的三组字段常量：本文件直接引用它们做集合比对，
 * 故工具 schema 与投影一旦各自漂移就会同时红。
 */
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import {
  ROUTE_ENTRY_VERDICT_FIELDS,
  ROUTE_RECOMMENDATION_FIELDS,
  ROUTE_VERDICT_FIELDS,
} from '../../../src/host/behaviors/route-store.ts'
import { ROUTE_SKIP_REASONS, type RouteVerdict } from '../../../src/shared/route.ts'
import { registerRoutePickTool, type RoutePickToolDeps } from '../../../src/host/tools/cost-route-pick.ts'
import { TOOL_UNITS } from '../../../src/host/tools/index.ts'

interface ToolDef {
  name: string
  description: string
  parameters: Record<string, unknown>
  output: {
    schema: Record<string, unknown>
    render: (args: unknown, value: unknown) => Array<{ type: string; text: string }>
  }
  execute: (args: Record<string, unknown>, exec: unknown) => Promise<Record<string, unknown>>
}

function ctxStub(): { ctx: { tools: { register(tool: unknown): void } }; registered: unknown[] } {
  const registered: unknown[] = []
  return {
    registered,
    ctx: {
      tools: {
        register(tool: unknown): void {
          registered.push(tool)
        },
      },
    },
  }
}

function verdict(over: Partial<RouteVerdict> = {}): RouteVerdict {
  return {
    tier: 'offPeak',
    entriesEmpty: false,
    recommended: { entryId: 'e1', instanceLabel: '主账号', model: 'deepseek-v4', reasoningEffort: 'high' },
    skipped: [{ entryId: 'e2', skipReason: 'threshold-reached' }],
    ...over,
  }
}

interface Setup {
  tool: ToolDef
  calls: { getVerdict: number; currentTier: number }
}

function setupRoutePick(value: RouteVerdict | undefined, tierNow: RouteVerdict['tier'] = 'peak'): Setup {
  const { ctx, registered } = ctxStub()
  const calls = { getVerdict: 0, currentTier: 0 }
  const deps: RoutePickToolDeps = {
    getVerdict: () => {
      calls.getVerdict += 1
      return value
    },
    currentTier: () => {
      calls.currentTier += 1
      return tierNow
    },
  }
  registerRoutePickTool(ctx, deps)
  expect(registered).toHaveLength(1)
  return { tool: registered[0] as ToolDef, calls }
}

const RETIRED_TOOL_NAME = ['opencode', 'go', 'quota'].join('_')
const RETIRED_JUDGMENT = ['evaluate', 'Opencode', 'Go', 'Quota'].join('')
const RETIRED_REGISTER = ['register', 'Quota', 'Tool'].join('')

/**
 * 设计 `design.md` → `#### cost_route_pick`（402-418 行）的四字段白名单：**字面量**落在这里，
 * 不跟着实现或真源常量一起漂。`route-store` 的常量另有对位用例，两者都必须与实况相等。
 */
const DESIGN_VERDICT_FIELDS = ['tier', 'entriesEmpty', 'recommended', 'skipped'] as const

const BANNED_OUTPUT_KEYS = [
  'balance',
  'balanceView',
  'credential',
  'credentials',
  'apiKey',
  'token',
  'headers',
  'authorization',
  'response',
  'responseBody',
  'raw',
  'body',
  'secret',
] as const

/**
 * 集合相等的**差异式**判定：少字段与多字段都能报出具体名字。
 * 「多一个字段」必须红——这是白名单用例唯一要挡的漏（设计 417 行「不多不少」）。
 */
function fieldSetDiff(actual: readonly string[], expected: readonly string[]): { missing: string[]; extra: string[] } {
  const have = new Set(actual)
  const want = new Set(expected)
  return {
    missing: [...want].filter((field) => !have.has(field)).sort(),
    extra: [...have].filter((field) => !want.has(field)).sort(),
  }
}

function collectKeys(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, out)
    return out
  }
  if (typeof value !== 'object' || value === null) return out
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    out.push(key)
    collectKeys(child, out)
  }
  return out
}

type SchemaObject = {
  type?: string
  required?: boolean
  additionalProperties?: boolean
  properties?: Record<string, SchemaObject>
  items?: SchemaObject
  enum?: string[]
}

describe('cost_route_pick · 注册单元', () => {
  it('工具名逐字为 cost_route_pick（旧工具名不再出现在面清单）', () => {
    const names = TOOL_UNITS.map((unit) => unit.tool)
    expect(names).toEqual(['session_usage', 'cost_route_pick'])
  })

  it('每个注册单元都有动作文件导出（面清单指向性成立）', () => {
    for (const unit of TOOL_UNITS) expect(typeof unit.register).toBe('function')
  })

  it('组合根工具注册段只剩两个工具名，且不含旧工具与具名判定', async () => {
    const source = await readFile(new URL('../../../src/host/index.ts', import.meta.url), 'utf8')
    const face = await readFile(new URL('../../../src/host/tools/index.ts', import.meta.url), 'utf8')

    for (const text of [source, face]) {
      // 生产代码两侧都不得再出现，故此处按拼接形式断言（避免字面量污染残留扫描基线）。
      for (const retired of [RETIRED_TOOL_NAME, RETIRED_JUDGMENT, RETIRED_REGISTER]) {
        expect(text).not.toContain(retired)
      }
    }
    expect(face).toMatch(/cost-route-pick\.ts/)
  })
})

describe('cost_route_pick · 注册与 schema 白名单', () => {
  it('注册一次，工具名逐字为 cost_route_pick', () => {
    const { tool } = setupRoutePick(verdict())
    expect(tool.name).toBe('cost_route_pick')
    expect(tool.description).toContain('只读')
  })

  it('工具无入参（parameters 为空 object，required 为空）', () => {
    const { tool } = setupRoutePick(verdict())
    expect(tool.parameters).toMatchObject({ type: 'object', properties: {} })
    expect((tool.parameters as { required?: unknown }).required ?? []).toEqual([])
  })

  it('出参顶层键集恰等于结论四字段白名单', () => {
    const { tool } = setupRoutePick(verdict())
    const schema = tool.output.schema as SchemaObject

    expect(schema.type).toBe('object')
    expect(schema.additionalProperties).toBe(false)
    expect(fieldSetDiff(Object.keys(schema.properties ?? {}), DESIGN_VERDICT_FIELDS)).toEqual({
      missing: [],
      extra: [],
    })
  })

  it('recommended 子对象：键集 = 推荐白名单，且 additionalProperties:false', () => {
    const { tool } = setupRoutePick(verdict())
    const recommended = (tool.output.schema as SchemaObject).properties?.recommended

    expect(recommended?.type).toBe('object')
    expect(recommended?.additionalProperties).toBe(false)
    expect(fieldSetDiff(Object.keys(recommended?.properties ?? {}), ROUTE_RECOMMENDATION_FIELDS)).toEqual({
      missing: [],
      extra: [],
    })
    expect(recommended?.properties?.reasoningEffort?.required).not.toBe(true)
  })

  it('skipped 子对象：键集 = 跳过行白名单，且 additionalProperties:false', () => {
    const { tool } = setupRoutePick(verdict())
    const skipped = (tool.output.schema as SchemaObject).properties?.skipped

    expect(skipped?.type).toBe('array')
    expect(skipped?.items?.type).toBe('object')
    expect(skipped?.items?.additionalProperties).toBe(false)
    expect(fieldSetDiff(Object.keys(skipped?.items?.properties ?? {}), ROUTE_ENTRY_VERDICT_FIELDS)).toEqual({
      missing: [],
      extra: [],
    })
  })

  it('枚举与真源逐字一致：tier 三值、skipReason 六值', () => {
    const { tool } = setupRoutePick(verdict())
    const schema = tool.output.schema as SchemaObject

    expect(schema.properties?.tier?.enum).toEqual(['peak', 'offPeak', 'flat'])
    expect(schema.properties?.skipped?.items?.properties?.skipReason?.enum).toEqual([...ROUTE_SKIP_REASONS])
  })
})

describe('cost_route_pick · execute 出参投影', () => {
  it('有结论：原样投影四字段（含 recommended 与 skipped）', async () => {
    const { tool, calls } = setupRoutePick(verdict())
    const out = await tool.execute({}, {})

    expect(calls.getVerdict).toBe(1)
    expect(out).toEqual({
      tier: 'offPeak',
      entriesEmpty: false,
      recommended: { entryId: 'e1', instanceLabel: '主账号', model: 'deepseek-v4', reasoningEffort: 'high' },
      skipped: [{ entryId: 'e2', skipReason: 'threshold-reached' }],
    })
  })

  it('无推荐时 recommended 整个键缺席（不留 undefined）', async () => {
    const { tool } = setupRoutePick(verdict({ recommended: undefined, skipped: [] }))
    const out = await tool.execute({}, {})

    expect(Object.keys(out)).not.toContain('recommended')
    expect(out.skipped).toEqual([])
  })

  it('条目为空（entriesEmpty:true）与「全被跳过」可区分', async () => {
    const empty = setupRoutePick(verdict({ entriesEmpty: true, recommended: undefined, skipped: [] }))
    const allSkipped = setupRoutePick(
      verdict({ recommended: undefined, skipped: [{ entryId: 'e2', skipReason: 'unavailable' }] }),
    )

    expect(await empty.tool.execute({}, {})).toMatchObject({ entriesEmpty: true, skipped: [] })
    expect(await allSkipped.tool.execute({}, {})).toMatchObject({
      entriesEmpty: false,
      skipped: [{ entryId: 'e2', skipReason: 'unavailable' }],
    })
  })

  it('结论缺失：返回条目为空标记 + 空跳过表 + 注入的当前档位，不抛错', async () => {
    const { tool } = setupRoutePick(undefined, 'offPeak')
    const out = await tool.execute({}, {})

    expect(out).toEqual({ tier: 'offPeak', entriesEmpty: true, skipped: [] })
    expect(await setupRoutePick(undefined, 'flat').tool.execute({}, {})).toEqual({
      tier: 'flat',
      entriesEmpty: true,
      skipped: [],
    })
    expect(Object.keys(out)).not.toContain('recommended')
  })

  it('白名单重建：结论上多带的键（余额视图 / 凭据 / 请求头）不出门', async () => {
    const polluted = {
      ...verdict(),
      balance: { providerId: 'opencode-go', apiKey: 'sk-secret' },
      apiKey: 'sk-secret',
      headers: { authorization: 'Bearer sk-secret' },
      response: { raw: 'x'.repeat(32) },
      recommended: {
        entryId: 'e1',
        instanceLabel: '主账号',
        model: 'deepseek-v4',
        reasoningEffort: 'high',
        apiKey: 'sk-secret',
        balance: { remaining: 9 },
      },
      skipped: [{ entryId: 'e2', skipReason: 'threshold-reached', view: { apiKey: 'sk-secret' } }],
    } as unknown as RouteVerdict
    const { tool } = setupRoutePick(polluted)
    const out = await tool.execute({}, {})

    expect(fieldSetDiff(Object.keys(out), DESIGN_VERDICT_FIELDS)).toEqual({ missing: [], extra: [] })
    expect(JSON.stringify(out)).not.toContain('sk-secret')
    expect(Object.keys(out.recommended as Record<string, unknown>).sort()).toEqual(
      ['entryId', 'instanceLabel', 'model', 'reasoningEffort'].sort(),
    )
    expect(Object.keys((out.skipped as Array<Record<string, unknown>>)[0] ?? {}).sort()).toEqual(
      ['entryId', 'skipReason'].sort(),
    )
  })

  it('冻结的结论不被工具改动（只读）', async () => {
    const frozen = Object.freeze(verdict())
    const { tool } = setupRoutePick(frozen)
    const out = await tool.execute({}, {})
    const again = await tool.execute({}, {})

    expect(out).toEqual(again)
    expect(frozen.skipped).toHaveLength(1)
  })

  it('执行产物通过真实宿主的输出校验（validateJsonSchemaValue 零违规）', async () => {
    const { validateJsonSchemaValue } = await import('@deepseek-ai/dsh-tools')

    for (const value of [verdict(), verdict({ entriesEmpty: true, recommended: undefined, skipped: [] }), undefined]) {
      const { tool } = setupRoutePick(value)
      const out = await tool.execute({}, {})
      expect(validateJsonSchemaValue(tool.output.schema, out)).toEqual([])
    }
  })

  it('output.schema 落在 dsh-tools 的受支持 JSON Schema 子集内', async () => {
    const { assertSupportedJsonSchema } = await import('@deepseek-ai/dsh-tools')
    const checkSchema: (schema: unknown) => void = assertSupportedJsonSchema
    const { tool } = setupRoutePick(verdict())

    expect(() => {
      checkSchema(tool.output.schema)
    }).not.toThrow()
  })

  it('render：单行 JSON 文本', async () => {
    const { tool } = setupRoutePick(verdict())
    const out = await tool.execute({}, {})
    const rendered = tool.output.render({}, out)

    expect(rendered).toHaveLength(1)
    expect(rendered[0]?.type).toBe('text')
    expect(JSON.parse(rendered[0]?.text ?? '') as Record<string, unknown>).toMatchObject({
      tier: 'offPeak',
      entriesEmpty: false,
    })
  })
})

describe('cost_route_pick · 白名单严格性（集合相等，多一个字段即红）', () => {
  it('schema 键集与 route-store 真源常量一致（常量漂移、实现漂移都红）', () => {
    const { tool } = setupRoutePick(verdict())
    const keys = Object.keys((tool.output.schema as SchemaObject).properties ?? {})

    expect(fieldSetDiff(keys, ROUTE_VERDICT_FIELDS)).toEqual({ missing: [], extra: [] })
  })

  it('schema 与出参载荷都不出现余额视图 / 凭据 / 请求头 / 完整响应体的键', async () => {
    const polluted = {
      ...verdict(),
      balance: { providerId: 'opencode-go', apiKey: 'sk-secret' },
      apiKey: 'sk-secret',
      headers: { authorization: 'Bearer sk-secret' },
      response: { raw: 'x'.repeat(32) },
    } as unknown as RouteVerdict
    const { tool } = setupRoutePick(polluted)
    const out = await tool.execute({}, {})

    const seen = new Set([...collectKeys(tool.output.schema), ...collectKeys(out)])
    const banned = BANNED_OUTPUT_KEYS.filter((key) => seen.has(key))
    expect(banned, `出参面出现禁用键：${banned.join(', ')}`).toEqual([])
  })

  it('判据自证：多出来的字段会被 fieldSetDiff 报成 extra（挡「多一个字段」）', () => {
    expect(fieldSetDiff([...DESIGN_VERDICT_FIELDS, 'balance'], DESIGN_VERDICT_FIELDS)).toEqual({
      missing: [],
      extra: ['balance'],
    })
    expect(fieldSetDiff(['tier', 'entriesEmpty', 'skipped'], DESIGN_VERDICT_FIELDS)).toEqual({
      missing: ['recommended'],
      extra: [],
    })
  })

  it('可选字段缺席时只少 recommended，不多任何键', async () => {
    const { tool } = setupRoutePick(verdict({ recommended: undefined }))
    const out = await tool.execute({}, {})
    const diff = fieldSetDiff(Object.keys(out), DESIGN_VERDICT_FIELDS)

    expect(diff.extra).toEqual([])
    expect(diff.missing.every((field) => field === 'recommended')).toBe(true)
  })
})
