---
STATUS: READY_FOR_REVIEW
TASK: 2.9
RC: 0
EVIDENCE: ~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/09-verify-shots/
---

## 变更摘要

- 只经 Open Design MCP（run `8fca5597-0986-4d64-a8b6-9387ea93324c`，agent `amr` / model `deepseek-v4.1-flash`）改 `09-git-worktree.html`：浅色画布配置节收进 `div.cfg-card`（151–203），卡内首项为唯一「配置」标题 `pkg-section-title cfg-panel-title`（20 / 500、下留白 12），卡内底部 `cfg-footer > cfg-save`「保存」。
- 五个字段行顺序与文案逐字保留（`worktree 徽章` → `「⋯」菜单分叉入口` → `分叉会话继承 worktree` → `新建会话页武装入口` → `侧栏「Worktree 管理」行`），行间四条分隔线由共用规则 `.cfg-field + .cfg-field` 提供，**卡内 `cfg-div` 元素 0**（未新增元素、未加 hr、未加行内样式）；「分叉会话继承 worktree」整段说明逐字保留。
- 本屏 B 节原只有浅色一张画布（其余七屏均为浅 + 深两画布），按 SC-8 要点 6「浅 / 深两态」的可核验要求，在同 `.sheet` 内补齐深色画布（205–291）：标题「深色 · 分叉继承关闭」、note「恢复默认 · 可点」，与浅色同结构；仅第三行开关 `aria-checked="false"` 且该行「恢复默认」可点，其余四行 `disabled` + `true`；`id` / `for` 用 `-b` 后缀，同页 id 无重复。
- 几何表 12 → 15 行：面包屑行后插入「卡内配置标题 / 配置卡 / 顶层分隔线」三行（374–399），六列与 `06` / `08` 同名行逐格零差异；表头与其余 12 行一字未动。
- 回归：`diff -w` 全文 2 个 hunk、153 插入 / 39 删除（删除行全是卡片化同内容的重新缩进）；全页文本多重集只新增 35 类词元、**删除 0**；页头、A 节两张插件页画布、B 节导语、C 节表头与其余 12 行、D 节「运行期界面」全部样张、页脚逐字未变。
- 页内 `<style>` 0、行内 `style` 0；未改 `assets/*.css`、未改其它屏、未改 `screens.md`、未改仓内源码与 `tasks.md`、未提交。
- 验收：SC-8 六条逐条过；`design-dispatch` §4 通用五条 + 按屏两条逐条给结论；OD 侧 `status: succeeded` / `exitCode 0` / `artifactCount 1` / `deliverableValid true` / 语法校验 `pass`。
- 派发记录：本票显式 model=`deepseek-v4.1-flash`、reasoning_effort=`high`；OD 生成代理 `amr` 同款 model。
- brief 与报告经 OD MCP `write_file` 正式落盘；本票无整改单（一轮即过）。

## 证据明细

### 1 Open Design run 记录

- `runId 8fca5597-0986-4d64-a8b6-9387ea93324c`｜`clientRequestId 9A3C71E6-2F4B-4D08-9B57-F5452A044440`（`reused: false`）｜agent `amr`｜model `deepseek-v4.1-flash`｜`status: succeeded`｜`exitCode 0`｜`artifactCount 1`｜`artifactPaths ["09-git-worktree.html"]`｜`deliverableValid true`｜`endedWithUnfinishedWork false`｜createdAt→terminalAt 73 秒。
- `deliverableSyntaxValidation`：checker `web-syntax@1`、`status: pass`、`checkedFiles ["09-git-worktree.html"]`、`diagnostics []`、`candidateHash sha256:ed4ee095aef272c9…`。
- 轮询 3 次 `get_run`（间隔 55–60 秒）由 `running` 转 `succeeded`；一次生成、无重试、无 cancel。项目 `metadata.entryFile` 仍为 null，`deliverableValid` 本次为 true（与 2.8 的 `entry_missing` 读数不同，仅作记录）。

### 2 改动文件与最终状态

- 文件：`~/Workspaces/open-design-workspace/dsh-plugins/09-git-worktree.html`，821 行 / 44,532 B / mtime `12-28 18:14` / sha256 `98fccb7804aed14a…`（改前 707 行 / 37,867 B / mtime `12-28 13:10` / sha256 `ebc39c9bf5d4e7b4…`）。
- `git -C ~/Workspaces/open-design-workspace diff --stat -- dsh-plugins/09-git-worktree.html`：`153 insertions(+), 39 deletions(-)`，仅此一文件。
- 项目 git 状态：`M 09-git-worktree.html`、`?? assets/briefs/_/09-git-worktree-config-card.md`、`M assets/reports/_/09-git-worktree.md`、`?? assets/reports/_/09-verify-shots/` 为本票产物；`06` / `07` / `08` 的 `M` 与对应 `??` brief / 截图目录属任务 2.6–2.8 的既有未提交产物，非本票所改。

### 3 与改前基线的段级比对（最强证据）

- 基线：改前备份 `/tmp/09-before.html`（707 行，sha256 与改前一致）。
- `diff -w` 全文：2 个 hunk（`@@ -151,50 +151,140 @@` 配置节 + 新增深色画布、`@@ -284,2 +374,26 @@` 几何表插入三行）。删除行全部是同一内容在卡片内重新缩进后的结果，无文案删除。
- 全页文本多重集（去标签后按行统计）：新增 35 类词元、**删除 0 类**；词元总数 313 → 359。新增项即深色画布整段（与浅色同文案：五个标签、五段 hint、`恢复默认`×5、`保存`、`插件`、`卸载`、`工作树`、`v0.14.3`、包名、摘要、`恢复默认 · 可点`）与三行几何表登记词（`卡内配置标题`、`配置卡`、`顶层分隔线`、`.cfg-card`、`.cfg-div`、`.pkg-section-title.cfg-panel-title`、`内容撑开`、`0.5px`、`上 0.5px`、`20 / 500`、`margin 0 0 12`、`padding 12 16 · gap 0` 等）。
- 控件与形态计数（改前 → 改后）：`data-plugin-config` 1→2、`class="cfg-card"` 0→2、`cfg-panel-title` 0→3、`class="cfg-div"` 0→0（几何表内 `.cfg-div` 文本 0→1，属登记）、`cfg-field ` 5→10、`cfg-footer` 1→2、`plug-switch` 9→15、`恢复默认` 6→12、`disabled` 10→14、`aria-checked` 8→14、`<style` 0→0、`style="` 0→0、`data-ds-dark-theme` 2→3、`canvas-title` 3→4。

### 4 渲染读数（CDP：1440 / 390，deviceScaleFactor 2）

| 读数 | 1440 浅色 | 1440 深色 | 390 浅色 | 390 深色 |
| --- | --- | --- | --- | --- |
| 卡片外框 | 508×646 | 508×646 | 316×736 | 316×736 |
| `section` 子节点 | `[cfg-card]` | 同左 | 同左 | 同左 |
| 卡内子节点 | 标题 → cfg-form → cfg-footer | 同左 | 同左 | 同左 |
| 字段行数 / `border-top` 读数 | 5 / `0,1,1,1,1`（仅第 2–5 行有线） | 同左 | 同左 | 同左 |
| 卡片底色 / 边框 / 圆角 / 内衬 | `rgb(245,246,247)` / `rgba(0,0,0,0.1)` / 12px / `12px 16px` | `rgb(44,44,46)` / `rgba(255,255,255,0.12)` / 12px / 同左 | 同浅 | 同深 |
| 「配置」标题 | 20px / 500 / margin-bottom 12 / 卡内首项 | 同左 | 同左 | 同左 |
| 保存区 | 卡内底部，`padding-top 16`，唯一「保存」 | 同左 | 同左 | 同左 |
| 恢复默认（第 3 行）/ 开关 | `disabled` / `true` | 可点 / `false` | 同浅 | 同深 |
| 卡内 `cfg-div` | 0 | 0 | 0 | 0 |
| 横向溢出 | `docW 1440 = scrollW 1440`，卡片 `scrollWidth == clientWidth 508` | 同左 | `390 = 390`，卡片 316 | 同左 |

- 画布清单（改后）：#1 浅色·插件页 / #2 深色·同结构 / #3 浅色·正常态 / #4 深色·分叉继承关闭。

### 5 几何表核对（12 行 → 15 行）

- 行序：列表行 / 插件图标 / 插件名 / 状态标签 / 摘要 / 列表开关 / 面包屑 / **卡内配置标题** / **配置卡** / **顶层分隔线** / 整组说明 / 字段标签 /「恢复默认」/ 字段提示 /「保存」。
- 新增三行（六列）：`卡内配置标题 .pkg-section-title.cfg-panel-title` ｜ — ｜ — ｜ — ｜ 20 / 500 ｜ margin 0 0 12；`配置卡 .cfg-card` ｜ 内容撑开 ｜ 0.5px ｜ 12 ｜ — ｜ padding 12 16 · gap 0；`顶层分隔线 .cfg-div` ｜ — ｜ 上 0.5px ｜ — ｜ — ｜ —。
- 跨页逐格（六列全比）：`09` 三行与 `06` 同名行**差异 0**（脚本逐格比对 `True`）；其余 12 行与改前逐格一致（`True`）；表头与表内其余行一字未改。

### 6 截图核验（`assets/reports/_/09-verify-shots/`，CDP 直取，DPR 2）

| 文件 | 内容 | 已看图 |
| --- | --- | --- |
| `09-before-1440-b-lightcanvas.jpg` | 改前基线：配置节直接排在页面背景上、标题为小节档位 | 是 |
| `09-1440-b-bothcards.jpg` | 1440 B 节浅 / 深两卡同框（含卡外内容对照） | 是 |
| `09-1440-cardlight.png` | 1440 浅色卡：标题、五字段、四条分隔线、卡内「保存」 | 是 |
| `09-1440-carddark.png` | 1440 深色卡：同上，第三行开关关、恢复默认可点 | 是 |
| `09-1440-geometry.png` | 1440 C 节几何表：面包屑行后三行 | 是 |
| `09-390-cardlight.png` | 390 浅色卡：hint 折行、卡片不溢出 | 是 |
| `09-390-carddark.png` | 390 深色卡：同上 | 是 |

- 看图结论：浅 / 深两态卡片边界与画布背景可辨；「配置」标题在卡内顶部，档位明显高于同页小节标题；五字段之间恰四条细线，标题之上、首字段之上、保存之前无线；第三行「分叉会话继承 worktree」的整段说明与四行同档呈现，未折损；390 下 hint 正常折行、无横向溢出；深色卡片底色 / 边框与浅色同形态、仅取深色 token。

### 7 逐条结论（`design-dispatch` §4）

1. 取值有来源：过。卡片 / 标题 / 分隔线由共用类 `.cfg-card`、`.pkg-section-title.cfg-panel-title`、`.cfg-field + .cfg-field` 承担，几何表按形态登记 `.cfg-div`；页内无新造值、无行内样式。
2. 主行动唯一：过。唯一主按钮仍是卡内底部「保存」。
3. 三态齐全：过（本屏状态覆盖为默认）。浅色默认全开、深色「分叉继承关闭」两态齐，无异步态需补。
4. 密度够：不适用（包详情页配置节，非列表 / 表格屏）。
5. 文案真实：过。全页文案与基线逐字一致（多重集零删除），无占位词与内部术语。
6. 继承一致：过。卡片 / 标题 / 分隔线形态与 `01`–`04`、`06`–`08` 已验收屏同源；几何表三行与 `06` / `08` 逐格相同；深色画布形态与 `06`–`08` 的深色 B 画布同源。
7. 回归：过。段级比对、文本多重集与控件计数三重证据见 §3。

### 8 SC-8 核对要点逐条

| 要点 | 结论 |
| --- | --- |
| 1 卡片容器 + 卡内顶部「配置」标题在首项之前；卡外内容与其它小节标题不变 | 过（`section` 唯一子节点为 `cfg-card`，标题为卡内首项 20 / 500；页头、A 节、B 节导语、C 节表头、D 节样张逐字未动） |
| 2 卡内保留五个字段行既有顺序与内容、卡内底部「保存」，以及「分叉会话继承 worktree」说明 | 过（顺序与文案逐字比对一致；`cfg-footer` 内唯一「保存」；第三行 hint 全文保留） |
| 3 五个相邻字段行之间四条分隔线；首项之前与「保存」之前无线 | 过（字段 `border-top` 读数 `0,1,1,1,1`；`cfg-div` 元素 0；标题与保存区上边界 0） |
| 4 各行「恢复默认」、禁用态与默认开启口径保持；不出现覆盖徽章 | 过（浅色五行 `disabled`；深色仅第三行可点；页面无「已覆盖」类节点，改前改后计数同为 0） |
| 5 既有保存 / 草稿 / 恢复默认行为与「显示会话头徽章」等字段继承语义不变 | 过（改面无行为节点增删，仅容器与标题档位；开关与 `cfg-reset` 属性除深色第三行外与改前逐一相等） |
| 6 浅 / 深两态卡片边界可辨、无横向溢出 | 过（深浅底色与边框均可辨；1440 与 390 卡片 `scrollWidth == clientWidth`） |

### 9 需求条款核对

- 需求 1.1 / 1.2 / 1.3：过。配置项与「保存」同在一张卡内；保存唯一且在卡内底部；卡片只包配置节，不包页头、A 节与 D 节。
- 需求 1.4 / 3.8：过（本页范围内）。与 `01`–`04`、`06`–`08` 同卡片壳层与同一分隔线形态口径。
- 需求 2.1 / 2.2 / 2.3：过。标题为卡内首项且唯一 `20 / 500`；页内其它小节标题（C 节 `h2`、A / D 节标题）档位未变。
- 需求 3.1 / 3.2 / 3.4：过。五字段之间四条线由共用规则提供；首项前、末项后与保存前无线；相对改前不多不少（`0,1,1,1,1`）。
- 需求 5.4：过（本页范围内）。页外与页内非配置节内容按 §3 逐字回位。
- 需求 5.5：过。未新增配置项、动作入口或按钮，仅改容器、标题档位与补一张同结构深色画布。

### 10 登记（本票不改，留 2.10 / 上级裁决）

1. **09 B 节缺深色画布**：改前只有「浅色 · 正常态」一张，而 `01`–`04`、`06`–`08` 均有浅 + 深两张 B 节画布；SC-8 要点 6 要求浅 / 深两态可核验。本票按同页与兄弟屏口径补齐深色画布（标题「深色 · 分叉继承关闭」），属 09 稿面内的结构性补齐，不涉其它屏与共用层。若上级认为补画布应另立票，可将本票此项退回。
2. **几何表「整组说明 `.cfg-note`」行**：本页已无该元素（改前即无），属形态登记行；2.10 统一口径时可与 `.cfg-div` 的登记行一并说明。
3. **`screens.md` 第 09 行**：仍是旧改动摘要（未含卡片化与深色画布补齐），属任务 2.10 范围，本票未改。
4. **页内版本标签**：两处 `plug-tag` 仍为 `v0.14.3`（改前原文），未核本分支包版本；属页外内容、不在本票范围。

### 11 未做与交接

- 未改 `tasks.md`、未提交、未改仓库源码、未改 `ui-design.md`、未改 `screens.md`、未改共用层（`assets/*.css` 零改动）与其它屏。
- 设计材料经 OD MCP `write_file` 落盘（本会话文件沙箱对 OD 项目目录只读）：
  - brief：`assets/briefs/_/09-git-worktree-config-card.md`，5,712 B，`artifactKind: markdown-document`、`status: complete`。
  - 报告：`assets/reports/_/09-git-worktree.md`，53 行 → 88 行（4,460 → 8,599 B）；按既有做法**追加**一节（`## 2026-12-28 · 配置节卡片化与「配置」标题档位同步（spec 20261219 任务 2.9）`），原五节内容逐字保留。
  - 证据：7 张截图经 `write_file`（base64）写入 `assets/reports/_/09-verify-shots/`，返回字节数与本地一致（258411 / 513310 / 317501 / 319249 / 476920 / 311416 / 314508）。
- 未触及 HTML 写动作：`09-git-worktree.html` 的 mtime `18:14` 即本票 OD run 的写入时间，本票未对其做任何本地写操作。
- 无独立整改单：一轮生成即过全部条目，`assets/fixes/_/` 无本票文件。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.9
- TASK_BRIEF: 09 页浅 / 深配置节收进共享卡片并在卡内顶部放「配置」标题，五字段行顺序与文案、「分叉会话继承 worktree」说明与恢复默认呈现保持，四条分隔线由共用 `.cfg-field + .cfg-field` 提供（未新增 `cfg-div` 元素），补齐深色画布使浅 / 深两态可核验，几何表同步三行，页外内容未回退
- FILES_CHANGED: ~/Workspaces/open-design-workspace/dsh-plugins/09-git-worktree.html
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.4, 3.8, 5.4, 5.5
- DESIGN_CHECKED: 3（UI 契约与稿面同步范围）/ 5.1（稿面为唯一视觉取值来源）；UI 契约 SC-8 核对要点 1–6
- RED_PHASE_OUTPUT: 不适用（设计稿同步票，无测试先行）
- TESTS_RUN: 无自动化测试；核验为 OD run 产物比对 + 段级 / 文本多重集回归 + CDP 渲染读数（1440 / 390）+ 截图目检，全部通过，RC=0
- CONCERNS: 深色画布为本票在 09 稿面内补齐（其余七屏均有，SC-8 要点 6 要求两态可核验），如上级判定应另立票则可退回；几何表「整组说明 `.cfg-note`」为无对应元素的登记行（改前即如此）
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: assets/briefs/_/09-git-worktree-config-card.md、assets/reports/_/09-git-worktree.md；09-git-worktree.html 两处 `section[data-plugin-config] > div.cfg-card`（151 / 239）、几何表 374–399；截图 `~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/09-verify-shots/09-{before-1440-b-lightcanvas,1440-b-bothcards,1440-cardlight,1440-carddark,1440-geometry,390-cardlight,390-carddark}.{jpg,png}`
