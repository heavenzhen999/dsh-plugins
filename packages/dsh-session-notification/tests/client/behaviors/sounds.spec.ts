/** Web Audio 发声引擎：node 环境 + 手写最小假 AudioContext 注入 globalThis；每次播放先查上传槽，故内置语音也走异步路径，断言前统一 `flushAsync()`。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const customAudioMock = vi.hoisted(() => ({ getCustomAudio: vi.fn() }))
vi.mock('../../../src/client/behaviors/custom-audio.ts', () => ({ getCustomAudio: customAudioMock.getCustomAudio }))

type SoundsModule = typeof import('../../../src/client/behaviors/sounds.ts')

interface FakeAudioOptions {
  state?: string
  resumeRejects?: boolean
  decodeFail?: boolean
  /** 所有 create* 方法抛错（环境异常模拟）。 */
  throwing?: boolean
}

interface OscLogEntry {
  wave: string
  freq: number
}

/** 构造最小假 AudioContext 类；记录创建次数 / master / decode / resume。 */
function makeFakeAudio(options: FakeAudioOptions = {}) {
  const created = { ctx: 0, oscillator: 0, gain: 0, compressor: 0, bufferSource: 0 }
  const oscLog: OscLogEntry[] = []
  const decodeCalls: unknown[] = []
  const resumeCalls: number[] = []
  const startedSources: unknown[] = []
  let instance: FakeAudioContext | null = null

  const boom = (): never => {
    throw new Error('fake audio environment failure')
  }

  class FakeAudioContext {
    currentTime = 10
    state: string = options.state ?? 'running'
    destination = { connect: () => undefined }
    gains: Array<{
      gain: {
        value: number
        setValueAtTime: ReturnType<typeof vi.fn>
        linearRampToValueAtTime: ReturnType<typeof vi.fn>
      }
      connect: ReturnType<typeof vi.fn>
    }> = []
    oscillators: unknown[] = []
    resume = vi.fn(async () => {
      resumeCalls.push(1)
      if (options.resumeRejects) throw new Error('resume rejected (no user gesture)')
    })
    decodeAudioData = vi.fn(async (bytes: unknown) => {
      decodeCalls.push(bytes)
      if (options.decodeFail) throw new Error('decode failed')
      return { duration: 1 }
    })

    constructor() {
      created.ctx += 1
      instance = this
    }

    createOscillator(): unknown {
      if (options.throwing) boom()
      created.oscillator += 1
      const node = {
        type: '',
        frequency: { value: 0 },
        connect: vi.fn(),
        start: vi.fn(() => {
          oscLog.push({ wave: node.type as string, freq: node.frequency.value as number })
        }),
        stop: vi.fn(),
      }
      this.oscillators.push(node)
      return node
    }

    createGain(): unknown {
      if (options.throwing) boom()
      created.gain += 1
      // 模拟真实 GainNode：node.gain 是 AudioParam（value + 包络方法都在其上）
      const node = {
        gain: {
          value: 0,
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      }
      this.gains.push(node)
      return node
    }

    createDynamicsCompressor(): unknown {
      if (options.throwing) boom()
      created.compressor += 1
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        attack: { value: 0 },
        release: { value: 0 },
        connect: vi.fn(),
      }
    }

    createBufferSource(): unknown {
      if (options.throwing) boom()
      created.bufferSource += 1
      const node = {
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(() => startedSources.push(node)),
      }
      return node
    }
  }

  return {
    Ctor: FakeAudioContext as unknown as { new (): unknown },
    created,
    oscLog,
    decodeCalls,
    resumeCalls,
    startedSources,
    instance: () =>
      instance as unknown as {
        gains: Array<{ gain: { value: number } }>
      } | null,
  }
}

/** 假 fetch：记录请求 URL；ok=false 模拟路由 404/500。 */
function makeFetch(options: { ok?: boolean; status?: number } = {}): {
  impl: ReturnType<typeof vi.fn>
  calls: string[]
} {
  const calls: string[] = []
  const ok = options.ok ?? true
  const impl = vi.fn(async (input: unknown) => {
    calls.push(String(input))
    return {
      ok,
      status: options.status ?? (ok ? 200 : 404),
      arrayBuffer: async () => new ArrayBuffer(8),
    }
  })
  return { impl, calls }
}

/** 重新装载模块（重置懒建单例 + 语音缓存）+ 注入全局 AudioContext / fetch。 */
async function loadSounds(ctor: unknown, extraGlobals?: Record<string, unknown>): Promise<SoundsModule> {
  vi.resetModules()
  if (ctor) {
    vi.stubGlobal('AudioContext', ctor)
  } else {
    vi.stubGlobal('AudioContext', undefined)
  }
  for (const [key, value] of Object.entries(extraGlobals ?? {})) vi.stubGlobal(key, value)
  return await import('../../../src/client/behaviors/sounds.ts')
}

async function flushAsync(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

function uploadedAudio(): {
  blob: { arrayBuffer: () => Promise<ArrayBuffer> }
  name: string
  type: string
  size: number
} {
  return { blob: { arrayBuffer: async () => new ArrayBuffer(8) }, name: 'ding.wav', type: 'audio/wav', size: 8 }
}

describe('sounds', () => {
  beforeEach(() => {
    customAudioMock.getCustomAudio.mockReset()
    customAudioMock.getCustomAudio.mockImplementation(async () => null)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('S1 懒建', () => {
    it('play 前无 ctx；play 后创建 1 次，重复 play 不重复建', async () => {
      const fake = makeFakeAudio()
      const sounds = await loadSounds(fake.Ctor)
      expect(fake.created.ctx).toBe(0)

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()
      expect(fake.created.ctx).toBe(1)

      sounds.playKindSound('question', { volume: 80 })
      sounds.playKindSound('approval', { volume: 80 })
      await flushAsync()
      expect(fake.created.ctx).toBe(1)
    })
  })

  describe('S2 单一播放源（1.1/1.5）：零 oscillator', () => {
    it('completed 事件 → 单一语音播放源、零 oscillator', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })
      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(1)
    })

    it('question 事件 → 单一语音播放源、零 oscillator', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })
      sounds.playKindSound('question', { volume: 80 })
      await flushAsync()
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(1)
    })

    it('approval 事件 → 单一语音播放源、零 oscillator', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })
      sounds.playKindSound('approval', { volume: 80 })
      await flushAsync()
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(1)
    })

    it('内置语音兜底：无上传时恰好一个播放源、零 oscillator', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })
      sounds.playKindSound('approval', { volume: 80 })
      await flushAsync()
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(1)
    })
  })

  describe('S3 音量 0 不发声（1.4）', () => {
    it('volume 0 → master gain 归零（即使有上传音频在，也无可闻输出）', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
      const fake = makeFakeAudio()
      const sounds = await loadSounds(fake.Ctor)

      sounds.playKindSound('completed', { volume: 0 })
      await flushAsync()

      const master = fake.instance()?.gains[0]
      expect(master?.gain.value).toBe(0)
      expect(fake.oscLog).toHaveLength(0)
    })
  })

  describe('S4 上传槽缺失/读取失败', () => {
    it('getCustomAudio → null → 播该 kind 内置语音（voice 路由）', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(null)
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('approval', { volume: 80 })
      await flushAsync()

      expect(customAudioMock.getCustomAudio).toHaveBeenCalledWith('approval')
      expect(f.calls[0]).toContain('kind=approval&lang=en')
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(1)
    })

    it('getCustomAudio 读取异常（IDB 不可用）→ 零合成音、走语音单链、不抛不炸', async () => {
      customAudioMock.getCustomAudio.mockRejectedValue(new Error('indexeddb unavailable'))
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      expect(() => sounds.playKindSound('completed', { volume: 80 })).not.toThrow()
      await flushAsync()
      expect(fake.oscLog).toHaveLength(0)
      expect(f.calls).toHaveLength(1)
      expect(fake.startedSources).toHaveLength(1)
    })
  })

  describe('S5 已上传音频优先（D13：对所有非静音取值生效）', () => {
    it('有 blob → decodeAudioData 被调并播 bufferSource（mock 成功）', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
      const fake = makeFakeAudio()
      const sounds = await loadSounds(fake.Ctor)

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()

      expect(fake.decodeCalls).toHaveLength(1)
      expect(fake.decodeCalls[0]).toBeInstanceOf(ArrayBuffer)
      expect(fake.created.bufferSource).toBe(1)
      expect(fake.startedSources).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
    })

    it('上传优先级：命中上传槽即播上传音频、不播内置语音', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
      const fake = makeFakeAudio()
      const sounds = await loadSounds(fake.Ctor)

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()

      expect(fake.startedSources).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
    })
  })

  describe('S6 volume → master gain 映射', () => {
    it('playKindSound cfg.volume → masterGain.value = volume/100；setMasterVolume 即时生效', async () => {
      const fake = makeFakeAudio()
      const sounds = await loadSounds(fake.Ctor)

      sounds.playKindSound('question', { volume: 40 })
      await flushAsync()
      const master = fake.instance()?.gains[0]
      expect(master?.gain.value).toBe(0.4)

      sounds.setMasterVolume(20)
      expect(master?.gain.value).toBe(0.2)

      sounds.playKindSound('question', { volume: 60 })
      expect(master?.gain.value).toBe(0.6)
      await flushAsync()
    })

    it('越界/非法 volume 收敛到 [0,1]', async () => {
      const fake = makeFakeAudio()
      const sounds = await loadSounds(fake.Ctor)
      sounds.playKindSound('question', { volume: 999 })
      await flushAsync()
      const master = fake.instance()?.gains[0]
      expect(master?.gain.value).toBe(1)
      sounds.playKindSound('question', { volume: -5 })
      expect(master?.gain.value).toBe(0)
      await flushAsync()
    })
  })

  describe('S7 unlock', () => {
    it('suspended 态 unlockAudio → resume 被调', async () => {
      const fake = makeFakeAudio({ state: 'suspended' })
      const sounds = await loadSounds(fake.Ctor)
      await sounds.unlockAudio()
      expect(fake.resumeCalls).toHaveLength(1)
    })

    it('非手势路径 resume 失败 → unlockAudio resolve 不抛', async () => {
      const fake = makeFakeAudio({ state: 'suspended', resumeRejects: true })
      const sounds = await loadSounds(fake.Ctor)
      await expect(sounds.unlockAudio()).resolves.toBeUndefined()
      expect(fake.resumeCalls).toHaveLength(1)
    })

    it('环境无 AudioContext → unlockAudio 静默 resolve', async () => {
      const fake = makeFakeAudio()
      const sounds = await loadSounds(undefined)
      await expect(sounds.unlockAudio()).resolves.toBeUndefined()
      expect(fake.created.ctx).toBe(0)
    })

    it('previewKindSound（试听入口）解锁后走语音单链', async () => {
      const fake = makeFakeAudio({ state: 'suspended' })
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })
      sounds.previewKindSound('completed', { volume: 80 })
      await flushAsync()
      expect(fake.resumeCalls).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(1)
    })
  })

  describe('S8 播放异常静默', () => {
    it('构造抛错的环境 → 各导出不 throw（静默纪律）', async () => {
      const fake = makeFakeAudio({ throwing: true })
      const sounds = await loadSounds(fake.Ctor)

      expect(() => sounds.playKindSound('completed', { volume: 80 })).not.toThrow()
      expect(() => sounds.previewKindSound('completed', { volume: 80 })).not.toThrow()
      expect(() => sounds.setMasterVolume(30)).not.toThrow()
      await flushAsync()
      // play + preview 各尝试建 ctx 一次（构造函数执行即计数，后续 create* 抛错被吞）
      expect(fake.created.ctx).toBeGreaterThanOrEqual(1)
    })
  })

  describe('上传音频 decode 失败不降级', () => {
    it('blob 解码失败 → 零 oscillator、零播放源、不抛错', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
      const fake = makeFakeAudio({ decodeFail: true })
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      expect(() => sounds.playKindSound('approval', { volume: 80 })).not.toThrow()
      await flushAsync()

      expect(fake.decodeCalls).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(0)
      expect(f.calls).toHaveLength(0)
    })
  })

  describe('S9 webkit 前缀兜底（R6，额外）', () => {
    it('无 AudioContext 但有 window.webkitAudioContext → 走前缀建 ctx', async () => {
      const fake = makeFakeAudio()
      const sounds = await loadSounds(undefined, {
        window: { webkitAudioContext: fake.Ctor },
      })
      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()
      expect(fake.created.ctx).toBe(1)
      expect(fake.oscLog).toHaveLength(0)
    })
  })

  describe('S11 voice 播报：取字节 / 解码 / 播放', () => {
    it('无上传 → 请求语音路由（kind + lang + 时间戳）并播 bufferSource', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })
      sounds.setActiveLocale('zh')

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()

      expect(f.calls).toHaveLength(1)
      expect(f.calls[0]).toContain('/dsh-session-notification/voice?kind=completed&lang=zh&t=')
      expect(fake.decodeCalls).toHaveLength(1)
      expect(fake.decodeCalls[0]).toBeInstanceOf(ArrayBuffer)
      expect(fake.startedSources).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
    })

    it('默认语言 en；切语言后后续请求 lang 跟随（含缓存 key 按语言区分）', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()
      expect(f.calls[0]).toContain('lang=en')

      sounds.setActiveLocale('zh')
      sounds.playKindSound('approval', { volume: 80 })
      await flushAsync()
      expect(f.calls).toHaveLength(2)
      expect(f.calls[1]).toContain('lang=zh')
    })

    it('连续两次同 kind+lang → 第二次命中缓存（不重复 fetch，仍可播放）', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('question', { volume: 80 })
      await flushAsync()
      sounds.playKindSound('question', { volume: 80 })
      await flushAsync()

      expect(f.calls).toHaveLength(1)
      expect(fake.decodeCalls).toHaveLength(1)
      expect(fake.startedSources).toHaveLength(2)
    })

    it('路由 404（res.ok=false）→ 零 oscillator、零播放源，零抛出', async () => {
      const fake = makeFakeAudio()
      const f = makeFetch({ ok: false, status: 404 })
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      expect(() => sounds.playKindSound('approval', { volume: 80 })).not.toThrow()
      await flushAsync()

      expect(f.calls).toHaveLength(1)
      expect(fake.decodeCalls).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(0)
      expect(fake.oscLog).toHaveLength(0)
    })

    it('fetch 抛错（路由缺失 / 无 fetch）→ 零 oscillator、零播放源，零抛出', async () => {
      const fake = makeFakeAudio()
      const impl = vi.fn(async () => {
        throw new Error('network down')
      })
      const sounds = await loadSounds(fake.Ctor, { fetch: impl })

      expect(() => sounds.playKindSound('approval', { volume: 80 })).not.toThrow()
      await flushAsync()
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(0)
    })

    it('decodeAudioData reject → 零 oscillator、零播放源，零抛出', async () => {
      const fake = makeFakeAudio({ decodeFail: true })
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()

      expect(f.calls).toHaveLength(1)
      expect(fake.decodeCalls).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
      expect(fake.startedSources).toHaveLength(0)
    })

    it('有上传音频 → 播上传音频且不发语音请求（红线 7）', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
      const fake = makeFakeAudio()
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()

      expect(f.calls).toHaveLength(0)
      expect(fake.decodeCalls).toHaveLength(1)
      expect(fake.startedSources).toHaveLength(1)
      expect(fake.oscLog).toHaveLength(0)
    })

    it('previewKindSound：试听与实播同链（发语音请求）', async () => {
      const fake = makeFakeAudio({ state: 'suspended' })
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.previewKindSound('question', { volume: 80 })
      await flushAsync()

      expect(fake.resumeCalls).toHaveLength(1)
      expect(f.calls).toHaveLength(1)
      expect(f.calls[0]).toContain('kind=question&lang=en')
      expect(fake.startedSources).toHaveLength(1)
    })

    it('同链（无上传）：previewKindSound 与 playKindSound 落到同一条语音路由', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(null)
      const fake = makeFakeAudio({ state: 'suspended' })
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()
      sounds.previewKindSound('approval', { volume: 80 })
      await flushAsync()

      expect(f.calls).toHaveLength(2)
      expect(f.calls[0]).toContain('kind=completed&lang=en')
      expect(f.calls[1]).toContain('kind=approval&lang=en')
      expect(fake.startedSources).toHaveLength(2)
      expect(fake.oscLog).toHaveLength(0)
    })

    it('同链（有上传）：previewKindSound 与 playKindSound 都播上传音频、都不发语音请求', async () => {
      customAudioMock.getCustomAudio.mockResolvedValue(uploadedAudio())
      const fake = makeFakeAudio({ state: 'suspended' })
      const f = makeFetch()
      const sounds = await loadSounds(fake.Ctor, { fetch: f.impl })

      sounds.playKindSound('completed', { volume: 80 })
      await flushAsync()
      sounds.previewKindSound('question', { volume: 80 })
      await flushAsync()

      expect(f.calls).toHaveLength(0)
      expect(fake.decodeCalls).toHaveLength(2)
      expect(fake.startedSources).toHaveLength(2)
      expect(fake.oscLog).toHaveLength(0)
    })
  })
})
