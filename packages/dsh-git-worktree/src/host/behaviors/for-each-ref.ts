/**
 * `git for-each-ref refs/heads/` stdout → 结构化条目。
 *
 * @module dsh-git-worktree/host/behaviors/for-each-ref
 */

export interface ForEachRefHead {
  /** 行首 %(HEAD) === '*' → 该分支是命令执行 worktree（root）的当前 HEAD 分支。 */
  current: boolean
  name: string
  tip: string
}

/** for-each-ref stdout → 数组（空行/字段数≠3 跳过——git 版本漂移兜底，不 throw）。 */
export function parseForEachRefHeads(stdout: string): ForEachRefHead[] {
  const heads: ForEachRefHead[] = []
  for (const line of stdout.split('\n')) {
    if (line === '') continue
    const parts = line.split('\0')
    if (parts.length !== 3) continue
    heads.push({ current: parts[0] === '*', name: parts[1], tip: parts[2] })
  }
  return heads
}
