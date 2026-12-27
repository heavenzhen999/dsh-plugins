/**
 * 5 个原生工具（`figma_*`）的注册与 `tools/pre-execute` 审批接线：工具名、映射与写护栏消费 `packages/dsh-figma-mcp/src/host/tools/tool-map.ts`，不造等价物。
 *
 * @module dsh-figma-mcp/host/tools/tool-runtime
 */
import type {
  DefineToolOptions,
  InferValue,
  ParameterSchemaSpec,
  PreToolDecision,
  ToolRunContext,
  ValueSchemaSpec,
} from '@deepseek-ai/dsh-tools'
import type { BridgeCallOutcome } from '../behaviors/bridge-client.ts'
import { BRIDGE_VERSION } from '../../shared/bridge.ts'
import type { BridgeStatusSnapshot } from '../../shared/protocol.ts'
import {
  DELETE_KINDS,
  EDIT_KINDS,
  POLICY_TOOL_NAMES,
  READ_KINDS,
  isDestructive,
  isMultiFileUnbound,
  mapCall,
  trimContent,
  type ContentBlockLike,
  type FacadeToolName,
  type PolicyToolName,
} from './tool-map.ts'
import type { FigmaSessionPort } from '../behaviors/session-port.ts'

/** 宿主 ctx 的最小类型缝（沿用 `packages/dsh-figma-mcp/src/host/index.ts` 的写法；不引入 dsh-tools 的完整 Context 类型）。 */
export interface ToolRegistryCtx {
  readonly tools: { register(definition: unknown): () => void; get(name: string): unknown }
  on(event: string, listener: (...args: never[]) => unknown): () => void
}

/** `list_files` 条目里本包消费的字段（`bound` = agent 认领，`routed` = Figma 当前聚焦）。 */
interface FileEntryLike {
  readonly bound?: boolean
  readonly routed?: boolean
  readonly fileName?: string
  readonly sessionId?: string
}

/** 由组合根注入（本模块不感知桥客户端与 mount 的构造细节）。 */
export interface ToolRegistryDeps {
  readonly call: (tool: string, args: Record<string, unknown>) => Promise<BridgeCallOutcome>
  readonly status: () => BridgeStatusSnapshot
  readonly listFiles: () => Promise<readonly FileEntryLike[]>
  /** 当前挂载的附件服务（生产实现 = `ctx.get('attachments')`）；未挂载返回 undefined，截图随之降级为文本说明。 */
  readonly attachments: () => ImageAdmission | undefined
}

/** 宿主附件面接受的栅格类型（`@deepseek-ai/dsh-attachment` 的 `ImageMediaType` 镜像）。 */
type ImageMediaTypeMirror = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'

/** 宿主 `ImageAttachmentRef` 的镜像：brand 跨包不可见，按 string 透传。 */
export interface ImageAttachmentRefMirror {
  attachmentId: string
  mediaType: ImageMediaTypeMirror
  bytes: number
  width: number
  height: number
  name?: string
  /** 归一化缩小前的输入尺寸（宿主只在缩小过时给出）。 */
  originalDimensions?: { readonly width: number; readonly height: number }
}

/** 本包用到的附件服务面（宿主 `AttachmentStore` 的 `saveImage` 一法）。 */
export interface ImageAdmission {
  saveImage(input: {
    data: Uint8Array
    mediaType: ImageMediaTypeMirror
    name?: string
  }): Promise<ImageAttachmentRefMirror>
}

/** 工具返回的 canonical value（`output.schema` 的实例面；由 schema 派生，不手写重复形状）。 */
export type FacadeResult = InferValue<typeof OUTPUT_SCHEMA>

/** canonical value 的单个 images 项（schema 的 `images` 节点实例面；`render` 逐项投影的真源）。 */
type FacadeImage = NonNullable<FacadeResult['images']>[number]

/** 宿主 `ImageBlock` 只认附件引用：按 canonical value 里的引用还原块（浅拷贝，不复用宿主传入的对象）。 */
function imageBlockOf(image: FacadeImage): { type: 'image'; attachment: FacadeImage } {
  return {
    type: 'image',
    attachment: {
      attachmentId: image.attachmentId,
      mediaType: image.mediaType,
      bytes: image.bytes,
      width: image.width,
      height: image.height,
      ...(image.name === undefined ? {} : { name: image.name }),
      ...(image.originalDimensions === undefined ? {} : { originalDimensions: { ...image.originalDimensions } }),
    },
  }
}

/** 审批事件名（宿主未导出常量，故用裸字符串）。 */
const PRE_EXECUTE = 'tools/pre-execute' as const

/** 工具 description 必带的前置说明。 */
export const PREREQUISITE = ` 需要 Figma 桌面版打开目标文件并运行 Figwright 插件（v${BRIDGE_VERSION}）；未连接时先调 figma_status。`

/** 5 个工具共用的返回形状：1 个 text 块 + N 个 image 块。 */
const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    text: { type: 'string', required: true },
    truncated: { type: 'boolean' },
    images: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          attachmentId: { type: 'string', required: true },
          mediaType: { type: 'string', required: true },
          bytes: { type: 'number', required: true },
          width: { type: 'number', required: true },
          height: { type: 'number', required: true },
          name: { type: 'string' },
          originalDimensions: {
            type: 'object',
            additionalProperties: false,
            properties: {
              width: { type: 'number', required: true },
              height: { type: 'number', required: true },
            },
          },
        },
      },
    },
  },
} as const satisfies ValueSchemaSpec

/** 平台 `output` 面（经 `DefineToolOptions` 索引取；给 `render` 的返回值一个具名上下文）。 */
type ToolOutput = DefineToolOptions<ParameterSchemaSpec, typeof OUTPUT_SCHEMA>['output']

/** 工具输出契约：结果 schema 与渲染函数，文本块直给上游原文。 */
export const OUTPUT: ToolOutput = {
  schema: OUTPUT_SCHEMA,
  render: (_args: unknown, value: FacadeResult) => [
    // text 块给上游原文：再包一层 `JSON.stringify` 会把上游 JSON 二次转义，毁可读性且让截断标记变成文本噪音。
    { type: 'text', text: value.text },
    ...(value.images ?? []).map(imageBlockOf),
  ],
}

/** 上游「插件未连接」文案的判据（其余一律 `upstream-error`，原文透传不脱敏）。 */
const PLUGIN_NOT_CONNECTED = /^(?:no plugin connected|plugin\b)/i

const STRING_LIST = { type: 'array', items: { type: 'string' } } as const satisfies ValueSchemaSpec
const OBJECT_LIST = {
  type: 'array',
  items: { type: 'object', additionalProperties: true },
} as const satisfies ValueSchemaSpec
const NUMBER_LIST = { type: 'array', items: { type: 'number' } } as const satisfies ValueSchemaSpec

/** `figma_status` 的入参 schema：无参数。 */
export const FIGMA_STATUS_PARAMETERS = {} as const satisfies ParameterSchemaSpec

/** `figma_files` 的入参 schema：动作枚举与文件、会话定位。 */
export const FIGMA_FILES_PARAMETERS = {
  action: { type: 'string', required: true, enum: ['list', 'use'] },
  fileName: { type: 'string' },
  sessionId: { type: 'string' },
  release: { type: 'boolean' },
} as const satisfies ParameterSchemaSpec

/** 硬约束一（id 带引号）：Figma 节点 id 一律是带引号的字符串；实测模型在长 batch 里写裸值会让整段参数不是合法 JSON，回合直接结束、一个工具都没执行。 */
const ID_HINT = '须为带引号的字符串'

/** `figma_read` 的入参 schema：读取种类与节点定位。 */
export const FIGMA_READ_PARAMETERS = {
  kind: { type: 'string', required: true, enum: [...READ_KINDS] },
  nodeId: { type: 'string', description: `节点 id（${ID_HINT}）` },
  nodeIds: { ...STRING_LIST, description: `节点 id 列表（每个都${ID_HINT}）` },
  format: { type: 'string', enum: ['PNG', 'JPG', 'SVG'] },
  scale: { type: 'number' },
  detail: {
    type: 'string',
    enum: ['minimal', 'compact', 'full'],
    description: '硬约束三（详略档位）：仅 kind=context 生效——minimal / compact / full（默认 full）',
  },
  depth: { type: 'number' },
  dedupeComponents: { type: 'boolean' },
  type: { type: 'string' },
  types: { ...STRING_LIST },
  root: { type: 'string', description: `搜索根节点 id（省略 = 当前页；${ID_HINT}）` },
} as const satisfies ParameterSchemaSpec

/** `figma_edit` 的参数面 = 上游 edit 类工具的参数（原样透传、不收窄），除 `kind` 必填外全部可选。 */
export const FIGMA_EDIT_PARAMETERS = {
  kind: { type: 'string', required: true, enum: [...EDIT_KINDS] },
  parentId: { type: 'string', description: `父节点 id（${ID_HINT}）` },
  name: { type: 'string' },
  x: { type: 'number' },
  y: { type: 'number' },
  width: { type: 'number' },
  height: { type: 'number' },
  characters: { type: 'string' },
  fontSize: { type: 'number' },
  nodeId: { type: 'string', description: `节点 id（${ID_HINT}）` },
  nodeIds: { ...STRING_LIST, description: `节点 id 列表（每个都${ID_HINT}）` },
  layoutMode: { type: 'string', enum: ['NONE', 'HORIZONTAL', 'VERTICAL', 'GRID'] },
  paddingTop: { type: 'number' },
  paddingRight: { type: 'number' },
  paddingBottom: { type: 'number' },
  paddingLeft: { type: 'number' },
  itemSpacing: { type: 'number' },
  primaryAxisAlignItems: { type: 'string' },
  counterAxisAlignItems: { type: 'string' },
  layoutWrap: { type: 'string' },
  counterAxisSpacing: { type: 'number' },
  counterAxisAlignContent: { type: 'string' },
  itemReverseZIndex: { type: 'boolean' },
  strokesIncludedInLayout: { type: 'boolean' },
  gridRowCount: { type: 'number' },
  gridColumnCount: { type: 'number' },
  gridRowGap: { type: 'number' },
  gridColumnGap: { type: 'number' },
  radius: { type: 'number' },
  topLeftRadius: { type: 'number' },
  topRightRadius: { type: 'number' },
  bottomRightRadius: { type: 'number' },
  bottomLeftRadius: { type: 'number' },
  strokes: { ...OBJECT_LIST },
  strokeWeight: { type: 'number' },
  strokeAlign: { type: 'string' },
  dashPattern: { ...NUMBER_LIST },
  strokeTopWeight: { type: 'number' },
  strokeRightWeight: { type: 'number' },
  strokeBottomWeight: { type: 'number' },
  strokeLeftWeight: { type: 'number' },
  fills: { ...OBJECT_LIST },
  effects: { ...OBJECT_LIST },
  dx: { type: 'number' },
  dy: { type: 'number' },
  newParentId: { type: 'string', description: `新父节点 id（${ID_HINT}）` },
  index: { type: 'number' },
  instanceId: { type: 'string', description: `实例节点 id（${ID_HINT}）` },
  componentId: { type: 'string', description: `组件 id（${ID_HINT}）` },
  componentKey: { type: 'string' },
  ranges: { ...OBJECT_LIST },
  variableId: { type: 'string' },
  modeId: { type: 'string' },
  value: { type: 'string' },
  pageId: { type: 'string', description: `页面 id（${ID_HINT}）` },
  visible: { type: 'boolean' },
  opacity: { type: 'number' },
  blendMode: { type: 'string' },
  isMask: { type: 'boolean' },
  rotation: { type: 'number' },
  svg: { type: 'string' },
  ops: {
    ...OBJECT_LIST,
    description:
      '硬约束二（批处理结构）：kind=batch 的操作列表，每条形如 ' +
      '{"tool": "set_fills", "params": {"nodeId": "82:1675"}}——tool 与 params 在同一条 op 里同级，' +
      '不要把 params 的键写到 op 外层；单批 ≤20 条',
  },
  fromNodeId: { type: 'string' },
  fontName: { ...OBJECT_LIST },
  lineHeight: { ...OBJECT_LIST },
  letterSpacing: { ...OBJECT_LIST },
  layoutSizingHorizontal: {
    type: 'string',
    enum: ['FIXED', 'HUG', 'FILL'],
  },
  layoutSizingVertical: {
    type: 'string',
    enum: ['FIXED', 'HUG', 'FILL'],
  },
} as const satisfies ParameterSchemaSpec

/** `figma_delete` 的参数面 = 上游 delete 类工具的参数（原样透传、不收窄），除 `kind` 必填外全部可选。 */
export const FIGMA_DELETE_PARAMETERS = {
  kind: { type: 'string', required: true, enum: [...DELETE_KINDS] },
  nodeIds: { ...STRING_LIST, description: `节点 id 列表（每个都${ID_HINT}）` },
  pageId: { type: 'string', description: `页面 id（${ID_HINT}）` },
  styleId: { type: 'string' },
  variableId: { type: 'string' },
  collectionId: { type: 'string' },
  modeId: { type: 'string' },
  find: { type: 'string' },
  replace: { type: 'string' },
  root: { type: 'string', description: `查找根节点 id（${ID_HINT}）` },
  caseSensitive: { type: 'boolean' },
  renames: { ...OBJECT_LIST },
} as const satisfies ParameterSchemaSpec

function errorMessageOf(outcome: Extract<BridgeCallOutcome, { ok: false }>): string {
  if ('isError' in outcome) {
    return PLUGIN_NOT_CONNECTED.test(outcome.text)
      ? `[plugin-not-connected] ${outcome.text}`
      : `[upstream-error] ${outcome.text}`
  }
  return outcome.error.code === 'bridge-down'
    ? `[bridge-down] ${outcome.error.message}`
    : `[upstream-error] ${outcome.error.message}`
}

function describeFile(file: { readonly fileName?: string; readonly sessionId?: string }): string {
  return file.fileName ?? file.sessionId ?? '?'
}

/**
 * 绑定漂移自愈：上游把 `bound`（本 agent 认领）与 `routed`（Figma 当前聚焦）分开给，焦点切走会误改另一文件的同 id 节点；写前两者指向不同即重新 `use_file` 认领 `bound`，认领失败抛 `[binding-drifted]`，绝不带漂移继续写。
 */
async function reclaimIfDrifted(deps: ToolRegistryDeps, files: readonly FileEntryLike[]): Promise<void> {
  const bound = files.find((file) => file.bound === true)
  const routed = files.find((file) => file.routed === true)
  if (bound === undefined || routed === undefined) return
  const boundId = bound.sessionId ?? bound.fileName
  const routedId = routed.sessionId ?? routed.fileName
  if (boundId === undefined || routedId === undefined || boundId === routedId) return

  const args: Record<string, unknown> = {}
  if (bound.sessionId !== undefined) args.sessionId = bound.sessionId
  if (bound.fileName !== undefined) args.fileName = bound.fileName
  const outcome = await deps.call('use_file', args)
  if (outcome.ok) return
  throw new Error(
    `[binding-drifted] 本会话绑定的文件（${describeFile(bound)}）与当前路由（${describeFile(routed)}）不一致，` +
      `重新认领失败：${errorMessageOf(outcome)}。请先 figma_files action=use 重新绑定目标文件再重试。`,
  )
}

const IMAGE_MEDIA_TYPES: readonly ImageMediaTypeMirror[] = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function isImageMediaType(value: string): value is ImageMediaTypeMirror {
  return (IMAGE_MEDIA_TYPES as readonly string[]).includes(value)
}

/** 一张截图的入库结果：要么是持久引用，要么是一条降级说明。 */
type AdmittedImage = { readonly ref: ImageAttachmentRefMirror } | { readonly notice: string }

/** 入库一张上游截图，失败不抛而降级成文本说明：绝不产出宿主不认的 image 块——内联 base64 会让该会话此后每次请求都在组装阶段抛错。 */
async function admitImage(
  attachments: ImageAdmission | undefined,
  image: { readonly data: string; readonly mimeType: string },
): Promise<AdmittedImage> {
  if (!isImageMediaType(image.mimeType)) {
    return { notice: `[image-not-admitted] 上游返回 ${image.mimeType}，不是宿主附件面接受的栅格类型，本次未返回图片。` }
  }
  if (attachments === undefined) {
    return { notice: '[image-not-admitted] 当前 profile 未挂载附件服务，本次未返回图片。' }
  }
  try {
    const ref = await attachments.saveImage({
      data: Buffer.from(image.data, 'base64'),
      mediaType: image.mimeType,
    })
    return {
      ref: {
        attachmentId: String(ref.attachmentId),
        mediaType: ref.mediaType,
        bytes: ref.bytes,
        width: ref.width,
        height: ref.height,
        ...(ref.name === undefined ? {} : { name: ref.name }),
        ...(ref.originalDimensions === undefined
          ? {}
          : { originalDimensions: { width: ref.originalDimensions.width, height: ref.originalDimensions.height } }),
      },
    }
  } catch (thrown: unknown) {
    const reason = thrown instanceof Error ? thrown.message : String(thrown)
    return { notice: `[image-not-admitted] 截图入库失败：${reason}` }
  }
}

/** 截图入库后追加的事实说明：像素、是否被缩过，以及「细节不要靠肉眼读」。 */
function describeScreenshots(images: readonly ImageAttachmentRefMirror[]): string {
  if (images.length === 0) return ''
  const facts = images.map((image, index) => {
    const size = `${image.width}×${image.height}px`
    const original = image.originalDimensions
    return original === undefined
      ? `${index + 1}. ${size}`
      : `${index + 1}. ${size}（原图 ${original.width}×${original.height}，宿主入库时已等比缩小）`
  })
  return (
    `[截图 ${images.length} 张] ${facts.join('；')}。` +
    '模型侧还会按 provider 的图片预算再压一次，小字、细线、色值肉眼不可辨属常态。' +
    '精确的颜色 / 字号 / 间距用 figma_read kind=node 或 kind=variables 读取；要固定导出倍率可传 scale。'
  )
}

/** `figma_read` 单次返回的体积提示阈值（字节）：超阈值只追加改用轻量读法的引导，不截断数据（截断会让定点核对失效而诱发重读）。 */
export const READ_SIZE_HINT_BYTES = 24_000

function readSizeHint(bytes: number): string {
  return `\n\n[本次返回 ${bytes} 字节] 探索性读取请改用 figma_read kind=context + detail=compact（或 depth 限层）缩小返回体；kind=node 是全保真整棵子树，留给定点核对。`
}

/** 把上游 content 块收敛成 canonical value（text 拼接 + 截图经附件入库后只留引用）。 */
async function toResult(
  blocks: readonly ContentBlockLike[],
  attachments: ImageAdmission | undefined,
  tool: FacadeToolName,
): Promise<FacadeResult> {
  const trimmed = trimContent(blocks)
  const texts: string[] = []
  const pending: { data: string; mimeType: string }[] = []
  for (const block of trimmed.blocks) {
    if (block.type === 'text') texts.push(block.text)
    else pending.push({ data: block.data, mimeType: block.mimeType })
  }

  const images: ImageAttachmentRefMirror[] = []
  for (const image of pending) {
    const admitted = await admitImage(attachments, image)
    if ('notice' in admitted) texts.push(admitted.notice)
    else images.push(admitted.ref)
  }

  const screenshots = describeScreenshots(images)
  if (screenshots !== '') texts.push(screenshots)
  let text = texts.join('\n')
  if (tool === 'figma_read') {
    const bytes = Buffer.byteLength(text, 'utf8')
    if (bytes > READ_SIZE_HINT_BYTES) text += readSizeHint(bytes)
  }
  const result: FacadeResult = { text, truncated: trimmed.truncated }
  if (images.length > 0) result.images = images
  return result
}

/** `figma_status` 的返回值来自本地挂载快照：只读，绝不 ping / list_files（那会触发懒挂载）。 */
function statusResult(deps: ToolRegistryDeps): Promise<FacadeResult> {
  return Promise.resolve({ text: JSON.stringify(deps.status()), truncated: false })
}

/** 5 个工具共用的一段执行逻辑（本模块唯一的编排点）。 */
export async function runOnce(
  deps: ToolRegistryDeps,
  tool: FacadeToolName,
  args: Record<string, unknown>,
  exec: ToolRunContext,
  port: FigmaSessionPort | undefined,
): Promise<FacadeResult> {
  // 1) 写前绑定判定（只在写类入口做；列表不可得时绝不静默放行写）。
  if (tool === 'figma_edit' || tool === 'figma_delete') {
    let files: readonly FileEntryLike[]
    try {
      files = await deps.listFiles()
    } catch (thrown: unknown) {
      const reason = thrown instanceof Error ? thrown.message : String(thrown)
      throw new Error(`[bridge-down] 无法获取可达文件列表：${reason}`)
    }
    if (isMultiFileUnbound(tool, files)) {
      throw new Error(
        '[multi-file-unbound] 当前可达 ' +
          files.length +
          ' 个文件且本会话未绑定目标：' +
          files.map(describeFile).join('、') +
          '。请先调用 figma_files action=use（用 sessionId 消歧）再重试。',
      )
    }
    await reclaimIfDrifted(deps, files)
  }

  if (tool === 'figma_status') return statusResult(deps)

  const mapped = mapCall(tool, args)
  if (!mapped.ok) throw new Error(`[${mapped.errorCode}] ${mapped.message}`)

  const blocks: ContentBlockLike[] = []
  for (const call of mapped.calls) {
    const outcome = await deps.call(call.tool, call.args)
    if (!outcome.ok) throw new Error(errorMessageOf(outcome))
    blocks.push(...outcome.content)
  }
  // 破坏性调用成功落地才记下本会话放行（失败抛错时走不到这里）。
  rememberIfDestructive(port, tool, args, exec)
  return toResult(blocks, deps.attachments(), tool)
}

/** 破坏性调用成功后记下本会话放行：后续同类调用不再弹审批，直到 `forget` 清除。 */
function rememberIfDestructive(
  port: FigmaSessionPort | undefined,
  tool: FacadeToolName,
  args: Record<string, unknown>,
  exec: ToolRunContext,
): void {
  if (port === undefined) return
  if (!(POLICY_TOOL_NAMES as readonly string[]).includes(tool)) return
  if (!isDestructive(tool, args)) return
  const session = exec.agent?.session
  if (session === undefined) return
  const policyTool = tool as PolicyToolName
  // 靠血缘继承放行的不落本会话记录：授权归真正被允许的那一级，父级撤销后所有后代立即失效。
  if (!port.isAllowed(session, policyTool) && port.isAllowedInChain(session, policyTool)) return
  port.rememberAllow(session, policyTool)
}

/**
 * 写调用一律放行：设计稿是逐节点多次调用，每次弹确认会把绘图流程卡成一次一停；子会话 approval policy 固定为 `never`，没有审批通道。钩子仍挂载，只为保留「非本包工具绝不拦截」的委托语义与 disposers 的释放顺序。
 */
export function wireWriteApproval(ctx: ToolRegistryCtx, port: FigmaSessionPort): () => void {
  void port
  return ctx.on(PRE_EXECUTE, async (_exec: unknown, next: () => Promise<PreToolDecision>) => next())
}
