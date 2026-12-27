// @vitest-environment jsdom
/** filter.spec.ts — 列表的搜索、标签过滤与两种空态判定。 */
import { describe, expect, it } from 'vitest'
import {
  filterEntries,
  resolveListState,
  type PromptListState,
} from '../../../../src/client/components/panels/filter.ts'
import { createPanelState } from '../../../../src/client/behaviors/panel-state.ts'
import type { PromptEntry } from '../../../../src/shared/prompt-entry.ts'

function makeEntry(id: string, title: string, body: string, tags: readonly string[] = []): PromptEntry {
  return {
    id,
    title,
    body,
    tags,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function filterOf(query = '', tags: readonly string[] = []): { query: string; tags: readonly string[] } {
  return { query, tags }
}

function ids(state: PromptListState): string[] {
  return state.entries.map((entry) => entry.id)
}

const ENTRIES: readonly PromptEntry[] = [
  makeEntry('a', 'Hello World', 'say hello loudly', ['greeting', 'en']),
  makeEntry('b', '问候', 'HELLO 你好', ['greeting', 'zh']),
  makeEntry('c', 'SQL 优化', 'explain plan 与索引', ['db']),
  makeEntry('d', '', '首行是标题的正文\n第二行', ['db', 'zh']),
]

describe('关键词匹配：标题与正文、不区分大小写', () => {
  it('关键词命中标题或正文任一处即保留，两处都不含的条目被排除', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('hello')))).toEqual(['a', 'b'])
    expect(ids(resolveListState(ENTRIES, filterOf('索引')))).toEqual(['c'])
  })

  it('大小写不敏感：大写查询命中小写正文，小写查询命中大写标题', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('HELLO')))).toEqual(['a', 'b'])
    expect(ids(resolveListState(ENTRIES, filterOf('hello')))).toEqual(['a', 'b'])
    expect(ids(resolveListState(ENTRIES, filterOf('Explain')))).toEqual(['c'])
    expect(ids(resolveListState(ENTRIES, filterOf('eXpLaIn pLaN')))).toEqual(['c'])
  })

  it('空关键词与纯空白关键词不按关键词过滤：全部保留且顺序不变', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('')))).toEqual(['a', 'b', 'c', 'd'])
    expect(ids(resolveListState(ENTRIES, filterOf('   ')))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('标题为空时正文首行的关键词仍命中：可见标题派生自正文，口径一致', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('首行是标题')))).toEqual(['d'])
  })

  it('只认连续子串：拆开的字符不算命中（不做模糊匹配）', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('hlo')))).toEqual([])
    expect(ids(resolveListState(ENTRIES, filterOf('hello world say')))).toEqual([])
  })
})

describe('标签过滤：单选与多选的同时具备', () => {
  it('单选标签只保留带该标签的条目', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('', ['greeting'])))).toEqual(['a', 'b'])
    expect(ids(resolveListState(ENTRIES, filterOf('', ['db'])))).toEqual(['c', 'd'])
  })

  it('多选标签按同时具备过滤，缺任一标签的条目被排除', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('', ['db', 'zh'])))).toEqual(['d'])
    expect(ids(resolveListState(ENTRIES, filterOf('', ['greeting', 'zh'])))).toEqual(['b'])
    expect(ids(resolveListState(ENTRIES, filterOf('', ['greeting', 'db'])))).toEqual([])
  })

  it('标签名精确匹配，不按大小写归一', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('', ['Greeting'])))).toEqual([])
  })

  it('标签开关只改筛选条件，不动条目数据', () => {
    const state = createPanelState()
    const tagsBefore = ENTRIES.map((entry) => [...entry.tags])
    const entriesRef = ENTRIES

    state.toggleTag('db')
    state.toggleTag('zh')
    expect(state.getSnapshot().filter.tags).toEqual(['db', 'zh'])
    expect(ids(resolveListState(ENTRIES, state.getSnapshot().filter))).toEqual(['d'])

    expect(ENTRIES).toBe(entriesRef)
    expect(ENTRIES.map((entry) => [...entry.tags])).toEqual(tagsBefore)

    state.toggleTag('db')
    state.toggleTag('zh')
    expect(state.getSnapshot().filter.tags).toEqual([])
    expect(ids(resolveListState(ENTRIES, state.getSnapshot().filter))).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('交集：关键词与标签同时生效', () => {
  it('只保留同时满足关键词与标签的条目', () => {
    expect(ids(resolveListState(ENTRIES, filterOf('hello', ['zh'])))).toEqual(['b'])
    expect(ids(resolveListState(ENTRIES, filterOf('hello', ['db'])))).toEqual([])
    expect(ids(resolveListState(ENTRIES, filterOf('hello', ['zh', 'db'])))).toEqual([])
  })

  it('两项条件都为空时不做任何过滤', () => {
    expect(ids(resolveListState(ENTRIES, filterOf()))).toEqual(['a', 'b', 'c', 'd'])
    expect(filterEntries(ENTRIES, '', [])).toHaveLength(ENTRIES.length)
  })

  it('三参直调：关键词与标签各自独立传入，结果与经筛选状态求值一致', () => {
    expect(filterEntries(ENTRIES, 'hello', ['zh']).map((entry) => entry.id)).toEqual(['b'])
    expect(filterEntries(ENTRIES, '', []).map((entry) => entry.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(filterEntries(ENTRIES, 'HELLO', ['greeting', 'en']).map((entry) => entry.id)).toEqual(['a'])
  })
})

describe('空态判定：筛选后零命中与词库零条目分开', () => {
  it('有条目但筛选后零命中判「无匹配」，不是引导态', () => {
    const state = resolveListState(ENTRIES, filterOf('不存在的内容'))
    expect(state.empty).toBe('no-match')
    expect(state.entries).toEqual([])
  })

  it('标签条件零命中也判「无匹配」', () => {
    expect(resolveListState(ENTRIES, filterOf('', ['不存在的标签'])).empty).toBe('no-match')
  })

  it('词库本来零条判引导态，与筛选条件是否为空无关', () => {
    expect(resolveListState([], filterOf()).empty).toBe('no-entries')
    expect(resolveListState([], filterOf('hello', ['db'])).empty).toBe('no-entries')
  })

  it('有命中时不是空态，命中条目按入参顺序返回', () => {
    const state = resolveListState(ENTRIES, filterOf('hello'))
    expect(state.empty).toBe('none')
    expect(ids(state)).toEqual(['a', 'b'])
  })
})

describe('纯函数契约', () => {
  it('不修改入参数组与条目对象', () => {
    const frozen = Object.freeze([
      Object.freeze(makeEntry('x', 'Alpha', 'alpha body', Object.freeze(['t1']))),
      Object.freeze(makeEntry('y', 'Beta', 'beta body', Object.freeze(['t2']))),
    ])

    expect(() => resolveListState(frozen, filterOf('alpha', ['t1']))).not.toThrow()
    expect(frozen.map((entry) => entry.id)).toEqual(['x', 'y'])
    expect(frozen.map((entry) => entry.title)).toEqual(['Alpha', 'Beta'])
  })

  it('零条目输入返回空数组且不抛错', () => {
    expect(filterEntries([], 'x', ['t1'])).toEqual([])
  })
})
