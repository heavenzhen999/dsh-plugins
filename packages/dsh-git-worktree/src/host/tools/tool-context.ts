/**
 * 工具面共用的宿主 ctx 最小类型缝：`tools.register` + `sessions` 兜底查询。
 *
 * @module dsh-git-worktree/host/tools/tool-context
 */
export type CordisContext = {
  tools: { register(tool: unknown): void }
  get?(key: string): Map<string, { header?: { cwd?: string } }> | undefined
}
