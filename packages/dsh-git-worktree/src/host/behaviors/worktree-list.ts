/**
 * `git worktree list --porcelain` 输出 → 结构化条目；路径不在此 canonicalize。
 *
 * @module dsh-git-worktree/host/behaviors/worktree-list
 */
import path from 'node:path'

/** porcelain 记录（git 原样语义，不做任何缩写 / 解码）。 */
export interface PorcelainEntry {
  /** checkout 绝对路径（git 原样，%s 不引号；空格等原样保留）。 */
  path: string
  /** HEAD commit oid（非 bare 恒 40 位 hex；unborn 为全 0；bare 为 null）。 */
  head: string | null
  branch: string | null
  detached: boolean
  /** locked 标签行是否存在（reason 不 surface）。 */
  locked: boolean
  prunable: string | null
}

/** 保持 git 输出顺序；未知非空行跳过（git 版本漂移兜底），不 throw。 */
export function parseWorktreeListPorcelain(stdout: string): PorcelainEntry[] {
  const entries: PorcelainEntry[] = []
  let current: PorcelainEntry | null = null
  for (const line of stdout.split('\n')) {
    if (line === '') {
      continue
    }
    if (line.startsWith('worktree ')) {
      current = {
        path: line.slice('worktree '.length),
        head: null,
        branch: null,
        detached: false,
        locked: false,
        prunable: null,
      }
      entries.push(current)
      continue
    }
    if (current === null) {
      // 非 worktree 行先于任何记录出现（如 git 报错文本）→ 整体跳过
      continue
    }
    if (line.startsWith('HEAD ')) {
      current.head = line.slice('HEAD '.length)
    } else if (line.startsWith('branch ')) {
      // 防御：git 不并存 detached 与 branch；已见 detached 的行后不采信 branch
      if (!current.detached) current.branch = line.slice('branch '.length)
    } else if (line === 'detached') {
      current.detached = true
      current.branch = null // detached 无分支，确定性强
    } else if (line === 'locked' || line.startsWith('locked ')) {
      current.locked = true // reason 整体忽略，C 引号转义不解析
    } else if (line.startsWith('prunable ')) {
      current.prunable = line.slice('prunable '.length) // 明文 reason
    } else if (line === 'bare') {
      // 忽略（bare 无 HEAD/branch/detached；PorcelainEntry 无 bare 字段）
    }
    // 其它非空行 → 忽略（git 版本漂移兜底）
  }
  return entries
}

/** 分支短名：strip 'refs/heads/' 前缀；null → null；无前缀原样返回；strip 后为空 → null。 */
export function branchShortName(ref: string | null): string | null {
  if (ref === null) return null
  if (!ref.startsWith('refs/heads/')) return ref
  const short = ref.slice('refs/heads/'.length)
  return short === '' ? null : short
}

/** 装饰条目：PorcelainEntry + 受管判定 + 展示名。 */
export interface DecoratedWorktreeEntry extends PorcelainEntry {
  managed: boolean
  /** 受管 = manifest.name；未托管 = 分支短名 → basename(path)。name 仅展示用，Select value 一律用 path。 */
  name: string
}

/** `repoRoot` 必须是 canonical（realpath）值；纯函数，不 canonicalize、不 import fs。 */
export function decoratePorcelainEntries(
  entries: PorcelainEntry[],
  opts: { repoRoot: string; manifest: ReadonlyMap<string, string> },
): DecoratedWorktreeEntry[] {
  // 用 `path.join` 构造前缀，尾随 sep 挡掉 `.dsh/worktree-other/` 兄弟前缀误判。
  const prefix = path.join(opts.repoRoot, '.dsh', 'worktree') + path.sep
  return entries.map((entry) => {
    const managed = opts.manifest.has(entry.path) || entry.path.startsWith(prefix)
    const name = opts.manifest.get(entry.path) ?? branchShortName(entry.branch) ?? path.basename(entry.path)
    return { ...entry, managed, name }
  })
}
