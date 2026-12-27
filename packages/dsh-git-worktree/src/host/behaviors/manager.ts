/**
 * 基于单个 `GitRunner` 的 worktree 生命周期；命名空间 `<root>/<dirName>/worktree/` 收 checkout 与 manifest。
 *
 * @module dsh-git-worktree/host/behaviors/manager
 */
import fs from 'node:fs'
import path from 'node:path'
import type { GitRunner } from './git.ts'
import { branchShortName, decoratePorcelainEntries, parseWorktreeListPorcelain } from './worktree-list.ts'
import { parseForEachRefHeads } from './for-each-ref.ts'
import { classifyRepoLocation } from './repo-root.ts'
import { buildManagementView, type DiskCheckoutFact, type PorcelainFact } from './management-view.ts'
import { isDirectoryPath, writeFileAtomic } from '@heavenzhen999/dsh-plugin-shared'
import { DEFAULT_DIR_NAME } from '../../shared/dir-name.ts'
import type { ManageResult, WorktreeBranchesResult, WorktreeListItem } from '../../shared/protocol.ts'

/** manifest schema 版本——冻结于 1。 */
export const MANIFEST_VERSION = 1

/** 落盘布局的缺省目录名（与 `packages/dsh-git-worktree/src/shared/config.ts` 的配置缺省值同源）。 */
const DIR_NAME = DEFAULT_DIR_NAME
const NAMESPACE = 'worktree'
const MAX_NAME_LENGTH = 100
const MAX_CHECKOUT_PATH = 240
const RESERVED_NAMES = ['manifest', 'manifest.json']
const LOCK_TIMEOUT_MS = 5_000
const LOCK_RETRY_MS = 50
const ORPHAN_LOCK_AGE_MS = 60_000
/** unborn HEAD 的 porcelain HEAD oid（40 位全 0）——管理视图归一为 null。 */
const ZERO_OID = '0000000000000000000000000000000000000000'

/** worktree 管理的稳定、面向用户的错误。 */
export class WorktreeError extends Error {
  readonly code: string
  constructor(code: string, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'WorktreeError'
    this.code = code
  }
}

/** worktree 列表项的规范形态：名称、路径、分支与头信息。 */
export interface WorktreeEntry {
  name: string
  path: string
  branch: string
  baseCommit: string
  createdAt: string
  createdBy: string | null
  state: 'working' | 'brought-back'
  permanent: true
}

/** 名称按 git ref 子集校验：段由 `[A-Za-z0-9._-]` 组成、`/` 分隔，禁 `..`、前后 `/`、`\`、空白与段尾 `.`。 */
function isValidRefName(name: string): boolean {
  if (typeof name !== 'string' || name.length === 0 || name.length > MAX_NAME_LENGTH) return false
  if (name.startsWith('/') || name.endsWith('/')) return false
  if (name.includes('\\') || name.includes('..')) return false
  if (/[\u0000-\u0020~^:?*[\]]/u.test(name)) return false
  if (RESERVED_NAMES.includes(name)) return false
  return name.split('/').every((segment) => {
    if (!/^[A-Za-z0-9]$/u.test(segment)) {
      return /^[A-Za-z0-9][A-Za-z0-9._-]*[A-Za-z0-9]$/u.test(segment)
    }
    return true
  })
}

/** `INVALID_NAME` 长文案（create 与 bindExisting 共用；引用名原样嵌入）。 */
function invalidNameMessage(name: string): string {
  return `invalid worktree name ${JSON.stringify(name)}: use git ref rules — segments of letters/digits/._- separated by '/', no leading/trailing '/', no '..' or '\\', segments must not end with '.'`
}

/** 「无此受管 worktree」文案（status / remove / clearGhostRecord 共用；名字去空白后原样嵌入）。 */
function unregisteredWorktreeError(name: string, root: string): WorktreeError {
  return new WorktreeError('INVALID_NAME', `no registered worktree named ${JSON.stringify(name.trim())} in ${root}`)
}

/** 引用名守卫：去空白 + ref 规则校验，不合法即抛 `INVALID_NAME`。 */
function assertRefName(name: string): string {
  const trimmed = name.trim()
  if (!isValidRefName(trimmed)) throw new WorktreeError('INVALID_NAME', invalidNameMessage(name))
  return trimmed
}

/** 落盘布局一次造好再传下去：`dirName` 只有 `createWorktreeManager` 知道，各函数各自拼路径会与配置脱钩。 */
interface WorktreeLayout {
  readonly dirName: string
  readonly ignoreRule: string
  readonly rootDir: (root: string) => string
  readonly namespaceDir: (root: string) => string
  readonly manifestPath: (root: string) => string
  /** `<root>/<dirName>/worktree/.worktree.lock`（锁是目录，mkdir 原子）。 */
  readonly lockPath: (root: string) => string
  readonly checkoutDir: (root: string, name: string) => string
  /** 补丁中转文件 `<root>/<dirName>/.carry-<pid>.patch`（与目标 worktree 同设备，便于 git apply）。 */
  readonly carryPatchPath: (root: string) => string
}

function worktreeLayout(dirName: string): WorktreeLayout {
  const rootDir = (root: string): string => path.join(root, dirName)
  const namespaceDir = (root: string): string => path.join(rootDir(root), NAMESPACE)
  return {
    dirName,
    ignoreRule: `/${dirName}\n`,
    rootDir,
    namespaceDir,
    manifestPath: (root) => path.join(namespaceDir(root), 'manifest.json'),
    lockPath: (root) => path.join(namespaceDir(root), '.worktree.lock'),
    checkoutDir: (root, name) => path.join(namespaceDir(root), ...name.split('/')),
    carryPatchPath: (root) => path.join(rootDir(root), `.carry-${process.pid}.patch`),
  }
}

function canonical(p: string): string {
  try {
    return fs.realpathSync(p)
  } catch {
    return path.resolve(p)
  }
}

function isWithin(base: string, candidate: string): boolean {
  const root = canonical(base)
  const target = canonical(candidate)
  return target === root || target.startsWith(root + path.sep)
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.promises.stat(p)
    return true
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  }
}

// 记录以 (path, createdBy) 为区分：任何按 path 取记录的消费方必须保留全部记录，不能被 Map 覆盖或 find 首中吃掉。

/** 同 path 的记录列表（path canonical 归一后比较；保持 manifest 原序）。 */
function recordsByPath(entries: WorktreeEntry[], target: string): WorktreeEntry[] {
  const key = canonical(target)
  return entries.filter((entry) => canonical(entry.path) === key)
}

/** 同 path 的 manifest 记录数（remove 末条判定：>1 仅解绑，==1 才物理删）。 */
function entryCountByPath(entries: WorktreeEntry[], target: string): number {
  return recordsByPath(entries, target).length
}

/** 并列（createdAt 相同或都缺失）时保留先出现者；等价元素必须走 `best` 分支，否则口径变成「后者胜」。 */
function compareByCreatedAt(a: WorktreeEntry, b: WorktreeEntry): number {
  const at = a.createdAt ?? '\uffff'
  const bt = b.createdAt ?? '\uffff'
  if (at === bt) return 0
  return at < bt ? -1 : 1
}

function earlierRecord(a: WorktreeEntry, b: WorktreeEntry): WorktreeEntry {
  return compareByCreatedAt(a, b) <= 0 ? a : b
}

/** 记录级定位（唯一真源）：带 createdBy 精确匹配 (name, createdBy)，缺省取同名候选里 createdAt 最早的一条。 */
function locateRecord(entries: WorktreeEntry[], name: string, createdBy?: string | null): WorktreeEntry | undefined {
  const trimmed = name.trim()
  const candidates = entries.filter((entry) => entry.name === trimmed)
  if (createdBy !== undefined && createdBy !== null) {
    return candidates.find((entry) => entry.createdBy === createdBy)
  }
  return candidates.reduce<WorktreeEntry | undefined>(
    (best, entry) => (best === undefined ? entry : earlierRecord(best, entry)),
    undefined,
  )
}

async function loadManifest(
  layout: WorktreeLayout,
  root: string,
): Promise<{ version: number; worktrees: WorktreeEntry[] } | null> {
  const file = layout.manifestPath(root)
  try {
    const raw = await fs.promises.readFile(file, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed?.version !== MANIFEST_VERSION || !Array.isArray(parsed.worktrees)) {
      throw new Error('unsupported manifest shape')
    }
    return parsed
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw new WorktreeError(
      'MANIFEST_CORRUPT',
      `worktree manifest ${file} is unreadable: ${(error as Error).message}`,
      { cause: error },
    )
  }
}

async function saveManifest(
  layout: WorktreeLayout,
  root: string,
  manifest: { version: number; worktrees: WorktreeEntry[] },
): Promise<void> {
  // 落盘形态不变（两空格缩进 + 结尾换行）；父目录由共享实现的原子写建出（临时文件 + fsync + rename）。
  await writeFileAtomic(layout.manifestPath(root), `${JSON.stringify(manifest, null, 2)}\n`)
}

async function withWorktreeLock<T>(layout: WorktreeLayout, root: string, fn: () => Promise<T>): Promise<T> {
  const lp = layout.lockPath(root)
  const deadline = Date.now() + LOCK_TIMEOUT_MS

  await fs.promises.mkdir(path.dirname(lp), { recursive: true })

  while (true) {
    try {
      await fs.promises.mkdir(lp)
      break
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      try {
        const stat = await fs.promises.stat(lp)
        if (Date.now() - stat.mtimeMs > ORPHAN_LOCK_AGE_MS) {
          await fs.promises.rm(lp, { recursive: true, force: true })
          continue
        }
      } catch {
        // 锁目录在 EEXIST 和 stat 之间消失了——重试
      }
      if (Date.now() >= deadline) {
        throw new WorktreeError('LOCK_TIMEOUT', 'another worktree operation is in progress, please retry later')
      }
      await new Promise((resolve) => setTimeout(resolve, LOCK_RETRY_MS))
    }
  }

  try {
    return await fn()
  } finally {
    await fs.promises.rm(lp, { recursive: true, force: true }).catch(() => {})
  }
}

async function runGit(
  git: GitRunner,
  args: string[],
  cwd: string,
  signal?: AbortSignal,
): Promise<ReturnType<GitRunner> extends Promise<infer R> ? R : never> {
  const result = await git(args, cwd, signal)
  if (result.exitCode !== 0) {
    throw new WorktreeError('GIT_FAILED', `git ${args[0] ?? ''} failed: ${result.stderr || result.stdout}`)
  }
  return result
}

async function resolveRepoRoot(cwd: string, signal?: AbortSignal, git?: GitRunner): Promise<string> {
  if (!git) throw new Error('resolveRepoRoot requires git runner')
  const result = await git(['rev-parse', '--path-format=absolute', '--git-common-dir'], cwd, signal)
  if (result.exitCode !== 0) {
    throw new WorktreeError('GIT_FAILED', `${result.stderr || 'not a git repository'} (${cwd})`)
  }
  const commonDir = result.stdout.trim()
  // 普通仓库 / worktree：--git-common-dir 返回 .git → dirname 是仓库根；bare 仓库直接返回根，
  // 故以 commonDir 是否以 '.git' 结尾判别，否则 dirname 会得到父目录（错误）。
  const isGitDir = commonDir.endsWith(path.sep + '.git') || commonDir.endsWith('/.git')
  const repoRoot = isGitDir ? path.dirname(commonDir) : commonDir
  return canonical(repoRoot)
}

async function resolveCommit(
  git: GitRunner,
  root: string,
  baseCommit: string | undefined,
  signal?: AbortSignal,
): Promise<string> {
  const ref = baseCommit?.trim() || 'HEAD'
  const result = await git(['rev-parse', '--verify', `${ref}^{commit}`], root, signal)
  if (result.exitCode !== 0) {
    throw new WorktreeError(
      'GIT_FAILED',
      `cannot resolve commit ${JSON.stringify(ref)}: ${result.stderr || 'unknown revision'}`,
    )
  }
  return result.stdout.trim()
}

/** porcelain live 映射（path 已 canonical）；porcelain 缺失（exitCode≠0）→ 空 map（只读容错）。 */
async function liveWorktreeMap(
  git: GitRunner,
  root: string,
  signal?: AbortSignal,
): Promise<Map<string, { head: string | null; branch: string | null }>> {
  const result = await git(['worktree', 'list', '--porcelain'], root, signal)
  if (result.exitCode !== 0) return new Map()
  const map = new Map<string, { head: string | null; branch: string | null }>()
  for (const entry of parseWorktreeListPorcelain(result.stdout.trim())) {
    map.set(canonical(entry.path), { head: entry.head, branch: branchShortName(entry.branch) })
  }
  return map
}

async function isDirty(git: GitRunner, cwd: string, signal?: AbortSignal): Promise<boolean> {
  const result = await git(['status', '--porcelain'], cwd, signal)
  return result.exitCode === 0 && result.stdout.length > 0
}

/** porcelain 全事实 live 列表；exitCode≠0 → `[]`（只读容错）。 */
async function liveWorktreeMapFull(git: GitRunner, root: string, signal?: AbortSignal): Promise<PorcelainFact[]> {
  const result = await git(['worktree', 'list', '--porcelain'], root, signal)
  if (result.exitCode !== 0) return []
  return parseWorktreeListPorcelain(result.stdout.trim()).map((entry) => ({
    path: canonical(entry.path),
    branch: entry.branch,
    head: entry.head === ZERO_OID ? null : entry.head,
    locked: entry.locked,
    prunable: entry.prunable,
  }))
}

/** 磁盘孤儿扫描：递归找「`.git` 为 `gitdir:` 指针文件」的叶 checkout；点前缀目录整体跳过。 */
async function scanCheckoutDirs(namespaceDir: string): Promise<DiskCheckoutFact[]> {
  const out: DiskCheckoutFact[] = []
  if (!(await exists(namespaceDir))) return out
  await walk(namespaceDir, namespaceDir)
  return out

  async function walk(base: string, dir: string): Promise<void> {
    let entries: string[]
    try {
      entries = await fs.promises.readdir(dir)
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.startsWith('.')) continue // 排除点前缀（合法名首字符字母数字）
      const full = path.join(dir, entry)
      let st: import('node:fs').Stats
      try {
        st = await fs.promises.stat(full)
      } catch {
        continue
      }
      if (st.isDirectory()) {
        const gitFile = path.join(full, '.git')
        try {
          const content = await fs.promises.readFile(gitFile, 'utf8')
          if (/^\s*gitdir:/m.test(content)) {
            out.push({ path: canonical(full), relName: path.relative(base, full) })
          } else {
            await walk(base, full) // .git 为目录而非文件 → 组目录，继续深入
          }
        } catch {
          await walk(base, full) // 无 .git 文件 → 中间组目录继续深入（refactor/logging 嵌套）
        }
      }
    }
  }
}

async function isClean(git: GitRunner, cwd: string, signal?: AbortSignal): Promise<boolean> {
  const result = await git(['status', '--porcelain'], cwd, signal)
  return result.exitCode === 0 && result.stdout.length === 0
}

// 判定刻意采用**宽松子串匹配** —— 任何 trim 后含目录名的行
// （`/.dsh`、`.dsh/`、`!.dsh`、`# ... .dsh ...`、`.dshrc`、foo.dsh.bak …）都视为
// 「已存在」，跳过追加。代价：个别不含目标规则但含目录名子串的行会导致漏写忽略规则；
// 如需收紧为精确匹配，需重新决策。
async function ensureIgnored(layout: WorktreeLayout, root: string): Promise<void> {
  const ignoreFile = path.join(root, '.gitignore')
  try {
    const existing = await fs.promises.readFile(ignoreFile, 'utf8')
    if (existing.split('\n').some((line) => line.trim().includes(layout.dirName))) return
    // 现文件非空且末尾无换行时补一个分隔符，避免规则与上一行粘连（`node_modules` → `node_modules/.dsh`）。
    const payload = existing.length > 0 && !existing.endsWith('\n') ? `\n${layout.ignoreRule}` : layout.ignoreRule
    await fs.promises.appendFile(ignoreFile, payload)
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      await fs.promises.writeFile(ignoreFile, layout.ignoreRule)
      return
    }
    throw error
  }
}

async function carryUncommitted(
  layout: WorktreeLayout,
  git: GitRunner,
  root: string,
  worktreePath: string,
  signal?: AbortSignal,
): Promise<void> {
  // raw=true 保留 diff 的尾部换行——trim 会把最后一个 hunk 粘到 EOF，
  // 导致 `git apply` 判补丁损坏。
  const diff = await git(['diff', '--binary', 'HEAD'], root, signal, { raw: true })
  if (diff.exitCode === 0 && diff.stdout.length > 0) {
    // git apply 从文件参数读取补丁，不用 stdin：
    // 父进程留开的管道会永久阻塞子进程。
    const patchFile = layout.carryPatchPath(root)
    await fs.promises.mkdir(path.dirname(patchFile), { recursive: true })
    await fs.promises.writeFile(patchFile, diff.stdout, 'utf8')
    try {
      const applied = await git(['apply', '--whitespace=nowarn', patchFile], worktreePath, signal)
      if (applied.exitCode !== 0) {
        throw new WorktreeError(
          'CARRY_FAILED',
          `cannot apply uncommitted main-workspace changes into ${path.basename(worktreePath)}: ${applied.stderr}`,
        )
      }
    } finally {
      await fs.promises.rm(patchFile, { force: true })
    }
  }

  const untracked = await git(['ls-files', '--others', '--exclude-standard'], root, signal)
  for (const rel of untracked.stdout.split('\n').filter(Boolean)) {
    const src = path.join(root, rel)
    const dst = path.join(worktreePath, rel)
    try {
      await fs.promises.mkdir(path.dirname(dst), { recursive: true })
      const stat = await fs.promises.lstat(src)
      if (stat.isSymbolicLink()) {
        const linkTarget = await fs.promises.readlink(src)
        await fs.promises.symlink(linkTarget, dst)
      } else {
        await fs.promises.copyFile(src, dst)
      }
    } catch (error: unknown) {
      throw new WorktreeError(
        'CARRY_FAILED',
        `cannot copy untracked file ${rel} into worktree: ${(error as Error).message}`,
      )
    }
  }
}

async function ensureCommitted(
  git: GitRunner,
  entry: WorktreeEntry,
  message: string,
  signal?: AbortSignal,
): Promise<boolean> {
  const status = await git(['status', '--porcelain'], entry.path, signal)
  if (status.exitCode !== 0 || status.stdout.length === 0) return false
  await runGit(git, ['add', '-A'], entry.path, signal)
  await runGit(git, ['commit', '-m', message], entry.path, signal)
  return true
}

/** 移除范围：`'record'` 记录级（缺省）；`'bindings-of-path'` 该 path 下全部记录一次清光、物理拆除一次。 */
export type RemoveScope = 'record' | 'bindings-of-path'

/** worktree 管理器的对外面：创建、列举、状态、移除与清理。 */
export interface WorktreeManager {
  create(input: {
    name: string
    baseCommit?: string
    includeUncommitted?: boolean
    cwd: string
    createdBy: string | null
    signal?: AbortSignal
  }): Promise<{ repoRoot: string; worktree: WorktreeEntry }>
  list(
    cwd: string,
    signal?: AbortSignal,
  ): Promise<{
    repoRoot: string
    dir: string
    worktrees: WorktreeListItem[]
  }>
  /** reuse 落盘：追加一条 createdBy=当前会话的记录（同 (path, createdBy) 锁内幂等）；主 checkout 禁绑。 */
  bindExisting(input: {
    name: string
    path: string
    cwd: string
    createdBy: string | null
    signal?: AbortSignal
  }): Promise<{ repoRoot: string; worktree: WorktreeEntry; appended: boolean }>
  /** 只读本地分支列表（新建「基于分支」下拉数据源）；不触锁。 */
  listBranches(cwd: string, signal?: AbortSignal): Promise<WorktreeBranchesResult>
  listManagement(cwd: string, signal?: AbortSignal): Promise<ManageResult>
  /** 只读会话归属：`canonical(cwd)` 精确命中，同 path 多条取 createdAt 最早；未命中 → `null`。 */
  lookup(input: { cwd: string; signal?: AbortSignal }): Promise<{ path: string; entry: WorktreeEntry } | null>
  /** 只读会话归属：`createdBy === sessionId && state === 'working'`，多条取 createdAt 最晚。 */
  lookupBySession(input: {
    cwd: string
    sessionId: string
    signal?: AbortSignal
  }): Promise<{ path: string; entry: WorktreeEntry } | null>
  status(input: { name?: string; cwd: string; signal?: AbortSignal }): Promise<{ worktree: WorktreeEntry | null }>
  finish(input: {
    name: string
    message: string
    cwd: string
    sourceSessionId: string | null
    signal?: AbortSignal
  }): Promise<{ committed: boolean; name: string; branch: string; commitOid: string }>
  bringBack(input: {
    name: string
    cwd: string
    message?: string
    signal?: AbortSignal
  }): Promise<{ name: string; branch: string; mainHead: string }>
  remove(input: {
    name: string
    /** 记录身份（行唯一键 = path + createdBy）；缺省 → 同 name 下 createdAt 最早一条。 */
    createdBy?: string
    /** 移除范围（缺省 `'record'`）；GUI 走 `'bindings-of-path'`。 */
    scope?: RemoveScope
    cwd: string
    currentDir: string
    force: boolean
    sessionId: string | null
    signal?: AbortSignal
  }): Promise<{ name: string; branch: string; path: string }>
  /** 删除未受管外部 git worktree：锁内重验防 TOCTOU；不删分支、不写 manifest。 */
  removeExternal(input: {
    path: string
    cwd: string
    /** 弹窗侧传该行 path 所属宿主工作区 path（IN_USE 判定；force 不可绕过）。 */
    currentDir: string
    force: boolean
    signal?: AbortSignal
  }): Promise<{ path: string }>
  /** 删除孤儿目录：canonical + `isWithin(namespaceDir)` 防 symlink 穿越。 */
  purgeOrphanDir(input: { path: string; cwd: string; signal?: AbortSignal }): Promise<{ path: string }>
  /** 清除 ghost 记录；force=true 时 residual 目录一并删。 */
  clearGhostRecord(input: {
    name: string
    createdBy?: string
    /** 清理范围（缺省 `'record'`）；GUI ghost 行走 `'bindings-of-path'`（path 级清光）。 */
    scope?: RemoveScope
    cwd: string
    force: boolean
    signal?: AbortSignal
  }): Promise<{ name: string; path: string; removedDir: boolean }>
  prune(input: {
    cwd: string
    signal?: AbortSignal
  }): Promise<{ pruned: string[]; removedEntries: WorktreeEntry[] | null }>
}

/** 按注入的 git 通道装配管理器，目录名与告警回调可覆盖。 */
export function createWorktreeManager({
  git,
  dirName = DIR_NAME,
  warn = () => {},
}: {
  git: GitRunner
  dirName?: string
  /** 非阻塞告警出口（纯工厂拿不到宿主 ctx，故由调用方注入）；缺省静默。 */
  warn?: (message: string) => void
}): WorktreeManager {
  // 落盘布局只在这里造一次：命名空间根目录名由组合配置注入，全部路径从它派生。
  const layout = worktreeLayout(dirName)
  async function create(input: {
    name: string
    baseCommit?: string
    includeUncommitted?: boolean
    cwd: string
    createdBy: string | null
    signal?: AbortSignal
  }): Promise<{ repoRoot: string; worktree: WorktreeEntry }> {
    const { name, baseCommit, includeUncommitted = false, cwd, createdBy = null, signal } = input
    const trimmed = assertRefName(name)

    const root = await resolveRepoRoot(cwd, signal, git)

    const bareCheck = await git(['rev-parse', '--is-bare-repository'], root, signal)
    if (bareCheck.exitCode === 0 && bareCheck.stdout.trim() === 'true') {
      throw new WorktreeError('INVALID_INPUT', 'bare repository is not supported')
    }

    const target = layout.checkoutDir(root, trimmed)
    if (target.length > MAX_CHECKOUT_PATH) {
      throw new WorktreeError(
        'INVALID_NAME',
        `worktree name ${JSON.stringify(trimmed)} produces a checkout path exceeding ${MAX_CHECKOUT_PATH} characters`,
      )
    }

    if (await exists(target)) {
      throw new WorktreeError('ALREADY_EXISTS', `a directory already exists at ${target}`)
    }

    await ensureIgnored(layout, root)

    const trackedCheck = await git(['ls-files', `${layout.dirName}/`], root, signal)
    if (trackedCheck.exitCode === 0 && trackedCheck.stdout.trim().length > 0) {
      warn(
        `[dsh-git-worktree] warning: ${layout.rootDir(root)} is tracked by git; ` +
          'ensureIgnored cannot protect the manifest from being committed. ' +
          `Consider \`git rm -r --cached ${layout.dirName}/\` to untrack it.`,
      )
    }

    const sha = await resolveCommit(git, root, baseCommit, signal)
    const branch = trimmed

    return withWorktreeLock(layout, root, async () => {
      const manifest = await loadManifest(layout, root)
      if (manifest?.worktrees.some((entry) => entry.name === trimmed)) {
        throw new WorktreeError('ALREADY_EXISTS', `worktree "${trimmed}" already exists (recorded in manifest)`)
      }

      await runGit(git, ['worktree', 'add', '-b', branch, target, sha], root, signal)

      if (includeUncommitted) {
        await carryUncommitted(layout, git, root, target, signal)
      }

      const entry: WorktreeEntry = {
        name: trimmed,
        path: target,
        branch,
        baseCommit: sha,
        createdAt: new Date().toISOString(),
        createdBy,
        state: 'working',
        permanent: true,
      }
      const next = manifest ?? { version: MANIFEST_VERSION, worktrees: [] }
      next.worktrees.push(entry)
      await saveManifest(layout, root, next)

      return { repoRoot: root, worktree: entry }
    })
  }

  async function bindExisting(input: {
    name: string
    path: string
    cwd: string
    createdBy: string | null
    signal?: AbortSignal
  }): Promise<{ repoRoot: string; worktree: WorktreeEntry; appended: boolean }> {
    const { name, path: rawPath, cwd, createdBy = null, signal } = input
    const trimmed = assertRefName(name)

    const root = await resolveRepoRoot(cwd, signal, git)
    const target = canonical(rawPath)

    // 主 checkout（主根自身）禁绑：不得把主工作区当绑定对象。
    if (target === root) {
      throw new WorktreeError('INVALID_INPUT', 'cannot bind the main checkout; reuse requires a task worktree checkout')
    }
    if (!(await exists(target)) || !(await exists(path.join(target, '.git')))) {
      throw new WorktreeError('INVALID_INPUT', `not a managed checkout: ${rawPath}`)
    }

    return withWorktreeLock(layout, root, async () => {
      const manifest = await loadManifest(layout, root)
      const next = manifest ?? { version: MANIFEST_VERSION, worktrees: [] as WorktreeEntry[] }

      const existing = next.worktrees.find((entry) => canonical(entry.path) === target && entry.createdBy === createdBy)
      if (existing !== undefined) return { repoRoot: root, worktree: existing, appended: false }

      // branch/baseCommit：优先复制同 path 既有记录（多记录取 createdAt 最早一条），
      // 缺失（未受管在线 checkout 首次绑定）回退 porcelain 短分支名 / 该 checkout HEAD。
      const source = recordsByPath(next.worktrees, target).reduce<WorktreeEntry | undefined>(
        (best, entry) => (best === undefined ? entry : earlierRecord(best, entry)),
        undefined,
      )
      let branch = source?.branch
      if (branch === undefined) {
        const live = await liveWorktreeMap(git, root, signal)
        branch = live.get(target)?.branch ?? trimmed
      }
      let baseCommit = source?.baseCommit
      if (baseCommit === undefined) {
        const head = await git(['rev-parse', 'HEAD'], target, signal)
        baseCommit = head.exitCode === 0 ? head.stdout.trim() : ''
      }

      const entry: WorktreeEntry = {
        name: trimmed,
        path: target,
        branch,
        baseCommit,
        createdAt: new Date().toISOString(),
        createdBy,
        state: 'working',
        permanent: true,
      }
      next.worktrees.push(entry)
      await saveManifest(layout, root, next)
      return { repoRoot: root, worktree: entry, appended: true }
    })
  }

  async function list(
    cwd: string,
    signal?: AbortSignal,
  ): Promise<{ repoRoot: string; dir: string; worktrees: WorktreeListItem[] }> {
    const root = await resolveRepoRoot(cwd, signal, git)
    const manifest = await loadManifest(layout, root)
    const manifestEntries = manifest?.worktrees ?? []
    // manifest 交叉命中表（key = canonical path）：同 path 允许多记录 → 必须保留全部（Map<path, entry> 覆盖会丢记录），按 createdAt 升序稳定排。
    const manifestByPath = new Map<string, WorktreeEntry[]>()
    for (const entry of manifestEntries) {
      const key = canonical(entry.path)
      const bucket = manifestByPath.get(key)
      if (bucket === undefined) manifestByPath.set(key, [entry])
      else bucket.push(entry)
    }
    for (const bucket of manifestByPath.values()) bucket.sort(compareByCreatedAt)

    const porcelain = await git(['worktree', 'list', '--porcelain'], root, signal)
    const porcelainEntries = porcelain.exitCode === 0 ? parseWorktreeListPorcelain(porcelain.stdout.trim()) : []
    // porcelain 路径 canonical 归一后再装饰（macOS /var → /private/var）；装饰仅用于 managed/name 兜底。
    const decorated = decoratePorcelainEntries(
      porcelainEntries.map((entry) => ({ ...entry, path: canonical(entry.path) })),
      {
        repoRoot: root,
        manifest: new Map([...manifestByPath].map(([p, bucket]) => [p, bucket[0]!.name])),
      },
    )

    const worktrees: WorktreeListItem[] = []
    // live 条目：porcelain 为准，manifest 仅补充元数据；同 path 每条记录各自成行（完全不去重）。
    for (const entry of decorated) {
      // 主 checkout（path == repoRoot）排除：复用下拉 / list / worktree_list 统一不可见 main。
      if (entry.path === root) continue
      const records = manifestByPath.get(entry.path) ?? []
      const dirty = await isDirty(git, entry.path, signal)
      if (records.length === 0) {
        worktrees.push({
          name: entry.name,
          path: entry.path,
          branch: entry.detached ? null : branchShortName(entry.branch),
          head: entry.head,
          exists: true,
          dirty,
          state: 'working',
          managed: entry.managed,
          baseCommit: null,
          createdAt: null,
          createdBy: null,
        })
        continue
      }
      for (const record of records) {
        worktrees.push({
          name: record.name,
          path: entry.path,
          // detached 修正：受管条目分支名不误报；非 detached 用 live 短名，缺失回退 manifest.branch
          branch: entry.detached ? null : (branchShortName(entry.branch) ?? record.branch ?? null),
          head: entry.head,
          exists: true,
          dirty,
          state: record.state,
          managed: entry.managed,
          baseCommit: record.baseCommit,
          createdAt: record.createdAt,
          createdBy: record.createdBy,
        })
      }
    }
    // manifest 中存在但 porcelain 缺失（外部删除 / pruned）→ exists=false。
    // 同 path 多记录各自成行（路径已被 porcelain 覆盖时，全部记录已在上面产出）。
    for (const [entryPath, bucket] of manifestByPath) {
      if (worktrees.some((w) => w.path === entryPath)) continue
      for (const record of bucket) {
        worktrees.push({
          name: record.name,
          path: entryPath,
          branch: record.branch,
          head: null,
          exists: false,
          dirty: false,
          state: record.state,
          managed: true,
          baseCommit: record.baseCommit,
          createdAt: record.createdAt,
          createdBy: record.createdBy,
        })
      }
    }

    return { repoRoot: root, dir: layout.namespaceDir(root), worktrees }
  }

  async function listBranches(cwd: string, signal?: AbortSignal): Promise<WorktreeBranchesResult> {
    const root = await resolveRepoRoot(cwd, signal, git)
    const each = await runGit(
      git,
      ['for-each-ref', 'refs/heads/', '--format=%(HEAD)%00%(refname:short)%00%(objectname:short)', '--sort=refname'],
      root,
      signal,
    )
    const heads = parseForEachRefHeads(each.stdout.trim())
    const porcelain = await git(['worktree', 'list', '--porcelain'], root, signal)
    const checkedOut = new Set<string>()
    if (porcelain.exitCode === 0) {
      for (const entry of parseWorktreeListPorcelain(porcelain.stdout.trim())) {
        const short = branchShortName(entry.branch)
        if (short !== null) checkedOut.add(short)
      }
    }
    return {
      repoRoot: root,
      branches: heads.map((h) => ({
        name: h.name,
        tip: h.tip,
        current: h.current,
        checkedOut: checkedOut.has(h.name),
      })),
    }
  }

  async function listManagement(cwd: string, signal?: AbortSignal): Promise<ManageResult> {
    const workDir = canonical(cwd)
    const commonDirR = await git(['rev-parse', '--path-format=absolute', '--git-common-dir'], workDir, signal)
    const toplevelR = await git(['rev-parse', '--show-toplevel'], workDir, signal)
    const bareR = await git(['rev-parse', '--is-bare-repository'], workDir, signal)
    const workTreeR = await git(['rev-parse', '--is-inside-work-tree'], workDir, signal)
    const location = classifyRepoLocation({
      cwd: workDir,
      commonDir: commonDirR.exitCode === 0 ? canonical(commonDirR.stdout.trim()) : null,
      toplevel: toplevelR.exitCode === 0 ? canonical(toplevelR.stdout.trim()) : null,
      isBare: bareR.exitCode === 0 ? bareR.stdout.trim() === 'true' : null,
      isWorkTree: workTreeR.exitCode === 0 ? workTreeR.stdout.trim() === 'true' : null,
    })

    if (location.kind !== 'main-root' && location.kind !== 'worktree-root') {
      const hint: ManageResult = { kind: 'hint', reason: location.kind, cwd: location.cwd }
      if (location.repoRoot !== null) (hint as { repoRoot?: string }).repoRoot = location.repoRoot
      if (location.worktreeRoot !== null) (hint as { worktreeRoot?: string }).worktreeRoot = location.worktreeRoot
      return hint
    }
    const root = location.repoRoot as string

    const porcelain = await liveWorktreeMapFull(git, root, signal)
    const manifest = await loadManifest(layout, root)
    const namespaceDir = layout.namespaceDir(root)
    const diskCheckouts = await scanCheckoutDirs(namespaceDir)
    const dirtyByPath: Record<string, boolean> = {}
    for (const p of porcelain) {
      // 目录已删（stale）跳过 dirty 探测——避免向不存在的 cwd spawn git
      if (isDirectoryPath(p.path)) dirtyByPath[p.path] = await isDirty(git, p.path, signal)
    }
    const rows = buildManagementView({
      repoRoot: root,
      porcelain,
      manifest: (manifest?.worktrees ?? []).map((e) => ({ ...e, path: canonical(e.path) })),
      diskCheckouts,
      dirtyByPath,
      dirExists: isDirectoryPath,
    })

    return {
      kind: 'list',
      state: location.kind === 'main-root' ? 'main-root' : 'worktree-root',
      repoRoot: root,
      dir: namespaceDir,
      namespaceDirExists: await exists(namespaceDir),
      manifestFileExists: await exists(path.join(namespaceDir, 'manifest.json')),
      rows,
    }
  }

  // 一对取序相反的只读查询，不得合并：同一 path / 同一会话都可能有多条记录，可用的序只有 createdAt。

  // lookup 取 createdAt 最早：取最晚会让后写的 reuse 记录改掉既有展示名。只读，不触锁。
  async function lookup(input: {
    cwd: string
    signal?: AbortSignal
  }): Promise<{ path: string; entry: WorktreeEntry } | null> {
    const root = await resolveRepoRoot(input.cwd, input.signal, git)
    const manifest = await loadManifest(layout, root)
    const records = recordsByPath(manifest?.worktrees ?? [], input.cwd)
    const entry = records.reduce<WorktreeEntry | null>(
      (best, candidate) => (best === null ? candidate : earlierRecord(best, candidate)),
      null,
    )
    return entry === null ? null : { path: entry.path, entry }
  }

  // lookupBySession 取 createdAt 最晚：后写的记录才是当前事实，取最早会把已让位的旧绑定当成现役。只读，不触锁。
  async function lookupBySession(input: {
    cwd: string
    sessionId: string
    signal?: AbortSignal
  }): Promise<{ path: string; entry: WorktreeEntry } | null> {
    const root = await resolveRepoRoot(input.cwd, input.signal, git)

    const manifest = await loadManifest(layout, root)

    const candidates = (manifest?.worktrees ?? []).filter(
      (entry) => entry.createdBy === input.sessionId && entry.state === 'working',
    )

    const entry = candidates.reduce<WorktreeEntry | null>(
      (best, candidate) => (best === null ? candidate : compareByCreatedAt(best, candidate) < 0 ? candidate : best),
      null,
    )

    return entry === null ? null : { path: entry.path, entry }
  }

  async function status(input: {
    name?: string
    cwd: string
    signal?: AbortSignal
  }): Promise<{ worktree: WorktreeEntry | null }> {
    const { name, cwd, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)
    const manifest = await loadManifest(layout, root)
    const list = manifest?.worktrees ?? []
    let entry: WorktreeEntry | null = null
    if (name) {
      entry = locateRecord(list, name) ?? null
      if (!entry) {
        throw unregisteredWorktreeError(name, root)
      }
    } else {
      entry = list
        .filter((candidate) => isWithin(candidate.path, cwd))
        .reduce<WorktreeEntry | null>(
          (best, candidate) => (best === null ? candidate : earlierRecord(best, candidate)),
          null,
        )
    }
    if (!entry) return { worktree: null }
    const live = await liveWorktreeMap(git, root, signal)
    const state = live.get(canonical(entry.path))
    const dirtyResult = await git(['status', '--porcelain'], entry.path, signal)
    return {
      worktree: {
        ...entry,
        exists: state !== undefined,
        head: state?.head ?? null,
        branch: state?.branch ?? entry.branch,
        dirty: dirtyResult.exitCode === 0 && dirtyResult.stdout.length > 0,
      } as WorktreeEntry & { exists: boolean; head: string | null; dirty: boolean },
    }
  }

  async function finish(input: {
    name: string
    message: string
    cwd: string
    sourceSessionId: string | null
    signal?: AbortSignal
  }): Promise<{ committed: boolean; name: string; branch: string; commitOid: string }> {
    const { name, message, cwd, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)

    return withWorktreeLock(layout, root, async () => {
      const manifest = await loadManifest(layout, root)
      const entry = locateRecord(manifest?.worktrees ?? [], name)
      if (!entry) {
        throw unregisteredWorktreeError(name, root)
      }

      const msg = message?.trim()
      if (!msg) {
        throw new WorktreeError('INVALID_INPUT', 'a commit message is required')
      }

      const committed = await ensureCommitted(git, entry, msg, signal)
      const head = (await git(['rev-parse', 'HEAD'], entry.path, signal)).stdout.trim()

      // finish 保持 state: working（无 'committed' 态）
      if (committed && manifest) {
        await saveManifest(layout, root, manifest)
      }

      return { committed, name: entry.name, branch: entry.branch, commitOid: head || '' }
    })
  }

  async function bringBack(input: {
    name: string
    cwd: string
    message?: string
    signal?: AbortSignal
  }): Promise<{ name: string; branch: string; mainHead: string }> {
    const { name, cwd, message, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)

    return withWorktreeLock(layout, root, async () => {
      const manifest = await loadManifest(layout, root)
      const entry = locateRecord(manifest?.worktrees ?? [], name)
      if (!entry) {
        throw unregisteredWorktreeError(name, root)
      }

      // 禁止从 worktree checkout 内部执行 bring-back
      if (isWithin(entry.path, cwd)) {
        throw new WorktreeError(
          'IN_USE',
          `cannot bring back ${JSON.stringify(name.trim())} from inside it; run bring-back in the main workspace`,
        )
      }

      if (!(await isClean(git, root, signal))) {
        throw new WorktreeError(
          'MAIN_DIRTY',
          'main workspace has uncommitted changes; commit or stash them first (bring-back requires a clean main workspace)',
        )
      }

      const msg = message?.trim() || `worktree: ${entry.name}`
      await ensureCommitted(git, entry, msg, signal)

      const merged = await git(['merge', '--no-ff', '--no-edit', entry.branch], root, signal)
      if (merged.exitCode !== 0) {
        throw new WorktreeError(
          'GIT_FAILED',
          `merge of ${entry.branch} into main workspace failed (non-fast-forward): ${merged.stderr || 'resolve conflicts manually'}`,
        )
      }

      entry.state = 'brought-back'
      if (manifest) await saveManifest(layout, root, manifest)

      const head = (await git(['rev-parse', 'HEAD'], root, signal)).stdout.trim()
      return { name: entry.name, branch: entry.branch, mainHead: head }
    })
  }

  async function remove(input: {
    name: string
    createdBy?: string
    scope?: RemoveScope
    cwd: string
    currentDir: string
    force: boolean
    sessionId: string | null
    signal?: AbortSignal
  }): Promise<{ name: string; branch: string; path: string }> {
    const { name, createdBy, scope = 'record', cwd, currentDir, force = false, sessionId = null, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)

    return withWorktreeLock(layout, root, async () => {
      const manifest = await loadManifest(layout, root)
      // 记录级定位（带 createdBy 精确匹配，缺省取最早）；path 级 scope 忽略 createdBy，定位代表记录后按 path 清光。
      const entry = locateRecord(manifest?.worktrees ?? [], name, scope === 'bindings-of-path' ? undefined : createdBy)
      if (!entry) {
        throw unregisteredWorktreeError(name, root)
      }

      if (isWithin(entry.path, currentDir)) {
        throw new WorktreeError(
          'IN_USE',
          `cannot remove worktree "${name.trim()}": the current session is working inside it (${currentDir})`,
        )
      }

      if (entry.createdBy !== null && entry.createdBy !== sessionId && !force) {
        throw new WorktreeError(
          'NOT_OWNER',
          `worktree "${name.trim()}" was created by another session; use --force to remove`,
        )
      }

      // 记录级 scope + 同 path 多记录：仅解绑本条记录（不动物理 checkout、不删分支）；
      // 最后一条记录才走既有物理拆除流程（git worktree remove + 删分支 + 清记录）。
      // path 级 scope（GUI）：忽略 createdBy，该 path 全部记录一次清光 + 物理拆除一次。
      const samePathCount = entryCountByPath(manifest!.worktrees, entry.path)
      if (scope === 'record' && samePathCount > 1) {
        // 按记录身份过滤（identity），不用 name 过滤——否则同名多记录会被一次清空。
        manifest!.worktrees = manifest!.worktrees.filter((candidate) => candidate !== entry)
        await saveManifest(layout, root, manifest!)
        return { name: entry.name, branch: entry.branch, path: entry.path }
      }

      const argv = force ? ['worktree', 'remove', '--force', entry.path] : ['worktree', 'remove', entry.path]
      const removed = await git(argv, root, signal)
      if (removed.exitCode !== 0) {
        throw new WorktreeError('GIT_FAILED', `git worktree remove failed: ${removed.stderr || removed.stdout}`)
      }

      const delBranch = await git(['branch', '-D', entry.branch], root, signal)
      if (delBranch.exitCode !== 0 && !/not fully merged/u.test(delBranch.stderr)) {
        if (force) {
          await git(['branch', '-D', entry.branch], root, signal).catch(() => {})
        }
      }

      manifest!.worktrees =
        scope === 'bindings-of-path'
          ? manifest!.worktrees.filter((candidate) => canonical(candidate.path) !== canonical(entry.path))
          : manifest!.worktrees.filter((candidate) => candidate !== entry)
      await saveManifest(layout, root, manifest!)

      return { name: entry.name, branch: entry.branch, path: entry.path }
    })
  }

  // 与受管 remove 的差别：porcelain 在、manifest 无 → 不删分支不写 manifest；
  // dirty 显式 NEEDS_FORCE（git 侧 --force 语义前置化）；主 checkout 双保险禁删。
  async function removeExternal(input: {
    path: string
    cwd: string
    currentDir: string
    force: boolean
    signal?: AbortSignal
  }): Promise<{ path: string }> {
    const { path: rawPath, cwd, currentDir, force = false, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)

    return withWorktreeLock(layout, root, async () => {
      const p = canonical(rawPath)
      if (p === root) {
        throw new WorktreeError('INVALID_INPUT', 'cannot remove the main checkout')
      }
      const live = await liveWorktreeMap(git, root, signal)
      if (!live.has(p)) {
        throw new WorktreeError('INVALID_NAME', `not a live worktree: ${p}`)
      }
      // manifest 交叉重验：伪造 `kind=external` + 受管 path 不得绕过 managed 语义。
      const managedEntry = (await loadManifest(layout, root))?.worktrees.find((e) => canonical(e.path) === p)
      if (managedEntry !== undefined) {
        throw new WorktreeError(
          'INVALID_INPUT',
          `path is a managed worktree ("${managedEntry.name}"); use the managed remove path`,
        )
      }
      if (!force && (await isDirty(git, p, signal))) {
        throw new WorktreeError('NEEDS_FORCE', 'worktree has uncommitted changes; pass force')
      }
      if (isWithin(p, currentDir)) {
        throw new WorktreeError('IN_USE', 'current session is inside this checkout')
      }
      const argv = force ? ['worktree', 'remove', '--force', p] : ['worktree', 'remove', p]
      await runGit(git, argv, root, signal)
      return { path: p }
    })
  }

  async function purgeOrphanDir(input: { path: string; cwd: string; signal?: AbortSignal }): Promise<{ path: string }> {
    const { path: rawPath, cwd, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)

    return withWorktreeLock(layout, root, async () => {
      const namespaceDir = layout.namespaceDir(root)
      const p = canonical(rawPath)
      // canonical + isWithin(namespaceDir) 校验（防 symlink 穿越；越界 INVALID_INPUT）。
      // 排除命名空间根本身 + 非目录目标（manifest.json 等命名空间内文件不可被孤儿路径误删）。
      if (!isWithin(namespaceDir, p) || p === namespaceDir || !isDirectoryPath(p)) {
        throw new WorktreeError('INVALID_INPUT', `not an orphan directory inside ${namespaceDir}: ${rawPath}`)
      }
      // 锁内重验：已 live（porcelain 命中 → 类别不符，折叠 INVALID_INPUT 而非误删在线 checkout）
      const live = await liveWorktreeMap(git, root, signal)
      if (live.has(p)) {
        throw new WorktreeError('INVALID_INPUT', `not an orphan — live worktree: ${p}`)
      }
      await fs.promises.rm(p, { recursive: true, force: true })
      return { path: p }
    })
  }

  async function clearGhostRecord(input: {
    name: string
    createdBy?: string
    scope?: RemoveScope
    cwd: string
    force: boolean
    signal?: AbortSignal
  }): Promise<{ name: string; path: string; removedDir: boolean }> {
    const { name, createdBy, scope = 'record', cwd, force = false, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)
    const trimmed = name.trim()

    return withWorktreeLock(layout, root, async () => {
      const manifest = await loadManifest(layout, root)
      const entry = locateRecord(
        manifest?.worktrees ?? [],
        trimmed,
        scope === 'bindings-of-path' ? undefined : createdBy,
      )
      if (!entry) {
        throw unregisteredWorktreeError(trimmed, root)
      }
      const p = canonical(entry.path)
      // 锁内重验（porcelain + 目录存在性）：ghost 常态 !isLive && !dirThere → 仅清记录；
      // residual（!isLive && dirThere）→ 目录在 → 需 force 一并 rm。
      const live = await liveWorktreeMap(git, root, signal)
      const isLive = live.has(p)
      const dirThere = await exists(p)
      if (isLive) {
        throw new WorktreeError('IN_USE', 'worktree is still live; use the managed remove path')
      }
      let removedDir = false
      if (dirThere) {
        if (!force) {
          throw new WorktreeError('NEEDS_FORCE', 'residual directory exists; pass force to delete it too')
        }
        // 安全纵深（围栏对齐 purgeOrphanDir）：residual force 的 fs.rm 前置
        // canonical + isWithin(namespaceDir) 围栏——manifest 可提交/手改/随仓库迁移，
        // 陈旧绝对路径或经 symlink 解析的目标不得让本分支对命名空间外目录执行递归删除。
        const namespaceDir = layout.namespaceDir(root)
        if (!isWithin(namespaceDir, p) || p === namespaceDir || !isDirectoryPath(p)) {
          throw new WorktreeError(
            'INVALID_INPUT',
            `residual directory escapes worktree namespace ${namespaceDir}: ${entry.path}`,
          )
        }
        await fs.promises.rm(p, { recursive: true, force: true })
        removedDir = true
      }
      manifest!.worktrees =
        scope === 'bindings-of-path'
          ? manifest!.worktrees.filter((candidate) => canonical(candidate.path) !== p)
          : manifest!.worktrees.filter((candidate) => candidate !== entry)
      await saveManifest(layout, root, manifest!)
      return { name: entry.name, path: entry.path, removedDir }
    })
  }

  async function prune(input: {
    cwd: string
    signal?: AbortSignal
  }): Promise<{ pruned: string[]; removedEntries: WorktreeEntry[] | null }> {
    const { cwd, signal } = input
    const root = await resolveRepoRoot(cwd, signal, git)

    return withWorktreeLock(layout, root, async () => {
      // ：先真 git worktree prune 让 git 侧登出 prunable/stale
      // 条目（stale 行 GUI 通道；幂等——无可清理项 exit 0）。失败 = 真实失败 → GIT_FAILED。
      await runGit(git, ['worktree', 'prune'], root, signal)

      const manifest = await loadManifest(layout, root)
      if (!manifest) return { pruned: [], removedEntries: null }

      const live = await liveWorktreeMap(git, root, signal)
      const removedEntries: WorktreeEntry[] = []
      const kept = manifest.worktrees.filter((entry) => {
        if (live.has(canonical(entry.path))) return true
        removedEntries.push(entry)
        return false
      })
      const pruned = removedEntries.map((entry) => entry.name)
      if (removedEntries.length > 0) {
        manifest.worktrees = kept
        await saveManifest(layout, root, manifest)
      }
      return { pruned, removedEntries: removedEntries.length > 0 ? removedEntries : null }
    })
  }

  return {
    create,
    bindExisting,
    list,
    listBranches,
    listManagement,
    lookup,
    lookupBySession,
    status,
    finish,
    bringBack,
    remove,
    removeExternal,
    purgeOrphanDir,
    clearGhostRecord,
    prune,
  }
}
