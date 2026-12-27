/**
 * 共享工具：会话 cwd 解析与规范 JSON 渲染。
 *
 * @module dsh-git-worktree/host/behaviors/util
 */

export function sessionCwdOf(
  agent: { session?: { header?: { cwd?: string }; cwd?: string } } | undefined,
): string | undefined {
  const session = agent?.session
  if (!session) return undefined
  const fromHeader = session.header?.cwd
  if (typeof fromHeader === 'string' && fromHeader.length > 0) return fromHeader
  const fromDirect = session.cwd
  if (typeof fromDirect === 'string' && fromDirect.length > 0) return fromDirect
  return undefined
}

/** 规范的模型面向渲染器：将值作为单个 JSON 文本块输出。 */
export function renderJson(value: unknown): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value) }]
}
