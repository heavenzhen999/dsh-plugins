/**
 * 错误码 → 本地化文案映射：本仓消费方所需的**超集**（open 面 9 码 + worktree 面 6 码，其中 `git-failed` 内再按 5 个 admin 拒绝码做二级映射）。
 *
 * @module dsh-plugin-shared/host/i18n/error-message
 */
import { fmt } from '../i18n/text.ts'

/** 本地化取键座：调用方透传自己的 `t`（key 域由各包 locale 字典决定）。 */
export interface ErrorDetailLike {
  readonly cwd?: string
  readonly code?: string
  readonly stderr?: string
}

/** 最小错误面：OIE 的 OpenError 与 WT 的 WorktreeError 均可结构兼容。 */
export interface ErrorLike {
  readonly code?: string
  readonly message?: string
  readonly detail?: ErrorDetailLike
}

/** OpenErrorCode 8 码 → 字典 key（穷尽；新增码必须同步本表）。 */
const OPEN_ERROR_KEYS: Record<string, string> = {
  'loopback-denied': 'error.loopback-denied',
  'body-invalid': 'error.body-invalid',
  'missing-fields': 'error.missing-fields',
  'dir-missing': 'error.dir-missing',
  'entry-not-found': 'error.entry-not-found',
  'command-not-found': 'error.command-not-found',
  'spawn-failed': 'error.spawn-failed',
  'launch-failed': 'error.launch-failed',
}

const ADMIN_REJECT_KEY: Record<string, string> = {
  IN_USE: 'errorAdminInUse',
  NOT_OWNER: 'errorAdminNotOwner',
  NEEDS_FORCE: 'errorAdminNeedsForce',
  INVALID_NAME: 'errorAdminInvalidName',
  INVALID_INPUT: 'errorAdminInvalidInput',
}

/** 任意异常 → 用户可见文案。 */
export function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

/** OpenError → 本地化文案；外来未知码回落 `error.unknown`。 */
export function openErrorMessage(error: ErrorLike, t: (key: string) => string): string {
  const code = error.code
  const key = code === undefined ? undefined : OPEN_ERROR_KEYS[code]
  return t(key ?? 'error.unknown')
}

/** WorktreeError → 本地化文案（t 为当前语言坐席；detail 结构化插值）。 */
export function worktreeErrorMessage(error: ErrorLike, t: (key: string) => string): string {
  switch (error.code) {
    case 'loopback-denied':
      return t('errorLoopback')
    case 'body-invalid':
      return t('errorBodyInvalid')
    case 'missing-fields':
      return t('errorMissingFields')
    case 'dir-missing':
      return fmt(t('errorDirMissing'), { cwd: error.detail?.cwd })
    case 'not-a-git-repo':
      return fmt(t('errorNotAGitRepo'), { cwd: error.detail?.cwd })
    case 'git-failed': {
      const code = error.detail?.code ?? '?'
      const rejectKey = code !== '?' ? ADMIN_REJECT_KEY[code] : undefined
      if (rejectKey !== undefined) return t(rejectKey)
      const stderr = error.detail?.stderr
      return stderr !== undefined && stderr !== ''
        ? fmt(t('errorGitFailedDetail'), { code, stderr })
        : fmt(t('errorGitFailed'), { code })
    }
  }
  return t('error.unknown')
}

/** HTTP 层失败文案（原 git-worktree worktreeApi 的调用点形态收敛为函数）。 */
export function errorHttp(status: number, t: (key: string) => string): string {
  return fmt(t('errorHttp'), { status })
}
