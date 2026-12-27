/**
 * 路由面动作文件（`dsh-prompt-hub`）：集合端点 `exact /api/dsh-prompt-hub/prompts`。
 *
 * @module dsh-prompt-hub/host/routes/prompts
 */
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { PROMPT_HUB_API, type ListPromptsResponse, type PromptEntryResponse } from '../../shared/protocol.ts'
import { makeGuardedRoute, type GuardedDispatch } from './route-face.ts'
import {
  isSource,
  isTagsInput,
  pickByMethod,
  promptErrorToRoute,
  toDraft,
  type PromptsRouteDeps,
} from './prompt-face.ts'

/** `POST /prompts` 的 body 形状：`body` 必填字符串，`tags` / `source` 可选。 */
function isCreateBody(body: Record<string, unknown>): boolean {
  if (typeof body.body !== 'string') return false
  if (body.title !== undefined && typeof body.title !== 'string') return false
  if (body.tags !== undefined && !isTagsInput(body.tags)) return false
  if (body.source !== undefined && !isSource(body.source)) return false
  return true
}

/** `GET /prompts`：条目列表 + 降级分类（8.4 损坏）。 */
function listPrompts(deps: PromptsRouteDeps): GuardedDispatch<ListPromptsResponse> {
  return async () => {
    const entries = await deps.promptService.list()
    const snapshot = await deps.store.load()
    // `load` 永不抛错，降级只经返回值表达：`ok` 时不写这两个字段。
    if (snapshot.kind === 'ok') return { entries }
    return { entries, degraded: snapshot.kind, path: snapshot.path }
  }
}

/** `POST /prompts`：新增（成功回整条条目）。 */
function createPrompt(deps: PromptsRouteDeps): GuardedDispatch<PromptEntryResponse> {
  return async ({ body }) => {
    const result = await deps.promptService.create(toDraft(body))
    if (result.ok) return { entry: result.entry }
    return promptErrorToRoute(result.error)
  }
}

/** 集合端点 `exact /api/dsh-prompt-hub/prompts`：`GET` 列表 + `POST` 新增。 */
export function makePromptsCollectionRoute(deps: PromptsRouteDeps): WebRoute {
  const path = PROMPT_HUB_API.prompts
  const list = makeGuardedRoute<ListPromptsResponse>({
    path,
    kind: 'exact',
    body: 'none',
    logError: deps.logError,
    dispatch: listPrompts(deps),
  })
  const create = makeGuardedRoute<PromptEntryResponse>({
    path,
    kind: 'exact',
    body: 'object',
    shape: isCreateBody,
    logError: deps.logError,
    dispatch: createPrompt(deps),
  })

  return { kind: 'exact', path, handler: pickByMethod({ POST: create }, list) }
}
