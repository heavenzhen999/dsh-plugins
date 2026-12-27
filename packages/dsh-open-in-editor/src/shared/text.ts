/**
 * dsh-open-in-editor — 解析层的「去空白文本」取值（desktop 启动项与注册表视图共用的单一判定点）。
 *
 * @module dsh-open-in-editor/shared/text
 */
import { trimmedText } from '@heavenzhen999/dsh-plugin-shared'

/** 去首尾空白；`undefined`、非字符串与去空白后为空一律视为缺失。 */
export function textOf(value: string | undefined): string | null {
  return trimmedText(value) ?? null
}
