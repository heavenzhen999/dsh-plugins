import { describe, it, expect } from 'vitest'
import type { spawn } from 'node:child_process'
import { launchDetached, isMissingExecutable, STDERR_SNIPPET_MAX } from '../../../src/host/behaviors/exec.ts'

/** 擦洗 env 的替身：不给子进程带任何宿主变量，避免测试受环境影响。 */
const scrubbed = (): Record<string, string | undefined> => ({})

describe('launchDetached：起不来的两种归因', () => {
  it('可执行文件不存在 → spawn 归因 + ENOENT，isMissingExecutable 为 true', async () => {
    const outcome = await launchDetached(
      { command: '/nonexistent/dsh-editor-bin', args: [] },
      { scrubbedEnv: scrubbed, watchMs: 50 },
    )

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.failure.kind).toBe('spawn')
    expect(isMissingExecutable(outcome.failure)).toBe(true)
  })

  it('cwd 不存在 → 启动失败（spawn 归因，不外抛）', async () => {
    const outcome = await launchDetached(
      { command: process.execPath, args: ['-e', '0'], cwd: '/nonexistent/dsh-cwd' },
      { scrubbedEnv: scrubbed, watchMs: 50 },
    )

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.failure).toMatchObject({ kind: 'spawn' })
    if (outcome.failure.kind === 'spawn') expect(outcome.failure.reason).not.toBe('')
  })

  it('spawn 同步抛错 → spawn 归因，reason 取错误消息', async () => {
    const throwing = (() => {
      throw new Error('boom')
    }) as unknown as typeof spawn

    const outcome = await launchDetached({ command: 'whatever', args: [] }, { scrubbedEnv: scrubbed, spawn: throwing })

    expect(outcome).toMatchObject({ ok: false, failure: { kind: 'spawn', reason: 'boom' } })
    expect(outcome.ok ? true : isMissingExecutable(outcome.failure)).toBe(false)
  })
})

describe('launchDetached：退出与观察窗', () => {
  it('非零退出 → exit 归因，exitCode 与 stderr 摘要齐备', async () => {
    const outcome = await launchDetached(
      {
        command: process.execPath,
        args: ['-e', "process.stderr.write('editor: no such file'); process.exit(3)"],
      },
      { scrubbedEnv: scrubbed, watchMs: 5_000 },
    )

    expect(outcome).toMatchObject({ ok: false, failure: { kind: 'exit', exitCode: 3 } })
    if (outcome.ok || outcome.failure.kind !== 'exit') return
    expect(outcome.failure.stderr).toContain('editor: no such file')
  })

  it('stderr 超过摘要上限 → 按上限截断', async () => {
    const outcome = await launchDetached(
      {
        command: process.execPath,
        args: ['-e', "process.stderr.write('x'.repeat(900)); process.exit(2)"],
      },
      { scrubbedEnv: scrubbed, watchMs: 5_000 },
    )

    expect(outcome.ok).toBe(false)
    if (outcome.ok || outcome.failure.kind !== 'exit') return
    expect(outcome.failure.stderr).toHaveLength(STDERR_SNIPPET_MAX)
  })

  it('观察窗内未退出 → 视为启动成功', async () => {
    const startedAt = Date.now()

    const outcome = await launchDetached(
      { command: process.execPath, args: ['-e', 'setTimeout(() => {}, 3000)'] },
      { scrubbedEnv: scrubbed, watchMs: 30 },
    )

    expect(outcome.ok).toBe(true)
    expect(Date.now() - startedAt).toBeLessThan(2_000)
  })
})
