---
STATUS: APPROVED
TASK: 3.1
RC: 1
EVIDENCE: task-back/review-3.1.md
---

## 变更摘要

- 第 2 轮（整改后复评）。`session-hygiene` 本会话首轮已加载，按其「同一会话内每个技能只加载一次」沿用同一上下文，未重复加载。
- 整改面核实：`git diff --numstat` = `docs/limits/plugin-shared.md 9/9`、`packages/dsh-plugin-shared/README.md 2/2`、`register.ts 171/20`（191 改行）；代码与 limits、`register.spec.ts`（335 行）与第 1 轮逐项等价，整改只落在 README 两行。
- FINDINGS 1 已修：`README.md:57-58` 与表头及其余全部行一致为 3 列（第 48–70 行 23 行全为 4 个 `|`），行尾多余空单元格已删；`oxfmt --check` 通过。
- FINDINGS 2 已修：两行消费文件列与实际 import 等集——左槽 3 处（`register.ts`、`tests/client/index.spec.ts`、`tests/client/components/panels/register.spec.ts`）、浮层 2 处（`register.ts`、`tests/client/components/panels/register.spec.ts`），与 `grep -rln` 实况逐字一致，不再有「等 4 处」旧口径。
- 既有 FINDINGS 3（`PromptHubSessionBinding` 为 `PanelSession` 结构镜像）按 Suggestion 保留，不阻塞，由 3.2 单点化。
- 机械面：test RC=1（621/623；2 条红仍为 `tests/client/index.spec.ts` 草稿读面，2.4/2.5 评审记录同源，非本任务引入；`register.spec.ts` 13/13 绿）；typecheck 沿用第 1 轮结论（代码零改动，5 条全在 `client/index.ts`，3.2 承接，`register.ts` 0 条）；`check-repo shared docs` RC=0、全段 25 段 RC=0（`R-2-CM-SHARE-4` 零违规）。
- 结论：题面四类可观察完成项全部成立，交付的共享清单翻转行已与实况自洽 → APPROVED。

## 证据明细

### 机械读数（评审者自跑，2026-12-17 第 2 轮）

| 检查 | 命令 | 读数 |
| --- | --- | --- |
| 改动面 | `git status --porcelain` / `git diff --numstat` | 3 改 1 增：`limits 9/9`、`README 2/2`、`register.ts 171/20`、新增 `tests/client/components/panels/register.spec.ts`（335 行）；`impl-3.1.md`、`review-3.1.md` 为回执；无越界文件 |
| 表列数 | `awk` 统计 `README.md:48-70` 每行 `|` 数 | 23 行全部 4 个 `|`（3 列），无多余单元格 |
| 消费文件等集 | `grep -rln CONVERSATION_INPUT_LEFT_SLOT\|CONVERSATION_INPUT_OVERLAY_SLOT packages/dsh-prompt-hub/{src,tests}` | `src/client/components/panels/register.ts`、`tests/client/index.spec.ts`、`tests/client/components/panels/register.spec.ts`；README 两行分别登记 3 处 / 2 处，逐字一致 |
| limits 口径 | `grep -o '其中 [^。]*。' docs/limits/plugin-shared.md` | 零消费方仅列 `CONVERSATION_CHAT_NODE_SLOT` / `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` / `CONVERSATION_VIEW_SLOT`，`CONVERSATION_INPUT_OVERLAY_SLOT` 已移出；该文件 9/9 改动为表格重排（空白） |
| 仓门禁 | `node scripts/check-repo.mjs shared docs` | RC=0（2 段） |
| 全段门禁 | `node scripts/check-repo.mjs` | RC=0（扫描 25 段 / 9 包） |
| 包测试 | `pnpm -C packages/dsh-prompt-hub test` | RC=1；623 例 621 通过；`register.spec.ts` 13/13 绿；失败 2 条均在 `tests/client/index.spec.ts`「草稿读面」 |
| 类型 | 第 1 轮同代码读数 | RC=2；5 条全在 `src/client/index.ts`（导入 launcher 已无的类型，3.2 承接）；`register.ts` 0 条（代码零改动，不重跑） |
| 格式/静态 | `oxfmt --check README.md limits/plugin-shared.md` | RC=0；代码文件第 1 轮 oxlint 0/0、oxfmt 通过，本轮未改 |

### 红点归属（复核）

- 2 条红 = `非空草稿点「覆盖」先要确认，确认前不写草稿`、`追加时草稿非空则以换行分隔（需求 3.1）`，渲染栈为 `register.ts` → `PromptHubLauncher` 缺 `state`，根因是 `client/index.ts` 装配面仍用旧条目契约；review-2.4/2.5 已记录同两条，`tests/client/index.spec.ts` 本任务未改 → 3.2 承接，不构成本任务驳回项。

### 任务判据逐条

- 两槽条目：左槽沿用 `CONVERSATION_INPUT_LEFT_SLOT` + `prompt-hub`/12；浮层用 `CONVERSATION_INPUT_OVERLAY_SLOT` + `prompt-hub-overlay`/12（`register.ts:21,24,139-190`）。
- 按会话注入：两条目 `inject` 都取 `shares.sessionOf(sessionId)` 的同一 `state`/`trigger`（浮层另取 `saveEntry`/`deleteEntry`/`onReturnFocus`），同会话多解析同实例、跨会话不串（`register.spec.ts:167-203`）。
- 回焦：`ctx.sessions.scope → ctx.conversation.input.for(actx)` 的 `focus` 以 `call(host)` 绑定调用，非函数或缺失回退 `trigger.current?.focus()`，无 `querySelector`、无 `?.focus()` 抛错形态（`register.ts:124-136`，用例 `:206-252`）。
- 注册助手形态：`ctx.slots` 只在函数体内（`:156,190`，列 0 判定用例 `:306-312`），`.tsx` 无槽注册调用项（`:314-320`），槽名零字面量（`:299-304`）。
- 闭环留待 3.2（不判）：`client/index.ts` 的类型导入与 `apply` 双槽门控。

### FYI

- 回焦主路径在已装宿主（输入面无 `focus`）实际走触发按钮回退，属 design「Error Handling」明文许可，3.4 真实宿主验证清单应写明该现状。
- `lib/types/client/panels/prompt-hub-launcher.d.ts` 仍含左槽常量引用，属 `lib/` 构建产物，不参与判定。
