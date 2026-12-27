/**
 * index.spec.ts —— 命令面清单用例：本包共注册 1 条宿主命令 `/worktree`，导入集合恰等于动作文件集合。
 *
 * @module dsh-git-worktree/tests/host/commands/index.spec
 */
import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'

vi.mock('../../../src/host/behaviors/workspace.ts', () => ({
  registerWorkspaceHooks: vi.fn(() => ({
    unregister: vi.fn(),
    archiveSessionsUnder: vi.fn(),
    sessionCountUnder: vi.fn(),
  })),
}))

import { COMMAND_UNITS, registerCommands } from '../../../src/host/commands/index.ts'
import { registerWorktreeCommand, type WorktreeCommandDefinition } from '../../../src/host/commands/worktree.ts'
import type { WorktreeManager } from '../../../src/host/behaviors/manager.ts'

const manager = {} as unknown as WorktreeManager

function makeCtx(): { ctx: Context; registered: WorktreeCommandDefinition[] } {
  const registered: WorktreeCommandDefinition[] = []
  const ctx = Object.assign(new Context(), {
    commands: {
      register: (definition: WorktreeCommandDefinition): (() => void) => {
        registered.push(definition)
        return () => {}
      },
    },
  })
  return { ctx, registered }
}

describe('· /worktree 面清单（COMMAND_UNITS）', () => {
  it('恰一条注册单元，且 register 就是动作文件的注册入口', () => {
    expect(COMMAND_UNITS).toHaveLength(1)
    const unit = COMMAND_UNITS[0]
    if (unit === undefined) throw new Error('COMMAND_UNITS 为空')
    expect(unit.command).toBe('worktree')
    expect(unit.register).toBe(registerWorktreeCommand)
  })

  it('registerCommands 注册一条命令，名/描述/hint 齐备', () => {
    const { ctx, registered } = makeCtx()
    registerCommands(ctx, manager)
    expect(registered).toHaveLength(1)
    const definition = registered[0]
    if (definition === undefined) throw new Error('未注册任何命令')
    expect(definition.name).toBe('worktree')
    expect(definition.description.length).toBeGreaterThan(0)
    expect(definition.input.hint).toContain('mode-on')
  })
})
