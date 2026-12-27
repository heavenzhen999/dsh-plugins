import { describe, expect, it } from 'vitest'
import { errorHttp, messageOf, openErrorMessage, worktreeErrorMessage } from '../../../src/index.ts'
import { zh as wtZh, en as wtEn } from '../../../../dsh-git-worktree/src/client/i18n/index.ts'
import { zh as oieZh, en as oieEn } from '../../../../dsh-open-in-editor/src/client/i18n/index.ts'

function makeT(dict: Record<string, string> = {}): (key: string) => string {
  return (key) => dict[key] ?? key
}

describe('messageOf', () => {
  it('Error 取 message，其余 String()', () => {
    expect(messageOf(new Error('boom'))).toBe('boom')
    expect(messageOf('plain')).toBe('plain')
    expect(messageOf(undefined)).toBe('undefined')
    expect(messageOf({ a: 1 })).toBe('[object Object]')
  })
})

describe('openErrorMessage（OIE 9 码穷尽映射）', () => {
  const cases: ReadonlyArray<readonly [string, string]> = [
    ['loopback-denied', 'error.loopback-denied'],
    ['body-invalid', 'error.body-invalid'],
    ['missing-fields', 'error.missing-fields'],
    ['dir-missing', 'error.dir-missing'],
    ['entry-not-found', 'error.entry-not-found'],
    ['command-not-found', 'error.command-not-found'],
    ['spawn-failed', 'error.spawn-failed'],
    ['launch-failed', 'error.launch-failed'],
  ]

  it('逐键映射', () => {
    for (const [code, key] of cases) {
      expect(openErrorMessage({ code }, makeT())).toBe(key)
    }
  })

  it('未知码 / 缺码 → error.unknown 兜底（真实 OIE 字典驱动，防缺键回归）', () => {
    // 兜底键必须存在于消费方真实字典（缺键 = 平台回显字面 `error.unknown` = 运行期文案错误）。
    expect('error.unknown' in oieZh).toBe(true)
    expect('error.unknown' in oieEn).toBe(true)
    const tZh = (key: string): string => oieZh[key as keyof typeof oieZh] ?? key
    const tEn = (key: string): string => oieEn[key as keyof typeof oieEn] ?? key
    expect(openErrorMessage({ code: 'weird' }, tZh)).toBe(oieZh['error.unknown'])
    expect(openErrorMessage({}, tEn)).toBe(oieEn['error.unknown'])
  })
})

describe('worktreeErrorMessage（WT 6 码 + 二级映射 + fmt 插值）', () => {
  const dict: Record<string, string> = {
    errorLoopback: '仅允许本机访问',
    errorBodyInvalid: '请求体非法',
    errorMissingFields: '缺少字段',
    errorDirMissing: '目录不存在：{cwd}',
    errorNotAGitRepo: '不是 git 仓库：{cwd}',
    errorGitFailed: 'git 失败（{code}）',
    errorGitFailedDetail: 'git 失败（{code}）：{stderr}',
    errorAdminInUse: '该 worktree 正在使用中',
  }
  const t = makeT(dict)

  it('逐键映射（含 detail 插值）', () => {
    expect(worktreeErrorMessage({ code: 'loopback-denied' }, t)).toBe('仅允许本机访问')
    expect(worktreeErrorMessage({ code: 'body-invalid' }, t)).toBe('请求体非法')
    expect(worktreeErrorMessage({ code: 'missing-fields' }, t)).toBe('缺少字段')
    expect(worktreeErrorMessage({ code: 'dir-missing', detail: { cwd: '/work' } }, t)).toBe('目录不存在：/work')
    expect(worktreeErrorMessage({ code: 'not-a-git-repo', detail: { cwd: '/work' } }, t)).toBe('不是 git 仓库：/work')
    expect(worktreeErrorMessage({ code: 'git-failed', detail: { code: 'UNKNOWN' } }, t)).toBe('git 失败（UNKNOWN）')
    expect(worktreeErrorMessage({ code: 'git-failed', detail: { code: 'X', stderr: 'fatal' } }, t)).toBe(
      'git 失败（X）：fatal',
    )
  })

  it('缺 cwd 时占位符原样保留，不落成 undefined 字样', () => {
    expect(worktreeErrorMessage({ code: 'dir-missing' }, t)).toBe('目录不存在：{cwd}')
    expect(worktreeErrorMessage({ code: 'not-a-git-repo', detail: {} }, t)).toBe('不是 git 仓库：{cwd}')
  })

  it('git-failed 的 stderr 为空串时与缺失同处理（不写出空明细）', () => {
    expect(worktreeErrorMessage({ code: 'git-failed', detail: { code: 'X', stderr: '' } }, t)).toBe('git 失败（X）')
  })

  it('git-failed 已知 admin 拒绝码优先走本地化键', () => {
    expect(worktreeErrorMessage({ code: 'git-failed', detail: { code: 'IN_USE', stderr: 'ignored' } }, t)).toBe(
      '该 worktree 正在使用中',
    )
  })

  it('缺码 / 未知码 → error.unknown 兜底（真实 git-worktree 字典驱动，防缺键回归）', () => {
    expect(worktreeErrorMessage({ code: 'git-failed' }, t)).toBe('git 失败（?）')
    // git-worktree 字典必须含 error.unknown：缺键时平台回显字面 key，真源驱动下缺键即红。
    expect('error.unknown' in wtZh).toBe(true)
    expect('error.unknown' in wtEn).toBe(true)
    const tZh = (key: string): string => wtZh[key as keyof typeof wtZh] ?? key
    const tEn = (key: string): string => wtEn[key as keyof typeof wtEn] ?? key
    expect(worktreeErrorMessage({ code: 'nope' }, tZh)).toBe(wtZh['error.unknown'])
    expect(worktreeErrorMessage({}, tEn)).toBe(wtEn['error.unknown'])
  })
})

describe('errorHttp', () => {
  it('插值 status', () => {
    expect(errorHttp(503, makeT({ errorHttp: '请求失败（HTTP {status}）' }))).toBe('请求失败（HTTP 503）')
  })
})
