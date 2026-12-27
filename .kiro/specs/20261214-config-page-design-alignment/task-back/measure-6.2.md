# 6.2 八页读数核对

- 任务：6.2（验证任务，不改源码）
- 特性：20261214-config-page-design-alignment
- 环境：3081 实例 `http://127.0.0.1:3081`（`DSH_HOME=~/.dsh-plugins-workspace`，监听 PID 82000）；Chrome DevTools 以 token 登录（入口 303 → `/` 200）
- 量测方式：逐页打开八个插件详情页，用 DOM 读数（`getBoundingClientRect`）与 `getComputedStyle` 核对；同一轮采集时间 `2026-12-15T03:40:39.060Z`，open-design 结果句另测 `03:42` 左右
- 范围说明：需求 12（展示名元数据）已明确延后，详情页 `h1` 仍为包名属预期，本次不测 h1 展示名与 locale

## 逐页总表（读数 + 过/不过）

| 插件页 | 配置节首节点（H4「配置」） | 布尔行 | 右缘对齐（开关 / 恢复默认 / 字段行 / 壳） | 动作行（无标题、按钮行首、说明同行、结果句独立） | open-design 无容器 | 动作按钮次级外观 | 结论 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dsh-figma-mcp | 通过（H4，首子节点，14px/500） | 1：启用 | 1152 / 1152 / 1152 / 1152 | 通过：「测试」为 `firstElementChild`，无标题节点；说明 gap 12、centerDy 0；结果句静态无（未触发测试） | N/A | 通过 | 通过 |
| dsh-open-design-mcp | 通过（H4，首子节点，14px/500） | 1：启用 | 1152 / 1152 / 1152 / 1152 | 通过：「同步」「测试」均按钮行首、无标题；说明 gap 12、centerDy 0；实测「测试」结果句独立一行（下方 27px，左缘同按钮 0px，`role=status`） | 通过 | 通过 | 通过 |
| dsh-session-notification | 通过（H4，首子节点，14px/500） | 3：完成、提问、授权 | 1152 / 1152 / 1152 / 1152 | N/A（页内无动作行元素） | N/A | N/A（无动作行按钮） | 通过 |
| dsh-ui-plus | 通过（H4，首子节点，14px/500） | 1：启用侧栏样式修正 | 1152 / 1152 / 1152 / 1152 | N/A | N/A | N/A | 通过 |
| dsh-open-in-editor | 通过（H4，首子节点，14px/500） | 3：覆盖会话打开菜单、工作区菜单打开行、注入编辑器行 | 1152 / 1152 / 1152 / 1152 | N/A | N/A | N/A | 通过 |
| dsh-prompt-hub | 通过（H4，首子节点，14px/500） | 1：「提示词」按钮 | 1152 / 1152 / 1152 / 1152 | N/A | N/A | N/A | 通过 |
| dsh-git-worktree | 通过（H4，首子节点，14px/500） | 5：含「分叉会话继承 worktree」 | 1152 / 1152 / 1152 / 1152 | N/A | N/A | N/A | 通过 |
| dsh-cost-panel | 通过（H4，首子节点，14px/500） | 0（配置区无布尔字段） | N/A | 通过：「刷新」为 `firstElementChild`，无标题节点；该行未配置固定说明与结果句 | N/A | 通过 | 通过 |

注：dsh-cost-panel 配置节标题实测字体同为 `14px/500`；其余七页标题与同页「包含的组件」`h4` 同为 `14px/500`。

## 1. 开关右缘对齐（需求 2.1）

| 页面 | 布尔字段 | 开关右缘 | 恢复默认右缘 | 字段行右缘 | 布尔壳右缘 | 开关宽度 / 可见 | 过/不过 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dsh-figma-mcp | 启用 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-open-design-mcp | 启用 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-session-notification | 完成 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-session-notification | 提问 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-session-notification | 授权 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-ui-plus | 启用侧栏样式修正 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-open-in-editor | 覆盖会话打开菜单 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-open-in-editor | 工作区菜单打开行 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-open-in-editor | 注入编辑器行 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-prompt-hub | 「提示词」按钮 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-git-worktree | worktree 徽章 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-git-worktree | 「⋯」菜单分叉入口 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-git-worktree | 分叉会话继承 worktree | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-git-worktree | 新建会话页武装入口 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |
| dsh-git-worktree | 侧栏「Worktree 管理」行 | 1152.0 | 1152.0 | 1152.0 | 1152.0 | 可见 | 过 |

补充：所有布尔行 `data-disabled="false"`、`align-self` 读数均为 `flow-end`（末端对齐），开关可见。dsh-cost-panel 配置区无 `[data-settings-field-shell="boolean"]` 字段行；页面上另两枚 `role=switch` 位于配置区外（侧栏包开关、插件列表行），不计入配置项。

## 2. 动作行（需求 5.1 及形态项）

| 页面 | 动作按钮 | `firstElementChild` 为按钮 | 标题节点（`data-action-row-title` / 标题标签） | 固定说明（同级 / 左间隙 / 垂直差） | 结果句（独立行 / 相对按钮 / `role`） | 过/不过 |
| --- | --- | --- | --- | --- | --- | --- |
| dsh-figma-mcp | 测试 | 是 | 0 / 0 | 是 / 12px / 0px | 静态无结果句（未点击测试，避免启动 Figwright 桥；共享 `ActionRow` 负责渲染） | 过 |
| dsh-open-design-mcp | 同步 | 是 | 0 / 0 | 是 / 12px / 0px | 静态无 | 过 |
| dsh-open-design-mcp | 测试 | 是 | 0 / 0 | 是 / 12px / 0px | 有独立一行：top 在按钮下方 27px、左缘与按钮差 0px、`role="status"`（文案「测试失败 · 启动阶段（spawn） · 尚未保存可探测的配置 — 先启动 Open Design，再重试。」） | 过 |
| dsh-cost-panel | 刷新 | 是 | 0 / 0 | 无固定说明（该行未配置 description） | 无结果句（该行未配置 result） | 过 |

补充：动作行 DOM 子节点顺序为 `BUTTON → P[data-action-row-description]`（结果句存在时另起换行子节点）；未出现 `h1`–`h6` 标题。open-design「测试」实测产生了结果句，验证了结果句独立一行的布局；console 与网络在触发前后均无 error/warn，测试请求为 200。

## 3. open-design 页无容器（需求 6.1）

配置卡 `[data-open-design-settings-card]` 及逐级祖先实测（上至 `SECTION[data-plugin-config]`）：

| 节点 | class / 标识 | 可见描边 | 背景 | 阴影 |
| --- | --- | --- | --- | --- |
| DIV | `_sections` / `data-open-design-settings-card` | 无 | 透明 | 无 |
| DIV | `_form_...` | 无 | 透明 | 无 |
| DIV | `data-slot` | 无 | 透明 | 无 |
| SECTION | `detailSection` / `data-plugin-config` | 无 | 透明 | 无 |

- 配置区根内标题节点仅 `H4: 配置[sec]`；无卡级 `h1` / `h3` 标题节点。
- 卡片 rect 左缘 328.0，与其它页配置项左缘一致。
- 过。

## 4. 配置节标题（需求 1.1 / 1.3）

八页均满足：
- 配置区首节点为 `H4`，文案「配置」，`[data-config-section-title]` 属性存在，`parentElement.firstElementChild === title` 为真。
- 标题字体 `14px/500`，与同页「包含的组件」`H4` 的 `14px/500` 一致。
- 过。

## 5. 动作按钮次级外观（需求 3.1）

对 figma「测试」、open-design「同步」「测试」、cost-panel「刷新」测得同一读数：

| 指标 | 读数 | 判定 |
| --- | --- | --- |
| 宿主变体 | `outline`（class 含 `_outline_`） | 符合 |
| 背景 | `rgba(0, 0, 0, 0)`（透明） | 符合，不是实底 primary |
| hairline 描边 | `box-shadow: rgba(255, 255, 255, 0.16) 0px 0px 0px 1px inset`；边框本身为 `1px solid rgba(0, 0, 0, 0)` | 符合宿主要求的 1px hairline 描边（由 outline 变体的内阴影绘制） |
| 文字颜色 | `rgb(207, 211, 214)`，与 `--dsw-alias-label-secondary` 解析值一致 | 符合，不是 ghost |
| 字号 | 12px | 符合动作行按钮档位 |

## 6. 控制台与网络（需求 6.3 的前置无错误核对）

- 控制台：`list_console_messages`（保留消息，筛 error/warn）返回 `<no console messages found>`，0 条 error / 0 条 warn。
- 网络：`list_network_requests`（含保留请求）共 87 条；唯一非 2xx 为 token 登录入口 `GET /?token=… [303]`（预期重定向），其余全部 `[200]`；无 4xx / 5xx。
- open-design「测试」触发的 `POST /api/dsh-open-design-mcp/test` 为 `[200]`。
- 过。

## 7. 八页配置项左缘一致（需求 6.3）

- 八页顶层 `[data-settings-field-row]` 左缘读数均为 `328.0`。
- open-design 配置卡左缘 `328.0`；dsh-cost-panel 配置节标题左缘 `328.0`。
- dsh-cost-panel 的实例卡内字段行左缘为 `341.0`（实例卡内部卡片内衬进深，非页面顶层配置项左缘；顶层「刷新频率」行仍为 `328.0`）。
- 过。

## 实测差异

未发现实测差异；按任务口径不新建 `docs/todo/20261215-配置页对齐实测差异.md`。需求 12 的 h1 仍显示包名属已延后项，不计入差异。
