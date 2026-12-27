# Brief: 20261219-config-page-panel-refine

## Problem

插件详情页的配置节缺少整体容器感：配置标题与字段、动作行、保存按钮散在页面底上；配置项之间的分隔线只在部分插件生效，`dsh-figma-mcp` 与 `dsh-open-design-mcp` 的字段行和连接测试行之间看不到线；配置节标题「配置」沿用 14px/20px/500，视觉层级过弱。`dsh-figma-mcp` 还保留一块「使用前置」提示面板，在配置节内占据整块空间，与配置项混排。

使用者难以一眼看出「这一块是配置内容」，不同插件配置页的边界和节奏也不一致。

## Current State

- 八个插件的配置节都经共享包装组件 `PluginConfigPage` 渲染：同一组件先输出 `h4[data-config-section-title]`「配置」，再把宿主 `SettingsForm` 作为兄弟节点输出；标题档位 14px/20px/500。
- 配置节外层没有卡片：字段、动作行、宿主 `SettingsForm` 的底部保存行直接排在页面底上；只有 `dsh-cost-panel` 等个别包自带的复合块有卡片盒。
- 配置项分隔线只由共享字段行的相邻兄弟规则提供（`[data-settings-field-row] + [data-settings-field-row]`）：`dsh-open-in-editor`、`dsh-git-worktree`、`dsh-ui-plus` 的相邻字段行可见；`dsh-prompt-hub` 只有一个字段行，无线可画；`dsh-figma-mcp` / `dsh-open-design-mcp` 的字段行与「连接测试」动作行分属不同 `section`，看不到线；`dsh-session-notification` 的字段行被 `eventGroup` 包住，`dsh-cost-panel` 的刷新字段行与刷新动作行之间也没有线。
- `dsh-figma-mcp` 配置节底部有「使用前置」提示块（标题 / 桌面版要求 / 插件导入步骤 / 下载链接 / 端口占用提示）；测试失败句引用「使用前置」；下载链接目前只在该块出现。
- Open Design 项目 `dsh-plugins` 的正式屏按现状画：配置节标题 14px/20/500，无卡片容器，`01-figma-mcp.html` 深浅两态包含「使用前置」提示块与对应几何表行，`screens.md` 按现状登记。

## Desired Outcome

- **方案 B（已选）**：整个配置节落在同一张卡片内，标题「配置」在卡片内顶部，下面依次为配置项 / 动作行 / 保存按钮；保存按钮保留在卡片内。卡片使用宿主 token：底色 `--dsw-alias-bg-module-platform`（浅色 `#f5f6f7`、深色 `#353638`），0.5px 细边框，圆角 12px，内边距上下 12px / 左右 16px；标题与字段之间留 12px。
- **标题档位**：只把配置节标题「配置」改为 20px / 行高 28px / 字重 500 / margin 0；同页「包含的组件」「来源信息」等其它小节标题保持 14px / 20px / 500。
- **分隔线**：配置节内相邻顶层配置行（字段行、动作行及包自己的顶层配置块）之间统一画 0.5px 分隔线；首项之前、末项之后、保存按钮之前不画；各包自带的复合卡片（如成本面板实例卡、额度路由）保持原有外观，不叠加分隔线。
- **Figma 提示面板移除**：`dsh-figma-mcp` 配置节不再渲染「使用前置」提示块及其字典键、样式；测试失败句改写为自包含的下一步（不再指向「使用前置」）；下载插件链接从配置页移除，仅在 README 保留；插件详情文档里的使用前置说明维持现状。
- **同步设计稿**：Open Design 正式屏（含 `00-base` 与受影响的插件页、深浅两态、几何表与 `screens.md` 状态列）与实现口径一致。
- 八个插件的配置页在 3081 实机与设计稿上呈现同一容器、标题档位与分隔线口径；既有配置行为（草稿、保存、复位、自动读取、状态四档、文案字典）不回退。

## Approach

**路径 C：新建单份 spec。** 共享配置页包装层负责标题与卡片容器、分隔线的公共规则；各插件只需按自身结构补齐顶层分隔线落点、清除 Figma 遗留的「使用前置」块与改写字句；设计稿经 Open Design 正式屏同步。改动全部属于「配置页视觉与结构」一个领域，单个 spec 可以完整承接验收。

## Scope

- **In**：共享 `PluginConfigPage` 的标题 / 卡片容器 / 分隔线；八个插件配置页受影响的布局与分隔线；`dsh-figma-mcp` 配置节「使用前置」面板、失败句与下载链接移除（详情文档保留）；相关测试、README / limits 中受影响的配置页说明；Open Design 正式屏、几何表、`screens.md`；3081 实测截图与读数。
- **Out**：宿主 `SettingsForm` 及其字段样式改动；非配置页界面；像素级视觉回归；成本面板等复合卡片的重绘；除配置页说明外的 README 整体重写；规则面条款改写（本轮不涉及条款正文）。

## Boundary Candidates

- 共享层：`PluginConfigPage` 的容器结构与标题档位、卡片样式、跨插件统一的分隔线选择器。
- 各包配置卡：`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification`、`dsh-cost-panel`、`dsh-ui-plus`、`dsh-prompt-hub`、`dsh-git-worktree` 的顶层行结构与分隔线落点。
- Figma 面板移除后的连带面：文案字典、失败句、样式模块、测试、README / limits、Open Design `01-figma-mcp.html` 两处画布与几何表。
- 设计稿同步：`00-base.html` 与 `01`–`09` 受影响的配置节样张、`screens.md`。

## Out of Boundary

- 宿主 `SettingsForm` / `fields.module.css` 的间距与上游缺陷。
- 配置项的表单语义、保存模型、自动读取链与状态文案内容（除 Figma 失败句外）。
- 设计稿中与配置节无关的区块重绘。
- 规则面条款的新增或改写。

## Upstream / Downstream

- **Upstream**：共享 `PluginConfigPage` 与 `SettingsForm`；Open Design 项目 `dsh-plugins` 现有正式屏；各包现有配置卡与字典。
- **Downstream**：后续插件新增配置页沿用同一容器与分隔线口径；`dsh-figma-mcp` 的 README 保留使用前置说明，配置页不再承载。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261215-config-page-form-revision`（Figma 测试区形态与失败句）、`20261214-config-page-design-alignment`（八屏配置页对齐、标题与字段几何）；旧 spec 产物不改写，新口径由本 spec 的 design 声明。

## Constraints

- 设计稿只经 Open Design MCP 生成 / 修改，不手写或手改 HTML；稿子在项目 `dsh-plugins`（`~/Workspaces/open-design-workspace/dsh-plugins`）。
- 共享卡片取值只用宿主 alias token；浅色 `#f5f6f7`、深色 `#353638` 对应 `--dsw-alias-bg-module-platform`。
- 标题放大只作用于配置节标题，不影响同页其它小节标题。
- 八个插件共用共享包装层，优先改共享层，避免逐包复制样式。
- 工作基线：worktree `worktree/auto-dee080dc`，基点分支 `staging-20261218`。
- 规格产物只由 `/kiro-spec-*` 生成；验收看 3081 实机截图与测试结果；PR 一律 merge commit。
