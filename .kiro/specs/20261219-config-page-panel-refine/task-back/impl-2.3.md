---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/verify-shots/
---

## 变更摘要

- 只经 Open Design MCP 改 `02-open-design-mcp.html`（两轮 run）：浅 / 深两态配置节的 `section.pkg-section[data-plugin-config]` 收成唯一子节点 `div.cfg-card`，卡内首项为唯一「配置」标题 `div.pkg-section-title.cfg-panel-title`（20 / 28 / 500），「连接测试」动作行加 `cfg-div` 得「启用」与动作行之间一条顶层分隔线，卡内底部 `cfg-footer > button.cfg-save`「保存」原样保留；深色画布 `cfg-note`「插件行已关闭…」留在卡内紧跟标题。
- 几何表 16 → 19 行：`面包屑 .pkg-crumb` 行后插入「卡内配置标题 `.pkg-section-title.cfg-panel-title`」「配置卡 `.cfg-card`」两行，`动作行拆分 .is-split` 行后插入「顶层分隔线 `.cfg-div`」一行；三行与 `01-figma-mcp.html` 逐字同文，02 全表 19 行在 01 里逐格相同（差异 0 行）。
- r1 整改只一处越界：出稿 run 把 B 节导语末句的「端点与配置」改成「连接信息与配置」（配置节外内容），已还原原句；配置节结构与几何表未因此变动。
- 渲染读数：两态卡内 `.pkg-section-title` 计数各 1、卡内仅动作行有 `border-top`（声明 0.5px / 渲染 1px）、`<style` 0、`style="` 0；1440 与 390 均 `scrollWidth == clientWidth`，横向溢出 0 处。
- 文件 525 → 553 行；共用层 `assets/*.css`、`00-base.html`、`01`、`03`–`09`、`proto/`、`screens.md` 与任何 `.md` 均未改（mtime 逐项核对）。未提交。

## 证据明细

### 1 Open Design run 记录

| 项 | 出稿 | 整改 r1 |
| --- | --- | --- |
| 项目 | `dsh-plugins`（baseDir `~/Workspaces/open-design-workspace/dsh-plugins`） | 同 |
| brief / 整改单 | `assets/briefs/_/02-open-design-mcp-config-card.md`（本任务新建） | `assets/fixes/_/02-open-design-mcp-config-card-r1.md`（本任务新建） |
| runId | `9293bfea-cfc6-4290-96e0-fb6f403646bb` | `a1713883-971b-4be1-9d99-73bd221c776a` |
| requestId | `B4E2C1A7-5F3D-4A29-9C6B-1D0E8F27A453` | `C7A19E44-2B6D-4F81-8E35-90D24A7B1C58` |
| agent / status | `opencode`；`succeeded`、`artifactCount=1`、`artifactPaths=["02-open-design-mcp.html"]`、`deliverableValid=true`、语法校验 `pass`（0 diagnostic） | 同；`succeeded`、`artifactCount=1`、语法 `pass`、耗时 17.4 s |
| 事件流 | `…/data/runs/9293bfea-cfc6-4290-96e0-fb6f403646bb/events.jsonl` | `…/data/runs/a1713883-971b-4be1-9d99-73bd221c776a/events.jsonl` |
| 假成功排查 | 产物 mtime `12-15 18:52:29` → `12-20 01:16:49`，行数 525 → 553，`artifactPaths` 命中本票期望路径；页内结构、计数与几何表复读确认已落盘（§2–§5）。 | mtime → `12-20 01:19:29`，117 行原句回位、「连接信息」计数 0；结构与行数未变。 |

出稿 run 的 6 次 `edit`（从 `events.jsonl` 逐条取）为：浅色配置节、深色配置节、几何表 +2 行、几何表 +1 行（含一次补 `<td>` 的修正）、B 节导语改写。无 `write_file` / `create_artifact` 投递内容，无手改 HTML/CSS。

### 2 改动文件与行区间

| 文件 | 改动 | 行区间 |
| --- | --- | --- |
| `02-open-design-mcp.html` | 浅色画布配置节：`cfg-card` 收口 + 标题加 `cfg-panel-title` + 动作行加 `cfg-div` | 153–180 |
| 同上 | 深色画布配置节：同上，`cfg-note` 留在卡内标题之后 | 217–244 |
| 同上 | 几何表：插入「卡内配置标题」「配置卡」两行 | 446–461 |
| 同上 | 几何表：插入「顶层分隔线」一行 | 478–485 |
| 同上 | B 节导语末句（r1 还原为原句） | 117 |

未改动：`assets/settings-form.css`、`assets/components.css`（12-20 00:27:35）、`assets/app.css`（12-11 19:55）、`assets/tokens.css`（12-09 16:59）、`00-base.html`（12-20 00:27:44）、`01-figma-mcp.html`（12-20 00:55:23）、`03` / `04` / `06` / `07` / `08` / `09`（12-15 ~ 12-19，均早于本任务）、`screens.md`（12-19 23:59:37）、`proto/`（12-19 18:08）。设计项目侧未做任何 git 提交。

### 3 渲染读数（无头 Chrome + CDP `Emulation.setDeviceMetricsOverride`，dpr 1）

| 读数 | 浅色画布 | 深色画布 |
| --- | --- | --- |
| `section[data-plugin-config]` 数 | 2 | — |
| 配置节子节点 | `["cfg-card"]`（唯一） | 同 |
| 卡内子序 | 标题 → `cfg-form` → `cfg-action-row is-split cfg-div` → `cfg-footer` | 标题 → `cfg-note` → `cfg-form` → 动作行 → `cfg-footer` |
| 卡内 `.pkg-section-title` 计数 | 1 | 1 |
| 标题字号 / 行高 / 字重 / 下边距 | `20px` / `28px` / `500` / `0 0 12px` | 同 |
| 卡片底色 | `rgb(245,246,247)` | `rgb(44,44,46)` |
| 卡片边框 | 声明 0.5px `rgba(0,0,0,0.1)`，渲染 `1px` | `rgba(255,255,255,0.12)` |
| 卡片圆角 / 内衬 | `12px` / `12px 16px` | 同 |
| 各子块 `border-top` | 标题 0 · `cfg-form` 0 · 动作行 `1px` · `cfg-footer` 0 | 标题 0 · `cfg-note` 0 · `cfg-form` 0 · 动作行 `1px` · `cfg-footer` 0 |
| 保存按钮 | 文案「保存」、`13px`、在卡内最后一项 | 同 |
| 页内其它小节标题 | 无（本页除卡内「配置」外无 `.pkg-section-title`） | 同 |
| `<style>` / 带 `style` 属性元素 | 0 / 0 | 0 / 0 |
| 横向溢出 | 1440：`scrollWidth 1440 = clientWidth 1440`；390：`390 = 390`，越界元素 0 | 同 |
| 画布数 / 配置节数 / 四态样张 / 状态表 | `section.canvas` 5 · 配置节 2 · `.comp` 4 · 表格数据行 24（状态表 5 + 几何表 19），与改前一致 | — |

### 4 几何表核对（16 行 → 19 行）

新增三行（格内文字逐字如下，列序：元素 / 尺寸 / 边框 / 圆角 / 字号 / 内衬与间距）：

| 元素 | 尺寸 | 边框 | 圆角 | 字号 | 内衬 / 间距 |
| --- | --- | --- | --- | --- | --- |
| 卡内配置标题 `.pkg-section-title.cfg-panel-title` | — | — | — | 20 / 500 | margin 0 0 12 |
| 配置卡 `.cfg-card` | 内容撑开 | 0.5px | 12 | — | padding 12 16 · gap 0 |
| 顶层分隔线 `.cfg-div` | — | 上 0.5px | — | — | — |

- 逐格扫描：19 个元素行、六列取值内无运算符（`20 / 500` 为字号 / 字重档位写法，与 `01` 同文）、无括号来由、无「宿主原为…」类差异解释、无旧值；`宿主` 仅作「状态标签」圆角档位名出现（改前既有）。
- 跨页比对：02 的 19 个元素行与 `01-figma-mcp.html` 同名行逐格比对，**差异 0 行**；`「保存」 .cfg-save` 行未改，与 01、02 改前同文。
- 表下 C 节 `p.sec-lede` 保持「以下取值与 assets/settings-form.css、assets/components.css 一致」，未加行数说明。

### 5 截图核验（`task-back/verify-shots/`）

| 截图 | 内容 | 结论 |
| --- | --- | --- |
| `od1440-light-card.png` | 1440 浅色配置卡特写（dpr 2） | 过：卡片边界可辨（`#f5f6f7` + 0.5px 边线）；「配置」20 档明显大于字段标签 13 档；「启用」与「连接测试」之间一条线；「保存」在卡内底部；无卡外内容混入 |
| `od1440-dark-card.png` | 1440 深色配置卡特写 | 过：结构同浅色；`#2c2c2e` 卡片对 `#232324` 画布靠底色 + 边线可分辨；提示句在卡内标题之后；单条分隔线；保存仍在卡内 |
| `od390-light-card.png` | 390 浅色配置卡 | 过：提示句折两行、开关与「测试」按钮不挤压、一条分隔线、保存仍在卡内、无横向溢出 |
| `od390-dark-card.png` | 390 深色配置卡 | 过：同上；状态句「已停用…」折行后仍与状态点同行起排 |
| `od1440-states.png` | 四态样张 + 状态四档表 | 过：四态顺序与文案未变，「测试中」按钮 `disabled` 且文案「测试中…」，失败句「先启动 Open Design，再点「测试」重试」无旧引用 |
| `od1440-geometry.png` | 几何表首屏 | 过：三行落位正确（卡内配置标题 → 配置卡 → 动作行 → 动作行拆分 → 顶层分隔线）；末列被 `.table-scroll` 横向滚动容器裁切属改前既有形态，页面级 `scrollWidth` 未溢出 |
| `od1440-full.png` | 1440 整页（缩放 35%） | 过：A 块、B 块双画布、四态样张、状态表、几何表齐全，页头与页脚未变 |

### 6 逐条结论（`design-dispatch` §4 通用五条 + 按屏两条）

1. 取值有来源：过——卡片底色 `--module-bg`、边线与线 `--line-soft`、圆角 `--radius`（12，落 R-DESIGN-11 六档）、标题 20（落 R-DESIGN-10 六档）全部经共用类，未新造值。
2. 主行动唯一：过——卡内主按钮只有「保存」一枚，动作行按钮为 `btn-secondary btn-sm`。
3. 三态齐全：过——四态样张（未测试 / 测试中 / 已连接 / 失败）与状态五档表齐全，测试中按钮 `disabled` 且文案「测试中…」，失败句含原因与下一步。
4. 密度够：不适用——单插件包详情页，无长列表或表格化数据。
5. 文案真实：过——全页中文实句，无 lorem / 英文占位 / spec、门禁一类内部术语；`配置 JSON` / `同步` 计数 0。
6. 继承一致：过——卡片、卡内标题、分隔线、保存行与 `01-figma-mcp.html` 的 C 块配置节同形同值，共用类同名；几何表三行与 01 逐字同文。
7. 回归：过——A 块、四态样张、状态五档表、包名 / 描述、页头与页脚未变；画布数 5、配置节 2、`.comp` 4 与改前一致；`<style>` 与行内 `style` 仍为 0；r1 还原后 B 节导语回到原句。

### 7 需求与 SC-2 核对

| 需求 / 核对要点 | 结论 |
| --- | --- |
| 1.1 / 1.2 / 1.3 | 过：配置项、动作行与「保存」收进同一张 `cfg-card`；保存位于卡内底部、未新增第二枚；卡片不包裹包名、描述、四态样张与状态表 |
| 1.4 | 过：浅 / 深两态同结构，卡片在两种主题下都与页面背景可分辨 |
| 2.1 / 2.2 / 2.3 | 过：卡内顶部唯一「配置」标题；档位 20 / 28 / 500 高于 `pkg-section-title` 基础 14 / 20 / 500；本页除该标题外无其它小节标题，未动其它档位 |
| 3.1 / 3.2 / 3.3 / 3.8 | 过：浅深各一条顶层分隔线落在「启用」字段与「连接测试」动作行之间；首项前（含深色提示句前）与保存前无线；线宽与颜色同共用类 `--line-soft`，与 01 同形 |
| 5.3 | 过：连接测试动作行结构（标题 + 状态点 + 状态句 + 右侧唯一「测试」）、四态样张与状态五档表、深色停用态（开关 `disabled`、按钮 `disabled`）保持既有呈现 |
| 5.4 | 过：配置节外的 A 块、页头、包名 / 描述、四态样张、状态表、C 节导语与表下文字均未改动（r1 把越界改写的导语句还原） |
| SC-2 核对要点 1–7 | 过：卡片 + 卡内顶部标题（同页其它内容与档位未变）；卡内只有启用字段、连接测试行与卡内底部保存（无配置 JSON / 粘贴说明 / 端点读数 / 「同步」按钮）；一条分隔线、首末无线；连接测试行结构与「测试中…」禁用态未变；只有「启用」带「恢复默认」、无状态徽章与第二份状态文字；失败与「配置无法解析」句仍在连接测试描述行、按钮文案前后不变；浅深两态边界可辨、无横向溢出 |

- `docs/standards/09-设计稿.md`：R-DESIGN-1（三部分与四份共用表齐在、`<link>` 引用未变）、R-DESIGN-2 / 10 / 11（取值全部落在宿主 token 与六档内）、R-DESIGN-3②（几何表只写取值与档位名、跨页同元素逐字一致）、R-DESIGN-4 / 5（深浅两态 × 1440 / 390 截图、逐条结论）、R-DESIGN-13（`<style>` 0、行内 `style` 0）均过。
- `docs/standards/08-配置页.md` 相关面（R-CONFIG-9「恢复默认」逐项、R-CONFIG-11 无覆盖徽章、R-CONFIG-24 状态只在验证段描述行、R-CONFIG-25–29 状态四档与文案）随 SC-2 核对要点 4–6 一并过；该文件无卡片 / 分隔线条款，稿面结构判据以 `09-设计稿.md` 与 `ui-design.md` 为准。

### 8 约束核对与边界观察

- 稿面只经 Open Design MCP 改：`start_run` → `get_run` 两轮，未用 `write_file` / `create_artifact` 投递内容，未手改 HTML / CSS。
- 页内 `<style` 计数 0、行内 `style="` 计数 0；`<link>` 四份共用表引用与顺序未变。
- 共用层未改，无边界冲突；本任务也未收到需改共用层的信号。
- 观察（不属本任务范围，留 2.10 / 后续裁决）：
  1. `screens.md` 的 02 行仍记「几何表 16 行」，实际已 19 行；状态列与跨页几何表一致性由 2.10 收口，本任务按边界未触碰。
  2. 深色画布的 `div.cfg-note`（停用提示句）在卡内标题之后、`cfg-form` 之前，属既有内容与既有顺序的最小迁入；其它页（`09`、`07`）的 `cfg-note` 不在卡片开头位置，暂无可对齐的同形态先例，是否统一留待后续屏。
  3. `04` / `06` 等页面上一次会话遗留的 `M` 状态与本任务无关；本次两轮 run 只写 `02-open-design-mcp.html`。

### 9 未做与交接

- 未改 `tasks.md`、未提交、未改仓库代码、未改 `ui-design.md`、未改 `screens.md`。
- `screens.md` 与跨页几何表一致性、以及 2.4–2.9 各屏同步，分别由 2.10 与后续任务承接。
