/**
 * 路由面动作文件（`dsh-prompt-hub`）：单条端点 `prefix /api/dsh-prompt-hub/prompts`。
 *
 * @module dsh-prompt-hub/host/routes/prompt-item
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { PROMPT_HUB_API, type DeletePromptResponse, type PromptEntryResponse } from '../../shared/protocol.ts'
import { makeGuardedRoute, type GuardedDispatch } from './route-face.ts'
import { isTagsInput, pickByMethod, promptErrorToRoute, toDraft, type PromptsRouteDeps } from './prompt-face.ts'

/** `PATCH /prompts/:id` 的形状：三个可更新字段都可缺省（body?，tags? }`）。 */
function isUpdateBody(body: Record<string, unknown>): boolean {
  if (body.title !== undefined && typeof body.title !== 'string') return false
  if (body.body !== undefined && typeof body.body !== 'string') return false
  if (body.tags !== undefined && !isTagsInput(body.tags)) return false
  return true
}

/** 从请求 URL 尾部取条目 id（`PATCH` / `DELETE /prompts/:id`）；非法百分号编码不可能对上任何条目 id：按空 id 处理，交给服务层走「未知 id → 404」，不在路由层另造错误码。 */
function promptIdFrom(url: URL): string {
  const segments = url.pathname.split('/')
  const tail = segments[segments.length - 1] ?? ''
  try {
    return decodeURIComponent(tail)
  } catch {
    return ''
  }
}

/** `PATCH /prompts/:id`：更新（缺省字段不改，未知 id 404）。 */
function updatePrompt(deps: PromptsRouteDeps): GuardedDispatch<PromptEntryResponse> {
  return async ({ body, url }) => {
    const result = await deps.promptService.update(promptIdFrom(url), toDraft(body))
    if (result.ok) return { entry: result.entry }
    return promptErrorToRoute(result.error)
  }
}

/** `DELETE /prompts/:id`：删除（未知 id 404，不进入回收站，不可恢复）。 */
function removePrompt(deps: PromptsRouteDeps): GuardedDispatch<DeletePromptResponse> {
  return async ({ url }) => {
    const result = await deps.promptService.remove(promptIdFrom(url))
    if (result.ok) return { removed: true }
    return promptErrorToRoute(result.error)
  }
}

/** 单条端点 `prefix /api/dsh-prompt-hub/prompts`：`PATCH /:id` 更新 + `DELETE /:id` 删除。 */
export function makePromptItemRoute(deps: PromptsRouteDeps): WebRoute {
  const path = PROMPT_HUB_API.prompts
  const update = makeGuardedRoute<PromptEntryResponse>({
    path,
    kind: 'prefix',
    body: 'object',
    shape: isUpdateBody,
    logError: deps.logError,
    dispatch: updatePrompt(deps),
  })
  const remove = makeGuardedRoute<DeletePromptResponse>({
    path,
    kind: 'prefix',
    body: 'none',
    logError: deps.logError,
    dispatch: removePrompt(deps),
  })

  // 表外方法（如带 body 的 HEAD）落到非破坏性的更新分支：写失败的语义有既有信封，删除则不可恢复。
  return { kind: 'prefix', path, handler: pickByMethod({ PATCH: update, DELETE: remove }, update) }
}
