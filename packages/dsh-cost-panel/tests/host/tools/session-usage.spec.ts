/**
 * session-usage.spec.ts — `session_usage` 只读工具的契约测试。
 *
 * 自 `旧测试镜像` 镜像下沉而来（`packages/dsh-cost-panel/src/host/tools/session-usage.ts` 的镜像位）。
 * 工具**只依赖读数类型**：`deps.read` 用纯替身驱动，不引入 usage 实现。
 * 输出白名单投影是本文件的主考点：多一个键、少一个必填键都会让真实宿主以
 * `INVALID_TOOL_OUTPUT` 收场。
 */
import { describe, expect, it } from 'vitest'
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

function reading(over: Partial<RollupReading> = {}): RollupReading {
  return {
    sessionId: 'sess-1',
    asOf: T0,
    seqFrom: 1,
    seqTo: 5,
    turns: 2,
    steps: 3,
    buckets: { uncachedInputTokens: 10, cacheReadTokens: 2, cacheWriteTokens: 1, outputTokens: 40 },
    coverage: { usageReports: 2, reasoningReports: 0 },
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
        return value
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

describe('session_usage · 注册与参数', () => {
  it('注册一次，工具名逐字为 session_usage，description 覆盖四点', () => {
    const { registered, tool } = setup(reading())

    expect(registered).toHaveLength(1)
    expect(tool.name).toBe('session_usage')
    expect(tool.description).toMatch(/token/)
    expect(tool.description).toMatch(/coverage/)
    expect(tool.description).toMatch(/scope/)
    expect(tool.description).toMatch(/mode/)
    expect(tool.description).toMatch(/只读/)
  })

  it('#1b 参数只有 scope / mode 两个，且均为可选（省略而非 required:false）', () => {
    const { tool } = setup(reading())
    const parameters = tool.parameters as unknown as {
      type?: string
      properties?: Record<string, { enum?: string[] }>
      required?: string[]
    }

    expect(parameters.type).toBe('object')
    expect(Object.keys(parameters.properties ?? {}).sort()).toEqual(['mode', 'scope'])
    expect(parameters.properties?.scope?.enum).toEqual(['session', 'session-with-subagents'])
    expect(parameters.properties?.mode?.enum).toEqual(['cumulative', 'delta'])
    expect(parameters.required ?? []).toEqual([])
  })

  it('工具面不暴露任何价格参数', () => {
    const { tool } = setup(reading())
    expect(Object.keys(tool.parameters)).not.toContain('price')
    expect(JSON.stringify(tool.output.schema)).not.toMatch(/price|cost|amount|money/i)
  })

  it('参数缺省：deps.read 收到 scope=session / mode=cumulative', async () => {
    const { tool, stub } = setup(reading())

    const out = await tool.execute({}, {})

    expect(stub.calls).toEqual([{ scope: 'session', mode: 'cumulative', sessionId: 'sess-1' }])
    expect(out.scope).toBe('session')
    expect(out.mode).toBe('cumulative')
  })

  /**
   * **实测契约**：真实 `defineTool` 在调 `execute` 之前先跑 `validateJsonSchemaValue`，
   * 非法枚举/类型抛 `ToolArgsError`（`invalid arguments: …`），故防御式收敛在本仓
   * dsh-tools 下**不可达**。本条断言「schema 层拦截 + 绝不穿透到读数层」；实现里的
   * 归一化保留作第二道防线（缺省值路径由缺省用例覆盖）。
   */
  it('非法参数值：schema 层拦下（ToolArgsError），不穿透到读数层', async () => {
    const { tool, stub } = setup(reading())

    await expect(tool.execute({ scope: 'bogus', mode: 'bogus' }, {})).rejects.toThrow(/invalid arguments/)
    await expect(tool.execute({ scope: 42, mode: null }, {})).rejects.toThrow(/invalid arguments/)

    expect(stub.calls).toEqual([])
  })

  it('#3b 合法参数原样透传（scope=session-with-subagents / mode=delta）', async () => {
    const { tool, stub } = setup(reading())

    await tool.execute({ scope: 'session-with-subagents', mode: 'delta' }, {})

    expect(stub.calls).toEqual([{ scope: 'session-with-subagents', mode: 'delta', sessionId: 'sess-1' }])
  })
})

describe('session_usage · 输出投影与省略语义', () => {
  it('未上报 reasoning：输出不含 reasoningTokens / reasoningRatio', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})

    expect('reasoningTokens' in (out.buckets as object)).toBe(false)
    expect('reasoningRatio' in out).toBe(false)
    expect(JSON.stringify(out)).not.toContain('reasoningTokens')
  })

  it('#4b 上报 reasoning：输出含该键与 ratio', async () => {
    const { tool } = setup(
      reading({
        buckets: {
          uncachedInputTokens: 10,
          cacheReadTokens: 2,
          cacheWriteTokens: 1,
          outputTokens: 40,
          reasoningTokens: 10,
        },
        reasoningRatio: 0.25,
      }),
    )

    const out = await tool.execute({}, {})

    expect((out.buckets as Record<string, unknown>).reasoningTokens).toBe(10)
    expect(out.reasoningRatio).toBeCloseTo(0.25)
  })

  it('routes / subagents 缺省时两个键都不存在', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})

    expect('routes' in out).toBe(false)
    expect('subagents' in out).toBe(false)
  })

  it('#5b routes / subagents 存在时按 schema 白名单形状透传', async () => {
    const { tool } = setup(
      reading({
        routes: [
          {
            provider: 'deepseek-official',
            model: 'deepseek-v4-flash',
            reports: 2,
            buckets: { uncachedInputTokens: 10, cacheReadTokens: 2, cacheWriteTokens: 1, outputTokens: 40 },
          },
        ],
        subagents: {
          count: 1,
          buckets: { uncachedInputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 5 },
          coverage: { usageReports: 1, reasoningReports: 0, complete: false, unresolvedParentId: 'p-gone' },
        },
      }),
    )

    const out = await tool.execute({ scope: 'session-with-subagents' }, {})

    expect(out.routes).toEqual([
      {
        provider: 'deepseek-official',
        model: 'deepseek-v4-flash',
        reports: 2,
        buckets: { uncachedInputTokens: 10, cacheReadTokens: 2, cacheWriteTokens: 1, outputTokens: 40 },
      },
    ])
    expect(Object.keys(out.subagents as object).sort()).toEqual(['buckets', 'count', 'coverage'])
    expect((out.subagents as { coverage: unknown }).coverage).toMatchObject({
      complete: false,
      unresolvedParentId: 'p-gone',
    })
  })

  it('会话不可读（read → undefined）：零值形状，coverage 必填键齐，不抛错', async () => {
    const { tool } = setup(undefined)

    const out = await tool.execute({}, {})

    expect(out).toMatchObject({ sessionId: 'sess-1', scope: 'session', mode: 'cumulative' })
    expect(typeof out.asOf).toBe('number')
    expect(out).toMatchObject({ seqFrom: 0, seqTo: 0, turns: 0, steps: 0 })
    expect(out.buckets).toEqual({
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
    })
    expect('reasoningTokens' in (out.buckets as object)).toBe(false)
    expect(out.coverage).toMatchObject({ usageReports: 0, reasoningReports: 0 })
  })

  it('输出白名单：替身多带的键不出现', async () => {
    const { tool } = setup({
      ...reading(),
      price: 0.0123,
      costUsd: 1,
      secret: 'sk-leak',
    } as unknown as RollupReading)

    const out = await tool.execute({}, {})

    expect('price' in out).toBe(false)
    expect('costUsd' in out).toBe(false)
    expect(JSON.stringify(out)).not.toContain('sk-leak')
  })

  it('#7b 输出只含 schema 声明的键', async () => {
    const { tool } = setup(reading({ reasoningRatio: 0.5 }))

    const out = await tool.execute({}, {})

    expect(Object.keys(out).sort()).toEqual(
      [
        'asOf',
        'buckets',
        'coverage',
        'mode',
        'reasoningRatio',
        'scope',
        'seqFrom',
        'seqTo',
        'sessionId',
        'steps',
        'turns',
      ].sort(),
    )
  })

  it('asOf 是 number（epoch ms），不是 ISO 串', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})

    expect(typeof out.asOf).toBe('number')
    expect(out.asOf).toBe(T0)
  })

  it('render：单行 JSON 文本', async () => {
    const { tool } = setup(reading())

    const out = await tool.execute({}, {})
    const rendered = tool.output.render({}, out)

    expect(rendered).toHaveLength(1)
    expect(rendered[0]?.type).toBe('text')
    expect(JSON.parse(rendered[0]?.text ?? '') as Record<string, unknown>).toMatchObject({ sessionId: 'sess-1' })
  })

  it('output.schema 的每个 object 节点都显式声明 additionalProperties', () => {
    const { tool } = setup(reading())
    const offenders: string[] = []

    const walk = (node: unknown, path: string): void => {
      if (node === null || typeof node !== 'object') return
      const record = node as Record<string, unknown>
      if (record.type === 'object' && typeof record.additionalProperties !== 'boolean') offenders.push(path)
      for (const [key, value] of Object.entries(record)) {
        if (key === 'properties' && value !== null && typeof value === 'object') {
          for (const [prop, sub] of Object.entries(value as Record<string, unknown>)) walk(sub, `${path}.${prop}`)
        }
        if (key === 'items') walk(value, `${path}[]`)
      }
    }
    walk(tool.output.schema, 'root')

    expect(offenders).toEqual([])
  })

  it('subagents 节点只允许 count / buckets / coverage 三键（additionalProperties:false）', () => {
    const { tool } = setup(reading())
    const props = (tool.output.schema.properties ?? {}) as Record<
      string,
      { additionalProperties?: boolean; properties?: Record<string, unknown> }
    >
    const subagents = props.subagents

    expect(subagents?.additionalProperties).toBe(false)
    expect(Object.keys(subagents?.properties ?? {}).sort()).toEqual(['buckets', 'count', 'coverage'])
  })
})
