/**
 * HTTP 路由面（`packages/dsh-figma-mcp/src/host/routes/index.ts`）测试：req/res 用真实 Node 对象装配（请求体经 `push` 灌入后 `push(null)` 收尾），`writeHead` / `end` 只观测不替换实现。
 *
 * @module dsh-figma-mcp/tests/host/routes/index
 */
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { describe, expect, it, vi } from 'vitest'
import { JSON_BODY_MAX_BYTES } from '@heavenzhen999/dsh-plugin-shared'
import { ROUTE_DEFS, makeRoutes, type FigmaMcpRouteDeps } from '../../../src/host/routes/index.ts'
import { FIGMA_MCP_ROUTES, type BridgeStatusSnapshot, type ProbeOutcome } from '../../../src/shared/protocol.ts'

const SNAPSHOT: BridgeStatusSnapshot = {
  state: 'ready',
  pluginVersion: '0.6.0',
  fileCount: 2,
  boundFile: 'A',
  entryPath: '/x/node_modules/@figwright/mcp/dist/index.mjs',
  lastError: null,
}

const OUTCOME: ProbeOutcome = {
  ok: true,
  elapsedMs: 3,
  state: 'ready',
  pluginVersion: '0.6.0',
  fileCount: 2,
  currentPage: 'Page 1',
  error: null,
}

function makeRequest(method: string, body?: string, headers: Record<string, string> = {}): IncomingMessage {
  const req = new IncomingMessage(new Socket())
  req.method = method
  req.url = FIGMA_MCP_ROUTES.test
  req.headers =
    body === undefined ? { ...headers } : { 'content-length': String(Buffer.byteLength(body, 'utf8')), ...headers }
  if (body !== undefined) req.push(Buffer.from(body, 'utf8'))
  // 无体也要结束流：`for await` 面对一个既无数据又未结束的 Readable 会永久挂起。
  req.push(null)
  return req
}

function makeExchange(
  method: string,
  body?: string,
  headers: Record<string, string> = {},
): { readonly req: IncomingMessage; readonly res: ServerResponse; readonly responseBody: () => unknown } {
  const req = makeRequest(method, body, headers)
  const res = new ServerResponse(req)
  vi.spyOn(res, 'writeHead')
  const end = vi.spyOn(res, 'end')
  return {
    req,
    res,
    responseBody: () => {
      const text = end.mock.calls.at(-1)?.[0]
      return typeof text === 'string' ? JSON.parse(text) : undefined
    },
  }
}

function makeDeps(overrides: Partial<FigmaMcpRouteDeps> = {}): FigmaMcpRouteDeps {
  return {
    mountStatus: () => ({ ...SNAPSHOT }),
    probe: async () => ({ ...OUTCOME }),
    isLoopback: () => true,
    ...overrides,
  }
}

describe('路由面', () => {
  it('恰好两条 exact 路由，路径取跨半区常量', () => {
    const { routes } = makeRoutes(makeDeps())
    expect(routes.map((r) => [r.kind, r.path])).toEqual([
      ['exact', FIGMA_MCP_ROUTES.status],
      ['exact', FIGMA_MCP_ROUTES.test],
    ])
    expect(ROUTE_DEFS).toHaveLength(2)
  })

  it('非 loopback 时两条路由都回 403 loopback-denied，且不读挂载快照、不探测', async () => {
    let statusReads = 0
    let probed = 0
    const { routes } = makeRoutes(
      makeDeps({
        isLoopback: () => false,
        mountStatus: () => {
          statusReads += 1
          return { ...SNAPSHOT }
        },
        probe: async () => {
          probed += 1
          return { ...OUTCOME, ok: false }
        },
      }),
    )
    for (const [index, method] of [
      [0, 'GET'],
      [1, 'POST'],
    ] as const) {
      const { req, res, responseBody } = makeExchange(method)
      await routes[index]?.handler(req, res)
      expect(res.statusCode).toBe(403)
      expect((responseBody() as { error: { code: string } }).error.code).toBe('loopback-denied')
    }
    expect(statusReads).toBe(0)
    expect(probed).toBe(0)
  })

  it('status 回状态快照，键集恰为 6 个且键序与 BridgeStatusSnapshot 声明序一致', async () => {
    const { routes } = makeRoutes(makeDeps())
    const { req, res, responseBody } = makeExchange('GET')
    await routes[0]?.handler(req, res)
    expect(res.statusCode).toBe(200)
    expect(responseBody()).toEqual(SNAPSHOT)
    expect(Object.keys(responseBody() as object)).toEqual([
      'state',
      'pluginVersion',
      'fileCount',
      'boundFile',
      'entryPath',
      'lastError',
    ])
    expect(responseBody()).not.toHaveProperty('enabled')
  })

  it('status 逐请求现取挂载快照，不做任何字段覆盖', async () => {
    const first: BridgeStatusSnapshot = { ...SNAPSHOT }
    const second: BridgeStatusSnapshot = {
      state: 'unmounted',
      pluginVersion: null,
      fileCount: 0,
      boundFile: null,
      entryPath: null,
      lastError: null,
    }
    let reads = 0
    const { routes } = makeRoutes(
      makeDeps({
        mountStatus: () => {
          reads += 1
          return reads === 1 ? first : second
        },
      }),
    )

    const one = makeExchange('GET')
    await routes[0]?.handler(one.req, one.res)
    expect(one.responseBody()).toEqual(first)

    const two = makeExchange('GET')
    await routes[0]?.handler(two.req, two.res)
    expect(two.responseBody()).toEqual(second)
    expect(reads).toBe(2)
  })

  it('status 的 lastError 如实转发，且四态原样返回', async () => {
    const { routes } = makeRoutes(
      makeDeps({
        mountStatus: () => ({
          ...SNAPSHOT,
          state: 'dependency-missing',
          lastError: '未找到 @figwright/mcp 入口（依赖未安装）',
          entryPath: null,
        }),
      }),
    )
    const { req, res, responseBody } = makeExchange('GET')
    await routes[0]?.handler(req, res)
    expect(responseBody()).toMatchObject({
      state: 'dependency-missing',
      entryPath: null,
      lastError: '未找到 @figwright/mcp 入口（依赖未安装）',
    })
  })

  it('test 只接受 POST', async () => {
    const { routes } = makeRoutes(makeDeps())
    const { req, res, responseBody } = makeExchange('GET')
    await routes[1]?.handler(req, res)
    expect(res.statusCode).toBe(405)
    expect((responseBody() as { error: { code: string } }).error.code).toBe('method-not-allowed')
  })

  it('test 走挂载面的 probe（恰一次），探测结果原样为响应体', async () => {
    let probed = 0
    const { routes } = makeRoutes(
      makeDeps({
        probe: async () => {
          probed += 1
          return { ...OUTCOME, ok: false, error: { code: 'bridge-down', message: '桥未挂载' } }
        },
      }),
    )
    const { req, res, responseBody } = makeExchange('POST', JSON.stringify({ token: 'ignored', proxy: 'ignored' }))
    await routes[1]?.handler(req, res)
    expect(res.statusCode).toBe(200)
    expect(responseBody()).toEqual({ ...OUTCOME, ok: false, error: { code: 'bridge-down', message: '桥未挂载' } })
    expect(probed).toBe(1)
  })

  it('test 接受空体（回落 {}）', async () => {
    const { routes } = makeRoutes(makeDeps())
    const { req, res, responseBody } = makeExchange('POST')
    await routes[1]?.handler(req, res)
    expect(res.statusCode).toBe(200)
    expect(responseBody()).toEqual(OUTCOME)
  })

  it('test 接受非法 JSON 体（回落 {}，不 500）', async () => {
    let probed = 0
    const { routes } = makeRoutes(
      makeDeps({
        probe: async () => {
          probed += 1
          return { ...OUTCOME }
        },
      }),
    )
    const { req, res } = makeExchange('POST', 'not-json')
    await routes[1]?.handler(req, res)
    expect(res.statusCode).toBe(200)
    expect(probed).toBe(1)
  })

  it('test 请求体超限回 413，不调用探测', async () => {
    let probed = 0
    const { routes } = makeRoutes(
      makeDeps({
        probe: async () => {
          probed += 1
          return { ...OUTCOME }
        },
      }),
    )
    const { req, res, responseBody } = makeExchange('POST', undefined, {
      'content-length': String(JSON_BODY_MAX_BYTES + 1),
    })
    await routes[1]?.handler(req, res)
    expect(res.statusCode).toBe(413)
    expect((responseBody() as { error: { code: string } }).error.code).toBe('body-too-large')
    expect((responseBody() as { error: { detail?: string } }).error.detail).toBe('请求体过大')
    expect(probed).toBe(0)
  })
})
