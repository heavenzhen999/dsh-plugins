/**
 * switches.spec.ts —— client 读面两出口共用同一判据 `project`（仅显式 `false` 才关，禁止 `=== true`）。
 * - `readWorktreeSwitches(scope)`：行为侧读面，fail-open 三态（scope 缺席 / 快照非 ready / 值面缺键一律全开）。
 * - `switchesOf(value)`：卡内值投影，只做值面投影、不判 `status`。
 */
import { describe, expect, it } from 'vitest'
import { readWorktreeSwitches, switchesOf } from '../../../../src/client/components/settings/switches.ts'
import { WORKTREE_SWITCH_DEFAULTS, type WorktreeSwitches } from '../../../../src/shared/worktree-switches.ts'

describe('readWorktreeSwitches（fail-open 读面）', () => {
  it('scope 缺席（宿主裁剪 ui-settings）→ 全开', () => {
    expect(readWorktreeSwitches(undefined)).toEqual(WORKTREE_SWITCH_DEFAULTS)
  })

  it('快照非 ready（status: loading，无 value）→ 全开', () => {
    expect(readWorktreeSwitches({ getSnapshot: () => ({ status: 'loading' }) })).toEqual(WORKTREE_SWITCH_DEFAULTS)
  })

  it('ready + 仅一个显式 false → 只该键 false，其余开', () => {
    const scope = { getSnapshot: () => ({ status: 'ready', value: { showSessionBadge: false } }) }
    expect(readWorktreeSwitches(scope)).toEqual({ ...WORKTREE_SWITCH_DEFAULTS, showSessionBadge: false })
  })

  it('ready + 值面缺少键（字段未写入）→ 全开，不得算作关闭', () => {
    const scope = { getSnapshot: () => ({ status: 'ready', value: {} }) }
    expect(readWorktreeSwitches(scope)).toEqual(WORKTREE_SWITCH_DEFAULTS)
  })

  it('非布尔值（如 "no"）→ 不算显式 false，保持开', () => {
    const scope = { getSnapshot: () => ({ status: 'ready', value: { showForkEntries: 'no' } }) }
    expect(readWorktreeSwitches(scope)).toEqual(WORKTREE_SWITCH_DEFAULTS)
  })
})

describe('switchesOf（卡内值投影：与读面同一判据，不判 status）', () => {
  it('字段未写入（undefined）→ 开；显式 true → 开；仅显式 false → 关', () => {
    const value: WorktreeSwitches = {
      showSessionBadge: true,
      showForkEntries: true,
      forkInherit: true,
      showArmingPanel: false,
      showWorkspaceMenuRow: true,
    }
    Reflect.deleteProperty(value, 'showSessionBadge')
    Reflect.deleteProperty(value, 'showWorkspaceMenuRow')

    expect(switchesOf(value)).toEqual({
      showSessionBadge: true,
      showForkEntries: true,
      forkInherit: true,
      showArmingPanel: false,
      showWorkspaceMenuRow: true,
    })
  })

  it('全默认值 → 全开（卡内与读面同口径）', () => {
    expect(switchesOf(WORKTREE_SWITCH_DEFAULTS)).toEqual(WORKTREE_SWITCH_DEFAULTS)
  })
})
