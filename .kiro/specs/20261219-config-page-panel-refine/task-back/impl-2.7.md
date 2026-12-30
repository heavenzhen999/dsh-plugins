---
STATUS: READY_FOR_REVIEW
TASK: 2.7
RC: 0
EVIDENCE: ~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/07-verify-shots/
---

## 变更摘要

- 只经 Open Design MCP（run `bfc5710d-6794-4d08-a186-f129516dbd15`，agent `amr` / model `deepseek-v4.1-flash`）改 `07-cost-panel.html`：B 节浅 / 深两画布配置节各收进 `div.cfg-card`（152 / 558），卡内首项为唯一「配置」标题 `pkg-section-title cfg-panel-title`（153 / 559，20 / 500、下留白 12），卡内底部 `cfg-footer > cfg-save`「保存」。
- 唯一顶层分隔线：刷新频率字段与「额度刷新」动作行之间的 `cfg-action-row cfg-div`（170 / 576）；标题上、动作行以下（Provider、实例卡、额度路由、保存前）无新线，实例卡与额度路由复合块内部沿用既有边框，未增未减。
- 浅色画布两条稿面标注块（读数态表、删除失败提示样张）移到卡片之外、`section` 之内（456–519），内容逐字未动；按 `03` 已验收屏口径（卡片在前、样张在卡外）。
- 卡内节奏：标题 12、分组标题与实例卡 8（自带 margin）、按钮行与额度路由 `spec-m-8-top`、保存 `padding-top 16`；页内 `<style>` 0、行内 `style` 0，未新造值、未改共用层。
- 几何表 18 → 21 行：面包屑行后插入「卡内配置标题 / 配置卡 / 顶层分隔线」三行（797–820），与 `06` 同名行六列逐格零差异。
- 回归：A 节与页头、两画布之间段落逐字未变；深色 section 文本逐字相同；末段（C 表余下、D、E 四弹窗、页脚）仅插三条几何行。控件 / 状态计数与基线逐项相等（`恢复默认` 25、`disabled` 36、`aria-checked` 4、`role="alert"` 2、`cfg-row` 105、`inst-card` 7、`快速添加` 21、`dialog-title` 6、`保存` 4）；快速添加入口与 E 节样张未回退。
- 验收：SC-6 七条逐条过；`design-dispatch` §4 通用五条 + 按屏两条逐条给结论；OD 侧 `status: succeeded` / `exitCode 0` / `artifactCount 1` / `deliverableValid true` / 语法校验 `pass`；`get_file` 回读与本地逐字一致。
- 派发记录：本票显式 model=`deepseek-v4.1-flash`、reasoning_effort=`high`；OD 生成代理 `amr` 同款 model。
- 未提交、未改 `tasks.md`、未改仓库源码；brief 与报告经 OD MCP `write_file` 正式落盘并以 `list_files` / `get_file` 双向核验；本票无整改单。

## 证据明细

### 1 Open Design run 记录

- `runId bfc5710d-6794-4d08-a186-f129516dbd15`｜`clientRequestId 7aef988e-9e3c-47e8-a9ee-0e4edf9d1164`（`reused: false`）｜agent `amr`｜model `deepseek-v4.1-flash`｜`status: succeeded`｜`exitCode 0`｜`artifactCount 1`｜`artifactPaths ["07-cost-panel.html"]`｜`deliverableValid true`｜`endedWithUnfinishedWork false`｜createdAt→terminalAt 209 秒。
- `deliverableSyntaxValidation`：schema `open-design.deliverable-syntax-tool/v1`、checker `web-syntax@1`、`status: pass`、`checkedFiles ["07-cost-panel.html"]`、`diagnostics []`、`candidateHash sha256:bf3e3e94354f…`。
- `taskTelemetry`：`status: accepted`、`attemptCount 1`、`remoteVerification: not_checked`；`error: null`。
- 轮询 4 次 `get_run`（间隔 40–60 秒）由 `running` 转 `succeeded`；一次生成、无重试、无 cancel（另有一次空 payload 的探测请求在 `preparing` 阶段即时取消，未产出任何文件，见 §10）。

### 2 改动文件与最终状态

- 文件：`~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html`，1379 行 / 73,134 B / mtime `12-28 17:29`（改前 1350 行 / 70,905 B / mtime `13:10`）。
- 改动面（行级）：浅色配置节 151–520（卡 152、标题 153、动作行 170、按钮行 384、路由 389、保存 453–455、卡收口 456、卡外标注 458–519）；深色配置节 557–712（卡 558、标题 559、动作行 576、按钮行 639、路由 644、保存 708–710、卡收口 711）；几何表 797–820 插三行。
- 项目 git 状态：`M 07-cost-panel.html`、`?? assets/briefs/_/07-cost-panel-config-card.md` 为本票新增；其余（`assets/*.css`、`00`–`06`、`08`、`09`、`screens.md`、任何其它 `.md`）无改动。`06` 的两条 `M` / `??` 属任务 2.6 的既有未提交产物，非本票所改。

### 3 与 HEAD 基线的段级比对（最强证据）

- 基线：`git show HEAD:dsh-plugins/07-cost-panel.html`（1350 行 / 70,905 B，与改前工作区文件 `cmp` 相同）。
- 按 `section[data-plugin-config]` 边界切段后逐字比对：第一段（A 节 + 页头，151 行之前）相同；第二段（两画布之间）相同；末段（深色 section 之后，含 C 表余下 18 行、D 节、E 节四弹窗、页脚）差异**只有**新增 24 行几何行，无删除、无改写。
- 浅色 section 文本 158 项：多重集与基线完全相同；唯一顺序变化是「新增 Config Provider / 快速添加 / 额度路由 / 新增条目 / 保存」这 32 项前移到两条标注块之前（标注块移出卡外），措辞零变化。深色 section 文本逐字相同。
- 文本读数：`<style` 0、`style="` 0、`cfg-card` 3（两卡 + 几何行）、`cfg-div` 3（两动作行 + 几何行）、`cfg-panel-title` 3、`data-plugin-config` 2、`快速添加` 21（两按钮 + E 节样张）、`dialog-title` 6、`inst-card` 7（两画布 + 几何行）。

### 4 渲染读数（CDP：1440 / 390，deviceScaleFactor 2）

| 读数 | 1440 浅色 | 1440 深色 | 390 浅色 | 390 深色 |
| --- | --- | --- | --- | --- |
| 卡片外框 | 508×3384.8 | 508×1647.2 | 316×3889.4 | 316×2026.9 |
| `section` 子节点 | `[cfg-card, pkg-extra, pkg-extra]` | `[cfg-card]` | 同左 | 同左 |
| 卡内子节点 | 标题 → cfg-form → Provider → 5×inst-card → 按钮行 → 额度路由 → cfg-footer | 标题 → cfg-form → Provider → inst-card.is-broken → 按钮行 → 额度路由 → cfg-footer | 同浅（折行） | 同深 |
| 动作行 `border-top` | 1px（CSS 0.5px）`rgba(0,0,0,0.1)` | 1px `rgba(255,255,255,0.12)` | 同浅 | 同深 |
| 卡内其它块上边界 | 0（实例卡自带整圈边框，非新增） | 0 | 0 | 0 |
| 卡内块间距 | 12 / 8 / 8 / 8 / 8 / 8 / 8 / 8 / 16 | 同左 | 同左 | 同左 |
| 卡片内衬 / 圆角 / 边框 | `12px 16px` / 12 / 0.5px | 同左 | 同左 | 同左 |
| 「配置」标题 | 20px / 500 / 下留白 12 | 同左 | 同左 | 同左 |
| 横向溢出 | `docW 1440 = bodyW 1440`，卡片 `scrollWidth == clientWidth` | 同左 | `390 = 390`，卡片不溢出 | 同左 |

### 5 几何表核对（18 行 → 21 行）

- 行序：列表行 / 插件图标 / 插件名 / 状态标签 / 摘要 / 列表开关 / 面包屑 / **卡内配置标题** / **配置卡** / **顶层分隔线** / 实例卡 / 输入 / 条目行 / 删除 / 下拉 / 虚线新增 / 字段标签 /「恢复默认」/ 字段提示 / 分组标题 /「保存」。
- 新增三行（六列）：`卡内配置标题 .pkg-section-title.cfg-panel-title` ｜ — ｜ — ｜ — ｜ 20 / 500 ｜ margin 0 0 12；`配置卡 .cfg-card` ｜ 内容撑开 ｜ 0.5px ｜ 12 ｜ — ｜ padding 12 16 · gap 0；`顶层分隔线 .cfg-div` ｜ — ｜ 上 0.5px ｜ — ｜ — ｜ —。
- 跨页逐格（六列全比）：`07` 三行与 `06` 同名行**差异 0**；表头与 `sec-lede` 一字未改；表内无算式、无旧值、无「原为…」解释。

### 6 截图核验（`assets/reports/_/07-verify-shots/`，CDP 直取，DPR 2）

| 文件 | 内容 | 已看图 |
| --- | --- | --- |
| `07-before-1200-light-top.jpg` | 改前基线（HEAD，1200 宽，浅色配置节无卡片） | 是 |
| `07-1440-light-top.jpg` | 1440 浅色卡顶：卡内标题、字段 → 一条线 → 额度刷新 → PROVIDER → 首个实例卡 | 是 |
| `07-1440-light-bottom.jpg` | 1440 浅色卡底：额度路由、新增条目、卡内「保存」、卡外读数态表 | 是 |
| `07-1440-b-top-both.jpg` | 1440 B 节两画布卡顶同框（浅色正常态 / 深色损坏态） | 是 |
| `07-1440-dark-bottom.jpg` | 1440 深色卡底：路由五行、新增条目、卡内「保存」、卡片圆角收口 | 是 |
| `07-1440-geometry.jpg` | 1440 C 节几何表：面包屑行后三行 | 是 |
| `07-390-light-top.png` | 390 浅色卡顶：折行正常、单条线、卡片不溢出 | 是 |

- 看图结论：浅 / 深两态卡片边界与页面背景可辨；「配置」标题在卡内顶部、档位明显高于同页分组标题；刷新字段与额度刷新行之间各一条细线，标题之上、动作行之下与保存之前无线；实例卡与额度路由外观与改前一致；卡外标注块完整；390 下无横向溢出、提示句正常折行。

### 7 逐条结论（`design-dispatch` §4）

1. 取值有来源：过。卡片 / 标题 / 分隔线由共用类 `.cfg-card`、`.pkg-section-title.cfg-panel-title`、`.cfg-div` 与既有 `.spec-m-8-top` 承担；页内无新造值、无行内样式。
2. 主行动唯一：过。唯一主按钮仍是卡内底部「保存」。
3. 三态齐全：过（本屏状态覆盖为默认 / 加载中 / 空 / 错误）。浅色正常态、深色损坏态、删除失败提示样张与读数态表在位；空列表样张本画布未提供。
4. 密度够：不适用（包详情页配置节，非列表 / 表格屏）。
5. 文案真实：过。全部文案与基线逐字一致，无占位词与内部术语。
6. 继承一致：过。卡片与标题形态、分隔线口径与 `01`–`04`、`06` 已验收屏同源；几何表三行与 `06` 逐格相同。
7. 回归：过。段级比对、文本多重集与控件计数三重证据见 §3。

SC-6 核对要点逐条：

| 要点 | 结论 |
| --- | --- |
| 1 卡片容器 + 卡内顶部「配置」标题在首项之前；卡外内容档位不变 | 过（卡片为 `section` 首子节点，标题为卡内首子节点；页头与画布标题逐字未动） |
| 2 卡内顺序：刷新字段、动作行、Provider、实例列表、额度路由、卡内底部保存 | 过（两态实测子节点顺序见 §4） |
| 3 只有刷新字段与动作行之间一条顶层线；首项前、动作行后、保存前无线 | 过（动作行 `border-top` 有值，卡内其余块上边界 0） |
| 4 实例卡、额度路由等复合块内部外观不变、不叠新线 | 过（CSS 未改，卡内复合块边框计数与基线相等） |
| 5 实例卡新增 / 删除 / 草稿保存 / 空列表 / 删除失败提示保持既有 | 过（两枚新增入口、每卡「删除」、删除失败样张均在；本画布无空列表样张，无可回退节点） |
| 6 刷新 / 保存 / 删除失败状态与「恢复默认」不变 | 过（`恢复默认` 25、`disabled` 36、`role="alert"` 2 与基线相等） |
| 7 浅 / 深两态卡片边界可辨、无横向溢出 | 过（1440 与 390 均无溢出，深浅边线分别为 `rgba(0,0,0,0.1)` / `rgba(255,255,255,0.12)`） |

### 8 需求条款核对

- 需求 1.1 / 1.2 / 1.3：过。配置项、动作行、实例区、额度路由与「保存」同在一张卡内；保存唯一且在卡内底部；卡片不包裹 A / D / E 节与页头。
- 需求 1.4 / 3.8：过（本页范围内）。与 `01`–`04`、`06` 同卡片壳层与边线口径，深浅两态边界可辨。
- 需求 2.1 / 2.2 / 2.3：过。标题为卡内首项且唯一 `20 / 500`；页内其它小节 / 分组标题档位未变。
- 需求 3.1 / 3.2：过。仅刷新字段与动作行之间一条线；首项前、动作行后、保存前均无线。
- 需求 3.6：过。刷新字段与刷新动作行一条线；实例卡与额度路由（`inst-card` / `cfg-row` / `.cfg-list`）内部边框未动、无叠加。
- 需求 5.1：过。视觉取值全部来自共用层类，页内无新造值。
- 需求 5.3：过。刷新、保存、删除失败与实例增删的既有呈现与文案未变。
- 需求 5.4：过（本页范围内）。页外内容、快速添加入口与 E 节样张按 §3 逐字回位。

### 9 登记（本票不改，留 2.10 / 上级裁决）

1. **几何表「顶层分隔线 `.cfg-div`」行**：本页两处动作行都真实带 `cfg-div`，该行有对应元素；与 `06` 的「仅登记形态」不同，2.10 统一口径时注意本页已是实元素。
2. **页内版本标签**：两画布 `plug-tag` 仍为 `v0.12.0`（改前原文），本分支包 `@heavenzhen999/dsh-cost-panel` 为 `0.1.1`；属页外内容、不在本票范围，未改，建议 2.10 统一处理。
3. **卡外标注块位置**：读数态表与删除失败样张现位于配置卡之后、`section` 之内。这是为满足 SC-6 要点 2 的卡内顺序、并沿用 `03` 已验收屏的编排；两块的 `pkg-label` / `cfg-hint` 与样张内容逐字未动。若上级要求样张回到卡内，需改的是 `07` 稿面编排查，不涉及卡片与分隔线口径。
4. **`screens.md` 第 07 行**仍描述旧改动摘要（未含卡片化与快速添加），属任务 2.10 范围，本票未改。

### 10 未做与交接

- 未改 `tasks.md`、未提交、未改仓库源码、未改 `ui-design.md`、未改 `screens.md`、未改共用层与其它屏。
- 设计材料经 OD MCP `write_file` 落盘（本会话文件沙箱对 OD 项目目录只读）：
  - brief：`assets/briefs/_/07-cost-panel-config-card.md`，6,058 B，`artifactKind: markdown-document`、`status: complete`。
  - 报告：`assets/reports/_/07-cost-panel.md`，2,260 → 6,942 字符 / 12,472 B；按既有做法**追加**一节（`## 2026-12-28 · 配置节卡片化与顶层分隔线同步（spec 20261219 任务 2.7）`），原 B1/B2 巡检内容逐字保留；回读校验：旧五节标题各 1 处、新节标题 1 处、`DESIGN-12` 2 处。
  - 证据：7 张截图经 `write_file`（base64）写入 `assets/reports/_/07-verify-shots/`，`list_files` 核验字节数与本地一致（351068 / 230576 / 173745 / 217828 / 218154 / 203783 / 157501）。
  - 未触及 HTML 与源码写动作：`07-cost-panel.html` 的 mtime 仍为本票 OD run 时间 `17:29`。
- 空 payload 探测：本票开工时为确认 `start_run` 参数形态，曾以空 payload 发过一次请求（`run c327652c…`），在 `preparing` 阶段即 `cancel_run`（`cancelRequested: true`、`childExited: true`），随后 `git status` 与 `07` mtime 证实无任何文件产出；正式生成用独立 `requestId` 一次跑通。
- 无独立整改单：一轮生成即过全部条目，`assets/fixes/_/` 无本票文件。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.7
- TASK_BRIEF: 07 页浅 / 深配置节收进共享卡片并在卡内顶部放「配置」标题，只在刷新频率字段与刷新动作行之间留一条顶层分隔线，实例卡与额度路由复合块不变，几何表同步三行，浅深两态截图核验通过，快速添加入口与 E 节样张未回退
- FILES_CHANGED: ~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.6, 3.8, 5.1, 5.3, 5.4
- DESIGN_CHECKED: 3（UI 契约与稿面同步范围）/ 5.1（稿面为唯一视觉取值来源）；UI 契约 SC-6 核对面板 1–7
- RED_PHASE_OUTPUT: 不适用（设计稿同步票，无测试先行）
- TESTS_RUN: 无自动化测试；核验为 OD run 产物比对 + 段级/文本多重集回归 + CDP 渲染读数（1440 / 390）+ 截图目检，全部通过，RC=0
- CONCERNS: 页面版本标签 v0.12.0 与包版本 0.1.1 不一致（页外内容，留 2.10）；卡外标注块为满足卡内顺序而移位，若上级要求回卡内需改编排
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: assets/briefs/_/07-cost-panel-config-card.md、assets/reports/_/07-cost-panel.md；07-cost-panel.html 两画布 `section[data-plugin-config] > div.cfg-card`（152 / 558）、动作行（170 / 576）、几何表 797–820；截图 `~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/07-verify-shots/07-{before-1200,1440-*,390-*}.{jpg,png}`
