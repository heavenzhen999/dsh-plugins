/**
 * 管理视图行合成：porcelain ∪ manifest ∪ 磁盘扫描按 canonical path 去重，四维谓词归一 5 态（常态 null）。
 *
 * @module dsh-git-worktree/host/behaviors/management-view
 */
import path from 'node:path'
import type { WorktreeAdminStatus, WorktreeManageItem } from '../../shared/protocol.ts'
import { branchShortName } from './worktree-list.ts'

/** porcelain 事实面（path 已 canonical）。 */
export interface PorcelainFact {
  path: string
  /** 完整 ref refs/heads/... 或 null（detached / unborn 无分支）。 */
  branch: string | null
  head: string | null
  locked: boolean
  prunable: string | null
}

/** manifest 事实面（path 已 canonical）。 */
export interface ManifestFact {
  name: string
  path: string
  branch: string
  state: 'working' | 'brought-back'
  baseCommit: string
  createdAt: string
  createdBy: string | null
}

/** 磁盘 checkout 事实面（path 已 canonical）。 */
export interface DiskCheckoutFact {
  path: string
  /** relpath(namespaceDir → dir)；可含斜杠（如 worktree/auto-xxx）。 */
  relName: string
}

/** 管理视图的输入面：仓库根与 porcelain 解析结果。 */
export interface ManagementViewInput {
  repoRoot: string
  porcelain: PorcelainFact[]
  manifest: ManifestFact[]
  diskCheckouts: DiskCheckoutFact[]
  /** path(canonical) → dirty（manager 逐行 git status 采集；不在表内视为 false）。 */
  dirtyByPath: Record<string, boolean>
  dirExists: (p: string) => boolean
}

/** 受管前缀判定：manifest 交叉命中 或 path 前缀 `<repoRoot>/.dsh/worktree/`。 */
function withinNamespace(repoRoot: string, candidate: string): boolean {
  const prefix = path.join(repoRoot, '.dsh', 'worktree') + path.sep
  return candidate.startsWith(prefix)
}

/** 归一状态（G=porcelain 命中, D=dirExists, M=manifest 命中）：仅异常态产出状态值，不到达组合一律 null。 */
function toStatus(g: boolean, d: boolean, m: boolean, isMain: boolean, locked: boolean): WorktreeAdminStatus | null {
  if (isMain) return 'main' // isMain 优先，忽略谓词
  if (locked) return 'locked-overlay' // 在 main 判定后、其余前
  if (g && !d) return 'stale' // git 登记但目录不存在 → 整仓 prune
  if (!g && d && m) return 'residual' // manifest 有 + 目录在但 git 不认
  if (!g && d && !m) return 'orphan' // 磁盘孤儿目录
  return null
}

/** 代表记录：createdAt 最早的一条（缺失 createdAt 视为最晚；同刻取先出现者）。 */
function representativeRecord(records: ManifestFact[]): ManifestFact | null {
  if (records.length === 0) return null
  return records.reduce((best, current) => {
    const bestAt = best.createdAt ?? '\uffff'
    const currentAt = current.createdAt ?? '\uffff'
    return currentAt < bestAt ? current : best
  })
}

/** 绑定会话数：该 path 下 createdBy 非空的**去重**条数。 */
function countBindings(records: ManifestFact[]): number {
  const ids = new Set<string>()
  for (const record of records) {
    if (record.createdBy !== null && record.createdBy !== undefined) ids.add(record.createdBy)
  }
  return ids.size
}

/** 同 path 只出一行（上屏取代表记录、谓词按 path 级重算）；行序 = porcelain 序 → manifest 缺集 → disk 孤儿。 */
export function buildManagementView(input: ManagementViewInput): WorktreeManageItem[] {
  const rows: WorktreeManageItem[] = []
  // 同 path 允许多绑定记录（区分键 = path + createdBy）。
  const coveredPaths = new Set<string>()
  const recordsByPath = new Map<string, ManifestFact[]>()
  for (const m of input.manifest) {
    const bucket = recordsByPath.get(m.path)
    if (bucket === undefined) recordsByPath.set(m.path, [m])
    else bucket.push(m)
  }

  for (const p of input.porcelain) {
    const records = recordsByPath.get(p.path) ?? []
    const rep = representativeRecord(records)
    const isMain = p.path === input.repoRoot
    const d = input.dirExists(p.path)
    rows.push({
      name: rep === null ? (branchShortName(p.branch) ?? path.basename(p.path)) : rep.name,
      path: p.path,
      branch: branchShortName(p.branch),
      head: p.head,
      isMain,
      managed: rep !== null || withinNamespace(input.repoRoot, p.path),
      dirty: d ? (input.dirtyByPath[p.path] ?? false) : false,
      state: rep === null ? 'working' : rep.state,
      inGitLs: true,
      dirExists: d,
      inManifest: rep !== null,
      manifestDirExists: records.some((r) => input.dirExists(r.path)),
      locked: p.locked,
      prunable: p.prunable,
      status: toStatus(true, d, rep !== null, isMain, p.locked),
      baseCommit: rep === null ? null : rep.baseCommit,
      createdAt: rep === null ? null : rep.createdAt,
      createdBy: rep === null ? null : rep.createdBy,
      sessionCount: countBindings(records),
    })
    coveredPaths.add(p.path)
  }

  for (const [recordPath, records] of recordsByPath) {
    if (coveredPaths.has(recordPath)) continue
    const rep = representativeRecord(records) as ManifestFact
    const d = input.dirExists(recordPath)
    rows.push({
      name: rep.name,
      path: recordPath,
      branch: rep.branch,
      head: null,
      isMain: false,
      managed: true,
      dirty: d ? (input.dirtyByPath[recordPath] ?? false) : false,
      state: rep.state,
      inGitLs: false,
      dirExists: d,
      inManifest: true,
      manifestDirExists: records.some((r) => input.dirExists(r.path)),
      locked: false,
      prunable: null,
      status: toStatus(false, d, true, false, false),
      baseCommit: rep.baseCommit,
      createdAt: rep.createdAt,
      createdBy: rep.createdBy,
      sessionCount: countBindings(records),
    })
    coveredPaths.add(recordPath)
  }

  for (const dc of input.diskCheckouts) {
    if (coveredPaths.has(dc.path)) continue
    rows.push({
      name: dc.relName,
      path: dc.path,
      branch: null,
      head: null,
      isMain: false,
      managed: false,
      dirty: false,
      state: 'working',
      inGitLs: false,
      dirExists: true,
      inManifest: false,
      manifestDirExists: false,
      locked: false,
      prunable: null,
      status: 'orphan',
      baseCommit: null,
      createdAt: null,
      createdBy: null,
      sessionCount: 0,
    })
    coveredPaths.add(dc.path)
  }

  return rows
}
