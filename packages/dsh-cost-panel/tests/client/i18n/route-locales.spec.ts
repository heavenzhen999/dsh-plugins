/**
 * 额度路由与限制模式文案键：`KEY` 里 `route*` / `limitMode*` 前缀的键集合与清单逐条相等（无自造键）、每条 zh 措辞逐字一致、模板占位符单独钉。
 *
 * @module dsh-cost-panel/tests/client/i18n/route-locales
 */
import { describe, expect, it } from 'vitest'
import { KEY, en, zh } from '../../../src/client/i18n/index.ts'

const DESIGN_KEYS: ReadonlyArray<{ readonly name: keyof typeof KEY; readonly wording: string }> = [
  { name: 'routeTitle', wording: '额度路由' },
  { name: 'routeCardMeta', wording: '当前：{tier}' },
  { name: 'routeCardDesc', wording: '按顺序取第一条可用' },
  { name: 'routeAdd', wording: '新增条目' },
  { name: 'routeEmpty', wording: '尚无路由条目' },
  { name: 'routePickInstance', wording: '选择实例' },
  { name: 'routePickModel', wording: '选择模型' },
  { name: 'routePickEffort', wording: '思考等级' },
  { name: 'routeEffortDefault', wording: '默认（不指定）' },
  { name: 'routePickWindow', wording: '适用时段' },
  { name: 'routeWindowOffPeak', wording: '仅闲时' },
  { name: 'routeWindowPeak', wording: '仅忙时' },
  { name: 'routeWindowBoth', wording: '两者皆可' },
  { name: 'routeRecommended', wording: '推荐' },
  { name: 'routeSkipThreshold', wording: '达到阈值' },
  { name: 'routeSkipUnavailable', wording: '额度不可用' },
  { name: 'routeSkipStatusMissing', wording: '额度状态缺失' },
  { name: 'routeSkipOutOfWindow', wording: '不在适用时段' },
  { name: 'routeSkipBroken', wording: '实例已损坏' },
  { name: 'routeSkipLowerPriority', wording: '可用但优先级低' },
  { name: 'routeTierPeak', wording: '忙时' },
  { name: 'routeTierOffPeak', wording: '闲时' },
  { name: 'routeTierFlat', wording: '通用' },
  { name: 'routeNoModels', wording: '该实例没有可用模型' },
  { name: 'limitModeLabel', wording: '限制模式' },
  { name: 'limitModeThreshold', wording: '阈值限制' },
  { name: 'limitModeUnavailable', wording: '不可用限制' },
]

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] as string).sort()
}

const OWNED_KEY_NAMES: readonly string[] = Object.keys(KEY).filter((name) => /^(route|limitMode)/.test(name))

describe('route-locales · R1 键集合与设计清单逐条相等', () => {
  it('无多余键：KEY 里 route*/limitMode* 前缀的键集合恰好等于清单', () => {
    expect([...OWNED_KEY_NAMES].sort()).toEqual(DESIGN_KEYS.map((entry) => entry.name).sort())
  })
})

describe('route-locales · R2 中文措辞逐字一致', () => {
  it('zh 值逐条等于清单措辞（含全角冒号与占位符）', () => {
    for (const { name, wording } of DESIGN_KEYS) {
      expect(zh[KEY[name]], `zh[${name}] 与设计清单不一致`).toBe(wording)
    }
  })
})

describe('route-locales · R3 英文为真翻译', () => {
  it('routeCardMeta 的 {tier} 模板在两侧都保留（卡头插值靠它）', () => {
    expect(placeholders(zh[KEY.routeCardMeta])).toEqual(['tier'])
    expect(placeholders(en[KEY.routeCardMeta])).toEqual(['tier'])
  })
})
