/**
 * 桥客户端（`packages/dsh-figma-mcp/src/host/behaviors/bridge-client.ts`）测试：依赖全注入，零真实子进程、零网络、零 Figma，上游帧字段名逐字取自实包实测。
 *
 * @module dsh-figma-mcp/tests/host/behaviors/bridge-client
 */
import { describe, expect, it } from 'vitest'

import {
  createBridgeClient,
  type BridgeCallErrorCode,
  type BridgeCallOutcome,
  type BridgeChildLike,
  type BridgeClientDeps,
} from '../../../src/host/behaviors/bridge-client.ts'
import { BRIDGE_ENTRY_RELATIVE, BRIDGE_PACKAGE, BRIDGE_RELAY_PORT, BRIDGE_VERSION } from '../../../src/shared/bridge.ts'

type JsonRpcFrame = Record<string, unknown>

const tick = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0)
  })

const DEFAULT_ENTRY = '/opt/figwright/node_modules/@figwright/mcp/dist/index.mjs'

interface FakeChild extends BridgeChildLike {
  readonly writes: string[]
  readonly killed: string[]
  frames(): JsonRpcFrame[]
  onFrame(hook: (frame: JsonRpcFrame) => void): void
  emitStdout(chunk: string): void
  emitStderr(chunk: string): void
  emitExit(code: number | null, signal?: string | null): void
  emitError(error: Error): void
}

function makeFakeChild(): FakeChild {
  const stdoutListeners: ((chunk: Buffer | string) => void)[] = []
  const stderrListeners: ((chunk: Buffer | string) => void)[] = []
  const exitListeners: ((code: number | null, signal: string | null) => void)[] = []
  const errorListeners: ((error: Error) => void)[] = []
  const hooks: ((frame: JsonRpcFrame) => void)[] = []
  const writes: string[] = []
  const killed: string[] = []

  const child: FakeChild = {
    stdin: {
      write: (chunk: string) => {
        writes.push(chunk)
        for (const line of chunk.split('\n')) {
          if (line.trim().length === 0) continue
          const frame = JSON.parse(line) as JsonRpcFrame
          for (const hook of [...hooks]) hook(frame)
        }
        return true
      },
    },
    stdout: {
      on: (_event, listener) => {
        stdoutListeners.push(listener)
        return undefined
      },
    },
    stderr: {
      on: (_event, listener) => {
        stderrListeners.push(listener)
        return undefined
      },
    },
    on: ((event: string, listener: (...args: unknown[]) => void) => {
      if (event === 'exit') {
        exitListeners.push(listener as (code: number | null, signal: string | null) => void)
      } else {
        errorListeners.push(listener as (error: Error) => void)
      }
      return undefined
    }) as unknown as BridgeChildLike['on'],
    kill: (signal?: string) => {
      killed.push(signal ?? 'SIGTERM')
      return true
    },
    writes,
    killed,
    frames: () =>
      writes
        .join('')
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .map((line) => JSON.parse(line) as JsonRpcFrame),
    onFrame: (hook) => {
      hooks.push(hook)
    },
    emitStdout: (chunk) => {
      for (const listener of [...stdoutListeners]) listener(chunk)
    },
    emitStderr: (chunk) => {
      for (const listener of [...stderrListeners]) listener(chunk)
    },
    emitExit: (code, signal = null) => {
      for (const listener of [...exitListeners]) listener(code, signal)
    },
    emitError: (error) => {
      for (const listener of [...errorListeners]) listener(error)
    },
  }
  return child
}

function autoHandshake(child: FakeChild): void {
  child.onFrame((frame) => {
    if (frame.method !== 'initialize') return
    child.emitStdout(
      frameLine({
        jsonrpc: '2.0',
        id: frame.id,
        result: {
          protocolVersion: '2025-06-18',
          capabilities: { tools: {}, prompts: {} },
          serverInfo: { name: 'figwright', version: '0.6.0' },
        },
      }),
    )
  })
}

function frameLine(frame: JsonRpcFrame): string {
  return `${JSON.stringify(frame)}\n`
}

function resultLine(id: unknown, result: JsonRpcFrame): string {
  return frameLine({ jsonrpc: '2.0', id, result })
}

interface SpawnCall {
  readonly command: string
  readonly args: readonly string[]
  readonly env: Record<string, string>
  readonly child: FakeChild
}

interface Harness {
  readonly deps: BridgeClientDeps
  readonly calls: SpawnCall[]
  readonly children: FakeChild[]
  entry: string | null
}

interface HarnessOptions {
  entry?: string | null
  callTimeoutMs?: number
  handshakeTimeoutMs?: number
  autoHandshake?: boolean
  autoHandshakeFor?: (index: number) => boolean
}

function makeHarness(options: HarnessOptions = {}): Harness {
  const calls: SpawnCall[] = []
  const children: FakeChild[] = []
  const harness: Harness = {
    calls,
    children,
    entry: options.entry === undefined ? DEFAULT_ENTRY : options.entry,
    deps: {
      spawn: (command, args, env) => {
        const child = makeFakeChild()
        calls.push({ command, args, env, child })
        children.push(child)
        const index = calls.length - 1
        const auto =
          options.autoHandshakeFor === undefined ? options.autoHandshake !== false : options.autoHandshakeFor(index)
        if (auto) autoHandshake(child)
        return child
      },
      resolveEntry: () => harness.entry,
      callTimeoutMs: options.callTimeoutMs ?? 1_000,
      handshakeTimeoutMs: options.handshakeTimeoutMs ?? 1_000,
    },
  }
  return harness
}

function expectError(outcome: BridgeCallOutcome): { code: BridgeCallErrorCode; message: string } {
  expect(outcome.ok).toBe(false)
  if (outcome.ok || !('error' in outcome)) {
    throw new Error(`expected an error outcome, got ${JSON.stringify(outcome)}`)
  }
  return outcome.error
}

async function handshakeAndFirstCallId(harness: Harness): Promise<number> {
  await tick()
  const frames = harness.children[0].frames()
  return frames[2].id as number
}

describe('上游常量（shared/config）', () => {
  it('锁定上游包名、入口相对路径、版本与 relay 端口', () => {
    expect(BRIDGE_PACKAGE).toBe('@figwright/mcp')
    expect(BRIDGE_ENTRY_RELATIVE).toBe('dist/index.mjs')
    expect(BRIDGE_VERSION).toBe('0.6.0')
    expect(BRIDGE_RELAY_PORT).toBe(3055)
  })
})

describe('桥客户端 · 握手', () => {
  it('首个 call 先发 initialize（protocolVersion 2025-06-18）再发无 id 的 notifications/initialized', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})

    await tick()

    const frames = h.children[0].frames()
    expect(frames[0]).toMatchObject({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    expect(frames[0].params).toMatchObject({
      protocolVersion: '2025-06-18',
      clientInfo: { name: 'dsh-figma-mcp', version: '0.0.0' },
    })
    expect(frames[1]).toEqual({ jsonrpc: '2.0', method: 'notifications/initialized' })
    expect('id' in frames[1]).toBe(false)

    h.children[0].emitStdout(resultLine(frames[2].id, {}))
    await pending
  })

  it('握手失败（假进程不回 initialize）以 upstream-error 拒绝，不挂起', async () => {
    const h = makeHarness({ autoHandshake: false, handshakeTimeoutMs: 50 })
    const client = createBridgeClient(h.deps)

    const outcome = await client.call('ping', {})

    const error = expectError(outcome)
    expect(error.code).toBe('upstream-error')
    expect(error.message).toContain('handshake')
  })

  it('握手期间子进程 error 事件以 upstream-error 拒绝', async () => {
    const h = makeHarness({ autoHandshake: false })
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    await tick()

    h.children[0].emitError(new Error('spawn EACCES'))

    const error = expectError(await pending)
    expect(error.code).toBe('upstream-error')
    expect(error.message).toContain('spawn EACCES')
  })
})

describe('桥客户端 · NDJSON 帧', () => {
  it('写出的每一帧以 \\n 结尾、不含 Content-Length、是合法 JSON', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})

    await tick()

    const raw = h.children[0].writes.join('')
    expect(raw).not.toContain('Content-Length')
    expect(raw.endsWith('\n')).toBe(true)
    const lines = raw.split('\n').filter((line) => line.length > 0)
    expect(lines.length).toBeGreaterThanOrEqual(3)
    for (const line of lines) expect(() => JSON.parse(line)).not.toThrow()

    const frames = h.children[0].frames()
    h.children[0].emitStdout(resultLine(frames[2].id, {}))
    await pending
  })

  it('同一 chunk 内的两帧都被解析（按 \\n 切帧，不丢帧）', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(
      `${frameLine({ jsonrpc: '2.0', method: 'notifications/message', params: { level: 'info' } })}${resultLine(
        callId,
        {
          content: [{ type: 'text', text: 'A' }],
        },
      )}`,
    )

    await expect(pending).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'A' }] })
  })

  it('非法 JSON 行被静默跳过，后续合法帧仍被正确处理', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(`{"bad json}\n${resultLine(callId, { content: [{ type: 'text', text: 'ok' }] })}\n`)

    await expect(pending).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'ok' }] })
  })

  it('行尾 \\r 被容错（\\r\\n 结尾的帧仍被解析）', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(resultLine(callId, { content: [{ type: 'text', text: 'crlf' }] }).replace(/\n/g, '\r\n'))

    await expect(pending).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'crlf' }] })
  })
})

describe('桥客户端 · tools/call', () => {
  it('成功：返回原样保留的 content 数组（text 块）', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(resultLine(callId, { content: [{ type: 'text', text: '{"ok":true}' }] }))

    await expect(pending).resolves.toEqual({ ok: true, content: [{ type: 'text', text: '{"ok":true}' }] })
  })

  it('图片块整体保留：base64 data 逐字不截断、不改写', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('capture', {})
    const callId = await handshakeAndFirstCallId(h)
    const data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/AGtE0nWAAAAAElFTkSuQmCC'

    h.children[0].emitStdout(resultLine(callId, { content: [{ type: 'image', data, mimeType: 'image/png' }] }))

    const outcome = await pending
    expect(outcome).toEqual({ ok: true, content: [{ type: 'image', data, mimeType: 'image/png' }] })
  })

  it('工具级失败（result.isError === true）不抛异常，返回 isError 与拼接后的 text', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('pong', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(
      resultLine(callId, {
        content: [
          { type: 'text', text: 'Input validation error: ' },
          { type: 'text', text: 'no plugin connected' },
        ],
        isError: true,
      }),
    )

    await expect(pending).resolves.toEqual({
      ok: false,
      isError: true,
      text: 'Input validation error: no plugin connected',
    })
  })

  it('协议层 JSON-RPC error 归入 upstream-error，message 保留原始 code', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('pong', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(
      frameLine({ jsonrpc: '2.0', id: callId, error: { code: -32602, message: 'Tool pong not found' } }),
    )

    const error = expectError(await pending)
    expect(error.code).toBe('upstream-error')
    expect(error.message).toContain('Tool pong not found')
    expect(error.message).toContain('-32602')
  })

  it('call 超时（50ms）不挂起，且同一客户端后续 call 仍可正常完成', async () => {
    const h = makeHarness({ callTimeoutMs: 50 })
    const client = createBridgeClient(h.deps)
    const pending = client.call('slow', {})
    const callId = await handshakeAndFirstCallId(h)

    const started = Date.now()
    const error = expectError(await pending)
    expect(Date.now() - started).toBeLessThan(1_000)
    expect(error.code).toBe('upstream-error')
    expect(error.message).toContain('timeout')
    expect(callId).toBe(2)

    const second = client.call('ping', {})
    await tick()
    const frames = h.children[0].frames()
    h.children[0].emitStdout(resultLine(frames[frames.length - 1].id, { content: [{ type: 'text', text: 'pong' }] }))

    await expect(second).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'pong' }] })
  })

  it('并发两次 call：严格 id 配对，先回第二次的 id 也不错配', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const first = client.call('a', {})
    const idA = await handshakeAndFirstCallId(h)

    const second = client.call('b', {})
    await tick()
    const frames = h.children[0].frames()
    const idB = frames[frames.length - 1].id as number
    expect(idB).not.toBe(idA)

    h.children[0].emitStdout(resultLine(idB, { content: [{ type: 'text', text: 'B' }] }))
    await expect(second).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'B' }] })

    h.children[0].emitStdout(resultLine(idA, { content: [{ type: 'text', text: 'A' }] }))
    await expect(first).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'A' }] })
  })
})

describe('桥客户端 · 退出与重启', () => {
  it('等待期间子进程 exit(1)：在途 call 以 bridge-down 拒绝，message 携带 stderr 尾部', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    await handshakeAndFirstCallId(h)

    h.children[0].emitStderr('bridge: line one\nbridge: line two\nbridge: line three\n')
    h.children[0].emitExit(1)

    const error = expectError(await pending)
    expect(error.code).toBe('bridge-down')
    expect(error.message).toContain('bridge: line three')
    expect(client.exitCode()).toBe(1)
  })

  it('退出后再 call：发生一次重启，且新实例握手走完', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const first = client.call('ping', {})
    await handshakeAndFirstCallId(h)
    h.children[0].emitExit(1)
    await first

    const restarted = client.call('ping', {})
    await tick()

    expect(h.calls).toHaveLength(2)
    expect(h.calls[1].child).not.toBe(h.calls[0].child)
    const frames = h.calls[1].child.frames()
    expect(frames[0]).toMatchObject({ method: 'initialize', jsonrpc: '2.0' })
    expect(frames[1]).toEqual({ jsonrpc: '2.0', method: 'notifications/initialized' })

    h.calls[1].child.emitStdout(resultLine(frames[2].id, { content: [{ type: 'text', text: 'back' }] }))
    await expect(restarted).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'back' }] })
  })

  it('连续两次「退出未走完握手」后不再重启：直接返回 bridge-down', async () => {
    const h = makeHarness({ autoHandshakeFor: (index) => index === 0 })
    const client = createBridgeClient(h.deps)
    const first = client.call('ping', {})
    await handshakeAndFirstCallId(h)
    h.children[0].emitExit(1)
    await first

    const restarting = client.call('ping', {})
    await tick()
    expect(h.calls).toHaveLength(2)
    h.children[1].emitExit(1)
    expect(expectError(await restarting).code).toBe('upstream-error')

    const third = await client.call('ping', {})
    expect(expectError(third).code).toBe('bridge-down')
    expect(h.calls).toHaveLength(2)
  })
})

describe('桥客户端 · 启动面与生命周期', () => {
  it('入口解析失败：返回 bridge-down（说明依赖未安装）且零 spawn', async () => {
    const h = makeHarness({ entry: null })
    const client = createBridgeClient(h.deps)

    const error = expectError(await client.call('ping', {}))

    expect(error.code).toBe('bridge-down')
    expect(error.message).toContain(BRIDGE_PACKAGE)
    expect(h.calls).toHaveLength(0)
  })

  it('spawn 参数：命令恒为 process.execPath、参数为解析出的入口、env 已净化凭证变量', async () => {
    const marker = 'dsh-bridge-test-token-value'
    const name = 'DSH_BRIDGE_TEST_API_KEY'
    process.env[name] = marker
    try {
      const h = makeHarness()
      const client = createBridgeClient(h.deps)
      const pending = client.call('ping', {})
      await tick()

      expect(h.calls).toHaveLength(1)
      expect(h.calls[0].command).toBe(process.execPath)
      expect(h.calls[0].args).toEqual([DEFAULT_ENTRY])
      expect(process.env[name]).toBe(marker)
      expect(Object.keys(h.calls[0].env).some((key) => /KEY|TOKEN|SECRET|PASSWORD|PROXY/i.test(key))).toBe(false)
      expect(JSON.stringify(h.calls[0].env)).not.toContain(marker)

      const frames = h.children[0].frames()
      h.children[0].emitStdout(resultLine(frames[2].id, {}))
      await pending
    } finally {
      delete process.env[name]
    }
  })

  it('dispose 幂等：第二次为 no-op、kill 只被调一次，在途 call 以 bridge-down 拒绝', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    await handshakeAndFirstCallId(h)

    await client.dispose()
    await client.dispose()

    expect(h.children[0].killed).toEqual(['SIGTERM'])
    const error = expectError(await pending)
    expect(error.code).toBe('bridge-down')
    expect(error.message).toContain('disposed')
  })
})

describe('桥客户端 · NDJSON 帧形态错法', () => {
  it('合法 JSON 但非对象帧（null / 数组 / 数字 / 字符串）被静默跳过，后续合法帧仍被处理', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(
      `null\n[]\n123\n"str"\n${resultLine(callId, { content: [{ type: 'text', text: 'after-junk' }] })}\n`,
    )

    await expect(pending).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'after-junk' }] })
  })

  it('响应帧 id 非数字（字符串形态）被丢弃，不与同值的在途 call 错配', async () => {
    const h = makeHarness()
    const client = createBridgeClient(h.deps)
    const pending = client.call('ping', {})
    const callId = await handshakeAndFirstCallId(h)

    h.children[0].emitStdout(
      `${JSON.stringify({ jsonrpc: '2.0', id: String(callId), result: { content: [{ type: 'text', text: '错配' }] } })}\n`,
    )
    h.children[0].emitStdout(resultLine(callId, { content: [{ type: 'text', text: 'right' }] }))

    await expect(pending).resolves.toEqual({ ok: true, content: [{ type: 'text', text: 'right' }] })
  })
})
