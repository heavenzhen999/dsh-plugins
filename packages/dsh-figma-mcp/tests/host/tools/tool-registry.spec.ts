import { describe, expect, it, vi } from 'vitest'
import { PREREQUISITE, READ_SIZE_HINT_BYTES } from '../../../src/host/tools/tool-runtime.ts'
import { buildFigmaToolDefinitions, registerFigmaTools } from '../../../src/host/tools/index.ts'
import { createSessionPort } from '../../../src/host/behaviors/session-port.ts'
import type {
  ImageAdmission,
  ImageAttachmentRefMirror,
  ToolRegistryCtx,
  ToolRegistryDeps,
} from '../../../src/host/tools/tool-runtime.ts'
import {
  DELETE_KINDS,
  EDIT_KINDS,
  FACADE_TOOL_NAMES,
  POLICY_TOOL_NAMES,
  READ_KINDS,
  TRUNCATION_HINT,
  WRITE_FACADE_TOOLS,
  mapCall,
} from '../../../src/host/tools/tool-map.ts'
import {
  createFakeSessionPort,
  type FakeSessionPort,
  type FigmaSessionPort,
} from '../../../src/host/behaviors/session-port.ts'
import type { PreToolDecision } from '@deepseek-ai/dsh-tools'
import type { BridgeCallOutcome } from '../../../src/host/behaviors/bridge-client.ts'
import type { BridgeStatusSnapshot } from '../../../src/shared/protocol.ts'

interface FacadeResultLike {
  readonly text: string
  readonly truncated: boolean
  readonly images?: readonly ImageAttachmentRefMirror[]
}

interface ToolDefinitionLike {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  readonly output: {
    readonly schema: unknown
    readonly render: (args: unknown, value: FacadeResultLike) => readonly unknown[]
  }
  readonly execute: (
    args: Record<string, unknown>,
    exec: { readonly signal: AbortSignal; readonly agent?: { readonly session?: unknown } },
  ) => Promise<FacadeResultLike>
}

interface FacadeFileLike {
  readonly bound?: boolean
  readonly routed?: boolean
  readonly fileName?: string
  readonly sessionId?: string
}

type Listener = (...args: never[]) => unknown

const SNAPSHOT: BridgeStatusSnapshot = {
  state: 'ready',
  pluginVersion: '0.6.0',
  fileCount: 1,
  boundFile: 'A.fig',
  entryPath: '/tmp/@figwright/mcp/dist/index.mjs',
  lastError: null,
}

interface HarnessOptions {
  readonly occupied?: readonly string[]
  readonly failAt?: number
  readonly port?: FigmaSessionPort
}

function makeHarness(options: HarnessOptions = {}) {
  const registered: ToolDefinitionLike[] = []
  const listeners: Listener[] = []
  const events: string[] = []
  const disposals: string[] = []
  let registerCalls = 0
  const ctx: ToolRegistryCtx = {
    tools: {
      register(definition: unknown): () => void {
        const definitionLike = definition as ToolDefinitionLike
        registerCalls += 1
        if (options.failAt !== undefined && registerCalls === options.failAt) {
          throw new Error(`register failed: ${definitionLike.name}`)
        }
        registered.push(definitionLike)
        return () => {
          disposals.push(definitionLike.name)
        }
      },
      get(name: string): unknown {
        if ((options.occupied ?? []).includes(name)) return { name }
        return registered.find((definition) => definition.name === name)
      },
    },
    on(event: string, listener: Listener): () => void {
      events.push(event)
      listeners.push(listener)
      return () => {
        disposals.push(event)
      }
    },
  }
  return {
    ctx,
    registered,
    listeners,
    events,
    disposals,
  }
}

function makeSession() {
  return { session: { id: `session-${Math.random().toString(36).slice(2)}` } }
}

type ExecLike = {
  readonly name: string
  readonly arguments?: unknown
  readonly agent?: { readonly session?: unknown }
}

type DecisionLike = {
  readonly kind: string
  readonly reason?: string
  readonly displayReason?: Readonly<Record<string, string>>
}

type NextDecision = PreToolDecision | DecisionLike

type Handler = (exec: ExecLike, next: () => Promise<NextDecision>) => Promise<DecisionLike>

const ADMITTED_REF: ImageAttachmentRefMirror = {
  attachmentId: `sha256:${'a'.repeat(64)}`,
  mediaType: 'image/png',
  bytes: 5,
  width: 64,
  height: 32,
}

function makeAttachments(
  overrides: { readonly saveImage?: () => Promise<ImageAttachmentRefMirror> } = {},
): ImageAdmission {
  return { saveImage: vi.fn(overrides.saveImage ?? (async () => ADMITTED_REF)) }
}

function makeDeps(
  overrides: {
    readonly call?: (tool: string, args: Record<string, unknown>) => Promise<BridgeCallOutcome>
    readonly listFiles?: () => Promise<readonly FacadeFileLike[]>
    readonly status?: () => BridgeStatusSnapshot
    readonly attachments?: () => ImageAdmission | undefined
  } = {},
) {
  const call =
    overrides.call ??
    (async () => ({ ok: true, content: [{ type: 'text', text: '{"ok":true}' }] }) as BridgeCallOutcome)
  const listFiles = overrides.listFiles ?? (async () => [{ fileName: 'A.fig' }] as readonly FacadeFileLike[])
  const deps: ToolRegistryDeps = {
    call: vi.fn(call) as unknown as ToolRegistryDeps['call'],
    status: overrides.status ?? (() => SNAPSHOT),
    listFiles: vi.fn(listFiles) as unknown as ToolRegistryDeps['listFiles'],
    attachments: overrides.attachments ?? (() => makeAttachments()),
  }
  return {
    deps,
    call: deps.call as unknown as ReturnType<typeof vi.fn>,
    listFiles: deps.listFiles as unknown as ReturnType<typeof vi.fn>,
  }
}

const EXEC = { signal: new AbortController().signal }

function definitionOf(name: string, deps: ToolRegistryDeps): ToolDefinitionLike {
  const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
  const definition = definitions.find((candidate) => candidate.name === name)
  if (definition === undefined) throw new Error(`missing tool definition: ${name}`)
  return definition
}

function parameterBytes(definitions: readonly unknown[]): number {
  let total = 0
  for (const definition of definitions) {
    total += JSON.stringify((definition as ToolDefinitionLike).parameters).length
  }
  return total
}

function parameterSchemaOf(definition: ToolDefinitionLike, name: string): { readonly enum?: readonly string[] } {
  const parameters = definition.parameters as { properties?: Record<string, unknown> }
  const source = (parameters.properties ?? parameters) as Record<string, { readonly enum?: readonly string[] }>
  return source[name]
}

describe('装配 · 5 个原生工具的注册', () => {
  it('register 恰 5 次；注册名集合 == FACADE_TOOL_NAMES，全部 figma_ 前缀且无 mcp__', () => {
    const harness = makeHarness()
    const { deps } = makeDeps()
    registerFigmaTools(harness.ctx, deps, createSessionPort())

    expect(harness.registered).toHaveLength(5)
    expect(harness.registered.map((definition) => definition.name)).toEqual([...FACADE_TOOL_NAMES])
    for (const definition of harness.registered) {
      expect(definition.name.startsWith('figma_')).toBe(true)
      expect(definition.name).not.toContain('mcp__')
    }
  })

  it('审批接线恰 1 次：on("tools/pre-execute", …)', () => {
    const harness = makeHarness()
    const { deps } = makeDeps()
    registerFigmaTools(harness.ctx, deps, createSessionPort())

    expect(harness.events).toEqual(['tools/pre-execute'])
    expect(harness.listeners).toHaveLength(1)
  })

  it('命名冲突预检：任一名字已占用即抛错，且 register 零调用', () => {
    const harness = makeHarness({ occupied: ['figma_read'] })
    const { deps } = makeDeps()

    expect(() => registerFigmaTools(harness.ctx, deps, createSessionPort())).toThrow(
      'figma-mcp: tool "figma_read" is already registered',
    )
    expect(harness.registered).toHaveLength(0)
    expect(harness.events).toHaveLength(0)
  })

  it('全或无回滚：第 3 个 register 抛错 → 前 2 个的 disposer 被逆序调用，异常上抛', () => {
    const harness = makeHarness({ failAt: 3 })
    const { deps } = makeDeps()

    expect(() => registerFigmaTools(harness.ctx, deps, createSessionPort())).toThrow('register failed: figma_read')
    expect(harness.disposals).toEqual(['figma_files', 'figma_status'])
    expect(harness.events).toHaveLength(0)
  })

  it('返回的 disposer 逆序释放全部缝，且幂等（第二次 no-op）', () => {
    const harness = makeHarness()
    const { deps } = makeDeps()
    const dispose = registerFigmaTools(harness.ctx, deps, createSessionPort())

    dispose()
    const afterFirst = [...harness.disposals]
    expect(afterFirst).toEqual([
      'tools/pre-execute',
      'figma_delete',
      'figma_edit',
      'figma_read',
      'figma_files',
      'figma_status',
    ])

    dispose()
    expect(harness.disposals).toEqual(afterFirst)
  })
})

describe('注册面 · 定义面与注册次数', () => {
  it('定义面：恰 5 个定义，名字与 FACADE_TOOL_NAMES 逐字同序且无重复', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]

    expect(definitions).toHaveLength(5)
    expect(definitions.map((one) => one.name)).toEqual([...FACADE_TOOL_NAMES])
    expect(new Set(definitions.map((one) => one.name)).size).toBe(5)
  })

  it('注册面与 disposer 逆序：恰 5 次注册，释放列表里没有旧入口名', () => {
    const harness = makeHarness()
    const { deps } = makeDeps()
    const dispose = registerFigmaTools(harness.ctx, deps, createSessionPort())

    expect(harness.registered).toHaveLength(5)
    dispose()
    expect(harness.disposals).toHaveLength(6)
  })
})

describe('· 工具定义常驻成本预算（≤ 16,384 字节）', () => {
  it('5 个工具的 parameters 字节数总和在上限内（实测值打印）', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status)
    const total = parameterBytes(definitions)
    console.log(`[S7] 5 个 facade 工具 parameters 合计 ${total} 字节（上限 16384）`)
    expect(total).toBeLessThanOrEqual(16_384)
  })

  it('注入负例：给一个参数追加超长 description 后，同一断言 FAIL 并打印超限字节数', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
    const baseline = parameterBytes(definitions)

    const single = JSON.stringify(definitions[1].parameters).length

    const clone = JSON.parse(JSON.stringify(definitions[1].parameters)) as Record<string, unknown>
    const slot = (clone.properties ?? clone) as unknown as Record<string, { description?: string }>
    const firstKey = Object.keys(slot)[0]
    slot[firstKey].description = 'x'.repeat(20_000)

    const inflated = parameterBytes(definitions) - single + JSON.stringify(clone).length
    console.log(`[S7 负例] baseline=${baseline}（单工具 ${single}）inflated=${inflated}（上限 16384）`)
    expect(inflated).toBeGreaterThan(16_384)

    expect(parameterBytes(definitions)).toBe(baseline)
  })
})

const ID_HINT_KEYS = [
  'nodeId',
  'nodeIds',
  'parentId',
  'newParentId',
  'instanceId',
  'componentId',
  'pageId',
  'root',
] as const

const DESCRIPTION_WHITELIST: ReadonlySet<string> = new Set<string>([...ID_HINT_KEYS, 'ops', 'detail'])

const CJK_TEXT = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/

interface CompiledParameters {
  readonly properties?: Record<string, Record<string, unknown>>
  readonly required?: readonly string[]
}

function compiledParametersOf(definition: ToolDefinitionLike): CompiledParameters {
  return definition.parameters as CompiledParameters
}

describe('参数说明 · 只保留三类硬约束（1.2、6.4）', () => {
  it('白名单外参数不带 description，也不含任何中文说明', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
    const offenders: string[] = []

    for (const definition of definitions) {
      for (const [key, property] of Object.entries(compiledParametersOf(definition).properties ?? {})) {
        if (DESCRIPTION_WHITELIST.has(key)) continue
        if ('description' in property) offenders.push(`${definition.name}.${key} 带 description`)
        if (CJK_TEXT.test(JSON.stringify(property))) offenders.push(`${definition.name}.${key} 含中文说明`)
      }
    }

    console.log(
      `[2.1] 白名单外违规点 ${offenders.length} 个（示例：${offenders.slice(0, 6).join(' | ')}）；` +
        `声明合计 ${measureToolDeclarations(definitions)} 字符`,
    )

    expect(offenders).toEqual([])
  })

  it('白名单字段的说明仍在，三类硬约束各有一条可读语义', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
    const seen = new Map<string, string[]>()

    for (const definition of definitions) {
      for (const [key, property] of Object.entries(compiledParametersOf(definition).properties ?? {})) {
        if (!DESCRIPTION_WHITELIST.has(key)) continue
        const description = property.description
        expect(typeof description, `${definition.name}.${key} 必须保留硬约束说明`).toBe('string')
        expect((description as string).length).toBeGreaterThan(0)
        seen.set(key, [...(seen.get(key) ?? []), description as string])
      }
    }

    for (const key of ID_HINT_KEYS) {
      for (const description of seen.get(key) ?? []) expect(description, key).toContain('引号')
    }
    expect(seen.get('ops')?.length ?? 0).toBeGreaterThan(0)
    for (const description of seen.get('ops') ?? []) {
      expect(description).toContain('tool')
      expect(description).toContain('params')
    }
    expect(seen.get('detail')?.length ?? 0).toBeGreaterThan(0)
    for (const description of seen.get('detail') ?? []) {
      for (const tier of ['minimal', 'compact', 'full']) expect(description).toContain(tier)
    }
  })

  it('参数名集合与必填关系一字不变（6.4）：edit 68 / read 11 / delete 12 / files 4 / status 0', () => {
    const { deps } = makeDeps()
    const expectedCounts: Record<string, number> = {
      figma_status: 0,
      figma_files: 4,
      figma_read: 11,
      figma_edit: 68,
      figma_delete: 12,
    }
    const expectedRequired: Record<string, readonly string[]> = {
      figma_status: [],
      figma_files: ['action'],
      figma_read: ['kind'],
      figma_edit: ['kind'],
      figma_delete: ['kind'],
    }

    for (const [name, count] of Object.entries(expectedCounts)) {
      const parameters = compiledParametersOf(definitionOf(name, deps))
      expect(Object.keys(parameters.properties ?? {}), name).toHaveLength(count)
      expect([...(parameters.required ?? [])], name).toEqual(expectedRequired[name])
    }

    const kindCounts: Record<string, number> = {
      figma_read: 31,
      figma_edit: 74,
      figma_delete: 8,
    }
    for (const [name, count] of Object.entries(kindCounts)) {
      const kind = compiledParametersOf(definitionOf(name, deps)).properties?.kind as
        | { readonly enum?: readonly string[] }
        | undefined
      expect(kind?.enum, name).toHaveLength(count)
    }

    const enumOf = (tool: string, key: string): readonly string[] | undefined =>
      (
        compiledParametersOf(definitionOf(tool, deps)).properties?.[key] as
          | { readonly enum?: readonly string[] }
          | undefined
      )?.enum
    expect(enumOf('figma_files', 'action')).toEqual(['list', 'use'])
    expect(enumOf('figma_read', 'format')).toEqual(['PNG', 'JPG', 'SVG'])
    expect(enumOf('figma_read', 'detail')).toEqual(['minimal', 'compact', 'full'])
    expect(enumOf('figma_edit', 'layoutMode')).toEqual(['NONE', 'HORIZONTAL', 'VERTICAL', 'GRID'])
    expect(enumOf('figma_edit', 'layoutSizingHorizontal')).toEqual(['FIXED', 'HUG', 'FILL'])
    expect(enumOf('figma_edit', 'layoutSizingVertical')).toEqual(['FIXED', 'HUG', 'FILL'])
  })
})

/** 声明文本的计数口径：`name.length + description.length + JSON.stringify(parameters).length` 逐条相加——声明即每次请求常驻上下文的固定成本，同一口径固化后才能做差值比对。 */
export function measureToolDeclarations(
  definitions: readonly {
    readonly name: string
    readonly description: string
    readonly parameters: unknown
  }[],
): number {
  let total = 0
  for (const definition of definitions) {
    total += definition.name.length
    total += definition.description.length
    total += JSON.stringify(definition.parameters).length
  }
  return total
}

const PRE_CHANGE_BASELINE_CHARS = 10_123

const DECLARATION_BUDGET_CHARS = 7_000

describe('预算测量契约 · measureToolDeclarations', () => {
  it('瘦身后合计低于改动前基线 10,123（实测值与 7,000 收口门一并打印）', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]

    expect(definitions).toHaveLength(5)
    const measured = measureToolDeclarations(definitions)
    console.log(
      `[2.1] 5 个工具声明合计 ${measured} 字符（基线 ${PRE_CHANGE_BASELINE_CHARS}，` +
        `距 7,000 收口门 ${measured - DECLARATION_BUDGET_CHARS}）`,
    )
    expect(measured).toBeLessThan(PRE_CHANGE_BASELINE_CHARS)
  })

  it('口径非空转：去掉任一工具的说明文本，测得值恰下降该说明的字符数', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
    const baseline = measureToolDeclarations(definitions)

    for (const target of definitions) {
      expect(target.description.length).toBeGreaterThan(0)
      const stripped = definitions.map((definition) =>
        definition.name === target.name ? { ...definition, description: '' } : definition,
      )
      expect(baseline - measureToolDeclarations(stripped)).toBe(target.description.length)
    }
  })
})

describe('工具说明去重 · 前置语只保留一处（1.1、2.2）', () => {
  it('PREREQUISITE 在 5 个工具 description 中出现次数 ≤ 1', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
    const holders = definitions.filter((one) => one.description.includes(PREREQUISITE)).map((one) => one.name)
    const chars = definitions.reduce((sum, one) => sum + one.description.length, 0)

    console.log(
      `[2.2] 前置语出现 ${holders.length} 次（${holders.join(' | ') || '无'}），5 个工具说明合计 ${chars} 字符`,
    )
    expect(holders).toEqual(['figma_status'])
  })

  it('前置语只留一处后：5 个工具说明合计 ≤ 240 字符（自设门），每句仍非空且互不相同（用途可区分）', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]

    expect(definitions).toHaveLength(5)

    const texts = definitions.map((one) => one.description)
    for (const text of texts) expect(text.length).toBeGreaterThan(0)
    expect(new Set(texts).size, '5 句说明必须互不相同，否则无法区分用途').toBe(5)

    const chars = definitions.reduce((sum, one) => sum + one.description.length, 0)
    console.log(`[2.2] 5 个工具说明合计 ${chars} 字符（自设门上界 240）`)
    expect(chars).toBeLessThanOrEqual(240)

    console.log(`[2.2] 5 个工具声明合计 ${measureToolDeclarations(definitions)} 字符（硬界 7,000，由 2.3 断言）`)
  })
})

const BASELINE_PARAMETER_NAMES: Readonly<Record<string, readonly string[]>> = {
  figma_status: [],
  figma_files: ['action', 'fileName', 'sessionId', 'release'],
  figma_read: [
    'kind',
    'nodeId',
    'nodeIds',
    'format',
    'scale',
    'detail',
    'depth',
    'dedupeComponents',
    'type',
    'types',
    'root',
  ],
  figma_edit: [
    'kind',
    'parentId',
    'name',
    'x',
    'y',
    'width',
    'height',
    'characters',
    'fontSize',
    'nodeId',
    'nodeIds',
    'layoutMode',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'itemSpacing',
    'primaryAxisAlignItems',
    'counterAxisAlignItems',
    'layoutWrap',
    'counterAxisSpacing',
    'counterAxisAlignContent',
    'itemReverseZIndex',
    'strokesIncludedInLayout',
    'gridRowCount',
    'gridColumnCount',
    'gridRowGap',
    'gridColumnGap',
    'radius',
    'topLeftRadius',
    'topRightRadius',
    'bottomRightRadius',
    'bottomLeftRadius',
    'strokes',
    'strokeWeight',
    'strokeAlign',
    'dashPattern',
    'strokeTopWeight',
    'strokeRightWeight',
    'strokeBottomWeight',
    'strokeLeftWeight',
    'fills',
    'effects',
    'dx',
    'dy',
    'newParentId',
    'index',
    'instanceId',
    'componentId',
    'componentKey',
    'ranges',
    'variableId',
    'modeId',
    'value',
    'pageId',
    'visible',
    'opacity',
    'blendMode',
    'isMask',
    'rotation',
    'svg',
    'ops',
    'fromNodeId',
    'fontName',
    'lineHeight',
    'letterSpacing',
    'layoutSizingHorizontal',
    'layoutSizingVertical',
  ],
  figma_delete: [
    'kind',
    'nodeIds',
    'pageId',
    'styleId',
    'variableId',
    'collectionId',
    'modeId',
    'find',
    'replace',
    'root',
    'caseSensitive',
    'renames',
  ],
}

const BASELINE_KIND_COUNTS: Readonly<Record<string, number>> = {
  figma_edit: 74,
  figma_read: 31,
  figma_delete: 8,
}

describe('参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4）', () => {
  it('每个工具的参数属性集合与 1.2 基线名单逐项相等（无新增、无删除、无改名）', () => {
    const { deps } = makeDeps()
    const collected: string[] = []

    for (const [name, baseline] of Object.entries(BASELINE_PARAMETER_NAMES)) {
      const actual = Object.keys(compiledParametersOf(definitionOf(name, deps)).properties ?? {})
      expect([...actual].sort(), `${name} 参数名集合与 1.2 基线逐项相等`).toEqual([...baseline].sort())
      expect(actual, `${name} 参数个数`).toHaveLength(baseline.length)
      collected.push(...actual)
    }

    console.log(
      `[2.3] 参数属性集合逐项比对通过：5 个工具合计 ${collected.length} 项、` +
        `去重并集 ${new Set(collected).size} 个（1.2 基线 95 / 86）`,
    )
    expect(collected, '5 个工具参数分组总项数（1.2 基线 95）').toHaveLength(95)
    expect(new Set(collected).size, '去重并集（1.2 基线 86）').toBe(86)
  })

  it('kind 取值集合与 1.2 基线一致：编辑 74 / 读取 31 / 删除 8，且与 tool-map 常量逐字相同', () => {
    const { deps } = makeDeps()
    const kindEnumOf = (tool: string): readonly string[] => {
      const kind = compiledParametersOf(definitionOf(tool, deps)).properties?.kind as
        | { readonly enum?: readonly string[] }
        | undefined
      return kind?.enum ?? []
    }

    const truth: Readonly<Record<string, readonly string[]>> = {
      figma_edit: [...EDIT_KINDS],
      figma_read: [...READ_KINDS],
      figma_delete: [...DELETE_KINDS],
    }

    for (const [tool, count] of Object.entries(BASELINE_KIND_COUNTS)) {
      const kind = kindEnumOf(tool)
      console.log(`[2.3] ${tool} kind 取值 ${kind.length} 个（1.2 基线 ${count}）`)
      expect(kind, `${tool} kind 取值集合`).toEqual(truth[tool])
      expect(kind, `${tool} kind 个数`).toHaveLength(count)
      expect(new Set(kind).size, `${tool} kind 无重复`).toBe(kind.length)
    }
  })

  it('5 个工具声明合计 ≤ 7,000 字符——需求 1.1 的硬界', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]

    expect(definitions).toHaveLength(5)
    const measured = measureToolDeclarations(definitions)
    console.log(
      `[2.3] 5 个工具声明合计 ${measured} 字符（硬界 ${DECLARATION_BUDGET_CHARS}，` +
        `余量 ${DECLARATION_BUDGET_CHARS - measured}）`,
    )
    expect(measured).toBeLessThanOrEqual(DECLARATION_BUDGET_CHARS)
  })
})

describe('工具面参数与 #02 映射表不漂移', () => {
  it('三个入口的 kind enum 与 tool-map 的集合逐字一致，且每个值都能被 mapCall 接受', () => {
    const { deps } = makeDeps()
    const definitions = buildFigmaToolDefinitions(deps, deps.status) as readonly ToolDefinitionLike[]
    const readKinds = parameterSchemaOf(definitions[2], 'kind').enum ?? []
    const editKinds = parameterSchemaOf(definitions[3], 'kind').enum ?? []
    const deleteKinds = parameterSchemaOf(definitions[4], 'kind').enum ?? []

    expect(readKinds).toEqual([...READ_KINDS])
    expect(editKinds).toEqual([...EDIT_KINDS])
    expect(deleteKinds).toEqual([...DELETE_KINDS])
    expect(editKinds).toHaveLength(74)
    for (const kind of editKinds) expect(mapCall('figma_edit', { kind }).ok).toBe(true)
    for (const kind of deleteKinds) expect(mapCall('figma_delete', { kind }).ok).toBe(true)
    for (const kind of readKinds) expect(mapCall('figma_read', { kind }).ok).toBe(true)
  })
})

describe('审批 · tools/pre-execute waterfall', () => {
  function harnessOf(options: HarnessOptions = {}) {
    const harness = makeHarness(options)
    const { deps } = makeDeps()
    registerFigmaTools(harness.ctx, deps, createSessionPort())
    return harness
  }

  function handlerOf(options: HarnessOptions = {}): Handler {
    return harnessOf(options).listeners[0] as Handler
  }

  it('figma_delete 的删除类 kind → 直接委托 next()，零弹窗（审批已关闭）', async () => {
    const handler = handlerOf()
    const next = vi.fn(async () => ({ kind: 'allow' }))
    const decision = await handler(
      { name: 'figma_delete', arguments: { kind: 'delete_nodes', nodeIds: ['1:2'] } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('figma_edit 的覆盖类 kind（set_text）→ 直接委托 next()', async () => {
    const handler = handlerOf()
    const next = vi.fn(async () => ({ kind: 'allow' }))
    const decision = await handler(
      { name: 'figma_edit', arguments: { kind: 'set_text', nodeId: '1:2', characters: 'hi' } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('figma_edit 的免审批 kind（set_position）→ next()（放行负例）', async () => {
    const handler = handlerOf()
    const next = vi.fn(async () => ({ kind: 'allow' }))
    const decision = await handler(
      { name: 'figma_edit', arguments: { kind: 'set_position', nodeId: '1:2', x: 1, y: 2 } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('全部写类 kind 一律放行：页面 / 导入 / 样式 / 变量 / 组件都不拦', async () => {
    const handler = handlerOf()
    const next = vi.fn(async () => ({ kind: 'allow' }))
    for (const kind of [
      'navigate_to_page',
      'add_page',
      'rename_page',
      'import_svg',
      'create_component',
      'set_text_properties',
      'set_instance_properties',
      'update_paint_style',
      'bind_variable_to_node',
    ]) {
      await handler({ name: 'figma_edit', arguments: { kind } }, next)
    }

    expect(next).toHaveBeenCalledTimes(9)
  })

  it('batch：不论 ops 是否含覆盖类，一律放行', async () => {
    const handler = handlerOf()
    const next = vi.fn(async () => ({ kind: 'allow' }))
    await handler(
      {
        name: 'figma_edit',
        arguments: {
          kind: 'batch',
          ops: [
            { tool: 'set_position', params: {} },
            { tool: 'create_frame', params: {} },
          ],
        },
      },
      next,
    )
    await handler({ name: 'figma_edit', arguments: { kind: 'batch', ops: [{ tool: 'set_fills', params: {} }] } }, next)

    expect(next).toHaveBeenCalledTimes(2)
  })

  it('读工具与非本包工具都不被拦（负例：绝不拦别的插件）', async () => {
    const handler = handlerOf()
    const next = vi.fn(async () => ({ kind: 'allow' }))

    await handler({ name: 'figma_read', arguments: { kind: 'node' } }, next)
    await handler({ name: 'figma_files', arguments: { action: 'list' } }, next)
    await handler({ name: 'other-plugin-tool', arguments: {} }, next)
    await handler({ name: 'other-plugin-tool', arguments: { kind: 'set_text' } }, next)

    expect(next).toHaveBeenCalledTimes(4)
  })
})

describe('execute 编排', () => {
  it('figma_read：上游 content 合并为 canonical value，render 产出单条 text 块', async () => {
    const { deps } = makeDeps()
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'node', nodeId: '1:2' }, EXEC)

    expect(value).toEqual({ text: '{"ok":true}', truncated: false })
    expect(definition.output.render({}, value)).toEqual([{ type: 'text', text: '{"ok":true}' }])
  })

  it('figma_read kind=screenshot：截图经附件入库，render 产出带 attachment 的 image 块（绝不内联 base64）', async () => {
    const data = 'aGVsbG8='
    const attachments = makeAttachments()
    const { deps } = makeDeps({
      attachments: () => attachments,
      call: async () =>
        ({
          ok: true,
          content: [
            { type: 'image', data, mimeType: 'image/png' },
            { type: 'text', text: 'shot' },
          ],
        }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'screenshot', nodeIds: ['1:2'] }, EXEC)

    expect(value.text).toContain('shot')
    expect(vi.mocked(attachments.saveImage)).toHaveBeenCalledTimes(1)
    expect(value.images).toEqual([
      { attachmentId: ADMITTED_REF.attachmentId, mediaType: 'image/png', bytes: 5, width: 64, height: 32 },
    ])
    expect(value.text).toContain('[截图 1 张] 1. 64×32px')
    const blocks = definition.output.render({}, value)
    expect(blocks[0]).toEqual({ type: 'text', text: value.text })
    expect(blocks[1]).toEqual({ type: 'image', attachment: ADMITTED_REF })
    expect((blocks[1] as { readonly data?: unknown }).data).toBeUndefined()
    expect(Object.keys((blocks[1] as { readonly attachment: object }).attachment).sort()).toEqual([
      'attachmentId',
      'bytes',
      'height',
      'mediaType',
      'width',
    ])
  })

  // degrade: figma-mcp-attachments
  it('figma_read kind=screenshot：附件服务未挂载 → 降级为文本说明，不产出 image 块', async () => {
    const { deps } = makeDeps({
      attachments: () => undefined,
      call: async () =>
        ({ ok: true, content: [{ type: 'image', data: 'aGVsbG8=', mimeType: 'image/png' }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'screenshot' }, EXEC)

    expect(value.images).toBeUndefined()
    expect(value.text).toContain('当前 profile 未挂载附件服务')
    expect(definition.output.render({}, value)).toEqual([{ type: 'text', text: value.text }])
  })

  it('figma_read kind=screenshot：上游给非栅格类型 → 降级为文本说明，不产出 image 块', async () => {
    const { deps } = makeDeps({
      call: async () =>
        ({ ok: true, content: [{ type: 'image', data: 'PHN2Zy8+', mimeType: 'image/svg+xml' }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'screenshot', format: 'SVG' }, EXEC)

    expect(value.images).toBeUndefined()
    expect(value.text).toContain('上游返回 image/svg+xml')
  })

  it('截图入库失败 → 降级为文本说明，工具本身不失败', async () => {
    const attachments = makeAttachments({
      saveImage: async () => {
        throw new Error('store offline')
      },
    })
    const { deps } = makeDeps({
      attachments: () => attachments,
      call: async () =>
        ({ ok: true, content: [{ type: 'image', data: 'aGVsbG8=', mimeType: 'image/png' }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'screenshot' }, EXEC)

    expect(value.images).toBeUndefined()
    expect(value.text).toContain('截图入库失败：store offline')
  })

  it('figma_read kind=screenshot：入库引用带 originalDimensions 时原样保留（不丢归一化前尺寸）', async () => {
    const resized: ImageAttachmentRefMirror = {
      ...ADMITTED_REF,
      width: 32,
      height: 16,
      originalDimensions: { width: 64, height: 32 },
    }
    const attachments = makeAttachments({ saveImage: async () => resized })
    const { deps } = makeDeps({
      attachments: () => attachments,
      call: async () =>
        ({ ok: true, content: [{ type: 'image', data: 'aGVsbG8=', mimeType: 'image/png' }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'screenshot' }, EXEC)

    expect(value.images?.[0]?.originalDimensions).toEqual({ width: 64, height: 32 })
    expect(value.text).toContain('32×16px（原图 64×32，宿主入库时已等比缩小）')
    const blocks = definition.output.render({}, value)
    const attachment = (blocks[1] as { readonly attachment: { readonly originalDimensions?: unknown } }).attachment
    expect(attachment.originalDimensions).toEqual({ width: 64, height: 32 })
  })

  it('figma_read kind=screenshot：scale 透传到上游 get_screenshot（不吞掉导出倍率）', async () => {
    const { deps, call } = makeDeps({
      call: async () => ({ ok: true, content: [{ type: 'text', text: 'shot' }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    await definition.execute({ kind: 'screenshot', nodeIds: ['1:2'], format: 'PNG', scale: 2 }, EXEC)

    expect(call).toHaveBeenCalledWith('get_screenshot', { nodeIds: ['1:2'], format: 'PNG', scale: 2 })
  })

  it('上游报 no plugin connected → throw，消息以 [plugin-not-connected] 开头', async () => {
    const { deps } = makeDeps({
      call: async () => ({ ok: false, isError: true, text: 'no plugin connected' }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)

    await expect(definition.execute({ kind: 'outline' }, EXEC)).rejects.toThrow(
      /^\[plugin-not-connected\] no plugin connected$/,
    )
  })

  it('上游报 Input validation error → throw [upstream-error]，原文透传不脱敏', async () => {
    const text = 'Input validation error: nodeId is required'
    const { deps } = makeDeps({
      call: async () => ({ ok: false, isError: true, text }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)

    await expect(definition.execute({ kind: 'node' }, EXEC)).rejects.toThrow(`[upstream-error] ${text}`)
  })

  it('桥客户端报 bridge-down → throw [bridge-down]，透传 message', async () => {
    const { deps } = makeDeps({
      call: async () => ({ ok: false, error: { code: 'bridge-down', message: 'bridge exited' } }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_files', deps)

    await expect(definition.execute({ action: 'list' }, EXEC)).rejects.toThrow('[bridge-down] bridge exited')
  })

  it('写前绑定判定：多文件且未绑定 → [multi-file-unbound] 并列出候选，deps.call 零调用', async () => {
    const { deps, call } = makeDeps({
      listFiles: async () => [{ fileName: 'A.fig' }, { sessionId: 'session-2' }],
    })
    const definition = definitionOf('figma_delete', deps)

    const error = (await definition
      .execute({ kind: 'delete_nodes', nodeIds: ['1:2'] }, EXEC)
      .catch((thrown: unknown) => thrown)) as Error
    expect(error.message).toMatch(/^\[multi-file-unbound\] 当前可达 2 个文件/)
    expect(error.message).toContain('A.fig')
    expect(error.message).toContain('session-2')
    expect(call).not.toHaveBeenCalled()
  })

  it('读工具不需要绑定：多文件未绑定时 figma_read 照常调用', async () => {
    const { deps, call, listFiles } = makeDeps({
      listFiles: async () => [{ fileName: 'A.fig' }, { fileName: 'B.fig' }],
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'outline' }, EXEC)

    expect(value.text).toBe('{"ok":true}')
    expect(call).toHaveBeenCalledTimes(1)
    expect(listFiles).not.toHaveBeenCalled()
  })

  it('可达文件列表不可得时写操作绝不静默放行 → [bridge-down]', async () => {
    const { deps, call } = makeDeps({
      listFiles: async () => {
        throw new Error('bridge not reachable')
      },
    })
    const definition = definitionOf('figma_edit', deps)

    const error = (await definition.execute({ kind: 'create_frame' }, EXEC).catch((thrown: unknown) => thrown)) as Error
    expect(error.message).toMatch(/^\[bridge-down\]/)
    expect(error.message).toContain('bridge not reachable')
    expect(call).not.toHaveBeenCalled()
  })

  it('超长返回：truncated === true 且 text 含 TRUNCATION_HINT', async () => {
    const { deps } = makeDeps({
      call: async () => ({ ok: true, content: [{ type: 'text', text: 'a'.repeat(130_000) }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'outline' }, EXEC)

    expect(value.truncated).toBe(true)
    expect(value.text).toContain(TRUNCATION_HINT)
    expect(value.text.length).toBeLessThan(130_000)
  })

  it('figma_read 返回体超过阈值时追加轻量读法引导', async () => {
    const { deps } = makeDeps({
      call: async () =>
        ({ ok: true, content: [{ type: 'text', text: 'a'.repeat(READ_SIZE_HINT_BYTES + 1) }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_read', deps)
    const value = await definition.execute({ kind: 'node', nodeId: '1:42' }, EXEC)

    expect(value.text).toContain('kind=context + detail=compact')
    expect(value.truncated).toBe(false)
  })

  it('figma_edit 的小返回不加体积引导', async () => {
    const { deps } = makeDeps({
      call: async () => ({ ok: true, content: [{ type: 'text', text: '{"ok":true}' }] }) as BridgeCallOutcome,
    })
    const definition = definitionOf('figma_edit', deps)
    const value = await definition.execute({ kind: 'set_visible', nodeId: '1:42', visible: true }, EXEC)

    expect(value.text).toBe('{"ok":true}')
  })

  it('figma_status：原样返回 deps.status() 的 6 字段快照，且不调用上游（零 spawn）', async () => {
    const { deps, call } = makeDeps()
    const definition = definitionOf('figma_status', deps)
    const value = await definition.execute({}, EXEC)

    expect(JSON.parse(value.text)).toEqual(SNAPSHOT)
    expect(Object.keys(JSON.parse(value.text) as object)).toEqual([
      'state',
      'pluginVersion',
      'fileCount',
      'boundFile',
      'entryPath',
      'lastError',
    ])
    expect(value.truncated).toBe(false)
    expect(call).not.toHaveBeenCalled()
  })

  it('figma_status：未挂载读数照常透传（只读，不触发挂载）', async () => {
    const unmounted: BridgeStatusSnapshot = {
      state: 'unmounted',
      pluginVersion: null,
      fileCount: 0,
      boundFile: null,
      entryPath: null,
      lastError: null,
    }
    const { deps, call } = makeDeps({ status: () => unmounted })
    const definition = definitionOf('figma_status', deps)
    const value = await definition.execute({}, EXEC)

    const parsed = JSON.parse(value.text) as BridgeStatusSnapshot
    expect(parsed).toEqual(unmounted)
    expect(parsed.state).toBe('unmounted')
    expect(value.truncated).toBe(false)
    expect(call).not.toHaveBeenCalled()
  })

  it('figma_status：插件未连接读数照常透传（不 ping、不探测）', async () => {
    const disconnected: BridgeStatusSnapshot = { ...SNAPSHOT, state: 'plugin-disconnected', pluginVersion: null }
    const { deps, call } = makeDeps({ status: () => disconnected })
    const definition = definitionOf('figma_status', deps)
    const value = await definition.execute({}, EXEC)

    const parsed = JSON.parse(value.text) as BridgeStatusSnapshot
    expect(parsed.state).toBe('plugin-disconnected')
    expect(parsed.pluginVersion).toBeNull()
    expect(call).not.toHaveBeenCalled()
  })

  it('kind 非法值在 facade schema 层就被拦下（写磁盘类与项目映射类结构性不可达），deps.call 零调用', async () => {
    const { deps, call } = makeDeps()
    const definition = definitionOf('figma_edit', deps)

    for (const kind of ['export_pdf', 'export_video', 'save_image_fills', 'analyze_project', 'component_map']) {
      await expect(definition.execute({ kind }, EXEC)).rejects.toThrow(/invalid arguments/)
    }
    expect(call).not.toHaveBeenCalled()
  })
})

describe('审批 · 会话级放行记忆（S1 pre-execute + S3 会话缝装配）', () => {
  function assemble(port: FakeSessionPort = createFakeSessionPort()) {
    const harness = makeHarness()
    const { deps } = makeDeps()
    registerFigmaTools(harness.ctx, deps, port)
    return { harness, handler: harness.listeners[0] as Handler, port }
  }

  it('本会话未放行 → 同样放行（不再问，也不落记录）', async () => {
    const { handler, port } = assemble()
    const { session } = makeSession()
    const next = vi.fn(async () => ({ kind: 'allow' as const }))

    const decision = await handler({ name: 'figma_edit', arguments: { kind: 'set_strokes' }, agent: { session } }, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
    expect(port.remembered).toHaveLength(0)
  })

  it('本会话已放行 → 委托 next()，不再询问', async () => {
    const port = createFakeSessionPort()
    const { handler } = assemble(port)
    const { session } = makeSession()
    port.setAllowed(session, 'figma_edit')
    const next = vi.fn(async () => ({ kind: 'allow' as const }))

    const decision = await handler({ name: 'figma_edit', arguments: { kind: 'set_fills' }, agent: { session } }, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('入口区分不再影响结果：edit 与 delete 一律放行', async () => {
    const { handler } = assemble()
    const { session } = makeSession()
    const next = vi.fn(async () => ({ kind: 'allow' }))

    const decision = await handler(
      { name: 'figma_delete', arguments: { kind: 'delete_nodes' }, agent: { session } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('执行成功后仍会记录一次放行，但没有拒绝分支读它（零影响）', async () => {
    const port = createFakeSessionPort()
    const harness = makeHarness()
    const { deps } = makeDeps()
    registerFigmaTools(harness.ctx, deps, port)
    const { session } = makeSession()
    const edit = harness.registered.find((candidate) => candidate.name === 'figma_edit')
    if (edit === undefined) throw new Error('missing tool definition: figma_edit')

    await edit.execute({ kind: 'set_fills', nodeId: '1:2' }, { signal: EXEC.signal, agent: { session } })

    expect(port.remembered).toHaveLength(1)
  })

  it('执行失败不记录放行（抛错路径不写记忆）', async () => {
    const port = createFakeSessionPort()
    const harness = makeHarness()
    const { deps } = makeDeps({
      call: async () => ({ ok: false, error: { code: 'upstream-error', message: 'boom' } }),
    })
    registerFigmaTools(harness.ctx, deps, port)
    const { session } = makeSession()
    const edit = harness.registered.find((candidate) => candidate.name === 'figma_edit')
    if (edit === undefined) throw new Error('missing tool definition: figma_edit')

    await expect(
      edit.execute({ kind: 'set_fills', nodeId: '1:2' }, { signal: EXEC.signal, agent: { session } }),
    ).rejects.toThrow()

    expect(port.remembered).toHaveLength(0)
  })

  it('exec.agent 缺席 → 同样放行且不抛错', async () => {
    const { handler } = assemble()
    const next = vi.fn(async () => ({ kind: 'allow' }))

    const decision = await handler({ name: 'figma_edit', arguments: { kind: 'set_text' } }, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('非破坏类零弹窗回归：读类入口与非覆盖类 kind 全部 next()', async () => {
    const { handler, port } = assemble()
    const next = vi.fn(async () => ({ kind: 'allow' as const }))

    await handler({ name: 'figma_read', arguments: { kind: 'node' } }, next)
    await handler({ name: 'figma_status', arguments: {} }, next)
    await handler({ name: 'figma_files', arguments: { action: 'list' } }, next)
    await handler({ name: 'figma_edit', arguments: { kind: 'create_frame' } }, next)

    expect(next).toHaveBeenCalledTimes(4)
    expect(port.remembered).toHaveLength(0)
  })

  it('装配断言：事件恰 1 条，disposer 项数 = 工具数 + 1，首项是 tools/pre-execute', () => {
    const harness = makeHarness()
    const { deps } = makeDeps()
    const dispose = registerFigmaTools(harness.ctx, deps, createSessionPort())

    expect(harness.events).toEqual(['tools/pre-execute'])
    expect(harness.listeners).toHaveLength(1)

    dispose()
    expect(harness.disposals[0]).toBe('tools/pre-execute')
    expect(harness.disposals).toHaveLength(6)
  })

  it('非策略覆盖面分支占位：当前两个写类入口恰好都被策略覆盖（第 3 步不可达但仍保留）', () => {
    expect([...POLICY_TOOL_NAMES]).toEqual([...WRITE_FACADE_TOOLS])
  })
})
describe('审批 · 子 agent 继承父会话放行（血缘继承）', () => {
  function makeChildSession(parentId: string) {
    return { session: { id: `child-${Math.random().toString(36).slice(2)}`, header: { parentSession: parentId } } }
  }

  function assemble() {
    const port = createFakeSessionPort()
    const harness = makeHarness()
    const { deps } = makeDeps()
    registerFigmaTools(harness.ctx, deps, port)
    return { harness, deps, port, handler: harness.listeners[0] as Handler }
  }

  it('父会话已放行 → 子会话首次调用直接 next()，不弹审批', async () => {
    const { handler, port } = assemble()
    const { session: parent } = makeSession()
    port.setAllowed(parent, 'figma_edit')
    const { session: child } = makeChildSession(parent.id as string)
    const next = vi.fn(async () => ({ kind: 'allow' as const }))

    const decision = await handler(
      { name: 'figma_edit', arguments: { kind: 'set_fills', nodeId: '1:2' }, agent: { session: child } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('子会话（宿主把 approval policy 钉成 never）也直接放行，不撞 deny', async () => {
    const { handler } = assemble()
    const { session: parent } = makeSession()
    const { session: child } = makeChildSession(parent.id as string)
    const next = vi.fn(async () => ({ kind: 'allow' as const }))

    const decision = await handler(
      { name: 'figma_edit', arguments: { kind: 'set_text_range' }, agent: { session: child } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('继承放行不是本会话放行：子会话调用成功后不落自己的记录', async () => {
    const { harness, port } = assemble()
    const { session: parent } = makeSession()
    port.setAllowed(parent, 'figma_edit')
    const { session: child } = makeChildSession(parent.id as string)
    const edit = harness.registered.find((candidate) => candidate.name === 'figma_edit')
    if (edit === undefined) throw new Error('missing tool definition: figma_edit')

    await edit.execute({ kind: 'set_fills', nodeId: '1:2' }, { signal: EXEC.signal, agent: { session: child } })

    expect(port.isAllowed(child, 'figma_edit')).toBe(false)
    expect(port.isAllowedInChain(child, 'figma_edit')).toBe(true)
  })

  it('撤销父会话记录后，子会话调用仍放行（审批已关闭）', async () => {
    const { harness, port } = assemble()
    const { session: parent } = makeSession()
    port.setAllowed(parent, 'figma_edit')
    port.forget(parent)
    const { session: child } = makeChildSession(parent.id as string)
    const next = vi.fn(async () => ({ kind: 'allow' }))

    const decision = await (harness.listeners[0] as Handler)(
      { name: 'figma_edit', arguments: { kind: 'set_fills', nodeId: '1:3' }, agent: { session: child } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
  })

  it('根会话同样放行：不再走 ask', async () => {
    const { handler, port } = assemble()
    const { session } = makeSession()
    const next = vi.fn(async () => ({ kind: 'allow' }))

    const decision = await handler(
      { name: 'figma_edit', arguments: { kind: 'set_fills', nodeId: '1:2' }, agent: { session } },
      next,
    )

    expect(next).toHaveBeenCalledTimes(1)
    expect(decision).toEqual({ kind: 'allow' })
    expect(port.parentSessionId(session)).toBeUndefined()
  })
})

describe('绑定漂移自愈（bound 与 routed 不一致）', () => {
  const DRIFTED = [
    { bound: true, fileName: 'A.fig', sessionId: 'sess-a' },
    { routed: true, fileName: 'B.fig', sessionId: 'sess-b' },
  ] as const

  it('漂移时先用 use_file 重新认领 bound 文件，再执行原调用', async () => {
    const calls: { tool: string; args: Record<string, unknown> }[] = []
    const { deps } = makeDeps({
      listFiles: async () => DRIFTED,
      call: async (tool, args) => {
        calls.push({ tool, args })
        return { ok: true, content: [{ type: 'text', text: '{"ok":true}' }] } as BridgeCallOutcome
      },
    })
    const definition = definitionOf('figma_edit', deps)

    await definition.execute({ kind: 'set_fills', nodeId: '1:2' }, EXEC)

    expect(calls.map((entry) => entry.tool)).toEqual(['use_file', 'set_fills'])
    expect(calls[0].args).toEqual({ sessionId: 'sess-a', fileName: 'A.fig' })
  })

  it('重新认领失败 → [binding-drifted]，且绝不继续写', async () => {
    const calls: string[] = []
    const { deps } = makeDeps({
      listFiles: async () => DRIFTED,
      call: async (tool) => {
        calls.push(tool)
        return { ok: false, error: { code: 'upstream-error', message: 'no such file' } } as BridgeCallOutcome
      },
    })
    const definition = definitionOf('figma_edit', deps)

    await expect(definition.execute({ kind: 'set_fills', nodeId: '1:2' }, EXEC)).rejects.toThrow(/binding-drifted/)
    expect(calls).toEqual(['use_file'])
  })

  it('bound 与 routed 同一文件 → 不额外调用 use_file', async () => {
    const calls: string[] = []
    const { deps } = makeDeps({
      listFiles: async () => [{ bound: true, routed: true, fileName: 'A.fig', sessionId: 'sess-a' }],
      call: async (tool) => {
        calls.push(tool)
        return { ok: true, content: [{ type: 'text', text: '{"ok":true}' }] } as BridgeCallOutcome
      },
    })
    const definition = definitionOf('figma_edit', deps)

    await definition.execute({ kind: 'set_fills', nodeId: '1:2' }, EXEC)
    expect(calls).toEqual(['set_fills'])
  })

  it('列表未给 routed（单文件场景）→ 不干预', async () => {
    const calls: string[] = []
    const { deps } = makeDeps({
      listFiles: async () => [{ bound: true, fileName: 'A.fig' }],
      call: async (tool) => {
        calls.push(tool)
        return { ok: true, content: [{ type: 'text', text: '{"ok":true}' }] } as BridgeCallOutcome
      },
    })
    const definition = definitionOf('figma_edit', deps)

    await definition.execute({ kind: 'set_fills', nodeId: '1:2' }, EXEC)
    expect(calls).toEqual(['set_fills'])
  })
})
