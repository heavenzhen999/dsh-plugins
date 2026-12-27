import { describe, expect, it } from 'vitest'
import { worktreeNameOfCwd } from '../../../src/client/behaviors/worktree-ledger.ts'

describe('worktreeNameOfCwd', () => {
  it('matches Unix path /repo/.dsh/worktree/login', () => {
    expect(worktreeNameOfCwd('/repo/.dsh/worktree/login')).toBe('login')
  })

  it('matches Windows path C:\\repo\\.dsh\\worktree\\login', () => {
    expect(worktreeNameOfCwd('C:\\repo\\.dsh\\worktree\\login')).toBe('login')
  })

  it('matches nested workflow /repo/.dsh/worktree/feature/login', () => {
    expect(worktreeNameOfCwd('/repo/.dsh/worktree/feature/login')).toBe('feature/login')
  })

  it('strips trailing separator from name', () => {
    expect(worktreeNameOfCwd('/repo/.dsh/worktree/login/')).toBe('login')
  })

  it('returns undefined for cwd outside .dsh/worktree/', () => {
    expect(worktreeNameOfCwd('/repo/src')).toBeUndefined()
  })

  it('returns undefined for undefined input', () => {
    expect(worktreeNameOfCwd(undefined)).toBeUndefined()
  })

  it('returns undefined for empty string', () => {
    expect(worktreeNameOfCwd('')).toBeUndefined()
  })

  it('returns undefined for cwd in .dsh-worktrees (wrong plugin)', () => {
    expect(worktreeNameOfCwd('/repo/.dsh-worktrees/worktree/login')).toBeUndefined()
  })
})
