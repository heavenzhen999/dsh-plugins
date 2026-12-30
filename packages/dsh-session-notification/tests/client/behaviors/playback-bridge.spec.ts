/** 客户端播放桥：注入假事件流连接，验证角色地址、播放帧单次播放、去重、失败静默与卸载关闭。 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const soundsMock = vi.hoisted(() => ({ playKindSound: vi.fn() }))
vi.mock('../../../src/client/behaviors/sounds.ts', () => ({ playKindSound: soundsMock.playKindSound }))

import {
  createPlaybackBridge,
  type EventSourceLike,
  type PlaybackBridgeOptions,
} from '../../../src/client/behaviors/playback-bridge.ts'
import type { ReminderFrame } from '../../../src/shared/reminder-types.ts'
import { EVENTS_ENDPOINT_PATH } from '../../../src/shared/protocol.ts'
import type { EventKind } from '../../../src/shared/sound.ts'

/** 假事件流连接：记录地址、监听器与关闭次数，用例据此投递帧。 */
class FakeEventSource implements EventSourceLike {
  readonly listeners: Array<(event: Event) => void> = []
  closed = 0

  constructor(readonly url: string) {}

  addEventListener(_type: 'play', listener: (event: Event) => void): void {
    this.listeners.push(listener)
  }

  close(): void {
    this.closed += 1
  }

  /** 投递一帧：对象按宿主格式序列化，字符串原样发送（用于喂畸形数据）。 */
  emit(frame: ReminderFrame | string): void {
    const data = typeof frame === 'string' ? frame : JSON.stringify(frame)
    for (const listener of this.listeners) listener(Object.assign(new Event('play'), { data }))
  }
}

function playFrame(occurrenceId: string, kind: EventKind = 'completed', volume = 80): ReminderFrame {
  return { type: 'play', occurrenceId, kind, volume }
}

/** 装配被测桥：假连接工厂 + 播放桩，返回建连地址与连接实例供断言。 */
function harness(overrides: Partial<PlaybackBridgeOptions> = {}) {
  const urls: string[] = []
  const sources: FakeEventSource[] = []
  const play = vi.fn()
  const bridge = createPlaybackBridge({
    play,
    eventSourceFactory: (url) => {
      const source = new FakeEventSource(url)
      urls.push(url)
      sources.push(source)
      return source
    },
    ...overrides,
  })
  return { bridge, play, urls, sources }
}

beforeEach(() => {
  soundsMock.playKindSound.mockClear()
})

describe('播放桥连接', () => {
  it('用共享常量构造 role=play 地址并只建一条连接', () => {
    const h = harness()

    h.bridge.start()
    h.bridge.start()

    expect(h.urls).toEqual([`${EVENTS_ENDPOINT_PATH}?role=play`])
    expect(h.sources).toHaveLength(1)
    // 建连本身不补响：桥不拉取历史帧，只播连接后收到的帧
    expect(h.play).not.toHaveBeenCalled()
  })

  it('端点可由调用方覆写', () => {
    const h = harness({ endpoint: '/custom/events?role=play' })

    h.bridge.start()

    expect(h.urls).toEqual(['/custom/events?role=play'])
  })
})

describe('播放帧', () => {
  it('按帧内事件类型与音量播放一次', () => {
    const h = harness()
    h.bridge.start()

    h.sources[0].emit(playFrame('occ-1', 'question', 40))

    expect(h.play).toHaveBeenCalledTimes(1)
    expect(h.play).toHaveBeenCalledWith('question', 40)
  })

  it('默认走既有声音播放链', () => {
    const h = harness({ play: undefined })
    h.bridge.start()

    h.sources[0].emit(playFrame('occ-2', 'approval', 55))

    expect(soundsMock.playKindSound).toHaveBeenCalledTimes(1)
    expect(soundsMock.playKindSound).toHaveBeenCalledWith('approval', { volume: 55 })
  })

  it('同一 occurrence 的重复帧只播放一次，不同 occurrence 各自播放', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit(playFrame('occ-3'))
    source.emit(playFrame('occ-3'))
    source.emit(playFrame('occ-3', 'question', 30))
    source.emit(playFrame('occ-4'))

    expect(h.play).toHaveBeenCalledTimes(2)
    expect(h.play).toHaveBeenNthCalledWith(1, 'completed', 80)
    expect(h.play).toHaveBeenNthCalledWith(2, 'completed', 80)
  })

  it('播放抛错静默不外抛，且不影响后续帧', () => {
    const play = vi.fn(() => {
      throw new Error('audio unavailable')
    })
    const h = harness({ play })
    h.bridge.start()
    const source = h.sources[0]

    expect(() => source.emit(playFrame('occ-5'))).not.toThrow()
    expect(() => source.emit(playFrame('occ-6'))).not.toThrow()
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('非播放帧与畸形数据被忽略', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    source.emit('{"type":"notify","occurrenceId":"occ-7","sessionId":"s-1","kind":"question"}')
    source.emit('not-json')
    source.emit('{}')
    source.emit('{"type":"play","occurrenceId":"occ-8","kind":"unknown","volume":80}')
    source.emit('{"type":"play","occurrenceId":"occ-9","kind":"completed","volume":"80"}')

    expect(h.play).not.toHaveBeenCalled()
  })
})

describe('播放桥卸载', () => {
  it('关闭连接并可重复调用不重复关闭', () => {
    const h = harness()
    h.bridge.start()
    const source = h.sources[0]

    h.bridge.dispose()
    h.bridge.dispose()

    expect(source.closed).toBe(1)
  })

  it('清空去重记录，重连后同一 occurrence 可再次播放', () => {
    const h = harness()
    h.bridge.start()
    h.sources[0].emit(playFrame('occ-10'))
    h.bridge.dispose()

    h.bridge.start()
    h.sources[1].emit(playFrame('occ-10'))

    expect(h.play).toHaveBeenCalledTimes(2)
    expect(h.urls).toHaveLength(2)
  })
})
