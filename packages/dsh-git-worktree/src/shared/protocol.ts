/**
 * 跨半区线协议契约（唯一真源）：host/browser 各编译一份，仅含路径常量与纯类型。
 *
 * @module dsh-git-worktree/shared/protocol
 */

/** 路由族常量：唯一数据路径。 */
export const GIT_WORKTREE_API = {
  worktrees: '/api/dsh-git-worktree/worktrees',
  /** 新建「基于分支」下拉的数据源。 */
  branches: '/api/dsh-git-worktree/branches',
  /** 只读管理视图端点；非 git 走 hint 成功态而非错误。 */
  manage: '/api/dsh-git-worktree/manage',
  /** 写端点（受管/外部/孤儿/幽灵分层删除与清理；信任围栏）。 */
  adminRemove: '/api/dsh-git-worktree/admin/remove',
  /** 写端点：整仓失效清理（git worktree prune + manifest 幽灵）。 */
  adminPrune: '/api/dsh-git-worktree/admin/prune',
  /** 只读会话归属端点（信任围栏 + 恒 200 空态）。 */
  lookup: '/api/dsh-git-worktree/lookup',
  /** 写端点：把既有 checkout 绑定到目标会话并武装 reuse 模式；信任围栏 + sessionId 存在性校验。 */
  activate: '/api/dsh-git-worktree/activate',
} as const

/** 端点请求（body，objectOnly）。cwd 由 client 从会话快照取，host 不解析会话。 */
export interface WorktreeListRequest {
  sessionId?: string
  cwd: string
}

/** 端点成功载荷条目。 */
export interface WorktreeListItem {
  /** manifest 名（受管）或分支短名 → basename（未托管）。约定 name 仅展示用。 */
  name: string
  /** checkout 绝对路径。Select 的 value 一律用 path（避免撞名）。 */
  path: string
  branch: string | null
  head: string | null
  /** git worktree list 中是否存在（prunable 条目 exists=true 但目录可能已删）。 */
  exists: boolean
  /** git status --porcelain 非空（逐条探测）。 */
  dirty: boolean
  /** manifest state：'working' | 'brought-back'。未托管条目固定 'working'。 */
  state: 'working' | 'brought-back'
  /** 受管标记：path 前缀匹配 `<repoRoot>/.dsh/worktree/` 或 manifest 交叉命中。 */
  managed: boolean
  baseCommit: string | null
  createdAt: string | null
  createdBy: string | null
}

/** 端点成功载荷。 */
export interface WorktreeListResult {
  repoRoot: string
  dir: string
  worktrees: WorktreeListItem[]
}

/** 请求体同 WorktreeListRequest。 */
export interface WorktreeBranchesRequest {
  sessionId?: string
  cwd: string
}

/** 只吃 sessionId：cwd 由 host 经 `sessions` 服务取该会话 header.cwd，client 不得传 cwd。 */
export interface WorktreeLookupRequest {
  /** 目标会话 id，非空 string；空串/非 string 一律按未命中处理。 */
  sessionId: string
}

/** `/lookup` 成功载荷（恒 200；无错误分支）。字段名与 host 服务侧 `WorktreeLookupResult` 的三字段故意不同。 */
export interface WorktreeLookupResponse {
  /** true = 该会话在 manifest 中有命中记录（`createdBy === sessionId && state === 'working'`）。 */
  isWorktree: boolean
  /** 命中时为该记录的绝对路径（canonical）；未命中恒 null。 */
  path: string | null
}

/** 四字段均须非空 string；`cwd` 由 host 侧 `resolveRepoRoot` 上溯。 */
export interface WorktreeActivateRequest {
  /** 目标会话 id；必须存在于 host 侧 sessions 服务（防任意写）。 */
  sessionId: string
  cwd: string
  /** 复用目标在 manifest 中的展示/分支名（git ref 规则）。 */
  name: string
  path: string
}

/** `/activate` 成功载荷；`appended` = 本次是否真的新增绑定（幂等复调为 `false`）。 */
export interface WorktreeActivateResult {
  sessionId: string
  name: string
  path: string
  appended: boolean
}

/** 分支条目。⚠️ 字段名纪律：勿用 head（WorktreeListItem.head 已是 oid，见上）。 */
export interface WorktreeBranch {
  /** refs/heads 短名，如 feat/add-log-msg。 */
  name: string
  tip: string
  current: boolean
  checkedOut: boolean
}

/** 分支端点成功载荷。 */
export interface WorktreeBranchesResult {
  repoRoot: string
  branches: WorktreeBranch[]
}

/** 管理行归一状态（仅保留异常态；常态不产状态 tag）。 */
export type WorktreeAdminStatus =
  | 'main' // 主 checkout（isMain；禁删；渲染在 name 行）
  | 'residual' // manifest 有 + 目录在但 git 不认：G=0 D=1 M=1 → 删目录 + 清记录（或 reattach）
  | 'stale' // porcelain 有但目录不存在：G=1 D=0 → git worktree prune
  | 'orphan' // 磁盘孤儿目录：G=0 D=1 M=0 → 删目录（强确认）
  | 'locked-overlay' // 任意行 + locked → remove/prune 禁用（提示先 unlock）

/** 管理弹窗行：管理视图专用，勿并入现 WorktreeListItem（防 面板回归）。 */
export interface WorktreeManageItem {
  /** 展示名：受管=manifest.name；未受管在线=分支短名 ?? path basename；孤儿=relpath(.dsh/worktree→dir)。 */
  name: string
  path: string
  branch: string | null
  head: string | null
  isMain: boolean
  managed: boolean
  dirty: boolean
  state: 'working' | 'brought-back'
  /** 四维谓词：porcelain 命中 / 目录存在 / manifest 命中 / manifest 记录目录存在。 */
  inGitLs: boolean
  dirExists: boolean
  inManifest: boolean
  manifestDirExists: boolean
  /** git locked / prunable（parser 已有，wire 补透传）。 */
  locked: boolean
  prunable: string | null
  status: WorktreeAdminStatus | null
  baseCommit: string | null
  createdAt: string | null
  createdBy: string | null
  /** 绑定会话数：该 path 下 manifest 记录中 createdBy 非空的去重条数（源 = manifest，非 workspaceRegistry）。 */
  sessionCount: number
}

/** `/manage` 成功载荷：判别联合（非 git/子目录走 hint 成功态而非错误）。 */
export type ManageResult =
  | {
      kind: 'list'
      state: 'main-root' | 'worktree-root'
      repoRoot: string
      dir: string
      namespaceDirExists: boolean
      manifestFileExists: boolean
      rows: WorktreeManageItem[]
    }
  | {
      kind: 'hint'
      reason: 'subdir' | 'bare' | 'git-dir' | 'not-git'
      cwd: string
      repoRoot?: string
      worktreeRoot?: string
    }

/** `/manage` 成功载荷的 result 包装（wire 信封 `{ result: … }`）。 */
export interface ManageResultEnvelope {
  result: ManageResult
}

/** `/admin/remove` kind 白名单（main 不在内 = 守卫层禁删）。 */
export type WorktreeAdminRemoveKind = 'managed' | 'external' | 'orphan' | 'ghost'

/** `/admin/remove` 请求体。 */
export interface WorktreeAdminRemoveRequest {
  /** 会话 id（可选；host 不解析会话，仅日志）。 */
  sessionId?: string
  /** 仓库内任一可解析 cwd（host resolveRepoRoot 上溯）。 */
  cwd: string
  kind: WorktreeAdminRemoveKind
  /** managed/ghost 必填（manifest 名）；external/orphan 忽略。 */
  name?: string
  /** 记录身份（行唯一键 = path + createdBy）；GUI 不传 = 该 path 下全部记录一次清光。 */
  createdBy?: string
  /** external/orphan 必填（checkout 绝对路径）；managed/ghost 忽略。 */
  path?: string
  /** 强确认：受管 NOT_OWNER / dirty、external / orphan 需 force=true。 */
  force?: boolean
}

/** `/admin/remove` 成功载荷。 */
export interface WorktreeAdminRemoveResult {
  removed: { kind: WorktreeAdminRemoveKind; name?: string; path?: string }
}

/** `/admin/remove` 业务拒绝的内部码（wire 不新增——折叠进 detail.code + HTTP 状态）。 */
export type WorktreeAdminRejectCode =
  | 'INVALID_INPUT' // 400：cwd/kind/参数组合非法、path 为 repoRoot、孤儿路径不在命名空间内
  | 'INVALID_NAME' // 400：manifest 名不存在 / 不在 porcelain
  | 'IN_USE' // 409：当前会话位于该 checkout 内（force 不可绕过）
  | 'NOT_OWNER' // 403：他人创建且无 force
  | 'NEEDS_FORCE' // 409：dirty / external / orphan 未带 force
  | 'LOCKED' // 409 语义：git worktree locked。折叠 detail.code 保留（manager 移除 locked
  // 目录时 git 单 --force 仍失败（fatal: cannot remove a locked working tree），故现存代码不经此码——
  // git 侧锁定即以 GIT_FAILED→500 呈现（locked 行 GUI 禁删，命令面 500 兜底不优化）
  | 'GIT_FAILED' // 500：git 执行失败（复用现有语义）

/** 错误码闭合枚举（wire 只传码，禁整串文案）。 */
export type WorktreeErrorCode =
  | 'loopback-denied'
  | 'body-invalid'
  | 'missing-fields'
  | 'dir-missing'
  | 'not-a-git-repo'
  | 'git-failed'

/** 错误 detail：结构化插值参数；wire 禁止整串文案。 */
export interface WorktreeErrorDetail {
  cwd?: string
  code?: string
  stderr?: string
}

/** 失败信封本体。 */
export interface WorktreeError {
  code: WorktreeErrorCode
  detail?: WorktreeErrorDetail
}
