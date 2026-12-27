/** 按包配置页的框架文案键：五个键 zh / en 两侧取值齐备，`en` 取词不落中文（取词优先级「包字典 → 共享包中文兜底」）。 */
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

const CJK_PATTERN = /[\u4e00-\u9fa5]/

/** 走一遍真实注册：`registerPluginLocale` 把通用层垫在本包字典底下，取回注册后的 zh / en。 */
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

  it('五个键在 zh 与 en 两侧都有取值（5 × 2 = 10 条）', () => {
    for (const [packageKey] of FRAMEWORK_KEYS) {
      expect(zh[packageKey], `zh[${packageKey}] 缺键`).toBeTruthy()
      expect(en[packageKey], `en[${packageKey}] 缺键`).toBeTruthy()
      expect(zh[packageKey].trim().length, `zh[${packageKey}] 为空值`).toBeGreaterThan(0)
      expect(en[packageKey].trim().length, `en[${packageKey}] 为空值`).toBeGreaterThan(0)
    }
  })
})

describe('框架文案键 · 以 en 取词不落中文', () => {
  const dict = registeredDictionaries()

  it('五句 en 取值均不含中文字符', () => {
    for (const [, sharedKey] of FRAMEWORK_KEYS) {
      const text = configPageText(translateWith(dict.en!), sharedKey)
      expect(text, `${sharedKey} 的 en 取词落到了中文：${text}`).not.toMatch(CJK_PATTERN)
    }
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
