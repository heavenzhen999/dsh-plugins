---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/verify-shots/
---

## 变更摘要

- 只经 Open Design MCP 改 `03-session-notification.html`：浅 / 深两张画布的配置节收成 `div.cfg-card`，卡内首项为唯一「配置」标题 `div.pkg-section-title.cfg-panel-title`（20 / 28 / 500、下留白 12），卡内底部 `cfg-footer > button.cfg-save`「保存」原样保留。
- 原第二个 `cfg-form`（三个开关字段同容器）拆成三个块：卡内四个顶层块为「音量」（`div.cfg-form`，无线）→「完成」「提问」「授权」（各 `div.cfg-form cfg-div`），三条顶层分隔线只落在后三块上边界；首项之上与 `cfg-footer` 之上 0 条；组内无叠加线（每块单字段，`.cfg-field + .cfg-field` 不再命中）。
- 评审整改 r1：浅色画布的 `div.pkg-extra`（上传四态样张）**留在 `section[data-plugin-config]` 内**、紧跟 `div.cfg-card` 之后，`</section>` 移到样张 `</div>` 之后；浅色配置节子节点为 `["cfg-card","pkg-extra"]`，两者间距回到 `.pkg-section` 的 12px（1440 / 390 实测均 12）。样张四段顺序、文案、禁用态与失败句逐字未变，未加 `cfg-div`。
- 几何表 15 → 18 行：`面包屑 .pkg-crumb` 行后插入「卡内配置标题 `.pkg-section-title.cfg-panel-title`」「配置卡 `.cfg-card`」「顶层分隔线 `.cfg-div`」三行，与 `01-figma-mcp.html`、`02-open-design-mcp.html` 同名行**逐格零差异**；其余 15 行一字未动（表内另有三行本页无对应元素，见 §8 第 2 条，登记给 2.10）。
- 渲染读数：两画布卡内 `.pkg-section-title` 各 1；顶层块边框只有三个事件块各 1px（标题 / 音量块 / `cfg-footer` 均 0）；`<style` 0、`style="` 0；1440（`scrollWidth 1440 = clientWidth 1440`）与 390（`390 = 390`，除 `.table-scroll` 内既有横向滚动外无越界元素）。
- 文件 531 → 563 行（27,493 B，mtime 12-20 01:57:43）；共用层 `assets/*.css`、`00-base.html`、`01` / `02` / `04`–`09`、`proto/`、`screens.md` 与任何 `.md` 均未改（mtime 逐项核对）。未提交、未改 `tasks.md`。

> 目录（节标题｜行号区间）：变更摘要 :8–18；证据明细 :19–20；1 Open Design run 记录 :21–38；2 改动文件与行区间 :39–49；3 渲染读数 :50–70；4 几何表核对 :71–85；5 截图核验 :86–98；6 逐条结论 :99–108；7 需求与 SC-3 核对 :109–123；8 越界登记与观察 :124–134；9 未做与交接 :135–141

## 证据明细

### 1 Open Design run 记录（三轮，如实）

| 项 | run A（未采用） | run B（出稿） | run C（整改 r1，现态） |
| --- | --- | --- | --- |
| runId | `ec5b57f5-b94f-4ff2-9564-3bc802cc638c` | `cb16e115-25a1-4d48-9d84-a01274f80f14` | `1337cbe7-d50f-4a2e-ac23-f5885be65a34` |
| requestId | `3B7D42C9-1E6A-4F58-9C1D-7A2E5B8F4D06` | `8E41B6D2-5C3A-4F7B-A2D9-6F10C4B8E253` | `C5E07F31-9A2B-4D68-B4E7-1F6309D25A84` |
| agent / model | `opencode` / `opencode-go/deepseek-v4.1-flash` | `deepseek-harness` / `deepseek-official/deepseek-flash` | 同 run B |
| brief / 整改单 | brief `assets/briefs/_/03-session-notification-config-card.md` | brief 同上 | 整改单 `assets/fixes/_/03-session-notification-config-card-r1.md`（本任务新建） |
| 进程侧 `status` | `failed`：`RATE_LIMITED / hard_quota`（OpenCode Go 月额度） | `succeeded`、`exitCode 0` | `succeeded`、`exitCode 0`、耗时约 22 s |
| `artifactCount` / `artifactPaths` | `0` / `[]` | `1` / `["03-session-notification.html"]` | `1` / `["03-session-notification.html"]` |
| 守护侧交付校验 | 未产出 | **`deliverableValid:false`、`deliverableValidation:"entry_missing"`**；事件流另有 `runtime_close`：`rpc_close_reason:"empty_output"`、`status:"failed"`（进程退出码仍为 0） | **`deliverableValid:false`、`deliverableValidation:"entry_missing"`**，与 run B 同值同因（项目 `metadata.entryFile` 为 `null`，交付校验找不到入口文件）；`failureCategory:null`、`endedWithUnfinishedWork:false`。取数时点在 run finalize 之前，该字段当时尚未写入；现态 `state.json` 已为 `false` / `entry_missing`，`get_run` 同样返回 `false` / `entry_missing` |
| 事件流诊断 | — | `empty_reply_ended_normally`（`AGENT_EXECUTION_FAILED`，收尾文字为空） | `runtime_close`：`status:"failed"`、`rpc_close_reason:"empty_output"`（`exit_code 0`）；`empty_reply_ended_normally`（`AGENT_EXECUTION_FAILED`）；`filesystem_empty_answer_autofilled`（`fileCount 1`、`files` 仅本页）——三条并列，均指收尾文字缺失，产物仍已变更 |
| 事件流路径 | `…/data/runs/ec5b57f5…/events.jsonl` | `…/data/runs/cb16e115…/events.jsonl` | `…/data/runs/1337cbe7…/events.jsonl` |

- **run B 的独立核验（四点，不依赖 `status`）**：① `artifactCount=1` 非 0；② `artifactPaths` 命中本票期望路径；③ mtime 由 `12-15 19:11` 更新为 `12-20 01:39:54`、行数 531 → 563、字节 25,699 → 27,493；④ 复读页内结构与几何表确认改动已落盘。结论：进程侧 succeeded 与守护侧 `deliverableValid:false / entry_missing` 并存，后者属交付校验层读数（该项目 `metadata.entryFile` 为 `null`），不得据此把 run 记成全绿。
- **run C 的独立核验（同一套四点）**：① `artifactCount=1` 非 0；② `artifactPaths` 命中本票期望路径；③ mtime `01:39:54` → `01:57:43`、行数仍 563、字节仍 27,493（只移动一条 `</section>`，行数与字节不变）；④ 复读 DOM：浅色 `section[data-plugin-config]` 子节点由 `["cfg-card"]` 变为 `["cfg-card","pkg-extra"]`、卡片与样张间距 12px，深色画布与几何表逐格未变。生成代理本轮只做 2 次 `edit`（删卡片后多余的 `</section>`、在样张 `</div>` 后补 `</section>`），无 `write_file`、未触碰其它文件。守护侧读数与 run B 一致：`deliverableValid:false` / `entry_missing`；进程侧 `succeeded` 只表示守护进程正常退出，不等于交付合格，不得据此把本 run 记成全绿。
- 本子代理未用 `write` / `edit` 触碰任何 `.html` / `.css`；两轮生成代理的写文件动作都在 OD 自己的会话内完成（run B 为 5 条 `bash` 内 `python3`，run C 为 2 条 `edit`）。

### 2 改动文件与行区间

| 文件 | 改动 | 行区间 |
| --- | --- | --- |
| `03-session-notification.html` | 浅色配置节：`section` → `div.cfg-card`（标题 + 四个顶层块 + `cfg-footer`），节内第二子节点为样张 | 152–277 |
| 同上 | 浅色画布 `div.pkg-extra`：留在节内、紧跟卡片（缩进 16 空格，子节点 18 空格），与卡片间距 12px | 216–276 |
| 同上 | 深色配置节：同浅色卡片结构（「完成」块内保留 `cfg-invalid`），无样张 | 314–378 |
| 同上 | 几何表：插入「卡内配置标题」「配置卡」「顶层分隔线」三行 | 463–486 |

未改动：`assets/tokens.css`（12-09 16:59:49）、`assets/app.css`（12-11 19:55:25）、`assets/components.css` 与 `assets/settings-form.css`（均 12-20 00:27:35）、`00-base.html`（00:27:44）、`01-figma-mcp.html`（00:55:23）、`02-open-design-mcp.html`（01:19:29）、`04`（12-19 23:10）、`06`（12-19 23:45）、`07` / `08` / `09`（12-15）、`screens.md`（12-19 23:59:37）、`proto/`（12-19 18:08）。设计项目侧未做任何 git 提交。

### 3 渲染读数（1440：无头 Chrome 全页 + 坐标裁剪；390：CDP 设备度量覆写 + 视口截图）

| 读数 | 浅色画布 | 深色画布 |
| --- | --- | --- |
| 配置节子节点 | `["cfg-card","pkg-extra"]` | `["cfg-card"]` |
| 卡内子序 | 标题 → 音量 `cfg-form` → 完成 `cfg-form cfg-div` → 提问 `cfg-form cfg-div` → 授权 `cfg-form cfg-div` → `cfg-footer` | 同 |
| 卡片与样张间距 | 1440：`1523 − 1511 = 12`；390：`1810 − 1798 = 12` | 不适用 |
| 样张是否在卡内 | 否（`extra.closest('.cfg-card')` 为 null） | — |
| 卡内 `.pkg-section-title` 计数 / 文案 | 1 / 「配置」 | 1 / 「配置」 |
| 标题字号 / 行高 / 字重 / 下边距 | `20px` / `28px` / `500` / `12px` | 同 |
| 卡片底色 / 边框 / 圆角 / 内衬 | `rgb(245,246,247)` / 声明 0.5px `rgba(0,0,0,0.1)`（渲染 1px）/ `12px` / `12px 16px` | `rgb(44,44,46)` / `rgba(255,255,255,0.12)` / `12px` / `12px 16px` |
| 各顶层块 `border-top` | 标题 0 · 音量 0 · 完成 1px · 提问 1px · 授权 1px · footer 0 | 同 |
| 组内附属动作 | 音量 0 个；完成 / 提问 / 授权 各 `试听` + `上传` | 同；完成块另有 `上传失败：文件需 ≤ 2 MB` |
| 音量滑块 | `input[type=range]` value 80 / max 100，读数「80%」，「恢复默认」在 | 同 |
| 保存按钮 | 文案「保存」，位于 `cfg-footer` 内、卡片最后一项 | 同 |
| 上传四态样张 | 四段依次 `试听+上传` / `试听:disabled + 上传中…:disabled` / `已上传 + 清除 + 上传` / `试听+上传` + 失败句，均在节内、卡片之外 | 无此块 |
| `<style>` / 带 `style` 属性元素 | 0 / 0 | 同 |
| 横向溢出 | 1440：`scrollWidth 1440 = clientWidth 1440`；390：`390 = 390`，除 `.table-scroll` 容器内的既有表格横向滚动外越界元素 0 | 同 |

> 390 档说明：宿主窗口有最小宽度（实测改宽到 390 时布局仍按 500 计），故 390 的版式与截图一律走 CDP `Emulation.setDeviceMetricsOverride`（390×844×1）；上表 390 数值取自该覆写下的 `documentElement` 与元素矩形。

### 4 几何表核对（15 行 → 18 行）

新增三行（列序：元素 / 尺寸 / 边框 / 圆角 / 字号 / 内衬与间距，元素列类名用 `span.mono`、取值列 `td.cell-mono`）：

| 元素 | 尺寸 | 边框 | 圆角 | 字号 | 内衬 / 间距 |
| --- | --- | --- | --- | --- | --- |
| 卡内配置标题 `.pkg-section-title.cfg-panel-title` | — | — | — | 20 / 500 | margin 0 0 12 |
| 配置卡 `.cfg-card` | 内容撑开 | 0.5px | 12 | — | padding 12 16 · gap 0 |
| 顶层分隔线 `.cfg-div` | — | 上 0.5px | — | — | — |

- 位置：三行紧接 `面包屑 .pkg-crumb` 行之后，次序「卡内配置标题」→「配置卡」→「顶层分隔线」→ 原 `单行输入 .cfg-input` 行。
- 跨页比对（脚本逐格）：三行在 `01` / `02` / `03` 三页**完全相同**；`02` 与 `03` 的共同元素行（15 行）逐格差异 0 行。
- 逐格扫描：18 个元素行、六列取值内无 `=` / `+` 类算式、无括号来由、无「宿主原为…」类差异解释、无旧值。
- 表下 `p.caption`、C 块 `sec-lede` 与页脚一字未改（caption 的相关性判断见 §8 第 1 条）。

### 5 截图核验（`task-back/verify-shots/`，整改 r1 后重取）

| 截图 | 内容 | 结论 |
| --- | --- | --- |
| `nt1440-light-section.png` | 1440 浅色配置节全节（卡片 + 节内四态样张） | 过：卡片边界可辨；「配置」20 档高于字段标签 13 档；四块之间恰好三条线，首项之上与保存之上无线；卡片之后 12px 紧接样张标签，样张仍在同一配置节内 |
| `nt1440-light-card.png` | 1440 浅色配置卡特写（dpr 2） | 过：四条顶层块 + 卡内底部「保存」，「试听 / 上传」在各自块内 |
| `nt1440-dark-card.png` | 1440 深色配置卡特写（dpr 2） | 过：结构同浅色；`#2c2c2e` 卡片对深色画布可分辨；失败句留在完成块内、未另加线 |
| `nt1440-samples.png` | 上传四态样张（节内、卡片之外） | 过：四段顺序与文案未变；上传中两动作 `disabled` 且文案「上传中…」；已上传为「已上传 + 清除 + 上传」；失败态带提示句；样张内无分隔线 |
| `nt1440-geometry.png` | 几何表首屏 | 过：三行落位正确；末列被 `.table-scroll` 横向滚动容器裁切属改前既有形态，页面级 `scrollWidth` 未溢出 |
| `nt1440-full.png` | 1440 整页缩览 | 过：A 块、B 块双画布、C 块齐全，页头与页脚未变 |
| `nt390-light-card.png` | 390 浅色（设备度量覆写） | 过：卡片 316 宽不溢出、三条线齐、滑块与读数不挤压、保存仍在卡内；样张紧接卡片下方（12px）且标签折两行不溢出 |
| `nt390-dark-card.png` | 390 深色（同上） | 过：同浅色；失败句折行后仍在完成块内 |

### 6 逐条结论（`design-dispatch` §4 通用五条 + 按屏两条）

1. 取值有来源：过——卡片底色 `--module-bg`、边线与线 `--line-soft`、圆角 `--radius`（12，落 R-DESIGN-11 六档）、标题 20（落 R-DESIGN-10 六档）全部经共用类，未新造值。
2. 主行动唯一：过——卡内主按钮只有「保存」一枚；「试听」「上传」「恢复默认」为 `cfg-subaction` / `cfg-reset` 文字按钮。
3. 三态齐全：过——上传中、已上传、上传失败三态在节内样张与深色「完成」块内可见，失败句写清原因（文件需 ≤ 2 MB）。
4. 密度够：不适用——单插件包详情页，无长列表或表格化数据。
5. 文案真实：过——全页中文实句，无 lorem / 英文占位 / spec、门禁一类内部术语；`0 – 100。` 旧提示句计数 0。
6. 继承一致：过——卡片、卡内标题、分隔线、保存区与 `01` / `02` 配置节同形同值、共用类同名；几何表三行与 01 / 02 逐字同文；样张位置与 `00-base.html` 的配置节样张形态一致（节内、卡片之后）。
7. 回归：过——A 块、页头、包名 / 描述、C 块其余 15 行与页脚未变；全页可见文本与 `HEAD` 比对，差异只有「保存」位置迁移与新插入的三行几何表（`0 – 100。` / 独立「试听」动作行 / `动作行` / `字段提示` 四类差异均早于本任务，由 12-14 U 组承接）；`<style>` 与行内 `style` 仍为 0。

### 7 需求与 SC-3 核对

| 需求 / 核对要点 | 结论 |
| --- | --- |
| 1.1 / 1.2 / 1.3 | 过：配置项、四个顶层块与「保存」收在同一张 `cfg-card`；保存位于卡内底部、未新增第二枚；卡片不包裹包名、描述或上传四态样张（样张留在配置节内、卡片之外） |
| 1.4 | 过：浅 / 深两态同结构，卡片在两种主题下都与页面背景可分辨 |
| 2.1 / 2.2 / 2.3 | 过：卡内顶部唯一「配置」标题；档位 20 / 28 / 500 高于 `pkg-section-title` 基础 14 / 20 / 500；本页除该标题外无其它 `.pkg-section-title`，未动其它档位 |
| 3.1 / 3.2 / 3.5 / 3.8 | 过：三条线分别落在音量↔完成、完成↔提问、提问↔授权；首项之前与保存之前无线；组内「试听 / 上传」与字段同块、无组内线；线宽与颜色同共用类 `--line-soft`，与 01 / 02 同形 |
| 5.3 | 过：音量滑块与「80%」读数、「恢复默认」、事件行结构、上传中禁用与文案、上传失败提示、已上传与清除动作全部保持既有呈现 |
| 5.4 | 过：配置节外的页头、A 块、包名 / 描述、C 块其余内容与页脚未改动；节内样张内容逐字保留 |
| SC-3 核对要点 1–7 | 过：卡片 + 卡内顶部标题（本页无「包含的组件」「来源信息」，未新增）；卡内自上而下四组顶层块 + 卡内底部保存；三条线、首末无线、组内无线；音量保持滑块与读数且无说明句、无独立试听动作行；事件行结构、分组语义与三种上传态未变；浅深两态边界可辨、无横向溢出 |

- `docs/standards/09-设计稿.md`：R-DESIGN-1（三部分与四份共用表齐在、`<link>` 顺序未变）、R-DESIGN-2 / 10 / 11（取值落在宿主 token 与六档内）、R-DESIGN-3②（几何表只写取值与档位名、跨页同元素逐字一致）、R-DESIGN-4 / 5（深浅两态 × 1440 / 390 截图与逐条结论）、R-DESIGN-13（`<style>` 0、行内 `style` 0）均过。
- `docs/standards/08-配置页.md` 相关面（「恢复默认」逐项、无覆盖徽章、保存仍在卡内、上传态既有呈现）随 SC-3 要点 5–6 一并过；该文件无卡片 / 分隔线条款，稿面结构判据以 `09-设计稿.md` 与 `ui-design.md` 为准。

### 8 越界登记与观察（本任务不改，留 2.10 / 上游裁决）

1. **`p.caption` 性质订正（不属表内算式违规）**：几何表下 `p.caption`「36 = content-box 的 34 + 上下各 1px 边框；34 = border-box」位于 `<table>` 之外，`R-DESIGN-3②` 判的是几何施工表**表内**每格，故它不构成表内算式违规；它与 `01` / `02` / `04` 等页的同类说明同形，属**跨页既有问题**，由 2.10 决定统一处置（改写成档位名表述，或移出几何标注区）。
2. **表内三行本页无对应元素（残留，登记给 2.10，本任务不删）**：本页元素列表与表内行逐条比对后，以下三行在本页没有对应节点，属历次改版残留，`旧…档位残留清零` 由 2.10 承接：
   - 第 11 行 `单行输入 .cfg-input` —— 本页音量已改共用层 `.slider` 滑块，无 `cfg-input` 节点（页内 `cfg-input` 仅在本行文字中出现）；
   - 第 12 行 `下拉 .cfg-select` —— 本页无下拉控件；
   - 第 17 行 `分组标题 .cfg-group-title` —— 12-14 U 组删除「提醒事件」分组标题后本页即无该元素。
3. **样张结构口径**：浅色画布的上传四态样张按评审裁定留在 `section[data-plugin-config]` 内、紧跟卡片（子节点序 `cfg-card` → `pkg-extra`），与卡片间距取 `.pkg-section` 的 12px；若将来要把「配置节仅卡片」定为口径，须上游改 `00-base.html` 与 2.1 的共用层约定，不在本屏单方面落。
4. **缩进对齐**：样张 `div.pkg-extra` 为 16 空格、其子节点 18 空格，与 `section`（14 空格）的子节点层级一致；整改 r1 未再改动缩进层级。
5. `screens.md` 的 03 行仍记「几何表 15 行」且未记本轮改动，按边界未触碰，由 2.10 收口。

### 9 未做与交接

- 未改 `tasks.md`、未提交、未改仓库代码、未改 `ui-design.md`、未改 `screens.md`、未改共用层。
- 整改轮次：出稿 1 轮 + 结构整改 1 轮（r1），无第二轮整改；整改单 `assets/fixes/_/03-session-notification-config-card-r1.md` 已落盘。
- 新建文件：`assets/briefs/_/03-session-notification-config-card.md`、`assets/fixes/_/03-session-notification-config-card-r1.md`（设计项目材料，不在仓库 git 内）。
- 后续：2.5–2.9 各屏同步与 2.10 几何表 / `screens.md` 一致性收口另派。
