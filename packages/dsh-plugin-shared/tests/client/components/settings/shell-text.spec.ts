import { describe, expect, it, vi } from 'vitest'
import {
  rowStatusTextOf,
  SHELL_KEY,
  SHELL_TEXT,
  SHELL_TEXT_EN,
  SHELL_TEXT_ZH,
  registerPluginLocale,
} from '../../../../src/client/index.ts'

const t = (key: string): string => SHELL_TEXT_ZH[key as keyof typeof SHELL_TEXT_ZH] ?? key

describe('SHELL_KEY / SHELL_TEXT', () => {
  it('五个壳键各有 zh 与 en 文案', () => {
    for (const key of Object.values(SHELL_KEY)) {
      expect(SHELL_TEXT_ZH[key]).toBeTypeOf('string')
      expect(SHELL_TEXT_EN[key]).toBeTypeOf('string')
    }
    expect(SHELL_TEXT.zh).toBe(SHELL_TEXT_ZH)
    expect(SHELL_TEXT.en).toBe(SHELL_TEXT_EN)
  })
})

describe('rowStatusTextOf', () => {
  it('saved / error 各取壳键文案，其余不渲染', () => {
    expect(rowStatusTextOf(t, 'saved')).toBe('已更新')
    expect(rowStatusTextOf(t, 'error')).toBe('更新失败')
    expect(rowStatusTextOf(t, 'idle')).toBeUndefined()
    expect(rowStatusTextOf(t, 'saving')).toBeUndefined()
  })
})

describe('registerPluginLocale', () => {
  it('通用层垫底、本包同名键覆盖', () => {
    const register = vi.fn(() => 'disposer')
    const locale = { register }
    const result = registerPluginLocale(locale, 'my-ns', {
      zh: { 'settings.title': '自定义标题', 'field.one': '字段一' },
      en: { 'settings.title': 'Custom title', 'field.one': 'Field one' },
    })
    expect(result).toBe('disposer')
    expect(register).toHaveBeenCalledTimes(1)
    const [ns, dicts] = register.mock.calls[0] as unknown as [string, Record<string, Record<string, string>>]
    expect(ns).toBe('my-ns')
    expect(dicts.zh['settings.title']).toBe('自定义标题')
    expect(dicts.zh['settings.updated']).toBe('已更新')
    expect(dicts.zh['field.one']).toBe('字段一')
    expect(dicts.en['settings.title']).toBe('Custom title')
    expect(dicts.en['settings.loading']).toBe('Loading…')
  })
})
