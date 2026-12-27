---
STATUS: READY_FOR_REVIEW
TASK: 4.6
RC: test=0 typecheck=0
EVIDENCE: task-back/impl-4.6.log（RED 5 失败 19KB + GREEN 470 通过 + tsc 空输出），tests/client/components/menu/workspace-menu.spec.tsx · 内置编辑器打开（4.6）
---

# 4.6 工作区行菜单交互：打开路由 / 行内失败提示 / 可重置 in-flight 门

## 变更摘要

- `rows.tsx`：`app:qoder` 行改走 `openBuiltinEditor('qoder', props.cwd)`（需求 3.2），其余 `app:` 仍走官方 `openWithApp`、`cmd:` 仍走 `runCustomCommand`（分流点单一，按 `parsed.kind` + `QODER_ID` 判别）。
- `rows.tsx`：一次性 `fired` 锁 → 可重置 `inFlight` ref（`then`/`catch` 双分支释放，需求 3.5）；非法条目前缀不置门（无请求可等）。
- `rows.tsx`：新增私有 `openEditorFailureText(cause, t)`——按 `open-editor: HTTP <status> (<code>)` 取回码，经共享包 `openErrorMessage` 映射到**既有** `error.*` 键（不新增文案键、不改 `builtin-editors.ts`），与 `open-in-app-menu.tsx` 同形口径（需求 3.3）。
- `rows.tsx`：文件头注释同步（分流三路 + 并发红线；纯度门补记共享包这一合法值 import 来源，与 `run-api.ts` 同款）。
- `mount.ts` / 协议 / host / 会话头菜单 / `builtin-editors.ts` **一字未改**（`cwd` 早已取 `workspace.path`）；无新增 deps 字段，故无新增三件套债务。
- 测试：新增 5 例（`workspace-menu.spec.tsx` 末尾 `· 内置编辑器打开（4.6）`），走**真** `openBuiltinEditor` + fetch 替身，不 mock 能力层。

## 证据明细

### RED（实现前，留证）

命令 `pnpm -C packages/dsh-open-in-editor test`，RC=1，`Tests 5 failed | 465 passed (470)`：

| 用例 | 失败断言 |
| --- | --- |
| 点击 `app:qoder` → POST 打开路由 | `expected [] to have a length of 1`（无 POST：旧实现走 `openWithApp`） |
| 失败 → 行内当前语言文案 | `expected '在 Qoder 中打开' to contain '启动失败'` |
| 在飞重复点击只一次 | `expected [] to have a length of 1` |
| 结束后再点 1 → 2 | `expected [] to have a length of 1` |
| 装配器 B 工作区 cwd | `expected [] to have a length of 1` |

### GREEN（实现后）

- `pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 28 passed`，`Tests 470 passed (470)`（基线 465 + 新 5）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit` 空输出）。
- `pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=0（67 files）。
- 证据新鲜度：末次 GREEN 与 typecheck 都在最后两处**注释措辞**修订（spec 文件头 `fired 双击守卫` / 用例标题）与 `oxfmt` 之后重跑，证据产生后无代码改动。

### 三条可观察行为与判别式

1. **走新路由 + cwd 取被点条目路径（3.2）**：行级 `calls[0].body` 与 `{ editorId:'qoder', cwd:'/ws/beta' }` `toStrictEqual`；装配器级（`attachMenuFixture(TITLE_B)` + 双工作区 deps）同一断言，并反向 `not.toStrictEqual('/ws/alpha')`。同时断言 `url` 含 `OPEN_IN_EDITOR_API.openEditor`、`method==='POST'`、`openApp`/`runCmd` 均未调用——分流未倒置。
2. **失败行内提示（3.3）**：`502 launch-failed` → 行内出现 `error.launch-failed` 的**当语言**文案（zh「启动失败」/ en「Launch failed」两坐席循环，且断言不含另一语言文案）；`onClose` 未调用（菜单保持打开）；断言不含 `open-editor: HTTP`（wire 原文不上界面）。
3. **可重置门（3.5）**：前半用受控 pending Promise——两次同步点击后 `calls()` 恒为 1，释放后仍为 1（不排队不重放）；后半用 `1 → 2` 判别式——首请求 `500 spawn-failed` 失败落地（行内文案出现即证明请求已结束）后再点，`calls()` 变成 2 且第二次为 `POST { editorId:'qoder', cwd:'/ws/alpha' }` 后成功关闭菜单。一次性 `fired` 锁在该断言下必红。

### 与既有实现的兼容

- 既有 `· 点击派发分流` 5 例（cursor 走 `openWithApp`、cmd 走 `runCustomCommand`、两条失败链路、非法前缀、连点一次）全部仍绿——`fired`→`inFlight` 改名后语义前半未变。
- `· 内置编辑器呈现（4.5）` 6 例全绿（探测替身 `stubEditors` 与本任务替身互不干扰：本任务替身只在本 describe 内 `stubGlobal`，`beforeEach` 已 `resetBuiltinEditorsCache()`）。

### 非阻塞说明

- 错误码仍靠 `Error.message` 正则解析（wire 契约隐式），与 tasks.md「Implementation Notes · 4.4」记录的同一处欠账同源；本任务按边界不引入 `code` 字段。
- 失败文案为失败时刻的已本地化字符串，失败后再切语言不重译——与 4.4 会话头菜单基线一致（需求 3.3 只说「以当前语言显示」）。
