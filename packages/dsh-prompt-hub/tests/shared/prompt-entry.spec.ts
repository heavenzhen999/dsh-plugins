import { describe, expect, it } from 'vitest'
import {
  PROMPT_BODY_MAX_LENGTH,
  PROMPT_DISPLAY_TITLE_LENGTH,
  PROMPT_TAGS_MAX_COUNT,
  PROMPT_TAG_MAX_LENGTH,
  PROMPT_TITLE_MAX_LENGTH,
  normalizeEntry,
  validateDraft,
} from '../../src/shared/prompt-entry.ts'

describe('限制常量（与 design §Logical Data Model、需求 4.5 同值）', () => {
  it('五条上限取设计值', () => {
    expect(PROMPT_TITLE_MAX_LENGTH).toBe(200)
    expect(PROMPT_BODY_MAX_LENGTH).toBe(20_000)
    expect(PROMPT_TAGS_MAX_COUNT).toBe(10)
    expect(PROMPT_TAG_MAX_LENGTH).toBe(24)
    expect(PROMPT_DISPLAY_TITLE_LENGTH).toBe(40)
  })
})

describe('归一 · 修剪', () => {
  it('标题与正文去首尾空白', () => {
    const result = normalizeEntry({ title: '  标题  ', body: '\n 正文  \n' })
    expect(result.title).toBe('标题')
    expect(result.body).toBe('正文')
    expect(result.errors).toEqual([])
  })

  it('标签按逗号或空格分隔、逐项去首尾空白、丢弃空段', () => {
    const result = normalizeEntry({ title: 't', body: 'b', tags: '  写作 , 翻译 ,,  润色  ' })
    expect(result.tags).toEqual(['写作', '翻译', '润色'])
  })

  it('标签数组同样逐项修剪并丢弃空串', () => {
    const result = normalizeEntry({ title: 't', body: 'b', tags: ['  a  ', '', '   ', 'b'] })
    expect(result.tags).toEqual(['a', 'b'])
  })

  it('不修改入参数组（纯函数）', () => {
    const tags = [' b ', 'a', 'b']
    normalizeEntry({ title: 't', body: 'b', tags })
    expect(tags).toEqual([' b ', 'a', 'b'])
  })
})

describe('归一 · 去重保序', () => {
  it('重复标签只留首次出现的位置', () => {
    const result = normalizeEntry({ title: 't', body: 'b', tags: ['b', 'a', 'b', 'c', 'a'] })
    expect(result.tags).toEqual(['b', 'a', 'c'])
  })

  it('修剪后相同的标签视为重复', () => {
    const result = normalizeEntry({ title: 't', body: 'b', tags: '写作, 写作 ,写作' })
    expect(result.tags).toEqual(['写作'])
  })

  it('大小写不同不算重复（需求未要求大小写归一）', () => {
    const result = normalizeEntry({ title: 't', body: 'b', tags: ['Write', 'write'] })
    expect(result.tags).toEqual(['Write', 'write'])
  })
})

describe('归一 · 上限', () => {
  it('标题 201 字符截到 200，且标记被截断', () => {
    const result = normalizeEntry({ title: '字'.repeat(201), body: 'b' })
    expect(result.title).toHaveLength(PROMPT_TITLE_MAX_LENGTH)
    expect(result.truncated).toContain('title')
  })

  it('正文 20001 字符截到 20000，且标记被截断', () => {
    const result = normalizeEntry({ title: 't', body: 'x'.repeat(20_001) })
    expect(result.body).toHaveLength(PROMPT_BODY_MAX_LENGTH)
    expect(result.truncated).toContain('body')
  })

  it('恰好等于上限时不截断、不标记', () => {
    const result = normalizeEntry({
      title: '字'.repeat(PROMPT_TITLE_MAX_LENGTH),
      body: 'x'.repeat(PROMPT_BODY_MAX_LENGTH),
    })
    expect(result.title).toHaveLength(PROMPT_TITLE_MAX_LENGTH)
    expect(result.body).toHaveLength(PROMPT_BODY_MAX_LENGTH)
    expect(result.truncated).toEqual([])
  })

  it('按码点截断：含代理对的字符不会被切成半个', () => {
    const emoji = '😀'.repeat(PROMPT_TITLE_MAX_LENGTH + 1)
    const result = normalizeEntry({ title: emoji, body: 'b' })
    expect([...result.title]).toHaveLength(PROMPT_TITLE_MAX_LENGTH)
    expect(result.title.endsWith('😀')).toBe(true)
  })

  it('11 个标签被拒绝（too-many），10 个合法', () => {
    const tooMany = normalizeEntry({ title: 't', body: 'b', tags: Array.from({ length: 11 }, (_, i) => `t${i}`) })
    expect(tooMany.errors).toEqual([{ field: 'tags', reason: 'too-many', limit: PROMPT_TAGS_MAX_COUNT }])

    const exact = normalizeEntry({ title: 't', body: 'b', tags: Array.from({ length: 10 }, (_, i) => `t${i}`) })
    expect(exact.errors).toEqual([])
  })

  it('单个标签 25 字符被拒绝（tag-too-long），24 字符合法', () => {
    const tooLong = normalizeEntry({ title: 't', body: 'b', tags: ['标'.repeat(25)] })
    expect(tooLong.errors).toEqual([{ field: 'tags', reason: 'tag-too-long', limit: PROMPT_TAG_MAX_LENGTH }])

    const exact = normalizeEntry({ title: 't', body: 'b', tags: ['标'.repeat(24)] })
    expect(exact.errors).toEqual([])
  })

  it('标签长度按码点判定：24 个 emoji 合法、25 个拒绝', () => {
    const exact = normalizeEntry({ title: 't', body: 'b', tags: ['😀'.repeat(PROMPT_TAG_MAX_LENGTH)] })
    expect(exact.errors).toEqual([])

    const tooLong = normalizeEntry({ title: 't', body: 'b', tags: ['😀'.repeat(PROMPT_TAG_MAX_LENGTH + 1)] })
    expect(tooLong.errors).toEqual([{ field: 'tags', reason: 'tag-too-long', limit: PROMPT_TAG_MAX_LENGTH }])
    expect([...(exact.tags[0] ?? '')]).toHaveLength(PROMPT_TAG_MAX_LENGTH)
  })
})

describe('校验 · 空正文拒绝', () => {
  it('空串正文报 body empty', () => {
    expect(normalizeEntry({ title: 't', body: '' }).errors).toEqual([{ field: 'body', reason: 'empty' }])
  })

  it('纯空白正文报 body empty', () => {
    expect(normalizeEntry({ title: 't', body: '  \n\t ' }).errors).toEqual([{ field: 'body', reason: 'empty' }])
  })

  it('缺失正文同样报 body empty', () => {
    expect(normalizeEntry({ title: 't' }).errors).toEqual([{ field: 'body', reason: 'empty' }])
  })

  it('空标题允许：标题为空但正文非空即合法', () => {
    expect(normalizeEntry({ title: '', body: '正文' }).errors).toEqual([])
    expect(normalizeEntry({ title: '   ', body: '正文' }).errors).toEqual([])
  })

  it('标签超限与正文为空同时成立时两条错误都在', () => {
    const result = normalizeEntry({ title: 't', body: ' ', tags: Array.from({ length: 11 }, (_, i) => `t${i}`) })
    expect(result.errors).toEqual([
      { field: 'body', reason: 'empty' },
      { field: 'tags', reason: 'too-many', limit: PROMPT_TAGS_MAX_COUNT },
    ])
  })
})

describe('派生 · 显示标题兜底（需求 4.6）', () => {
  it('标题为空时取正文首行前 40 字符，且不回写 title', () => {
    const body = `${'首行'.repeat(30)}\n第二行`
    const result = normalizeEntry({ title: '', body })
    expect(result.title).toBe('')
    expect(result.displayTitle).toBe('首行'.repeat(20))
    expect(result.displayTitle).toHaveLength(PROMPT_DISPLAY_TITLE_LENGTH)
  })

  it('首行短于 40 字符时原样作为显示标题', () => {
    const result = normalizeEntry({ title: '   ', body: '短首行\n第二行' })
    expect(result.title).toBe('')
    expect(result.displayTitle).toBe('短首行')
  })

  it('标题非空时显示标题就是标题，不再走兜底', () => {
    const result = normalizeEntry({ title: '真实标题', body: '另一段正文' })
    expect(result.displayTitle).toBe('真实标题')
  })

  it('兜底同样按码点截断', () => {
    const body = `${'😀'.repeat(PROMPT_DISPLAY_TITLE_LENGTH + 1)}\n续行`
    const result = normalizeEntry({ title: '', body })
    expect([...result.displayTitle]).toHaveLength(PROMPT_DISPLAY_TITLE_LENGTH)
    expect(result.displayTitle.endsWith('😀')).toBe(true)
  })

  it('正文也为空时显示标题为空串（不放大小写或占位文案）', () => {
    const result = normalizeEntry({ title: '', body: '' })
    expect(result.displayTitle).toBe('')
  })
})

describe('validateDraft', () => {
  it('合法草稿返回空错误集', () => {
    expect(validateDraft({ title: '标题', body: '正文', tags: ['a'] })).toEqual([])
  })
})

describe('source 透传（需求 5.3）', () => {
  it('带角色的来源标记原样带出', () => {
    const source = { role: 'assistant', capturedAt: '2026-11-13T00:00:00.000Z' } as const
    const result = normalizeEntry({ title: 't', body: 'b', source })
    expect(result.source).toEqual(source)
  })

  it('角色不可判定时只带采集时间也算合法', () => {
    const result = normalizeEntry({ title: 't', body: 'b', source: { capturedAt: '2026-11-13T00:00:00.000Z' } })
    expect(result.source).toEqual({ capturedAt: '2026-11-13T00:00:00.000Z' })
    expect(result.errors).toEqual([])
  })
})
