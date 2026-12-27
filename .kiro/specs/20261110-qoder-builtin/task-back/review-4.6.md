---
VERDICT: APPROVED
TASK: 4.6
RC: test=0 typecheck=0
---

# 4.6 评审：工作区行菜单交互（打开路由 / 行内失败提示 / 可重置 in-flight 门）

评审基线：`git status --porcelain` 只含 `packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.tsx`（改）、
`packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu.spec.tsx`（改）、`task-back/impl-4.6.md`（新）。
自行跑验证：`test` RC=0（28 files / 470 tests）、`typecheck` RC=0（`tsc --noEmit` 空输出）。

## 机械检查

| 项 | 结果 |
| --- | --- |
| 测试套件 | PASS，RC=0，`Test Files 28 passed` / `Tests 470 passed (470)`（基线 465 + 新 5） |
| 静态检查（typecheck） | PASS，RC=0 |
| 占位符 TBD/TODO/FIXME/HACK/XXX | CLEAN（唯一命中 `fired` 是注释里「取代原先的一次性 fired 锁」，属正常描述） |
| 密钥模式 | CLEAN（两文件各 0 命中） |
| RED 证据 | VERIFIED，见 `task-back/impl-4.6.log:37`（`5 failed`）与 `:81` 失败清单、`:383` `Tests 5 failed | 465 passed (470)`，`:428` 转 `470 passed` |
| 边界 | WITHIN（两文件均在 `_Boundary: WorkspaceMenuRows_` 内；`mount.ts` / `builtin-editors.ts` / `shared/protocol.ts` / host / 会话头菜单 / `i18n/index.ts` 一字未改） |

## 逐条核查

### 1. cwd 正确性（需求 3.2）— 通过
- 行级：`rows.tsx:99` `openBuiltinEditor(QODER_ID, props.cwd)`，请求体路径取自行 props；测试 1 以 `cwd: CWD_B`（夹具默认 `CWD_A`）断言 `body toStrictEqual { editorId:'qoder', cwd: CWD_B }`——props 透传可判别。
- 装配器级（多工作区）：`depsOf` 默认 `workspaces = [ws(TITLE_A, CWD_A), ws(TITLE_B, CWD_B)]`，测试点击 B 的触发按钮 → `body.cwd === CWD_B`，并反向断言 `not.toStrictEqual({ editorId:'qoder', cwd: CWD_A })`。若误取首条工作区或会话路径，必红，构成真实反向判别。
- 既有两路未被破坏：同断言块内 `openApp` / `runCmd` 均未调用；基线「cursor 走 `openWithApp`」「cmd 走 `runCustomCommand`」5 例仍绿（470 全通过）。

### 2. 失败反馈（需求 3.3）— 通过
- `rows.tsx:108` 内置编辑器失败走 `openEditorFailureText`，经共享包 `openErrorMessage` 映射到**既有** `error.*` 键；`git diff` 无 `i18n/index.ts` 改动 → 未新增文案键。
- 测试 2 覆盖 zh / en 两坐席循环：断言出现 `error.launch-failed` 的当语言文案（zh `启动失败` :254 / en `Launch failed` :311，两语已核实不同值，故语言判别有效）、不含另一语言文案、不含 `open-editor: HTTP`（wire 原文不上界面）、`onClose` 未调用（菜单保持打开）。
- 需求 3.3「不更新上次选择的记忆」在工作区行是构造性真空：`rows.tsx` 无任何 localStorage / 记忆写入（grep 零命中），记忆面属会话头菜单（需求 5.x）。

### 3. 锁语义（需求 3.5）— 通过
- `rows.tsx:81/85/91/103/107`：`fired` 一次性锁已替换为 `inFlight` ref；成功分支（`then`）与失败分支（`catch`）**都**置回 `false`，且 `then` 内先释放再 `onClose()` → 不存在「成功后无法再点」的次序陷阱。
- 「失败后永久锁死」路径已排除：失败只 `setError`，不置真；非法条目分支（:87-90）在置门**之前**返回，门保持开启（相对旧实现是顺带修好的，见 S2）。
- 判别式充分：在飞用例用受控 pending Promise，两次同步点击后 `calls()` 恒为 1（不排队不重放）；重置用例 `500 spawn-failed` 失败落地（以行内文案出现为「请求已结束」的可观察证据）后再点 → `calls()` 1 → 2 且第二次 `POST { editorId:'qoder', cwd: CWD_A }` 后成功关菜单。旧一次性锁在该断言下必红，不是「只断言不抛错」。

### 4. 无新增接线债务 — 通过
- `mount.ts` 与 `src/client/index.ts` 均未改（`git status` 为证），未新增 deps 字段，故 4.5 教训要求的「形状 + 被调用 + 关闭」三件套无适用对象。
- 本任务自身的生产接线（行点击 → `openBuiltinEditor` → `/open-editor`）**不是**靠 mock 能力层证明的：新用例走真 `openBuiltinEditor` + `fetch` 替身，钉住 method / 路径 / 请求体 / 次数，正是 4.5 教训指向的那类覆盖缺口。

### 5. 边界 — 通过
- 未新增「复制工作区绝对路径」行 / `copy-path` / `copyPath.failed` 使用点（属 4.7）；未改会话头菜单、host、`shared/protocol.ts`、`builtin-editors.ts`；`tasks.md` 4.6 仍为 `[ ]`（评审前状态正确）。

## 发现

- **S1（Suggestion，非阻塞）**：只对「失败后再点」做了 1 → 2 判别式，没有「成功后再点仍可触发」的断言。成功分支的释放由 `rows.tsx:103` 的语句次序静态保证（释放先于 `onClose`），且生产上成功后菜单关闭、行随卸载，独立用例成本高、收益低。建议在实现备注中明示「成功分支释放为静态保证」，避免后续改动把 `onClose()` 挪到释放之前。
- **S2（Suggestion，非阻塞）**：`openEditorFailureText` 现与 `src/client/components/menu/open-in-app-menu.tsx:246-250` 为两份逐字同形的正则解析（同源隐式 wire 契约）。tasks.md「Implementation Notes · 4.4」已记录该欠账（正解是把 `code` 暴露为 Error 字段）；本任务按边界不能动 `builtin-editors.ts`，重复可接受，但请在 Implementation Notes 追加一条，防止 4.7 出现第三份。
- **FYI**：门是**每行一份** ref，故在飞期间点另一行会各自发一次请求。这与 design.md「重复点击抑制」明文（「两处不新增共享机制」「组件内 ref」）一致，且需求 3.5 约束的是「重复的点击」，不构成偏离；若后续要「全局单飞」属新的共享机制决定，需另立任务。
- **FYI**：非法条目分支不再置门（旧实现会永久锁死该行），属行为改善但无对应断言；建议随 S2 一并记入备注。
- **FYI**：仓库级门禁 `pnpm check:all` 未在本评审跑（按派发只给 test / typecheck）；改动只落在既有 client 文件、未新增文件或路由/动作登记项，`rows.tsx` 对共享包的**值** import 与 `menu/run-api.ts:12` 同款先例，故不预期 `check:repo` 受影响，仍以提交前门禁为准。

## 结论

三条可观察行为（走新路由 / 失败行内提示 / 结束后可再次触发）各有判别式断言、RED 证据完整、边界干净，APPROVED。S1 / S2 为备注级改进，建议随本任务的 Implementation Notes 落一条记录，不阻塞合入。
