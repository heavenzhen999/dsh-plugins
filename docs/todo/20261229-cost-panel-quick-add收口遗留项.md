# 已关闭：成本面板快速添加收口遗留项

> 状态：**已关闭**（2026-12-29：2.1 运行时路径已实测补齐，2.2–2.6 表述与中文文案已收口，`20261228-cost-panel-quick-add` 的 4.1 / 4.2 结论更新为 `GO`）
> 类型：承接 ｜ 落点：无（登记项分属规格文档表述、运行时验证环境与宿主 `Modal` 观感，无单一仓内落点；承接方逐条见第 2 节）

## 1 前因

`20261228-cost-panel-quick-add` 的 4.1 做特性级校验：全量 `pnpm check:all` 通过、27 条需求（1.1–1.4 / 2.1–2.7 / 3.1–3.6 / 4.1–4.6 / 5.1–5.4）逐条有实现位与测试位、UI 门 SC-1 / SC-2 的屏清单 × `tasks.md` 的 `_UI:` 标注 × 实现文件三处对齐一致；但 `tasks.md` 3.2 要求的「部分失败重试只处理失败项」运行时路径未覆盖，且设计与契约文档存在 5 项表述 / 行号 / 观感漂移。

按 `.kiro/settings/rules/ui-design-gate.md` §八「收尾三处对齐」与 `tasks.md` 4.1 的判据（存在未覆盖项或对齐差异时结论不得为 `GO`），4.1 结论定为 `MANUAL_VERIFY_REQUIRED`，差异逐条登记于本档，由后续承接方收口。处理口径与相邻规格 `20261219-config-page-panel-refine` 在 `docs/todo/20261228-配置页面板收口遗留项.md` 一致：本档只登记，不改动任何源码、测试或规格产物。

实测读数见 `.kiro/specs/20261228-cost-panel-quick-add/task-back/validate-full.md` 的对应小节与 `task-back/impl-3.2.md`、`task-back/review-3.1.md`、`task-back/review-3.2.md`。

## 2 登记项与承接方

### 2.1 「部分失败」创建路径（已关闭 2026-12-29）

- **差异**：`tasks.md` 3.2 要求在可用宿主或隔离环境做运行时回归覆盖六条路径，其中「部分失败重试只处理失败项」实测无法构造——隔离 profile 只有 1 条官方候选（`deepseek-account` 账号类直接可选，`deepseek-official` 因无凭据进不可选条目），造不出「≥1 成功 + ≥1 失败」。该路径目前只由组件测试承担，无运行时证据。
- **位置与证据**：`task-back/impl-3.2.md` 的「阻断与缺件」第 1 条与 SC-2 核对要点 4；实现位 `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx:521-572`（顺序创建、失败聚合、成功项本地剔除）；测试位 `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` 的 Q4（`added=2 / failed=1`、失败行保留勾选、重试只提交失败项）与 Q6（重读失败仍剔除成功项）；设计侧要求见 `design.md:503`、`design.md:509`。
- **收口（2026-12-29）**：已关闭。3081 工作区（`DSH_HOME=~/.dsh-plugins-workspace`，7 条可用官方通道、0 实例）浏览器走真实快速添加弹窗：默认 7 条候选 → 点「添加选中项」→ 仅 `openrouter` 的 `POST /api/dsh-cost-panel/instances` 被页面级 fetch 包装注入一次 500（其余 6 条真实成功）→ 摘要「已添加 6 项，1 项失败：OpenRouter。失败项保留在列表中，可再次尝试。」→ 失败行保留勾选并带「失败」标记 → 重试只发 1 次 `POST`（OpenRouter）→ 弹窗关闭、实例 7 条。记录：Open Design 项目 `dsh-plugins` 的 `assets/reports/_/20261229-live-verify/partial-failure.json` 与 `partial-0-default.png`~`partial-3-after-retry.png`；`task-back/validate-full.md` §10 已记。环境改动前后用 `storages/cost_panel.json` 备份 / 恢复，测后回到原 7 条实例。

### 2.2 弹窗实测宽 380 与稿面样张 480 不一致（观感备注，评审已判非缺陷；已关闭 2026-12-29）

- **差异**：隔离宿主实测快速添加弹窗壳宽 380px，`ui-design.md:52` 的 SC-2 样张为 `.dialog.spec-w-480`。评审已裁为非缺陷：宿主 `Modal` 固定 `width: min(380px, 100%)` 且 props 无宽度入参，稿面 480 来自样张排版工具类，`ui-design.md:73` 又把宿主组件自身样式排除在本轮改动面外。
- **位置与证据**：`task-back/impl-3.2.md` SC-2 核对要点 6；`task-back/review-3.2.md:33` 的裁决与 `:45` 的 FYI；实现侧 `packages/dsh-cost-panel/src/client/components/settings/quick-add-dialog.module.css` 不设宽度。
- **收口（2026-12-29）**：已关闭。`ui-design.md` SC-2 核对要点 6 已就地改为「弹窗宽 480 为样张排版口径（宿主 `Modal` 实际宽度以其自身口径为准）」；3081 实机复测弹窗宽 380px。

### 2.3 `design.md:145` 把快速添加字段的「必填」归到 `StateView`，实现归到 `CostPanelState`（已关闭 2026-12-29）

- **差异**：`design.md:145` 写「`StateView` 增加 `quickAddSuggestions: QuickAddSuggestion[]`（client 归一后的必填字段）」。实测 `StateView` 只 `extends StateResponse`（`packages/dsh-cost-panel/src/shared/types/domain.ts:131-140`），字段仍是 `StateResponse.quickAddSuggestions?` 的可选键（`packages/dsh-cost-panel/src/shared/protocol.ts:205`）；「归一后必填」落在 client 状态 `CostPanelState.quickAddSuggestions`（`packages/dsh-cost-panel/src/client/behaviors/store.ts:45`），与 `design.md:467`「客户端归一后必填数组，缺省 `[]`」一致。属表述归属漂移，实现与设计意图（旧 host 兼容走可选键 + client 归一）无矛盾。
- **位置与证据**：`task-back/validate-full.md` 的「设计文档表述漂移」小节；`tests/client/behaviors/store.spec.ts` 的「字段缺失 → `[]`」用例。
- **收口（2026-12-29）**：已关闭。`design.md:145` 已改为「`StateView`（`extends StateResponse`）沿用可选键 `quickAddSuggestions?`；client 归一后的必填落在 `CostPanelState`」，与 `:467` 自洽。

### 2.4 `design.md:409` 的 DOM 顺序措辞与稿面按钮顺序相反（已关闭 2026-12-29）

- **差异**：`design.md:409` 写「建议放在手动按钮之前」。稿面 `07-cost-panel.html` 的 `.spec-btn-row`（浅 L384–387、深 L639–642）与实现（`settings-card.tsx:700-725`，`data-instance-add` 在前、`data-instance-quick-add` 在后）都是「新增 Config Provider」在前、「快速添加」在后。同句末已写「具体 DOM 顺序以 `ui-design.md` 的 SC-1 核对要点为准」，故实现不违规，仅前半句的括注易被读成硬约束。
- **位置与证据**：`task-back/review-3.1.md:32` 的合规性裁决；`tests/client/components/settings/settings.spec.tsx` 的 Q1（两枚按钮同父、顺序按实现）。
- **收口（2026-12-29）**：已关闭。`design.md:409` 已改为「同置于实例列表末尾的入口行（`data-instance-actions`）；DOM 顺序以 `ui-design.md` 的 SC-1 核对要点为准（现稿为手动在前、快速添加在后）」，不再有「放在手动按钮之前」的指向。

### 2.5 `ui-design.md:16` 的稿面节点行号已漂移（已关闭 2026-12-29）

- **差异**：`ui-design.md:16` 给 SC-1 的节点区间 `L445–L448`、`L635–L638`，实测 `.spec-btn-row` 在 `07-cost-panel.html` 的 L384–387（浅）/ L639–642（深），L445–448 现为另一组「新增条目」按钮；SC-2 区间写 `L1043–L1342`，实测五个样张 `.dialog.spec-w-480` 从 L1090 起、五个标题节点落在 L1092–1342。**节点标识（`.spec-btn-row`、`#quick-add-title-*`）全部可解析**，实现照稿面无误，只是行号区间不准。
- **位置与证据**：`task-back/review-3.1.md:45`；本次收口时以 `grep -n "spec-btn-row\|quick-add-title" 07-cost-panel.html` 复核。
- **收口（2026-12-29）**：已关闭。`ui-design.md` 屏清单 SC-1 / SC-2 行已删去行号区间，只留节点标识（`.spec-btn-row`、`#quick-add-title-*`）。

### 2.6 中文文案未在运行时渲染（已关闭 2026-12-29）

- **差异**：隔离宿主语言为 `en-US`，改写宿主语言偏好后 `html lang` 仍未切换，故快速添加的中文文案（入口、引导句、空态、取消 / 确认、创建中、失败摘要）只有字典与单测证据，无运行时逐字证据。
- **位置与证据**：`task-back/impl-3.2.md` 的「阻断与缺件」第 2 条；测试位 `packages/dsh-cost-panel/tests/client/i18n/quick-add-locales.spec.ts`（Q1 键集合、Q2 中文逐字、Q3 占位符齐备、Q4 填充）与 `tests/client/i18n/copy-audit.spec.ts`。
- **收口（2026-12-29）**：已关闭。3081 实机 zh-CN 逐字核对：入口「快速添加」、弹窗标题「快速添加」、引导句「已自动识别可快速添加的通道。请选择要添加的实例。」、创建中提示「正在创建选中的 7 个实例，请稍候…」与按钮「添加中…」、取消「取消」、确认「添加选中项」、部分失败摘要、失败标记「失败」、空态两行（此前已核）均与 `src/client/i18n/index.ts` 中文一致。记录同 2.1 目录（`partial-*.png`、`empty-alt-*.png`、`empty-state.json`、`partial-failure.json`）。

## 3 已知外置项（不计本 feature 阻断）

- **运行时不变量**：`task-back/impl-3.2.md` 的运行时记录取自隔离 profile（`DSH_HOME=/tmp/dsh-verify-qa`，用完已删除），截图与 DOM 采样留在系统临时目录、随清理消失。复现只需按该回执「运行时回归记录」的命令重跑，不构成长期缺口。
- **截图未入 Open Design 资产目录**：沙箱拒绝写工作区外路径（`Operation not permitted`），属执行环境限制而非实现缺陷；需要归档时由有工作区外写权限的会话搬运。

## 4 收口判据

- 第 2 节任一项关闭须同时满足：差异消除或表述改写到位、`pnpm check:all` 全绿、`.kiro/specs/20261228-cost-panel-quick-add/task-back/validate-full.md` 对应行状态更新。
- 2026-12-29：第 2 节 2.1–2.6 已全部关闭（2.1 运行时证据见上，2.2–2.6 表述 / 文案收口已落盘），`validate-full.md` 的 4.1 / 4.2 结论随之更新为 `GO`；本档归档。
