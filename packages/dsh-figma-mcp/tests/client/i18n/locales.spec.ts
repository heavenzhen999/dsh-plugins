/**
 * client 文案字典用例：`NS` = `ENTRY_ID`；zh / en 两份表的键集与占位符集逐个相等，`KEY` 的每一枚键两侧都有词条，描述行状态句按键取词，失败句自包含下一步且提示块专用键已删除。
 *
 * @module dsh-figma-mcp/tests/client/i18n
 */
import { describe, expect, it } from 'vitest'
import { KEY, en, NS, zh, type FigmaMcpKey } from '../../../src/client/i18n/index.ts'
import { ENTRY_ID } from '../../../src/shared/config.ts'

function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort()
}

describe('client 文案字典', () => {
  it('NS = ENTRY_ID（= profile 条目 id）', () => {
    expect(NS).toBe(ENTRY_ID)
  })

  it('zh / en 键集一致', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
  })

  it('两份表的占位符集逐键一致', () => {
    for (const key of Object.keys(zh) as Array<keyof typeof zh>) {
      expect(placeholdersOf(en[key]), key).toEqual(placeholdersOf(zh[key]))
    }
  })

  it('KEY 声明的每一枚取词键在 zh / en 两侧都有词条', () => {
    for (const key of Object.values(KEY)) {
      expect(Object.hasOwn(zh, key), `zh:${key}`).toBe(true)
      expect(Object.hasOwn(en, key), `en:${key}`).toBe(true)
    }
  })

  it('描述行状态句按稿面取词：未测试、测试中与四档档位句均为完整句，旧徽章短键与旧提示键已移除', () => {
    const sentences: ReadonlyArray<FigmaMcpKey> = [
      KEY.statusUntested,
      KEY.statusTesting,
      KEY.statusReady,
      KEY.statusPluginDisconnected,
      KEY.statusDependencyMissing,
      KEY.statusNotMounted,
      KEY.statusNoSurface,
      KEY.statusUnknown,
    ]
    for (const key of sentences) {
      expect(zh[key], `zh:${key}`).toBeTruthy()
      expect(en[key], `en:${key}`).toBeTruthy()
    }
    expect(zh[KEY.statusUntested]).toBe('未测试：点「测试」检查本机桥与 Figma 插件是否在线。')
    expect(zh[KEY.statusTesting]).toBe('测试进行中，上一轮读数已清空。')
    expect(zh[KEY.statusReady]).toBe('已连接：Figma 插件在线，直接在会话里让模型读写画布。')
    expect(zh[KEY.statusPluginDisconnected]).toContain('在目标文件里运行 Figwright 插件')
    expect(zh[KEY.statusDependencyMissing]).toContain('先安装 @figwright/mcp')
    expect(zh[KEY.statusNotMounted]).toContain('首次调用工具或点「测试」后启动')
    expect(zh[KEY.statusNoSurface]).toContain('宿主没有返回桥状态')
    expect(en[KEY.statusNotMounted]).toContain('first tool call')
    for (const removed of [
      'settings.status.readySummary',
      'settings.status.testingSummary',
      'settings.status.connectingSummary',
      'settings.test.hint',
    ]) {
      expect(Object.values(KEY), `旧键 ${removed} 仍在 KEY 里`).not.toContain(removed)
    }
  })

  it('测试按钮只写动作词', () => {
    expect(zh[KEY.testButton]).toBe('测试')
    expect(en[KEY.testButton]).toBe('Test')
    expect(zh[KEY.testRunning]).toBe('测试中…')
  })

  it('enabled 字段的 label / hint 两键在 zh 与 en 各一份，hint 讲清开启注册、关闭移除', () => {
    const dicts: ReadonlyArray<readonly [string, Readonly<Record<FigmaMcpKey, string>>]> = [
      ['zh', zh],
      ['en', en],
    ]
    for (const [name, dict] of dicts) {
      expect(Object.hasOwn(dict, KEY.labelEnabled), `${name}:label`).toBe(true)
      expect(Object.hasOwn(dict, KEY.hintEnabled), `${name}:hint`).toBe(true)
      expect(dict[KEY.labelEnabled], `${name}:label`).toBeTruthy()
      expect(dict[KEY.hintEnabled], `${name}:hint`).toBeTruthy()
    }
    expect(zh[KEY.hintEnabled]).toBe('开启后把本包的工具注册给模型，关闭时从工具列表移除。')
    expect(en[KEY.hintEnabled]).toContain('registers')
    expect(en[KEY.hintEnabled]).toContain('model')
    expect(en[KEY.hintEnabled]).toContain('removes')
    expect(en[KEY.hintEnabled]).toContain('tool list')
  })

  it('假态说明键 hintEnabledOff 两侧各一份：讲清未注册给模型的后果与打开保存的恢复动作', () => {
    const dicts: ReadonlyArray<readonly [string, Readonly<Record<FigmaMcpKey, string>>]> = [
      ['zh', zh],
      ['en', en],
    ]
    for (const [name, dict] of dicts) {
      expect(Object.hasOwn(dict, KEY.hintEnabledOff), `${name}:offHint`).toBe(true)
      expect(dict[KEY.hintEnabledOff], `${name}:offHint`).toBeTruthy()
    }
    expect(zh[KEY.hintEnabledOff]).toContain('未注册给模型')
    expect(zh[KEY.hintEnabledOff]).toContain('打开启用字段并保存')
    expect(en[KEY.hintEnabledOff]).toContain('not registered with the model')
    expect(en[KEY.hintEnabledOff]).toContain('save to restore')
    expect(zh[KEY.hintEnabledOff], '假态与常态两句不得相同').not.toBe(zh[KEY.hintEnabled])
    expect(en[KEY.hintEnabledOff], '假态与常态两句不得相同').not.toBe(en[KEY.hintEnabled])
  })

  it('失败句自包含：两个占位符锁步、句内含失败原因与下一步、不引用已移除的使用前置', () => {
    expect(placeholdersOf(zh[KEY.testFail])).toEqual(['code', 'reason'])
    expect(placeholdersOf(en[KEY.testFail])).toEqual(['code', 'reason'])
    expect(zh[KEY.testFail]).toMatch(/^连接失败（\{code\}）：\{reason\}；/u)
    expect(zh[KEY.testFail]).toContain('Figma 桌面版')
    expect(zh[KEY.testFail]).toContain('Figwright 插件')
    expect(zh[KEY.testFail]).toContain('再点一次「测试」')
    expect(zh[KEY.testFail]).not.toContain('使用前置')
    expect(en[KEY.testFail]).toMatch(/^Failed \(\{code\}\): \{reason\}\./u)
    expect(en[KEY.testFail]).toContain('Figma desktop')
    expect(en[KEY.testFail]).toContain('Figwright plugin')
    expect(en[KEY.testFail]).toContain('click Test again')
    expect(en[KEY.testFail]).not.toMatch(/before you start/iu)
  })

  it('使用前置提示块的专用键已从 KEY、zh、en 三处删除', () => {
    const removed = [
      'settings.guide.title',
      'settings.guide.desktop',
      'settings.guide.import',
      'settings.guide.release',
      'settings.guide.port',
    ]
    const dicts: ReadonlyArray<readonly [string, Readonly<Record<string, string>>]> = [
      ['zh', zh],
      ['en', en],
    ]
    for (const key of removed) {
      expect(Object.values(KEY), `KEY:${key}`).not.toContain(key)
      for (const [name, dict] of dicts) {
        expect(Object.hasOwn(dict, key), `${name}:${key}`).toBe(false)
        expect(
          Object.keys(dict).filter((entry) => entry.startsWith('settings.guide.')),
          name,
        ).toEqual([])
      }
    }
  })
})
