# Brief: 20270101-cost-panel-token-usage-source

## Problem

`dsh-cost-panel` 当前的读数依赖事件流和旧 `session_usage` 口径：冷会话/历史会话读取与内存累积受限制，reasoning/routes 等拆分不完整，`seqFrom` / `coverage` / `complete` 的语义与旧测试绑定，不能如实区分未上报与零值。DSH 0.4.0 已提供 `tokenUsage` O(1) 投影、无盘 I/O 的 `getProjectionsFromCache()`、带 reasoning/routes 的 `deriveTurnTokenUsage()` 与 `sessionQuery` 冷读能力。

## Current State

- 事件流是主要来源，投影没有成为主路径；无投影缓存或存在缺口时缺少明确的兜底分流。
- `deriveTurnTokenUsage()` 仅对生命周期完整、可证明的 turn 返回读数，不能补未结束轮；投影只保留最后 `(turn, step)`，不含 reasoning。
- `session_usage` 的 `seqFrom` / `coverage` / `complete` 输出语义与旧口径耦合，测试、工具文档与 limits 需要同步。

## Desired Outcome

- 以 `tokenUsage` 投影与 `getProjectionsFromCache()` 为主，保留无 projcache 或缺口时的事件流兜底，避免内存线性累积。
- 接 `deriveTurnTokenUsage()` 取 reasoning/routes，并重定 `session_usage` 的 `seqFrom` / `coverage` / `complete` 语义，同步测试、工具文档与 limits。
- 保持「未上报 ≠ 0、覆盖不全如实暴露」；设计阶段明确输出语义（`B-Q4`）并给出与旧读数的关系。

## Scope

- **In**：`B-09`（`tokenUsage` 投影 + 冷读为主、事件流兜底、reasoning/routes、`session_usage` 语义、测试/文档/limits 同步）。
- **Design 内待定**：cost-panel 输出语义（`B-Q4`）。
- **Out**：其他非规则 spec；`B-18` P3 项；TTS 与规则面改动；生产代码实现、提交与推送（本规格只生成 requirements/research/design/tasks）。

## Source Pointers

- `tmp/entropy-reduction/规格地图.md`（非规则 04 所在行及 §3）
- `tmp/entropy-reduction/内容项清单.md`（§2.3、§2.6）
- `docs/todo/20261230-0.4.0-限制升级调查.md`（§2.2、§4 P2、§5）

## Constraints

- 项目启用 UI 设计门：需求阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 `false`。
- 必须保留投影不可用时的兜底路径与「覆盖不全如实暴露」口径；任何输出语义变化都要有旧口径对照与迁移影响。
- 只修改本规格目录内的规格产物；不写实现代码、不提交、不推远端。
