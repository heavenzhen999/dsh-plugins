/**
 * 跨半区数据面：服务器形状、状态五态与状态读取的三层方法；只放类型与常量，不做运行时判定（解析在 `packages/dsh-open-design-mcp/src/shared/paste.ts`，折叠在装配侧）。
 *
 * @module dsh-open-design-mcp/shared/server
 */
import type { ParseFailure, ParseResult } from './paste.ts'

/** 本插件唯一管理的 MCP 服务器名：一个值担三处事实——`servers` 下的条目键、管理器注册的 name、工具前缀 `mcp__open-design__` 的来源。 */
export const SERVER_NAME = 'open-design'

/** `servers.<name>` 条目的规格化形状（粘贴解析与自动探测的共同出口）：`cwd` 可缺省，`scriptPath` / `dataDir` 是派生展示字段，不参与注册。 */
export type ParsedServer = {
  name: typeof SERVER_NAME
  command: string
  args: string[]
  env: Record<string, string>
  cwd?: string
  scriptPath?: string
  dataDir?: string
}

/** 注册状态五态闭集；界面呈现为六形态——`idle` 按 `hasConfig` 再分「从未配置」与「已配置但停用」两支。 */
export type RegistrationState =
  | { kind: 'idle' }
  | { kind: 'unparsed'; failure: ParseFailure }
  | { kind: 'connecting' }
  | { kind: 'connected'; toolCount: number }
  | { kind: 'failed'; reason: string }

/** 状态路由的响应体（折叠态徽标与展开态配置区共用同一份快照）：`hasConfig` 与 `enabled` 独立，决定 `idle` 显示哪一支。 */
export type StatusView = {
  enabled: boolean
  hasConfig: boolean
  state: RegistrationState
  command?: string
}

/** 一次临时建连的结果：失败按上游探测阶段（`connect` / `list`）分类，超时由包装层单独标记不并入阶段；探测不触碰已注册连接，无论成败临时进程都被清理。 */
export type ProbeOutcome =
  | { ok: true; toolCount: number; toolNames: string[]; endpoint: string; durationMs: number }
  | { ok: false; stage: 'connect' | 'list'; timedOut: boolean; message: string }

/** 自动探测失败四类：前两类是安装信息读不到，后两类是端点取不到（带 `candidates`，即已尝试的绝对路径）。 */
export type DetectFailure =
  | { kind: 'no-install'; detail: string }
  | { kind: 'unreadable-install'; detail: string }
  | { kind: 'endpoint-missing'; candidates: string[] }
  | { kind: 'endpoint-not-socket'; candidates: string[] }

/** 自动探测结果：成功支给出可直接填进编辑区草稿的条目与端点，`notes` 记录采用的候选与回退痕迹；结果只进草稿，不自动提交。 */
export type DetectOutcome =
  | { ok: true; server: ParsedServer; endpoint: string; notes: string[] }
  | { ok: false; failure: DetectFailure }

/** 管理器条目的扁平视图（由 `list()` 的嵌套条目摊平）：`toolCount` 只在已连接支存在，`reason` 取上游 `lastError` 的可读文本。 */
export type ManagedServerView = {
  name: string
  state: string
  toolCount?: number
  reason?: string
}

/** 当前生效的配置视图：解析结果不落盘，`parsed` 由原文每次重放得出；停用不清除已存原文，重新启用即按同一次解析生效。 */
export type ResolvedConfigView = {
  enabled: boolean
  parsed: ParseResult | null
}

/** 状态读取的注入契约：折叠次序固定——`getMountError()` 非空优先判失败（优先于「无条目」）。 */
export type StatusReaders = {
  getResolved(): ResolvedConfigView
  getViews(): ManagedServerView[]
  getMountError(): string | null
}
