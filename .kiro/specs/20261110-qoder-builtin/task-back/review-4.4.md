---
VERDICT: APPROVED
TASK: 4.4
RC: test=0 typecheck=0
---

## 机械检查

- Tests: PASS（`pnpm -C packages/dsh-open-in-editor test` → RC=0，Test Files 28 passed / Tests 457 passed）
- Typecheck: PASS（`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0）
- TBD/TODO/FIXME/HACK/XXX：CLEAN（两个改动文件）
- Secrets grep：CLEAN
- Boundary：WITHIN（`src/client/components/menu/open-in-app-menu.tsx`、`tests/client/components/menu/open-in-app-menu.spec.tsx`；无 host / `shared/protocol.ts` / `app-labels.ts` / `builtin-editors.ts` / 工作区行菜单改动）
- Boundary audit: CLEAN（未新增第二把锁、未新增文案键、未给 `builtin-editors.ts` 加本地化缝）
- RED phase: VERIFIED（`task-back/impl-4.4.md:19`：实现前 `Tests 5 failed | 452 passed`，首例断言 `/open-editor` 零调用；原始输出在 `task-back/impl-4.4.log`）

## 逐条核查（任务指定重点）

1. **路由分派**：`onSelect` → `openApp(id, resolvedPath)`（组件 697 行）；`openApp` 以 `builtinEditors.find(...)` 分流，命中即 `openBuiltin(editor.id, target)` → `openBuiltinEditor`，即 `POST OPEN_IN_EDITOR_API.openEditor`（`shared/protocol.ts:16` = `/api/dsh-open-in-editor/open-editor`），body `{ editorId, cwd }`。cwd 为 `resolvedPath`，取自既有 `resolveWorkspacePath({ path, sessionId })`（413–421 行）+ `useSessions(byId[sessionId]?.cwd)`（716 行），沿用本包既有取值方式。测试断言 method=POST、body 深等于 `{editorId:'qoder', cwd:'/sessions/ws-qoder'}`、`runCalls`/`openCalls` 均为 0。
2. **非 qoder 未破坏**：`openApp` 未命中内置编辑器时回落 `launch(appId, target, new AbortController())`，`launch` 与 `runCustom`（533 行起）一字未改，diff 只改调用点；既有用例 `expect(openCalls(calls)).toHaveLength(1)`（spec 315/330/346/368/533 行）在本次全量跑中全部通过，构成回归证据。
3. **成功写记忆**：`writeRememberedApp(editorId)` 位于 fulfilled 分支（488 行），写的是被点编辑器 id；测试断言 `localStorage[REMEMBERED_APP_KEY] === 'qoder'`（可判别），且成功后才 `setOpen(false)`。
4. **失败语义**：rejected 分支 `setEditorError + setTriggerError + onError`，不 `setOpen(false)`、不写记忆（492–500 行）。测试三件齐备：`getByText(t('error.launch-failed'))` 出现、`cardOpen() === true`、既有记忆原值 `'zed'` 不变；并额外断言行 `data-danger` 与 `[data-error="true"]`。本地化链路 `openEditorFailureText`（组件层）→ 共享包 `openErrorMessage` → 既有 `error.*` 键（`i18n/index.ts` 的 `errorLaunchFailed/errorUnknown` 早于本任务存在）；`builtin-editors.ts` 未改，符合「本地化落组件层」的派发要求。
5. **单飞/去重**：复用唯一 `inFlight = useRef(false)`（388 行），diff 未见新 ref；重复点击断言 `openEditorCalls(calls)` 长度 1（同 tick 两次 click），门释放后再点变 2，证明不是一次性锁。
6. **边界**：仅两文件；`git status --porcelain` 无 host、协议、名册、工作区行菜单改动。
7. **测试有效性**：移除 `openApp` 分流或回退为 `launch`，新增 5 例会红（impl-4.4.md 的 RED 输出正是该形态），测试与实现强相关。

## FINDINGS（均 Suggestion，非阻塞）

1. `tests/.../open-in-app-menu.spec.tsx` 的 `qoderRow()` 用 `getAllByRole('menuitem')[1]` 按位置取行，可见顺序一旦变化即失稳；建议改为按行内关键字/`aria-label` 定位（失败后文案被错误文案顶替，可改按图标或 `data-*`）。
2. `openEditorFailureText` 以正则解析 `open-builtin` Error 的 message 取错误码，是隐式字符串契约：`builtin-editors.ts` 的 message 格式若变，本地化静默退化为 `error.unknown`。当前受「本任务不改 `builtin-editors.ts`」约束，建议后续在 `builtin-editors.ts` 暴露结构化 `code` 字段并补一条格式漂移回归用例。
3. 未覆盖「无码兜底」分支（host 返回非 JSON 体 → `open-editor: HTTP 500` 无 `(code)`），即 `{} → error.unknown` 路径无断言；另 `editorError` 在关闭菜单再打开时不清理，重开会残留上一次错误文案。

## SUMMARY

点击分派、成功写记忆、失败保持菜单且不写记忆、inFlight 单飞四条均以可判别断言钉住，423–500 行与既有分支无回归，边界未溢出；三条非阻塞建议已记录。
