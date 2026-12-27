/**
 * facade → 上游工具映射与写护栏（`packages/dsh-figma-mcp/src/host/tools/tool-map.ts`）测试：零 IO、零 ctx，被测件是纯函数，两张映射表逐行参数化、负例逐条覆盖。
 *
 * @module dsh-figma-mcp/tests/host/tools/tool-map
 */
import { describe, expect, it } from 'vitest'
import {
  BATCH_OPS_LIMIT,
  DELETE_KINDS,
  EDIT_KINDS,
  FACADE_TOOL_NAMES,
  OVERWRITE_EDIT_KINDS,
  POLICY_TOOL_NAMES,
  READ_KINDS,
  RETURN_LIMIT_BYTES,
  TRUNCATION_HINT,
  WRITE_FACADE_TOOLS,
  isDestructive,
  isMultiFileUnbound,
  mapCall,
  trimContent,
  type FacadeToolName,
  type PolicyToolName,
  type UpstreamCall,
} from '../../../src/host/tools/tool-map.ts'
import { BRIDGE_ERROR_CODES, type BridgeErrorCode } from '../../../src/shared/protocol.ts'

function callsOf(tool: FacadeToolName, args: Record<string, unknown>): readonly UpstreamCall[] {
  const outcome = mapCall(tool, args)
  if (!outcome.ok) {
    throw new Error(`期望映射成功，实际失败：${outcome.errorCode} / ${outcome.message}`)
  }
  return outcome.calls
}

function errorOf(
  tool: FacadeToolName,
  args: Record<string, unknown>,
): { readonly errorCode: BridgeErrorCode; readonly message: string } {
  const outcome = mapCall(tool, args)
  if (outcome.ok) {
    throw new Error(`期望映射失败，实际成功：${JSON.stringify(outcome.calls)}`)
  }
  return outcome
}

interface FileEntryLike {
  readonly bound?: boolean
  readonly sessionId?: string
  readonly fileName?: string
}

const IMAGE_BLOCK = { type: 'image', data: 'B'.repeat(200_000), mimeType: 'image/png' } as const

const EDIT_ROWS: Array<[string, Record<string, unknown>]> = [
  ['create_frame', { parentId: '1:2', name: 'Frame', x: 1, y: 2, width: 100, height: 200 }],
  ['create_text', { characters: 'hi', parentId: '1:2', x: 3, y: 4, fontSize: 14 }],
  ['create_rectangle', { parentId: '1:2', name: 'Rect', x: 1, y: 2, width: 10, height: 20 }],
  ['create_ellipse', { parentId: '1:2', name: 'Ellipse', x: 1, y: 2, width: 10, height: 20 }],
  ['create_section', { parentId: '1:2', name: 'Section', x: 1, y: 2, width: 10, height: 20 }],
  ['set_position', { nodeId: '1:2', x: 5, y: 6 }],
  [
    'set_auto_layout',
    {
      nodeId: '1:2',
      layoutMode: 'VERTICAL',
      paddingTop: 1,
      paddingRight: 2,
      paddingBottom: 3,
      paddingLeft: 4,
      itemSpacing: 5,
      primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: 'CENTER',
      layoutWrap: 'WRAP',
      counterAxisSpacing: 6,
      counterAxisAlignContent: 'AUTO',
      itemReverseZIndex: true,
      strokesIncludedInLayout: false,
      gridRowCount: 2,
      gridColumnCount: 3,
      gridRowGap: 4,
      gridColumnGap: 5,
    },
  ],
  [
    'set_corner_radius',
    { nodeId: '1:2', radius: 8, topLeftRadius: 1, topRightRadius: 2, bottomRightRadius: 3, bottomLeftRadius: 4 },
  ],
  [
    'set_strokes',
    {
      nodeId: '1:2',
      strokes: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }],
      strokeWeight: 1,
      strokeAlign: 'INSIDE',
      dashPattern: [4, 4],
      strokeTopWeight: 1,
      strokeRightWeight: 2,
      strokeBottomWeight: 3,
      strokeLeftWeight: 4,
    },
  ],
  ['set_fills', { nodeId: '1:2', fills: [{ type: 'SOLID', color: { r: 0, g: 1, b: 0 } }] }],
  ['set_text', { nodeId: '1:2', characters: 'abc' }],
  ['set_text_range', { nodeId: '1:2', ranges: [{ start: 0, end: 3 }] }],
  ['set_effects', { nodeId: '1:2', effects: [{ type: 'DROP_SHADOW' }] }],
  ['rename_node', { nodeId: '1:2', name: 'renamed' }],
  ['move_nodes', { nodeIds: ['1:2'], dx: 1, dy: 2 }],
  ['resize_nodes', { nodeIds: ['1:2'], width: 10, height: 20 }],
  ['group_nodes', { nodeIds: ['1:2'], name: 'group' }],
  ['ungroup_nodes', { nodeIds: ['1:2'] }],
  ['reparent_nodes', { nodeIds: ['1:2'], newParentId: '1:3', index: 0 }],
  ['reorder_nodes', { nodeIds: ['1:2'], index: 1 }],
  ['clone_node', { nodeId: '1:2' }],
  ['swap_component', { instanceId: '1:2', componentId: '1:3', componentKey: 'key-1' }],
  ['set_variable_value', { variableId: 'VariableID:1', modeId: '1:0', value: '#fff' }],
]

const DELETE_ROWS: Array<[string, Record<string, unknown>]> = [
  ['delete_nodes', { nodeIds: ['1:2'] }],
  ['delete_page', { pageId: '0:1' }],
  ['delete_style', { styleId: 'S:1' }],
  ['delete_variable', { variableId: 'VariableID:1' }],
  ['delete_variable_mode', { collectionId: 'C:1', modeId: '1:0' }],
  ['delete_variable_collection', { collectionId: 'C:1' }],
  ['batch_rename_nodes', { renames: [{ nodeId: '1:2', name: 'renamed' }] }],
  ['find_replace_text', { find: 'a', replace: 'b', root: '1:2', caseSensitive: true }],
]

const SAMPLE_EDIT_KINDS = EDIT_ROWS.map((row) => row[0])

const STRUCTURAL_EDIT_KINDS = [...EDIT_KINDS].filter((kind) => !OVERWRITE_EDIT_KINDS.has(kind))

describe('常量真源', () => {
  it('FACADE_TOOL_NAMES 恰为 5 个入口（顺序即此序）', () => {
    expect(FACADE_TOOL_NAMES).toEqual(['figma_status', 'figma_files', 'figma_read', 'figma_edit', 'figma_delete'])
    expect([...FACADE_TOOL_NAMES]).toHaveLength(5)
  })

  it('WRITE_FACADE_TOOLS 恰为两个写入口', () => {
    expect(WRITE_FACADE_TOOLS).toEqual(['figma_edit', 'figma_delete'])
  })

  it('RETURN_LIMIT_BYTES 为 120000，且提示文案唯一', () => {
    expect(RETURN_LIMIT_BYTES).toBe(120_000)
    expect(TRUNCATION_HINT).toContain('已截断')
    expect(TRUNCATION_HINT).toContain('figma_read kind=node')
  })

  it('BRIDGE_ERROR_CODES 恰为四个码（顺序即此序）', () => {
    expect(BRIDGE_ERROR_CODES).toEqual(['bridge-down', 'plugin-not-connected', 'multi-file-unbound', 'upstream-error'])
  })

  it.each(['auth', 'network', 'spawn', 'timeout'])('PAT 档旧码 %s 不在工具面闭集内', (code) => {
    expect(BRIDGE_ERROR_CODES as readonly string[]).not.toContain(code)
  })
})

describe('mapCall · figma_status', () => {
  it('顺序下发 ping 与 list_files（两步结果由 03 票合并）', () => {
    expect(mapCall('figma_status', {})).toEqual({
      ok: true,
      calls: [
        { tool: 'ping', args: {} },
        { tool: 'list_files', args: {} },
      ],
    })
  })
})

describe('mapCall · figma_files', () => {
  it("action='list' → list_files", () => {
    expect(mapCall('figma_files', { action: 'list' })).toEqual({
      ok: true,
      calls: [{ tool: 'list_files', args: {} }],
    })
  })

  it("action='use' → use_file，只带已给出的 sessionId", () => {
    const calls = callsOf('figma_files', { action: 'use', sessionId: 's1' })
    expect(calls).toEqual([{ tool: 'use_file', args: { sessionId: 's1' } }])
    expect(Object.keys(calls[0].args)).toEqual(['sessionId'])
  })

  it("action='use' + release 单独给出时 args 恰为 {release:true}", () => {
    expect(callsOf('figma_files', { action: 'use', release: true })).toEqual([
      { tool: 'use_file', args: { release: true } },
    ])
  })

  it("action='use' 三个可选字段齐给时全额透传", () => {
    expect(callsOf('figma_files', { action: 'use', fileName: 'f.fig', sessionId: 's1', release: false })).toEqual([
      { tool: 'use_file', args: { fileName: 'f.fig', sessionId: 's1', release: false } },
    ])
  })

  const BAD_ACTIONS: Array<[string | undefined]> = [['delete'], [undefined]]
  it.each(BAD_ACTIONS)('action=%s → upstream-error（闭集内码）', (action) => {
    const { errorCode, message } = errorOf('figma_files', action === undefined ? {} : { action })
    expect(errorCode).toBe('upstream-error')
    expect(message).toBe('figma_files.action 必须是 "list" 或 "use"')
  })
})

describe('mapCall · figma_read', () => {
  it.each([
    ['outline', 'get_metadata'],
    ['selection', 'get_selection'],
    ['styles', 'get_styles'],
    ['variables', 'get_variable_defs'],
  ])('kind=%s → %s，args 为空', (kind, upstream) => {
    expect(callsOf('figma_read', { kind })).toEqual([{ tool: upstream, args: {} }])
  })

  it('kind=node 带 nodeId', () => {
    expect(callsOf('figma_read', { kind: 'node', nodeId: '1:42' })).toEqual([
      { tool: 'get_node', args: { nodeId: '1:42' } },
    ])
  })

  it('kind=node 缺 nodeId 时仍下发 get_node 且不带该键（参数错由上游报）', () => {
    expect(callsOf('figma_read', { kind: 'node' })).toEqual([{ tool: 'get_node', args: {} }])
  })

  it('kind=context 透传 nodeId 与 depth / detail / dedupeComponents 三个体积旋钮', () => {
    expect(
      callsOf('figma_read', {
        kind: 'context',
        nodeId: '1:42',
        depth: 3,
        detail: 'compact',
        dedupeComponents: true,
      }),
    ).toEqual([
      {
        tool: 'get_design_context',
        args: { nodeId: '1:42', depth: 3, detail: 'compact', dedupeComponents: true },
      },
    ])
  })

  it('kind=context 丢弃未声明的旋钮', () => {
    expect(callsOf('figma_read', { kind: 'context', nodeId: '1:42', nested: true })).toEqual([
      { tool: 'get_design_context', args: { nodeId: '1:42' } },
    ])
  })

  it('kind=screenshot 透传 nodeIds 与 format', () => {
    expect(callsOf('figma_read', { kind: 'screenshot', nodeIds: ['1:2'], format: 'PNG' })).toEqual([
      { tool: 'get_screenshot', args: { nodeIds: ['1:2'], format: 'PNG' } },
    ])
  })

  const BAD_KINDS: Array<[string | undefined]> = [['bogus'], [undefined]]
  it.each(BAD_KINDS)('kind=%s → upstream-error 且同时指路语义名与上游读工具名', (kind) => {
    const { errorCode, message } = errorOf('figma_read', kind === undefined ? {} : { kind })
    expect(errorCode).toBe('upstream-error')
    for (const legal of ['outline', 'node', 'selection', 'styles', 'variables', 'context', 'screenshot']) {
      expect(message).toContain(legal)
    }
    for (const upstream of ['get_pages', 'get_document', 'search_nodes']) {
      expect(message).toContain(upstream)
    }
  })

  it('兜底：kind 直接给上游读工具名 → 同名工具 + args 全额透传', () => {
    expect(callsOf('figma_read', { kind: 'get_pages' })).toEqual([{ tool: 'get_pages', args: {} }])
    expect(callsOf('figma_read', { kind: 'search_nodes', name: 'Title', type: 'FRAME' })).toEqual([
      { tool: 'search_nodes', args: { name: 'Title', type: 'FRAME' } },
    ])
  })

  it('READ_KINDS = 7 个语义名 + 24 个上游读工具名', () => {
    expect(READ_KINDS).toHaveLength(31)
    expect(READ_KINDS).toContain('outline')
    expect(READ_KINDS).toContain('get_pages')
    expect(READ_KINDS).not.toContain('save_screenshots')
    expect(READ_KINDS).not.toContain('scan_components')
  })
})

describe('mapCall · figma_edit 的参数透传样例', () => {
  it('样例表 23 行，且每行 kind 都在生产允许集合内', () => {
    expect(EDIT_ROWS).toHaveLength(23)
    for (const kind of SAMPLE_EDIT_KINDS) expect(EDIT_KINDS.has(kind)).toBe(true)
  })

  it.each(EDIT_ROWS)('kind=%s → 同名上游工具且 args 全额透传', (kind, args) => {
    const calls = callsOf('figma_edit', { kind, ...args })
    expect(calls).toHaveLength(1)
    expect(calls[0].tool).toBe(kind)
    expect(calls[0].args).toEqual(args)
    expect(Object.keys(calls[0].args)).not.toContain('kind')
  })

  const UNREACHABLE_EDITS: Array<[string, Record<string, unknown>]> = [
    ['export_pdf', { outPath: '/tmp/a.pdf' }],
    ['export_video', { nodeId: '1:2', format: 'MP4', outPath: '/tmp/a.mp4' }],
    ['save_image_fills', { nodeIds: ['1:2'], outDir: '/tmp' }],
    ['analyze_project', {}],
    ['component_map', {}],
    ['token_map', {}],
    ['use_file', { fileName: 'x.fig' }],
  ]
  it.each(UNREACHABLE_EDITS)('kind=%s 不可达 → upstream-error', (kind, extra) => {
    const { errorCode, message } = errorOf('figma_edit', { kind, ...extra })
    expect(errorCode).toBe('upstream-error')
    expect(message).toBe(`figma_edit.kind 不在允许集合：${kind}`)
  })

  const opsOf = (count: number): unknown[] =>
    Array.from({ length: count }, (_, index) => ({ tool: 'set_position', params: { nodeId: `1:${index}` } }))

  it(`batch.ops 恰为 ${BATCH_OPS_LIMIT} 条 → 放行`, () => {
    const calls = callsOf('figma_edit', { kind: 'batch', ops: opsOf(BATCH_OPS_LIMIT) })
    expect(calls).toHaveLength(1)
    expect(calls[0].tool).toBe('batch')
  })

  it(`batch.ops 超过 ${BATCH_OPS_LIMIT} 条 → upstream-error 并给出分批办法`, () => {
    const { errorCode, message } = errorOf('figma_edit', { kind: 'batch', ops: opsOf(BATCH_OPS_LIMIT + 1) })
    expect(errorCode).toBe('upstream-error')
    expect(message).toContain(`最多 ${BATCH_OPS_LIMIT} 条`)
    expect(message).toContain('拆成多批')
  })
})

describe('mapCall · figma_delete 的 8 个 kind', () => {
  it('表格恰有 8 行', () => {
    expect(DELETE_ROWS).toHaveLength(8)
  })

  it.each(DELETE_ROWS)('kind=%s → 同名上游工具且 args 全额透传', (kind, args) => {
    const calls = callsOf('figma_delete', { kind, ...args })
    expect(calls).toHaveLength(1)
    expect(calls[0].tool).toBe(kind)
    expect(calls[0].args).toEqual(args)
    expect(Object.keys(calls[0].args)).not.toContain('kind')
  })

  it('kind=delete_nodes 逐字断言', () => {
    expect(mapCall('figma_delete', { kind: 'delete_nodes', nodeIds: ['1:2'] })).toEqual({
      ok: true,
      calls: [{ tool: 'delete_nodes', args: { nodeIds: ['1:2'] } }],
    })
  })

  it('kind=delete_component_property（未列出）不可达', () => {
    const { errorCode, message } = errorOf('figma_delete', { kind: 'delete_component_property' })
    expect(errorCode).toBe('upstream-error')
    expect(message).toBe('figma_delete.kind 不在允许集合：delete_component_property')
  })
})

describe('isDestructive（判定表）', () => {
  it.each([...DELETE_KINDS])('figma_delete kind=%s 全部破坏性', (kind) => {
    expect(isDestructive('figma_delete', { kind })).toBe(true)
  })

  it('figma_delete 任意 kind（含非法值）都破坏性', () => {
    expect(isDestructive('figma_delete', { kind: 'delete_nodes' })).toBe(true)
  })

  it.each([...OVERWRITE_EDIT_KINDS])('figma_edit 覆盖类 kind=%s 破坏性', (kind) => {
    expect(isDestructive('figma_edit', { kind })).toBe(true)
  })

  it('免审批类恰为 41 个（74 个写 kind 减去 33 个覆盖类）', () => {
    expect(EDIT_KINDS.size).toBe(74)
    expect(OVERWRITE_EDIT_KINDS.size).toBe(33)
    expect(STRUCTURAL_EDIT_KINDS).toHaveLength(41)
  })

  it.each(STRUCTURAL_EDIT_KINDS)('figma_edit 免审批类 kind=%s 放行', (kind) => {
    expect(isDestructive('figma_edit', { kind })).toBe(false)
  })

  it('batch 逐 op 判定：全为免审批写 → 不破坏性；任一覆盖类 → 破坏性', () => {
    expect(
      isDestructive('figma_edit', {
        kind: 'batch',
        ops: [
          { tool: 'set_position', params: {} },
          { tool: 'create_frame', params: {} },
        ],
      }),
    ).toBe(false)
    expect(
      isDestructive('figma_edit', {
        kind: 'batch',
        ops: [
          { tool: 'set_position', params: {} },
          { tool: 'set_fills', params: {} },
        ],
      }),
    ).toBe(true)
    expect(isDestructive('figma_edit', { kind: 'batch', ops: [] })).toBe(false)
  })

  it('只看 tool 与 args.kind，不看其它参数', () => {
    expect(isDestructive('figma_edit', { kind: 'clone_node', characters: 'x' })).toBe(false)
    expect(isDestructive('figma_edit', { kind: 'set_text', nodeIds: ['1:2'] })).toBe(true)
  })

  const NON_WRITE_CALLS: Array<[FacadeToolName, Record<string, unknown>]> = [
    ['figma_status', {}],
    ['figma_status', { kind: 'anything' }],
    ['figma_files', { action: 'list' }],
    ['figma_files', { action: 'use', release: true }],
    ['figma_read', { kind: 'outline' }],
    ['figma_read', { kind: 'node', nodeId: '1:2' }],
    ['figma_read', { kind: 'bogus' }],
  ]
  it.each(NON_WRITE_CALLS)('非写入口 %s 恒非破坏性', (tool, args) => {
    expect(isDestructive(tool, args)).toBe(false)
  })
})

describe('isMultiFileUnbound', () => {
  const unboundEntry: FileEntryLike = {}
  const boundEntry: FileEntryLike = { bound: true }
  const explicitUnbound: FileEntryLike = { bound: false, sessionId: 's2' }

  it('多文件且无 bound → true', () => {
    expect(isMultiFileUnbound('figma_edit', [unboundEntry, explicitUnbound])).toBe(true)
  })

  it('多文件且有一个 bound → false', () => {
    expect(isMultiFileUnbound('figma_edit', [boundEntry, unboundEntry])).toBe(false)
  })

  it('单文件 → false', () => {
    expect(isMultiFileUnbound('figma_edit', [unboundEntry])).toBe(false)
  })

  it('读入口不看绑定 → false', () => {
    expect(isMultiFileUnbound('figma_read', [unboundEntry, explicitUnbound])).toBe(false)
  })

  it('delete 入口同属写类', () => {
    expect(isMultiFileUnbound('figma_delete', [unboundEntry, explicitUnbound])).toBe(true)
  })

  it('空文件列表 → false', () => {
    expect(isMultiFileUnbound('figma_edit', [])).toBe(false)
  })
})

describe('trimContent', () => {
  it('小文本原样返回', () => {
    const block = { type: 'text', text: 'a'.repeat(100) } as const
    expect(trimContent([block])).toEqual({ blocks: [block], truncated: false })
  })

  it('图片块不参与上限（>120000 字节也整体保留）', () => {
    expect(trimContent([IMAGE_BLOCK])).toEqual({ blocks: [IMAGE_BLOCK], truncated: false })
  })

  it('单块超限：正文截到恰好上限并追加提示', () => {
    const result = trimContent([{ type: 'text', text: 'a'.repeat(RETURN_LIMIT_BYTES + 10) }])
    expect(result.truncated).toBe(true)
    expect(result.blocks).toHaveLength(1)
    const first = result.blocks[0]
    if (first?.type !== 'text') throw new Error('首块应为 text')
    expect(first.text.endsWith(TRUNCATION_HINT)).toBe(true)
    const body = first.text.slice(0, first.text.length - TRUNCATION_HINT.length)
    expect(Buffer.byteLength(body, 'utf8')).toBe(RETURN_LIMIT_BYTES)
    expect(body).toBe('a'.repeat(RETURN_LIMIT_BYTES))
  })

  it('累计跨块：第一块原样、图片原样、第三块被截断', () => {
    const first = { type: 'text', text: 'a'.repeat(60_000) } as const
    const third = { type: 'text', text: 'b'.repeat(60_001) } as const
    const result = trimContent([first, IMAGE_BLOCK, third])
    expect(result.truncated).toBe(true)
    expect(result.blocks).toHaveLength(3)
    expect(result.blocks[0]).toEqual(first)
    expect(result.blocks[1]).toEqual(IMAGE_BLOCK)
    const truncatedBlock = result.blocks[2]
    if (truncatedBlock?.type !== 'text') throw new Error('第三块应为 text')
    const body = truncatedBlock.text.slice(0, truncatedBlock.text.length - TRUNCATION_HINT.length)
    expect(body).toBe('b'.repeat(60_000))
  })

  it('超限之后的 text 块整体丢弃，image 块仍保留', () => {
    const result = trimContent([
      { type: 'text', text: 'a'.repeat(60_000) },
      { type: 'text', text: 'b'.repeat(60_001) },
      IMAGE_BLOCK,
      { type: 'text', text: 'tail' },
    ])
    expect(result.truncated).toBe(true)
    expect(result.blocks).toHaveLength(3)
    expect(result.blocks[1]?.type).toBe('text')
    expect(result.blocks[2]).toEqual(IMAGE_BLOCK)
  })

  it('空串文本块按 0 字节原样保留', () => {
    const empty = { type: 'text', text: '' } as const
    expect(trimContent([empty])).toEqual({ blocks: [empty], truncated: false })
  })

  it('切点落在多字节字符中间时无损（无替换字符）', () => {
    const text = `a${'中'.repeat(RETURN_LIMIT_BYTES)}`
    const result = trimContent([{ type: 'text', text }])
    expect(result.truncated).toBe(true)
    const first = result.blocks[0]
    if (first?.type !== 'text') throw new Error('首块应为 text')
    expect(first.text).not.toContain('\uFFFD')
    expect(Buffer.from(first.text, 'utf8').toString('utf8')).toBe(first.text)
    const body = first.text.slice(0, first.text.length - TRUNCATION_HINT.length)
    const bodyBytes = Buffer.byteLength(body, 'utf8')
    expect(text.startsWith(body)).toBe(true)
    expect(bodyBytes).toBeLessThanOrEqual(RETURN_LIMIT_BYTES)
    expect(bodyBytes).toBeGreaterThan(RETURN_LIMIT_BYTES - 4)
    expect(body.endsWith('中')).toBe(true)
  })
})

describe('装配类覆盖：5 个入口都被直接调用', () => {
  const MIN_ARGS: Record<FacadeToolName, Record<string, unknown>> = {
    figma_status: {},
    figma_files: { action: 'list' },
    figma_read: { kind: 'outline' },
    figma_edit: { kind: 'clone_node', nodeId: '1:2' },
    figma_delete: { kind: 'delete_nodes', nodeIds: ['1:2'] },
  }

  it.each([...FACADE_TOOL_NAMES])('%s 被 mapCall 调用并映射成功', (tool) => {
    expect(mapCall(tool, MIN_ARGS[tool]).ok).toBe(true)
    expect(callsOf(tool, MIN_ARGS[tool]).length).toBeGreaterThan(0)
  })

  it.each([...FACADE_TOOL_NAMES])('%s 被 isDestructive 调用并返回布尔', (tool) => {
    expect(typeof isDestructive(tool, MIN_ARGS[tool])).toBe('boolean')
  })
})

describe('策略域契约：受覆盖的入口', () => {
  it('POLICY_TOOL_NAMES 恰为 figma_edit + figma_delete（SRC-20）', () => {
    expect([...POLICY_TOOL_NAMES]).toEqual(['figma_edit', 'figma_delete'])
    const names: readonly PolicyToolName[] = POLICY_TOOL_NAMES
    expect(names).toHaveLength(2)
  })
})

describe('回归断言 · 6.2 / 6.3：错误的码与文案不变', () => {
  it("figma_edit 未知 kind → { ok: false, errorCode: 'upstream-error' }，文案含「kind 不在允许集合」", () => {
    expect(mapCall('figma_edit', { kind: 'not_a_kind' })).toEqual({
      ok: false,
      errorCode: 'upstream-error',
      message: 'figma_edit.kind 不在允许集合：not_a_kind',
    })
    expect(errorOf('figma_edit', { kind: 'not_a_kind' }).message).toContain('kind 不在允许集合')
  })

  it('figma_read 未知 kind → 同一闭集错误码，文案仍是「必须是 <语义名…>，或任一上游读工具名」', () => {
    expect(mapCall('figma_read', { kind: 'not_a_kind' })).toMatchObject({ ok: false, errorCode: 'upstream-error' })
    const { errorCode, message } = errorOf('figma_read', { kind: 'not_a_kind' })
    expect(errorCode).toBe('upstream-error')
    expect(message.startsWith('figma_read.kind 必须是 ')).toBe(true)
    expect(message).toContain('，或任一上游读工具名（如 get_pages / get_document / search_nodes')
    expect(message).not.toContain('not_a_kind')
  })

  it('figma_edit 缺 kind → 既有文案，且不抛未捕获异常', () => {
    expect(() => mapCall('figma_edit', {})).not.toThrow()
    expect(errorOf('figma_edit', {})).toEqual({
      ok: false,
      errorCode: 'upstream-error',
      message: 'figma_edit.kind 不在允许集合：undefined',
    })
  })

  it('figma_files 缺 action → 既有文案，且不抛未捕获异常', () => {
    expect(() => mapCall('figma_files', {})).not.toThrow()
    expect(errorOf('figma_files', {})).toEqual({
      ok: false,
      errorCode: 'upstream-error',
      message: 'figma_files.action 必须是 "list" 或 "use"',
    })
  })
})

describe('错误路径补充：figma_delete 入参错法与 batch 越界', () => {
  it('figma_delete 缺 kind → 既有闭集码与文案，且不抛未捕获异常', () => {
    expect(() => mapCall('figma_delete', {})).not.toThrow()
    expect(mapCall('figma_delete', {})).toEqual({
      ok: false,
      errorCode: 'upstream-error',
      message: 'figma_delete.kind 不在允许集合：undefined',
    })
  })

  it('figma_delete 未知 kind（删除类之外的工具名）→ upstream-error 且零上游调用', () => {
    const outcome = mapCall('figma_delete', { kind: 'delete_component_property' })
    expect(outcome).toEqual({
      ok: false,
      errorCode: 'upstream-error',
      message: 'figma_delete.kind 不在允许集合：delete_component_property',
    })
  })

  it('batch.ops 含未放行的写工具（删除类）→ 清单式拒收，且零上游调用', () => {
    const args = { kind: 'batch', ops: [{ tool: 'delete_nodes', params: { nodeIds: ['1:2'] } }] }
    const outcome = mapCall('figma_edit', args)

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.errorCode).toBe('upstream-error')
    expect(outcome.message).toContain('batch.ops 含本包未放行的工具：delete_nodes')
  })

  it('batch.ops 形状不对（非数组 / 空数组）→ 不本地拦，交上游 schema', () => {
    for (const ops of [{}, 'x', []]) {
      expect(mapCall('figma_edit', { kind: 'batch', ops }).ok, `ops=${JSON.stringify(ops)}`).toBe(true)
    }
  })

  it('import_svg 的空 svg 源码不本地判合法性：原样透传给上游', () => {
    const [call] = callsOf('figma_edit', { kind: 'import_svg', svg: '' })

    expect(call.tool).toBe('import_svg')
    expect(call.args).toEqual({ svg: '' })
  })
})
