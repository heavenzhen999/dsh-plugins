/**
 * forEachRef.spec.ts —— for-each-ref 解析纯函数单测（fixture 冻结）+ 真实 git 场景（照 worktreeList.spec.ts 模板）。
 * 输入约定：runner trim 后的 stdout（无尾随空行）。
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createProcessRunner } from '../../../src/host/behaviors/git.ts'
import { parseForEachRefHeads } from '../../../src/host/behaviors/for-each-ref.ts'

// 冻结 fixture（git 2.50.1 实测；NUL 分隔三字段，%HEAD 为 '*' 或单空格）

const FIXTURE_CURRENT_FIRST = [
  '*\0main\0c6bbd13',
  ' \0feat/add-log-msg\0c6bbd13',
  ' \0worktree/auto-abc12345\0c6bbd13',
].join('\n')

const FIXTURE_NO_CURRENT = [' \0feat/x\0abc1234', ' \0feat/y\0def5678'].join('\n')

const FIXTURE_EMPTY = ''
const FIXTURE_GARBAGE = 'fatal: not a git repository\n'

describe('· parseForEachRefHeads（P 组 fixture 单测）', () => {
  it('current 标记 — 首字符 * → current=true；空格 → false；name/tip 精确', () => {
    const heads = parseForEachRefHeads(FIXTURE_CURRENT_FIRST)
    expect(heads).toEqual([
      { current: true, name: 'main', tip: 'c6bbd13' },
      { current: false, name: 'feat/add-log-msg', tip: 'c6bbd13' },
      { current: false, name: 'worktree/auto-abc12345', tip: 'c6bbd13' },
    ])
  })

  it('无 current（detached HEAD）— 全部 current=false', () => {
    const heads = parseForEachRefHeads(FIXTURE_NO_CURRENT)
    expect(heads).toEqual([
      { current: false, name: 'feat/x', tip: 'abc1234' },
      { current: false, name: 'feat/y', tip: 'def5678' },
    ])
  })

  it('空串 → []', () => {
    expect(parseForEachRefHeads(FIXTURE_EMPTY)).toEqual([])
  })

  it('字段数≠3 的行跳过（git 版本漂移兜底，不 throw）', () => {
    const heads = parseForEachRefHeads('*\0main\0c6bbd13\nextra\0line\n \0ok\0abc')
    expect(heads).toEqual([
      { current: true, name: 'main', tip: 'c6bbd13' },
      { current: false, name: 'ok', tip: 'abc' },
    ])
  })

  it('git 报错文本 → []（不 throw）', () => {
    expect(parseForEachRefHeads(FIXTURE_GARBAGE)).toEqual([])
  })
})

async function mkTmpRepo(): Promise<string> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dsh-fer-'))
  const git = createProcessRunner()
  await git(['init', '-b', 'main'], dir)
  await git(['config', 'user.email', 'test@test.com'], dir)
  await git(['config', 'user.name', 'Test'], dir)
  await git(['config', 'commit.gpgsign', 'false'], dir)
  await fs.promises.writeFile(path.join(dir, 'README.md'), 'init\n')
  await git(['add', 'README.md'], dir)
  await git(['commit', '-m', 'init'], dir)
  return dir
}

async function rmTmp(dir: string): Promise<void> {
  await fs.promises.rm(dir, { recursive: true, force: true })
}

describe('· 真实 git 场景（S 组）', () => {
  it('当前分支首字符 *，非当前为空格；每行恰 3 NUL 字段', async () => {
    const dir = await mkTmpRepo()
    const git = createProcessRunner()
    try {
      await git(['branch', 'feat/add-log-msg'], dir)
      const raw = (
        await git(
          [
            'for-each-ref',
            'refs/heads/',
            '--format=%(HEAD)%00%(refname:short)%00%(objectname:short)',
            '--sort=refname',
          ],
          dir,
        )
      ).stdout
      const heads = parseForEachRefHeads(raw)
      expect(heads).toHaveLength(2)
      const main = heads.find((h) => h.name === 'main')
      const feat = heads.find((h) => h.name === 'feat/add-log-msg')
      expect(main).toBeDefined()
      expect(main!.current).toBe(true)
      expect(feat).toBeDefined()
      expect(feat!.current).toBe(false)
      expect(feat!.tip).toMatch(/^[0-9a-f]{7,}$/u)
      expect(heads[0]!.name).toBe('feat/add-log-msg')
    } finally {
      await rmTmp(dir)
    }
  })
})
