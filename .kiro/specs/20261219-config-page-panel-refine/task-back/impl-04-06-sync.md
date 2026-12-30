---
STATUS: READY_FOR_REVIEW
TASK: 04-06-sync
RC: 0
EVIDENCE: assets/briefs/_/04-06-config-fields-sync.md、assets/reports/_/04-ui-plus.md、assets/reports/_/06-open-in-editor.md、assets/reports/_/04-06-verify-shots/
---

## 变更摘要

1. 用户 2026-12-28 裁决落稿：配置页字段数以代码现状为准（`dsh-ui-plus` 1 字段 0 线、`dsh-open-in-editor` 2 字段 1 线），取代 2026-12-20「04 保留旧两字段 / 06 保留旧三字段」的稿面口径。
2. 两份 OD 正式屏经 Open Design 生成器两次独立 run 改稿：`04-ui-plus.html`（run `d0beafb3`，505 → 387 行）、`06-open-in-editor.html`（run `947dc42b`，470 → 454 行）。
3. 04：浅 / 深两画布各删「显示模型徽章」字段整块，删下拉展开态样张与 D 节「运行期界面」，配置节只剩「启用侧栏样式修正」；卡内 0 条字段间线；深色画布改「深色 · 已关闭」（开关关、恢复默认可点）。几何表 15 行不动。
4. 06：浅 / 深两画布各删「注入编辑器行」整块与 5 处描述指称，保留「覆盖会话打开菜单」→「工作区菜单打开行」两字段与顺序；两字段行之间恰 1 条线，来源仍是共用规则 `.cfg-field + .cfg-field`（页内 `.cfg-div` 节点 0、`hr` 0）；深色画布改「深色 · 两项关闭」。几何表 14 行不动。
5. 未改共用层四份 CSS、其它 7 屏、几何表任何一行；`screens.md` 两行状态列与收口说明同步，读数不变（`04` 15 行、`06` 14 行）。

## 证据明细

### 派发与产物

| 屏 | runId | agent / model | status | artifactCount | artifactPaths | 体量 |
| --- | --- | --- | --- | --- | --- | --- |
| 04 | `d0beafb3-5629-4ce6-aa20-29debe4337d4` | `amr` / `deepseek-v4.1-flash` | succeeded | 1 | `04-ui-plus.html` | 505 → 387 行 |
| 06 | `947dc42b-40cc-4330-b4fe-d0f1ff9b285e` | `amr` / `deepseek-v4.1-flash` | succeeded | 1 | `06-open-in-editor.html` | 470 → 454 行 |

- brief（两屏合并一份）：`assets/briefs/_/04-06-config-fields-sync.md`（54 行 / 7397 B），经 OD MCP `write_file` 落盘。
- HTML 修改全部由 Open Design run 内部代理完成，本票未用任何工具直接改 `*.html` 内容；`.md` 与截图亦经 OD MCP `write_file` 落盘（截图走 `encoding=base64`）。
- 落盘时 OD 守护进程出现间歇 `bootstrap-unavailable` 与一次 `upload failed`（500），按「同一 requestId 复用、重试不新建 run」口径重试后全部成功；`start_run` 各自只成功发起一次（`reused=false`）。

### 读数核验（`grep` / 行数）

| 项 | 04 实测 | 06 实测 |
| --- | --- | --- |
| 每画布 `.cfg-field` 数 | 1（浅 / 深各 1） | 2（浅 / 深各 2） |
| 卡内字段间线 | 0（仅卡壳边框） | 1（`.cfg-field + .cfg-field`） |
| 页内 `.cfg-div` 元素 / `hr` | 0 / 0（仅几何表文字各 1 处） | 0 / 0（仅几何表文字 1 处） |
| 屏内 `style` 元素 / 行内 style 属性 | 0 / 0 | 0 / 0 |
| 被删字段残留命中 | `模型徽章|modelBadge|model-badge|ui-model-badge|复制模型` = 0 | `注入编辑器行|showWorkspaceEditorRows|Qoder` = 0 |
| 几何表数据行 | 15 | 14 |
| 卡内结构 | 「配置」标题 → `cfg-form`（1 字段）→ `cfg-footer`「保存」 | 「配置」标题 → `cfg-form`（2 字段）→ `cfg-footer`「保存」 |

- 跨页几何表共享行一致性：`卡内配置标题 .cfg-panel-title` / `配置卡 .cfg-card` / `顶层分隔线 .cfg-div` / `下拉 .cfg-select` / `字段标签 .cfg-label` / 「恢复默认」`.cfg-reset` / `字段提示 .cfg-hint` / 「保存」`.cfg-save` 八行在 8 份正式屏中逐字同文（`00-base.html` 的声明表是另一套三列结构，不属几何表，未混判）。
- 未动面：共用层 `assets/tokens.css`、`components.css`、`settings-form.css`、`app.css` 与 `00` / `01` / `02` / `03` / `07` / `08` / `09` 七屏（mtime 均早于本票 run）。

### 渲染核验

截图存 `~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/04-06-verify-shots/`（8 个文件，经 `write_file` base64 落盘、字节数与本地一致）：

- `04-1440-full.jpg`、`04-390-full.jpg`、`04-1440-card-light.png`、`04-1440-card-dark.png`
- `06-1440-full.jpg`、`06-390-full.jpg`、`06-1440-card-light.png`、`06-1440-card-dark.png`

目检结论：04 浅 / 深两卡各只 1 行字段，卡内无字段间线，卡内「配置」标题与底部「保存」在位，深色卡开关为关、恢复默认可读；06 浅 / 深两卡各 2 行字段，两行之间恰 1 条细线，首项之上与「保存」之上无线，深色卡两行均为关且恢复默认可读。390 下沿用既有定宽图纸形态（画布不随视口收窄），卡内文字正常折行、无裁切；1440 下页面骨架无溢出，几何表末列按既有 `.table-scroll` 横向滚动（`screens.md` §4 第 4 条已登记）。

### 逐条验收（SC-4 / SC-5 核对要点 + design-dispatch §4）

- SC-4 要点 1–6：过。1）卡片容器 + 卡内顶部「配置」标题，卡外内容不变；2）单字段行 + 卡内「保存」；3）唯一顶层字段、无字段间线，首项前与「保存」前无线；4）「恢复默认」浅色禁用 / 深色可点，无覆盖徽章；5）开关行为语义未变；6）浅深两态卡界可辨、配置节无内部溢出。
- SC-5 要点 1–6：过。1）卡片容器 + 卡内「配置」标题，卡外内容不变；2）两字段顺序与内容保留 + 卡内「保存」；3）两字段行之间恰 1 条线，首项前与「保存」前无线；4）各行「恢复默认」展示与禁用态保留，无覆盖徽章；5）既有保存 / 草稿 / 恢复默认语义未变；6）浅深两态卡界可辨、无内部溢出。
- `design-dispatch` §4 通用五条：1）取值有来源——过（只删节点与换文案，未新增声明）；2）主行动唯一——过（配置节仅「保存」）；3）三态齐全——不适用（本地布尔字段无异步态，基线同口径）；4）密度够——过（配置节按跨画布计数，几何表 15 / 14 行）；5）文案真实——过（无 lorem / 英文占位 / 内部术语）。
- 按屏两条：6）继承一致——过（沿用 `cfg-*` / `pkg-*` / `plug-*`，未新增类名）；7）回归——过（页外内容、D 节其余样张、几何表其余行逐字未动；06 的 A / C / D 节与页脚原样）。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 04-06-sync
- TASK_BRIEF: 按用户 2026-12-28 裁决把两份 OD 正式屏的配置节字段数收口到代码现状——`04-ui-plus.html` 单字段 0 线、`06-open-in-editor.html` 两字段 1 线；删两字段及其专属说明 / 样张 / 注释引用，几何表与共用层不动，`screens.md` 读数同步
- FILES_CHANGED: `~/Workspaces/open-design-workspace/dsh-plugins/04-ui-plus.html`、`~/Workspaces/open-design-workspace/dsh-plugins/06-open-in-editor.html`、`~/Workspaces/open-design-workspace/dsh-plugins/screens.md`、`~/Workspaces/open-design-workspace/dsh-plugins/assets/briefs/_/04-06-config-fields-sync.md`、`~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/04-ui-plus.md`、`~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/06-open-in-editor.md`、`~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/04-06-verify-shots/*`（8 个截图）
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.4, 3.8, 5.4, 5.5（按 `ui-design.md` 覆盖矩阵 SC-4 / SC-5 行）
- DESIGN_CHECKED: 3（UI 契约与稿面同步范围）/ 5.1（稿面为唯一视觉取值来源）；UI 契约 SC-4 / SC-5 核对要点各 1–6 条
- RED_PHASE_OUTPUT: 不适用（设计稿同步票，无测试先行）
- TESTS_RUN: 无自动化测试；核验为 OD run 产物比对（`artifactCount` / `artifactPaths` / 行数与 `grep` 读数）+ Chrome headless 渲染（1440 / 390 整屏 + 浅深卡片裁切）+ 目检，全部通过，RC=0
- CONCERNS: ① `04` 几何表 `下拉 .cfg-select` 行在本页已无实元素，按 `screens.md` §4 冻结口径（几何表是共用层取值登记表）保留，未删行；② `06` 两处保留字段的 hint 文案与包内辞书（`showWorkspaceMenuDescription`）仍不完全一致，属既有稿面差异，未在本票扩面处理；③ OD 守护进程落盘期出现间歇 `bootstrap-unavailable` / 一次 500，已按重试口径消解，未改动手写路径
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `assets/briefs/_/04-06-config-fields-sync.md`；`assets/reports/_/04-ui-plus.md` §2026-12-28 收口补充；`assets/reports/_/06-open-in-editor.md` §2026-12-28 收口补充；`assets/reports/_/04-06-verify-shots/` 8 张截图；`screens.md` §3 第 04 / 06 行与 §3 末段收口说明
- MODEL: 实现者 `deepseek-v4.1-flash`，`reasoning_effort=high`；OD `start_run` 用 agent `amr` / model `deepseek-v4.1-flash`
- ROUNDS: 每屏 1 轮过（无整改单）
