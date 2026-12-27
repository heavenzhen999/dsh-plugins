/**
 * 契约级测试：路径常量 / http 工具往返+ protocol 类型面（wire 类型恒等 / 8 码最终集 / 信封形状 / 单路由 / 零运行时值）。
 */
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import net from 'node:net'
import * as proto from '../../src/shared/protocol.ts'
import {
  OPEN_IN_EDITOR_API,
  type BuiltinEditorId,
  type BuiltinEditorStatus,
  type EditorId,
  type OpenEditorRequest,
  type OpenEditorResult,
  type OpenEditorsPayload,
  type OpenError,
  type OpenErrorCode,
  type OpenErrorDetail,
} from '../../src/shared/protocol.ts'
import { EDITOR_ORDER } from '../../src/shared/editor-catalog.ts'
import { readJsonBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'

function makeBodyRequest(body: string): IncomingMessage {
  const req = new IncomingMessage(new net.Socket())
  if (body !== '') req.push(body)
  req.push(null)
  return req
}

function makeResponseStub(): ServerResponse & {
  writeHeadMock: ReturnType<typeof vi.fn>
  endMock: ReturnType<typeof vi.fn>
} {
  const writeHeadMock = vi.fn()
  const endMock = vi.fn()
  return { writeHead: writeHeadMock, end: endMock, writeHeadMock, endMock } as unknown as ServerResponse & {
    writeHeadMock: ReturnType<typeof vi.fn>
    endMock: ReturnType<typeof vi.fn>
  }
}

describe('· 契约：API 路径常量', () => {
  it('探测路由 editors 精确字面量（v0.10.0）', () => {
    expect(OPEN_IN_EDITOR_API.editors).toBe('/api/dsh-open-in-editor/editors')
  })

  it('打开路由 openEditor 精确字面量（v0.10.0）', () => {
    expect(OPEN_IN_EDITOR_API.openEditor).toBe('/api/dsh-open-in-editor/open-editor')
  })
})

describe('· 契约：http 工具', () => {
  it('readJsonBody 解析正常对象', async () => {
    const parsed = await readJsonBody(makeBodyRequest('{"sessionId":"s1","cwd":"/a/b"}'), { objectOnly: true })
    expect(parsed).toEqual({ sessionId: 's1', cwd: '/a/b' })
  })

  it('空 body → null', async () => {
    expect(await readJsonBody(makeBodyRequest(''), { objectOnly: true })).toBeNull()
  })

  it('非法 JSON → null', async () => {
    expect(await readJsonBody(makeBodyRequest('not-json'), { objectOnly: true })).toBeNull()
  })

  it('超限 → null（req 被 destroy）', async () => {
    const req = makeBodyRequest('{"sessionId":"s1","cwd":"/a/b"}'.repeat(5))
    req.on('close', () => {
      /** destroy 后的 close 事件不抛 */
    })
    expect(await readJsonBody(req, { maxBytes: 10 })).toBeNull()
    expect(req.destroyed).toBe(true)
  })

  it('writeJson 信封：状态 + content-type + 可解析 body', () => {
    const res = makeResponseStub()
    writeJson(res, 200, { result: { ok: true, editor: 'qoder' } })
    expect(res.writeHeadMock).toHaveBeenCalledWith(
      200,
      expect.objectContaining({ 'content-type': 'application/json; charset=utf-8' }),
    )
    const payload = JSON.parse(res.endMock.mock.calls[0]![0] as string) as { result: { ok: true; editor: string } }
    expect(payload.result).toEqual({ ok: true, editor: 'qoder' })
  })
})
describe('· 契约：protocol v0.6.0 类型面（P13-P20）', () => {
  it('OpenErrorCode 含 8 个最终码（entry-not-found/command-not-found/launch-failed 在列）', () => {
    const CODES: OpenErrorCode[] = [
      'loopback-denied',
      'body-invalid',
      'missing-fields',
      'dir-missing',
      'entry-not-found',
      'command-not-found',
      'spawn-failed',
      'launch-failed',
    ]
    expect(CODES).toHaveLength(8)
    expect(CODES).toEqual([
      'loopback-denied',
      'body-invalid',
      'missing-fields',
      'dir-missing',
      'entry-not-found',
      'command-not-found',
      'spawn-failed',
      'launch-failed',
    ])
  })

  it('OpenError = {code, detail?}；detail 六键全可选', () => {
    expectTypeOf<OpenError>().toEqualTypeOf<{ code: OpenErrorCode; detail?: OpenErrorDetail }>()
    expectTypeOf<OpenErrorDetail['tried']>().toEqualTypeOf<string[] | undefined>()
    expectTypeOf<OpenErrorDetail['cwd']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<OpenErrorDetail['name']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<OpenErrorDetail['exitCode']>().toEqualTypeOf<number | null | undefined>()
    expectTypeOf<OpenErrorDetail['stderr']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<OpenErrorDetail['reason']>().toEqualTypeOf<string | undefined>()
  })

  it('纯类型零运行时值——Object.keys(proto) 仅 OPEN_IN_EDITOR_API', () => {
    expect(Object.keys(proto)).toEqual(['OPEN_IN_EDITOR_API'])
  })

  it('路由族两键 editors/openEditor（列表在前打开在后），无 icons/sessionId/kind', () => {
    expect(Object.keys(OPEN_IN_EDITOR_API)).toEqual(['editors', 'openEditor'])
  })
})

describe('· 契约：内置编辑器线协议（任务 1.2 / 2.2）', () => {
  it('EditorId 值域 = 名册全量 id（35 项；名册外 id 不属值域）', () => {
    const allIds: readonly EditorId[] = EDITOR_ORDER
    expect(allIds).toHaveLength(35)
    expectTypeOf<'finder'>().toExtend<EditorId>()
    expectTypeOf<'qoder'>().toExtend<EditorId>()
    expectTypeOf<'vim'>().not.toExtend<EditorId>()
  })

  it('BuiltinEditorId 保留为 EditorId 的别名（旧引用不孤立）', () => {
    expectTypeOf<BuiltinEditorId>().toEqualTypeOf<EditorId>()
  })

  it('BuiltinEditorStatus = {readonly id, readonly name, readonly resolved, readonly default, readonly icon}', () => {
    expectTypeOf<BuiltinEditorStatus>().toEqualTypeOf<{
      readonly id: BuiltinEditorId
      readonly name: string
      readonly resolved: string
      readonly default: boolean
      readonly icon: string | null
    }>()
    expectTypeOf<BuiltinEditorStatus['resolved']>().toEqualTypeOf<string>()
    expectTypeOf<BuiltinEditorStatus['default']>().toEqualTypeOf<boolean>()
    expectTypeOf<BuiltinEditorStatus['icon']>().toEqualTypeOf<string | null>()
    const status: BuiltinEditorStatus = {
      id: 'qoder',
      name: 'Qoder',
      resolved: '/usr/local/bin/qoder',
      default: true,
      icon: 'data:image/png;base64,AAAA',
    }
    expect(JSON.parse(JSON.stringify(status))).toEqual(status)
  })

  it('OpenEditorsPayload = {readonly editors: readonly BuiltinEditorStatus[]}（无 result 外层包装）', () => {
    expectTypeOf<OpenEditorsPayload>().toEqualTypeOf<{ readonly editors: readonly BuiltinEditorStatus[] }>()
    expectTypeOf<OpenEditorsPayload>().not.toHaveProperty('result')
    const payload: OpenEditorsPayload = {
      editors: [
        {
          id: 'qoder',
          name: 'Qoder',
          resolved: '/opt/qoder/bin/qoder',
          default: false,
          icon: null,
        },
      ],
    }
    expect(JSON.parse(JSON.stringify(payload))).toEqual(payload)
    expect(JSON.parse(JSON.stringify({ editors: [] }))).toEqual({ editors: [] })
  })

  it('OpenEditorRequest = {readonly editorId: string, readonly cwd: string}（editorId 是 string，未知 id 需可表达）', () => {
    expectTypeOf<OpenEditorRequest>().toEqualTypeOf<{ readonly editorId: string; readonly cwd: string }>()
    expectTypeOf<OpenEditorRequest['editorId']>().toEqualTypeOf<string>()
    expectTypeOf<OpenEditorRequest['cwd']>().toEqualTypeOf<string>()
    const req: OpenEditorRequest = { editorId: 'unknown-editor', cwd: '/ws/p' }
    expect(JSON.parse(JSON.stringify(req))).toEqual({ editorId: 'unknown-editor', cwd: '/ws/p' })
  })

  it('OpenEditorResult = {ok: true, editorId: BuiltinEditorId, resolved, cwd}，无失败变体', () => {
    expectTypeOf<OpenEditorResult>().toEqualTypeOf<{
      readonly ok: true
      readonly editorId: BuiltinEditorId
      readonly resolved: string
      readonly cwd: string
    }>()
    expectTypeOf<OpenEditorResult['ok']>().toEqualTypeOf<true>()
    expectTypeOf<OpenEditorResult>().not.toHaveProperty('code')
    expectTypeOf<OpenEditorResult>().not.toHaveProperty('detail')
    const result: OpenEditorResult = { ok: true, editorId: 'qoder', resolved: '/usr/bin/qoder', cwd: '/ws/p' }
    expect(JSON.parse(JSON.stringify(result))).toEqual(result)
  })

  it('两条新路由共用既有 OpenError 信封，错误码集合为 8 值', () => {
    const codes: OpenErrorCode[] = [
      'loopback-denied',
      'body-invalid',
      'missing-fields',
      'dir-missing',
      'entry-not-found',
      'command-not-found',
      'spawn-failed',
      'launch-failed',
    ]
    expect(codes).toHaveLength(8)
    expectTypeOf<OpenError>().toEqualTypeOf<{ code: OpenErrorCode; detail?: OpenErrorDetail }>()
  })
})
