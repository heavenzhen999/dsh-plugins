---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/verify-shots/
---

## 变更摘要

- 只经 Open Design MCP 改 `01-figma-mcp.html`：浅 / 深两态配置节收进 `div.cfg-card`（卡内首子节点为唯一「配置」标题 `div.pkg-section-title.cfg-panel-title`），「连接测试」动作行加 `cfg-div` 得一条顶层分隔线，卡内底部新增 `cfg-footer > button.cfg-save`「保存」。
- 「使用前置」提示块（标题 / 桌面版要求 / 导入步骤 / 下载链接 / 端口 3055 提示）整块删除；失败句改为自包含句（含失败原因 + 「先检查 Figma 桌面版与 Figwright 插件是否在运行，再点一次「测试」」），不再引用「使用前置」；两处 page lede 的旧引用同改。
- 几何表同步：删 4 行（`组件配置列 .fig-cfg`、`说明块 .fig-guide`、`说明块标题 .fig-guide-title`、`端口提示 .fig-guide-port`）、增 4 行（`配置卡 .cfg-card`、`卡内配置标题 .pkg-section-title.cfg-panel-title`、`顶层分隔线 .cfg-div`、`「保存」.cfg-save`），行数仍 31；每格只写取值与档位名，无算式、无来由、无旧值。
- 文件 918 → 906 行；`<style` 0、行内 `style` 0；共用层 `assets/*.css`、`00-base.html`、`02`–`09`、`proto/`、`screens.md` 与任何 `.md` 均未改（mtime 逐项核对）。未提交。

## 证据明细

### 1 Open Design run 记录

| 项 | 值 |
| --- | --- |
| 项目 | `dsh-plugins`（baseDir `~/Workspaces/open-design-workspace/dsh-plugins`） |
| brief | `assets/briefs/_/01-figma-mcp-config-card.md`（本任务新建） |
| runId | `3346630e-8b85-459c-acd7-ae1bed482102` |
| requestId | `3A5B553B-D34A-4651-8E4F-F594C9B886AA` |
| agent | `opencode` |
| status | `succeeded`、`artifactCount=1`、`artifactPaths=["01-figma-mcp.html"]`、`deliverableValid=true`、`deliverableSyntaxValidation.status=pass`（0 diagnostic） |
| 事件流 | `~/Library/Application Support/Open Design/namespaces/release-stable/data/runs/3346630e-8b85-459c-acd7-ae1bed482102/events.jsonl` |
| 假成功排查 | 产物 mtime `Dec 15 17:39:26` → `Dec 20 00:55:23`，行数 918 → 906，`artifactPaths` 命中本票期望路径；页内结构、计数与几何表逐项复读确认改动已落盘（见 §2–§5）。 |

一轮过，无整改单（`assets/fixes/_/` 无本票新增文件）。

### 2 改动文件与行区间

| 文件 | 改动 | 行区间 |
| --- | --- | --- |
| `01-figma-mcp.html` | 页头 lede：「使用前置」→「保存」 | 22 |
| 同上 | C 节 `sec-lede`：「使用前置」→「保存」 | 334 |
| 同上 | 浅色画布配置节：`cfg-card` 收口 + 卡内标题 + `cfg-div` + `cfg-footer/cfg-save`，删 `fig-cfg` 与提示块 | 369–396 |
| 同上 | 失败样张失败句改写 | 480 |
| 同上 | 深色画布配置节：同上 | 561–587 |
| 同上 | D 节 `sec-lede`：补 `assets/settings-form.css` | 621 |
| 同上 | 几何表：增「卡内配置标题」行 | 741–747 |
| 同上 | 几何表：`组件配置列` 行替换为「配置卡」行 | 789–795 |
| 同上 | 几何表：增「顶层分隔线」行 | 845–851 |
| 同上 | 几何表：三条说明块行替换为「保存」行 | 885–891 |

未改动：`00-base.html`（mtime 12-20 00:27:44）、`assets/components.css` / `assets/settings-form.css`（12-20 00:27:35）、`assets/app.css`（12-11 19:55:25）、`assets/tokens.css`（12-09 16:59:49）、`02`–`09` 各页（最新 12-19 23:45）、`screens.md`（12-19 23:59:37）、`proto/`。设计项目侧未做任何 git 提交。

### 3 渲染读数（Chrome，`Emulation.setDeviceMetricsOverride`）

| 读数 | 浅色 | 深色 |
| --- | --- | --- |
| `section.pkg-section[data-plugin-config]` 数 | 2（浅 / 深） | — |
| 卡内首子元素 | `pkg-section-title cfg-panel-title` | 同 |
| 卡内子序 | 标题 → `cfg-form` → `cfg-action-row is-split cfg-div` → `cfg-footer` | 同 |
| 卡片 `background-color` | `rgb(245,246,247)` | `rgb(44,44,46)` |
| 卡片边框 | 声明 `0.5px solid rgba(0,0,0,0.1)`，渲染 `1px` | 声明 `0.5px solid rgba(255,255,255,0.12)` |
| 卡片圆角 / 内衬 / gap | `12px` / `12px 16px` / `0px` | 同值 |
| 标题字号 / 行高 / 字重 / 外边距 | `20px` / `28px` / `500` / `0 0 12px` | 同值 |
| 卡内 `.pkg-section-title` 计数 | 1 | 1 |
| 落线块 | 仅动作行 `border-top: 1px solid rgba(0,0,0,0.1)`；标题、`cfg-form`、`cfg-footer` 均 `0` | 仅动作行 `rgba(255,255,255,0.12)` |
| 保存按钮 | 文案「保存」、`13px`、位于卡内 `cfg-footer` | 同 |
| 同页其它小节标题 | 「包含的组件」`14px / 20px / 500`（档位未变，不在卡内） | 同 |
| 页内 `<style>` / 带 `style` 属性元素 | 0 / 0 | 0 / 0 |
| 页面横向溢出 | 1440：`scrollWidth 1440 = clientWidth 1440`；390：`390 = 390`（卡、字段、动作行、footer 越界元素 0） | 同 |
| 提示块相关节点 | 配置节内 `.fig-guide` / `.notice` 0；全页文本「使用前置」0 | 同 |
| 连接测试四态 | 4 个 `.comp`：未测试（`dot is-idle`，按钮「测试」可点）→ 测试中（按钮「测试中…」`disabled`）→ 已连接（`dot`，「测试」）→ 失败（`dot is-danger`，「测试」）；状态四档表 5 行 × 3 列未改 | — |
| 画布数 / 配置节数 | `section.canvas` 7、配置节 2（A/B/C 深浅 + D），与改前一致 | — |

### 4 几何表核对（31 行 → 31 行）

删除 4 行：`组件配置列 .fig-cfg`、`说明块 .fig-guide`、`说明块标题 .fig-guide-title`、`端口提示 .fig-guide-port`。
新增 4 行（格内文字逐字如下）：

| 元素 | 尺寸 | 边框 | 圆角 | 字号 | 内衬 / 间距 |
| --- | --- | --- | --- | --- | --- |
| 卡内配置标题 `.pkg-section-title.cfg-panel-title` | — | — | — | 20 / 500 | margin 0 0 12 |
| 配置卡 `.cfg-card` | 内容撑开 | 0.5px | 12 | — | padding 12 16 · gap 0 |
| 顶层分隔线 `.cfg-div` | — | 上 0.5px | — | — | — |
| 「保存」`.cfg-save` | 内衬 5px 14px | 1px 透明 | 12 | 13 | footer padding-top 16 |

- 逐格扫描：`tbody` 31 行、31 个元素单元格，`cell-mono` 全部取值内无运算符（唯一 `×` 出现在 `48×48`、`轨道 36×20`、`68×28` 这类尺寸写法）、无括号来由、无「宿主原为…」类差异解释、无旧值；`宿主` 仅作为「状态标签」圆角列的档位名出现（改前既有）。
- `.cfg-save` 行与 `02-open-design-mcp.html`（第 505–511 行）逐字同文，供 2.10 跨页比对直接通过。
- 画布头 `canvas-note` 仍为「31 行」；表下既有 `p.caption`（`36 = content-box 的 34 + 上下各 1px 边框；34 = border-box`）原样保留——它在表格之外（R-DESIGN-3 判「表格内」），且 `03`、`08` 两页现有同文，跨页统一由 2.10 收口，本任务不单改。

### 5 截图核验（`task-back/verify-shots/`）

| 截图 | 内容 | 结论 |
| --- | --- | --- |
| `fig1440-light-card.png` | 1440 浅色配置卡特写 | 过：卡片边界可辨；「配置」20/28/500 在卡顶且明显大于字段标签；「启用」与「连接测试」之间一条线；「保存」在卡内底部；「包含的组件」在卡外且标题仍 14 档 |
| `fig1440-dark-card.png` | 1440 深色配置卡特写 | 过：结构同浅色；`#2c2c2e` 卡片对深色画布靠底色 + 边框可分辨；单条分隔线、卡内保存、无提示块 |
| `fig1440-fail-sample.png` | 1440 四态样张（含失败句） | 过：失败句为「连接失败（bridge-down）：桥进程已退出，本代自动重启次数已用尽；先检查 Figma 桌面版与 Figwright 插件是否在运行，再点一次「测试」。」，无「使用前置」引用；其余三态文案未变 |
| `fig1440-geometry.png` | 1440 几何表首屏 | 过：新增 4 行落位正确（卡内配置标题紧跟节标题、配置卡在 `组件行状态` 之后、顶层分隔线在 `动作行拆分` 之后）、无说明块行；末列被 `.table-scroll` 的横向滚动容器裁切属改前既有形态，页面级 `scrollWidth` 未溢出 |
| `fig1440-full.png` | 1440 整页（缩放 50%） | 过：七张画布齐全，A / B 块与「包含的组件」「测试连接四态」区域未变 |
| `fig390-light-card.png` | 390 浅色配置卡 | 过：hint 折两行、开关与按钮不挤压、一条分隔线、保存仍在卡内、无横向溢出 |
| `fig390-dark-card.png` | 390 深色配置卡 | 过：同上 |

### 6 逐条结论（design-dispatch §4 通用五条 + 按屏两条，本任务适用面）

1. 取值有来源：过——卡片底色 `--module-bg`、边线与分隔线 `--line-soft`、圆角 `--radius`（12，落 R-DESIGN-11 六档）、标题 20 字号（落 R-DESIGN-10 六档）全部经共用类，未新造值。
2. 主行动唯一：过——卡内主按钮只有「保存」一枚，动作行按钮为 `btn-secondary btn-sm`。
3. 三态齐全：过——连接测试四态样张齐全（未测试 / 测试中 / 已连接 / 失败），测试中按钮 `disabled` 且文案「测试中…」，失败句含原因与下一步。
4. 密度够：不适用——本屏是单插件包详情页，无长列表或表格化数据。
5. 文案真实：过——全页中文实句，无 lorem / 英文占位 / spec、门禁一类内部术语；「使用前置」计数 0。
6. 继承一致：过——卡片、卡内标题、分隔线与 `00-base.html` B 节样张逐字同形，共用类同名同值；「保存」行与 `02` 页同文。
7. 回归：过——A / B 块、页头、`包含的组件`、四态样张与状态表、D 节表下 caption 未变；画布数 7、配置节 2 与改前一致；`<style>` 与行内 `style` 仍为 0。

### 7 需求核对

| 需求 | 结论 |
| --- | --- |
| 1.1 / 1.2 / 1.3 | 过：配置节、动作行、保存收进同一张 `cfg-card`；保存位于卡内 `cfg-footer`；卡片不包裹「包含的组件」与页面其它区块 |
| 1.4 | 过：浅 / 深两态同结构，卡片在两种主题下都与页面背景可分辨 |
| 2.1 / 2.2 / 2.3 | 过：卡内顶部唯一「配置」标题；档位 20/28/500 高于同页「包含的组件」14/20/500；其它小节标题档位未动 |
| 3.1 / 3.2 / 3.3 / 3.8 | 过：浅深各一条顶层分隔线落在「启用」与「连接测试」之间；首项前与保存前无线；线宽与颜色同共用类 `--line-soft` |
| 4.1 / 4.2 | 过：提示块标题、桌面版要求、导入步骤、下载链接、端口提示全部不在页内；页内无 release 链接 |
| 4.4 | 过（不适用面已记）：本页不含插件详情文档区块，文档正文未出现在本页、也未改动 |
| 4.5 / 4.6 | 过：失败句自包含且不引用「使用前置」；四态状态句与按钮文案、状态点档位未变 |
| 5.3 / 5.4 | 过：连接测试操作行结构、四态与状态表保持；配置节外内容未改 |

### 8 约束核对与边界观察

- 稿面只经 Open Design MCP 改：`start_run` → `get_run`，未用 `write_file` / `create_artifact` 投递内容，未手改 HTML / CSS。
- 页内 `<style` 计数 0、行内 `style` 计数 0；`<link>` 四份共用表引用未变。
- 共用层未改，无边界冲突；本任务也未收到需改共用层的信号。
- 观察（不属本任务范围，留给 2.10 / 后续裁决）：
  1. `assets/app.css` 仍有 `.fig-cfg`（752）、`.fig-guide` / `.fig-guide-title` / `.fig-guide a` / `.fig-guide-port`（757–776）规则；`01` 已零引用，但 `proto/config-container-a.html`、`proto/config-container-b.html` 仍在用，规则并非死代码，故未删。
  2. 几何表表下 `p.caption` 的算式文案在 `01` / `03` / `08` 三页同文，是否移除属跨页口径，交 2.10。
  3. 本票补上了「保存」按钮：`01` 改前没有保存区（与 `00` / `02` 不一致），本 spec 需求 1.1 / 1.2 与 SC-1 核对要点 2 要求卡内底部有「保存」，属补齐既有口径，不是新增配置项或动作入口（需求 5.5 不冲突）。

### 9 未做与交接

- 未改 `tasks.md`、未提交、未改仓库代码、未改 `ui-design.md`、未改 `screens.md`。
- `screens.md` 状态列与跨页几何表一致性由 2.10 收口；`02`–`09` 各屏同步由 2.3–2.9 承接。
