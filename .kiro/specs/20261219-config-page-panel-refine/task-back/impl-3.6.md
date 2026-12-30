---
STATUS: DONE
TASK: 3.6
RC: 0
EVIDENCE: task-back/impl-3.6.log
---

## 变更摘要

- 顶层分隔线只落一处、零 JSX 改动：`settings-card.module.css` 新增规则 `.card > [data-action-row]`，`border-top: 0.5px solid var(--dsw-alias-border-l2)`——线在刷新动作行自身顶边（design.md:270「顶层 `ActionRow` 上边界」），`ActionRow` 仍是卡顶层第二子节点；线宽 / 色沿用共享层既有取值，不新造 token。
- 位置按 07 正式屏取 12 / 12（REMEDIATION F1 选 (a)）：线上留白 = 字段壳下内衬 12px + 卡级 `gap: 4px` − 本规则 `margin-top: calc(-1 * var(--dcp-sp-4))` = 12px，线下留白 = 动作行自身 12px 上内衬；负外边距只抵消本卡既有 4px 间距，未改卡级 `gap`，实例列表与额度路由节奏不变。
- 作用域按 3.4 F1 判据的允许侧落地：属性选择器由本模块哈希类 `.card` 限定（`.card` 在构建产物中是哈希类），不构成跨卡外溢；已删除包裹层、`data-refresh-block` 钩子与 `refreshBlock` 白名单条目。
- 复合块零改动：实例卡、`.instanceFields` 字段区、空态、列表说明、额度路由 `.panel` 与其内部既有边框全部未动，本模块全文仅此一条 `border-top`。
- 测试：W8 改为断言「动作行是卡第二子节点（字段行之后）且卡内恰一个」、属性选择器须由哈希类限定、以及真实量纲（字段壳下内衬 + 卡级间距 − 负外边距 = 动作行上内衬 = 12）——24 / 12 与 16 / 12 都会转红；W1、W5–W7、实例增删、分组标题、空态与失败提示用例一字未改（包内 2002 例既有断言全数保留）。
- 未改其他包、未改 `tasks.md`、未提交；`.log` 不入库（`.gitignore` 的 `*.log`）。

## 证据明细

- 派发路由（显式）：model=deepseek-v4.1-flash，reasoning_effort=high。
- RED（先改测试、样式与 JSX 未改）：`pnpm -C packages/dsh-cost-panel test` → RC=1，`Test Files 1 failed | 86 passed (87)`，`Tests 2 failed | 2002 passed (2004)`；失败即新断言——W8 缺 `.card > [data-action-row]` 分隔线规则且动作行仍被包裹层包住（`card.children[1]` 不是动作行）、P4 类名白名单与模块声明不一致。
- 评审整改 R2 RED（W8 已改成 design 口径与真实量纲，实现仍是包裹层旧版）：`pnpm -C packages/dsh-cost-panel test` → RC=1，`Tests 2 failed | 2002 passed (2004)`，失败为 W8（`.card > [data-action-row]` 规则缺失 / 顶层子节点不对）与 P4 白名单（模块里仍声明 `refreshBlock`）。
- GREEN 类型检查：`pnpm -C packages/dsh-cost-panel typecheck`（`tsc --noEmit`）→ RC=0，无输出。
- GREEN 全量测试：`pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 87 passed (87)`，`Tests 2004 passed (2004)`。
- 格式自查：`pnpm exec oxfmt --check` 对本次 3 个改动文件 → RC=0（`All matched files use the correct format.`）；`pnpm exec oxlint` 对改动源码 → 0 warning / 0 error。
- 命令原始输出：`task-back/impl-3.6.log`（首轮 RED 段 + 首轮 GREEN 段 + R2 RED 段 + R2 GREEN 段 + 两轮格式自查段，各带 RC）。
- 改动文件：
  - `packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css`（新增 `.card > [data-action-row]`：负 4px 外边距 + 顶边 0.5px 分隔线，注释写明 12 / 12 的来源与作用域依据）
  - `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx`（仅刷新动作行的注释补一句「仍是卡顶层子节点、线由样式模块挂在它身上」，渲染树与其他逻辑零改动）
  - `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`（新增 W8：结构 + 规则取值 + 作用域限定 + 真实量纲 + 复合块不叠线）
- 保留的既有覆盖：W1 动作行复用（卡内恰一个 `[data-action-row]`，`[data-refresh-action]` 仍为空）、W5 三类非布尔行形态、W6 共享字段行 72px 右内衬、W7 分组边界靠标题承载（`.instanceFields` 与路由 `.panel` 无 `border-top`，列表行 / 弹层头脚线保留）、实例增删链、分组标题门槛、空态与失败提示全部保持通过（全包 2004 例）。
- 稿面依据：`07-cost-panel.html:170` 刷新动作行 `cfg-action-row cfg-div`（同屏 `:814-817` 规格表记该线为「上 0.5px」，其余方向 `—`）；共用层 `.cfg-form` 无 gap、`.cfg-field { padding: 12px 0 }`（`assets/settings-form.css:149-163`）、`.cfg-action-row { padding: 12px 0 }`（`assets/components.css:1217-1225`）、`.cfg-card { gap: 0 }` 与 `.cfg-div { border-top: 0.5px solid var(--line-soft) }`（`assets/settings-form.css:413-426`）→ 稿面 12 / 12。
- F1 口径对应关系：取 (a)（抵消卡级 4px），W8 ⑤ 断言的公式为 `字段壳下内衬(12) + 卡级 gap(4) − 抵消量(4) = 动作行上内衬(12)`；不抵消时该式为 16 ≠ 12、(b) 口径在测试里转红，量纲含字段壳内衬，不再用「盒边 vs 内容」两套参照系互抵。
- 与 design 的一致性：`design.md:202` 的 `[data-cost-panel-card] > [data-action-row]` 与 `:270` 的顶层子节点列举均成立（`ActionRow` 回到卡顶层、无包裹层、无新 `data-*` 钩子）。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.6
- TASK_BRIEF: 成本面板配置卡按已同步 07 正式屏只在刷新频率字段与顶层刷新动作行之间补一条分隔线（0.5px、取共享层边界色），线位置与稿面同为 12 / 12；供应商实例卡、实例字段区、空态与额度路由等复合块保持既有外观、内部与边界都不叠新线；落线用 CSS-only 方案，`ActionRow` 保持卡顶层子节点，选择器由本模块哈希类限定、不外溢；W7 既有约束与分组标题、实例增删、空态、失败提示用例保持不变；本包测试补分隔线结构与真实量纲断言；全包测试与类型检查 RC=0。
- FILES_CHANGED: packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css, packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx, packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx
- REQUIREMENTS_CHECKED: 3.1, 3.2, 3.6, 3.8, 5.1
- DESIGN_CHECKED: 顶层分隔线语义与落点（design.md:31, 270）、成本面板刷新字段后紧接动作行绕开共享相邻规则（design.md:66）、成本面板样式文件落点（design.md:129）、需求追溯 3.1 / 3.6（design.md:197, 202）、W7 必须保持通过（design.md:282）、UI 契约 SC-6（ui-design.md:106-112）
- RED_PHASE_OUTPUT: 首轮 `pnpm -C packages/dsh-cost-panel test` → RC=1, Test Files 1 failed | 86 passed (87), Tests 2 failed | 2002 passed (2004)；R2（评审整改后的新断言对旧包裹层实现）→ RC=1, Tests 2 failed | 2002 passed (2004)；两轮失败点均为 W8 新断言与 P4 类名白名单（完整输出见 task-back/impl-3.6.log）
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`pnpm -C packages/dsh-cost-panel test` → RC=0, Test Files 87 passed (87), Tests 2004 passed (2004)；`pnpm exec oxfmt --check`（3 个改动文件）→ RC=0；`pnpm exec oxlint`（改动源码）→ 0 warning / 0 error
- CONCERNS: 评审 F1 / F2 已整改——撤销 `refreshBlock` 包裹层与 `data-*` 钩子（`ActionRow` 恢复卡顶层子节点，符合 design.md:202/:270），落线改为 `.card > [data-action-row]`（哈希类限定，属 3.4 F1 判据允许侧），间距取 REMEDIATION (a) 的 `margin-top: calc(-1 * var(--dcp-sp-4))`，W8 ⑤ 改为含字段壳内衬的真实量纲断言（24/12 与 16/12 均转红）。沿用 FYI-2 / FYI-3 提示：模块级「仅一条 border-top」断言对将来合法新边线是硬约束；样式断言沿 `process.cwd()` 定位源文件（换 cwd 会显式抛错而非静默通过）。`.log` 未纳入版本库。
- BLOCKER: 无
- EVIDENCE: src/client/components/settings/settings-card.module.css（`.card > [data-action-row]`：`margin-top: calc(-1 * var(--dcp-sp-4))` + 顶边 `0.5px solid var(--dsw-alias-border-l2)`）、src/client/components/settings/settings-card.tsx（渲染树零改动，仅注释）、tests/client/components/settings/settings.spec.tsx（W8 结构 / 规则取值 / 哈希类限定 / 真实量纲 / 复合块断言）、命令输出 task-back/impl-3.6.log
```
