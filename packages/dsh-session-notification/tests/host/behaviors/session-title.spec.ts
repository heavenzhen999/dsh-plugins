/**
 * 会话标题查询：投递时读取活会话最新标题快照并规范化为单行通知标题。
 *
 * 覆盖正常读取与每次现取、缺失服务/非活跃会话/读取异常回落、控制字符与空白折叠、
 * 120 码点截断与 emoji 代理对不拆分、空标题回落。
 *
 * @module dsh-session-notification/tests/host/behaviors/session-title
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_NOTIFICATION_TITLE_CHARS,
  createSessionTitleLookup,
  normalizeNotificationTitle,
  type SessionTitleLookupContext,
} from '../../../src/host/behaviors/session-title.ts'

interface FakeOptions {
  readonly sessions?: unknown
  readonly sessionTitle?: unknown
  readonly throwOnGet?: boolean
  readonly sessionValue?: unknown
  readonly titleSnapshot?: unknown
  readonly onSessionGet?: (sessionId: string) => unknown
  readonly onTitleGet?: (session: unknown) => unknown
}

function fakeContext(options: FakeOptions = {}): {
  readonly ctx: SessionTitleLookupContext
  readonly requested: string[]
  readonly sessionIds: string[]
  readonly titleInputs: unknown[]
} {
  const requested: string[] = []
  const sessionIds: string[] = []
  const titleInputs: unknown[] = []
  const session = 'sessionValue' in options ? options.sessionValue : { id: 'session-1', live: true }
  const sessions =
    'sessions' in options
      ? options.sessions
      : {
          get(sessionId: string) {
            sessionIds.push(sessionId)
            return options.onSessionGet ? options.onSessionGet(sessionId) : session
          },
        }
  const sessionTitle =
    'sessionTitle' in options
      ? options.sessionTitle
      : {
          get(input: unknown) {
            titleInputs.push(input)
            return options.onTitleGet ? options.onTitleGet(input) : options.titleSnapshot
          },
        }
  const ctx: SessionTitleLookupContext = {
    get(name: string) {
      requested.push(name)
      if (options.throwOnGet) throw new Error('service lookup failed')
      if (name === 'sessions') return sessions
      if (name === 'sessionTitle') return sessionTitle
      return undefined
    },
  }
  return { ctx, requested, sessionIds, titleInputs }
}

describe('normalizeNotificationTitle', () => {
  it('保留普通单行标题并去除首尾空白', () => {
    expect(MAX_NOTIFICATION_TITLE_CHARS).toBe(120)
    expect(normalizeNotificationTitle('  修复登录流程  ')).toBe('修复登录流程')
  })

  it('把 C0 与 C1 控制字符替换为空格并折叠连续空白', () => {
    expect(normalizeNotificationTitle('a\u0000b\u001Fc\u007Fd\u0085e\u009Ff')).toBe('a b c d e f')
    expect(normalizeNotificationTitle('one\ttwo\nthree\rfour')).toBe('one two three four')
    expect(normalizeNotificationTitle('a   \t\n\r  b')).toBe('a b')
  })

  it('把双向嵌入与覆盖控制符替换为空格并折叠', () => {
    expect(normalizeNotificationTitle('a\u202Ab\u202Ec\u2066d\u2067e\u2068f\u2069g')).toBe('a b c d e f g')
  })

  it('非字符串、空白与仅控制字符的输入返回 undefined', () => {
    expect(normalizeNotificationTitle(undefined)).toBeUndefined()
    expect(normalizeNotificationTitle(null)).toBeUndefined()
    expect(normalizeNotificationTitle(42)).toBeUndefined()
    expect(normalizeNotificationTitle({ title: 'x' })).toBeUndefined()
    expect(normalizeNotificationTitle('')).toBeUndefined()
    expect(normalizeNotificationTitle('   \t\n  ')).toBeUndefined()
    expect(normalizeNotificationTitle('\u0000\u001F\u202E\u2066')).toBeUndefined()
  })

  it('恰好 120 个码点不截断，121 个码点截为前 119 码点加省略号', () => {
    const exact = 'a'.repeat(120)
    expect(normalizeNotificationTitle(exact)).toBe(exact)
    const over = 'b'.repeat(121)
    const result = normalizeNotificationTitle(over)
    expect(result).toBe(`${'b'.repeat(119)}…`)
    expect(Array.from(result ?? '')).toHaveLength(120)
  })

  it('119 码点边界不截断', () => {
    const title = 'c'.repeat(119)
    expect(normalizeNotificationTitle(title)).toBe(title)
  })

  it('截断按码点计数，不拆分 emoji 代理对', () => {
    const title = `${'a'.repeat(118)}${'😀'.repeat(3)}`
    const result = normalizeNotificationTitle(title)
    expect(result).toBe(`${'a'.repeat(118)}😀…`)
    expect(Array.from(result ?? '')).toHaveLength(120)
    expect(result?.includes('\uFFFD')).toBe(false)
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(result ?? '')).toBe(false)
  })

  it('先折叠空白再判断长度', () => {
    const title = `  ${'x'.repeat(119)}   `
    expect(normalizeNotificationTitle(title)).toBe('x'.repeat(119))
  })
})

describe('createSessionTitleLookup', () => {
  it('读取活会话最新标题快照并返回规范化结果', () => {
    const fake = fakeContext({ titleSnapshot: { title: '  修复\t登录流程  ' } })
    const lookup = createSessionTitleLookup(fake.ctx)

    expect(lookup.resolve('session-1')).toBe('修复 登录流程')
    expect(fake.requested).toEqual(['sessions', 'sessionTitle'])
    expect(fake.sessionIds).toEqual(['session-1'])
    expect(fake.titleInputs).toEqual([{ id: 'session-1', live: true }])
  })

  it('每次 resolve 都重新读取，缓存与订阅均不存在', () => {
    let version = 0
    const fake = fakeContext({
      sessionValue: { id: 'session-1', live: true },
      onTitleGet: () => {
        version += 1
        return { title: `标题 ${version}` }
      },
    })
    const lookup = createSessionTitleLookup(fake.ctx)

    expect(lookup.resolve('session-1')).toBe('标题 1')
    expect(lookup.resolve('session-1')).toBe('标题 2')
    expect(fake.sessionIds).toEqual(['session-1', 'session-1'])
    expect(fake.titleInputs).toHaveLength(2)
  })

  it('不修改宿主标题快照与标题存储', () => {
    const snapshot = { title: '  原始\u202E标题  ' }
    const fake = fakeContext({ titleSnapshot: snapshot })
    const lookup = createSessionTitleLookup(fake.ctx)

    expect(lookup.resolve('session-1')).toBe('原始 标题')
    expect(snapshot.title).toBe('  原始\u202E标题  ')
    expect(fake.titleInputs[0]).toEqual({ id: 'session-1', live: true })
  })

  it('sessions 服务缺失或缺少 get 时返回 undefined，且不访问标题服务', () => {
    const missing = fakeContext({ sessions: undefined })
    expect(createSessionTitleLookup(missing.ctx).resolve('session-1')).toBeUndefined()
    expect(missing.requested).toEqual(['sessions'])

    const noGet = fakeContext({ sessions: {} })
    expect(createSessionTitleLookup(noGet.ctx).resolve('session-1')).toBeUndefined()
    expect(noGet.requested).toEqual(['sessions'])
  })

  it('会话不活跃或不存在时返回 undefined，且不访问标题服务', () => {
    for (const sessionValue of [undefined, null]) {
      const fake = fakeContext({ sessionValue })
      expect(createSessionTitleLookup(fake.ctx).resolve('session-1')).toBeUndefined()
      expect(fake.sessionIds).toEqual(['session-1'])
      expect(fake.requested).toEqual(['sessions'])
      expect(fake.titleInputs).toEqual([])
    }
  })

  // degrade: session-notification-session-title
  it('sessionTitle 服务缺失、缺少 get 或快照缺失时返回 undefined', () => {
    for (const sessionTitle of [undefined, {}, { get: () => undefined }, { get: () => null }]) {
      const fake = fakeContext({ sessionTitle })
      expect(createSessionTitleLookup(fake.ctx).resolve('session-1')).toBeUndefined()
    }
  })

  it('标题非字符串或规范化为空时返回 undefined', () => {
    for (const title of [undefined, null, 123, { text: 'x' }, '', '   \n\t ', '\u0000\u2066']) {
      const fake = fakeContext({ titleSnapshot: { title } })
      expect(createSessionTitleLookup(fake.ctx).resolve('session-1')).toBeUndefined()
    }
  })

  it('服务查找、会话读取、标题读取任意一步抛错都回落为 undefined', () => {
    const lookupThrows = fakeContext({ throwOnGet: true })
    expect(createSessionTitleLookup(lookupThrows.ctx).resolve('session-1')).toBeUndefined()

    const sessionThrows = fakeContext({
      onSessionGet: () => {
        throw new Error('session read failed')
      },
    })
    expect(createSessionTitleLookup(sessionThrows.ctx).resolve('session-1')).toBeUndefined()

    const titleThrows = fakeContext({
      onTitleGet: () => {
        throw new Error('title read failed')
      },
    })
    expect(createSessionTitleLookup(titleThrows.ctx).resolve('session-1')).toBeUndefined()

    const getterThrows = fakeContext({
      titleSnapshot: {
        get title(): string {
          throw new Error('snapshot property failed')
        },
      },
    })
    expect(createSessionTitleLookup(getterThrows.ctx).resolve('session-1')).toBeUndefined()
  })

  it('只访问 sessions 与 sessionTitle，不读取消息正文、配置或凭据', () => {
    const fake = fakeContext({ titleSnapshot: { title: '会话标题' } })
    const lookup = createSessionTitleLookup(fake.ctx)

    expect(lookup.resolve('session-1')).toBe('会话标题')
    expect(new Set(fake.requested)).toEqual(new Set(['sessions', 'sessionTitle']))
    expect(fake.requested).toHaveLength(2)
  })
})
