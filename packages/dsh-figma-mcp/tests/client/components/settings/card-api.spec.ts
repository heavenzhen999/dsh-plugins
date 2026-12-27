/**
 * 取数面四条路径（成功 / 错误信封 / 网络异常 / 非 JSON）：`fetch` 用替身，只判取数面自己的对外结果；结构异常不在本文件断言（盲转不校验，断言落在卡面渲染层）。
 *
 * @module dsh-figma-mcp/tests/client/components/settings/card-api
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFigmaMcpCardApi } from '../../../../src/client/components/settings/card-api.ts'
import {
  FIGMA_MCP_ROUTES,
  type BridgeStatusSnapshot,
  type FigmaMcpErrorEnvelope,
} from '../../../../src/shared/protocol.ts'

const STATUS_READY: BridgeStatusSnapshot = {
  state: 'ready',
  pluginVersion: '0.6.0',
  fileCount: 1,
  boundFile: null,
  entryPath: '/x/index.mjs',
  lastError: null,
}

const ERROR_ENVELOPE: FigmaMcpErrorEnvelope = { error: { code: 'loopback-denied', detail: '仅允许本机回环请求' } }

function stubFetch(respond: () => unknown): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (_url: string) => ({ ok: true, status: 200, json: async () => respond() }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createFigmaMcpCardApi · readBridgeStatus 四条路径', () => {
  it('成功：GET /figma-mcp/status，快照原样返回', async () => {
    const fetchMock = stubFetch(() => STATUS_READY)

    const reading = await createFigmaMcpCardApi().readBridgeStatus()

    expect(reading).toBe(STATUS_READY)
    if (reading === null) throw new Error('成功路径不应回落 null')
    expect(Object.keys(reading).sort()).toEqual([
      'boundFile',
      'entryPath',
      'fileCount',
      'lastError',
      'pluginVersion',
      'state',
    ])
    expect(Object.hasOwn(reading, 'enabled')).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(FIGMA_MCP_ROUTES.status)
    expect(fetchMock.mock.calls[0]?.[1]).toBeUndefined()
  })

  it('错误信封：应答带 error 键 → null（不抛错）', async () => {
    stubFetch(() => ERROR_ENVELOPE)

    await expect(createFigmaMcpCardApi().readBridgeStatus()).resolves.toBeNull()
  })

  it('网络异常：fetch 抛错 → null（fail-open）', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline')
      }),
    )

    await expect(createFigmaMcpCardApi().readBridgeStatus()).resolves.toBeNull()
  })

  it('非 JSON：应答体解析抛错 → null', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('Unexpected token < in JSON at position 0')
        },
      })),
    )

    await expect(createFigmaMcpCardApi().readBridgeStatus()).resolves.toBeNull()
  })
})

describe('createFigmaMcpCardApi · runProbe 的错误信封解码', () => {
  it('信封不当作探测结果：落 ok:false，wire 的 detail 作原因文案', async () => {
    stubFetch(() => ERROR_ENVELOPE)

    await expect(createFigmaMcpCardApi().runProbe()).resolves.toEqual({
      ok: false,
      fileCount: 0,
      elapsedMs: 0,
      error: { code: 'loopback-denied', message: '仅允许本机回环请求' },
    })
  })
})
