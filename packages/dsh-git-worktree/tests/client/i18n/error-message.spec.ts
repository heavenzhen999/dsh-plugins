import { describe, expect, it } from 'vitest'
import { worktreeErrorMessage } from '@heavenzhen999/dsh-plugin-shared'
import { zh, en } from '../../../src/client/i18n/index.ts'
import type { WorktreeError } from '../../../src/shared/protocol.ts'

const tZh = (key: string): string => zh[key as keyof typeof zh] ?? key
const tEn = (key: string): string => en[key as keyof typeof en] ?? key

const reject = (code: string): WorktreeError => ({
  code: 'git-failed',
  detail: { code, stderr: `raw english for ${code}` },
})

describe('worktreeErrorMessage（评审 F4：admin 拒绝码本地化优先）', () => {
  it.each([
    ['IN_USE', 'errorAdminInUse'],
    ['NOT_OWNER', 'errorAdminNotOwner'],
    ['NEEDS_FORCE', 'errorAdminNeedsForce'],
    ['INVALID_NAME', 'errorAdminInvalidName'],
    ['INVALID_INPUT', 'errorAdminInvalidInput'],
  ] as const)('已知拒绝码 %s → 本地化键 %s（stderr 不注入 zh/en UI）', (code, key) => {
    const error = reject(code)
    expect(worktreeErrorMessage(error, tZh)).toBe(zh[key])
    expect(worktreeErrorMessage(error, tEn)).toBe(en[key])
    expect(worktreeErrorMessage(error, tZh)).not.toContain('raw english')
    expect(worktreeErrorMessage(error, tEn)).not.toContain('raw english')
  })

  it('未知 detail.code（GIT_FAILED/UNKNOWN/未来码）→ stderr 兜底（errorGitFailedDetail），行为不变', () => {
    const error: WorktreeError = { code: 'git-failed', detail: { code: 'GIT_FAILED', stderr: 'some git stderr' } }
    const expected = zh.errorGitFailedDetail.replace('{code}', 'GIT_FAILED').replace('{stderr}', 'some git stderr')
    expect(worktreeErrorMessage(error, tZh)).toBe(expected)
  })

  it('无 stderr 的未知码 → errorGitFailed（仅 code）', () => {
    const error: WorktreeError = { code: 'git-failed', detail: { code: 'GIT_FAILED' } }
    expect(worktreeErrorMessage(error, tZh)).toBe(zh.errorGitFailed.replace('{code}', 'GIT_FAILED'))
  })
})
