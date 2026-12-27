import { describe, expect, it } from 'vitest'
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, en, zh } from '../../../src/client/i18n/index.ts'

describe('ui-plus locales copy', () => {
  it('zh card title is the bare Chinese plugin name', () => {
    expect(zh['settings.title']).toBe('界面增强')
  })

  it('本包字典不再持有壳 chrome 键（由 shared 通用层提供）', () => {
    expect(SHELL_KEY.updated in zh).toBe(false)
    expect(SHELL_KEY.updateFailed in zh).toBe(false)
  })

  it('通用层提供行内写入提示，且中英文齐全', () => {
    expect(SHELL_TEXT_ZH[SHELL_KEY.updated]).toBe('已更新')
    expect(SHELL_TEXT_ZH[SHELL_KEY.updateFailed]).toBe('更新失败')
    expect(SHELL_TEXT_EN[SHELL_KEY.updated]).toBe('Updated')
    expect(SHELL_TEXT_EN[SHELL_KEY.updateFailed]).toBe('Update failed')
  })
})

const REMOVED_BADGE_KEYS = [
  'settings.modelBadge.label',
  'settings.modelBadge.description',
  'settings.modelBadge.optionAlways',
  'settings.modelBadge.optionMainOnly',
  'settings.modelBadge.optionNever',
  'badgeCopyDone',
  'badgeCopyFailed',
] as const

type MutuallyAssignable<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false
const KEYS_ALIGNED_IN_TYPES: MutuallyAssignable<keyof typeof zh, keyof typeof en> = true

describe('ui-plus 已下线的模型徽章键（需求 2.2 / 3.1）', () => {
  it('KEY 常量不再持徽章键与复制播报键', () => {
    const values = Object.values(KEY) as readonly string[]
    for (const key of REMOVED_BADGE_KEYS) expect(values, `KEY 仍含 ${key}`).not.toContain(key)
    expect(values.filter((key) => /modelBadge|badgeCopy/i.test(key))).toEqual([])
  })

  it('zh / en 两侧都不含已删键', () => {
    for (const [lang, dict] of [
      ['zh', zh],
      ['en', en],
    ] as const) {
      const keys = Object.keys(dict)
      for (const key of REMOVED_BADGE_KEYS) expect(keys, `${lang} 仍含 ${key}`).not.toContain(key)
      expect(
        keys.filter((key) => /modelBadge|badgeCopy/i.test(key)),
        `${lang} 仍有徽章键`,
      ).toEqual([])
    }
  })

  it('中英文文案都不再出现模型徽章口径', () => {
    expect(Object.values(zh).join('\n')).not.toContain('模型徽章')
    expect(Object.values(en).join('\n')).not.toMatch(/model badge/i)
  })
})

describe('ui-plus 字典键集（zh / en 严格一致，无未翻译键名）', () => {
  it('zh 与 en 键集完全一致，且值不等于键名、不为空', () => {
    expect(KEYS_ALIGNED_IN_TYPES).toBe(true)
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
    for (const [key, value] of Object.entries(zh)) {
      expect(value, `zh.${key} 未翻译`).not.toBe(key)
      expect(value, `zh.${key} 为空`).not.toBe('')
    }
    for (const [key, value] of Object.entries(en)) {
      expect(value, `en.${key} 未翻译`).not.toBe(key)
      expect(value, `en.${key} 为空`).not.toBe('')
    }
  })

  it('思考等级段没有独立标签键（本票不因该段新增任何键）', () => {
    const keys = [...Object.keys(zh), ...Object.keys(en)]
    expect(keys.filter((key) => /effort|thinking/i.test(key))).toEqual([])
  })
})

const FIELD_COPY_KEYS = {
  enabledHint: 'settings.enabled.hint',
  enabledOffHint: 'settings.enabled.offHint',
  settingsResetDefault: 'settingsResetDefault',
  settingsInvalidValue: 'settingsInvalidValue',
} as const

const FIELD_COPY_MIRROR: Record<string, [string, string]> = {
  [FIELD_COPY_KEYS.enabledHint]: [
    '开启后修正侧栏展开态的几何与槽排布（logo 行、New Session 按钮、脚部动作槽）',
    'Fixes sidebar expanded-state geometry and slot layout (logo row, New Session button, footer action slot)',
  ],
  [FIELD_COPY_KEYS.enabledOffHint]: [
    '启用关闭时，本插件的工具未注册给模型；把启用字段打开并保存后恢复。',
    'While this is off, the plugin tools are not registered to the model; turn the enabled field on and save to restore them.',
  ],
  [FIELD_COPY_KEYS.settingsResetDefault]: ['恢复默认', 'Restore default'],
  [FIELD_COPY_KEYS.settingsInvalidValue]: ['取值不合法', 'Invalid value'],
}

describe('ui-plus 配置页字段文案四键（启用说明两态 + 行内动作两键）', () => {
  it('KEY 常量值面与四键字面量清单逐字一致', () => {
    expect(KEY.enabledHint).toBe(FIELD_COPY_KEYS.enabledHint)
    expect(KEY.enabledOffHint).toBe(FIELD_COPY_KEYS.enabledOffHint)
    expect(KEY.settingsResetDefault).toBe(FIELD_COPY_KEYS.settingsResetDefault)
    expect(KEY.settingsInvalidValue).toBe(FIELD_COPY_KEYS.settingsInvalidValue)
  })

  it('四键在 zh / en 两侧都存在，且文案逐字落盘（无未翻译键名）', () => {
    expect(Object.keys(FIELD_COPY_MIRROR)).toHaveLength(4)
    for (const [key, [zhText, enText]] of Object.entries(FIELD_COPY_MIRROR)) {
      expect(zh[key as keyof typeof zh], `zh.${key} 应存在`).toBe(zhText)
      expect(en[key as keyof typeof en], `en.${key} 应存在`).toBe(enText)
      expect(zhText, `zh.${key} 未翻译`).not.toBe(key)
      expect(enText, `en.${key} 未翻译`).not.toBe(key)
    }
  })

  it('复位文案逐字「恢复默认」（宿主词典原文，禁用「重置」类写法）', () => {
    expect(zh[KEY.settingsResetDefault]).toBe('恢复默认')
    expect(zh[KEY.settingsResetDefault]).not.toContain('重置')
    expect(en[KEY.settingsResetDefault]).toBe('Restore default')
  })

  it('假态说明同时点名后果与恢复动作（需求 3.1–3.3）', () => {
    const zhHint = zh[KEY.enabledOffHint]
    expect(zhHint, 'zh 假态说明缺「未注册给模型」的后果').toContain('未注册给模型')
    expect(zhHint, 'zh 假态说明缺「打开」动作').toContain('打开')
    expect(zhHint, 'zh 假态说明缺「保存」动作').toContain('保存')

    const enHint = en[KEY.enabledOffHint]
    expect(enHint, 'en 假态说明缺未注册的后果').toContain('not registered to the model')
    expect(enHint, 'en 假态说明缺打开动作').toContain('turn the enabled field on')
    expect(enHint, 'en 假态说明缺保存动作').toContain('save')
  })
})

describe('ui-plus 字典键集与 KEY 常量双向等集', () => {
  it('KEY 值集合、zh 键集、en 键集三向互等', () => {
    const keyValues = [...new Set(Object.values(KEY))].sort()
    expect(keyValues).toHaveLength(Object.keys(KEY).length)
    expect(keyValues).toEqual(Object.keys(zh).sort())
    expect(keyValues).toEqual(Object.keys(en).sort())
  })
})
