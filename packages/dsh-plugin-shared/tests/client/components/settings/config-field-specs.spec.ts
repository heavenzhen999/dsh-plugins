import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  defaultValuesOf,
  fieldPathOf,
  hostFieldSpecsOf,
  isAtDefault,
  isDraftAtDefault,
  parseDraft,
  toHostFieldSpec,
  type ConfigFieldSpec,
  type EditableConfigFieldSpec,
} from '../../../../src/client/components/settings/config-field-specs.ts'

const SPECS: readonly ConfigFieldSpec[] = [
  { kind: 'boolean', field: 'enabled', labelKey: 'settings.enabled', defaultValue: true },
  {
    kind: 'select',
    field: 'mode',
    labelKey: 'settings.mode',
    options: [
      { value: 'first', labelKey: 'settings.modeFirst' },
      { value: 'second', labelKey: 'settings.modeSecond' },
    ],
    defaultValue: 'first',
  },
  { kind: 'text', field: 'name', labelKey: 'settings.name', defaultValue: '' },
  { kind: 'number', field: 'interval', labelKey: 'settings.interval', defaultValue: 30, min: 5, max: 300 },
  { kind: 'multiline', field: 'rawConfig', labelKey: 'settings.rawConfig', defaultValue: '' },
  { kind: 'readonly', field: 'version', labelKey: 'settings.version' },
  { kind: 'group', field: 'legacy', labelKey: 'settings.advanced' },
  {
    kind: 'number',
    field: 'threshold',
    labelKey: 'settings.threshold',
    defaultValue: 80,
    min: 0,
    max: 100,
    disabledReasonKey: 'thresholdLocked',
  },
]

const EDITABLE_FIELDS: readonly string[] = ['enabled', 'mode', 'name', 'interval', 'rawConfig', 'threshold']

const BOOLEAN = SPECS[0] as EditableConfigFieldSpec
const SELECT = SPECS[1] as EditableConfigFieldSpec
const TEXT = SPECS[2] as EditableConfigFieldSpec
const INTERVAL = SPECS[3] as EditableConfigFieldSpec
const MULTILINE = SPECS[4] as EditableConfigFieldSpec
const THRESHOLD = SPECS[7] as EditableConfigFieldSpec

/** 不设上下界的数字字段：判「字面量口径」时不能靠 min / max 混过去。 */
const UNBOUNDED_NUMBER: EditableConfigFieldSpec = {
  kind: 'number',
  field: 'offset',
  labelKey: 'settings.offset',
  defaultValue: 0,
}

function parse(spec: EditableConfigFieldSpec, text: string): ReturnType<ReturnType<typeof toHostFieldSpec>['parse']> {
  return toHostFieldSpec(spec).parse(text)
}

describe('config-field-specs · 形态与宿主转换表', () => {
  it('八形态可构造：只有六种（含滑块）可编辑形态进宿主转换表，只读展示与分组标题不进', () => {
    const hostSpecs = hostFieldSpecsOf(SPECS)
    expect(hostSpecs.map((spec) => spec.field)).toEqual(EDITABLE_FIELDS)
  })

  it('不可用态是叠加态：带原因的数字字段仍在转换表里（不因此被跳过）', () => {
    expect(hostFieldSpecsOf(SPECS).map((spec) => spec.field)).toContain('threshold')
    expect(parse(THRESHOLD, '50')).toEqual({ kind: 'set', value: 50 })
  })
})

describe('isAtDefault · 默认值比较', () => {
  it('默认态为真', () => {
    expect(isAtDefault(BOOLEAN, true)).toBe(true)
    expect(isAtDefault(INTERVAL, 30)).toBe(true)
    expect(isAtDefault(SELECT, 'first')).toBe(true)
    expect(isAtDefault(TEXT, '')).toBe(true)
  })

  it('偏离态为假', () => {
    expect(isAtDefault(BOOLEAN, false)).toBe(false)
    expect(isAtDefault(INTERVAL, 31)).toBe(false)
    expect(isAtDefault(SELECT, 'second')).toBe(false)
    expect(isAtDefault(TEXT, 'x')).toBe(false)
  })

  it('undefined 视同默认值', () => {
    expect(isAtDefault(BOOLEAN, undefined)).toBe(true)
    expect(isAtDefault(INTERVAL, undefined)).toBe(true)
    expect(isAtDefault(SELECT, undefined)).toBe(true)
  })

  it('按值判而不是按真值判：默认值 false / 0 也算默认态', () => {
    const falseDefault: EditableConfigFieldSpec = {
      kind: 'boolean',
      field: 'mirror',
      labelKey: 'settings.mirror',
      defaultValue: false,
    }
    const zeroDefault: EditableConfigFieldSpec = {
      kind: 'number',
      field: 'offset',
      labelKey: 'settings.offset',
      defaultValue: 0,
    }
    expect(isAtDefault(falseDefault, false)).toBe(true)
    expect(isAtDefault(zeroDefault, 0)).toBe(true)
    expect(isAtDefault(falseDefault, true)).toBe(false)
    expect(isAtDefault(zeroDefault, 1)).toBe(false)
  })
})

describe('isDraftAtDefault · 复位按钮的草稿判据', () => {
  it('草稿按解析后的值比较：等于默认值即默认态（前后空白不影响）', () => {
    expect(isDraftAtDefault(INTERVAL, '30')).toBe(true)
    expect(isDraftAtDefault(INTERVAL, '  30  ')).toBe(true)
    expect(isDraftAtDefault(BOOLEAN, 'true')).toBe(true)
    expect(isDraftAtDefault(SELECT, 'first')).toBe(true)
    expect(isDraftAtDefault(TEXT, '')).toBe(true)
  })

  it('偏离默认值的草稿不是默认态', () => {
    expect(isDraftAtDefault(INTERVAL, '31')).toBe(false)
    expect(isDraftAtDefault(BOOLEAN, 'false')).toBe(false)
    expect(isDraftAtDefault(SELECT, 'second')).toBe(false)
    expect(isDraftAtDefault(TEXT, 'x')).toBe(false)
  })

  it('空草稿按清除记：字段回落默认值，属默认态', () => {
    expect(isDraftAtDefault(INTERVAL, '')).toBe(true)
    expect(isDraftAtDefault(INTERVAL, '   ')).toBe(true)
    expect(isDraftAtDefault(SELECT, '')).toBe(true)
  })

  it('越界 / 无法解析的草稿不是默认态：按钮保持可点，用户可据此跳出非法输入', () => {
    expect(isDraftAtDefault(INTERVAL, '4')).toBe(false)
    expect(isDraftAtDefault(INTERVAL, '301')).toBe(false)
    expect(isDraftAtDefault(INTERVAL, 'abc')).toBe(false)
    expect(isDraftAtDefault(SELECT, 'third')).toBe(false)
  })
})

const SLIDER: EditableConfigFieldSpec = {
  kind: 'slider',
  field: 'volume',
  labelKey: 'settings.volume',
  defaultValue: 80,
  min: 0,
  max: 100,
  unit: '%',
}

const ZERO_SLIDER: EditableConfigFieldSpec = {
  kind: 'slider',
  field: 'volume',
  labelKey: 'settings.volume',
  defaultValue: 0,
  min: 0,
  max: 100,
}

describe('slider · 滑块规格、宿主转换与默认值比较', () => {
  it('滑块规格可被字段表与宿主转换消费：进转换表与默认值表，值域 / 后缀来自同一处声明', () => {
    expect(hostFieldSpecsOf([SLIDER]).map((spec) => spec.field)).toEqual(['volume'])
    expect(defaultValuesOf([SLIDER])).toEqual({ volume: 80 })
    expectTypeOf<Extract<ConfigFieldSpec, { kind: 'slider' }>['min']>().toEqualTypeOf<number>()
    expectTypeOf<Extract<ConfigFieldSpec, { kind: 'slider' }>['max']>().toEqualTypeOf<number>()
    expectTypeOf<Extract<ConfigFieldSpec, { kind: 'slider' }>['unit']>().toEqualTypeOf<string | undefined>()
  })

  it('草稿解析按数值边界处理：上下界可收，越界 / 非数值 / 非有限值不收', () => {
    expect(parse(SLIDER, '0')).toEqual({ kind: 'set', value: 0 })
    expect(parse(SLIDER, '100')).toEqual({ kind: 'set', value: 100 })
    expect(parse(SLIDER, ' 80 ')).toEqual({ kind: 'set', value: 80 })
    expect(parse(SLIDER, '-1')).toBeUndefined()
    expect(parse(SLIDER, '101')).toBeUndefined()
    expect(parse(SLIDER, 'abc')).toBeUndefined()
    expect(parse(SLIDER, 'Infinity')).toBeUndefined()
    expect(parse(SLIDER, 'NaN')).toBeUndefined()
  })

  it('空草稿按清除记（与其余可编辑形态同口径）', () => {
    expect(parse(SLIDER, '')).toEqual({ kind: 'clear' })
    expect(parse(SLIDER, '   ')).toEqual({ kind: 'clear' })
  })

  it('format 与宿主字段转换一致：数字按文本，缺失值按空草稿', () => {
    expect(toHostFieldSpec(SLIDER).format(80)).toBe('80')
    expect(toHostFieldSpec(SLIDER).format(0)).toBe('0')
    expect(toHostFieldSpec(SLIDER).format(undefined)).toBe('')
    expect(toHostFieldSpec(SLIDER).format(null)).toBe('')
  })

  it('默认值比较按值：默认态为真、偏离态为假、undefined 视同默认，默认值 0 同样成立', () => {
    expect(isAtDefault(SLIDER, 80)).toBe(true)
    expect(isAtDefault(SLIDER, 81)).toBe(false)
    expect(isAtDefault(SLIDER, 0)).toBe(false)
    expect(isAtDefault(SLIDER, undefined)).toBe(true)
    expect(isAtDefault(ZERO_SLIDER, 0)).toBe(true)
    expect(isAtDefault(ZERO_SLIDER, 1)).toBe(false)
  })

  it('草稿默认判据：解析后等于默认值为真，空草稿为真，偏离 / 越界草稿为假', () => {
    expect(isDraftAtDefault(SLIDER, '80')).toBe(true)
    expect(isDraftAtDefault(SLIDER, ' 80 ')).toBe(true)
    expect(isDraftAtDefault(SLIDER, '81')).toBe(false)
    expect(isDraftAtDefault(SLIDER, '')).toBe(true)
    expect(isDraftAtDefault(SLIDER, '101')).toBe(false)
    expect(isDraftAtDefault(SLIDER, 'abc')).toBe(false)
  })
})

describe('toHostFieldSpec · 非法与越界取值不进草稿', () => {
  it('数字：越界（低于 min、高于 max）返回 undefined', () => {
    expect(parse(INTERVAL, '4')).toBeUndefined()
    expect(parse(INTERVAL, '301')).toBeUndefined()
  })

  it('数字：上下界本身可接受', () => {
    expect(parse(INTERVAL, '5')).toEqual({ kind: 'set', value: 5 })
    expect(parse(INTERVAL, '300')).toEqual({ kind: 'set', value: 300 })
  })

  it('数字：非有限值返回 undefined', () => {
    expect(parse(INTERVAL, 'abc')).toBeUndefined()
    expect(parse(INTERVAL, 'Infinity')).toBeUndefined()
    expect(parse(INTERVAL, 'NaN')).toBeUndefined()
  })

  it('布尔只收 true / false', () => {
    expect(parse(BOOLEAN, 'true')).toEqual({ kind: 'set', value: true })
    expect(parse(BOOLEAN, 'false')).toEqual({ kind: 'set', value: false })
    expect(parse(BOOLEAN, '1')).toBeUndefined()
    expect(parse(BOOLEAN, 'TRUE')).toBeUndefined()
  })

  it('下拉只收已登记枚举值', () => {
    expect(parse(SELECT, 'second')).toEqual({ kind: 'set', value: 'second' })
    expect(parse(SELECT, 'third')).toBeUndefined()
  })

  it('单行文本与多行文本收任意内容（首尾空白口径见 trim 组）', () => {
    expect(parse(TEXT, '任意 文本')).toEqual({ kind: 'set', value: '任意 文本' })
    expect(parse(MULTILINE, '{"a":1}')).toEqual({ kind: 'set', value: '{"a":1}' })
  })

  it('空草稿按清除记：六种（含滑块）可编辑形态一致', () => {
    for (const spec of [BOOLEAN, SELECT, TEXT, INTERVAL, MULTILINE]) {
      expect(parse(spec, '')).toEqual({ kind: 'clear' })
    }
  })

  it('format 把缺失值渲染成空草稿，其余按文本', () => {
    const format = toHostFieldSpec(INTERVAL).format
    expect(format(undefined)).toBe('')
    expect(format(null)).toBe('')
    expect(format(30)).toBe('30')
    expect(toHostFieldSpec(BOOLEAN).format(true)).toBe('true')
  })
})

describe('解析面 · trim 口径与宿主判空对齐', () => {
  it('数字：纯空白草稿按清除记，不落成 0', () => {
    expect(parse(UNBOUNDED_NUMBER, '   ')).toEqual({ kind: 'clear' })
    expect(parse(UNBOUNDED_NUMBER, '\t\n ')).toEqual({ kind: 'clear' })
    expect(parse(INTERVAL, '   ')).toEqual({ kind: 'clear' })
  })

  it('文本：纯空白草稿按清除记，不把空白写进配置', () => {
    expect(parse(TEXT, '   ')).toEqual({ kind: 'clear' })
    expect(parse(TEXT, '\n\t ')).toEqual({ kind: 'clear' })
  })

  it('多行：整段纯空白按清除记（判空用 trim 结果）', () => {
    expect(parse(MULTILINE, ' \n\n ')).toEqual({ kind: 'clear' })
  })

  it('单行文本：前后空白在写入前去掉，行内空白原样保留', () => {
    expect(parse(TEXT, '  hello  ')).toEqual({ kind: 'set', value: 'hello' })
    expect(parse(TEXT, '任意 文本')).toEqual({ kind: 'set', value: '任意 文本' })
  })

  it('多行：首尾空白不做剪裁，原文照存', () => {
    expect(parse(MULTILINE, '  x\ny  ')).toEqual({ kind: 'set', value: '  x\ny  ' })
    expect(parse(MULTILINE, '\n  {"a": 1}\n')).toEqual({ kind: 'set', value: '\n  {"a": 1}\n' })
  })

  it('数字：前后空白不影响十进制解析', () => {
    expect(parse(INTERVAL, ' 42 ')).toEqual({ kind: 'set', value: 42 })
  })
})

describe('解析面 · 数字只收十进制字面量', () => {
  it('0x / 0b / 0o 前缀不进草稿', () => {
    expect(parse(UNBOUNDED_NUMBER, '0x10')).toBeUndefined()
    expect(parse(UNBOUNDED_NUMBER, '0b10')).toBeUndefined()
    expect(parse(UNBOUNDED_NUMBER, '0o10')).toBeUndefined()
  })

  it('指数写法不进草稿', () => {
    expect(parse(UNBOUNDED_NUMBER, '1e3')).toBeUndefined()
    expect(parse(UNBOUNDED_NUMBER, '1E3')).toBeUndefined()
    expect(parse(UNBOUNDED_NUMBER, '1e+3')).toBeUndefined()
  })

  it('十进制整数、小数与负号照收', () => {
    expect(parse(UNBOUNDED_NUMBER, '42')).toEqual({ kind: 'set', value: 42 })
    expect(parse(UNBOUNDED_NUMBER, '-5')).toEqual({ kind: 'set', value: -5 })
    expect(parse(UNBOUNDED_NUMBER, '5.5')).toEqual({ kind: 'set', value: 5.5 })
    expect(parse(UNBOUNDED_NUMBER, ' 0.5 ')).toEqual({ kind: 'set', value: 0.5 })
  })
})

describe('文字面 · 一律按取词键携带', () => {
  it('下拉项同样按取词键携带（`options[].labelKey`）', () => {
    expectTypeOf<Extract<ConfigFieldSpec, { kind: 'select' }>['options'][number]>().toHaveProperty('labelKey')
  })
})

describe('path · 深路径缺省与显式', () => {
  it('缺省取 `[field]`：既有浅路径项不受影响', () => {
    expect(fieldPathOf(TEXT)).toEqual(['name'])
    expect(fieldPathOf(INTERVAL)).toEqual(['interval'])
  })

  it('显式 `path` 原样返回（多段深路径）', () => {
    const nested: EditableConfigFieldSpec = {
      kind: 'boolean',
      field: 'completed',
      path: ['completed', 'enabled'] as const,
      labelKey: 'settings.completed',
      defaultValue: true,
    }
    expect(fieldPathOf(nested)).toEqual(['completed', 'enabled'])
  })

  it('首段相同、`field` 不同的两条深路径各出自己的全段（不被并成一条）', () => {
    const sameRoot: readonly EditableConfigFieldSpec[] = [
      {
        kind: 'boolean',
        field: 'completedEnabled',
        path: ['completed', 'enabled'],
        labelKey: 'settings.completedEnabled',
        defaultValue: true,
      },
      {
        kind: 'boolean',
        field: 'completedNotify',
        path: ['completed', 'notify'],
        labelKey: 'settings.completedNotify',
        defaultValue: false,
      },
    ]
    expect(sameRoot.map((spec) => fieldPathOf(spec))).toEqual([
      ['completed', 'enabled'],
      ['completed', 'notify'],
    ])
  })

  it('宿主转换表仍按单段 `field` 登记：深路径由投影层展开，不进转换表', () => {
    const nested: EditableConfigFieldSpec = {
      kind: 'boolean',
      field: 'completed',
      path: ['completed', 'enabled'] as const,
      labelKey: 'settings.completed',
      defaultValue: true,
    }
    expect(hostFieldSpecsOf([nested]).map((spec) => spec.field)).toEqual(['completed'])
  })
})

describe('非法字段规格（运行期形态越出类型声明）', () => {
  it('把只读展示当成可编辑规格解析时返回 undefined，不编造写入计划', () => {
    const bogus = { kind: 'readonly', field: 'ro', labelKey: 'ro' } as unknown as EditableConfigFieldSpec
    expect(parseDraft(bogus, 'anything')).toBeUndefined()
  })
})
