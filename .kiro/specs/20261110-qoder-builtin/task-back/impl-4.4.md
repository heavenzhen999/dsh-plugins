```yaml
STATUS: READY_FOR_REVIEW
TASK: 4.4 会话头菜单交互（_Boundary: OpenInAppMenu_）
RC: test=0 typecheck=0
EVIDENCE: task-back/impl-4.4.log（RED 5 failed → GREEN 457 passed + tsc 0）
```

## 变更摘要

- `src/client/components/menu/open-in-app-menu.tsx`：新增 `openBuiltin`（qoder 行点击 → `openBuiltinEditor`，复用**同一把** `inFlight` 门），成功 write 记忆 + 关菜单，失败置行内错误态、不关菜单、不写记忆。
- 新增 `openApp` 分流：`builtinEditors.find(id)` 命中 → 打开路由，否则官方 `openWithApp`；行 `onSelect` 与**主按钮**共用该分流（4.3 已让主按钮默认指向 qoder，不接会打到官方 `/open`）。
- 失败文案本地化**落在组件层**：新增 `openEditorFailureText(error, t)` —— 从 `openBuiltinEditor` 既有 message 格式 `open-editor: HTTP <status> (<code>)` 取回 code，经共享包 `openErrorMessage` 映射到既有 `error.*` 键；**未改 `builtin-editors.ts`**，未新增文案键。
- 行内错误态沿用 4.3 的单一 `officialItems.map`（无按 id 分叉）：失败行 label 复用既有 `CustomCommandLabel`（`data-error` + title）+ 条目级 `danger`。
- `tests/client/components/menu/open-in-app-menu.spec.tsx`：`stubFetch` 增 `openEditor` 路由、新增 `openEditorCalls` 辅助、新增 describe「内置编辑器点击交互（4.4）」5 例。
- 未改 host / 协议 / 名册 / 工作区行菜单 / `builtin-editors.ts` / `tasks.md`；无 git 提交。

## 证据明细

**RED（实现前，5 例全红）**：`pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`Tests 5 failed | 452 passed (457)`。首例断言 `expected [] to have a length of 1 but got +0`（点击 qoder 行后 `/open-editor` 零调用——占位走的是官方 `launch`）。

**GREEN（实现后）**：`test` → `RC=0`，`Test Files 28 passed (28)`、`Tests 457 passed (457)`（基线 452 + 新增 5）；`typecheck` → `RC=0`。

**逐条验收（`tests/client/components/menu/open-in-app-menu.spec.tsx` 的 4.4 describe，会话场景渲染：`setSessionCwd` + `sessionId`，不传 `path`）**

1. 需求 3.1（走新路由 + cwd 口径）：点击 qoder 行 → `openEditorCalls` 命中 1 次，`method === 'POST'`，body 严格等于 `{ editorId: 'qoder', cwd: '/sessions/ws-qoder' }`（= 会话工作区路径，走 02 的 `session-path`）；同时断言 `runCalls === 0`、官方 `openCalls === 0`。
2. 需求 3.1（成功写记忆）：2xx → `localStorage['dsh.open-in-editor.openInApp.lastApp'] === 'qoder'`（可判别值断言，非「非空」），且卡片关闭（`cardOpen() === false`）；请求前先断言该键为 `null`。
3. 需求 3.3（失败不写记忆 + 提示 + 不关菜单）：既有记忆预置为 `zed`，`openEditor: { status: 502, code: 'launch-failed' }` → 行内出现 `t('error.launch-failed')`（zh「启动失败」，与 `error.unknown`「打开失败」不同，证明码→文案映射生效）；`localStorage` 仍为 `'zed'`；`cardOpen() === true` 且复制行仍在；失败行 `data-danger="true"`、label 节点 `[data-error="true"]`；`onError` 调用 1 次且参数为该本地化文案。
4. 需求 3.5（重复点击只触发一次）：同一 tick 内两次 `fireEvent.click(qoderRow())` → `openEditorCalls` 恒为 1；失败提示出现（门已释放）后再点 → 2 次，证明是**可重置**的在飞门而非一次性锁，且未新增第二把锁。
5. 需求 3.1（主按钮同口径）：无记忆 + qoder 顶替 vscode 位 → 主按钮 `aria-label` = 「用 Qoder 打开」，点击后 `openEditorCalls === 1`、`openCalls === 0`、body 同上。

**CONCERNS（供评审）**

- 本地化落层（按派发要求显式报备）：采用**组件层**方案——正则按 `builtin-editors.ts` 既有 message 格式取 code，再走共享包 `openErrorMessage`。未给 `builtin-editors.ts` 加 `code` 字段缝，理由：code 已在 message 内可判定，改 `builtin-editors.ts` 会越界且影响 3 的测试面。代价是该格式成为隐式契约：若格式变更，正则失配 → 回落 `error.unknown`（文案退化为「打开失败」，不致错文案），建议后续独立任务把 `code` 正式暴露为 Error 字段。
- 复用 `setTriggerError(message)` 使主按钮也进入错误态（`data-state="error"`、`aria-label=open.error`），与官方行失败路径同形；行内文案仍是 design.md 错误处理表要求的「行内错误文案」。
- 错误态存的是**已本地化字符串**（与既有自定义命令行一致）：失败后切换语言不会重译该行文案。需求 3.3 的「当前语言」按失败时刻成立，与基线行为齐平。
- 重试点下去即清空 `editorError`（行文案恢复为 `Qoder`），与 `runCustom` 的「重试清错误」一致。
