/** 静音时段共享模块：每行解析/序列化、格式与相等校验、文本长度上限、本地时间命中判定。 */
import { describe, expect, it } from 'vitest'
import {
  MAX_QUIET_HOURS_TEXT_LENGTH,
  isQuietAt,
  isValidQuietRange,
  parseQuietHours,
  serializeQuietHours,
} from '../../src/shared/quiet-hours.ts'

/** 用本地时间构造判定时刻，避免测试依赖运行时区。 */
function at(hour: number, minute: number): Date {
  return new Date(2026, 0, 5, hour, minute, 0, 0)
}

describe('parseQuietHours', () => {
  it('忽略空行并解析多组时段', () => {
    const parsed = parseQuietHours('09:00-12:00\n\n13:30-14:00')

    expect(parsed.ranges).toEqual([
      { start: '09:00', end: '12:00' },
      { start: '13:30', end: '14:00' },
    ])
    expect(parsed.invalid).toEqual([])
  })

  it('去掉每行首尾空白', () => {
    const parsed = parseQuietHours('  23:00-08:00  ')

    expect(parsed.ranges).toEqual([{ start: '23:00', end: '08:00' }])
  })

  it('格式非法的行进 invalid 且不进入 ranges', () => {
    const parsed = parseQuietHours('9:00-12:00\n25:00-26:00\nabc\n09:00~12:00')

    expect(parsed.ranges).toEqual([])
    expect(parsed.invalid).toEqual([
      { line: '9:00-12:00', reason: 'format' },
      { line: '25:00-26:00', reason: 'format' },
      { line: 'abc', reason: 'format' },
      { line: '09:00~12:00', reason: 'format' },
    ])
  })

  it('开始与结束相同时标为 equal 非法', () => {
    const parsed = parseQuietHours('08:00-08:00')

    expect(parsed.ranges).toEqual([])
    expect(parsed.invalid).toEqual([{ line: '08:00-08:00', reason: 'equal' }])
  })

  it('空文本解析出空列表', () => {
    expect(parseQuietHours('')).toEqual({ ranges: [], invalid: [], overLength: false })
  })
})

describe('静音时段文本长度上限', () => {
  /** 一段合法时段行，用来拼出恰好达到上限与超过上限的文本。 */
  const VALID_LINE = '09:00-12:00'

  it('上限常量为 1024，恰好等长的文本照常解析', () => {
    const padded = `${VALID_LINE}${' '.repeat(MAX_QUIET_HOURS_TEXT_LENGTH - VALID_LINE.length)}`

    expect(MAX_QUIET_HOURS_TEXT_LENGTH).toBe(1024)
    expect(padded).toHaveLength(MAX_QUIET_HOURS_TEXT_LENGTH)
    expect(parseQuietHours(padded)).toEqual({
      ranges: [{ start: '09:00', end: '12:00' }],
      invalid: [],
      overLength: false,
    })
  })

  it('超长文本整段拒绝：ranges 为空、overLength 为真、登记 length 非法条目', () => {
    const tooLong = Array.from({ length: 100 }, () => VALID_LINE).join('\n')

    expect(tooLong.length).toBeGreaterThan(MAX_QUIET_HOURS_TEXT_LENGTH)
    expect(parseQuietHours(tooLong)).toEqual({
      ranges: [],
      invalid: [{ line: tooLong, reason: 'length' }],
      overLength: true,
    })
  })
})

describe('serializeQuietHours', () => {
  it('以换行拼接每组时段', () => {
    const text = serializeQuietHours([
      { start: '09:00', end: '12:00' },
      { start: '23:00', end: '08:00' },
    ])

    expect(text).toBe('09:00-12:00\n23:00-08:00')
  })

  it('空列表序列化为空字符串', () => {
    expect(serializeQuietHours([])).toBe('')
  })

  it('与解析互为逆运算', () => {
    const text = '09:00-12:00\n23:00-08:00'

    expect(serializeQuietHours(parseQuietHours(text).ranges)).toBe(text)
  })
})

describe('isValidQuietRange', () => {
  it('格式正确且起止不同为合法', () => {
    expect(isValidQuietRange({ start: '07:05', end: '07:06' })).toBe(true)
    expect(isValidQuietRange({ start: '23:00', end: '08:00' })).toBe(true)
  })

  it('开始与结束相同为非法', () => {
    expect(isValidQuietRange({ start: '12:00', end: '12:00' })).toBe(false)
  })

  it('格式非法或越界为非法', () => {
    expect(isValidQuietRange({ start: '7:00', end: '12:00' })).toBe(false)
    expect(isValidQuietRange({ start: '09:60', end: '12:00' })).toBe(false)
    expect(isValidQuietRange({ start: '24:00', end: '' })).toBe(false)
  })
})

describe('isQuietAt', () => {
  it('列表为空时不静音', () => {
    expect(isQuietAt([], at(23, 30))).toBe(false)
  })

  it('本地时间落在单组时段内时静音', () => {
    const ranges = [{ start: '09:00', end: '12:00' }]

    expect(isQuietAt(ranges, at(10, 30))).toBe(true)
    expect(isQuietAt(ranges, at(13, 0))).toBe(false)
  })

  it('多组时段任一组命中即静音', () => {
    const ranges = [
      { start: '09:00', end: '10:00' },
      { start: '13:00', end: '14:00' },
    ]

    expect(isQuietAt(ranges, at(13, 30))).toBe(true)
    expect(isQuietAt(ranges, at(11, 0))).toBe(false)
  })

  it('跨 00:00 的时段覆盖当天尾段与次日头段', () => {
    const ranges = [{ start: '23:00', end: '08:00' }]

    expect(isQuietAt(ranges, at(23, 30))).toBe(true)
    expect(isQuietAt(ranges, at(0, 0))).toBe(true)
    expect(isQuietAt(ranges, at(7, 59))).toBe(true)
    expect(isQuietAt(ranges, at(8, 0))).toBe(false)
    expect(isQuietAt(ranges, at(22, 59))).toBe(false)
  })

  it('开始时刻含入、结束时刻不含', () => {
    const ranges = [{ start: '09:00', end: '12:00' }]

    expect(isQuietAt(ranges, at(9, 0))).toBe(true)
    expect(isQuietAt(ranges, at(8, 59))).toBe(false)
    expect(isQuietAt(ranges, at(11, 59))).toBe(true)
    expect(isQuietAt(ranges, at(12, 0))).toBe(false)
  })

  it('开始与结束相同的时段永不命中', () => {
    const ranges = [{ start: '08:00', end: '08:00' }]

    expect(isQuietAt(ranges, at(8, 0))).toBe(false)
    expect(isQuietAt(ranges, at(7, 59))).toBe(false)
    expect(isQuietAt(ranges, at(8, 1))).toBe(false)
  })

  it('格式非法的时段不参与命中', () => {
    const ranges = [{ start: 'abc', end: '12:00' }]

    expect(isQuietAt(ranges, at(10, 0))).toBe(false)
  })
})
