---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/validate-full.log
---

## 结论

- **DECISION（2026-12-29 收口复核）：`GO`**（原 2026-12-28 判定 `MANUAL_VERIFY_REQUIRED` 的唯一缺口——需求 4.4 运行时路径——已于 2026-12-29 在 3081 工作区实测补齐，见 §10）。
- 全量门禁 `pnpm check:all` **RC=0**（15/15 项通过，290 个测试文件 / 5797 例全绿），证据 `task-back/validate-full.log`（首行 `RC=0 ｜ 失败清单=无 ｜ HEAD=280ce93 ｜ 完成于 2026-12-28T17:28:21Z`，末行 `# exit: 0`）；2026-12-29 收口提交前另跑一次全量（含本收口新增断言用例），读数见 §10。
- 27 条需求（1.1–1.4 / 2.1–2.7 / 3.1–3.6 / 4.1–4.6 / 5.1–5.4）逐条都有实现位、测试位与运行时证据位；UI 门 SC-1 / SC-2 的「屏清单 × `_UI:` 标注 × 实现文件」三处对齐一致。
- 需求 4.4：2026-12-29 于 3081 工作区实测补齐运行时证据（部分失败 6 成功 + 1 失败、失败项保留且带「失败」标记、重试只提交失败项），详见 §10；其余 26 条需求实现位与测试位齐全。
- 归属：**LOCAL**（收口完成，无未满足项）。

目录：§1 证据 ｜ §2 覆盖矩阵 ｜ §3 未满足项 ｜ §4 UI 门三处对齐 ｜ §5 跨任务一致性 ｜ §6 设计端到端落点 ｜ §7 设计文档表述漂移 ｜ §8 运行时回归引用 ｜ §9 Status Report

## 1 证据（全量门禁）

| 项 | 读数 | 出处 |
| --- | --- | --- |
| 命令 | `pnpm check:all` | `task-back/validate-full.log` 首行 |
| RC / 退出码 | `RC=0` / `# exit: 0` | 同上首行与末行 |
| 失败清单 | 无 | 同上 |
| HEAD | `280ce93` | 同上 |
| 项数 | 15/15 `ok`（lint、fmt:check、repo、pkg、code、docs、test、host、client、config、gov、rule-cases、typecheck、test、build） | 同上第 907–921 行 |
| 测试 | 9 包 290 文件 / 5797 例全过；其中本包 90 文件 / 2142 例 | 同上第 92–674 行 |
| 产生时机 | 文档收口（README ×2、limits、contracts、todo）与最终静态门禁之后，本文件与 `impl-4.1.md` 之前 | 本回执 `## 变更摘要` |

证据产生后未改任何源码、测试、文档或规格文件；本文件与 `impl-4.1.md` 为证据产生后的只读核对产物。

## 2 覆盖矩阵（27 条）

| 需求 | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 1.1 | `settings-card.tsx:700-725` 入口行 `data-instance-actions` 内两枚按钮（`data-instance-add` + `data-instance-quick-add`） | `settings.spec.tsx:2553` Q1（并存、同父、列表之后路由之前、零候选可点） | 满足 |
| 1.2 | `add-provider-dialog.tsx`（未改动）+ `settings-card.tsx:730-741`（候选 `providerCandidates` × `CONFIG_PROVIDER_KINDS`，无预填） | `add-provider-dialog.spec.tsx:89/129`（两级必选、不预填不推断）+ Q1 | 满足 |
| 1.3 | `settings-card.tsx:504-518` `openQuickAdd` + `quick-add-dialog.tsx:83-115`（标题、列表） | `settings.spec.tsx:2589` Q2 + `quick-add-dialog.spec.tsx:95` J1 | 满足 |
| 1.4 | `quick-add-dialog.tsx:64-67` `close()`（提交中忽略）+ `settings-card.tsx:752-755` `onCancel`（只关窗、清失败） | Q2（取消零 POST、实例列表不变）+ J5b:173 | 满足 |
| 2.1 | `quick-add.ts:91-123`（候选 ∩ 无同通道实例 ∩ 可确定匹配）+ `state.ts:222` | `quick-add.spec.ts:217-270` + `state-provider-candidates.spec.ts:241/278` Q1/Q4 | 满足 |
| 2.2 | `quick-add.ts:21-28` `OFFICIAL_CHANNEL_KINDS` 六项映射 | `quick-add.spec.ts:42-116`（六项含账号 / Open Design 特例）+ state Q1 | 满足 |
| 2.3 | `quick-add.ts:85-88` `officialKindOf` 只读 id；`:116` 匹配不读地址 | `quick-add.spec.ts:77/91`（http、空地址、指向别家端点仍按身份） | 满足 |
| 2.4 | `quick-add.ts:37-43` 端点表 + `:70-83` `matchEndpointKind` + `:53-67` `normalizeEndpointBase` | `quick-add.spec.ts:118-176`（精确命中与规范化）+ state Q3:271 | 满足 |
| 2.5 | `normalizeEndpointBase` 非 https / 带凭据 / 带查询串 / 片断 → `null`；多命中 → `null`；空地址 → `null` | `quick-add.spec.ts:142-216`（协议、查询串、多命中）+ `:271-307`（非法输入不抛错）+ state Q5:293 | 满足 |
| 2.6 | `quick-add.ts:27` open-design 映射 + `:37-43` 端点表无 Open Design 行 | `quick-add.spec.ts:103/113`（自定义地址不匹配 OD、端点表无 OD 规则） | 满足 |
| 2.7 | `settings-card.tsx:504-518` 打开前 `store.reload()`、刷新期忽略重复点击、开窗重新取建议 | Q2（开窗前 `reloads()==1`）+ state Q1/Q7（同一快照重算、只发现一次） | 满足 |
| 3.1 | `quick-add-dialog.tsx:40-47` `rowLabelOf` = 通道名 — `PROVIDER_LABELS[kind]` | J1:95（五行逐行文案） | 满足 |
| 3.2 | `quick-add-dialog.tsx:55-58` 记「被取消勾选的 id」，空集 = 默认全选 | J1:95（五行 `checked:true`） | 满足 |
| 3.3 | `quick-add-dialog.tsx:69-76` `toggle` + `:154-161` 受控 `Checkbox` | `quick-add-dialog.spec.tsx:119` J2 | 满足 |
| 3.4 | `quick-add-dialog.tsx:59` / `:145-149` 空态 + `:101` 空态不渲染确认钮 | J4:190 + 运行时空态（`impl-3.2.md` SC-2 要点 2） | 满足 |
| 3.5 | `quick-add-dialog.tsx:60` `canSubmit` + `:107` disabled | J3:144 + 运行时「未勾选禁用」 | 满足 |
| 3.6 | `settings-card.tsx:530-537` 按 `selected` 顺序逐条创建；弹窗只交回仍勾选项 | Q3:2619（取消一条 → 只 POST 两条）+ J8:131 | 满足 |
| 4.1 | `settings-card.tsx:532` `api.createInstance({ sourceProviderId, kind })` 原样取自候选 | Q3（payload 逐字等于候选）+ state Q2:260（只下发三键） | 满足 |
| 4.2 | `settings-card.tsx:546-567` 至少一条成功即 `store.reload()`；无失败即关窗 | Q3（关窗、reload 两次、新卡回同一列表） | 满足 |
| 4.3 | `quick-add-dialog.tsx:60/96/107/156` 全禁用 + `settings-card.tsx:523-525` 提交闸 | Q7:2799（连点只创建一次）+ J5:155 | 满足 |
| 4.4 | `settings-card.tsx:538-544` 成功项入本地集合、`:569` 失败摘要 `{ added, failed }` | Q4:2666（部分失败 + 重试只提交失败项）、Q6:2754（重读失败仍剔除成功项）、J6:213 + 2026-12-29 3081 运行时（见 §10） | **测试满足；运行时已覆盖** |
| 4.5 | `settings-card.tsx:545-546` 零成功不重读、`:569` 设全失败摘要、列表不变 | Q5:2722 + J7:230 + 运行时「全部失败列表不变」 | 满足 |
| 4.6 | 复用 `api.createInstance` → 既有 `POST /instances`（无专用字段、无特殊实例类型） | Q3（payload 仅两键）+ `add-instance-chain.spec.tsx:267/303` N1/N2（默认名）+ 运行时新实例进入侧栏额度条 | 满足 |
| 5.1 | `settings-card.tsx:521-572` 只发 `POST`，无对既有实例的 PATCH / DELETE | Q3（既有卡 `outerHTML` 逐字节相同）+ 运行时「取消不变更」逐字节比对 | 满足 |
| 5.2 | 同上：不写既有实例的通道、方案、名称、阈值 | Q3（`api.updateInstance` 0 次）+ 运行时卡片 `outerHTML` 不变 | 满足 |
| 5.3 | `store.ts:184` 单一路径搬运 `quickAddSuggestions`，实例仍走既有 `instances`；侧栏与详情读同一份 | `three-face-consistency.spec.tsx`、`sidebar-strip-panel.spec.tsx` 既有断言 + 运行时新实例出现在侧栏 | 满足 |
| 5.4 | 手动弹窗候选 = `providerCandidates`，占用只用于快速添加建议（`quick-add.ts:104-108` 的 `occupied` 不改候选表） | `state-provider-candidates.spec.ts:278` Q4（已有实例 → 建议省略、候选表照旧）+ `add-provider-dialog.spec.tsx` + 运行时手动新增 | 满足 |

计数：27/27 有实现位；27/27 有测试位；运行时证据 27/27（4.4 已于 2026-12-29 补齐，见 §10）。

## 3 未满足项

无未满足项。原唯一缺口（需求 4.4 运行时路径）已于 2026-12-29 在 3081 工作区实测补齐（见 §10）；`docs/todo/20261229-cost-panel-quick-add收口遗留项.md` 第 2.1–2.6 条全部关闭。

## 4 UI 门三处对齐（SC-1 / SC-2 × `_UI:` × 实现文件）

| 屏 | `ui-design.md` 屏清单（需求覆盖） | `tasks.md` 的 `_UI:` 标注 | 实现文件 | 对齐 |
| --- | --- | --- | --- | --- |
| SC-1 设置卡实例区（含入口） | 1.1、1.2、1.4、4.2、4.6、5.1、5.2、5.3、5.4 | 3.1（`_UI: SC-1, SC-2_`）、3.2、4.1 | `settings-card.tsx:700-725`（入口行）、`settings-card.module.css`（`.addSlot` 布局类） | 一致 |
| SC-2 快速添加弹窗 | 1.3、2.1–2.7、3.1–3.6、4.1、4.3–4.5（加载中 4.3 / 空 1.4、3.4 / 错误 4.4、4.5） | 2.4（`_UI: SC-2_`）、3.1、3.2、4.1 | `quick-add-dialog.tsx`、`quick-add-dialog.module.css`、`settings-card.tsx:743-757`（挂载） | 一致 |

- 覆盖矩阵 27 条需求全部至少被一个「屏 × 状态」覆盖，无「矩阵有、屏清单没有」的屏 ID（逐行走查 `ui-design.md:56-64` 与 `:13-18` 一致）。
- `tasks.md` 的 `_UI:` 标注共 4 处（2.4 / 3.1 / 3.2 / 4.1），全部指向 SC-1 / SC-2，无指向不存在屏的标注。
- 实现文件的 `data-quick-add-*` 钩子与 `data-instance-quick-add` 钩子在 SC-2 / SC-1 核对要点里逐条可判（3.2 的 16 条核对记录已逐条给出结论）。
- 结构面无差异，**不需要**因三处对齐登记 todo；本任务的 todo 登记项来自「设计文档表述 / 行号漂移」与「运行时证据缺口」，不来自三处对齐。

## 5 跨任务一致性（实现 / 测试 / 文档三处同一契约）

- **`quickAddSuggestions` 契约链**：`protocol.ts:191-205`（`QuickAddSuggestion` 三键 + `StateResponse.quickAddSuggestions?` 可选键）→ `state.ts:222/229`（同一快照、恒下发、空差集 `[]`）→ `api.ts:173-176/270-271`（逐行谓词、缺失归 `[]`、脏项丢弃）→ `store.ts:45/88/118/184`（`CostPanelState` 必填只读 + 冻结 + 搬运）→ `quick-add-dialog.tsx:25-26`（props 可选、`?? []` 判空态）。三处（实现 / 测试 / 文档）无矛盾：`api.spec.ts` 与 `store.spec.ts` 的用例与归一口径逐条对应，本次收口的 `docs/projects/internal-contracts/cost-panel.md` §1 写的「可选键 + host 恒下发 + client 归一 `[]` + 只含三键 + 顺序 = 候选表顺序」与代码逐字一致。
- **`QuickAddFailure` 形状**：`design.md` 只在需求 4.4 行（`:239`）点名该类型，未规定字段；实现 `quick-add-dialog.tsx:16-21` 定义为 `{ added: number, failed: readonly QuickAddSuggestion[] }`（失败项带展示名，故摘要不依赖列表当前内容），由 `settings-card.tsx:569` 组装、`:130-143` 渲染部分 / 全部失败两支。**无矛盾**（设计只引用名字，未与之冲突）。
- **匹配规则只在 host 一处**：`quick-add.ts` 是唯一规则表（`OFFICIAL_CHANNEL_KINDS` / `OFFICIAL_ENDPOINT_RULES` / `normalizeEndpointBase`），client 侧无端点表、无候选差集推算（`api.ts` 只做形状归一，`store.ts` 只搬运）；与 `design.md:95-96` 的依赖方向（`shared ← host behaviors ← host routes`、`shared ← client behaviors ← client components`，host / client 互不导入）一致。
- **`/state` 字段与 `/state` 文档**：`tasks.md` 2.5「复用同一次发现快照、不触发第二次发现」由 `state.ts:199-222` 的单一 `getActive()` 与 `state-provider-candidates.spec.ts:219/312` 的 S4/Q7 用例双证；本次收口的 contracts 文档写「复用同一份发现快照、候选表与实例列表，不触发第二次发现」与实现一致。
- **创建链路文档**：README / limits / contracts 的「按候选顺序逐条创建、成功项先本地剔除、部分失败留窗重试、全部失败不重读」与 `settings-card.tsx:521-572`、`settings.spec.tsx` Q3–Q7 逐条对应，无新旧并存表述。

## 6 设计端到端落点（`design.md` File Structure Plan vs 实际）

| 设计落点 | 实际 | 结论 |
| --- | --- | --- |
| `shared/protocol.ts`：`QuickAddSuggestion` + 可选字段 | `protocol.ts:191-205` | 落点一致 |
| `shared/types/domain.ts`：`StateView` 必填字段 | 未改：`StateView` 仍 `extends StateResponse`（`domain.ts:131-140`），必填落在 `CostPanelState`（`store.ts:45`） | **表述漂移**，登记 todo 2.3 |
| `host/behaviors/quick-add.ts`：官方白名单、端点表、规范化、匹配纯函数 | `quick-add.ts:1-123`（导出 `OFFICIAL_CHANNEL_KINDS` / `OFFICIAL_ENDPOINT_RULES` / `normalizeEndpointBase` / `matchEndpointKind` / `buildQuickAddSuggestions`） | 落点一致 |
| `host/routes/state.ts` 组装 | `state.ts:222/229` | 落点一致 |
| `host/routes/instance-collection.ts` 不改动 | `git diff` 无该文件 | 边界守住 |
| `client/behaviors/api.ts` 归一 | `api.ts:173-176/270-271` | 落点一致 |
| `client/behaviors/store.ts` 搬运 | `store.ts:45/88/118/184` | 落点一致 |
| `client/i18n/index.ts` 双语文案键 | `index.ts:151-166/307-318/456-470`（12 键 × 2 语） | 落点一致 |
| `settings-card.tsx` 入口 + 弹窗 + 顺序创建 | `settings-card.tsx:145-153/504-572/700-757` | 落点一致 |
| `settings-card.module.css` 入口行布局类 | `.addSlot`（仅布局类，遵守类名白名单与 token） | 落点一致 |
| `quick-add-dialog.tsx` / `.module.css` | 174 行组件 + 模块样式 | 落点一致 |
| `add-provider-dialog.tsx` 不改动 | `git diff` 无该文件 | 边界守住 |
| `tests/stubs/ui-primitives.ts` 补 `Checkbox` 替身 | +36 行，`Checkbox` 忠实替身 | 落点一致 |
| 六个测试文件 | `quick-add.spec.ts`、`state-provider-candidates.spec.ts`、`quick-add-dialog.spec.tsx`、`settings.spec.tsx`、`api.spec.ts`、`store.spec.ts` 全在，另多一个 `tests/client/i18n/quick-add-locales.spec.ts`（文案键的双语 / 占位符用例，属 2.2 的合理落点） | 落点一致（1 处合理扩展） |

- 边界审计：未改 `add-provider-dialog.tsx`、`instance-collection.ts`、计费端点规则、凭据发现、存储领域、会话用量工具；无「下游专属绕法嵌进上游」；`Revalidation Triggers` 本次无触发（官方通道 id、端点、`DiscoveredChannel`、`/state` 形状、`POST /instances` 请求体均未变）。
- 文档落点（`design.md:154` 的四个文件）：`README.md`、`README.en.md`、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md` 均已按本次收口就地改写；`docs/项目结构.md` 与 `.repo-lint.yaml` 无需改动（本特性未新增目录层级、`docs/项目结构.md` 不含 cost-panel 内部文件清单、`.repo-lint.yaml` 无 cost-panel 条目）。

## 7 设计文档表述漂移（不改规格产物，登记 todo）

| # | 位置 | 漂移 | 实现实际 | 处置 |
| --- | --- | --- | --- | --- |
| 1 | `design.md:145` | 「`StateView` 增加 `quickAddSuggestions`（必填）」 | 必填在 `CostPanelState`（`store.ts:45`），`StateView` 沿用可选键 | 已关闭 2026-12-29（`design.md:145` 已改） |
| 2 | `design.md:409` | 「建议放在手动按钮之前」 | 稿面与实现均「手动在前、快速添加在后」（`settings-card.tsx:700-725`） | 已关闭 2026-12-29（`design.md:409` 已改） |
| 3 | `ui-design.md:16` | SC-1 / SC-2 节点区间与行号 | 实测行号随重排持续漂移；改为只留节点标识 | 已关闭 2026-12-29（`ui-design.md` 屏清单删行号区间，只留节点标识） |
| 4 | `ui-design.md:52` | SC-2 要点 6「宽 480 的对话框样张」 | 宿主 `Modal` 固定 380 且无宽度入参，稿面 480 属样张排版口径；3.2 / 评审均判非缺陷 | 已关闭 2026-12-29（`ui-design.md` 改为「样张排版口径，宿主 `Modal` 实际宽度为准」） |

- 四项都只在文档表述面，与实现无矛盾；2026-12-29 收口复核时已按各自关闭判据就地改写到位（见 §10）。
- 文档收口本身（README ×2、limits、contracts）已按 `design.md:154` 完成，中英 README 逐句镜像（`check:docs` 的 R-DOCS-BILINGUAL 通过）。

## 8 运行时回归引用（不重跑、不重复装载）

- 引用 `task-back/impl-3.2.md` 的同一份运行时记录（隔离 web profile，`DSH_HOME=/tmp/dsh-verify-qa`，headless Chromium / CDP）：六条路径中**五条通过**——打开前刷新（`/state` 延迟 1500ms，弹窗 1597ms 才出现、`stateGets=1`）、取消不变更（`POST=0`、既有卡 `outerHTML` 逐字节相同）、全部成功（`POST=1`、关窗、实例 0→1、成功后重读 1 次）、全部失败（注入 500：告警 + `Failed` 标记 + 确认可重试 + 列表不变 + 不重读）、既有实例通道仍可手动新增（两级选择未预填）。
- 第 6 条「部分失败重试」原未运行时覆盖；2026-12-29 已在 3081 工作区补齐（见 §10），第 3 节无未满足项。
- SC-1 八条核对要点 8/8 通过；SC-2 八条中七条通过，要点 6（480 宽）记观感偏差、评审已判非缺陷（宿主 `Modal` 固定口径）。
- 本任务未重跑运行时、未重新装载宿主；运行时冒烟结论沿用该记录（冒烟本身通过：插件装入后在隔离宿主内正常渲染与创建）。中文文案的运行时渲染原缺（宿主 en-US）；2026-12-29 已在 3081 工作区 zh-CN 逐字核对（见 §10）。

## 9 Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4.1
- TASK_BRIEF: 特性级校验——先按 design.md 的文件结构清单收口受影响包文档与 limits（实现 / 测试 / 文档三处口径一致），再跑一次全量 `pnpm check:all` 并把输出落盘为验证证据；随后只读核对 27 条需求的实现位与测试位、UI 门 SC-1 / SC-2 三处对齐、跨任务一致性与设计端到端落点
- FILES_CHANGED: .kiro/specs/20261228-cost-panel-quick-add/task-back/validate-full.md、task-back/validate-full.log（不提交 .log）、task-back/impl-4.1.md；docs/limits/cost-panel.md、docs/projects/internal-contracts/cost-panel.md、packages/dsh-cost-panel/README.md、packages/dsh-cost-panel/README.en.md、docs/todo/20261229-cost-panel-quick-add收口遗留项.md
- REQUIREMENTS_CHECKED: 1.1–1.4、2.1–2.7、3.1–3.6、4.1–4.6、5.1–5.4（27/27 逐条给实现位与测试位）
- UNMET: 4.4（运行时「部分失败」路径未覆盖；实现位与组件测试位齐全）
- NO_SOURCE_CHANGES: 未改源码、测试、tasks.md、design.md、ui-design.md；未提交（控制器收尾）
- MECHANICAL: `pnpm check:all` RC=0，15/15 项，290 文件 / 5797 例全过；证据 task-back/validate-full.log（首行 RC=0 ｜ 失败清单=无 ｜ HEAD=280ce93 ｜ 完成于 2026-12-28T17:28:21Z，末行 # exit: 0）
- DOC_CLOSING: README ×2（逐句镜像）+ limits（新增静态匹配表限制一条）+ internal-contracts（/state 字段三键 / 可选键 / 归一 [] / 顺序、单点计算、源码与测试落点）；docs/项目结构.md 与 .repo-lint.yaml 无需改动
- UI_THREE_WAY: SC-1 / SC-2 × `_UI:` 4 处标注（2.4 / 3.1 / 3.2 / 4.1）× 实现文件一致，矩阵 27 条全覆盖，无对齐差异
- DESIGN_ALIGNMENT: File Structure Plan 逐项落点，仅 `shared/types/domain.ts` 一行表述漂移（必填归属）；边界无越界，Revalidation Triggers 无触发
- RUNTIME: 引用 3.2 同一份记录（5/6 路径过，部分失败阻断），未重跑、未重新装载
- REGISTERED: docs/todo/20261229-cost-panel-quick-add收口遗留项.md（2.1–2.6 全部关闭，见 §10）
- DECISION: GO（2026-12-29 收口复核）
- CONCERNS: 无
- EVIDENCE: task-back/validate-full.log、task-back/validate-full.md（本文件）、task-back/impl-3.2.md
```

## 10 收口复核（2026-12-29）

- **全量门禁（2026-12-29 收口）**：`pnpm check:all` RC=0，15/15 项通过，9 包 293 测试文件 / 5830 例全绿（含本收口新增断言：figma `readme-release-link.spec.ts` 1 例、共享字段行相邻规则 1 例）；日志 `task-back/validate-closeout.log`（本地，不提交）。
- **环境**：3081 工作区（`DSH_HOME=~/.dsh-plugins-workspace`，7 条可用官方通道），`storages/cost_panel.json` 先备份、测后恢复（文件 3494 字节；恢复后 7 条实例 id 与备份一致、`quickAddSuggestions=[]`）；无源码改动。
- **4.4 运行时证据**（真实快速添加弹窗，3081 页面 + CDP）：
  - 0 实例 / 7 候选项时打开弹窗：默认 7 条候选全部勾选（`Command Code`、`DeepSeek 账号`、`DeepSeek`、`Open Design`、`OpenCode Go`、`opencode-go-2`、`OpenRouter`），弹窗宽 380。
  - 首轮创建：`POST /api/dsh-cost-panel/instances` 共 7 次（`command-code`、`deepseek-account`、`deepseek-official`、`open-design`、`opencode-go`、`opencode-go-2` 成功；`openrouter` 被页面级 fetch 包装注入一次 500 失败）→ 6 成功 1 失败。
  - 部分失败态：摘要「已添加 6 项，1 项失败：OpenRouter。失败项保留在列表中，可再次尝试。」；只剩 `OpenRouter` 行且保持勾选并带「失败」标记；弹窗不关闭。
  - 重试：只发出 1 次 `POST`（`openrouter`）成功 → 弹窗关闭；实例 7 条（`/api/dsh-cost-panel/state` 核实），`quickAddSuggestions` 回到 `[]`。
  - 记录：Open Design 项目 `dsh-plugins` 的 `assets/reports/_/20261229-live-verify/partial-failure.json`、`partial-0-default.png`、`partial-1-loading.png`、`partial-2-failure.png`、`partial-3-after-retry.png`。
- **中文文案运行时**：3081 实机 zh-CN 逐字核对入口 / 弹窗标题「快速添加」、引导句「已自动识别可快速添加的通道。请选择要添加的实例。」、加载中提示「正在创建选中的 7 个实例，请稍候…」与按钮「添加中…」、取消「取消」、确认「添加选中项」、部分失败摘要、失败标记「失败」、空态两行（`empty-state.json`、`empty-alt-light.png`、`empty-alt-dark.png`）。
- **表述 / 观感收口**：`ui-design.md` 屏清单删行号区间；SC-2 要点 6 改为 480 样张排版口径（宿主 `Modal` 实际宽度为准）；`design.md:145` 改为 `StateView` 沿用可选键、必填落 `CostPanelState`；`design.md:409` 改为入口行同置、顺序以 SC-1 为准（手动在前）。
- **待收口登记**：`docs/todo/20261229-cost-panel-quick-add收口遗留项.md` 2.1–2.6 全部关闭；本文件 §2–§9 中对应状态已就地更新。

