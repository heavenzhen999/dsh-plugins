/**
 * 状态聚合的折叠次序：七组用例逐条钉住次序，靠「本可判成另一态输入」验证（例如管理器已报 `connecting` 时必须仍判 `idle`）；`failed` 的 `reason` 缺失留空串，兜底文案由界面按 state 取。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/status
 */
import { describe, expect, it } from 'vitest'
import { SERVER_NAME } from '../../../src/shared/server.ts'
import type { ManagedServerView, ResolvedConfigView, StatusReaders } from '../../../src/shared/server.ts'
import type { ParseResult } from '../../../src/shared/paste.ts'
import { readStatus } from '../../../src/host/behaviors/status.ts'

const COMMAND = '/Applications/Open Design.app/Contents/MacOS/Open Design'

function okParsed(command = COMMAND): ParseResult {
  return {
    ok: true,
    server: {
      name: SERVER_NAME,
      command,
      args: ['/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs', 'mcp'],
      env: { OD_DATA_DIR: '/Users/tester/Library/Application Support/Open Design' },
    },
    ignored: [],
  }
}

const FAILURE = { kind: 'invalid-json', detail: 'Unexpected token }' } as const

const PARSE_FAILURE: ParseResult = { ok: false, failure: FAILURE }

function makeReaders(input: {
  resolved: ResolvedConfigView
  views?: ManagedServerView[]
  mountError?: string | null
}): StatusReaders {
  return {
    getResolved: () => input.resolved,
    getViews: () => input.views ?? [],
    getMountError: () => input.mountError ?? null,
  }
}

function view(state: string, extra: { toolCount?: number; reason?: string } = {}): ManagedServerView {
  return { name: SERVER_NAME, state, ...extra }
}

describe('readStatus 折叠次序', () => {
  it('① 挂载错误优先：getMountError() 非空即 failed，压过 idle 与 connecting', () => {
    const overConnecting = readStatus(
      makeReaders({ resolved: { enabled: true, parsed: okParsed() }, mountError: 'boom' }),
    )
    expect(overConnecting.state).toStrictEqual({ kind: 'failed', reason: 'boom' })
    expect(overConnecting.enabled).toBe(true)
    expect(overConnecting.hasConfig).toBe(true)
    expect(overConnecting.command).toBe(COMMAND)

    const overIdle = readStatus(makeReaders({ resolved: { enabled: false, parsed: null }, mountError: 'boom' }))
    expect(overIdle.state).toStrictEqual({ kind: 'failed', reason: 'boom' })
    expect(overIdle.hasConfig).toBe(false)
  })

  it('① 挂载错误优先：管理器缺席（读视图直接抛错）也仍判 failed，不因取视图而中断', () => {
    const status = readStatus({
      getResolved: () => ({ enabled: true, parsed: okParsed() }),
      getViews: () => {
        throw new Error('mcpManager 缺席')
      },
      getMountError: () => 'mcpManager 不可用',
    })
    expect(status.state).toStrictEqual({ kind: 'failed', reason: 'mcpManager 不可用' })
  })

  it('② 原文为空 → idle 且 hasConfig=false（压过管理器的 connecting）', () => {
    const status = readStatus(makeReaders({ resolved: { enabled: true, parsed: null }, views: [view('connecting')] }))
    expect(status.state).toStrictEqual({ kind: 'idle' })
    expect(status.hasConfig).toBe(false)
    expect(status.enabled).toBe(true)
    expect(status.command).toBeUndefined()
  })

  it('③ 已配置但停用 → idle 且 hasConfig=true（压过管理器的 connected）', () => {
    const status = readStatus(
      makeReaders({ resolved: { enabled: false, parsed: okParsed() }, views: [view('connected', { toolCount: 7 })] }),
    )
    expect(status.state).toStrictEqual({ kind: 'idle' })
    expect(status.hasConfig).toBe(true)
    expect(status.enabled).toBe(false)
    expect(status.command).toBeUndefined()
  })

  it('④ 解析失败 → unparsed，携带失败分类且 command 缺省', () => {
    const status = readStatus(
      makeReaders({ resolved: { enabled: true, parsed: PARSE_FAILURE }, views: [view('connected', { toolCount: 3 })] }),
    )
    expect(status.state).toStrictEqual({ kind: 'unparsed', failure: FAILURE })
    expect(status.hasConfig).toBe(true)
    expect(status.command).toBeUndefined()
  })

  it('⑤ 无条目或 connecting → connecting', () => {
    const resolved: ResolvedConfigView = { enabled: true, parsed: okParsed() }

    const noEntry = readStatus(makeReaders({ resolved }))
    expect(noEntry.state).toStrictEqual({ kind: 'connecting' })
    expect(noEntry.command).toBe(COMMAND)

    expect(readStatus(makeReaders({ resolved, views: [view('connecting')] })).state).toStrictEqual({
      kind: 'connecting',
    })

    const other = readStatus(
      makeReaders({ resolved, views: [{ name: 'other-server', state: 'connected', toolCount: 9 }] }),
    )
    expect(other.state).toStrictEqual({ kind: 'connecting' })
  })

  it('⑥ connected → connected 并带 toolCount', () => {
    const status = readStatus(
      makeReaders({ resolved: { enabled: true, parsed: okParsed() }, views: [view('connected', { toolCount: 12 })] }),
    )
    expect(status.state).toStrictEqual({ kind: 'connected', toolCount: 12 })
    expect(status.enabled).toBe(true)
    expect(status.hasConfig).toBe(true)
    expect(status.command).toBe(COMMAND)
  })

  it('⑦ 其余（含 reconnecting）→ failed，reason 取条目 reason', () => {
    const resolved: ResolvedConfigView = { enabled: true, parsed: okParsed() }

    const reconnecting = readStatus(
      makeReaders({ resolved, views: [view('reconnecting', { reason: 'socket closed' })] }),
    )
    expect(reconnecting.state).toStrictEqual({ kind: 'failed', reason: 'socket closed' })
    expect(reconnecting.command).toBe(COMMAND)

    const loaded = readStatus(makeReaders({ resolved, views: [view('failed', { reason: 'spawn ENOENT' })] }))
    expect(loaded.state).toStrictEqual({ kind: 'failed', reason: 'spawn ENOENT' })
  })

  it('⑦ 上游 failed 的 cleanup 支没有 lastError → reason 留空（缺失标记），不取兜底文案', () => {
    const status = readStatus(makeReaders({ resolved: { enabled: true, parsed: okParsed() }, views: [view('failed')] }))
    expect(status.state).toStrictEqual({ kind: 'failed', reason: '' })
    expect(status.state.kind === 'failed' && status.state.reason === '').toBe(true)
  })

  it('command 两向：解析成功时等于条目命令，未启用时缺省', () => {
    const enabled = readStatus(
      makeReaders({
        resolved: { enabled: true, parsed: okParsed('/custom/bin/od') },
        views: [view('connected', { toolCount: 1 })],
      }),
    )
    expect(enabled.command).toBe('/custom/bin/od')

    const disabled = readStatus(makeReaders({ resolved: { enabled: false, parsed: okParsed('/custom/bin/od') } }))
    expect(disabled.command).toBeUndefined()
  })
})
