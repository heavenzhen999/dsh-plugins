/**
 * output-schema.spec.ts —— 输出 schema 真实编译回归测试（不 mock dsh-tools，走 registerTools 注册路径）。
 * 背景：注册路径从不经过真实 schema 编译器，`createdBy` 以空 schema 声明会在注册时抛 UNSUPPORTED_SCHEMA，整个插件树加载失败。
 */
import { describe, it, expect, vi } from 'vitest'
import type { WorktreeManager } from '../../../src/host/behaviors/manager.ts'

function makeManagerStub(): WorktreeManager {
  return {
    create: vi.fn(),
    list: vi.fn(),
    status: vi.fn(),
    finish: vi.fn(),
    bringBack: vi.fn(),
    remove: vi.fn(),
    prune: vi.fn(),
  } as unknown as WorktreeManager
}

type CompiledTool = {
  name: string
  output: { schema: Record<string, unknown> }
}

async function registeredTools(): Promise<CompiledTool[]> {
  const registered: CompiledTool[] = []
  const ctx = {
    tools: {
      register: (tool: unknown) => registered.push(tool as CompiledTool),
    },
  }
  const { registerTools } = await import('../../../src/host/tools/index.ts')
  registerTools(ctx, makeManagerStub())
  return registered
}

function objectProps(node: unknown): Record<string, unknown> {
  return (node as { properties: Record<string, unknown> }).properties
}

describe('tool output schemas compile under the real dsh-tools schema compiler', () => {
  it('worktree_list 的 createdBy 编译为 string|null 联合', async () => {
    const tools = await registeredTools()
    const list = tools.find((t) => t.name === 'worktree_list')!
    const root = objectProps(list.output.schema)
    const items = objectProps((root.worktrees as { items: unknown }).items)
    expect(items.createdBy).toEqual({ oneOf: [{ type: 'string' }, { type: 'null' }] })
  })

  it('worktree_status 的 createdBy 编译为 string|null 联合', async () => {
    const tools = await registeredTools()
    const status = tools.find((t) => t.name === 'worktree_status')!
    const root = objectProps(status.output.schema)
    const branches = (root.worktree as { oneOf: unknown[] }).oneOf
    const worktreeObj = branches.find((b) => (b as { type?: string }).type === 'object') as {
      properties: Record<string, unknown>
    }
    expect(worktreeObj.properties.createdBy).toEqual({
      oneOf: [{ type: 'string' }, { type: 'null' }],
    })
  })
})
