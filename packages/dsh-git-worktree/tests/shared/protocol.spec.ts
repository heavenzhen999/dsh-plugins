import { describe, expect, it, vi } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import * as proto from '../../src/shared/protocol.ts'
import { GIT_WORKTREE_API } from '../../src/shared/protocol.ts'
import { readJsonBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'

function makeBodyRequest(body: string): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  if (body !== '') req.push(body)
  req.push(null)
  return req
}

function makeResponseStub(): ServerResponse & {
  writeHeadMock: ReturnType<typeof vi.fn>
  endMock: ReturnType<typeof vi.fn>
} {
  const writeHeadMock = vi.fn()
  const endMock = vi.fn()
  return { writeHead: writeHeadMock, end: endMock, writeHeadMock, endMock } as unknown as ServerResponse & {
    writeHeadMock: ReturnType<typeof vi.fn>
    endMock: ReturnType<typeof vi.fn>
  }
}

describe('· 契约：API 路径常量', () => {
  it('worktrees 路径精确字面量', () => {
    expect(GIT_WORKTREE_API.worktrees).toBe('/api/dsh-git-worktree/worktrees')
  })

  it('P1b: branches 路径精确字面量（v4 新增）', () => {
    expect(GIT_WORKTREE_API.branches).toBe('/api/dsh-git-worktree/branches')
  })

  it('P1c: GIT_WORKTREE_API 对象内恰 7 键（worktrees + branches + manage + adminRemove + adminPrune + lookup + activate）', () => {
    expect(Object.keys(GIT_WORKTREE_API).sort()).toEqual([
      'activate',
      'adminPrune',
      'adminRemove',
      'branches',
      'lookup',
      'manage',
      'worktrees',
    ])
  })

  it('P1g: lookup 路径精确字面量（v0.10.0 模块 05 会话归属端点）', () => {
    expect(GIT_WORKTREE_API.lookup).toBe('/api/dsh-git-worktree/lookup')
  })

  it('P1d: manage 路径精确字面量（v5 只读管理视图）', () => {
    expect(GIT_WORKTREE_API.manage).toBe('/api/dsh-git-worktree/manage')
  })

  it('P1e: adminRemove 路径精确字面量（v5 写端点）', () => {
    expect(GIT_WORKTREE_API.adminRemove).toBe('/api/dsh-git-worktree/admin/remove')
  })

  it('P1f: adminPrune 路径精确字面量（v5 写端点，03 落地）', () => {
    expect(GIT_WORKTREE_API.adminPrune).toBe('/api/dsh-git-worktree/admin/prune')
  })

  it('P1h: activate 路径精确字面量（v0.11.0 模块 01 写端点）', () => {
    expect(GIT_WORKTREE_API.activate).toBe('/api/dsh-git-worktree/activate')
  })
})

describe('· 契约：http 工具', () => {
  it('readJsonBody 解析正常对象', async () => {
    const parsed = await readJsonBody(makeBodyRequest('{"sessionId":"s1","cwd":"/a/b"}'), { objectOnly: true })
    expect(parsed).toEqual({ sessionId: 's1', cwd: '/a/b' })
  })

  it('空 body → null', async () => {
    expect(await readJsonBody(makeBodyRequest(''), { objectOnly: true })).toBeNull()
  })

  it('非法 JSON → null', async () => {
    expect(await readJsonBody(makeBodyRequest('not-json'), { objectOnly: true })).toBeNull()
  })

  it('超限 → null（req 被 destroy）', async () => {
    const req = makeBodyRequest('{"sessionId":"s1","cwd":"/a/b"}'.repeat(5))
    req.on('close', () => {
      /* destroy 后的 close 事件不抛 */
    })
    expect(await readJsonBody(req, { maxBytes: 10 })).toBeNull()
    expect(req.destroyed).toBe(true)
  })

  it('writeJson 信封：状态 + content-type + 可解析 body', () => {
    const res = makeResponseStub()
    writeJson(res, 200, { result: { repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [] } })
    expect(res.writeHeadMock).toHaveBeenCalledWith(
      200,
      expect.objectContaining({ 'content-type': 'application/json; charset=utf-8' }),
    )
    const payload = JSON.parse(res.endMock.mock.calls[0]![0] as string) as {
      result: { repoRoot: string; worktrees: unknown[] }
    }
    expect(payload.result).toEqual({ repoRoot: '/repo', dir: '/repo/.dsh/worktree', worktrees: [] })
  })
})
describe('· 契约：protocol 类型面', () => {
  it('P13e: 纯类型零运行时值——Object.keys(proto) 仅 GIT_WORKTREE_API', () => {
    expect(Object.keys(proto)).toEqual(['GIT_WORKTREE_API'])
  })
})
