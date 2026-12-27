import type { IncomingMessage } from 'node:http'
import { describe, expect, it } from 'vitest'
import { isIPv4Loopback, isLoopbackAddress, isLoopbackHostname, isTrustedRequest } from '../../../src/index.ts'

function makeRequest(
  localAddress: string | undefined,
  headers: Record<string, string | undefined>,
  remoteAddress = '192.168.31.50',
): IncomingMessage {
  return { socket: { localAddress, remoteAddress }, headers } as unknown as IncomingMessage
}

describe('isIPv4Loopback', () => {
  it('127/8 正例', () => {
    expect(isIPv4Loopback('127.0.0.1')).toBe(true)
    expect(isIPv4Loopback('127.1.2.3')).toBe(true)
    expect(isIPv4Loopback('127.255.255.255')).toBe(true)
  })

  it('反例', () => {
    expect(isIPv4Loopback('10.0.0.1')).toBe(false)
    expect(isIPv4Loopback('192.168.1.1')).toBe(false)
    expect(isIPv4Loopback('127.0.0')).toBe(false)
    expect(isIPv4Loopback('127.0.0.256')).toBe(false)
    expect(isIPv4Loopback('127.0.0.x')).toBe(false)
    expect(isIPv4Loopback('::1')).toBe(false)
  })
})

describe('isLoopbackAddress', () => {
  it('undefined / 非 loopback', () => {
    expect(isLoopbackAddress(undefined)).toBe(false)
    expect(isLoopbackAddress('10.0.0.1')).toBe(false)
  })

  it('::1 / IPv4-mapped', () => {
    expect(isLoopbackAddress('::1')).toBe(true)
    expect(isLoopbackAddress('::ffff:127.0.0.1')).toBe(true)
    expect(isLoopbackAddress('::ffff:10.0.0.1')).toBe(false)
  })
})

describe('isLoopbackHostname', () => {
  it('localhost / [::1] / 127/8', () => {
    expect(isLoopbackHostname('localhost')).toBe(true)
    expect(isLoopbackHostname('[::1]')).toBe(true)
    expect(isLoopbackHostname('127.0.0.1')).toBe(true)
    expect(isLoopbackHostname('example.com')).toBe(false)
  })
})

describe('isTrustedRequest', () => {
  it('回环 Host + 无 Origin → 放行（接收方地址不参与：远端 socket 亦放行）', () => {
    expect(isTrustedRequest(makeRequest('127.0.0.1', { host: 'localhost:3080' }))).toBe(true)
    expect(isTrustedRequest(makeRequest('::1', { host: '127.0.0.1:3080' }))).toBe(true)
    expect(isTrustedRequest(makeRequest('192.168.31.181', { host: 'localhost:3080' }))).toBe(true)
  })

  it('Host = 本端监听地址（局域网 bind）→ 放行', () => {
    expect(isTrustedRequest(makeRequest('192.168.31.181', { host: '192.168.31.181:3080' }))).toBe(true)
    expect(isTrustedRequest(makeRequest('::ffff:192.168.31.181', { host: '192.168.31.181:3080' }))).toBe(true)
  })

  it('Host 指向别的地址（DNS rebinding / 代理透传）→ 拒绝', () => {
    expect(isTrustedRequest(makeRequest('192.168.31.181', { host: 'rebind.attacker.example:3080' }))).toBe(false)
    expect(isTrustedRequest(makeRequest('127.0.0.1', { host: '192.168.31.181:3080' }))).toBe(false)
  })

  it('回环 Host 恒可信，与本端绑定地址无关', () => {
    expect(isTrustedRequest(makeRequest('192.168.31.181', { host: '127.0.0.1:3080' }))).toBe(true)
  })

  it('同源 Origin → 放行；跨源 Origin → 拒绝', () => {
    expect(
      isTrustedRequest(
        makeRequest('127.0.0.1', {
          host: '127.0.0.1:3080',
          origin: 'http://127.0.0.1:3080',
        }),
      ),
    ).toBe(true)
    expect(
      isTrustedRequest(
        makeRequest('192.168.31.181', {
          host: '192.168.31.181:3080',
          origin: 'http://192.168.31.181:3080',
        }),
      ),
    ).toBe(true)
    expect(
      isTrustedRequest(
        makeRequest('127.0.0.1', {
          host: '127.0.0.1:3080',
          origin: 'http://evil.example',
        }),
      ),
    ).toBe(false)
  })

  it('sec-fetch-site: cross-site → 拒绝', () => {
    expect(
      isTrustedRequest(
        makeRequest('127.0.0.1', {
          host: 'localhost:3080',
          'sec-fetch-site': 'cross-site',
        }),
      ),
    ).toBe(false)
  })

  it('缺失 / 空 / 非法 Host → 拒绝', () => {
    expect(isTrustedRequest(makeRequest('127.0.0.1', {}))).toBe(false)
    expect(isTrustedRequest(makeRequest('127.0.0.1', { host: '' }))).toBe(false)
    expect(isTrustedRequest(makeRequest('127.0.0.1', { host: 'http://' }))).toBe(false)
  })

  it('本端地址缺失时只认回环 Host', () => {
    expect(isTrustedRequest(makeRequest(undefined, { host: 'localhost:3080' }))).toBe(true)
    expect(isTrustedRequest(makeRequest(undefined, { host: '192.168.31.181:3080' }))).toBe(false)
  })
})
