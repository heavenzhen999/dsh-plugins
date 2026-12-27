import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import { createRouteErrorWriter, guardRoute, readObjectBody, writeErrorEnvelope } from '../../../src/index.ts'

type Codes = 'loopback-denied' | 'method-not-allowed' | 'body-invalid' | 'internal'

const TABLE: Readonly<Record<Codes, number>> = {
  'loopback-denied': 403,
  'method-not-allowed': 405,
  'body-invalid': 400,
  internal: 500,
}

interface Captured {
  status: number
  headers: Record<string, unknown>
  body: string
}

function makeRes(): { res: ServerResponse; captured: Captured } {
  const captured: Captured = { status: 0, headers: {}, body: '' }
  const res = {
    writeHead(status: number, headers: Record<string, unknown> = {}) {
      captured.status = status
      captured.headers = headers
      return res
    },
    end(chunk?: string) {
      captured.body = chunk ?? ''
    },
  }
  return { res: res as unknown as ServerResponse, captured }
}

function makeRequest(text: string | undefined, method = 'POST'): IncomingMessage {
  return {
    method,
    destroy() {},
    async *[Symbol.asyncIterator]() {
      if (text !== undefined) yield Buffer.from(text)
    },
  } as unknown as IncomingMessage
}

describe('createRouteErrorWriter', () => {
  const write = createRouteErrorWriter(TABLE)

  it('状态码取自满键表，信封只有 code', () => {
    const { res, captured } = makeRes()
    write(res, 'method-not-allowed')
    expect(captured.status).toBe(405)
    expect(JSON.parse(captured.body)).toEqual({ error: { code: 'method-not-allowed' } })
  })

  it('detail 只在有值且非空对象时写出', () => {
    const cases: ReadonlyArray<readonly [unknown, unknown]> = [
      [undefined, { error: { code: 'internal' } }],
      [{}, { error: { code: 'internal' } }],
      [{ cwd: '/tmp/x' }, { error: { code: 'internal', detail: { cwd: '/tmp/x' } } }],
      ['boom', { error: { code: 'internal', detail: 'boom' } }],
    ]
    for (const [detail, envelope] of cases) {
      const { res, captured } = makeRes()
      write(res, 'internal', detail)
      expect(JSON.parse(captured.body)).toEqual(envelope)
    }
  })

  it('可挂静态响应头（错误响应不被缓存）', () => {
    const { res, captured } = makeRes()
    const writeNoStore = createRouteErrorWriter(TABLE, { 'cache-control': 'no-store' })
    writeNoStore(res, 'loopback-denied')
    expect(captured.headers['cache-control']).toBe('no-store')
  })

  it('detail 是数组时按有值写出（不是「空对象」）', () => {
    const { res, captured } = makeRes()
    write(res, 'internal', [1, 2])
    expect(JSON.parse(captured.body)).toEqual({ error: { code: 'internal', detail: [1, 2] } })
  })

  it('满键表缺项时运行期不兜底：状态码 undefined，信封照写', () => {
    const { res, captured } = makeRes()
    const partial = { 'loopback-denied': 403 } as unknown as Readonly<Record<Codes, number>>
    createRouteErrorWriter(partial)(res, 'internal')
    expect(captured.status).toBeUndefined()
    expect(JSON.parse(captured.body)).toEqual({ error: { code: 'internal' } })
  })

  it('JSON 响应头固定', () => {
    const { res, captured } = makeRes()
    write(res, 'internal')
    expect(captured.headers['content-type']).toBe('application/json; charset=utf-8')
    expect(captured.headers['referrer-policy']).toBe('no-referrer')
  })
})

describe('guardRoute', () => {
  const write = createRouteErrorWriter(TABLE)

  it('围栏不过 → 403 且不放行', () => {
    const { res, captured } = makeRes()
    const passed = guardRoute(makeRequest(undefined), res, write, {
      loopbackDenied: 'loopback-denied',
      isLoopback: () => false,
    })
    expect(passed).toBe(false)
    expect(captured.status).toBe(403)
    expect(JSON.parse(captured.body)).toEqual({ error: { code: 'loopback-denied' } })
  })

  it('围栏先于方法判定（错误优先级）', () => {
    const { res, captured } = makeRes()
    guardRoute(makeRequest(undefined, 'GET'), res, write, {
      loopbackDenied: 'loopback-denied',
      methodNotAllowed: 'method-not-allowed',
      methods: ['POST'],
      isLoopback: () => false,
    })
    expect(captured.status).toBe(403)
  })

  it('方法不符 → 405；方法允许 → 放行且不写响应', () => {
    const denied = makeRes()
    expect(
      guardRoute(makeRequest(undefined, 'GET'), denied.res, write, {
        loopbackDenied: 'loopback-denied',
        methodNotAllowed: 'method-not-allowed',
        methods: ['POST'],
        isLoopback: () => true,
      }),
    ).toBe(false)
    expect(denied.captured.status).toBe(405)

    const allowed = makeRes()
    expect(
      guardRoute(makeRequest(undefined, 'POST'), allowed.res, write, {
        loopbackDenied: 'loopback-denied',
        methodNotAllowed: 'method-not-allowed',
        methods: ['POST'],
        isLoopback: () => true,
      }),
    ).toBe(true)
    expect(allowed.captured.status).toBe(0)
    expect(allowed.captured.body).toBe('')
  })

  it('请求方法缺失时按方法不符处理，不当作放行', () => {
    const { res, captured } = makeRes()
    const req = {
      method: undefined,
      destroy() {},
      async *[Symbol.asyncIterator]() {},
    } as unknown as IncomingMessage
    expect(
      guardRoute(req, res, write, {
        loopbackDenied: 'loopback-denied',
        methodNotAllowed: 'method-not-allowed',
        methods: ['POST'],
        isLoopback: () => true,
      }),
    ).toBe(false)
    expect(captured.status).toBe(405)
  })

  it('省略 methods 时只判信任围栏', () => {
    const { res } = makeRes()
    expect(
      guardRoute(makeRequest(undefined, 'DELETE'), res, write, {
        loopbackDenied: 'loopback-denied',
        isLoopback: () => true,
      }),
    ).toBe(true)
  })
})

describe('writeErrorEnvelope（状态由调用方给）', () => {
  it('写指定状态与信封', () => {
    const { res, captured } = makeRes()
    writeErrorEnvelope(res, 409, 'conflict', { code: 'IN_USE' })
    expect(captured.status).toBe(409)
    expect(JSON.parse(captured.body)).toEqual({ error: { code: 'conflict', detail: { code: 'IN_USE' } } })
  })
})

describe('guardRoute · 自写方法拒绝', () => {
  const write = createRouteErrorWriter(TABLE)

  it('methodDenied 接管 405（裸 405 + allow 头）', () => {
    const { res, captured } = makeRes()
    const passed = guardRoute(makeRequest(undefined, 'POST'), res, write, {
      loopbackDenied: 'loopback-denied',
      methods: ['GET'],
      methodDenied: (target) => {
        captured.status = 405
        captured.headers = { allow: 'GET' }
        target.writeHead(405, { allow: 'GET' })
        target.end()
      },
      isLoopback: () => true,
    })
    expect(passed).toBe(false)
    expect(captured.status).toBe(405)
    expect(captured.headers.allow).toBe('GET')
    expect(captured.body).toBe('')
  })
})

describe('readObjectBody', () => {
  it('JSON 对象 → 对象', async () => {
    expect(await readObjectBody(makeRequest('{"cwd":"/tmp"}'))).toEqual({ cwd: '/tmp' })
  })

  it('空 body / 非法 JSON / 非对象 → null', async () => {
    for (const text of [undefined, '', '{', '[1,2]', '3', 'null', '"x"']) {
      expect(await readObjectBody(makeRequest(text))).toBeNull()
    }
  })
})
