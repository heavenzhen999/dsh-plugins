/**
 * 按包配置页的五个框架文案键 × zh / en：取词优先级是「包字典 → 共享包中文兜底」，两侧取值齐备且 `en` 取词不落中文。
 *
 * @module dsh-cost-panel/tests/client/i18n/config-page-keys
 */
import { describe, expect, it } from 'vitest'
import {
  CONFIG_PAGE_KEY,
  CONFIG_PAGE_TEXT_ZH,
  configPageText,
  registerPluginLocale,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, NS, en, zh } from '../../../src/client/i18n/index.ts'

const FRAMEWORK_KEYS = [
  [KEY.configPageUnavailableScope, CONFIG_PAGE_KEY.unavailableScope],
  [KEY.configPageReadOnly, CONFIG_PAGE_KEY.readOnly],
  [KEY.configPageSaveFailed, CONFIG_PAGE_KEY.saveFailed],
  [KEY.configPageSave, CONFIG_PAGE_KEY.save],
  [KEY.configPageSaving, CONFIG_PAGE_KEY.saving],
] as const

function registeredDictionaries(): Readonly<Record<string, Readonly<Record<string, string>>>> {
  let captured: Readonly<Record<string, Readonly<Record<string, string>>>> | undefined
  registerPluginLocale(
    {
      register: (_ns, dicts) => {
        captured = dicts
      },
    },
    NS,
    { zh, en },
  )
  if (captured === undefined) throw new Error('registerPluginLocale 没有注册任何字典')
  return captured
}

/** 宿主合成的 `t`（与平台同形）：命中返回取值，缺键原样返回键。 */
function translateWith(dict: Readonly<Record<string, string>>): (key: string) => string {
  return (key) => dict[key] ?? key
}

describe('框架文案键 · 键面', () => {
  it('五个键的取值与包装组件的取词键逐一相同', () => {
    expect(FRAMEWORK_KEYS.map(([packageKey]) => packageKey)).toEqual([
      CONFIG_PAGE_KEY.unavailableScope,
      CONFIG_PAGE_KEY.readOnly,
      CONFIG_PAGE_KEY.saveFailed,
      CONFIG_PAGE_KEY.save,
      CONFIG_PAGE_KEY.saving,
    ])
  })
})

describe('框架文案键 · 包字典优先于共享兜底', () => {
  const dict = registeredDictionaries()

  it('包字典命中时以包字典的 en 取值为准，而不是共享包的中文兜底', () => {
    for (const [packageKey, sharedKey] of FRAMEWORK_KEYS) {
      const text = configPageText(translateWith(dict.en!), sharedKey)
      expect(text).toBe(en[packageKey])
      expect(text).not.toBe(CONFIG_PAGE_TEXT_ZH[sharedKey])
    }
  })

  it('包字典缺键时才落到共享包的中文兜底', () => {
    for (const [, sharedKey] of FRAMEWORK_KEYS) {
      const fallback = configPageText((key) => key, sharedKey)
      expect(fallback).toBe(CONFIG_PAGE_TEXT_ZH[sharedKey])
      expect(fallback).not.toBe(sharedKey)
    }
  })
})
