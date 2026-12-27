/** 端到端发声与静默（装配级）：真实 `startEngine` / `statusFrameOf` / client `apply`，唯一替身是播放出口；播放链的解析优先级由 e2e-resolution.spec.ts 覆盖。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { SETTLE_MS, TREE_SETTLE_MS } from '../../../src/client/behaviors/engine.ts'
import {
  fakeSessions,
  fakeSessionStatusUi,
  flushAsync,
  mountClientPlugin,
  trackUncaught,
  type ListStateLike,
} from '../../stubs/session-notification-assembly.ts'

/** 播放出口替身（packages/dsh-session-notification/src/client/behaviors/sounds.ts 全部导出）：`playKindSound` 是断言对象，其余保持可调用空实现（`apply` 的 locale 接线与设置卡会 import 它们）。 */
const soundsMock = vi.hoisted(() => ({
  playKindSound: vi.fn(),
  setActiveLocale: vi.fn(),
  setMasterVolume: vi.fn(),
  previewKindSound: vi.fn(),
  unlockAudio: vi.fn(async () => {}),
}))

vi.mock('../../../src/client/behaviors/sounds.ts', () => ({
  playKindSound: soundsMock.playKindSound,
  setActiveLocale: soundsMock.setActiveLocale,
  setMasterVolume: soundsMock.setMasterVolume,
  previewKindSound: soundsMock.previewKindSound,
  unlockAudio: soundsMock.unlockAudio,
}))

type StatusMap = Map<string, unknown>

function row(running: boolean, pending?: { kind: string; key: string }): Record<string, unknown> {
  return { running, pendingInteraction: pending, completionUnread: false }
}

function listOf(entries: Record<string, { origin?: string; parentId?: string }>): ListStateLike {
  return { ids: Object.keys(entries), byId: entries }
}

let uncaught: ReturnType<typeof trackUncaught>

beforeEach(() => {
  uncaught = trackUncaught()
})

afterEach(async () => {
  // 用例体中途失败时 useRealTimers 来不及执行，残留的假计时器会让后续用例假红（级联污染）
  vi.useRealTimers()
  await flushAsync()
  try {
    expect(uncaught.errors, '静默路径不得产生未捕获异常 / 未处理 rejection').toEqual([])
  } finally {
    uncaught.dispose()
    vi.clearAllMocks()
  }
})

describe('E2E 发声：真实装配 + 真实引擎 + 真实帧构建', () => {
  it('E1 运行转空闲 → 恰好一次 play(completed, { volume })（含类别与配置音量）', async () => {
    const status: StatusMap = new Map([['main-1', row(true)]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      settingsValue: { volume: 42 },
      list: listOf({ 'main-1': {} }),
    })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false))
    vi.useFakeTimers()
    ui.emit()
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('completed', { volume: 42 })

    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    await root.fiber.dispose()
  })

  it('E2a 提问边：挂起请求标识更新 → play(question)', async () => {
    const status: StatusMap = new Map([['main-1', row(false, { kind: 'question', key: 'q-1' })]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({ 'main-1': {} }),
    })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false, { kind: 'question', key: 'q-2' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('question', { volume: CONFIG_DEFAULTS.volume })

    await root.fiber.dispose()
  })

  it('E2b 授权边：挂起请求标识更新 → play(approval)', async () => {
    const status: StatusMap = new Map([['main-1', row(false, { kind: 'approval', key: 'a-1' })]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({ 'main-1': {} }),
    })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false, { kind: 'approval', key: 'a-2' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('approval', { volume: CONFIG_DEFAULTS.volume })

    await root.fiber.dispose()
  })
})

describe('E2E 静默：五条路径播放函数零调用且不抛', () => {
  it('S1 子代理来源：running 边与挂起边都静默（origin = subagent）', async () => {
    const status: StatusMap = new Map([['sub-1', row(true)]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({ 'sub-1': { origin: 'subagent' } }),
    })
    await fiber
    await flushAsync()

    vi.useFakeTimers()
    status.set('sub-1', row(false))
    ui.emit()
    vi.advanceTimersByTime(SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    status.set('sub-1', row(false, { kind: 'approval', key: 'a-1' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    await root.fiber.dispose()
  })

  it('S2 来源未知：列表行缺失 → origin unknown → 静默（需求 6.4）', async () => {
    const status: StatusMap = new Map([['ghost-1', row(true)]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({}),
    })
    await fiber
    await flushAsync()

    // 完成音经稳定窗口：切假计时器推进到期，来源判据仍须把它挡在派发前。
    vi.useFakeTimers()
    status.set('ghost-1', row(false))
    ui.emit()
    vi.advanceTimersByTime(SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    status.set('ghost-1', row(false, { kind: 'question', key: 'q-1' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    await root.fiber.dispose()
  })

  it('S3 行开关关闭：completed 静默，其余类别不受影响（需求 3.1）', async () => {
    const status: StatusMap = new Map([['main-1', row(true)]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      settingsValue: { volume: 55, completed: { enabled: false }, question: { enabled: true } },
      list: listOf({ 'main-1': {} }),
    })
    await fiber
    await flushAsync()

    vi.useFakeTimers()
    status.set('main-1', row(false))
    ui.emit()
    vi.advanceTimersByTime(SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false, { kind: 'question', key: 'q-1' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('question', { volume: 55 })

    await root.fiber.dispose()
  })

  it('S4 状态面缺失：sessionStatus 缺省 → 不启动引擎、不碰会话列表（需求 6.1）', async () => {
    const sessions = fakeSessions({ ids: [], byId: {} })
    const { root, fiber } = await mountClientPlugin({ uiSession: {}, sessions })
    await expect(fiber).resolves.toBeDefined()
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()
    expect(sessions.reads()).toBe(0)
    expect(sessions.subscribes()).toBe(0)
    await root.fiber.dispose()
  })

  it('S5 webServer 缺失：不注册语音路由且 host apply 不抛（需求 6.3）', async () => {
    const host = await import('../../../src/host/index.ts')

    // 对照组：webServer 可用时 apply 确实走注册通路（同一 spy 恰好被调用一次）。
    const registerSpy = vi.fn(() => () => {})
    const okCtx = Object.assign(new Context(), {
      effect(fn: () => () => void): () => void {
        return fn()
      },
      webServer: { register: registerSpy },
    })
    expect(() => host.apply(okCtx)).not.toThrow()
    expect(registerSpy).toHaveBeenCalledTimes(1)
    await okCtx.fiber.dispose()

    // 缺失形态：register 不是函数 → 守卫跳过注册，装配不抛（effect 仍交回 disposer）。
    const effects: Array<() => void> = []
    const missingCtx = Object.assign(new Context(), {
      effect(fn: () => () => void): () => void {
        const dispose = fn()
        effects.push(dispose)
        return dispose
      },
      webServer: {},
    })
    expect(() => host.apply(missingCtx)).not.toThrow()
    expect(effects).toHaveLength(1)
    for (const dispose of effects) dispose()
    await missingCtx.fiber.dispose()

    expect(registerSpy).toHaveBeenCalledTimes(1)
  })
})

/** 端到端回归（真实组合根 `apply` + 真实 `statusFrameOf` + 真实 `startEngine`，播放出口仍是文件顶部的 `playKindSound` spy）：每个「零播放」用例都带一条正向对照（同装配里让主会话产生一次真实边、断言计数 +1），证明计数管线是活的、0 不是链路没挂上造出来的假静默。 */
describe('任务 3.2 · E2E 回归：帧范围收窄与挂起请求判重的真实链路', () => {
  it('R1 子代理会话大量进出（运行边 / 挂起边 / 离帧重现）→ 播放次数为 0（需求 1.1）', async () => {
    const status: StatusMap = new Map([['main-1', row(true)]])
    const ui = fakeSessionStatusUi(status)
    const subIds = Array.from({ length: 24 }, (_, i) => `sub-${i}`)
    const byId: Record<string, { origin?: string }> = { 'main-1': {} }
    for (const id of subIds) byId[id] = { origin: 'subagent' }
    const ghostIds = ['ghost-0', 'ghost-1', 'ghost-2']

    const { root, fiber } = await mountClientPlugin({ uiSession: ui.impl, list: listOf(byId) })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    // 8 轮进出：每轮翻转一半子代理的 running，另有一半带挂起请求且标识逐轮更新；每 3 路让 1 路整行离帧。
    for (let round = 0; round < 8; round += 1) {
      subIds.forEach((id, i) => {
        if ((i + round) % 3 === 0) {
          status.delete(id)
          return
        }
        const running = (i + round) % 2 === 0
        const pending =
          i % 4 === 0
            ? { kind: 'question', key: `q-${id}-${round}` }
            : i % 4 === 1
              ? { kind: 'approval', key: `a-${id}-${round}` }
              : undefined
        status.set(id, row(running, pending))
      })
      status.set(ghostIds[round % ghostIds.length]!, row(round % 2 === 0, { kind: 'approval', key: `g-${round}` }))
      ui.emit()
      await flushAsync()
      expect(soundsMock.playKindSound, `第 ${round} 轮子代理 / 未知来源活动不得发声`).not.toHaveBeenCalled()
    }

    // 正向对照：子代理全部停下、主会话随后停下 → 整树停稳，窗口到期恰好一声完成音。
    for (const id of subIds) status.set(id, row(false))
    status.set('main-1', row(false))
    vi.useFakeTimers()
    ui.emit()
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('completed', { volume: CONFIG_DEFAULTS.volume })

    await root.fiber.dispose()
  })

  it('R2 同一挂起请求撤下后同标识重现 → 窗口内仍只播 1 次（需求 2.2）', async () => {
    const status: StatusMap = new Map([['main-1', row(false)]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({ uiSession: ui.impl, list: listOf({ 'main-1': {} }) })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false, { kind: 'question', key: 'q-rep' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    status.set('main-1', row(false))
    ui.emit()
    await flushAsync()
    // 同标识重现 → 命中已播记忆，静默。
    status.set('main-1', row(false, { kind: 'question', key: 'q-rep' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    // 撤下形态二：整行离帧后再以同标识重现 → 同样静默。
    status.delete('main-1')
    ui.emit()
    await flushAsync()
    status.set('main-1', row(false, { kind: 'question', key: 'q-rep' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('question', { volume: CONFIG_DEFAULTS.volume })

    await root.fiber.dispose()
  })

  it('R3 越出 10 条已播记忆后同标识重现 → 再播 1 次（窗口外语义）', async () => {
    const status: StatusMap = new Map([['main-1', row(false)]])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({ uiSession: ui.impl, list: listOf({ 'main-1': {} }) })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false, { kind: 'question', key: 'q-old' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    // 再播 10 个不同标识：容量 10 的记忆窗把 q-old 挤出（命中不续命，故按插入序淘汰）。
    for (let i = 1; i <= 10; i += 1) {
      status.set('main-1', row(false, { kind: 'question', key: `q-fill-${i}` }))
      ui.emit()
      await flushAsync()
    }
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(11)

    // q-old 已出窗 → 同标识重现再播一次（limits 登记的已知限制）。
    status.set('main-1', row(false, { kind: 'question', key: 'q-old' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(12)
    expect(soundsMock.playKindSound).toHaveBeenLastCalledWith('question', { volume: CONFIG_DEFAULTS.volume })

    await root.fiber.dispose()
  })

  it('R4 主会话停下响一声 + 同空闲态重复上报不重播 + 首帧只登记基线（需求 3.1 / 3.2 / 3.3）', async () => {
    const status: StatusMap = new Map([
      ['main-a', row(true)],
      ['main-b', row(true)],
    ])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({ 'main-a': {}, 'main-b': {} }),
    })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-a', row(false))
    vi.useFakeTimers()
    ui.emit()
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('completed', { volume: CONFIG_DEFAULTS.volume })

    ui.emit()
    await flushAsync()
    ui.emit()
    await flushAsync()
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    await root.fiber.dispose()
  })
})

/** 整树空闲端到端：列表行带 `parentId` 构造真实父子树——假树（只给 `origin`）会让每个子代理各自成根、主会话「无后代」，判定落到 `SETTLE_MS` 而非 `TREE_SETTLE_MS`，故用「250ms 到点仍静默、1200ms 到点才响」把档位钉死。 */
describe('任务 3.2 · E2E 整树空闲：真实父子树的播放次数与顺序', () => {
  it('T1 子代理先停 0 次；整树停稳 1 次，且窗口按有后代的 1200ms 档（需求 1.1 / 1.2）', async () => {
    const status: StatusMap = new Map([
      ['main-1', row(true)],
      ['sub-1', row(true)],
      ['sub-2', row(true)],
    ])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({
        'main-1': {},
        'sub-1': { origin: 'subagent', parentId: 'main-1' },
        'sub-2': { origin: 'subagent', parentId: 'main-1' },
      }),
    })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    vi.useFakeTimers()
    // 子代理先停、主会话仍在运行 → 整树仍忙，推进满窗也一声不响。
    status.set('sub-1', row(false))
    status.set('sub-2', row(false))
    ui.emit()
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    // 整树停稳 → 窗口起点。先推进到无后代档（250ms）：真树必须仍未响，假树实现（子代理各自成根）会在这里提前发声。
    status.set('main-1', row(false))
    ui.emit()
    vi.advanceTimersByTime(SETTLE_MS)
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    vi.advanceTimersByTime(TREE_SETTLE_MS - SETTLE_MS)
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('completed', { volume: CONFIG_DEFAULTS.volume })
    vi.useRealTimers()
    await flushAsync()

    await root.fiber.dispose()
  })

  it('T2 整树忙→闲→忙→闲只响最后一次（需求 1.3）', async () => {
    const status: StatusMap = new Map([
      ['main-1', row(true)],
      ['sub-1', row(true)],
    ])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({ 'main-1': {}, 'sub-1': { origin: 'subagent', parentId: 'main-1' } }),
    })
    await fiber
    await flushAsync()

    vi.useFakeTimers()
    status.set('main-1', row(false))
    status.set('sub-1', row(false))
    ui.emit()
    vi.advanceTimersByTime(SETTLE_MS + 100)
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(true))
    ui.emit()
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(false))
    ui.emit()
    vi.advanceTimersByTime(SETTLE_MS)
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()
    vi.advanceTimersByTime(TREE_SETTLE_MS - SETTLE_MS)
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
    await flushAsync()

    await root.fiber.dispose()
  })

  it('T3 同一挂起请求重复上报只响 1 次；帧序列顺序为 question → completed（需求 3.1 / 3.3）', async () => {
    const status: StatusMap = new Map([
      ['main-1', row(true)],
      ['sub-1', row(true)],
    ])
    const ui = fakeSessionStatusUi(status)
    const { root, fiber } = await mountClientPlugin({
      uiSession: ui.impl,
      list: listOf({ 'main-1': {}, 'sub-1': { origin: 'subagent', parentId: 'main-1' } }),
    })
    await fiber
    await flushAsync()
    expect(soundsMock.playKindSound).not.toHaveBeenCalled()

    status.set('main-1', row(true, { kind: 'question', key: 'q-tree' }))
    ui.emit()
    await flushAsync()
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    for (let i = 0; i < 3; i += 1) {
      ui.emit()
      await flushAsync()
    }
    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)

    // 整树停稳 → 第二声完成音；两类事件的播放顺序固定。
    status.set('main-1', row(false))
    status.set('sub-1', row(false))
    vi.useFakeTimers()
    ui.emit()
    vi.advanceTimersByTime(TREE_SETTLE_MS)
    vi.useRealTimers()
    await flushAsync()
    expect(soundsMock.playKindSound.mock.calls).toEqual([
      ['question', { volume: CONFIG_DEFAULTS.volume }],
      ['completed', { volume: CONFIG_DEFAULTS.volume }],
    ])

    await root.fiber.dispose()
  })
})
