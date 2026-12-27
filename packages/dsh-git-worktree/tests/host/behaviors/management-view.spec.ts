/**
 * managementView.spec.ts —— buildManagementView 纯合成矩阵（fixture 冻结；注入内存表，零 fs / 零 git）。
 * 同 canonical path 多记录合并为单行，四维谓词与 sessionCount 按 path 级重算。
 */
import { describe, expect, it } from 'vitest'
import {
  buildManagementView,
  type DiskCheckoutFact,
  type ManagementViewInput,
  type ManifestFact,
  type PorcelainFact,
} from '../../../src/host/behaviors/management-view.ts'
import type { WorktreeManageItem } from '../../../src/shared/protocol.ts'

const REPO = '/repo'

function manifestFact(overrides: Partial<ManifestFact>): ManifestFact {
  return {
    name: 'x',
    path: `${REPO}/.dsh/worktree/x`,
    branch: 'x',
    state: 'working',
    baseCommit: 'abc1234',
    createdAt: '2026-09-01T00:00:00.000Z',
    createdBy: 'sess-1',
    ...overrides,
  }
}

function porcelainFact(overrides: Partial<PorcelainFact>): PorcelainFact {
  return {
    path: `${REPO}/.dsh/worktree/x`,
    branch: 'refs/heads/x',
    head: 'abc1234',
    locked: false,
    prunable: null,
    ...overrides,
  }
}

function build(opts: {
  porcelain?: PorcelainFact[]
  manifest?: ManifestFact[]
  disk?: DiskCheckoutFact[]
  dirs?: string[]
  dirty?: Record<string, boolean>
}): ManagementViewInput {
  const dirs = new Set(opts.dirs ?? [])
  return {
    repoRoot: REPO,
    porcelain: opts.porcelain ?? [],
    manifest: opts.manifest ?? [],
    diskCheckouts: opts.disk ?? [],
    dirtyByPath: opts.dirty ?? {},
    dirExists: (p) => dirs.has(p),
  }
}

describe('buildManagementView（02 · 5 态归一矩阵，常态 null）', () => {
  it('main：porcelain 主行 path == repoRoot → isMain + status main（忽略 dirty/谓词）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: REPO, branch: 'refs/heads/main', head: 'aaaa1111' })],
        dirs: [REPO],
        dirty: { [REPO]: true },
      }),
    )
    expect(rows).toHaveLength(1)
    const main = rows[0]!
    expect(main).toMatchObject({
      name: 'main',
      path: REPO,
      branch: 'main',
      head: 'aaaa1111',
      isMain: true,
      managed: false,
      dirty: true,
      state: 'working',
      inGitLs: true,
      dirExists: true,
      inManifest: false,
      manifestDirExists: false,
      locked: false,
      prunable: null,
      status: 'main',
      baseCommit: null,
      createdAt: null,
      createdBy: null,
    })
  })

  it('常态（原受管在线）：G=1 D=1 M=1 → status null；name = manifest.name，元数据透传', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: `${REPO}/.dsh/worktree/a`, branch: 'refs/heads/a' })],
        manifest: [manifestFact({ name: 'a', path: `${REPO}/.dsh/worktree/a`, state: 'brought-back' })],
        dirs: [`${REPO}/.dsh/worktree/a`],
        dirty: { [`${REPO}/.dsh/worktree/a`]: true },
      }),
    )
    expect(rows[0]).toMatchObject({
      name: 'a',
      path: `${REPO}/.dsh/worktree/a`,
      branch: 'a',
      isMain: false,
      managed: true,
      dirty: true,
      state: 'brought-back',
      inGitLs: true,
      dirExists: true,
      inManifest: true,
      manifestDirExists: true,
      status: null,
      baseCommit: 'abc1234',
      createdAt: '2026-09-01T00:00:00.000Z',
      createdBy: 'sess-1',
    })
  })

  it('常态（原外部在线）：G=1 D=1 M=0 → status null（name = 分支短名）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: `${REPO}/wt-ext`, branch: 'refs/heads/feature/x' })],
        dirs: [`${REPO}/wt-ext`],
      }),
    )
    expect(rows[0]).toMatchObject({
      name: 'feature/x',
      path: `${REPO}/wt-ext`,
      managed: false,
      status: null,
      inGitLs: true,
      dirExists: true,
      inManifest: false,
      manifestDirExists: false,
      baseCommit: null,
      createdAt: null,
      createdBy: null,
    })
  })

  it('stale：G=1 D=0（prunable 原因透传；dirty 恒 false 不跑 git）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [
          porcelainFact({
            path: `${REPO}/.dsh/worktree/b`,
            branch: 'refs/heads/b',
            prunable: 'gitdir file points to non-existent location',
          }),
        ],
        manifest: [manifestFact({ name: 'b', path: `${REPO}/.dsh/worktree/b` })],
        dirs: [],
        dirty: { [`${REPO}/.dsh/worktree/b`]: true }, // 目录无 → dirty 仍 false
      }),
    )
    expect(rows[0]).toMatchObject({
      name: 'b',
      status: 'stale',
      dirExists: false,
      inGitLs: true,
      inManifest: true,
      manifestDirExists: false,
      dirty: false,
      prunable: 'gitdir file points to non-existent location',
    })
  })

  it('常态（原仅记录）：G=0 D=0 M=1 → status null（无 git 无目录，仅 manifest 记录）', () => {
    const rows = buildManagementView(
      build({
        manifest: [manifestFact({ name: 'g', path: `${REPO}/.dsh/worktree/g`, branch: 'g' })],
        dirs: [],
      }),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      name: 'g',
      path: `${REPO}/.dsh/worktree/g`,
      branch: 'g',
      head: null,
      managed: true,
      dirty: false,
      status: null,
      inGitLs: false,
      dirExists: false,
      inManifest: true,
      manifestDirExists: false,
    })
  })

  it('residual：G=0 D=1 M=1 manifest 有 + 目录在但 git 不认', () => {
    const rows = buildManagementView(
      build({
        manifest: [manifestFact({ name: 'r', path: `${REPO}/.dsh/worktree/r` })],
        dirs: [`${REPO}/.dsh/worktree/r`],
      }),
    )
    expect(rows[0]).toMatchObject({
      name: 'r',
      status: 'residual',
      dirExists: true,
      inGitLs: false,
      inManifest: true,
      manifestDirExists: true,
      dirty: false,
    })
  })

  it('orphan：G=0 D=1 M=0 磁盘孤儿（name = relName，可含斜杠）', () => {
    const rows = buildManagementView(
      build({
        disk: [
          { path: `${REPO}/.dsh/worktree/orphan-x`, relName: 'orphan-x' },
          { path: `${REPO}/.dsh/worktree/refactor/logging`, relName: 'refactor/logging' },
        ],
      }),
    )
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      name: 'orphan-x',
      path: `${REPO}/.dsh/worktree/orphan-x`,
      branch: null,
      head: null,
      managed: false,
      dirty: false,
      state: 'working',
      status: 'orphan',
      inGitLs: false,
      dirExists: true,
      inManifest: false,
      manifestDirExists: false,
      baseCommit: null,
      createdAt: null,
      createdBy: null,
    })
    expect(rows[1]!.name).toBe('refactor/logging')
  })

  it('locked-overlay：任意行 + locked → status locked-overlay（在 main 判定后、其余前）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: `${REPO}/.dsh/worktree/l`, locked: true })],
        manifest: [manifestFact({ name: 'l', path: `${REPO}/.dsh/worktree/l` })],
        dirs: [`${REPO}/.dsh/worktree/l`],
      }),
    )
    expect(rows[0]).toMatchObject({ locked: true, status: 'locked-overlay', inGitLs: true, inManifest: true })
  })

  it('主行 locked：isMain 优先 → main（locked 仅透传布尔）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: REPO, locked: true })],
        dirs: [REPO],
      }),
    )
    expect(rows[0]).toMatchObject({ isMain: true, locked: true, status: 'main' })
  })

  it('受管前缀命中：porcelain-only 且 path 在 .dsh/worktree/ 内 → managed=true（status 仍 null）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: `${REPO}/.dsh/worktree/zz`, branch: 'refs/heads/zz' })],
        dirs: [`${REPO}/.dsh/worktree/zz`],
      }),
    )
    expect(rows[0]).toMatchObject({ managed: true, inManifest: false, status: null })
  })

  it('兄弟前缀不误判：.dsh/worktree-other/ 不在受管前缀内', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: `${REPO}/.dsh/worktree-other/x`, branch: 'refs/heads/x' })],
        dirs: [`${REPO}/.dsh/worktree-other/x`],
      }),
    )
    expect(rows[0]!.managed).toBe(false)
  })

  it('detached 行：branch null → name 回退 path basename', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: `${REPO}/wt-det`, branch: null, head: 'def4567' })],
        dirs: [`${REPO}/wt-det`],
      }),
    )
    expect(rows[0]).toMatchObject({ name: 'wt-det', branch: null, head: 'def4567' })
  })

  it('行集归并：porcelain ∪ manifest ∪ diskCheckouts 按 path 相等去重（孤儿不重复产出）', () => {
    const shared = `${REPO}/.dsh/worktree/a`
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: shared })],
        manifest: [manifestFact({ name: 'a', path: shared })],
        disk: [{ path: shared, relName: 'a' }],
        dirs: [shared],
      }),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ status: null, name: 'a' })
  })

  it('manifest-only 行 dirty：目录在时读 dirtyByPath（manager 不对其键 → 实况 false）', () => {
    const rows = buildManagementView(
      build({
        manifest: [manifestFact({ name: 'r', path: `${REPO}/.dsh/worktree/r` })],
        dirs: [`${REPO}/.dsh/worktree/r`],
        dirty: { [`${REPO}/.dsh/worktree/r`]: true }, // 采集方只键 porcelain 路径；此处验证注入键被尊重
      }),
    )
    expect(rows[0]!.dirty).toBe(true)
  })
})

describe('buildManagementView（v0.8.0 01 · 同 path 去重）', () => {
  it('装配①：porcelain 命中 + 同 path 两条 createdBy 不同记录 → 1 行、sessionCount=2、代表记录 = createdAt 最早', () => {
    const shared = `${REPO}/.dsh/worktree/a`
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: shared, branch: 'refs/heads/a' })],
        manifest: [
          manifestFact({
            name: 'a-late',
            path: shared,
            createdBy: 'sess-B',
            createdAt: '2026-09-02T00:00:00.000Z',
            state: 'brought-back',
            baseCommit: 'late999',
          }),
          manifestFact({
            name: 'a-early',
            path: shared,
            createdBy: 'sess-A',
            createdAt: '2026-09-01T00:00:00.000Z',
          }),
        ],
        disk: [{ path: shared, relName: 'a' }],
        dirs: [shared],
      }),
    )
    expect(rows).toHaveLength(1)
    const row: WorktreeManageItem = rows[0]!
    expect(row).toMatchObject({
      name: 'a-early',
      path: shared,
      branch: 'a',
      createdBy: 'sess-A',
      createdAt: '2026-09-01T00:00:00.000Z',
      baseCommit: 'abc1234',
      state: 'working',
      sessionCount: 2,
      status: null,
      inGitLs: true,
      dirExists: true,
      inManifest: true,
      manifestDirExists: true,
    })
  })

  it('装配②：createdBy=null 不计入；同 createdBy 重复记录按去重计 1', () => {
    const shared = `${REPO}/.dsh/worktree/m`
    const rows = buildManagementView(
      build({
        manifest: [
          manifestFact({ name: 'm', path: shared, createdBy: null, createdAt: '2026-09-01T00:00:00.000Z' }),
          manifestFact({ name: 'm', path: shared, createdBy: 'sess-A', createdAt: '2026-09-02T00:00:00.000Z' }),
          manifestFact({ name: 'm', path: shared, createdBy: 'sess-A', createdAt: '2026-09-03T00:00:00.000Z' }),
        ],
        dirs: [shared],
      }),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      path: shared,
      sessionCount: 1,
      status: 'residual',
      createdBy: null,
    })
  })

  it('场景：porcelain 无 + 同 path 两条记录、目录缺失 → 1 行 ghost（sessionCount=2）', () => {
    const shared = `${REPO}/.dsh/worktree/g`
    const rows = buildManagementView(
      build({
        manifest: [
          manifestFact({
            name: 'g',
            path: shared,
            branch: 'g',
            createdBy: 'sess-A',
            createdAt: '2026-09-01T00:00:00.000Z',
          }),
          manifestFact({
            name: 'g',
            path: shared,
            branch: 'g',
            createdBy: 'sess-B',
            createdAt: '2026-09-02T00:00:00.000Z',
          }),
        ],
        dirs: [],
      }),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      name: 'g',
      path: shared,
      status: null,
      sessionCount: 2,
      createdBy: 'sess-A',
      inGitLs: false,
      dirExists: false,
      inManifest: true,
      manifestDirExists: false,
    })
  })

  it('场景：porcelain 无 + 同 path 两条记录、目录存在 → 1 行 residual（谓词按 path 级）', () => {
    const shared = `${REPO}/.dsh/worktree/r`
    const rows = buildManagementView(
      build({
        manifest: [
          manifestFact({ name: 'r', path: shared, createdBy: 'sess-A', createdAt: '2026-09-01T00:00:00.000Z' }),
          manifestFact({ name: 'r', path: shared, createdBy: 'sess-B', createdAt: '2026-09-02T00:00:00.000Z' }),
        ],
        dirs: [shared],
        dirty: { [shared]: true },
      }),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      path: shared,
      status: 'residual',
      sessionCount: 2,
      dirty: true,
      inGitLs: false,
      dirExists: true,
      inManifest: true,
      manifestDirExists: true,
    })
  })

  it('场景：disk 孤儿目录无任何记录 → 1 行 orphan（sessionCount=0）', () => {
    const orphan = `${REPO}/.dsh/worktree/o`
    const rows = buildManagementView(build({ disk: [{ path: orphan, relName: 'o' }] }))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      name: 'o',
      path: orphan,
      status: 'orphan',
      sessionCount: 0,
      inManifest: false,
      dirExists: true,
      createdBy: null,
    })
  })

  it('场景：主 checkout 行（path === repoRoot，无记录）→ 1 行 main（sessionCount=0）', () => {
    const rows = buildManagementView(
      build({
        porcelain: [porcelainFact({ path: REPO, branch: 'refs/heads/main', head: 'aaaa1111' })],
        dirs: [REPO],
      }),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      path: REPO,
      isMain: true,
      status: 'main',
      sessionCount: 0,
      inManifest: false,
      createdBy: null,
    })
  })

  it('行序与去重：porcelain 序 → manifest 缺集 → disk 孤儿，每 path 恰一行', () => {
    const p1 = `${REPO}/.dsh/worktree/p1`
    const p2 = `${REPO}/.dsh/worktree/p2`
    const p3 = `${REPO}/.dsh/worktree/p3`
    const p5 = `${REPO}/.dsh/worktree/p5`
    const rows = buildManagementView(
      build({
        porcelain: [
          porcelainFact({ path: p1, branch: 'refs/heads/p1' }),
          porcelainFact({ path: p2, branch: 'refs/heads/p2' }),
        ],
        manifest: [
          // p2 的早记录排在 p3 之前：p2 位置仍取 porcelain 首发位置
          manifestFact({ name: 'p2', path: p2, createdBy: 'sess-C', createdAt: '2026-09-01T00:00:00.000Z' }),
          manifestFact({ name: 'p2-late', path: p2, createdBy: 'sess-D', createdAt: '2026-09-04T00:00:00.000Z' }),
          manifestFact({ name: 'p3', path: p3, createdBy: 'sess-A', createdAt: '2026-09-01T00:00:00.000Z' }),
          manifestFact({ name: 'p3-late', path: p3, createdBy: 'sess-B', createdAt: '2026-09-02T00:00:00.000Z' }),
        ],
        disk: [{ path: p5, relName: 'p5' }],
        dirs: [p1, p2],
      }),
    )
    expect(rows.map((r) => r.path)).toEqual([p1, p2, p3, p5])
    expect(rows.map((r) => r.name)).toEqual(['p1', 'p2', 'p3', 'p5'])
    expect(rows.map((r) => r.sessionCount)).toEqual([0, 2, 2, 0])
  })
})

describe('buildManagementView（v0.8.0 01 · sessionCount）', () => {
  it('四类行：porcelain 无记录=0 / porcelain+2 条记录=2 / ghost 1 条=1 / orphan=0', () => {
    const healthy = `${REPO}/.dsh/worktree/a`
    const ghost = `${REPO}/.dsh/worktree/g`
    const orphan = `${REPO}/.dsh/worktree/o`
    const rows = buildManagementView(
      build({
        porcelain: [
          porcelainFact({ path: REPO, branch: 'refs/heads/main' }),
          porcelainFact({ path: healthy, branch: 'refs/heads/a' }),
        ],
        manifest: [
          manifestFact({ name: 'a', path: healthy, createdBy: 'sess-A', createdAt: '2026-09-01T00:00:00.000Z' }),
          manifestFact({ name: 'a', path: healthy, createdBy: 'sess-B', createdAt: '2026-09-02T00:00:00.000Z' }),
          manifestFact({ name: 'g', path: ghost, createdBy: 'sess-C' }),
        ],
        disk: [{ path: orphan, relName: 'o' }],
        dirs: [REPO, healthy, orphan],
      }),
    )
    // 主行(main) / 常态 porcelain 带记录(a → null) / 常态仅记录(g → null) / orphan(o)
    expect(rows).toHaveLength(4)
    const byPath = new Map<string, WorktreeManageItem>(rows.map((r) => [r.path, r]))
    expect(byPath.get(REPO)!.status).toBe('main')
    expect(byPath.get(healthy)!.status).toBeNull()
    expect(byPath.get(ghost)!.status).toBeNull()
    expect(byPath.get(orphan)!.status).toBe('orphan')
    expect(byPath.get(REPO)!.sessionCount).toBe(0)
    expect(byPath.get(healthy)!.sessionCount).toBe(2)
    expect(byPath.get(ghost)!.sessionCount).toBe(1)
    expect(byPath.get(orphan)!.sessionCount).toBe(0)
  })
})
