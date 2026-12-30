/** 配置模型 / 值面叶子：schema 在进程侧面，值面类型与 `eventKinds` 叶子在共用面；volatile 标记是设置页能否出现字段的开关（漏标 = 空表单），一律读 `Config.dict.<field>.meta.volatile`。 */
import { describe, it, expect } from 'vitest'
import { Config } from '../../../src/host/behaviors/config.ts'
import { CONFIG_DEFAULTS as defaultConfig } from '../../../src/shared/config.ts'
import { REPEAT_INTERVAL_MINUTES, configFieldOf } from '../../../src/shared/fields.ts'
import { parseQuietHours } from '../../../src/shared/quiet-hours.ts'
import { eventKinds } from '../../../src/shared/sound.ts'
import type { Config as ConfigVolatile, ConfigValues, EventRow } from '../../../src/shared/types/index.ts'

/** 九项字段全集，顺序即设置卡渲染顺序：音量 + 三类事件 + 五项提醒策略。 */
const FIELD_KEYS = [
  'volume',
  'completed',
  'question',
  'approval',
  'waitForBackground',
  'waitForSubagents',
  'repeatIntervalMinutes',
  'systemNotification',
  'quietHours',
] as const

/** 本次扩展的五项策略字段（等待后台任务 / 等待子 Agent / 重复间隔 / 系统提醒 / 静音时段）。 */
const POLICY_KEYS = [
  'waitForBackground',
  'waitForSubagents',
  'repeatIntervalMinutes',
  'systemNotification',
  'quietHours',
] as const

/** 三项顶层开关字段。 */
const SWITCH_KEYS = ['waitForBackground', 'waitForSubagents', 'systemNotification'] as const

interface VolatileLike<T> {
  get(): T
}
interface RowFace {
  enabled: VolatileLike<boolean>
}
interface ParsedFace {
  volume: VolatileLike<number>
  completed: RowFace
  question: RowFace
  approval: RowFace
  waitForBackground: VolatileLike<boolean>
  waitForSubagents: VolatileLike<boolean>
  repeatIntervalMinutes: VolatileLike<number>
  systemNotification: VolatileLike<boolean>
  quietHours: VolatileLike<string>
}

const parse = (raw: unknown): ParsedFace => (Config as unknown as (value: unknown) => ParsedFace)(raw)

/** 未声明键的透传面：schemastery 对未声明键不校验、按非严格浅合并原样带出，但它们不在 `Config.dict` 里、也没有 volatile 标记。 */
const passthrough = (row: object): Record<string, unknown> => row as unknown as Record<string, unknown>

/** 根 schema 的字段定义表（schemastery 的 `dict`）：刻意不经 `toJSON()`——它只序列化 `default` 等可传输字段，不携带 `meta.volatile`。 */
interface SchemaNode {
  meta?: { volatile?: boolean; default?: unknown }
  dict?: Record<string, SchemaNode>
}
const dict = (): Record<string, SchemaNode> => (Config as unknown as { dict: Record<string, SchemaNode> }).dict

describe('config schema（C-VAL v0.4.0）', () => {
  describe('C0 值面类型仍在共用面（client 三处 `import type` 同源）', () => {
    it('shared/config.ts 仍导出 Config / EventRow / ConfigValues：defaultConfig 可赋给严格值面', () => {
      // 类型层：这三条 `import type` 与 client 三处同源，编译通过即证明共用面未被迁空。
      const typed: ConfigValues = defaultConfig
      const row: EventRow = { enabled: true }
      const hostKeys: ReadonlyArray<keyof ConfigVolatile> = [...FIELD_KEYS]
      expect(Object.keys(typed)).toEqual([...hostKeys])
      expect(Object.keys(row)).toEqual(['enabled'])
    })
  })

  describe('C1 default values', () => {
    it('配置面九字段齐全：defaultConfig 与 schema 解析均恰为音量 + 三行事件 + 五项策略', () => {
      expect(Object.keys(defaultConfig)).toEqual([...FIELD_KEYS])
      expect(Object.keys(parse({}))).toEqual([...FIELD_KEYS])
    })

    it('volume defaults to 80', () => {
      expect(defaultConfig.volume).toBe(80)
    })

    it('三行默认恰为 { enabled: true }（行内无音色键，需求 2.1）', () => {
      for (const kind of eventKinds) {
        expect(defaultConfig[kind], kind).toEqual({ enabled: true })
      }
    })

    it('C4 九字段行级默认齐全：schema 解析不依赖 defaultConfig 的 base 层兜底', () => {
      const parsed = parse({})
      expect(parsed.volume.get()).toBe(80)
      for (const kind of eventKinds) {
        expect(parsed[kind].enabled.get()).toBe(true)
        expect(parsed[kind]).not.toHaveProperty('sound')
      }
      expect(parsed.waitForBackground.get()).toBe(true)
      expect(parsed.waitForSubagents.get()).toBe(true)
      expect(parsed.repeatIntervalMinutes.get()).toBe(10)
      expect(parsed.systemNotification.get()).toBe(true)
      expect(parsed.quietHours.get()).toBe('')
    })
  })

  describe('C1b volatile 设置面（dsh 0.1.7：可编辑字段必须带 volatile 标记）', () => {
    it('volume 是叶子 volatile（漏标 → 不进设置表单 → 设置页缺该项）', () => {
      expect(dict().volume?.meta?.volatile).toBe(true)
    })

    it('三行事件只剩 enabled 叶子且带 volatile（父行对象自身不标：volatile 不得套 volatile）', () => {
      for (const kind of eventKinds) {
        expect(dict()[kind]?.meta?.volatile, kind).toBeUndefined()
        expect(dict()[kind]?.dict?.enabled?.meta?.volatile, kind).toBe(true)
        expect(dict()[kind]?.dict?.sound, kind).toBeUndefined()
      }
    })

    it('五项策略字段各自是叶子 volatile（漏标 → 设置页缺该项）', () => {
      for (const key of POLICY_KEYS) {
        expect(dict()[key]?.meta?.volatile, key).toBe(true)
      }
    })

    it('显式值经 .get() 原样读出（volatile 包装不吞用户输入；行内未声明键不校验）', () => {
      const parsed = parse({ volume: 42, completed: { enabled: false, sound: 'chime' } })
      expect(parsed.volume.get()).toBe(42)
      expect(parsed.completed.enabled.get()).toBe(false)
      expect(dict().completed?.dict?.sound).toBeUndefined()
      expect(passthrough(parsed.completed).sound).toBe('chime')
    })

    it('schema default 与 defaultConfig 同源（防两处漂移；行内只有开关一个叶子）', () => {
      expect(dict().volume?.meta?.default).toBe(defaultConfig.volume)
      for (const kind of eventKinds) {
        expect(parse({})[kind].enabled.get()).toBe(defaultConfig[kind]?.enabled)
        expect(dict()[kind]?.dict?.enabled?.meta?.default, kind).toBe(defaultConfig[kind]?.enabled)
      }
      for (const key of POLICY_KEYS) {
        expect(dict()[key]?.meta?.default, key).toBe(defaultConfig[key])
      }
    })
  })

  describe('C2 schema runtime validation (entry: schema callable Config(data))', () => {
    it('volume 越界 150 / -1 抛错', () => {
      expect(() => parse({ volume: 150 })).toThrow()
      expect(() => parse({ volume: -1 })).toThrow()
    })

    it('volume 边界 0 / 100 通过并保留原值', () => {
      expect(parse({ volume: 0 }).volume.get()).toBe(0)
      expect(parse({ volume: 100 }).volume.get()).toBe(100)
    })

    it('未知键 sound（buzz）不抛：收窄后音色不再是 schema 键（需求 5.3）', () => {
      expect(() => parse({ completed: { sound: 'buzz' } })).not.toThrow()
      expect(passthrough(parse({ completed: { sound: 'buzz' } }).completed).sound).toBe('buzz')
      expect(dict().completed?.dict?.sound).toBeUndefined()
    })

    it('未知键 sound（chime）不被校验，行内默认 enabled 照旧补齐', () => {
      const parsed = parse({ completed: { sound: 'chime' } })
      expect(parsed.completed.enabled.get()).toBe(true)
      expect(passthrough(parsed.completed).sound).toBe('chime')
    })

    it("注册期安全：存量 sound='custom' 不抛（音色键不进 schema，插件可加载）", () => {
      const parsed = parse({ completed: { sound: 'custom' } })
      expect(() => parse({ completed: { sound: 'custom' } })).not.toThrow()
      expect(parsed.completed.enabled.get()).toBe(true)
      expect(dict().completed?.dict?.sound).toBeUndefined()
    })
  })

  describe('C3 叶子导出', () => {
    it('eventKinds has exactly 3 entries', () => {
      expect(eventKinds).toEqual(['completed', 'question', 'approval'])
    })
  })

  describe('C5 存量失败行（需求 4.3：忽略且不报错）', () => {
    it('带 failed 行的存量配置解析不报错，且该行不进 schema 面（被忽略）', () => {
      expect(() => parse({ failed: { enabled: false } })).not.toThrow()
      expect(dict().failed).toBeUndefined()
      expect(eventKinds as readonly string[]).not.toContain('failed')
      expect(Object.keys(defaultConfig)).not.toContain('failed')
      const parsed = parse({ failed: { enabled: false } })
      for (const kind of eventKinds) expect(parsed[kind].enabled.get(), kind).toBe(true)
      expect(parsed.volume.get()).toBe(80)
    })
  })
})

describe('C6 五项策略字段的 schema 值域（需求 7.2 / 7.3 / 7.4）', () => {
  it('三项开关接受布尔值并原样读出', () => {
    const parsed = parse({ waitForBackground: false, waitForSubagents: false, systemNotification: false })
    for (const key of SWITCH_KEYS) {
      expect(parsed[key].get(), key).toBe(false)
      expect(dict()[key]?.meta?.default, key).toBe(defaultConfig[key])
    }
  })

  it('三项开关拒绝非布尔值', () => {
    for (const key of SWITCH_KEYS) {
      expect(() => parse({ [key]: 'yes' }), key).toThrow()
      expect(() => parse({ [key]: 1 }), key).toThrow()
    }
  })

  it('重复间隔接受封闭枚举 0 / 5 / 10 / 15 / 30，与共享取值域同源', () => {
    expect([...REPEAT_INTERVAL_MINUTES]).toEqual([0, 5, 10, 15, 30])
    for (const value of REPEAT_INTERVAL_MINUTES) {
      expect(parse({ repeatIntervalMinutes: value }).repeatIntervalMinutes.get(), String(value)).toBe(value)
    }
  })

  it('重复间隔拒绝枚举外的取值（含越界数值与非同源数值）', () => {
    for (const value of [1, 7, 20, 60, -5]) {
      expect(() => parse({ repeatIntervalMinutes: value }), String(value)).toThrow()
    }
  })

  it('静音时段按原文存取：默认空串，显式多行文本原样读出', () => {
    expect(parse({}).quietHours.get()).toBe('')
    const text = '23:00-08:00\n12:00-13:30'
    expect(parse({ quietHours: text }).quietHours.get()).toBe(text)
  })

  it('静音时段拒绝非字符串', () => {
    expect(() => parse({ quietHours: 8 })).toThrow()
  })

  it('静音时段不做 schema 长度约束：超长原文原样存取，长度上限由共享解析器整段拒绝', () => {
    const tooLong = Array.from({ length: 120 }, () => '09:00-12:00').join('\n')
    const parsed = parse({ quietHours: tooLong })

    expect(parsed.quietHours.get()).toBe(tooLong)
    expect(parseQuietHours(parsed.quietHours.get())).toMatchObject({ ranges: [], overLength: true })
  })
})

describe('C7 旧配置可加载（需求 7.6）', () => {
  it('只含旧四键的存量配置：旧值原样保留，五项策略取默认值', () => {
    const parsed = parse({
      volume: 35,
      completed: { enabled: false },
      question: { enabled: true },
      approval: { enabled: false },
    })
    expect(parsed.volume.get()).toBe(35)
    expect(parsed.completed.enabled.get()).toBe(false)
    expect(parsed.question.enabled.get()).toBe(true)
    expect(parsed.approval.enabled.get()).toBe(false)
    expect(parsed.waitForBackground.get()).toBe(defaultConfig.waitForBackground)
    expect(parsed.waitForSubagents.get()).toBe(defaultConfig.waitForSubagents)
    expect(parsed.repeatIntervalMinutes.get()).toBe(defaultConfig.repeatIntervalMinutes)
    expect(parsed.systemNotification.get()).toBe(defaultConfig.systemNotification)
    expect(parsed.quietHours.get()).toBe(defaultConfig.quietHours)
  })

  it('空配置与旧四键配置解析结果在九项字段上一致（默认值不因增量键改变）', () => {
    const empty = parse({})
    const legacy = parse({
      volume: 80,
      completed: { enabled: true },
      question: { enabled: true },
      approval: { enabled: true },
    })
    expect(Object.keys(legacy)).toEqual(Object.keys(empty))
    expect(legacy.repeatIntervalMinutes.get()).toBe(empty.repeatIntervalMinutes.get())
    expect(legacy.quietHours.get()).toBe(empty.quietHours.get())
  })
})

describe('共用面音量字段表行', () => {
  it('volume 字段表行是滑块形态：0–100、默认 80、读数单位 %、无说明键', () => {
    const field = configFieldOf('volume')
    expect(field).toMatchObject({
      key: 'volume',
      shape: 'slider',
      min: 0,
      max: 100,
      defaultValue: 80,
      unit: '%',
      labelKey: 'volume',
    })
    expect(field).not.toHaveProperty('hintKey')
  })
})

describe('共用面单表的越界访问（内部错误路径）', () => {
  it('未登记的字段键取不到表行时抛出，不返回 undefined 让调用方继续', () => {
    expect(() => configFieldOf('not-a-field' as unknown as 'volume')).toThrow('未登记的配置字段：not-a-field')
  })
})
