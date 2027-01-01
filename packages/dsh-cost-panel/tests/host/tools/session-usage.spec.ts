/**
 * session-usage.spec.ts — `session_usage` 只读工具的契约测试。
 *
 * 工具只依赖读数类型：`deps.read` 用纯替身驱动，不引入 usage 实现。
 * 覆盖参数 schema、输出 schema 全节点开闭、白名单投影、省略语义与不可读降级。
 */
import { describe, expect, it } from 'vitest'
import { validateJsonSchemaValue, type JsonSchemaNode } from '@deepseek-ai/dsh-tools'
import type { RollupReading } from '../../../src/host/behaviors/rollup.ts'
import { registerUsageTool, type UsageToolDeps } from '../../../src/host/tools/session-usage.ts'

const T0 = 1_700_000_000_000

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

interface DepsStub {
  deps: UsageToolDeps
  calls: Array<{ scope: string; mode: string; sessionId: string }>
}

function coverage(over: Partial<RollupReading['coverage']> = {}): RollupReading['coverage'] {
  return {
    complete: true,
    sources: ['projection'],
    gaps: [],
    usageReports: 2,
    reasoningReports: 0,
    completeTurns: 1,
    excludedTurns: 0,
    ...over,
  }
}

function reading(over: Partial<RollupReading> = {}): RollupReading {
  return {
    sessionId: 'sess-1',
    asOf: T0,
    seqFrom: 0,
    seqTo: 5,
    turns: 2,
    steps: 3,
    buckets: { uncachedInputTokens: 10, cacheReadTokens: 2, cacheWriteTokens: 1, outputTokens: 40 },
    coverage: coverage(),
    ...over,
  }
}

function depsStub(value: RollupReading | undefined, sessionId = 'sess-1'): DepsStub {
  const calls: DepsStub['calls'] = []
  return {
    calls,
    deps: {
      currentSessionId: () => sessionId,
      read: async (input) => {
        calls.push({ scope: input.scope, mode: input.mode, sessionId: input.sessionId })
        return value as RollupReading
      },
    },
  }
}

function setup(value: RollupReading | undefined): {
  tool: ToolDef
  stub: DepsStub
  registered: unknown[]
} {
  const { ctx, registered } = ctxStub()
  const stub = depsStub(value)
  registerUsageTool(ctx, stub.deps)
  return { tool: registered[0] as ToolDef, stub, registered }
}

type SchemaNode = Record<string, unknown>

function schemaAt(tool: ToolDef, path: string): SchemaNode {
  let current: unknown = tool.output.schema
  if (path !== '') {
    for (const part of path.split('.')) {
      const node = current as SchemaNode
      current = part === 'items' ? node.items : (node.properties as SchemaNode)[part]
    }
  }
  return current as SchemaNode
}

function validateOutput(tool: ToolDef, out: Record<string, unknown>): string[] {
  return validateJsonSchemaValue(tool.output.schema as unknown as JsonSchemaNode, out)
}

const EXPECTED_SOURCES = ['projection', 'projection-cache', 'events', 'none']
const EXPECTED_GAPS = [
  'unreadable-session',
  'unreadable-descendant',
  'events-unavailable',
  'incomplete-turns',
  'unproven-turns',
  'descendants-incomplete',
]

describe('session_usage · 注册与参数', () => {
  it('注册一次，工具名逐字为 session_usage，description 覆盖新语义', () => {
    const { registered, tool } = setup(reading())

    expect(registered).toHaveLength(1)
    expect(tool.name).toBe('session_usage')
    expect(tool.description).toMatch(/token/)
    expect(tool.description).toMatch(/四桶/)
    expect(tool.description).toMatch(/uncachedInputTokens/)
    expect(tool.description).toMatch(/cacheReadTokens/)
    expect(tool.description).toMatch(/cacheWriteTokens/)
    expect(tool.description).toMatch(/outputTokens/)
    expect(tool.description).toMatch(/完整轮/)
    expect(tool.description).toMatch(/reasoning/)
    expect(tool.description).toMatch(/routes/)
    expect(tool.description).toMatch(/coverage/)
    expect(tool.description).toMatch(/complete/)
    expect(tool.description).toMatch(/gaps|缺口/)
    expect(tool.description).toMatch(/seq/)
    expect(tool.description).toMatch(/scope/)
    expect(tool.description).toMatch(/mode/)
    expect(tool.description).toMatch(/delta/)
    expect(tool.description).toMatch(/只读/)
    expect(tool.description).toMatch(/金额|计价/)
  })

  it('参数只有 scope / mode 两个可选枚举，无价格/金额参数', () => {
    const { tool } = setup(reading())
    const parameters = tool.parameters as unknown as {
      type?: string
      properties?: Record<string, { type?: string; enum?: string[] }>
      required?: string[]
    }

    expect(parameters.type).toBe('object')
    expect(Object.keys(parameters.properties ?? {}).sort()).toEqual(['mode', 'scope'])
    expect(parameters.properties?.scope?.type).toBe('string')
    expect(parameters.properties?.scope?.enum).toEqual(['session', 'session-with-subagents'])
    expect(parameters.properties?.mode?.type).toBe('string')
    expect(parameters.properties?.mode?.enum).toEqual(['cumulative', 'delta'])
    expect(parameters.required ?? []).toEqual([])
    expect(JSON.stringify(tool.parameters)).not.toMatch(/price|cost|amount|money/i)
    expect(JSON.stringify(tool.output.schema)).not.toMatch(/price|cost|amount|money/i)
  })

  it('参数缺省：deps.read 收到 scope=session / mode=cumulative', async () => {
    const { tool, stub } = setup(reading())

    const out = await tool.execute({}, {})

    expect(stub.calls).toEqual([{ scope: 'session', mode: 'cumulative', sessionId: 'sess-1' }])
    expect(out.scope).toBe('session')
    expect(out.mode).toBe('cumulative')
  })

  it('只传 scope 或只传 mode：另一参数各自落回缺省值', async () => {
    const { tool, stub } = setup(reading())

    await tool.execute({ scope: 'session-with-subagents' }, {})
    await tool.execute({ mode: 'delta' }, {})

    expect(stub.calls).toEqual([
      { scope: 'session-with-subagents', mode: 'cumulative', sessionId: 'sess-1' },
      { scope: 'session', mode: 'delta', sessionId: 'sess-1' },
    ])
  })

  it('非法参数值：schema 层拦下（ToolArgsError / invalid arguments），不穿透到读数层', async () => {
    const { tool, stub } = setup(reading())

    await expect(tool.execute({ scope: 'bogus', mode: 'bogus' }, {})).rejects.toThrow(/invalid arguments/)
    await expect(tool.execute({ scope: 42, mode: null }, {})).rejects.toThrow(/invalid arguments/)
    await expect(tool.execute({ scope: ['session'] }, {})).rejects.toThrow(/invalid arguments/)
    await expect(tool.execute({ mode: 'total' }, {})).rejects.toThrow(/invalid arguments/)

    expect(stub.calls).toEqual([])
  })

  it('合法参数原样透传（scope=session-with-subagents / mode=delta）', async () => {
    const { tool, stub } = setup(reading())

    await tool.execute({ scope: 'session-with-subagents', mode: 'delta' }, {})

    expect(stub.calls).toEqual([{ scope: 'session-with-subagents', mode: 'delta', sessionId: 'sess-1' }])
  })

  it('只读无副作用：重复调用结果一致且不改动读数对象', async () => {
    const source = reading({
      buckets: { uncachedInputTokens: 1, cacheReadTokens: 2, cacheWriteTokens: 3, outputTokens: 4, reasoningTokens: 1 },
      routes: [{ provider: 'p', model: 'm' }],
      coverage: coverage({ complete: false, gaps: ['incomplete-turns'] }),
    })
    const snapshot = structuredClone(source)
    const { tool, stub } = setup(source)

    const first = await tool.execute({}, {})
    const second = await tool.execute({}, {})

    expect(first).toEqual(second)
    expect(source).toEqual(snapshot)
    expect(stub.calls).toHaveLength(2)
  })
})

describe('session_usage · 输出 schema', () => {
  it('object 节点恰好覆盖预期路径，且全部显式 additionalProperties:false', () => {
    const { tool } = setup(reading())
    const objectNodes: Array<{ path: string; node: SchemaNode }> = []

    const walk = (node: unknown, path: string): void => {
      if (node === null || typeof node !== 'object') return
      const record = node as SchemaNode
      if (record.type === 'object') objectNodes.push({ path, node: record })
      const properties = record.properties
      if (properties !== null && typeof properties === 'object') {
        for (const [key, sub] of Object.entries(properties as SchemaNode)) walk(sub, `${path}.${key}`)
      }
      if (record.items !== undefined) walk(record.items, `${path}[]`)
    }
    walk(tool.output.schema, 'root')

    expect(objectNodes.map(({ path }) => path).sort()).toEqual(
      [
        'root',
        'root.buckets',
        'root.coverage',
        'root.routes[]',
        'root.subagents',
        'root.subagents.buckets',
        'root.subagents.coverage',
      ].sort(),
    )
    expect(objectNodes.filter(({ node }) => node.additionalProperties !== false).map(({ path }) => path)).toEqual([])
  })

  it('顶层 buckets 与 subagents.buckets 声明四桶必填 + 可选 reasoningTokens', () => {
    const { tool } = setup(reading())
    for (const path of ['buckets', 'subagents.buckets']) {
      const node = schemaAt(tool, path)
      expect(Object.keys(node.properties as SchemaNode).sort()).toEqual(
        ['cacheReadTokens', 'cacheWriteTokens', 'outputTokens', 'reasoningTokens', 'uncachedInputTokens'].sort(),
      )
      expect((node.required as string[]).slice().sort()).toEqual(
        ['cacheReadTokens', 'cacheWriteTokens', 'outputTokens', 'uncachedInputTokens'].sort(),
      )
    }
  })

  it('coverage 与 subagents.coverage 声明 complete/sources/gaps/计数必填 + 可选 unresolvedParentId', () => {
    const { tool } = setup(reading())
    const required = [
      'complete',
      'completeTurns',
      'excludedTurns',
      'gaps',
      'reasoningReports',
      'sources',
      'usageReports',
    ].sort()
    for (const path of ['coverage', 'subagents.coverage']) {
      const node = schemaAt(tool, path)
      expect(Object.keys(node.properties as SchemaNode).sort()).toEqual([...required, 'unresolvedParentId'].sort())
      expect((node.required as string[]).slice().sort()).toEqual(required)
    }
  })

  it('sources / gaps 限定枚举值（顶层与 subagents.coverage 一致）', () => {
    const { tool } = setup(reading())
    for (const base of ['coverage', 'subagents.coverage']) {
      expect(schemaAt(tool, `${base}.sources.items`).enum).toEqual(EXPECTED_SOURCES)
      expect(schemaAt(tool, `${base}.gaps.items`).enum).toEqual(EXPECTED_GAPS)
    }
  })

  it('root / routes item / subagents 的必填与可选键', () => {
    const { tool } = setup(reading())
    const root = schemaAt(tool, '')
    expect(Object.keys(root.properties as SchemaNode).sort()).toEqual(
      [
        'asOf',
        'buckets',
        'coverage',
        'mode',
        'reasoningRatio',
        'routes',
        'scope',
        'seqFrom',
        'seqTo',
        'sessionId',
        'steps',
        'subagents',
        'turns',
      ].sort(),
    )
    expect((root.required as string[]).slice().sort()).toEqual(
      ['asOf', 'buckets', 'coverage', 'mode', 'scope', 'seqFrom', 'seqTo', 'sessionId', 'steps', 'turns'].sort(),
    )
    const routeItem = schemaAt(tool, 'routes.items')
    expect(Object.keys(routeItem.properties as SchemaNode).sort()).toEqual(['model', 'provider'])
    expect((routeItem.required as string[]).slice().sort()).toEqual(['model', 'provider'])
    const subagents = schemaAt(tool, 'subagents')
    expect(Object.keys(subagents.properties as SchemaNode).sort()).toEqual(['buckets', 'count', 'coverage'])
    expect((subagents.required as string[]).slice().sort()).toEqual(['buckets', 'count', 'coverage'])
  })
})

describe('session_usage · 输出投影与省略语义', () => {
  it('完整新输出：seqFrom/seqTo/turns/steps/buckets/coverage 全字段/routes/reasoningRatio/subagents 全量投影', async () => {
    const { tool } = setup(
      reading({
        seqFrom: 3,
        seqTo: 9,
        turns: 4,
        steps: 7,
        buckets: {
          uncachedInputTokens: 10,
          cacheReadTokens: 2,
          cacheWriteTokens: 1,
          outputTokens: 40,
          reasoningTokens: 12,
        },
        reasoningRatio: 0.3,
        coverage: coverage({
          complete: false,
          sources: ['projection', 'events'],
          gaps: ['incomplete-turns', 'unproven-turns'],
          usageReports: 5,
          reasoningReports: 4,
          completeTurns: 3,
          excludedTurns: 1,
        }),
        routes: [{ provider: 'deepseek-official', model: 'deepseek-v4-flash' }],
        subagents: {
          count: 2,
          buckets: {
            uncachedInputTokens: 4,
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
            outputTokens: 8,
            reasoningTokens: 2,
          },
          coverage: coverage({
            complete: false,
            sources: ['projection-cache'],
            gaps: ['unreadable-descendant', 'descendants-incomplete'],
            usageReports: 1,
            reasoningReports: 1,
            completeTurns: 1,
            excludedTurns: 0,
            unresolvedParentId: 'p-gone',
          }),
        },
      }),
    )

    const out = await tool.execute({ scope: 'session-with-subagents' }, {})

    expect(out).toEqual({
      scope: 'session-with-subagents',
      mode: 'cumulative',
      sessionId: 'sess-1',
      asOf: T0,
      seqFrom: 3,
      seqTo: 9,
      turns: 4,
      steps: 7,
      buckets: {
        uncachedInputTokens: 10,
        cacheReadTokens: 2,
        cacheWriteTokens: 1,
        outputTokens: 40,
        reasoningTokens: 12,
      },
      reasoningRatio: 0.3,
      coverage: {
        complete: false,
        sources: ['projection', 'events'],
        gaps: ['incomplete-turns', 'unproven-turns'],
        usageReports: 5,
        reasoningReports: 4,
        completeTurns: 3,
        excludedTurns: 1,
      },
      routes: [{ provider: 'deepseek-official', model: 'deepseek-v4-flash' }],
      subagents: {
        count: 2,
        buckets: {
          uncachedInputTokens: 4,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 8,
          reasoningTokens: 2,
        },
        coverage: {
          complete: false,
          sources: ['projection-cache'],
          gaps: ['unreadable-descendant', 'descendants-incomplete'],
          usageReports: 1,
          reasoningReports: 1,
          completeTurns: 1,
          excludedTurns: 0,
          unresolvedParentId: 'p-gone',
        },
      },
    })
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('未上报 reasoning：输出不含 reasoningTokens / reasoningRatio', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})

    expect('reasoningTokens' in (out.buckets as object)).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
    expect(JSON.stringify(out)).not.toContain('reasoningTokens')
    expect(JSON.stringify(out)).not.toContain('reasoningRatio')
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('明确上报 reasoning=0 与 ratio=0：键存在且值为 0（不省略）', async () => {
    const { tool } = setup(
      reading({
        buckets: {
          uncachedInputTokens: 10,
          cacheReadTokens: 2,
          cacheWriteTokens: 1,
          outputTokens: 40,
          reasoningTokens: 0,
        },
        reasoningRatio: 0,
      }),
    )

    const out = await tool.execute({}, {})

    expect((out.buckets as Record<string, unknown>).reasoningTokens).toBe(0)
    expect(out.reasoningRatio).toBe(0)
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('routes / subagents / unresolvedParentId 缺省时对应键都不出现', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})
    expect('routes' in out).toBe(false)
    expect('subagents' in out).toBe(false)
    expect('unresolvedParentId' in (out.coverage as object)).toBe(false)
    expect(validateOutput(tool, out)).toEqual([])

    const second = setup(
      reading({
        subagents: {
          count: 1,
          buckets: { uncachedInputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 5 },
          coverage: coverage({ complete: true }),
        },
      }),
    )
    const withSubagents = await second.tool.execute({ scope: 'session-with-subagents' }, {})
    const subCoverage = (withSubagents.subagents as { coverage: Record<string, unknown> }).coverage
    expect('unresolvedParentId' in subCoverage).toBe(false)
    expect('reasoningTokens' in (withSubagents.subagents as { buckets: object }).buckets).toBe(false)
    expect(validateOutput(second.tool, withSubagents)).toEqual([])
  })

  it('unresolvedParentId 仅在 subagents.coverage 出现；顶层 coverage 即使多带也被剥离', async () => {
    const { tool } = setup(
      reading({
        coverage: coverage({ unresolvedParentId: 'top-should-go' }),
        subagents: {
          count: 1,
          buckets: { uncachedInputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 5 },
          coverage: coverage({ complete: false, gaps: ['descendants-incomplete'], unresolvedParentId: 'parent-1' }),
        },
      }),
    )

    const out = await tool.execute({ scope: 'session-with-subagents' }, {})

    expect('unresolvedParentId' in (out.coverage as object)).toBe(false)
    expect((out.subagents as { coverage: Record<string, unknown> }).coverage.unresolvedParentId).toBe('parent-1')
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('routes 仅保留 {provider, model}，多余键被剥离', async () => {
    const { tool } = setup(
      reading({
        routes: [
          {
            provider: 'deepseek-official',
            model: 'deepseek-v4-flash',
            reports: 2,
            buckets: { uncachedInputTokens: 10, cacheReadTokens: 2, cacheWriteTokens: 1, outputTokens: 40 },
            secret: 'sk-leak',
          },
          { provider: 'opencode-go', model: 'mimo-v2.5' },
        ] as unknown as RollupReading['routes'],
      }),
    )

    const out = await tool.execute({}, {})

    expect(out.routes).toEqual([
      { provider: 'deepseek-official', model: 'deepseek-v4-flash' },
      { provider: 'opencode-go', model: 'mimo-v2.5' },
    ])
    expect(JSON.stringify(out.routes)).not.toContain('reports')
    expect(JSON.stringify(out.routes)).not.toContain('sk-leak')
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('白名单：顶层与嵌套多余键全部被剥离（price/cost/secret/reasoningState/reasoningFromSeq 等）', async () => {
    const { tool } = setup({
      ...reading(),
      reasoningState: 'reported',
      price: 0.0123,
      costUsd: 1,
      secret: 'sk-leak',
      buckets: {
        uncachedInputTokens: 10,
        cacheReadTokens: 2,
        cacheWriteTokens: 1,
        outputTokens: 40,
        reasoningTokens: 3,
        extraBucket: 99,
      },
      coverage: {
        ...coverage(),
        reasoningFromSeq: 4,
        secret: 'cov-leak',
      },
      subagents: {
        count: 1,
        buckets: { uncachedInputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 5, extra: 1 },
        coverage: {
          ...coverage({ complete: false, gaps: ['descendants-incomplete'], unresolvedParentId: 'p-1' }),
          reasoningFromSeq: 2,
          secret: 'sub-leak',
        },
        extra: 'subagents-extra',
      },
    } as unknown as RollupReading)

    const out = await tool.execute({ scope: 'session-with-subagents' }, {})

    expect('reasoningState' in out).toBe(false)
    expect('price' in out).toBe(false)
    expect('costUsd' in out).toBe(false)
    expect('secret' in out).toBe(false)
    expect('extraBucket' in (out.buckets as object)).toBe(false)
    expect('reasoningFromSeq' in (out.coverage as object)).toBe(false)
    expect('secret' in (out.coverage as object)).toBe(false)
    expect(Object.keys(out.subagents as object).sort()).toEqual(['buckets', 'count', 'coverage'])
    expect('extra' in (out.subagents as { buckets: object }).buckets).toBe(false)
    expect('reasoningFromSeq' in (out.subagents as { coverage: object }).coverage).toBe(false)
    expect('secret' in (out.subagents as { coverage: object }).coverage).toBe(false)
    expect(JSON.stringify(out)).not.toContain('sk-leak')
    expect(JSON.stringify(out)).not.toContain('cov-leak')
    expect(JSON.stringify(out)).not.toContain('sub-leak')
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('sources / gaps 只投影合法枚举值并去重保序（非法值被过滤，输出仍过 schema）', async () => {
    const { tool } = setup(
      reading({
        coverage: {
          ...coverage(),
          complete: false,
          sources: ['events', 'bogus', 'projection', 'events'],
          gaps: ['unproven-turns', 'bogus-gap', 'incomplete-turns', 'unproven-turns'],
        } as unknown as RollupReading['coverage'],
      }),
    )

    const out = await tool.execute({}, {})

    expect((out.coverage as { sources: unknown }).sources).toEqual(['events', 'projection'])
    expect((out.coverage as { gaps: unknown }).gaps).toEqual(['unproven-turns', 'incomplete-turns'])
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('会话不可读（read → undefined）：与读取器同形的不可读形状，不抛错且过 schema', async () => {
    const { tool } = setup(undefined)

    const out = await tool.execute({}, {})
    const { asOf, ...rest } = out

    expect(typeof asOf).toBe('number')
    expect(Number.isFinite(asOf)).toBe(true)
    expect(rest).toEqual({
      scope: 'session',
      mode: 'cumulative',
      sessionId: 'sess-1',
      seqFrom: 0,
      seqTo: -1,
      turns: 0,
      steps: 0,
      buckets: { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 },
      coverage: {
        complete: false,
        sources: ['none'],
        gaps: ['unreadable-session'],
        usageReports: 0,
        reasoningReports: 0,
        completeTurns: 0,
        excludedTurns: 0,
      },
    })
    expect('reasoningTokens' in (out.buckets as object)).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
    expect('routes' in out).toBe(false)
    expect('subagents' in out).toBe(false)
    expect('unresolvedParentId' in (out.coverage as object)).toBe(false)
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('不可读形状在 scope=session-with-subagents 下仍不伪造 subagents 字段', async () => {
    const { tool } = setup(undefined)

    const out = await tool.execute({ scope: 'session-with-subagents' }, {})

    expect(out.scope).toBe('session-with-subagents')
    expect('subagents' in out).toBe(false)
    expect((out.coverage as { gaps: unknown }).gaps).toEqual(['unreadable-session'])
    expect((out.coverage as { sources: unknown }).sources).toEqual(['none'])
    expect(out.seqFrom).toBe(0)
    expect(out.seqTo).toBe(-1)
    expect(validateOutput(tool, out)).toEqual([])
  })

  it('asOf 原样取自读数（epoch ms number）', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})

    expect(typeof out.asOf).toBe('number')
    expect(out.asOf).toBe(T0)
  })

  it('render：单行 JSON 文本（one text block，无换行）', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})
    const rendered = tool.output.render({}, out)
    const text = rendered[0]?.text ?? ''

    expect(rendered).toHaveLength(1)
    expect(rendered[0]?.type).toBe('text')
    expect(text).not.toContain('\n')
    expect(JSON.parse(text)).toEqual(out)
  })
})
