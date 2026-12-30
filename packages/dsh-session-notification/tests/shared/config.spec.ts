/** 共用面配置模型：默认值、值面类型与字段单表共同覆盖 9 个字段（音量 + 三类事件 + 五项提醒策略）。 */
import { describe, expect, it } from 'vitest'
import { CONFIG_DEFAULTS } from '../../src/shared/config.ts'
import { CONFIG_FIELD_TABLE, REPEAT_INTERVAL_MINUTES, configFieldOf } from '../../src/shared/fields.ts'
import type { Config, ConfigValues } from '../../src/shared/types/index.ts'

/** 字段全集：音量 + 三类事件 + 五项策略，顺序即设置卡渲染顺序。 */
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

/** 新增策略字段（顺序同设置卡）。 */
const POLICY_KEYS = [
  'waitForBackground',
  'waitForSubagents',
  'repeatIntervalMinutes',
  'systemNotification',
  'quietHours',
] as const

const SWITCH_KEYS = ['waitForBackground', 'waitForSubagents', 'systemNotification'] as const

describe('共用面配置默认值', () => {
  it('恰好覆盖 9 个字段，顺序为音量 + 三类事件 + 五项策略', () => {
    expect(Object.keys(CONFIG_DEFAULTS)).toEqual([...FIELD_KEYS])
  })

  it('既有音量与三类事件默认值不变（80 / 三行 enabled）', () => {
    expect(CONFIG_DEFAULTS.volume).toBe(80)
    expect(CONFIG_DEFAULTS.completed).toEqual({ enabled: true })
    expect(CONFIG_DEFAULTS.question).toEqual({ enabled: true })
    expect(CONFIG_DEFAULTS.approval).toEqual({ enabled: true })
  })

  it('五项新增默认值：两个等待开关与系统提醒开启、重复间隔 10 分钟、静音时段为空', () => {
    expect(CONFIG_DEFAULTS.waitForBackground).toBe(true)
    expect(CONFIG_DEFAULTS.waitForSubagents).toBe(true)
    expect(CONFIG_DEFAULTS.repeatIntervalMinutes).toBe(10)
    expect(CONFIG_DEFAULTS.systemNotification).toBe(true)
    expect(CONFIG_DEFAULTS.quietHours).toBe('')
  })

  it('重复间隔取值域恰为 0 / 5 / 10 / 15 / 30，默认值落在取值域内', () => {
    expect([...REPEAT_INTERVAL_MINUTES]).toEqual([0, 5, 10, 15, 30])
    expect(REPEAT_INTERVAL_MINUTES).toContain(CONFIG_DEFAULTS.repeatIntervalMinutes)
  })
})

describe('旧键兼容', () => {
  it('只含旧四键的存量配置可并入值面：旧值原样保留，新键由默认值补齐', () => {
    const legacy = {
      volume: 35,
      completed: { enabled: false },
      question: { enabled: true },
      approval: { enabled: false },
    }
    const values: ConfigValues = { ...CONFIG_DEFAULTS, ...legacy }
    expect(values.volume).toBe(35)
    expect(values.completed).toEqual({ enabled: false })
    expect(values.question).toEqual({ enabled: true })
    expect(values.approval).toEqual({ enabled: false })
    expect(values.waitForBackground).toBe(true)
    expect(values.waitForSubagents).toBe(true)
    expect(values.repeatIntervalMinutes).toBe(10)
    expect(values.systemNotification).toBe(true)
    expect(values.quietHours).toBe('')
  })

  it('Host 值面给九项字段（含 newly-added 五项）声明 Volatile 读取面', () => {
    const shape: Config = {
      volume: { get: () => 80 },
      completed: { enabled: { get: () => true } },
      question: { enabled: { get: () => true } },
      approval: { enabled: { get: () => true } },
      waitForBackground: { get: () => true },
      waitForSubagents: { get: () => true },
      repeatIntervalMinutes: { get: () => 10 },
      systemNotification: { get: () => true },
      quietHours: { get: () => '' },
    }
    expect(Object.keys(shape)).toEqual([...FIELD_KEYS])
    expect(shape.quietHours.get()).toBe('')
  })
})

describe('字段单表', () => {
  it('表覆盖 9 个字段且顺序即渲染顺序，无重复键', () => {
    expect(CONFIG_FIELD_TABLE.map((field) => field.key)).toEqual([...FIELD_KEYS])
    expect(new Set(CONFIG_FIELD_TABLE.map((field) => field.key)).size).toBe(FIELD_KEYS.length)
  })

  it('五项策略字段的形态与默认值指向 CONFIG_DEFAULTS', () => {
    for (const key of SWITCH_KEYS) {
      expect(configFieldOf(key), key).toMatchObject({
        key,
        shape: 'boolean',
        defaultValue: CONFIG_DEFAULTS[key],
        labelKey: key,
      })
    }
    expect(configFieldOf('quietHours')).toMatchObject({
      key: 'quietHours',
      shape: 'text',
      defaultValue: CONFIG_DEFAULTS.quietHours,
      labelKey: 'quietHours',
    })
  })

  it('重复间隔是枚举下拉：五个选项、默认 10 分钟、选项文本走字典键', () => {
    const field = configFieldOf('repeatIntervalMinutes')
    expect(field).toMatchObject({
      key: 'repeatIntervalMinutes',
      shape: 'select',
      defaultValue: 10,
      labelKey: 'repeatIntervalMinutes',
    })
    expect(field.options.map((option) => option.value)).toEqual([...REPEAT_INTERVAL_MINUTES])
    expect(field.options.map((option) => option.labelKey)).toEqual([
      'repeatIntervalOff',
      'repeatInterval5',
      'repeatInterval10',
      'repeatInterval15',
      'repeatInterval30',
    ])
  })

  it('新增字段的文案位只有字典键，不出现成品文案', () => {
    const policyFields = CONFIG_FIELD_TABLE.filter((field) => (POLICY_KEYS as readonly string[]).includes(field.key))
    expect(policyFields.map((field) => field.key)).toEqual([...POLICY_KEYS])
    for (const field of policyFields) {
      expect(field.labelKey, field.key).toMatch(/^[a-z][A-Za-z0-9]*$/)
      expect(field.labelKey, field.key).not.toMatch(/[\u4e00-\u9fff]/u)
    }
  })
})
