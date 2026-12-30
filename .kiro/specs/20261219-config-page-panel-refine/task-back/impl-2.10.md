---
STATUS: READY_FOR_REVIEW
TASK: 2.10
RC: 0
EVIDENCE: ~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/geometry-audit-20261228.md
---

## 变更摘要

- 逐页复核 `00` 底座与 `01`–`09` 八页几何表：归并 22 个跨页共享类名逐格比对，修前差异 **1 类**（`07` 的 `.cfg-input` 首格写「输入」，`01`/`03`/`08` 写「单行输入」，其余五格全等），修后 **0 类**；差异起于 2026-12-15 的 `e934c34`，非 2.6–2.9 引入。
- 唯一 HTML 改动经 OD run `9ce45274-5771-40fd-8f60-66f36c8a583d`（agent `amr` / model `deepseek-v4.1-flash`）：`07-cost-panel.html` 该首格改「单行输入」。字节 73,134 → 73,140（+6）、行数 1,379 不变，`单行输入`=1 / `<td>输入 `=0 / `<tr>`=31 / `<style`=0 / `style="`=0。
- 新增三行（卡内配置标题 / 配置卡 / 顶层分隔线）**六格文本八页全等**，取值逐项回溯到 `components.css:1171-1176`、`settings-form.css:413-426`、`tokens.css:183`，无新造值；但 `<tr>` 原文**不是八页字节全等**——`01` 的几何表多一级嵌套（行内前导空白 18 / 16 空格，其余七页 16 / 14），故 `01` 与其余七页 raw sha256 不同，去掉这 2 个空格后逐字节相等，归一化空白后三行八页各归 1 组（详见报告 §4）。
- 定口径（不删行）：几何表是共用层取值登记表，不是本页实元素清单；`.cfg-div` 有实元素 `01`(2)/`02`(2)/`03`(6)/`07`(2)、仅登记 `04`/`06`/`08`/`09`(0)，`04`/`06`/`09` 的字段间线来自 `.cfg-field + .cfg-field`；`.cfg-note` 的登记与实元素双向都不蕴含：唯一登记页 `09` 无该元素，而 `07`（2 处）、`02` 与 `00`（各 1 处）有实元素却无登记行。`07` 的实元素行保留（`review-2.7` F5）。
- `screens.md` 全文重写经 `write_file`：九屏补 2.1–2.10 登记与现读数行数（31/19/18/15/14/21/16/15，`00` 无字段几何表）、`09` 登记新增第 4 张画布「深色 · 分叉继承关闭」、新增「登记口径」四条、修正验收口径的条款号与路径（旧号 `R-2-CL-DESIGN-*` 与旧路径 `docs/standards/2-client-设计稿.md` 已作废）。
- 四项既有现象登记不改稿：页内版本标签不映射包版本、`07` 卡外样张自述位置、`07` 无实例空态样张、几何表宽 1202 > 内容列 1074（末列需横向滚动）。
- 未改共用层、未改仓内源码、未改 `tasks.md`、未提交；仓内仅新增本回执。
- 派发记录：本票显式 model=`deepseek-v4.1-flash`、reasoning_effort=`high`；OD 生成代理 `amr` 同款 model。
- 结论：各页几何表互检无差异、`screens.md` 状态与实际正式屏一致、差异记录与回执落盘。

> 目录（节标题｜行号区间）：变更摘要 :8–21；差异记录 :22–32；证据明细 :33–34；1 run 记录 :35–42；2 复核读数 :43–51；3 前序待收口六项逐条 :52–60；4 判据对位 :61–67；5 未做与交接 :68–73；Status Report :74–84

## 差异记录

| 编号 | 差异 | 位置 | 处置 | 依据 |
| --- | --- | --- | --- | --- |
| D1 | 同一元素跨页表述不一致：`.cfg-input` 首格「输入」vs「单行输入」 | `07-cost-panel.html` C 节几何表第 12 数据行 | 改 `07` 为「单行输入」（run `9ce45274`） | 任务 2.10「同一元素在出现该行的各页逐字一致」；三页对一页，取多数写法 |
| D2 | `.cfg-div` / `.cfg-note` 行在 `04`/`06`/`08`/`09` 无实元素（`review-2.6` F2、`review-2.8` F3、`review-2.9` F3） | 八页几何表 | 不删行、不加尾注；口径落 §3.2 与 `screens.md` §4.1 | 加尾注会造成同一元素两种表述，反而违反逐字一致 |
| D3 | `09` 新增深色画布未在屏库登记（`review-2.9` F2） | `screens.md` 第 09 行 | 已登记画布、状态与改动摘要 | 任务 2.10「同步 `screens.md` 各屏状态、改动摘要与必要登记」 |
| D4 | 页内 `plug-tag` 版本标签与包版本不一致（`review-2.6` F3 / `review-2.7` F6 / `review-2.8` F4） | 八页插件页样张 | 登记为既有约定（R1），不改稿 | 八包本分支均 0.1.1，页内标签各异，非本 spec 引入 |
| D5 | 几何表实宽 1202 溢出内容列 1074，末列需横向滚动 | 八页几何表 | 登记（R4），不改稿 | 成因是 `卡内配置标题` 行长选择器（元素列 205→364 px）；要消掉须改共用层 `.table` 语义，越出本票边界 |
| D6 | `07` 卡外样张自述位置、`07` 无实例空态样张（`review-2.7` F3 / F4） | `07` 配置节 | 登记（R2 / R3），不改稿 | 前者属文案微调、后者属新增覆盖项，均需单开一票 |

## 证据明细

### 1 Open Design run 记录

- 材料写入（`write_file`，utf8）：`assets/briefs/_/07-cost-panel-geometry-r1.md`、`assets/fixes/_/07-cost-panel-geometry-r1.md`。两版如实记录：v1 为 2,217 B / 1,383 B（18:36:09，先于 run 启动 18:36:27）；v2 为 2,218 B / 1,384 B（18:47:49，晚于 run），差异只是把材料里的「第 9 个数据行」更正为「第 12 个数据行」（各 +1 字节），不涉 HTML、未重跑 run。
- `runId 9ce45274-5771-40fd-8f60-66f36c8a583d`｜`clientRequestId 0050490D-9BD3-4A1F-A1F8-9E09BFB8E6AB`（`reused: false`）｜agent `amr`｜model `deepseek-v4.1-flash`｜`status: succeeded`｜`exitCode 0`｜`artifactCount 1`｜`artifactPaths ["07-cost-panel.html"]`｜`deliverableValid true`｜`endedWithUnfinishedWork false`｜createdAt→terminalAt 36.3 秒（1,798,454,187,416 → 1,798,454,223,747）。
- run 内工具：`tool_use` 5 次全为 Bash（读 brief / 取行号 / 定点替换 / 两条自检）；替换语句为 `assert s.count(old)==1` 后 `str.replace`，即**只命中一处**，无 `write_file` / `create_artifact` 写 HTML，无 `git checkout|reset`。
- 独立复核（不看 run 自报）：`07` 字节 73,134 → 73,140（+6 = 「输入」6 B → 「单行输入」12 B）、行数 1,379 不变；`grep -c '单行输入'`=1、`grep -c '<td>输入 '`=0、`<tr>`=31、`<style`=0、`style="`=0。
- CDP 渲染复核（1440×900 DPR 2）：几何表 21 数据行 / 6 列，`.cfg-input` 行六格 `单行输入 .cfg-input`｜`36`｜`0.5px`｜`12`｜`13`｜`0 12`；页面 `docW = bodyScroll = 1440`（无页面级横向溢出）；`<style>` 元素 0、带 `style` 属性元素 0。

### 2 复核读数（复算入口与脚本口径见报告 §2.1）

- 几何表数据行：`01` 31、`02` 19、`03` 18、`04` 15、`06` 14、`07` 21、`08` 16、`09` 15；`00` 无字段几何表（仅「共用类 / 所在文件 / 用法」三行声明表，三个类名与八页同名行逐字对位）。
- 跨页共享类名 22 个（≥2 页出现）；差异类数：修前 1、修后 0。新增三行六格文本八页全等；`<tr>` 原文 raw sha256 为「`01` 一组（`60eb2d6c` / `90759870` / `c2286df3`）+ 其余七页一组（`7a0a1478` / `0e055de1` / `7d022eba`）」，把 `01` 每行前导空白去掉 2 个空格后与七页逐字节相等，归一化空白后三行 sha 各为 `93d89538` / `29561958` / `18e7d170`。
- 共用类「行登记 / 实元素」（全表见报告 §3.1）：`.cfg-card` 八页行齐、元素各 2；`.cfg-div` 元素 `01` 2 / `02` 2 / `03` 6 / `07` 2 / 其余 0；`.cfg-note` 仅 `09` 登记且元素 0（反向：`07` 2 处、`02` / `00` 各 1 处使用但无登记行）；`.pkg-section-title.cfg-panel-title` 八页行齐、元素各 2。
- 残留清零（全页字符串计数）：`使用前置` / `fig-guide` / `已覆盖` / `配置 JSON` / `状态徽章` 在九页全为 0；`01` 的历史对照 `e934c34`（9 / 5 处、30 行）→ `8e0e9b8`（0 / 0、31 行）。
- 三行取值回溯：标题 20/500 + `margin 0 0 12` ← `components.css:1171-1176`；卡片 `padding 12 16 · gap 0`、`0.5px`、圆角 12 ← `settings-form.css:413-421` + `tokens.css:183`；分隔线 `上 0.5px` ← `settings-form.css:424-426`；`.cfg-note` 12 + `margin 0 0 12` ← `settings-form.css:141-146`。
- 落盘材料（现态，即针对评审 F1–F4 的文档修订版）：报告 `assets/reports/_/geometry-audit-20261228.md`（14,908 B，sha256 `0d267229…`）；截图 `assets/reports/_/210-verify-shots/07-geometry-1920.png`（278,991 B）、`07-card-light.png`（625,026 B）；`screens.md`（14,983 B / 55 行，sha256 `0e37c348…`）。三份 OD 文件均与本地副本逐字节相等；修订只动文档，未改 HTML、未重跑 run。

### 3 前序待收口六项逐条

1. `.cfg-div` / `.cfg-note` 行在部分页无真实节点 → **核实成立但按口径不删**：`01`/`02`/`03`/`07` 有实元素（分别为 2 / 2 / 6 / 2 处，`review-2.6` F2 说的「01–04 全为 0」与实际不符，`01`/`02`/`03` 在 2.2–2.4 后即有节点），`04`/`06`/`08`/`09` 为 0；`09` 的 `.cfg-note` 行 0 元素。处置见 D2。
2. `09` 新增深色画布登记 → 已在 `screens.md` 第 09 行登记画布名与该状态（第三条关闭且「恢复默认」可点）。
3. 页内版本标签与包版本不一致 → 核实成立、属既有约定，登记 R1（不改稿）。
4. 2.1–2.5 与 2.6–2.9 三行跨 00–09 逐格互检 → 通过：三行六格文本八页全等（`01` 原文多一级缩进，归一化空白后 `<tr>` 全等，sha 见 §2）；`00` 只以声明表对位类名。
5. `screens.md` 与正式屏一致 → 已同步（见 §5，实写 55 行）。
6. 旧提示块行与旧档位残留清零 → 通过（表 D 全 0 + `01` 历史对照）。

### 4 判据对位

- 需求 1.4（八配置页同一卡片壳层、浅/深）：八页 `.cfg-card` 各 2、`.cfg-panel-title` 各 2，取值同源。
- 需求 3.8 / 5.4（分隔线形态统一、卡外内容不变）：`.cfg-div` 行八页同文；本轮只改 `07` 表格文本，画布与卡外内容零改动。
- SC-1…SC-8：各屏核对要点沿用 2.2–2.9 评审结论，本轮零回退（`07` 仅表格文本一处）。
- `design-dispatch` §1：HTML 只经 `start_run` → `get_run`；`.md` / `screens.md` 经 `write_file`；未手写、未手改任何 `*.html`。

### 5 未做与交接

- 未改共用层（`.table` 长串折行若要改属语义变更，见 R4，交控制器裁决）；未改 `00`–`09` 其它页；未改 `tasks.md`、未提交、未推远端。
- 仓内改动仅 `.kiro/specs/20261219-config-page-panel-refine/task-back/impl-2.10.md`（新增，未跟踪）；OD 项目改动为 `07-cost-panel.html`、`screens.md`、`assets/briefs/_/07-cost-panel-geometry-r1.md`、`assets/fixes/_/07-cost-panel-geometry-r1.md`、`assets/reports/_/geometry-audit-20261228.md`、`assets/reports/_/210-verify-shots/`。
- 交接建议：R1–R4 若需处置，各自单开一票（R4 属共用层，R2/R3 属 `07` 文案与覆盖项）。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.10 几何表与 `screens.md` 一致性收口
- MODEL: deepseek-v4.1-flash｜REASONING_EFFORT: high｜OD agent: amr / deepseek-v4.1-flash
- RUNS: 9ce45274-5771-40fd-8f60-66f36c8a583d（07，succeeded）
- FILES: `07-cost-panel.html`（一处表格文本）、`screens.md`（全文重写）、两份 `.md` 材料、报告与两张截图（OD 项目）
- VERIFY: 跨页差异类数 0；残留五项计数全 0；`07` 字节 +6 / 行数不变；`<style>` 0 / 行内 `style` 0
- BOUNDARY OK: 未改共用层语义、未改仓内源码、未改 `tasks.md`、未提交
- REVISION: 针对 `task-back/review-2.10.md` 的 F1–F4 修订文档表述（三行 `<tr>` 非八页字节全等、`.cfg-note` 双向口径、`screens.md` 旧条款号、材料两版字节 / mtime），未改 HTML、未重跑 run
- CONCERNS: R4（几何表宽度溢出内容列）需控制器裁决是否单独立项；R1–R3 为既有现象，已登记
