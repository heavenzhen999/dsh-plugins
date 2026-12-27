/**
 * 语音播报取字节与解码缓存（browser 半区）：路径与查询参数必须与 host 侧 `host/routes/voice.ts` 一致，含时间戳段 `t` 绕过浏览器缓存。
 *
 * @module dsh-session-notification/client/behaviors/voice-cache
 */
import { VOICE_ENDPOINT_PATH } from '../../shared/protocol.ts'
import type { EventKind } from '../../shared/sound.ts'

/** 语音语言取值域（与路由的 `lang` 查询参数一致）。 */
export type VoiceLocale = 'zh' | 'en'

/** decode 后的 `AudioBuffer` 缓存（key = `` `${kind}:${locale}` ``）：`decodeAudioData` 会 detach 入参，故只能缓存 decode 结果、不能缓存字节。 */
const voiceBuffers = new Map<string, AudioBuffer>()

/** 语音路由 URL（含时间戳段，每次调用生成新的 `t`）。 */
export function voiceEndpoint(kind: EventKind, locale: VoiceLocale): string {
  return `${VOICE_ENDPOINT_PATH}?kind=${kind}&lang=${locale}&t=${Date.now()}`
}

/** 取字节 → decode；任何失败 reject（调用方静默吞掉本次播放）；命中缓存不再发请求。 */
export async function loadVoiceBuffer(kind: EventKind, locale: VoiceLocale, ctx: AudioContext): Promise<AudioBuffer> {
  const key = `${kind}:${locale}`
  const cached = voiceBuffers.get(key)
  if (cached) return cached
  if (typeof fetch !== 'function') throw new Error('fetch unavailable')
  const res = await fetch(voiceEndpoint(kind, locale))
  // 404/500 也会 resolve：不判 ok 会把错误页 HTML 当音频喂给 decode（白跑一次）
  if (!res.ok) throw new Error(`voice request failed: ${res.status}`)
  const bytes = await res.arrayBuffer()
  const buffer = await ctx.decodeAudioData(bytes)
  voiceBuffers.set(key, buffer)
  return buffer
}
