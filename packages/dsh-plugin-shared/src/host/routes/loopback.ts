/**
 * 请求信任围栏：Host 必须是本进程自己的权威，外加浏览器同源标记；spawn 进程的路由必须过此围栏。
 *
 * @module dsh-plugin-shared/host/routes/loopback
 */
import type { IncomingMessage } from 'node:http'

// 判定口径 adapt 自 dsh-web（Apache-2.0），与宿主 /api 的信任口径一致。
/** IPv4 127/8 判定（四个十进制八位组，首段 == 127）。 */
export function isIPv4Loopback(v4: string): boolean {
  const parts = v4.split('.')
  return (
    parts.length === 4 && parts[0] === '127' && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  )
}

/** socket 远端地址是否属 loopback 区间（127/8、::1、IPv4-mapped ::ffff:127/8）。 */
export function isLoopbackAddress(address: string | undefined): boolean {
  if (address === undefined) return false
  const normalized = address.toLowerCase()
  if (normalized === '::1') return true
  if (normalized.startsWith('::ffff:')) return isIPv4Loopback(normalized.slice('::ffff:'.length))
  return isIPv4Loopback(normalized)
}

/** 规范化 URL hostname 是否为 loopback 权威（localhost、[::1]、127/8）。 */
export function isLoopbackHostname(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '[::1]') return true
  return isIPv4Loopback(hostname)
}

function canonicalAddress(text: string): string {
  const bare = text.startsWith('[') && text.endsWith(']') ? text.slice(1, -1) : text
  const lower = bare.toLowerCase()
  return lower.startsWith('::ffff:') ? lower.slice('::ffff:'.length) : lower
}

function isListenerAuthority(hostname: string, localAddress: string | undefined): boolean {
  if (localAddress === undefined) return false
  return canonicalAddress(hostname) === canonicalAddress(localAddress)
}

/** 请求级信任围栏：Host 为回环主机名或本端监听地址，且浏览器标记同源（`cross-site` 一律拒绝）。 */
export function isTrustedRequest(request: IncomingMessage): boolean {
  const host = request.headers.host
  if (typeof host !== 'string') return false
  let hostUrl: URL
  try {
    hostUrl = new URL('http://' + host)
  } catch {
    return false
  }
  if (!isLoopbackHostname(hostUrl.hostname) && !isListenerAuthority(hostUrl.hostname, request.socket.localAddress)) {
    return false
  }
  if (request.headers['sec-fetch-site'] === 'cross-site') return false
  const origin = request.headers.origin
  if (origin === undefined) return true
  try {
    return new URL(origin).host === hostUrl.host
  } catch {
    return false
  }
}
