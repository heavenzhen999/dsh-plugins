/**
 * 常驻桥挂载面（`packages/dsh-figma-mcp/src/host/behaviors/mount.ts`）测试：懒挂载、并发合并、状态四态判据、探测复用与释放复位，依赖全注入（`@figwright/mcp` 未安装也能跑）。
 *
 * @module dsh-figma-mcp/tests/host/behaviors/mount
 */
import { describe, expect, it } from 'vitest'
import type { BridgeCallOutcome, BridgeClient } from '../../../src/host/behaviors/bridge-client.ts'
import { createBridgeMount, type BridgeFileEntry } from '../../../src/host/behaviors/mount.ts'
import { PROBE_TIMEOUT_MS } from '../../../src/host/behaviors/timeouts.ts'

const ENTRY = '/x/node_modules/@figwright/mcp/dist/index.mjs'

const ENTRY_MISSING_MESSAGE = '未找到 @figwright/mcp 入口（依赖未安装）'

function textOf(text: string): BridgeCallOutcome {
  return { ok: true, content: [{ type: 'text', text }] }
}

function listTextOf(files: readonly BridgeFileEntry[]): BridgeCallOutcome {
  return textOf(JSON.stringify({ files }))
}

interface FakeOptions {
  readonly ping?: BridgeCallOutcome
  readonly hangPing?: boolean
  readonly pingGate?: Promise<void>
  readonly lists?: readonly BridgeCallOutcome[]
  readonly files?: readonly BridgeFileEntry[]
  readonly order?: string[]
  readonly disposeThrows?: boolean
}

function fakeClient(options: FakeOptions = {}) {
  const calls: string[] = []
  const listQueue = [...(options.lists ?? [])]
  let disposed = 0
  const client: BridgeClient = {
    async call(tool) {
      calls.push(tool)
      if (tool === 'ping') {
        if (options.pingGate !== undefined) await options.pingGate
        if (options.hangPing === true) return await new Promise<BridgeCallOutcome>(() => {})
        return options.ping ?? textOf('{"ok":true,"plugin":{"version":"0.6.0"}}')
      }
      return listQueue.shift() ?? listTextOf(options.files ?? [])
    },
    exitCode: () => null,
    async dispose() {
      disposed += 1
      options.order?.push('dispose')
      if (options.disposeThrows === true) throw new Error('dispose failed')
    },
  }
  return { client, calls, disposedCount: () => disposed }
}

function harness(entry: string | null = ENTRY, options: FakeOptions = {}) {
  const order = options.order ?? []
  const created: ReturnType<typeof fakeClient>[] = []
  const mount = createBridgeMount({
    resolveEntry: () => entry,
    createClient: () => {
      order.push('mount')
      const fake = fakeClient({ ...options, order })
      created.push(fake)
      return fake.client
    },
  })
  return { mount, created, order }
}

describe('常驻挂载面 · 懒挂载', () => {
  it('未挂载时 status() 只读：unmounted 且零 spawn', () => {
    const { mount, created } = harness()
    const status = mount.status()
    expect(status.state).toBe('unmounted')
    expect(status.entryPath).toBeNull()
    expect(status.lastError).toBeNull()
    expect(created).toHaveLength(0)
    mount.status()
    expect(created).toHaveLength(0)
  })

  it('首个工具调用挂载并只 spawn 一次', async () => {
    const { mount, created } = harness()
    const outcome = await mount.call('list_files', {})
    expect(outcome.ok).toBe(true)
    expect(created).toHaveLength(1)
    expect(created[0]?.calls).toEqual(['ping', 'list_files', 'list_files'])
    const status = mount.status()
    expect(status.state).toBe('ready')
    expect(status.entryPath).toBe(ENTRY)
    expect(status.lastError).toBeNull()
  })

  it('并发两个调用合并为一次挂载（只 spawn 一次）', async () => {
    const { mount, created } = harness()
    const outcomes = await Promise.all([mount.call('list_files', {}), mount.call('list_files', {})])
    expect(outcomes.map((outcome) => outcome.ok)).toEqual([true, true])
    expect(created).toHaveLength(1)
  })

  it('并发 ensureMounted 合并为一次挂载', async () => {
    const { mount, created } = harness()
    await Promise.all([mount.ensureMounted(), mount.ensureMounted()])
    expect(created).toHaveLength(1)
    expect(created[0]?.calls).toEqual(['ping', 'list_files'])
  })

  it('挂载后 ensureMounted 不再 spawn', async () => {
    const { mount, created } = harness()
    await mount.ensureMounted()
    await mount.ensureMounted()
    expect(created).toHaveLength(1)
  })

  it('listFiles() 首次调用也走懒挂载', async () => {
    const { mount, created } = harness(ENTRY, { files: [{ fileName: 'A', bound: true }] })
    const files = await mount.listFiles()
    expect(files.map((file) => file.fileName)).toEqual(['A'])
    expect(created).toHaveLength(1)
  })

  it('入口缺失时判 dependency-missing，不造客户端', async () => {
    const { mount, created } = harness(null)
    await mount.ensureMounted()
    expect(created).toHaveLength(0)
    const status = mount.status()
    expect(status.state).toBe('dependency-missing')
    expect(status.lastError).toBe(ENTRY_MISSING_MESSAGE)
    expect(status.entryPath).toBeNull()
  })

  it('ping 报「插件未连接」时判 plugin-disconnected', async () => {
    const { mount } = harness(ENTRY, { ping: { ok: false, isError: true, text: 'no plugin connected' } })
    await mount.call('list_files', {})
    expect(mount.status().state).toBe('plugin-disconnected')
  })

  it('E-07：桥活着但 relay 无已连接会话时判 plugin-disconnected（假绿修复）', async () => {
    const { mount } = harness(ENTRY, {
      ping: textOf('{"ok":true,"hop":"server-only","plugin":null,"sessions":{"connectedCount":0,"all":[]}}'),
    })
    await mount.ensureMounted()
    const status = mount.status()
    expect(status.state).toBe('plugin-disconnected')
    expect(status.fileCount).toBe(0)
    expect(status.pluginVersion).toBeNull()
    expect(status.lastError).toBeNull()

    const outcome = await mount.probe()
    expect(outcome.ok).toBe(false)
    expect(outcome.state).toBe('plugin-disconnected')
    expect(outcome.error?.code).toBe('plugin-not-connected')
    expect(outcome.fileCount).toBe(0)
  })

  it('E-07：插件在连但文件面为零时仍判 ready（不得把空列表当断连）', async () => {
    const { mount } = harness(ENTRY, {
      ping: textOf('{"ok":true,"hop":"e2e","plugin":{"ok":true},"sessions":{"connectedCount":1,"all":[{"id":"s1"}]}}'),
    })
    await mount.ensureMounted()
    const status = mount.status()
    expect(status.state).toBe('ready')
    expect(status.pluginVersion).toBeNull()
    expect(status.fileCount).toBe(0)

    const outcome = await mount.probe()
    expect(outcome.ok).toBe(true)
    expect(outcome.state).toBe('ready')
    expect(outcome.pluginVersion).toBeNull()
    expect(outcome.fileCount).toBe(0)
    expect(outcome.error).toBeNull()
  })

  it('ping 落在 bridge-down 上时判 unmounted', async () => {
    const { mount } = harness(ENTRY, {
      ping: { ok: false, error: { code: 'bridge-down', message: '桥进程已退出' } },
    })
    await mount.call('list_files', {})
    expect(mount.status().state).toBe('unmounted')
  })

  it('createClient 抛错不冒泡：call 回 bridge-down，原因写进 lastError', async () => {
    const mount = createBridgeMount({
      resolveEntry: () => ENTRY,
      createClient: () => {
        throw new Error('spawn ENOENT')
      },
    })
    await expect(mount.call('list_files', {})).resolves.toEqual({
      ok: false,
      error: { code: 'bridge-down', message: '桥未挂载' },
    })
    const status = mount.status()
    expect(status.lastError).toBe('spawn ENOENT')
    expect(status.state).toBe('unmounted')
  })

  it('入口缺失时 call 回 bridge-down 而不抛', async () => {
    const { mount } = harness(null)
    await expect(mount.call('ping', {})).resolves.toEqual({
      ok: false,
      error: { code: 'bridge-down', message: '桥未挂载' },
    })
  })

  it('入口缺失时 listFiles() 抛 bridge-down', async () => {
    const { mount } = harness(null)
    await expect(mount.listFiles()).rejects.toThrow('[bridge-down] 桥未挂载')
  })

  it('call(list_files) 解析文件并刷新状态面', async () => {
    const { mount } = harness(ENTRY, {
      files: [{ fileName: 'A', bound: true, pluginVersion: '0.6.0' }],
    })
    await mount.ensureMounted()
    const outcome = await mount.call('list_files', {})
    expect(outcome.ok).toBe(true)
    const status = mount.status()
    expect(status.fileCount).toBe(1)
    expect(status.boundFile).toBe('A')
    expect(status.pluginVersion).toBe('0.6.0')
  })

  it('listFiles() 遇非法 JSON 必须抛错，不得静默返回空数组', async () => {
    const { mount } = harness(ENTRY, { lists: [textOf('not json'), textOf('not json')] })
    await expect(mount.listFiles()).rejects.toThrow(/upstream-error|list_files 返回不含 files/)
  })
})

describe('常驻挂载面 · 探测复用常驻客户端', () => {
  it('probe 先挂载再复用同一客户端，不造第二个', async () => {
    const { mount, created } = harness(ENTRY, {
      files: [
        { fileName: 'A', pluginVersion: '0.6.0', bound: true },
        { fileName: 'B', currentPage: 'Page 1', routed: true },
      ],
    })
    const outcome = await mount.probe()
    expect(outcome.ok).toBe(true)
    expect(outcome.state).toBe('ready')
    expect(created).toHaveLength(1)
    expect(created[0]?.calls).toEqual(['ping', 'list_files', 'ping', 'list_files'])
    expect(created[0]?.disposedCount()).toBe(0)
  })

  // 探测必须复用常驻客户端（起第二个会抢不到 3055、15s 超时）。
  it('E-07：常驻桥已挂载后连续探测复用同一客户端，不再起第二个', async () => {
    const { mount, created } = harness(ENTRY, { files: [{ fileName: 'A', pluginVersion: '0.6.0' }] })
    await mount.ensureMounted()
    const first = await mount.probe()
    const second = await mount.probe()
    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    expect(created).toHaveLength(1)
    expect(created[0]?.calls).toEqual(['ping', 'list_files', 'ping', 'list_files', 'ping', 'list_files'])
    expect(created[0]?.disposedCount()).toBe(0)
  })

  it('probe 回报文件面并刷新状态快照', async () => {
    const { mount } = harness(ENTRY, {
      files: [
        { fileName: 'A', pluginVersion: '0.6.0', bound: true },
        { fileName: 'B', currentPage: 'Page 1', routed: true },
      ],
    })
    const outcome = await mount.probe()
    expect(outcome.pluginVersion).toBe('0.6.0')
    expect(outcome.fileCount).toBe(2)
    expect(outcome.currentPage).toBe('Page 1')
    expect(outcome.error).toBeNull()
    expect(outcome.elapsedMs).toBeGreaterThanOrEqual(0)
    const status = mount.status()
    expect(status.fileCount).toBe(2)
    expect(status.boundFile).toBe('A')
  })

  it('probe 返回体键序与 ProbeOutcome 声明序一致', async () => {
    const { mount } = harness()
    const outcome = await mount.probe()
    expect(Object.keys(outcome).join(',')).toBe('ok,elapsedMs,state,pluginVersion,fileCount,currentPage,error')
  })

  it('入口缺失时 probe 判 dependency-missing，且不造客户端', async () => {
    const { mount, created } = harness(null)
    const outcome = await mount.probe()
    expect(outcome.ok).toBe(false)
    expect(outcome.state).toBe('dependency-missing')
    expect(outcome.error?.code).toBe('bridge-down')
    expect(outcome.error?.message).toBe(ENTRY_MISSING_MESSAGE)
    expect(outcome.pluginVersion).toBeNull()
    expect(outcome.fileCount).toBe(0)
    expect(created).toHaveLength(0)
  })

  it('插件未连接时 probe 判 plugin-disconnected / plugin-not-connected', async () => {
    const { mount } = harness(ENTRY, { ping: { ok: false, isError: true, text: 'no plugin connected' } })
    const outcome = await mount.probe()
    expect(outcome.ok).toBe(false)
    expect(outcome.state).toBe('plugin-disconnected')
    expect(outcome.error?.code).toBe('plugin-not-connected')
  })

  it('桥不可用时 probe 判 unmounted 并透传原文', async () => {
    const { mount } = harness(ENTRY, {
      ping: { ok: false, error: { code: 'bridge-down', message: '桥进程已退出' } },
    })
    const outcome = await mount.probe()
    expect(outcome.ok).toBe(false)
    expect(outcome.state).toBe('unmounted')
    expect(outcome.error).toEqual({ code: 'bridge-down', message: '桥进程已退出' })
  })

  it('ping 成功但 list_files 不可解析时保留 ping 结论并写 error', async () => {
    const { mount } = harness(ENTRY, { lists: [textOf(JSON.stringify({ files: [] })), textOf('not json')] })
    const outcome = await mount.probe()
    expect(outcome.ok).toBe(true)
    expect(outcome.state).toBe('ready')
    expect(outcome.error?.code).toBe('upstream-error')
    expect(outcome.error?.message).toContain('list_files 未返回可解析的 files 数组')
  })

  it('probe 超时回 bridge-down，且不抛', async () => {
    const { mount } = harness(ENTRY, { hangPing: true })
    const started = Date.now()
    const outcome = await mount.probe(50)
    expect(Date.now() - started).toBeLessThan(3_000)
    expect(outcome.ok).toBe(false)
    expect(outcome.error?.code).toBe('bridge-down')
    expect(outcome.error?.message).toContain('超时')
  })

  it('探测预算恒为 15s（契约常量）', () => {
    expect(PROBE_TIMEOUT_MS).toBe(15_000)
  })
})

describe('常驻挂载面 · 释放与状态快照', () => {
  it('dispose 期间的在飞挂载不回写、不留孤儿客户端', async () => {
    let open!: () => void
    const gate = new Promise<void>((resolve) => {
      open = resolve
    })
    const { mount, created } = harness(ENTRY, { pingGate: gate })
    const pending = mount.ensureMounted()
    await mount.dispose()
    open()
    await pending
    expect(created[0]?.disposedCount()).toBe(1)
    const status = mount.status()
    expect(status.state).toBe('unmounted')
    expect(status.entryPath).toBeNull()
    expect(status.lastError).toBeNull()
  })

  it('dispose 释放常驻客户端并复位（再调用时重新挂载）', async () => {
    const { mount, created } = harness()
    await mount.ensureMounted()
    await mount.dispose()
    expect(created[0]?.disposedCount()).toBe(1)
    const status = mount.status()
    expect(status.state).toBe('unmounted')
    expect(status.entryPath).toBeNull()
    expect(status.lastError).toBeNull()
    await mount.call('list_files', {})
    expect(created).toHaveLength(2)
  })

  it('dispose() 幂等：客户端只被释放一次', async () => {
    const { mount, created } = harness()
    await mount.ensureMounted()
    await mount.dispose()
    await mount.dispose()
    expect(created[0]?.disposedCount()).toBe(1)
    expect(mount.status().state).toBe('unmounted')
  })

  it('释放失败不改写状态面的可用性（lastError 记原因）', async () => {
    const { mount } = harness(ENTRY, { disposeThrows: true })
    await mount.ensureMounted()
    await expect(mount.dispose()).resolves.toBeUndefined()
    expect(mount.status().state).toBe('unmounted')
  })

  it('状态快照键序与 BridgeStatusSnapshot 声明序一致（6 字段）', () => {
    const { mount } = harness()
    expect(Object.keys(mount.status()).join(',')).toBe('state,pluginVersion,fileCount,boundFile,entryPath,lastError')
  })
})
