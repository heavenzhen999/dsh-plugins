/** 播放解析优先级（真实播放链 + 真实装配）：只 mock 上传槽（IndexedDB 边界），断言「上传音频 > 内置语音 > 静默」与失败静默；环境 node（AudioContext / fetch 用全局替身）。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { SETTLE_MS } from '../../../src/client/behaviors/engine.ts'
import {
  fakeSessionStatusUi,
  flushAsync,
  mountClientPlugin,
  trackUncaught,
} from '../../stubs/session-notification-assembly.ts'

const customAudioMock = vi.hoisted(() => ({ getCustomAudio: vi.fn() }))
vi.mock('../../../src/client/behaviors/custom-audio.ts', () => ({ getCustomAudio: customAudioMock.getCustomAudio }))

interface AudioRecord {
  contexts: number
  bufferSources: number
  decodes: number
  started: number
}

function makeAudioEnv(): {
  Ctor: { new (): unknown }
  record: AudioRecord
  decodeFails: { value: boolean }
} {
  const record: AudioRecord = { contexts: 0, bufferSources: 0, decodes: 0, started: 0 }
  const decodeFails = { value: false }

  class FakeAudioContext {
    currentTime = 0
    state = 'running'
    destination = { connect: () => undefined }
    constructor() {
      record.contexts += 1
    }
    createGain(): unknown {
      return { gain: { value: 0 }, connect: () => undefined }
    }
    createDynamicsCompressor(): unknown {
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        attack: { value: 0 },
        release: { value: 0 },
        connect: () => undefined,
      }
    }
    createBufferSource(): unknown {
      record.bufferSources += 1
      return {
        buffer: null,
        connect: () => undefined,
        start: () => {
          record.started += 1
        },
      }
    }
    decodeAudioData = async (_bytes: ArrayBuffer): Promise<{ duration: number }> => {
      record.decodes += 1
      if (decodeFails.value) throw new Error('decode failed')
      return { duration: 1 }
    }
  }

  return { Ctor: FakeAudioContext, record, decodeFails }
}

function makeFetchEnv(): {
  impl: ReturnType<typeof vi.fn>
  calls: string[]
  mode: { value: 'ok' | 'not-found' | 'reject' }
} {
  const calls: string[] = []
  const mode = { value: 'ok' as 'ok' | 'not-found' | 'reject' }
  const impl = vi.fn(async (input: unknown) => {
    calls.push(String(input))
    if (mode.value === 'reject') throw new Error('voice route unavailable')
    return {
      ok: mode.value === 'ok',
      status: mode.value === 'ok' ? 200 : 404,
      arrayBuffer: async () => new ArrayBuffer(8),
    }
  })
  return { impl, calls, mode }
}

function uploadedAudio(): { blob: { arrayBuffer: () => Promise<ArrayBuffer> } } {
  return { blob: { arrayBuffer: async () => new ArrayBuffer(8) } }
}

const audio = makeAudioEnv()
const fetchEnv = makeFetchEnv()
let uncaught: ReturnType<typeof trackUncaught>

beforeEach(() => {
  // 重置模块图：packages/dsh-session-notification/src/client/behaviors/sounds.ts 的 AudioContext 单例、voice-cache 的解码缓存都按用例清空。
  vi.resetModules()
  audio.record.contexts = 0
  audio.record.bufferSources = 0
  audio.record.decodes = 0
  audio.record.started = 0
  audio.decodeFails.value = false
  fetchEnv.calls.length = 0
  fetchEnv.mode.value = 'ok'
  customAudioMock.getCustomAudio.mockReset()
  vi.stubGlobal('AudioContext', audio.Ctor)
  vi.stubGlobal('fetch', fetchEnv.impl)
  uncaught = trackUncaught()
})

afterEach(async () => {
  await flushAsync()
  try {
    expect(uncaught.errors, '播放链静默路径不得产生未捕获异常 / 未处理 rejection').toEqual([])
  } finally {
    uncaught.dispose()
    vi.unstubAllGlobals()
  }
})

/** 装配真实 client + 首帧「运行中」，返回可手动推进的状态表。 */
async function mountRunning(): Promise<{
  ui: ReturnType<typeof fakeSessionStatusUi>
  status: Map<string, unknown>
  root: Awaited<ReturnType<typeof mountClientPlugin>>['root']
}> {
  const status = new Map<string, unknown>([['main-1', { running: true, completionUnread: false }]])
  const ui = fakeSessionStatusUi(status)
  const { root, fiber } = await mountClientPlugin({
    uiSession: ui.impl,
    settingsValue: { volume: 80 },
    list: { ids: ['main-1'], byId: { 'main-1': { id: 'main-1' } } },
  })
  await fiber
  return { ui, status, root }
}

async function goIdle(ui: ReturnType<typeof fakeSessionStatusUi>, status: Map<string, unknown>): Promise<void> {
  status.set('main-1', { running: false })
  // 完成音经引擎的稳定窗口：切假计时器推进到期，再让播放链落定。
  vi.useFakeTimers()
  ui.emit()
  vi.advanceTimersByTime(SETTLE_MS)
  vi.useRealTimers()
  await flushAsync()
  await flushAsync()
}

describe('E2E 解析优先级：已上传音频 > 内置语音 > 静默', () => {
  it('P1 有上传音频 → 播上传音频、不发语音请求（需求 3.4）', async () => {
    customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
    const { ui, status, root } = await mountRunning()
    await goIdle(ui, status)
    expect(fetchEnv.calls).toHaveLength(0)
    expect(audio.record.decodes).toBe(1)
    expect(audio.record.started).toBe(1)
    await root.fiber.dispose()
  })

  it('P2 无上传 → 走内置语音路由并播放（默认语言 en）', async () => {
    customAudioMock.getCustomAudio.mockResolvedValue(null)
    const { ui, status, root } = await mountRunning()
    await goIdle(ui, status)
    expect(fetchEnv.calls).toHaveLength(1)
    expect(fetchEnv.calls[0]).toContain('/dsh-session-notification/voice?kind=completed&lang=en')
    expect(audio.record.started).toBe(1)
    await root.fiber.dispose()
  })

  it('P3 上传解码失败 → 静默跳过、不降级到内置语音（任一步失败静默）', async () => {
    customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
    audio.decodeFails.value = true
    const { ui, status, root } = await mountRunning()
    await goIdle(ui, status)
    expect(fetchEnv.calls).toHaveLength(0)
    expect(audio.record.started).toBe(0)
    await root.fiber.dispose()
  })

  it('P4 内置语音取字节失败（404）→ 零播放源、不抛错', async () => {
    customAudioMock.getCustomAudio.mockResolvedValue(null)
    fetchEnv.mode.value = 'not-found'
    const { ui, status, root } = await mountRunning()
    await goIdle(ui, status)
    expect(fetchEnv.calls).toHaveLength(1)
    expect(audio.record.started).toBe(0)
    await root.fiber.dispose()
  })

  it('P5 webServer 缺失 → host 不注册路由、浏览器取不到字节 → 播放链静默（需求 6.3）', async () => {
    const host = await import('../../../src/host/index.ts')

    // host 侧：真实 apply + 无 webServer 能力 → 不注册、不抛。
    const effects: Array<() => void> = []
    const hostCtx = Object.assign(new Context(), {
      effect(fn: () => () => void): () => void {
        const dispose = fn()
        effects.push(dispose)
        return dispose
      },
    })
    expect(() => host.apply(hostCtx)).not.toThrow()
    for (const dispose of effects) dispose()
    await hostCtx.fiber.dispose()

    // 浏览器侧：路由不存在 → 语音请求失败 → 静默跳过本次播放。
    customAudioMock.getCustomAudio.mockResolvedValue(null)
    fetchEnv.mode.value = 'reject'
    const { ui, status, root } = await mountRunning()
    await goIdle(ui, status)
    expect(fetchEnv.calls).toHaveLength(1)
    expect(audio.record.started).toBe(0)
    await root.fiber.dispose()
  })
})
