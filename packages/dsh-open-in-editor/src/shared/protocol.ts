/**
 * dsh-open-in-editor — 跨半区线协议契约（唯一真源）。
 *
 * @module dsh-open-in-editor/shared/protocol
 */
import type { EditorId } from './editor-catalog.ts'

/** 路由族常量：唯一数据路径。 */
export const OPEN_IN_EDITOR_API = {
  /** 只读列出本机已装的内置编辑器（探测异常 → 空表）。 */
  editors: '/api/dsh-open-in-editor/editors',
  openEditor: '/api/dsh-open-in-editor/open-editor',
} as const

/** 内置编辑器 id：名册全量 35 项的值域（由 `EDITOR_ORDER` 推导）。 */
export type { EditorId }

/** 旧名保留作 `EditorId` 的别名：既有引用不孤立，新代码一律用 `EditorId`。 */
export type BuiltinEditorId = EditorId

/** `GET /api/dsh-open-in-editor/editors` 载荷条目：已解析的启动目标（按平台语义，见 `resolved`）。 */
export interface BuiltinEditorStatus {
  readonly id: EditorId
  /** 条目显示名：**恒等于 `id`**。 */
  readonly name: string
  /**
   * 已解析的启动目标（探测成功才有本条目；字段形状与字段名不变，只承载「去哪儿启动」）：- macOS：命中的应用包路径，
   * 启动时由系统按包打开（`open -a <bundle>`）；- 其余平台：可执行文件绝对路径，启动时直接拉起。
   */
  readonly resolved: string
  /** 最近一次成功打开记录命中本条目时为 `true`，其余为 `false`（无记录或记录不在列表时全部为 `false`）。 */
  readonly default: boolean
  /** 应用自身图标的 PNG / SVG base64 data URI；取不到或提取失败为 `null`。 */
  readonly icon: string | null
}

/** `GET /api/dsh-open-in-editor/editors` 成功载荷（空表合法；无 result 外层包装）。 */
export interface OpenEditorsPayload {
  readonly editors: readonly BuiltinEditorStatus[]
}

/** `POST /api/dsh-open-in-editor/open-editor` 请求体。 */
export interface OpenEditorRequest {
  /** 请求的编辑器 id；故意用 string —— 未知 id 必须可表达（host 回 entry-not-found）。 */
  readonly editorId: string
  /** 工作区绝对路径（host 校验为存在目录）。 */
  readonly cwd: string
}

/** 打开成功载荷（外层信封 `{ result: OpenEditorResult }`）。 */
export interface OpenEditorResult {
  readonly ok: true
  readonly editorId: EditorId
  /** host 解析出的启动目标（口径同 `BuiltinEditorStatus.resolved`）：macOS 为应用包路径，其余平台为可执行文件绝对路径。 */
  readonly resolved: string
  readonly cwd: string
}

/** 稳定错误码（8 值）。 */
export type OpenErrorCode =
  | 'loopback-denied' // 403 Host 非本部署权威
  | 'body-invalid' // 400 请求体非 JSON 对象
  | 'missing-fields' // 400 cwd/name 缺失或类型错
  | 'dir-missing' // 400 cwd 目录不存在
  | 'entry-not-found' // 400 name 未命中任何配置条目
  | 'command-not-found' // 400 可执行文件探测全败（detail.tried）
  | 'spawn-failed' // 500 spawn/解析抛出异常
  | 'launch-failed' // 502 观察窗内非零退出 / SSH 远程会话

/** 错误 detail（结构化插值参数）。 */
export interface OpenErrorDetail {
  /** command-not-found：已尝试的命令（可执行名或绝对路径）。 */
  tried?: string[]
  cwd?: string
  name?: string
  /** launch-failed：进程退出码（null 表示无码）。 */
  exitCode?: number | null
  /** launch-failed：stderr 摘要（≤500 字符）/ 语义原因（如 'ssh-session'）。 */
  stderr?: string
  /** spawn-failed / launch-failed：throw 原因摘要。 */
  reason?: string
}

/** 失败信封本体。 */
export interface OpenError {
  code: OpenErrorCode
  detail?: OpenErrorDetail
}
