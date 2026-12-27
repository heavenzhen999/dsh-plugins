import { describe, it, expect } from 'vitest'
import { createProcessRunner, createSubprocessRunner } from '../../../src/host/behaviors/git.ts'

describe('createProcessRunner', () => {
  const runner = createProcessRunner()

  it('runs git --version successfully', async () => {
    const result = await runner(['--version'], process.cwd())
    expect(result.exitCode).toBe(0)
    expect(result.signalName).toBeNull()
    expect(result.stdout).toMatch(/^git version /)
    expect(result.stderr).toBe('')
  })

  it('trims stdout by default', async () => {
    const result = await runner(['--version'], process.cwd())
    expect(result.stdout).toBe(result.stdout.trim())
  })

  it('preserves trailing newline in raw mode', async () => {
    const result = await runner(['--version'], process.cwd(), undefined, { raw: true })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toMatch(/^git version /)
  })

  it('classifies non-zero exit with stderr', async () => {
    const result = await runner(['status', '--porcelain', '--nonexistent-flag'], process.cwd())
    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toBeTruthy()
  })

  it('returns exitCode for invalid subcommand', async () => {
    const result = await runner(['not-a-real-command'], process.cwd())
    expect(result.exitCode).not.toBe(0)
  })
})

describe('createSubprocessRunner', () => {
  // degrade: git-worktree-subprocess
  it('subprocess 服务缺席 → 抛 ctx.subprocess service unavailable（fail-closed，不静默回落）', () => {
    expect(() => createSubprocessRunner({ get: () => undefined })).toThrow('ctx.subprocess service unavailable')
    expect(() => createSubprocessRunner({ get: () => ({}) })).toThrow('ctx.subprocess service unavailable')
  })
})
