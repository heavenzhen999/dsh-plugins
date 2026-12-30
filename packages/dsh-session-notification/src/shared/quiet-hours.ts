/**
 * 静音时段：`HH:MM-HH:MM` 每行一组，负责解析、序列化、合法性判定、文本长度上限与本地时间命中。
 *
 * @module dsh-session-notification/shared/quiet-hours
 */

/** 一组静音时段，起止均为 `HH:MM` 本地时间。 */
export interface QuietRange {
  readonly start: string
  readonly end: string
}

/** 解析结果：可用时段、逐行非法条目（非法行不进入运行期判定）与整段超长标记。 */
export interface ParsedQuietHours {
  readonly ranges: readonly QuietRange[]
  readonly invalid: readonly { line: string; reason: 'format' | 'equal' | 'length' }[]
  readonly overLength: boolean
}

/** 静音时段文本的长度上限（字符数）：超长整段拒绝，避免设置系统持久化无界文本。 */
export const MAX_QUIET_HOURS_TEXT_LENGTH = 1024

/** 一行的匹配形态：两个 `HH:MM` 以连字符相连。 */
const linePattern = /^(\d{2}:\d{2})-(\d{2}:\d{2})$/
/** 单个 `HH:MM` 的匹配形态。 */
const clockPattern = /^(\d{2}):(\d{2})$/

/** 把 `HH:MM` 换成当日分钟数；格式或取值范围非法时返回 `undefined`。 */
function toMinutes(clock: string): number | undefined {
  const match = clockPattern.exec(clock)
  if (match === null) return undefined
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return undefined
  return hour * 60 + minute
}

/** 判定确定时刻是否落入单组时段；起止相同或格式非法均不命中。 */
function hits(range: QuietRange, current: number): boolean {
  const start = toMinutes(range.start)
  const end = toMinutes(range.end)
  if (start === undefined || end === undefined || start === end) return false
  if (start < end) return current >= start && current < end
  return current >= start || current < end
}

/** 解析多行静音时段文本：去首尾空白、忽略空行，非法行只登记不进入时段列表；超过长度上限时整段拒绝。 */
export function parseQuietHours(text: string): ParsedQuietHours {
  if (text.length > MAX_QUIET_HOURS_TEXT_LENGTH) {
    return { ranges: [], invalid: [{ line: text, reason: 'length' }], overLength: true }
  }
  const ranges: QuietRange[] = []
  const invalid: { line: string; reason: 'format' | 'equal' }[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line === '') continue
    const match = linePattern.exec(line)
    const start = match?.[1]
    const end = match?.[2]
    if (start === undefined || end === undefined) {
      invalid.push({ line, reason: 'format' })
      continue
    }
    const startMinutes = toMinutes(start)
    const endMinutes = toMinutes(end)
    if (startMinutes === undefined || endMinutes === undefined) {
      invalid.push({ line, reason: 'format' })
      continue
    }
    if (startMinutes === endMinutes) {
      invalid.push({ line, reason: 'equal' })
      continue
    }
    ranges.push({ start, end })
  }
  return { ranges, invalid, overLength: false }
}

/** 把时段列表序列化为每行一组的文本；空列表为空字符串。 */
export function serializeQuietHours(ranges: readonly QuietRange[]): string {
  return ranges.map((range) => `${range.start}-${range.end}`).join('\n')
}

/** 判定单组时段格式合法且起止不同。 */
export function isValidQuietRange(range: QuietRange): boolean {
  const start = toMinutes(range.start)
  const end = toMinutes(range.end)
  return start !== undefined && end !== undefined && start !== end
}

/** 判定本地时间是否落入任一时段：开始含入、结束不含，跨 00:00 覆盖两侧。 */
export function isQuietAt(ranges: readonly QuietRange[], now: Date): boolean {
  const current = now.getHours() * 60 + now.getMinutes()
  return ranges.some((range) => hits(range, current))
}
