/**
 * 路由面语音动作测试（含装配类）：记录式 res 替身 + 注入 readVoice 虚拟文件系统；装配类用真实 `apply(ctx)` + 替身 webServer，**直接调用** register() 捕获的 route handler 打真实资产。
 *
 * @module dsh-session-notification/tests/host/routes/voice
 */
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { VOICE_ENDPOINT_PATH, createVoiceHandler } from '../../../src/host/routes/voice.ts'

const PKG_ROOT = new URL('../../../', import.meta.url)
const VOICE_ROOT = new URL('assets/voice/', PKG_ROOT)
const LIB_ENTRY = new URL('lib/index.js', PKG_ROOT)

function createResStub() {
  const calls: Array<{ method: string; args: unknown[] }> = []
  return {
    calls,
    get writtenStatus() {
      const c = calls.find((c) => c.method === 'writeHead')
      return c ? (c.args[0] as number) : undefined
    },
    get writtenHeaders() {
      const c = calls.find((c) => c.method === 'writeHead')
      return c ? (c.args[1] as Record<string, string | number> | undefined) : undefined
    },
    get endedBody() {
      const c = calls.find((c) => c.method === 'end')
      return c ? c.args[0] : undefined
    },
    writeHead(code: number, headers?: Record<string, string | number>) {
      calls.push({ method: 'writeHead', args: [code, headers] })
    },
    end(chunk?: unknown) {
      calls.push({ method: 'end', args: chunk !== undefined ? [chunk] : [] })
    },
  }
}

function virtualFs(files: Record<string, Buffer>) {
  return async (file: string): Promise<Buffer> => {
    if (file in files) return files[file]
    const err = new Error(`ENOENT: no such file or directory '${file}'`) as NodeJS.ErrnoException
    err.code = 'ENOENT'
    throw err
  }
}

const FAKE_MP3 = Buffer.from('fake-mp3-bytes-for-testing')
const FAKE_MP3_2 = Buffer.from('another-voice-file')

describe('createVoiceHandler（纯处理器直接调用）', () => {
  it('V1 合法 kind+lang → 200 + 五个头 + 字节一致', async () => {
    const handler = createVoiceHandler({
      assetRoot: '/pkg/assets/voice',
      readVoice: virtualFs({ '/pkg/assets/voice/zh/completed.mp3': FAKE_MP3 }),
    })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh&t=1.0.0` }, res)
    expect(res.writtenStatus).toBe(200)
    expect(res.writtenHeaders).toEqual({
      'content-type': 'audio/mpeg',
      'content-length': FAKE_MP3.length,
      'cache-control': 'private, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      'content-disposition': 'inline',
    })
    expect(res.endedBody).toBe(FAKE_MP3)
  })

  it('V2 受支持类别但文件缺失（readVoice reject ENOENT）→ 404', async () => {
    // 用受支持三类之一的 `completed` + 故意缺失文件：404 来自读文件失败，而非白名单拒绝。
    const readVoice = vi.fn().mockRejectedValue(Object.assign(new Error('ENOENT'), { code: 'ENOENT' }))
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).toHaveBeenCalledOnce()
  })

  it('V3 未知 kind → 404', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=bogus&lang=zh` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  /** V3e 白名单守护：虚拟 FS 里**故意放** `zh/failed.mp3`，于是「不读文件就 404」只可能来自白名单拒绝——白名单放宽到四类就会读文件命中 200，必然红。 */
  it('V3e 三类之外的 failed：资产存在也 404 且不读文件（白名单拒绝而非 ENOENT）', async () => {
    const readVoice = vi.fn(virtualFs({ '/pkg/assets/voice/zh/failed.mp3': FAKE_MP3 }))
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=failed&lang=zh` }, res)
    expect(res.writtenStatus, 'failed 不在白名单 → 404').toBe(404)
    expect(readVoice, '白名单拒绝发生在读文件之前').not.toHaveBeenCalled()
  })

  it('V3b 未知 lang → 404', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=fr` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  it('V3c 缺 kind 参数 → 404', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?lang=zh` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  it('V3d 缺 lang 参数 → 404', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  it('V4 POST → 405 + Allow: GET, HEAD', async () => {
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice' })
    const res = createResStub()
    await handler({ method: 'POST', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh` }, res)
    expect(res.writtenStatus).toBe(405)
    expect(res.writtenHeaders).toEqual({ Allow: 'GET, HEAD' })
  })

  it('V5 穿越 kind=../../etc/passwd → 404 且 readVoice 未被调用', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=../../etc/passwd&lang=zh` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  it('V5b 穿越 lang=..%2f..%2fetc/passwd → 404 且 readVoice 未被调用', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=..%2f..%2fetc/passwd` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  it('V5c 同前缀兄弟路径 kind=../voiceevil/pwn → 404 且不触 fs', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=../voiceevil/pwn&lang=zh` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  it('V5d 同前缀兄弟路径 lang=..%2fvoiceevil → 404 且不触 fs', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=..%2fvoiceevil` }, res)
    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })

  /** 基址归一：生产 `VOICE_ROOT` 带尾斜杠，`startsWith(assetRoot + sep)` 对 `'…/voice/'` 求值恒 false → 合法请求被判穿越；故基址仅去尾分隔符，守卫保持「带分隔符的边界前缀」语义。 */
  it('V8 注入带尾斜杠基址（= 生产默认形态）→ 200 且字节与磁盘一致', async () => {
    const withSlash = fileURLToPath(VOICE_ROOT)
    expect(withSlash.endsWith('/')).toBe(true)
    const expected = await readFile(new URL('zh/completed.mp3', VOICE_ROOT))
    const handler = createVoiceHandler({ assetRoot: withSlash })
    const res = createResStub()
    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh` }, res)
    expect(res.writtenStatus).toBe(200)
    expect(res.writtenHeaders?.['content-length']).toBe(expected.length)
    expect((res.endedBody as Buffer).equals(expected)).toBe(true)
  })

  it('V7 HEAD → 200 同头无体（end 无 chunk 参数）', async () => {
    const handler = createVoiceHandler({
      assetRoot: '/pkg/assets/voice',
      readVoice: virtualFs({ '/pkg/assets/voice/en/approval.mp3': FAKE_MP3_2 }),
    })
    const res = createResStub()
    await handler({ method: 'HEAD', url: `${VOICE_ENDPOINT_PATH}?kind=approval&lang=en` }, res)
    expect(res.writtenStatus).toBe(200)
    expect(res.writtenHeaders?.['content-type']).toBe('audio/mpeg')
    expect(res.writtenHeaders?.['content-length']).toBe(FAKE_MP3_2.length)
    const endCall = res.calls.find((c) => c.method === 'end')
    expect(endCall).toBeDefined()
    expect(endCall!.args).toHaveLength(0)
  })
})

describe('装配类验收：真实 apply(ctx) + 替身 webServer', () => {
  /** 用真实 `apply(ctx)` 装配、直接调用 `webServer.register()` 捕获的**那一个** route handler：生产 handler 的 `VOICE_ROOT` 依赖「tsdown 把 voice-endpoint 内联进 node 半区入口」，产物改多入口即静默 404，故此回归门会红。 */
  async function applyAndCaptureVoiceRoute() {
    const mod = existsSync(LIB_ENTRY)
      ? ((await import(LIB_ENTRY.href)) as { apply: (ctx: unknown) => void })
      : await import('../../../src/host/index.ts')
    const routes: Array<{ path: string; handler: (req: unknown, res: unknown) => Promise<void> | void }> = []
    // 宿主结构面用真实构造器：`apply` 的形参是 cordis `Context`，手写字面量补不齐成员。
    const ctx = Object.assign(new Context(), {
      webServer: {
        register(route: { kind: string; path: string; handler: (req: unknown, res: unknown) => Promise<void> | void }) {
          routes.push(route)
          return () => {
            const i = routes.indexOf(route)
            if (i >= 0) routes.splice(i, 1)
          }
        },
      },
      on(_event: string, _listener: (...args: unknown[]) => void) {
        return () => {}
      },
      effect(_fn: () => () => void, _name: string) {
        // 直接调用 fn 拿 disposer（模拟 cordis effect 同步执行）
        return _fn()
      },
    })

    mod.apply(ctx)

    const route = routes.find((r) => r.path === VOICE_ENDPOINT_PATH)
    expect(route, 'apply 后 webServer.register 应收到语音路由').toBeDefined()
    return route!
  }

  /** 活回归门：3 类 × 2 语言共 6 个组合全部 200，content-length 与字节体 = 包内真实资产；注意注入无尾斜杠 `assetRoot` 会绕过守卫，静默 404 在只看注入路径时不可见。 */
  it('apply 注册得到的 handler → 6 组合全 200 + audio/mpeg + content-length + 包内真实字节', async () => {
    const route = await applyAndCaptureVoiceRoute()
    for (const lang of ['zh', 'en']) {
      for (const kind of ['completed', 'question', 'approval']) {
        const expected = await readFile(new URL(`${lang}/${kind}.mp3`, VOICE_ROOT))
        expect(expected.length, `${lang}/${kind}`).toBeGreaterThan(0)

        const res = createResStub()
        await route.handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=${kind}&lang=${lang}&t=0.5.0` }, res)
        expect(res.writtenStatus, `${lang}/${kind}`).toBe(200)
        expect(res.writtenHeaders?.['content-type'], `${lang}/${kind}`).toBe('audio/mpeg')
        expect(res.writtenHeaders?.['content-length'], `${lang}/${kind}`).toBe(expected.length)
        const body = res.endedBody as Buffer
        expect(Buffer.isBuffer(body), `${lang}/${kind}`).toBe(true)
        expect(body.length, `${lang}/${kind}`).toBeGreaterThan(0)
        expect(body.equals(expected), `${lang}/${kind}`).toBe(true)
      }
    }
  })

  it('apply 注册得到的 handler → 同前缀兄弟路径探针仍 404（守卫边界未放宽）', async () => {
    const route = await applyAndCaptureVoiceRoute()
    for (const url of [
      `${VOICE_ENDPOINT_PATH}?kind=../voiceevil/pwn&lang=zh`,
      `${VOICE_ENDPOINT_PATH}?kind=completed&lang=..%2fvoiceevil`,
      `${VOICE_ENDPOINT_PATH}?kind=..%2fvoiceevil%2fpwn&lang=zh`,
    ]) {
      const res = createResStub()
      await route.handler({ method: 'GET', url }, res)
      expect(res.writtenStatus, url).toBe(404)
    }
  })

  it('apply 注册得到的 handler → 三类之外的 kind（bogus / failed）与未知 lang 均 404（需求 5.4）', async () => {
    const route = await applyAndCaptureVoiceRoute()
    for (const url of [
      `${VOICE_ENDPOINT_PATH}?kind=bogus&lang=zh`,
      `${VOICE_ENDPOINT_PATH}?kind=failed&lang=zh`,
      `${VOICE_ENDPOINT_PATH}?kind=completed&lang=fr`,
    ]) {
      const res = createResStub()
      await route.handler({ method: 'GET', url }, res)
      expect(res.writtenStatus, url).toBe(404)
    }
  })

  it('apply 注册得到的 handler → 非 GET/HEAD 405 + Allow: GET, HEAD', async () => {
    const route = await applyAndCaptureVoiceRoute()
    const res = createResStub()
    await route.handler({ method: 'POST', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh` }, res)
    expect(res.writtenStatus).toBe(405)
    expect(res.writtenHeaders).toEqual({ Allow: 'GET, HEAD' })
  })
})

describe('createVoiceHandler 补测：上游读失败与异常请求面', () => {
  it('V9 读文件失败为非 ENOENT（EACCES）同样 404，不冒 500、不抛', async () => {
    const readVoice = vi.fn().mockRejectedValue(Object.assign(new Error('EACCES'), { code: 'EACCES' }))
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()

    await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh` }, res)

    expect(res.writtenStatus).toBe(404)
    expect(res.endedBody).toBeUndefined()
  })

  it('V10 HEAD 未命中文件 → 404 且无响应体', async () => {
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice: virtualFs({}) })
    const res = createResStub()

    await handler({ method: 'HEAD', url: `${VOICE_ENDPOINT_PATH}?kind=question&lang=en` }, res)

    expect(res.writtenStatus).toBe(404)
    expect(res.endedBody).toBeUndefined()
  })

  it('V11 时间参数 t 缺失或非法不影响命中（t 只进缓存键，不参与白名单）', async () => {
    const readVoice = virtualFs({ '/pkg/assets/voice/zh/completed.mp3': FAKE_MP3 })
    for (const suffix of ['', '&t=', '&t=not-a-number']) {
      const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
      const res = createResStub()
      await handler({ method: 'GET', url: `${VOICE_ENDPOINT_PATH}?kind=completed&lang=zh${suffix}` }, res)
      expect(res.writtenStatus).toBe(200)
    }
  })

  it('V12 请求 URL 无法解析 → 404（按参数缺失处理，不抛）', async () => {
    const readVoice = vi.fn()
    const handler = createVoiceHandler({ assetRoot: '/pkg/assets/voice', readVoice })
    const res = createResStub()

    await handler({ method: 'GET', url: 'http://[::1' }, res)

    expect(res.writtenStatus).toBe(404)
    expect(readVoice).not.toHaveBeenCalled()
  })
})
