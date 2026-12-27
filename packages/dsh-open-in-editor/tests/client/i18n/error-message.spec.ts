/**
 * 错误码→本地化文案映射（node 环境）：最终 8 码逐条映射为 zh 文案（静态串，无 detail 插值）；未知码回落 error.unknown；
 * 矩阵恰好覆盖 8 码（8 条输出两两不同且逐条命中 error.<code>）。
 */
import { describe, expect, it } from 'vitest'
import { openErrorMessage } from '@heavenzhen999/dsh-plugin-shared'
import { zh, type OpenInEditorKey } from '../../../src/client/i18n/index.ts'
import type { OpenError, OpenErrorCode } from '../../../src/shared/protocol.ts'

const t = (key: string): string => zh[key as OpenInEditorKey] ?? key

const FINAL_CODES = [
  'loopback-denied',
  'body-invalid',
  'missing-fields',
  'dir-missing',
  'entry-not-found',
  'command-not-found',
  'spawn-failed',
  'launch-failed',
] as const satisfies readonly OpenErrorCode[]

function errorOf(code: OpenError['code'], detail?: OpenError['detail']): OpenError {
  return { code, detail }
}

describe('· openErrorMessage（E1-E8）', () => {
  it('loopback-denied → 「仅允许本机请求」', () => {
    expect(openErrorMessage(errorOf('loopback-denied'), t)).toBe('仅允许本机请求')
  })

  it('body-invalid → 「请求体无效」', () => {
    expect(openErrorMessage(errorOf('body-invalid'), t)).toBe('请求体无效')
  })

  it('missing-fields → 「缺少必要字段」', () => {
    expect(openErrorMessage(errorOf('missing-fields'), t)).toBe('缺少必要字段')
  })

  it('dir-missing → 「工作区目录不存在」（静态串，detail.cwd 不插值）', () => {
    const msg = openErrorMessage(errorOf('dir-missing', { cwd: '/nope' }), t)
    expect(msg).toBe('工作区目录不存在')
    expect(msg).not.toContain('/nope')
  })

  it('entry-not-found → 「未找到该自定义命令条目」（静态串，detail.name 不插值）', () => {
    const msg = openErrorMessage(errorOf('entry-not-found', { name: 'Qoder' }), t)
    expect(msg).toBe('未找到该自定义命令条目')
    expect(msg).not.toContain('Qoder')
  })

  it('command-not-found → 「未找到可执行文件」（静态串，detail.tried 不插值）', () => {
    const msg = openErrorMessage(errorOf('command-not-found', { tried: ['/opt/a', '/opt/b'] }), t)
    expect(msg).toBe('未找到可执行文件')
    expect(msg).not.toContain('/opt/a')
  })

  it('spawn-failed / launch-failed → 各自静态文案', () => {
    expect(openErrorMessage(errorOf('spawn-failed', { reason: 'ENOENT' }), t)).toBe('启动进程失败')
    expect(openErrorMessage(errorOf('launch-failed', { exitCode: 1, stderr: 'boom' }), t)).toBe('启动失败')
  })

  it('E8b: 未识别码（bogus as OpenErrorCode）→ 兜底 error.unknown', () => {
    expect(openErrorMessage(errorOf('bogus' as OpenError['code']), t)).toBe('打开失败')
  })

  it('E8d: 矩阵恰好覆盖 8 码——8 条输出两两不同，且逐条命中 error.<code> 的 zh 文案', () => {
    const messages = FINAL_CODES.map((code) => openErrorMessage(errorOf(code), t))
    expect(new Set(messages).size).toBe(8)
    expect(messages).toEqual(FINAL_CODES.map((code) => zh[`error.${code}` as OpenInEditorKey]))
  })
})
