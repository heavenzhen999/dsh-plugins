/**
 * 宿主信号源：伪宿主的事件与服务读面归一化为 HostSignal；缺失面降级为不可用而不抛错。
 *
 * 覆盖首帧快照、会话运行态、回合结束、审批与提问挂起、后台任务活跃标识集合、订阅释放与容错。
 *
 * @module dsh-session-notification/tests/host/behaviors/signal-source
 */
import { describe, expect, it } from 'vitest'
import {
  createHostSignalSource,
  type HostSignalSource,
  type HostSignalSourceContext,
} from '../../../src/host/behaviors/signal-source.ts'
import type { HostSignal } from '../../../src/shared/reminder-types.ts'

interface FakeHost {
  readonly ctx: HostSignalSourceContext
  /** 已发生的订阅名，按尝试顺序。 */
  readonly attempted: string[]
  /** 已调用的订阅释放名，按调用顺序。 */
  readonly released: string[]
  emit(event: string, ...args: unknown[]): void
}

interface FakeHostOptions {
  readonly sessions?: readonly unknown[]
  readonly agents?: readonly unknown[]
  readonly failOn?: readonly string[]
  readonly onThrows?: boolean
  readonly listThrows?: boolean
}

/** 伪宿主：记录订阅与释放，按事件名同步分发，按需暴露 sessions / agents 服务。 */
function makeHost(options: FakeHostOptions = {}): FakeHost {
  const listeners = new Map<string, Set<(...args: unknown[]) => void>>()
  const attempted: string[] = []
  const released: string[] = []
  const services = new Map<string, unknown>()
  if (options.sessions !== undefined) {
    services.set('sessions', {
      list: () => {
        if (options.listThrows === true) throw new Error('sessions unavailable')
        return options.sessions
      },
    })
  }
  if (options.agents !== undefined) services.set('agents', { list: () => options.agents })
  const ctx: HostSignalSourceContext = {
    on(event, listener) {
      attempted.push(event)
      if (options.onThrows === true || options.failOn?.includes(event) === true) {
        throw new Error(`subscribe ${event} rejected`)
      }
      const bucket = listeners.get(event) ?? new Set()
      bucket.add(listener)
      listeners.set(event, bucket)
      return () => {
        released.push(event)
        bucket.delete(listener)
      }
    },
    get: (name) => services.get(name),
  }
  return {
    ctx,
    attempted,
    released,
    emit(event, ...args) {
      for (const listener of [...(listeners.get(event) ?? [])]) listener(...args)
    },
  }
}

/** 会话替身：主会话无来源标记，子 Agent 带父会话与委派深度。 */
function mainSession(id: string) {
  return { id, header: { id, isSeeded: false } }
}

function childSession(id: string, parentId: string) {
  return { id, header: { id, isSeeded: false, parentSession: parentId, origin: 'subagent', delegationDepth: 1 } }
}

/** 智能体替身：运行态只由 agent/status 事件与首帧读表给出。 */
function agentOf(session: unknown, status: 'idle' | 'running') {
  const id = (session as { id: string }).id
  return { id, session, status }
}

/** 订阅并收集信号。 */
function record(source: HostSignalSource) {
  const signals: HostSignal[] = []
  const off = source.subscribe((signal) => signals.push(signal))
  return { signals, off }
}

describe('宿主信号源：首帧快照', () => {
  it('主会话与子 Agent 的快照带来源、父子关系与运行态', async () => {
    const main = mainSession('s-main')
    const child = childSession('s-child', 's-main')
    const host = makeHost({ sessions: [main, child], agents: [agentOf(main, 'running'), agentOf(child, 'idle')] })
    const source = createHostSignalSource(host.ctx)

    const snapshot = await source.snapshot()

    expect(snapshot).toEqual({
      type: 'snapshot',
      sessions: [
        { sessionId: 's-main', origin: 'main', running: true },
        { sessionId: 's-child', parentId: 's-main', origin: 'subagent', running: false },
      ],
      jobsAvailable: true,
    })
    source.dispose()
  })

  // degrade: session-notification-sessions
  it('会话服务缺失时快照为空且不抛错', async () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)

    await expect(source.snapshot()).resolves.toEqual({ type: 'snapshot', sessions: [], jobsAvailable: true })
    expect(() => source.dispose()).not.toThrow()
  })

  // degrade: session-notification-agents
  it('智能体服务缺失时首帧运行态读作空闲', async () => {
    const host = makeHost({ sessions: [mainSession('s-main')] })
    const source = createHostSignalSource(host.ctx)

    await expect(source.snapshot()).resolves.toEqual({
      type: 'snapshot',
      sessions: [{ sessionId: 's-main', origin: 'main', running: false }],
      jobsAvailable: true,
    })
    source.dispose()
  })

  it('会话服务读取抛错时快照为空且不抛错', async () => {
    const host = makeHost({ sessions: [mainSession('s-main')], listThrows: true })
    const source = createHostSignalSource(host.ctx)

    await expect(source.snapshot()).resolves.toEqual({ type: 'snapshot', sessions: [], jobsAvailable: true })
    source.dispose()
  })
})

describe('宿主信号源：能力可用性', () => {
  it('全部订阅被拒时后台能力标记不可用，仍可启动、取快照与释放', async () => {
    const host = makeHost({ sessions: [mainSession('s-main')], onThrows: true })
    const source = createHostSignalSource(host.ctx)

    await expect(source.snapshot()).resolves.toEqual({
      type: 'snapshot',
      sessions: [{ sessionId: 's-main', origin: 'main', running: false }],
      jobsAvailable: false,
    })
    expect(() => source.dispose()).not.toThrow()
    expect(host.attempted).toEqual(['session/event', 'agent/status'])
  })

  it('会话事件订阅失败时智能体状态仍可用，后台能力标记不可用', async () => {
    const main = mainSession('s-main')
    const host = makeHost({ failOn: ['session/event'] })
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    host.emit('agent/status', { agent: agentOf(main, 'running'), status: 'running' })

    expect(signals).toEqual([
      { type: 'jobs', available: false },
      { type: 'activity', sessionId: 's-main', running: true, origin: 'main' },
    ])
    await expect(source.snapshot()).resolves.toEqual({ type: 'snapshot', sessions: [], jobsAvailable: false })
    source.dispose()
  })
})

describe('宿主信号源：会话与智能体运行态', () => {
  it('agent/status 的运行与空闲各发一条 activity', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    host.emit('agent/status', { agent: agentOf(mainSession('s-main'), 'running'), status: 'running' })
    host.emit('agent/status', { agent: agentOf(mainSession('s-main'), 'idle'), status: 'idle' })

    expect(signals).toEqual([
      { type: 'activity', sessionId: 's-main', running: true, origin: 'main' },
      { type: 'activity', sessionId: 's-main', running: false, origin: 'main' },
    ])
    source.dispose()
  })

  it('子 Agent 的运行态带父会话标识与子来源', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    host.emit('agent/status', { agent: agentOf(childSession('s-child', 's-main'), 'running'), status: 'running' })

    expect(signals).toEqual([
      { type: 'activity', sessionId: 's-child', parentId: 's-main', running: true, origin: 'subagent' },
    ])
    source.dispose()
  })

  it('只有会话标识、没有会话头时来源记为未知', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    host.emit('agent/status', { agent: { id: 's-bare' }, status: 'running' })

    expect(signals).toEqual([{ type: 'activity', sessionId: 's-bare', running: true, origin: 'unknown' }])
    source.dispose()
  })

  it('turn/end 的完成、出错、中止、阻塞四类原因原样归一为 turnEnd', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    for (const kind of ['completed', 'error', 'aborted', 'blocked']) {
      host.emit('session/event', mainSession('s-main'), { type: 'turn/end', data: { reason: { kind } } })
    }

    expect(signals).toEqual([
      { type: 'turnEnd', sessionId: 's-main', reason: 'completed' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'error' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'aborted' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'blocked' },
    ])
    source.dispose()
  })

  it('限额、中断、分叉与插件扩展的结束原因归 unknown', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    for (const kind of ['max-tokens', 'interrupted', 'forked', 'plugin-extension-kind']) {
      host.emit('session/event', mainSession('s-main'), { type: 'turn/end', data: { reason: { kind } } })
    }

    expect(signals).toEqual([
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
    ])
    source.dispose()
  })

  it('缺失、非对象与非字符串的结束原因归 unknown 且不抛错', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    expect(() => {
      host.emit('session/event', session, { type: 'turn/end', data: {} })
      host.emit('session/event', session, { type: 'turn/end', data: { reason: undefined } })
      host.emit('session/event', session, { type: 'turn/end', data: { reason: 'completed' } })
      host.emit('session/event', session, { type: 'turn/end', data: { reason: null } })
      host.emit('session/event', session, { type: 'turn/end', data: { reason: { kind: '' } } })
      host.emit('session/event', session, { type: 'turn/end', data: { reason: { kind: 42 } } })
      host.emit('session/event', session, { type: 'turn/end', data: { reason: { kind: 'blocked', code: 'limit' } } })
    }).not.toThrow()

    expect(signals).toEqual([
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'blocked' },
    ])
    source.dispose()
  })

  it('未知结束原因不影响后续信号与其他会话', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    host.emit('session/event', mainSession('s-main'), { type: 'turn/end', data: { reason: { kind: 'unmapped-kind' } } })
    host.emit('session/event', mainSession('s-other'), { type: 'turn/end', data: { reason: { kind: 'completed' } } })
    host.emit('session/event', mainSession('s-main'), { type: 'turn/end', data: { reason: { kind: 'blocked' } } })

    expect(signals).toEqual([
      { type: 'turnEnd', sessionId: 's-main', reason: 'unknown' },
      { type: 'turnEnd', sessionId: 's-other', reason: 'completed' },
      { type: 'turnEnd', sessionId: 's-main', reason: 'blocked' },
    ])
    source.dispose()
  })
})

describe('宿主信号源：挂起请求', () => {
  it('审批出现与裁决分别建立与解除 approval 挂起', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    host.emit('session/event', session, { type: 'approval/asked', data: { id: 'ap-1', toolName: 'bash' } })
    host.emit('session/event', session, { type: 'approval/decided', data: { id: 'ap-1', outcome: 'rejected' } })

    expect(signals).toEqual([
      { type: 'pending', sessionId: 's-main', kind: 'approval', key: 'ap-1', active: true },
      { type: 'pending', sessionId: 's-main', kind: 'approval', key: 'ap-1', active: false },
    ])
    source.dispose()
  })

  it('提问工具调用建立挂起，结果到达后按调用标识解除', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    host.emit('session/event', session, {
      type: 'tool/call',
      data: { callId: 'call-1', name: 'ask_user_question', arguments: '{}' },
    })
    host.emit('session/event', session, {
      type: 'tool/result',
      data: { message: { role: 'tool', toolCallId: 'call-1', content: [] } },
    })

    expect(signals).toEqual([
      { type: 'pending', sessionId: 's-main', kind: 'question', key: 'call-1', active: true },
      { type: 'pending', sessionId: 's-main', kind: 'question', key: 'call-1', active: false },
    ])
    source.dispose()
  })

  it('非提问工具调用与不匹配的结果不产生挂起信号', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    host.emit('session/event', session, {
      type: 'tool/call',
      data: { callId: 'call-9', name: 'bash', arguments: '{}' },
    })
    host.emit('session/event', session, {
      type: 'tool/result',
      data: { message: { role: 'tool', toolCallId: 'call-9', content: [] } },
    })

    expect(signals).toEqual([])
    source.dispose()
  })
})

describe('宿主信号源：后台任务', () => {
  it('任务注册与结算按会话发布完整活跃标识集合', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    host.emit('session/event', session, { type: 'job/registered', data: { jobId: 'j-1', owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/registered', data: { jobId: 'j-2', owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: 'j-1', owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: 'j-2', owner: 's-main' } })

    expect(signals).toEqual([
      { type: 'jobs', sessionId: 's-main', jobIds: ['j-1'], available: true },
      { type: 'jobs', sessionId: 's-main', jobIds: ['j-1', 'j-2'], available: true },
      { type: 'jobs', sessionId: 's-main', jobIds: ['j-2'], available: true },
      { type: 'jobs', sessionId: 's-main', jobIds: [], available: true },
    ])
    source.dispose()
  })

  it('不同会话的活跃任务集合相互隔离', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    host.emit('session/event', mainSession('s-a'), { type: 'job/registered', data: { jobId: 'j-a1', owner: 's-a' } })
    host.emit('session/event', mainSession('s-b'), { type: 'job/registered', data: { jobId: 'j-b1', owner: 's-b' } })
    host.emit('session/event', mainSession('s-a'), { type: 'job/registered', data: { jobId: 'j-a2', owner: 's-a' } })
    host.emit('session/event', mainSession('s-a'), { type: 'job/settled', data: { jobId: 'j-a1', owner: 's-a' } })

    expect(signals).toEqual([
      { type: 'jobs', sessionId: 's-a', jobIds: ['j-a1'], available: true },
      { type: 'jobs', sessionId: 's-b', jobIds: ['j-b1'], available: true },
      { type: 'jobs', sessionId: 's-a', jobIds: ['j-a1', 'j-a2'], available: true },
      { type: 'jobs', sessionId: 's-a', jobIds: ['j-a2'], available: true },
    ])
    source.dispose()
  })

  it('缺少有效任务标识的注册与结算事件被忽略且不改变活跃集合', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    host.emit('session/event', session, { type: 'job/registered', data: { jobId: 'j-1', owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/registered', data: { owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/registered', data: { jobId: '', owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/registered', data: { jobId: 42, owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/settled', data: { owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: '', owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: null, owner: 's-main' } })
    host.emit('session/event', session, { type: 'job/settled' })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: 'j-1', owner: 's-main' } })

    expect(signals).toEqual([
      { type: 'jobs', sessionId: 's-main', jobIds: ['j-1'], available: true },
      { type: 'jobs', sessionId: 's-main', jobIds: [], available: true },
    ])
    source.dispose()
  })

  it('缺失归属会话时回退到事件所属会话', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-fallback')

    host.emit('session/event', session, { type: 'job/registered', data: { jobId: 'j-1' } })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: 'j-1' } })

    expect(signals).toEqual([
      { type: 'jobs', sessionId: 's-fallback', jobIds: ['j-1'], available: true },
      { type: 'jobs', sessionId: 's-fallback', jobIds: [], available: true },
    ])
    source.dispose()
  })

  it('显式归属会话覆盖事件所属会话', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const reporter = mainSession('s-reporter')

    host.emit('session/event', reporter, { type: 'job/registered', data: { jobId: 'j-1', owner: 's-owner' } })
    host.emit('session/event', reporter, { type: 'job/settled', data: { jobId: 'j-1', owner: 's-owner' } })

    expect(signals).toEqual([
      { type: 'jobs', sessionId: 's-owner', jobIds: ['j-1'], available: true },
      { type: 'jobs', sessionId: 's-owner', jobIds: [], available: true },
    ])
    source.dispose()
  })

  it('结算未登记任务时发布该会话当前完整集合而不影响其他任务', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    host.emit('session/event', session, { type: 'job/registered', data: { jobId: 'j-1' } })
    host.emit('session/event', session, { type: 'job/settled', data: { jobId: 'j-ghost' } })
    host.emit('session/event', mainSession('s-other'), { type: 'job/settled', data: { jobId: 'j-ghost' } })

    expect(signals).toEqual([
      { type: 'jobs', sessionId: 's-main', jobIds: ['j-1'], available: true },
      { type: 'jobs', sessionId: 's-main', jobIds: ['j-1'], available: true },
      { type: 'jobs', sessionId: 's-other', jobIds: [], available: true },
    ])
    source.dispose()
  })

  it('会话事件不可用时订阅方收到不可用信号，活跃集合为空且不抛错', async () => {
    const host = makeHost({ failOn: ['session/event'] })
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    expect(() => {
      host.emit('session/event', mainSession('s-main'), {
        type: 'job/registered',
        data: { jobId: 'j-1', owner: 's-main' },
      })
    }).not.toThrow()

    expect(signals).toEqual([{ type: 'jobs', available: false }])
    await expect(source.snapshot()).resolves.toEqual({ type: 'snapshot', sessions: [], jobsAvailable: false })
    source.dispose()
  })
})

describe('宿主信号源：容错与释放', () => {
  it('未知事件类型、缺失会话与不完整载荷都被忽略且不抛错', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)
    const session = mainSession('s-main')

    expect(() => {
      host.emit('session/event', undefined, { type: 'turn/end', data: { reason: { kind: 'completed' } } })
      host.emit('session/event', session, { type: 'unknown/event', data: {} })
      host.emit('session/event', session, { type: 'approval/asked' })
      host.emit('session/event', session, { type: 'turn/end', data: {} })
      host.emit('agent/status', { status: 'running' })
      host.emit('agent/status', { agent: agentOf(session, 'running'), status: 'mystery' })
    }).not.toThrow()

    expect(signals).toEqual([{ type: 'turnEnd', sessionId: 's-main', reason: 'unknown' }])
    source.dispose()
  })

  it('单个订阅的取消函数只移除该监听器', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const first = record(source)
    const second = record(source)

    first.off()
    host.emit('agent/status', { agent: agentOf(mainSession('s-main'), 'running'), status: 'running' })

    expect(first.signals).toEqual([])
    expect(second.signals).toEqual([{ type: 'activity', sessionId: 's-main', running: true, origin: 'main' }])
    source.dispose()
  })

  it('单个监听器抛错不影响同批其余监听器', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const seen: HostSignal[] = []
    source.subscribe(() => {
      throw new Error('listener failed')
    })
    source.subscribe((signal) => seen.push(signal))

    expect(() => {
      host.emit('agent/status', { agent: agentOf(mainSession('s-main'), 'running'), status: 'running' })
    }).not.toThrow()
    expect(seen).toEqual([{ type: 'activity', sessionId: 's-main', running: true, origin: 'main' }])
    source.dispose()
  })

  it('dispose 解除全部宿主订阅并停止通知', () => {
    const host = makeHost()
    const source = createHostSignalSource(host.ctx)
    const { signals } = record(source)

    source.dispose()
    host.emit('agent/status', { agent: agentOf(mainSession('s-main'), 'running'), status: 'running' })

    expect(host.released).toEqual(['session/event', 'agent/status'])
    expect(signals).toEqual([])
    expect(() => source.dispose()).not.toThrow()
  })
})
