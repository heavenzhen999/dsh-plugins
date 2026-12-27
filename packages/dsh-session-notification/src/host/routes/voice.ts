/**
 * 路由面动作文件：`GET|HEAD /dsh-session-notification/voice`——一动作一文件，本文件恰含一条带 `path` 的路由定义。
 *
 * @module dsh-session-notification/host/routes/voice
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, sep } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { writeBytes, writeEmpty, type ResponseSink } from '@heavenzhen999/dsh-plugin-shared'
import { VOICE_ENDPOINT_PATH } from '../../shared/protocol.ts'
import { eventKinds, langs } from '../../shared/sound.ts'

export { VOICE_ENDPOINT_PATH }

/** 语音 kind 白名单：取自 `eventKinds`；元素类型收宽成 `string`，白名单只做成员判定。 */
const VALID_KINDS: ReadonlySet<string> = new Set(eventKinds)
/** 语种白名单：取自 `langs`（与 i18n 字典键集同一处）。 */
const VALID_LANGS: ReadonlySet<string> = new Set(langs)

/** 包内语音资产根：`lib/index.js` 与 `assets/` 同级。 */
const VOICE_ROOT = fileURLToPath(new URL('../assets/voice/', import.meta.url))

/** 语音路由的结构视图（本文件即唯一真源）：handler 形参用 Node 实型，收窄面结构上是子类型、逆变成立。 */
export interface VoiceWebRoute {
  kind: 'exact'
  path: string
  handler: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>
}

/** 语音端点宿主 ctx 结构视图：webServer 服务可选（缺失时静默跳过注册）。 */
export interface VoiceEndpointBus {
  webServer?: {
    register?(route: VoiceWebRoute): () => void
  }
}

/** 语音端点可选配置。 */
export interface VoiceEndpointOptions {
  /** 资产根目录（默认 `<pkg>/assets/voice`）。测试可注入临时目录。 */
  assetRoot?: string
  /** 自定义文件读取器（默认 `node:fs/promises readFile`）。测试可注入替身。 */
  readVoice?: (file: string) => Promise<Buffer>
}

/** 处理器真正读取的请求面（只有 `method` / `url`）：Node `IncomingMessage` 是它的子类型，故注册点赋给 handler 位时逆变成立。 */
export interface VoiceRequestLike {
  method?: string | undefined
  url?: string | undefined
}

/** 处理器真正写入的响应面：共享包非 JSON 写出口所需的 `ResponseSink`，故测试可用最小桩驱动。 */
export type VoiceResponseLike = ResponseSink
function parseParams(url: string | undefined): { kind: string; lang: string } | null {
  try {
    const u = new URL(url ?? '/', 'http://localhost')
    const kind = u.searchParams.get('kind')
    const lang = u.searchParams.get('lang')
    if (!kind || !lang) return null
    return { kind, lang }
  } catch {
    return null
  }
}

/** 创建语音请求处理器（纯函数）：判定顺序严格按 C-ROUTE——方法 → 参数白名单 → 路径穿越 → 读文件 → 命中；非 GET/HEAD → 405 + Allow，其余未命中折叠为 404。 */
export function createVoiceHandler(
  opts?: VoiceEndpointOptions,
): (req: VoiceRequestLike, res: VoiceResponseLike) => Promise<void> {
  const assetRoot = (opts?.assetRoot ?? VOICE_ROOT).replace(/[/\\]+$/, '')
  const readVoice = opts?.readVoice ?? ((f: string) => readFile(f))

  return async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      writeEmpty(res, 405, { Allow: 'GET, HEAD' })
      return
    }

    const params = parseParams(req.url)
    if (!params || !VALID_KINDS.has(params.kind) || !VALID_LANGS.has(params.lang)) {
      writeEmpty(res, 404)
      return
    }

    const target = resolve(assetRoot, params.lang, `${params.kind}.mp3`)
    if (!target.startsWith(assetRoot + sep) && !target.startsWith(assetRoot + '/')) {
      writeEmpty(res, 404)
      return
    }

    let data: Buffer
    try {
      data = await readVoice(target)
    } catch {
      writeEmpty(res, 404)
      return
    }

    const headers: Record<string, string | number> = {
      'content-type': 'audio/mpeg',
      'content-length': data.length,
      'cache-control': 'private, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      'content-disposition': 'inline',
    }
    if (req.method !== 'HEAD') {
      writeBytes(res, 200, data, headers)
    } else {
      writeEmpty(res, 200, headers)
    }
  }
}

/** 单条路由装配：`GET|HEAD /dsh-session-notification/voice` → 语音字节（本动作唯一路由定义）。 */
export function makeVoiceRoute(opts?: VoiceEndpointOptions): VoiceWebRoute {
  return { kind: 'exact', path: VOICE_ENDPOINT_PATH, handler: createVoiceHandler(opts) }
}
