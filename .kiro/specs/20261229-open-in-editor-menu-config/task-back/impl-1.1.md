---
STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: design=n/a
EVIDENCE: ~/Workspaces/open-design-workspace/dsh-plugins/06-open-in-editor.html, ~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/06-open-in-editor.md
---

## 变更摘要

- `06-open-in-editor.html`（Open Design 项目 `dsh-plugins`，就地改，未新建/改名）：B 节浅 / 深两处配置节由「两开关字段」改为「三开关字段 + 已安装软件表格块」。三开关顺序固定为会话菜单打开入口 / 工作区菜单打开入口 / 复制目录行，标签与说明逐字取包内 zh 字典；表格块标题「编辑器显示与顺序」含块级「恢复默认」文字按钮，三列 `已安装软件 / 显示 / 顺序`，表体 8 行真实软件名（VS Code、Cursor、Zed、Sublime Text、WebStorm、iTerm2、GitHub Desktop、Warp），每行一个显示开关与上移/下移文字按钮，首行上移与末行下移为 `disabled`；保存按钮仍在卡片底部 `.cfg-footer`。
- 状态覆盖：两主画布画默认态；B 节新增第二张 `.sheet` 承载四张样画布——空态（本机未检测到已安装软件。）、加载态（正在检测本机已安装软件…）、错误态（已安装软件检测失败，请稍后重试。）、只读态（当前配置为只读，无法调整编辑器显示与顺序。，全部开关与按钮禁用）。
- 评审 r1 整改：空态 / 加载态 / 错误态三张画布共 **12 个「恢复默认」**（每张 3 个开关字段行 + 表格块标题行）此前可点而取值正是默认值，补 `disabled` 后全文 `class="cfg-reset"` 24 个、禁用 24/24；未改取值、未画偏离态、未动默认态与只读态画布，行数 1095 未增减。
- `06-open-in-editor.html` 几何表：14 → 17 行，在「字段提示 `.cfg-hint`」与「「保存」`.cfg-save`」之间新增「已安装软件表格 `.table`」「表格操作列 `.cell-actions`」「行内动作 `.btn-ghost.btn-sm`」三行，已有 14 行逐字未动。
- 边界：只改上述一屏与项目内材料（`assets/briefs/_/06-open-in-editor.md`、`assets/fixes/_/06-open-in-editor-r1.md`、`assets/reports/_/06-open-in-editor.md`）；未改 `assets/*.css`（共用层零改动）、未改其它屏、未改 A 节 / D 节 / `.pkg-desc` 包描述，未创建提交。
- 全部改动经 Open Design MCP 生成，两轮 run（agent `amr` / model `deepseek-v4.1-flash`）：出稿 `15972fc1-c52c-45ef-b024-def1a6299424`（requestId `28c2caee-106f-429b-a856-85c0ff3321ab`）、整改 `3de11b1d-e52e-4a8b-be15-ca73ef8ff44d`（requestId `8d52cdd7-e49d-4db0-8ff6-850c81e18d79`），两轮均 `succeeded`、`artifactCount=1`、`artifactPaths=["06-open-in-editor.html"]`。

## 证据明细

- 产物：`~/Workspaces/open-design-workspace/dsh-plugins/06-open-in-editor.html`，454 → 1095 行（62986 字节），mtime 2026-12-29 23:12 更新；`grep -c '<style'` = 0、`grep -c 'style="'` = 0、`id` 无重复、`rel="stylesheet"` 四条（`assets/tokens.css` / `components.css` / `settings-form.css` / `app.css`）。
- 配置节落位：浅色 `151–268`、深色 `305–422`；状态样张 `465–857`；几何表 `869–1032`（tbody 17 行，首行「列表行 `.plug-item`」、末行「「保存」`.cfg-save`」）。
- 状态断言：默认态三开关 `aria-checked="true"`、四个「恢复默认」`disabled`、保存可用；只读态 11 个开关（3 字段 + 8 行）+ 8 组上移/下移 + 4 个「恢复默认」+「保存」全部 `disabled`，表格说明位替换为只读句；空 / 加载 / 错误三态各一行 `<td colspan="3"><span class="muted">…</span></td>`（行 `510` / `603` / `696`），三开关与保存仍可编辑，四个「恢复默认」禁用（r1 整改后）。
- 结构计数（r1 整改前后一致）：8 个 `.canvas`、7 个 `.table`（6 张配置卡 + 几何表）、3 条状态行、几何表 17 行。
- 渲染核对：1440 视口 headless Chrome 直开屏文件，原生截图 **1440 × 5400 px**（`--window-size=1440,5400`、device-scale-factor 1），入库 `assets/reports/_/06-open-in-editor-full.jpg` 为等比缩图 **900 × 3375 px**；浅 / 深默认态、四态样张与几何表均无卡内溢出、无错位。
- 像素事实：`.cfg-reset:disabled` 与启用态同色（`var(--muted)`），r1 补 `disabled` 后像素与修正前完全一致（两次渲染 md5 相同）；禁用态只能从 HTML 属性与 `cursor: default` 辨认，须做可见差异要改共用层取值，属另一票。
- 已知项（非本票整改）：`.pkg-desc` 两处包描述仍是旧文案（配置节之外，另票）；几何表末列在 1440 视口需横向滚动（`screens.md` §4 第 4 条已登记）；「恢复默认」禁用态与启用态同色（见上条）。
- 可观察完成：`06-open-in-editor.html` 的配置节含已安装软件表格块（浅 / 深各一处，三列 8 行 + 行内开关 + 上下移动 + 块级恢复默认），四态样张齐备且「恢复默认」在默认值下全部禁用，run 标识与产物路径已落盘本文件；`_UI: SC-1_` 实现任务的前置条件满足。
