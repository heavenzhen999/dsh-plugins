/**
 * Web Audio 发声引擎（browser 半区）：AudioContext 懒建单例，播放链为 素材 gain → master gain（volume）→ 软限幅 → destination。
 *
 * @module dsh-session-notification/client/behaviors/sounds
 */
import type { EventKind } from '../../shared/sound.ts'
import { getCustomAudio } from './custom-audio.ts'
import { loadVoiceBuffer } from './voice-cache.ts'

/** 播放配置面：只剩音量，事件开关由引擎把关。 */
export interface SoundConfig {
  volume: number
}
let ctx: AudioContext | null = null
let masterGain: GainNode | null = null

/** 主音量持续态（0–1）；设置卡滑块经 setMasterVolume 更新。默认 0.8（volume 80）。 */
let masterVolume = 0.8

/** 语音播报当前语言（`setActiveLocale` 更新；未接线前默认 'en'，与 locale 服务 FALLBACK 一致）。 */
let activeLocale: 'zh' | 'en' = 'en'

/** volume 0–100 → 0–1，越界收敛到 [0,1]；非法值回落当前主音量。 */
function normalizeVolume(volume: number): number {
  if (!Number.isFinite(volume)) return masterVolume
  const v = volume / 100
  return v < 0 ? 0 : v > 1 ? 1 : v
}
type AudioContextCtor = typeof AudioContext
function getAudioContextCtor(): AudioContextCtor | null {
  try {
    if (typeof AudioContext !== 'undefined') return AudioContext
    if (typeof window !== 'undefined') {
      const w = window as unknown as { webkitAudioContext?: AudioContextCtor }
      if (typeof w.webkitAudioContext === 'function') return w.webkitAudioContext
    }
  } catch {
    /* 环境探测失败按不支持处理 */
  }
  return null
}

/** 懒建播放链（幂等）：ctx + masterGain + 限幅；任何一环失败（环境不支持等）→ 静默返回 false，调用方放弃本次发声。 */
function ensureContext(): boolean {
  if (ctx && masterGain) return true
  try {
    const ctor = getAudioContextCtor()
    if (!ctor) return false
    const next = new ctor()
    const master = next.createGain()
    master.gain.value = masterVolume
    let compressor: DynamicsCompressorNode | null = null
    try {
      compressor = next.createDynamicsCompressor()
      // 软限幅兜底（threshold ≈ -1dB、小 knee、高 ratio），防削波/爆音
      compressor.threshold.value = -1
      compressor.knee.value = 6
      compressor.ratio.value = 16
      compressor.attack.value = 0.003
      compressor.release.value = 0.25
      compressor.connect(next.destination)
    } catch {
      compressor = null // 环境不支持限幅 → 直连 destination，不崩溃
    }
    master.connect(compressor ?? next.destination)
    ctx = next
    masterGain = master
    return true
  } catch {
    return false
  }
}
function applyMasterVolume(volume: number): void {
  masterVolume = normalizeVolume(volume)
  if (ctx && masterGain) masterGain.gain.value = masterVolume
}

/** 播放自定义音频 blob（decodeAudioData → bufferSource → master 链）；失败上抛由调用方吞掉。 */
async function playStoredBlob(blob: Blob): Promise<void> {
  if (!ensureContext()) return
  const ac = ctx as AudioContext
  const buffer = await ac.decodeAudioData(await blob.arrayBuffer())
  const source = ac.createBufferSource()
  source.buffer = buffer
  const gain = ac.createGain()
  gain.gain.value = 1
  source.connect(gain)
  gain.connect(masterGain as GainNode)
  source.start(ac.currentTime + 0.05)
}

/** 播放该事件的内置语音（fire-and-forget）：取字节/解码/播放任一失败 → 静默跳过本次播放，不降级、不向上抛。 */
function playVoice(kind: EventKind): void {
  void (async () => {
    try {
      if (!ensureContext()) return
      const ac = ctx as AudioContext
      const buffer = await loadVoiceBuffer(kind, activeLocale, ac)
      const source = ac.createBufferSource()
      source.buffer = buffer
      const gain = ac.createGain()
      gain.gain.value = 1
      source.connect(gain)
      gain.connect(masterGain as GainNode)
      source.start(ac.currentTime + 0.05)
    } catch {
      /* 静默：语音不可用时不降级、不抛错 */
    }
  })()
}

/** 解锁音频：只在用户手势链（试听）内调用；ctx suspended → resume，失败静默吞（自动播放路径禁止假装手势）。 */
export async function unlockAudio(): Promise<void> {
  try {
    if (!ensureContext()) return
    if (ctx?.state === 'suspended') {
      try {
        await ctx.resume()
      } catch {
        /* 手势链内 resume 被拒 → 静默，不抛出 */
      }
    }
  } catch {
    /* 环境异常静默 */
  }
}

/** 设置主音量（0–100）；设置卡滑块即时调用，并持久为后续播放默认。 */
export function setMasterVolume(volume: number): void {
  try {
    applyMasterVolume(volume)
  } catch {
    /* 静默 */
  }
}

/** 设置语音播报语言（locale 接线调用）。 */
export function setActiveLocale(locale: 'zh' | 'en'): void {
  try {
    if (locale === 'zh' || locale === 'en') activeLocale = locale
  } catch {
    /* 静默 */
  }
}

/** 按事件 kind 播放（引擎调用，fire-and-forget）：走 `playResolved` 唯一链；任一环节失败静默跳过、不降级。 */
export function playKindSound(kind: EventKind, cfg: SoundConfig): void {
  try {
    playResolved(kind, cfg)
  } catch {
    /* 静默纪律：播放异常永不向上抛 */
  }
}

/** 唯一素材选择链（实播与试听共用，故「试听 = 实际会播什么」）：上传优先，其次内置语音；任一失败静默跳过。 */
function playResolved(kind: EventKind, cfg: SoundConfig): void {
  applyMasterVolume(cfg.volume)
  void (async () => {
    let stored: Awaited<ReturnType<typeof getCustomAudio>> = null
    try {
      stored = await getCustomAudio(kind)
    } catch {
      stored = null // 存储不可用：视作无上传，继续语音单链（不回退合成音、不抛）
    }
    if (!stored) {
      playVoice(kind)
      return
    }
    try {
      await playStoredBlob(stored.blob)
    } catch {
      /* 上传解码/播放失败：静默跳过本次播放，不回退所选音 */
    }
  })()
}

/** 试听（唯一试听入口，兼 autoplay 解锁入口）：手势链内先解锁，再走与实播同一条 `playResolved` 链。 */
export function previewKindSound(kind: EventKind, cfg: SoundConfig): void {
  try {
    void unlockAudio().then(() => {
      try {
        playResolved(kind, cfg)
      } catch {
        /* 静默 */
      }
    })
  } catch {
    /* 静默纪律：试听异常永不向上抛 */
  }
}
