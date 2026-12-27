/**
 * 模板插值：open-in-editor / git-worktree / session-notification 的`locales.ts` 共用这一份 `fmt`；语义与 locale 服务的 translate 一致：缺参原样保留占位符。
 *
 * @module dsh-plugin-shared/host/i18n/text
 */

/** `{name}` 插值：缺参原样保留占位符。 */
export function fmt(template: string, params: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key: string) => {
    const v = params[key]
    return v === undefined ? `{${key}}` : String(v)
  })
}

/** 去首尾空白的可选文本：非 string 与 trim 后为空一律视为缺失（返回 `undefined`）。 */
export function trimmedText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}
