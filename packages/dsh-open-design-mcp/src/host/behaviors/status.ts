/**
 * 状态聚合：把三份注入读数折叠成五态。折叠次序固定不得调换——`getMountError()` 非空优先判 `failed`（注册失败时管理器里没有条目，落到后面会误判成「连接中」）；`failed` 的 `reason` 缺失留空串，兜底文案由界面按 state 取。
 *
 * @module dsh-open-design-mcp/host/behaviors/status
 */
import { SERVER_NAME } from '../../shared/server.ts'
import type {
  ManagedServerView,
  RegistrationState,
  ResolvedConfigView,
  StatusReaders,
  StatusView,
} from '../../shared/server.ts'

/** 把三份读数折叠成 `StatusView`：每个读取器至多调一次，管理器视图只在走到无条目那步才取；纯函数，畸形读数（缺 `toolCount`）按 0 兜底，不臆造也不降级。 */
export function readStatus(readers: StatusReaders): StatusView {
  const resolved = readers.getResolved()
  const mountError = readers.getMountError()

  const parsed = resolved.parsed
  const hasConfig = parsed !== null
  const command = resolved.enabled && parsed !== null && parsed.ok ? parsed.server.command : undefined

  const state = foldState(resolved, mountError, readers.getViews)

  return {
    enabled: resolved.enabled,
    hasConfig,
    state,
    ...(command === undefined ? {} : { command }),
  }
}
function foldState(
  resolved: ResolvedConfigView,
  mountError: string | null,
  getViews: () => ManagedServerView[],
): RegistrationState {
  // ① 挂载错误优先：管理器里没有条目也要判失败，不能落到「连接中」或「未启用」
  if (mountError !== null && mountError !== '') return { kind: 'failed', reason: mountError }

  // ② 无配置或原文为空
  const parsed = resolved.parsed
  if (parsed === null) return { kind: 'idle' }

  // ③ 已配置但停用（原文仍在，由 hasConfig 区分两支 idle）
  if (!resolved.enabled) return { kind: 'idle' }

  // ④ 解析失败
  if (!parsed.ok) return { kind: 'unparsed', failure: parsed.failure }

  // ⑤ 无条目或首连中（管理器视图到这里才读：挂载失败时管理器里本来就没有条目）
  const view = getViews().find((item) => item.name === SERVER_NAME)
  if (view === undefined || view.state === 'connecting') return { kind: 'connecting' }

  // ⑥ 已连上：toolCount 只在本支存在
  if (view.state === 'connected') return { kind: 'connected', toolCount: view.toolCount ?? 0 }

  // ⑦ 其余一律 failed；reason 缺失时留空串（兜底文案归界面层）
  return { kind: 'failed', reason: view.reason ?? '' }
}
