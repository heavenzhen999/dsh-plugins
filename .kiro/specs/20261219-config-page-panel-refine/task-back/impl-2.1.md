---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/verify-shots/
---

## 变更摘要

- 共用层经 Open Design 追加三条规则：`assets/settings-form.css` 的 `.cfg-card`（配置节唯一容器，413–421 行）与 `.cfg-div`（顶层相邻块分隔线，424–426 行）、`assets/components.css` 的 `.pkg-section-title.cfg-panel-title`（卡内「配置」标题独立档位，1171–1176 行）。两个文件只追加，既有规则零改动。
- `00-base.html`：B 节浅 / 深两张配置节样张收进 `div.cfg-card`（标题→启用字段→连接测试动作行→卡内底部保存），动作行加 `cfg-div` 得到「启用」与「连接测试」之间的一条分隔线；「使用前置」提示块（含下载链接行）两画布整块删除；状态四档表保留但移出卡片、留在配置节内作范式说明；新增一段共用层说明与三行表（共用类 / 所在文件 / 用法），供 01–09 直接引用。
- 渲染核验：卡片底色/边框/圆角/内衬、标题 20/28/500、分隔线 0.5px 均取 `assets/tokens.css` 与宿主字号档，浅色 `#f5f6f7` + `rgba(0,0,0,.1)`、深色 `#2c2c2e` + `rgba(255,255,255,.12)`，两态均可与页面背景分辨；1440 与 390 两档无横向溢出。
- `<style>` 0 处、行内 `style` 0 处；`01`–`09`、`assets/tokens.css`、`assets/app.css`、`proto/`、`screens.md`、任何 `.md` 均未改。

## 证据明细

### 1 Open Design run 记录

| 项 | 值 |
| --- | --- |
| 项目 | `dsh-plugins`（`~/Workspaces/open-design-workspace/dsh-plugins`） |
| brief | `assets/briefs/_/00-base-config-card.md`（本任务新建） |
| runId | `dff24a6b-dc21-4327-b8e3-f83137d0a06f` |
| requestId | `0D7D1243-B50B-4299-B739-F77AE4CBAAAB` |
| agent | `opencode` |
| status | `succeeded`，`artifactCount=1`、`artifactPaths=["00-base.html"]`、`deliverableValid=true`、语法校验 `pass` |
| 假成功排查 | 三个文件的 mtime 均更新（`00-base.html` 1797266466 → 1797697664；两个 CSS 17972625xx → 1797697655），行数 1430 → 1453、409 → 426、2095 → 2102；`git diff --stat` 三文件 92 行新增 / 45 行删除，改动实际落盘。 |
| 事件流 | `~/Library/Application Support/Open Design/namespaces/release-stable/data/runs/dff24a6b-dc21-4327-b8e3-f83137d0a06f/events.jsonl` |

一轮过，无整改单。

### 2 改动文件与行区间

| 文件 | 改动 | 行区间 |
| --- | --- | --- |
| `assets/settings-form.css` | 追加 `.cfg-card`、`.cfg-div`（含两段注释） | 413–426（426 行） |
| `assets/components.css` | 追加 `.pkg-section-title.cfg-panel-title` | 1171–1176（2102 行） |
| `00-base.html` | 共用层说明段 + 三行表 | 610–643 |
| `00-base.html` | 浅色画布配置卡（含状态表移出卡片） | 674–734 |
| `00-base.html` | 深色画布配置卡（含「使用前置」删除） | 767–794 |

`git diff --stat`：`00-base.html` +113/−45；`assets/components.css` +7；`assets/settings-form.css` +17。差异全部落在 B 节与两条共用层追加块，页头、收敛决策、语义色、字号与尺度、字段三态、通用组件、统一前后对照、页脚零改动。

### 3 共用层规则内容（取值来源）

```css
/* assets/settings-form.css */
.cfg-card {
  display: flex; flex-direction: column; gap: 0;
  padding: 12px 16px;
  background: var(--module-bg);
  border: 0.5px solid var(--line-soft);
  border-radius: var(--radius);
}
.cfg-div { border-top: 0.5px solid var(--line-soft); }

/* assets/components.css */
.pkg-section-title.cfg-panel-title {
  margin: 0 0 12px; font-size: 20px; line-height: 28px; font-weight: 500;
}
```

取值逐条可溯：底色 `--module-bg`（tokens.css:63 浅 `#f5f6f7` / :136 深 `#2c2c2e`）、边框与线 `--line-soft`（:70 / :143）、圆角 `--radius`（:183 = 12，落 R-DESIGN-11 六档之一）、标题字号 20（落 R-DESIGN-10 六档之一，高于同页小节标题 14 档）、内衬 `12 16` 与标题下留白 `12` 与 `proto/config-panel-prototype.css` 的 B 方案同值。无新造色值、字号、圆角、间距档。

### 4 渲染与浏览器读数（Chrome 无头 CDP，`Emulation.setDeviceMetricsOverride`）

| 读数 | 浅色 | 深色 |
| --- | --- | --- |
| `[data-plugin-config]` 数 | 2（浅 / 深） | — |
| 卡内首子元素是 `.cfg-panel-title` | 是 | 是 |
| 卡片 `background-color` | `rgb(245,246,247)` | `rgb(44,44,46)` |
| 卡片边框 | `rgba(0,0,0,0.1)` | `rgba(255,255,255,0.12)` |
| 卡片圆角 / 内衬 / 间距 | `12px` / `12px 16px` / `0` | 同值 |
| 标题字号 / 行高 / 字重 / 下边距 | `20px` / `28px` / `500` / `0 0 12px` | 同值 |
| `.cfg-div` 落点 | `cfg-action-row is-split cfg-div`，`border-top` 1px 渲染（声明 0.5px） | 同值 |
| 页面横向溢出 | 1440：`scrollWidth 1440 = client 1440`；390：`scrollWidth 390 = client 390` | 同 |
| 页内 `<style>` / `style="` | 0 / 0 | 0 / 0 |
| 页内几何表 | 0 张（底座页不出几何表） | 0 张 |

### 5 截图核验（task-back/verify-shots/）

| 截图 | 内容 | 结论 |
| --- | --- | --- |
| `base1440-cfg0.png` | 1440 浅色配置卡特写 | 过：标题居卡内顶部且明显大于字段标签；「启用」与「连接测试」之间一条分隔线；保存按钮在卡内底部；卡片底色与页面白底可分辨 |
| `base1440-cfg1.png` | 1440 深色配置卡特写 | 过：同结构；`#2c2c2e` 卡片对 `#232324` 画布靠底色 + 边框可分辨；未启用状态点与状态句保持 |
| `base1440-doc.png` | 共用层说明段 + 三行表 | 过：三行依次为 `.cfg-card` / `.pkg-section-title.cfg-panel-title` / `.cfg-div`，文件列与用法列齐全，`.mono` 类名可读 |
| `base390-cfg0.png` | 390 浅色配置卡 | 过：hint 折两行、按钮不挤压、无横向溢出 |
| `base390-cfg1.png` | 390 深色配置卡 | 过：同上 |
| `base-b-sheet.png` | 1440 B 节整体（浅 / 深双画布） | 过：卡片边界在整页语境下成立；浅色状态四档表在卡片之外；深色画布卡片后直接结束，无残留「使用前置」块 |

### 6 逐条结论（design-dispatch §4 通用五条 + 按屏两条，本任务适用面）

1. 取值有来源：过——四条声明全部落在 `assets/tokens.css` 与六档字号/圆角集合内。
2. 主行动唯一：过——卡内只有「保存」一枚主按钮，动作行按钮为 `btn-secondary btn-sm`。
3. 三态齐全：不适用——`00` 是规范页，浅色出正常态、深色出中性未启用态，无异步三态。
4. 密度够：不适用——规范页样张，不按列表行数判。
5. 文案真实：过——正文为中文实句，无 lorem / 英文占位 / spec、门禁一类内部术语。
6. 继承一致：过——卡片与标题取值与已验证的 `proto/config-container-b.html` 同值，未另立形态。
7. 回归：过——页内其它节零改动；`01`–`09` 对 `cfg-card` / `cfg-div` / `cfg-panel-title` 引用计数均为 0，共用层追加不改变任何插件页渲染。

### 7 约束与规范核对

- 稿面只经 Open Design MCP 改：`start_run` → `get_run`（无手写 HTML/CSS，无 `write_file` 直投）。
- `R-DESIGN-1`：三部分齐在、四份共用表齐在，`<link>` 引用结构原样（`assets/tokens.css` / `assets/components.css` / `assets/settings-form.css` / `assets/app.css`）。
- `R-DESIGN-13`：底座页 `<style>` 计数 0、行内 `style` 计数 0，不存在对共用表的同名选择器覆写。
- `R-DESIGN-4` / `R-DESIGN-5`：深浅两态 + 1440 / 390 两档均截图核验，横向溢出 0 处。
- `R-DESIGN-10` / `R-DESIGN-11`：字号 20 与圆角 12 均在档；本任务未新增其它字号与圆角声明。
- 几何表未改（底座页本无几何表）；`screens.md` 状态列与各页几何表同步由 2.10 收口，本任务未触碰。

### 8 影响面与设计取舍

- 共用层改动的影响面：`01`–`09` 八屏对三条新类零引用，渲染不变；`proto/config-container-a.html` / `proto/config-container-b.html` 各自在 `proto/config-panel-prototype.css` 里已有同值 `.cfg-card` 规则，共享层追加的同名规则取值完全相同，原型渲染不变；`proto/` 文件本身未改。
- 状态四档表：留在配置节内、卡片之外（范式说明用），行数、文案一字未改——卡片只装配置项与保存，表不属于配置内容。
- 「使用前置」提示块：从底座两张样张整块删除。理由：本 spec 需求 4.1 已把该块从配置节移出，底座作为范式载体若继续示范该块，会与 SC-1（任务 2.2）的正式稿互相矛盾。
- 未在本任务做、留给后续：`01`–`09` 各页套用三条共用类（2.2–2.9）、各页几何表与 `screens.md` 一致性收口（2.10）。
- 设计项目工作区的 `git status` 里 `01`–`04`、`06`–`09` 显示为 `M`，属此前会话遗留改动（mtime 分别为 12-15 与 12-19 23:10 / 23:45，均早于本任务 run 的 12-20 00:26），本任务未触碰这些文件；本次 run 只写 `00-base.html` 与两份共用表。设计项目侧未做任何提交。
