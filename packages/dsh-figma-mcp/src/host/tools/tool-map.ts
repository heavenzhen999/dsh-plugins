/**
 * facade → 上游工具的映射与写护栏（纯函数，零 ctx、零 IO）：工具名与参数名逐字取自 `@figwright/mcp` 实包 `tools/list`，上游 `z.strictObject` 要求只透传明示字段并丢弃 `undefined`。
 *
 * @module dsh-figma-mcp/host/tools/tool-map
 */
import type { BridgeErrorCode } from '../../shared/protocol.ts'

/** 模型可见的 5 个入口。这是本包唯一的工具名真源。 */
export const FACADE_TOOL_NAMES = ['figma_status', 'figma_files', 'figma_read', 'figma_edit', 'figma_delete'] as const

/** facade 入口名。 */
export type FacadeToolName = (typeof FACADE_TOOL_NAMES)[number]

/** 写类入口：需要「目标文件绑定」判定。 */
export const WRITE_FACADE_TOOLS = ['figma_edit', 'figma_delete'] as const satisfies readonly FacadeToolName[]

/* 会话级授权域：进程内按会话记忆已放行的破坏性入口（首次仍询问），本段仍守零 ctx、零 IO。 */

/** 受会话级授权覆盖的两个入口（含 `figma_delete`）。 */
export const POLICY_TOOL_NAMES = ['figma_edit', 'figma_delete'] as const satisfies readonly FacadeToolName[]

/** 会话级授权覆盖的 facade 入口名。 */
export type PolicyToolName = (typeof POLICY_TOOL_NAMES)[number]

/** 单次返回文本的硬上限（字节）。本常量只在此处定义。 */
export const RETURN_LIMIT_BYTES = 120_000

/** 超限时追加的提示（引导模型用更窄的读法继续）。 */
export const TRUNCATION_HINT = '\n\n[已截断：本次返回超过 120000 字节] 用 figma_read kind=node + nodeId 继续深入。'

/** 一段上游调用：工具名（wire 名，不带 `mcp__*` 前缀）与参数。 */
export interface UpstreamCall {
  readonly tool: string
  readonly args: Record<string, unknown>
}

/** 一次 facade 调用的映射结果：有序上游调用序列，或闭集内的错误码与文案。 */
export type MapCallOutcome =
  | { readonly ok: true; readonly calls: readonly UpstreamCall[] }
  | { readonly ok: false; readonly errorCode: BridgeErrorCode; readonly message: string }

/** 上游 `result.content[]` 的最小结构面：text 块参与字节上限，image 块（base64）永不参与截断。 */
export type ContentBlockLike =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'image'; readonly data: string; readonly mimeType: string }

interface ReadTarget {
  readonly tool: string
  /** facade 允许透传到该上游工具的字段（其余字段一律丢弃）。 */
  readonly fields: readonly string[]
}

/** `figma_read` 的语义 kind（7 个）：只收需要收窄字段的 7 个；上游读工具名可直接当 kind 原样透传（见 {@link READ_TOOL_NAMES}）。 */
const READ_TARGETS: ReadonlyMap<string, ReadTarget> = new Map<string, ReadTarget>([
  ['outline', { tool: 'get_metadata', fields: [] }],
  ['node', { tool: 'get_node', fields: ['nodeId'] }],
  ['selection', { tool: 'get_selection', fields: [] }],
  ['styles', { tool: 'get_styles', fields: [] }],
  ['variables', { tool: 'get_variable_defs', fields: [] }],
  // depth / detail / dedupeComponents 是上游体积闸门：不暴露只能吃到 full 默认值，一次探索性读取可吞几万字符。
  ['context', { tool: 'get_design_context', fields: ['nodeId', 'depth', 'detail', 'dedupeComponents'] }],
  // `scale` 是上游栅格倍率：省略时上游按长边自适应，返回被降采样后模型无法自救。
  ['screenshot', { tool: 'get_screenshot', fields: ['nodeIds', 'format', 'scale'] }],
])

/** 允许直调的读工具全集（26 个上游 read 中排除 2 个）：`save_screenshots` 按 `outDir` 写盘、`scan_components` 扫本机文件系统。 */
const READ_TOOL_NAMES: ReadonlySet<string> = new Set<string>([
  'get_annotations',
  'get_component_api',
  'get_design_context',
  'get_document',
  'get_fonts',
  'get_local_components',
  'get_metadata',
  'get_motion_context',
  'get_motion_styles',
  'get_node',
  'get_node_motion',
  'get_nodes_info',
  'get_pages',
  'get_reactions',
  'get_screenshot',
  'get_selection',
  'get_styles',
  'get_variable_defs',
  'get_viewport',
  'list_files',
  'ping',
  'scan_nodes_by_types',
  'scan_text_nodes',
  'search_nodes',
])

const READ_KIND_ERROR =
  `figma_read.kind 必须是 ${[...READ_TARGETS.keys()].join('|')}` +
  `，或任一上游读工具名（如 get_pages / get_document / search_nodes / scan_text_nodes / get_fonts）`

/** `figma_edit` kind 全集（74 个上游写工具）：扣掉 8 个归 `figma_delete` 的、2 个按 `outPath` 写盘的、4 个需代码库上下文的项目映射工具；参数不收窄，原样透传。 */
export const EDIT_KINDS: ReadonlySet<string> = new Set<string>([
  'navigate_to_page',
  'add_page',
  'rename_page',
  'create_frame',
  'create_text',
  'create_rectangle',
  'create_ellipse',
  'create_section',
  'clone_node',
  'move_nodes',
  'resize_nodes',
  'reparent_nodes',
  'reorder_nodes',
  'group_nodes',
  'ungroup_nodes',
  'swap_component',
  'rename_node',
  'set_position',
  'set_auto_layout',
  'set_corner_radius',
  'set_layout_props',
  'set_layout_grids',
  'rotate_nodes',
  'set_visible',
  'set_opacity',
  'set_blend_mode',
  'set_mask',
  'set_arc',
  'set_constraints',
  'lock_nodes',
  'unlock_nodes',
  'set_text',
  'set_text_range',
  'set_text_properties',
  'set_fills',
  'set_strokes',
  'set_effects',
  'create_component',
  'create_instance',
  'combine_as_variants',
  'detach_instance',
  'set_instance_properties',
  'add_component_property',
  'bind_component_property',
  'edit_component_property',
  'delete_component_property',
  'create_paint_style',
  'create_text_style',
  'create_effect_style',
  'create_grid_style',
  'update_paint_style',
  'update_text_style',
  'update_effect_style',
  'apply_style_to_node',
  'create_variable',
  'create_variable_collection',
  'add_variable_mode',
  'update_variable_collection',
  'bind_variable_to_node',
  'bind_variable_to_paint',
  'rename_variable',
  'set_variable_code_syntax',
  'set_variable_value',
  'set_reactions',
  'remove_reactions',
  'update_flows',
  'apply_animation_style',
  'remove_animation_style',
  'apply_manual_keyframe_track',
  'remove_manual_keyframe_track',
  'set_timeline_duration',
  'import_svg',
  'import_image',
  'batch',
])

/** 覆写类（破坏性）：只看 kind；写操作不弹审批，本集合只作分档依据，等价工具必须同级归类（如 `set_text_properties` / `set_text_range`）。 */
export const OVERWRITE_EDIT_KINDS: ReadonlySet<string> = new Set<string>([
  'set_text',
  'set_text_range',
  'set_text_properties',
  'set_fills',
  'set_strokes',
  'set_effects',
  'set_variable_value',
  'rename_node',
  'ungroup_nodes',
  'combine_as_variants',
  'detach_instance',
  'set_instance_properties',
  'add_component_property',
  'bind_component_property',
  'edit_component_property',
  'delete_component_property',
  'update_paint_style',
  'update_text_style',
  'update_effect_style',
  'apply_style_to_node',
  'update_variable_collection',
  'bind_variable_to_node',
  'bind_variable_to_paint',
  'rename_variable',
  'set_variable_code_syntax',
  'set_reactions',
  'remove_reactions',
  'update_flows',
  'apply_animation_style',
  'remove_animation_style',
  'apply_manual_keyframe_track',
  'remove_manual_keyframe_track',
  'set_timeline_duration',
])

/** 允许的 `figma_delete` kind 全集（值即上游工具名）。 */
export const DELETE_KINDS: ReadonlySet<string> = new Set<string>([
  'delete_nodes',
  'delete_page',
  'delete_style',
  'delete_variable',
  'delete_variable_mode',
  'delete_variable_collection',
  'batch_rename_nodes',
  'find_replace_text',
])

/** `figma_read` 的 kind 全集（供工具面 enum）：7 个语义名 + 24 个上游读工具名。 */
export const READ_KINDS: readonly string[] = [
  ...READ_TARGETS.keys(),
  ...[...READ_TOOL_NAMES].filter((tool) => !READ_TARGETS.has(tool)),
]

function pick(args: Record<string, unknown>, fields: readonly string[]): Record<string, unknown> {
  const picked: Record<string, unknown> = {}
  for (const field of fields) {
    const value = args[field]
    if (value !== undefined) picked[field] = value
  }
  return picked
}

function passthrough(args: Record<string, unknown>, routed: string): Record<string, unknown> {
  const forwarded: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(args)) {
    if (key === routed || value === undefined) continue
    forwarded[key] = value
  }
  return forwarded
}

function upstreamError(message: string): MapCallOutcome {
  return { ok: false, errorCode: 'upstream-error', message }
}

function singleCall(tool: string, args: Record<string, unknown>): MapCallOutcome {
  return { ok: true, calls: [{ tool, args }] }
}

/** 一次 facade 调用 → 有序上游调用序列（1–2 步）；不合法调用返回错误。 */
export function mapCall(tool: FacadeToolName, args: Record<string, unknown>): MapCallOutcome {
  switch (tool) {
    case 'figma_status':
      // ping 与 list_files 顺序执行，两步结果由 execute 合并。
      return {
        ok: true,
        calls: [
          { tool: 'ping', args: {} },
          { tool: 'list_files', args: {} },
        ],
      }
    case 'figma_files': {
      const { action } = args
      if (action === 'list') return singleCall('list_files', {})
      if (action === 'use') return singleCall('use_file', pick(args, ['fileName', 'sessionId', 'release']))
      return upstreamError('figma_files.action 必须是 "list" 或 "use"')
    }
    case 'figma_read': {
      const { kind } = args
      const target = typeof kind === 'string' ? READ_TARGETS.get(kind) : undefined
      if (target !== undefined) {
        // kind=node 缺 nodeId 时照样下发 get_node（不带该键），参数错由上游 z.strictObject 报。
        return singleCall(target.tool, pick(args, target.fields))
      }
      // 兜底：kind 直接是上游读工具名 → 原样透传，不收窄字段。
      if (typeof kind === 'string' && READ_TOOL_NAMES.has(kind)) {
        return singleCall(kind, passthrough(args, 'kind'))
      }
      return upstreamError(READ_KIND_ERROR)
    }
    case 'figma_edit': {
      const { kind } = args
      if (typeof kind !== 'string' || !EDIT_KINDS.has(kind)) {
        return upstreamError(`figma_edit.kind 不在允许集合：${String(kind)}`)
      }
      const rejection = editArgsViolation(kind, args)
      if (rejection !== undefined) return upstreamError(rejection)
      return singleCall(kind, passthrough(args, 'kind'))
    }
    case 'figma_delete': {
      const { kind } = args
      if (typeof kind !== 'string' || !DELETE_KINDS.has(kind)) {
        return upstreamError(`figma_delete.kind 不在允许集合：${String(kind)}`)
      }
      return singleCall(kind, passthrough(args, 'kind'))
    }
  }
}

interface BatchOp {
  readonly tool?: unknown
  readonly params?: unknown
}

/** 单次 `batch` 的 op 条数上限：不是上游限制，而是模型输出质量——ops 是高度重复的 JSON，条数越多越易出非法 JSON，而一次非法 JSON 会让整轮 `MALFORMED_RESPONSE` 且无工具执行。 */
export const BATCH_OPS_LIMIT = 20

function batchOpsLimitText(count: number): string {
  return (
    `batch.ops 最多 ${BATCH_OPS_LIMIT} 条（本次 ${count} 条）：请拆成多批，` +
    '或把同一属性的多次修改写成一条 op 的 nodeIds（若该工具支持）。'
  )
}

/** 取 `batch` 的 ops 数组（形状不对返回空数组，交由上游 schema 报错）。 */
function batchOpsOf(args: Record<string, unknown>): readonly BatchOp[] {
  const ops = args.ops
  return Array.isArray(ops) ? (ops as readonly BatchOp[]) : []
}

/** `figma_edit` 的参数级拒收（映射前拦，比上游 strictObject 更可读）：`import_image` 只放 `data`（`path` 读本机任意文件、`url` 拉外网）、`batch` 的 op 必须是放行写工具且不超上限。 */
function editArgsViolation(kind: string, args: Record<string, unknown>): string | undefined {
  if (kind === 'import_image') {
    if (args.path !== undefined || args.url !== undefined) {
      return 'import_image 只接受 data（base64 字节）：path 会让桥读本机文件、url 会让 Figma 拉外网，均超出本插件边界。图标请改用 import_svg（svg 源码字符串）。'
    }
    return undefined
  }
  if (kind !== 'batch') return undefined
  const ops = batchOpsOf(args)
  if (ops.length === 0) return undefined
  if (ops.length > BATCH_OPS_LIMIT) return batchOpsLimitText(ops.length)
  const offenders = ops
    .map((op) => (typeof op.tool === 'string' ? op.tool : String(op.tool)))
    .filter((tool) => tool !== undefined && !EDIT_KINDS.has(tool))
  if (offenders.length === 0) return undefined
  return `batch.ops 含本包未放行的工具：${[...new Set(offenders)].join('、')}。batch 只接受 figma_edit 允许的写工具（删除类请用 figma_delete 逐条调用）。`
}

/** `batch` 是否破坏性：任意一条 op 命中覆盖类即算——上游只接受可精确回滚的写并自拒删除类，故摊开 ops 用同一套判定，护栏一致。 */
function batchIsDestructive(args: Record<string, unknown>): boolean {
  for (const op of batchOpsOf(args)) {
    const tool = op.tool
    if (typeof tool === 'string' && OVERWRITE_EDIT_KINDS.has(tool)) return true
  }
  return false
}

/** 是否破坏性（删除类 + 覆盖类 + 批量类）。 */
export function isDestructive(tool: FacadeToolName, args: Record<string, unknown>): boolean {
  if (tool === 'figma_delete') return true
  if (tool !== 'figma_edit') return false
  if (args.kind === 'batch') return batchIsDestructive(args)
  return typeof args.kind === 'string' && OVERWRITE_EDIT_KINDS.has(args.kind)
}

/** 写操作是否因「多文件且未绑定」必须被拦。 */
export function isMultiFileUnbound(tool: FacadeToolName, files: readonly { readonly bound?: boolean }[]): boolean {
  if (!WRITE_FACADE_TOOLS.some((writeTool) => writeTool === tool)) return false
  if (files.length <= 1) return false
  return !files.some((file) => file.bound === true)
}

/** 按 UTF-8 字节上限切片，切点回退到字符边界（不产生半个多字节字符）。 */
function sliceUtf8(text: string, maxBytes: number): string {
  const buffer = Buffer.from(text, 'utf8')
  if (buffer.length <= maxBytes) return text
  let end = maxBytes
  // continuation byte 形如 10xxxxxx：回退到最近一个字符起点。
  while (end > 0 && (buffer[end] & 0b1100_0000) === 0b1000_0000) end -= 1
  return buffer.toString('utf8', 0, end)
}

/** 返回裁剪：text 块按累计字节截断并追加提示；image 块整体保留、绝不参与截断。 */
export function trimContent(blocks: readonly ContentBlockLike[]): {
  readonly blocks: readonly ContentBlockLike[]
  readonly truncated: boolean
} {
  const kept: ContentBlockLike[] = []
  let usedBytes = 0
  let truncated = false
  for (const block of blocks) {
    if (block.type === 'image') {
      kept.push(block)
      continue
    }
    if (truncated) continue
    const size = Buffer.byteLength(block.text, 'utf8')
    if (usedBytes + size <= RETURN_LIMIT_BYTES) {
      usedBytes += size
      kept.push(block)
      continue
    }
    truncated = true
    const head = sliceUtf8(block.text, RETURN_LIMIT_BYTES - usedBytes)
    kept.push({ type: 'text', text: `${head}${TRUNCATION_HINT}` })
  }
  return { blocks: kept, truncated }
}
