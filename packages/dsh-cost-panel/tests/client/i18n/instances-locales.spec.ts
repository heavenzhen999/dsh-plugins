/**
 * 实例化改造文案键的两条运行时契约：`KEY` 取值集合与 zh / en 字典键集合双向相等（无游离键、无漏键），模板键两侧都保留 `{count}`。
 *
 * @module dsh-cost-panel/tests/client/i18n/instances-locales
 */
import { describe, expect, it } from 'vitest'
import { KEY, en, zh, type CostPanelKey } from '../../../src/client/i18n/index.ts'

/**
 * 带 `{count}` 插值的模板键：占位符必须两侧都在——丢了之后插值会静默不生效，而「两侧都是空集」还能互相相等。
 */
const TEMPLATE_KEYS: readonly CostPanelKey[] = [KEY.instanceCount]

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string).sort()
}

const KEY_VALUES: readonly string[] = Object.values(KEY)
const zhKeys: readonly string[] = Object.keys(zh).sort()
const enKeys: readonly string[] = Object.keys(en).sort()

describe('instances-locales · D2 KEY 常量与字典互为覆盖', () => {
  it('字典键集合与 KEY 取值集合完全一致（无游离键）', () => {
    expect(zhKeys).toEqual([...KEY_VALUES].sort())
    expect(enKeys).toEqual([...KEY_VALUES].sort())
  })
})

describe('instances-locales · D3 zh / en 两侧契约', () => {
  it('模板键保留 {count} 占位符（丢了以后插值会静默失效）', () => {
    for (const key of TEMPLATE_KEYS) {
      expect(placeholders(zh[key]), `zh[${key}] 丢了 {count}`).toEqual(['count'])
      expect(placeholders(en[key]), `en[${key}] 丢了 {count}`).toEqual(['count'])
    }
  })
})
