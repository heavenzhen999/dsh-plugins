/**
 * 快速添加文案键：`KEY` 里 `quickAdd*` 前缀的键集合与清单逐条相等、每条 zh 措辞逐字一致、失败摘要占位符两侧齐备并用 `fmt` 填充。
 *
 * @module dsh-cost-panel/tests/client/i18n/quick-add-locales
 */
import { fmt } from '@heavenzhen999/dsh-plugin-shared'
import { describe, expect, it } from 'vitest'
import { KEY, en, zh } from '../../../src/client/i18n/index.ts'

const DESIGN_KEYS: ReadonlyArray<{ readonly name: keyof typeof KEY; readonly wording: string }> = [
  { name: 'quickAdd', wording: '快速添加' },
  { name: 'quickAddTitle', wording: '快速添加' },
  { name: 'quickAddLead', wording: '已自动识别可快速添加的通道。请选择要添加的实例。' },
  { name: 'quickAddEmptyTitle', wording: '暂无可快速添加的通道' },
  { name: 'quickAddEmptyHint', wording: '请通过手动添加配置实例。' },
  { name: 'quickAddCancel', wording: '取消' },
  { name: 'quickAddConfirm', wording: '添加选中项' },
  { name: 'quickAddSubmitting', wording: '添加中…' },
  {
    name: 'quickAddPartialFailure',
    wording: '已添加 {added} 项，{failed} 项失败：{channels}。失败项保留在列表中，可再次尝试。',
  },
  {
    name: 'quickAddAllFailed',
    wording: '添加失败：{failed} 项全部未添加（{channels}）。失败项保留在列表中，可再次尝试。',
  },
  { name: 'quickAddCreatingNotice', wording: '正在创建选中的 {count} 个实例，请稍候…' },
  { name: 'quickAddFailedTag', wording: '失败' },
]

/** 失败摘要的占位符契约：部分失败带成功数，全部失败只带失败数与通道名。 */
const PLACEHOLDER_KEYS: ReadonlyArray<{ readonly name: keyof typeof KEY; readonly placeholders: readonly string[] }> = [
  { name: 'quickAddPartialFailure', placeholders: ['added', 'channels', 'failed'] },
  { name: 'quickAddAllFailed', placeholders: ['channels', 'failed'] },
  { name: 'quickAddCreatingNotice', placeholders: ['count'] },
  { name: 'quickAddFailedTag', placeholders: [] },
]

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string).sort()
}

const OWNED_KEY_NAMES: readonly string[] = Object.keys(KEY).filter((name) => name.startsWith('quickAdd'))

describe('quick-add-locales · Q1 键集合与清单逐条相等', () => {
  it('无多余键、无漏键：KEY 里 quickAdd* 前缀的键集合恰好等于清单', () => {
    expect([...OWNED_KEY_NAMES].sort()).toEqual(DESIGN_KEYS.map((entry) => entry.name).sort())
  })
})

describe('quick-add-locales · Q2 中文措辞逐字一致', () => {
  it('zh 值逐条等于清单措辞（含全角标点与占位符）', () => {
    for (const { name, wording } of DESIGN_KEYS) {
      expect(zh[KEY[name]], `zh[${name}] 与清单不一致`).toBe(wording)
    }
  })
})

describe('quick-add-locales · Q3 双语占位符齐备', () => {
  it('失败摘要两侧占位符集合一致且等于契约（丢占位符会让填充静默失效）', () => {
    for (const { name, placeholders: expected } of PLACEHOLDER_KEYS) {
      expect(placeholders(zh[KEY[name]]), `zh[${name}] 占位符不符`).toEqual(expected)
      expect(placeholders(en[KEY[name]]), `en[${name}] 占位符不符`).toEqual(expected)
    }
  })
})

describe('quick-add-locales · Q4 占位符填充', () => {
  it('部分失败摘要可填充成功数 / 失败数 / 失败通道名', () => {
    expect(fmt(zh[KEY.quickAddPartialFailure], { added: 2, failed: 1, channels: 'OpenRouter' })).toBe(
      '已添加 2 项，1 项失败：OpenRouter。失败项保留在列表中，可再次尝试。',
    )
    expect(fmt(en[KEY.quickAddPartialFailure], { added: 2, failed: 1, channels: 'OpenRouter' })).toBe(
      'Added 2, 1 failed: OpenRouter. Failed items stay in the list so you can retry.',
    )
  })

  it('全部失败摘要可填充失败数 / 失败通道名', () => {
    expect(fmt(zh[KEY.quickAddAllFailed], { failed: 2, channels: 'OpenRouter、Command Code' })).toBe(
      '添加失败：2 项全部未添加（OpenRouter、Command Code）。失败项保留在列表中，可再次尝试。',
    )
    expect(fmt(en[KEY.quickAddAllFailed], { failed: 2, channels: 'OpenRouter, Command Code' })).toBe(
      'Nothing was added: 2 failed (OpenRouter, Command Code). Failed items stay in the list so you can retry.',
    )
  })

  it('创建中提示可填充选中数，失败行标记无需占位', () => {
    expect(fmt(zh[KEY.quickAddCreatingNotice], { count: 3 })).toBe('正在创建选中的 3 个实例，请稍候…')
    expect(fmt(en[KEY.quickAddCreatingNotice], { count: 3 })).toBe('Creating the 3 selected instances, please wait…')
    expect(fmt(zh[KEY.quickAddFailedTag], {})).toBe('失败')
    expect(fmt(en[KEY.quickAddFailedTag], {})).toBe('Failed')
  })
})
