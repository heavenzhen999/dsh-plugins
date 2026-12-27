/**
 * dsh-open-in-editor — 编辑器打开失败文案映射助手。
 *
 * @module dsh-open-in-editor/client/components/menu/editor-failure
 */
import { openErrorMessage } from '@heavenzhen999/dsh-plugin-shared'

/** 打开动作失败原因 → 本地化文案；从 HTTP 错误响应中取错误码，未知错误回落通用文案。 */
export function openEditorFailureText(cause: unknown, t: (key: string) => string): string {
  const message = cause instanceof Error ? cause.message : String(cause)
  const code = /^open-editor: HTTP \d+(?: \(([^)]*)\))?/.exec(message)?.[1]
  return openErrorMessage(code === undefined ? {} : { code }, (key) => t(key))
}
