# 设计文档：20261219-config-page-panel-refine

## Overview

本功能统一八个插件包详情页配置节的界面结构：配置节收进共享卡片容器，「配置」标题进入卡片顶部并提升档位，相邻顶层配置项与动作行之间显示同一种分隔线；同时移除 Figma MCP 配置节内的「使用前置」提示块，改用自包含失败句，把下载链接与使用前置说明留在 README。正式设计屏经 Open Design 项目 `dsh-plugins` 同步，UI 结构契约见 `.kiro/specs/20261219-config-page-panel-refine/ui-design.md`。

**用户**：在 DSH 插件详情页查看和调整插件配置的用户。

**影响**：共享配置页包装层增加卡片容器与标题位置调整；四类顶层结构需要补分隔线规则；Figma 卡的提示块、失败句、字典键与中英文 README 改动；相关测试与 Open Design 正式屏同步。不改变配置字段语义、宿主表单行为或任何包的运行期逻辑。

### Goals

- 八种插件配置页在共享包装层获得一致的卡片容器、唯一「配置」标题与可预期的顶层分隔线。
- Figma 配置节不再出现「使用前置」提示块，连接失败描述行仍给出可执行下一步；README 保留使用前置说明并补下载链接。
- 所有视觉取值只存在于稿面与设计标准，`design.md`、`tasks.md` 与 `ui-design.md` 不复制色值、字号或间距。
- 共享层与相关包测试按新结构更新后全绿，`pnpm check:all` 保持通过。

### Non-Goals

- 不修改宿主 `SettingsForm`、字段组件、保存按钮的位置与禁用规则、配置页面级容器契约。
- 不修改配置 schema、配置项数量、默认值、保存 / 草稿 / 恢复默认 / 测试与上传的运行期逻辑。
- 不重做成本面板实例卡、额度路由段或声音提醒事件分组的内容结构，不为复合块内部新增分隔线。
- 不改规则面（`docs/standards/**`、`scripts/**`）与历史规格产物；不包含像素级视觉回归。
- 不新增第三方依赖、服务端点或公共组件导出。

## Boundary Commitments

### This Spec Owns

- 共享 `PluginConfigPage` 的配置节卡片容器、唯一配置标题位置与共享样式模块中的卡片 / 标题规则。
- 八个插件配置节的顶层分隔线语义与落点：共享字段行既有相邻规则保持，Figma / Open Design / 声音提醒 / 成本面板补各自顶层规则。
- Figma 配置卡提示块移除、`KEY` 与中英文字典的提示键删除、失败句改写、下载链接常量保留与 README 更新。
- 受影响的共享、Figma、各包结构测试与浏览器级观感回归；Open Design 正式屏、几何表与 `screens.md` 的同步内容（经 Open Design MCP 执行）。

### Out of Boundary

- 宿主客户端包与 `SettingsForm` 的样式、校验、保存按钮行为、权限与加载机制。
- 配置值 / 配置 schema / 运行期行为：测试、保存、自动读取、上传、实例写入、删除与插件启用逻辑。
- 成本面板复合块内部、声音提醒分组内「试听 / 上传」结构、插件详情文档正文的既有内容。
- 规则面文档；`docs/standards/08-配置页.md:334`（`R-CONFIG-29` 立据核查）的旧失败句引文由独立规则面维护项跟进更新，不并入本功能提交或代码提交。
- 历史 `.kiro/specs/**` 的规格产物；不在本功能中自动更新已有覆盖矩阵或旧设计文档。
- 逐像素视觉回归与设计稿自动截图对比。

### Allowed Dependencies

- 宿主平台组件与样式：`SettingsForm`、`SettingsValueField`、`Switch`、`Button`、宿主配置页级容器与宿主 alias token（具体取值从稿面读取）。
- 共享包现有导出：`PluginConfigPage`、`ConfigCardProps`、`SettingsFieldRow`、`ActionRow`、`booleanOnlyFieldRowLabels`、`SHELL_KEY` / `SHELL_TEXT_*` 等。
- 八个插件卡当前使用的 React、CSS Modules、Vitest / Testing Library 测试栈与现有测试替身。
- Open Design MCP（项目 `dsh-plugins`）作为正式设计稿的唯一写入通道；`design-dispatch` 作为稿面修改流程。
- 不新增第三方库；不改动宿主包、服务端路由或配置 schema。

### Revalidation Triggers

- 宿主 `SettingsForm` 的保存按钮位置、表单容器、字段行 DOM 或字段组件契约变化。
- 共享 `PluginConfigPageProps`、字段规格转换或 `SettingsFieldRow` / `ActionRow` 的 DOM 钩子名称变化。
- 任一被点名屏的 `ui-design.md` 屏 ID、覆盖矩阵、稿子节点标识或正式屏路径变化。
- 配置项集合、卡片内保存入口归属或自定义复合块的顶层结构变化。
- 如果需求新增「页内预览前置」或配置页重新挂载到别的槽，需重新校验本功能边界。

## Architecture

### Existing Architecture Analysis

- 八个插件通过 `registerBundleConfigPage` 注册到宿主 `plugins.bundle.config`，共享 `PluginConfigPage` 负责页面包装、字段草稿、保存 / 放弃接线与调用卡组件；宿主 `SettingsForm` 渲染字段和底部保存按钮。
- 当前 `PluginConfigPage` 在存在可显示配置项时以兄弟节点输出标题与页面，标题使用 `.sectionTitle` 独立样式；页面外没有容器。
- `SettingsFieldRow` 已在共享样式模块中为直接相邻的字段行提供分隔线；该规则覆盖在编辑器中打开、Git工作树、界面增强这类直接排列字段行的页面。Figma 与 Open Design 的字段位于 section 内，声音提醒的字段位于事件分组内，成本面板的刷新字段后紧接动作行，四类结构绕开了这一规则。
- Figma 配置卡当前在 `params` / `verify` 段之后渲染独立的 `[data-guide]` 提示块，并依赖一组专用字典键、样式规则和下载链接常量；失败描述句通过 `KEY.testFail` 引用「使用前置」。
- 八个正式设计屏与 00 底座位于 Open Design 项目 `dsh-plugins`，现状仍是旧配置节形态；稿面事实源与 UI 契约是视觉决策的唯一归属。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  Host[Host SettingsForm] --> Wrapper[Shared PluginConfigPage]
  Wrapper --> Card[Card container and config title]
  Wrapper --> Page[Host form page]
  Card --> Figma[Figma card]
  Card --> OpenDesign[Open Design card]
  Card --> Notifications[Notifications card]
  Card --> CostPanel[Cost panel card]
  Card --> DirectCards[Direct field row cards]
  Figma --> FigmaDivider[Figma section divider]
  OpenDesign --> OpenDivider[Open Design section divider]
  Notifications --> NotifDivider[Notification group divider]
  CostPanel --> CostDivider[Cost panel top divider]
  DirectCards --> FieldRule[Shared adjacent field rule]
  Figma --> Dict[Figma i18n and README]
  Draft[Open Design project] --> Contract[ui-design contract]
  Figma --> Draft
  OpenDesign --> Draft
```

**Architecture Integration**:
- 选定模式：沿用共享包装层 + 各包自有 CSS 模块的扩展模式；只有共享包装层产生新 DOM 壳层，分隔线按页面顶层结构就地声明。
- 领域 / 功能边界：共享包装层拥有卡片、标题和页面组合；各插件卡拥有自身顶层内容与分隔线钩子；宿主表单与插件运行期语义不动；Open Design 稿面拥有视觉事实。
- 保留的既有模式：`registerBundleConfigPage` 注册、宿主字段类与 `SettingsForm`、共享 `SettingsFieldRow` 的相邻行规则、各包 i18n 键集锁步与卡片测试替身。
- 新组件理由：不新建公共组件或公共样式导出；共享层的 `data-config-card` 仅为包装层内部 DOM 钩子，避免扩大共享 API 面。
- Steering 符合度：遵循「最小可用实现」与单一职责，复用自身已有组件边界；UI 决策仅记录于 `ui-design.md` 与稿面；规则面修改不混入功能变更。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 UI | 仓库现有 React + TypeScript + CSS Modules | 共享配置页包装、八张配置卡、分隔线样式与测试 | 无新依赖、无新增导出 |
| 宿主组件 | `@deepseek-ai/dsh-client-ui-primitives` 现有组件 | `SettingsForm`、字段控件、开关、按钮与保存行 | 只消费，不修改 |
| 设计稿 | Open Design MCP，项目 `dsh-plugins` | 更新正式屏、几何表与 `screens.md` | 视觉取值唯一来源，不手改 HTML |
| 测试 | 既有 Vitest / jsdom / Testing Library 与 CSS 文本断言 | 结构、文案、键集、分隔线规则与回归验证 | 单包测试无过滤，按整包运行 |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-plugin-shared/src/client/components/settings/
│   ├── plugin-config-page.tsx             # 卡片容器与标题/页面的组合
│   └── plugin-config-page.module.css      # 卡片壳层与标题样式（取值按稿面）
├── dsh-figma-mcp/
│   ├── src/client/components/settings/settings-card.tsx   # 移除提示块与下载链接
│   ├── src/client/components/settings/settings-card.module.css # 删提示样式，补 section 分隔线
│   ├── src/client/i18n/index.ts           # 删提示键，改写失败句
│   ├── README.md / README.en.md           # 配置描述、使用前置与下载链接
│   └── tests/client/components/settings/...          # 共享卡片、Figma 结构/集成/连接测试
├── dsh-open-design-mcp/src/client/components/settings/
│   └── settings-card.module.css # section 分隔线与间距对齐
├── dsh-session-notification/src/client/components/settings/
│   └── settings-card.module.css   # 顶层事件分组分隔线与间距对齐
└── dsh-cost-panel/src/client/components/settings/
    └── settings-card.module.css # 刷新字段与动作行顶层分隔线
```

### 修改文件

| 文件 | 职责 / 改动 | 边界说明 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` | 在存在可显示项时以 `div[data-config-card]` 包裹标题与页面节点，标题仍由共享包装层渲染 | 不改 props、注册接口或保存接线 |
| `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.module.css` | 定义卡片容器与配置标题样式，标题成为卡内首块；具体色值、边框、圆角、间距与字号取自稿面 | 仅作用于共享包装层，不匹配插件卡内部类 |
| `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx` | 改写首节点与旧标题档位断言；覆盖有项卡片、无项无标题/无卡片、标题文案与 DOM 顺序 | 不弱化视图分支、保存等既有用例 |
| `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx` | 删除 `[data-guide]` 子树、下载链接锚点与专用导入；保留 `params` / `verify` 段与连接测试交互 | 不改探测、保存、状态逻辑 |
| `packages/dsh-figma-mcp/src/client/components/settings/settings-card.module.css` | 删除 `.guide*` 规则；补验证段 `.divider` 的顶边分隔线规则（`.divider { border-top: 0.5px solid var(--dsw-alias-border-l2) }`） | 分隔线只落在段边界，不命中段内字段/动作行 |
| `packages/dsh-figma-mcp/src/client/i18n/index.ts` | 删除 `guideTitle` / `guideDesktop` / `guideImport` / `guideRelease` / `guidePort` 与两语言对应值；改写 `testFail` 中英文为自包含失败句，清理不再使用的导入 | 保持 `KEY` 与两语言键集锁步，保留 `{code}`、`{reason}` 占位符 |
| `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts` | 增补 guide 键从 `KEY` / `zh` / `en` 移除、`testFail` 两语言占位符与自包含下一步断言 | 既有键集 / 占位符锁步与状态句断言保持 |
| `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx` | 移除提示块节点 / 样式断言，补“配置节无提示块”与 section 分隔线断言；按新失败句更新断言 | 保留连接测试状态机与其余结构断言 |
| `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts` | 分块断言从 `params / verify / guide` 改为仅 `params / verify`，断言不存在提示块 | 保持注册落位断言 |
| `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx` | 移除按 `[data-guide]` 定位的落位断言，改为验证字段行、动作行与保存按钮的既有顺序 | 保留集成保存链路测试 |
| `packages/dsh-figma-mcp/tests/client/components/settings/connection-view.spec.ts` | 失败描述句按新 `KEY.testFail` 断言；确认占位符与自包含下一步 | 连接状态档位断言不变 |
| `packages/dsh-figma-mcp/README.md`、`README.en.md` | 配置卡结构描述去掉提示块；使用前置处补 Figwright 插件下载链接，链接 URL 与 `BRIDGE_PLUGIN_RELEASE_URL` 一致 | 使用前置步骤与版本要求保留 |
| `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.module.css` | 对 `.sections` 中后续 section 补顶层分隔线；按稿面对齐 section 间距，避免线两侧留白失衡 | 不改 section 数量、顺序、字段或卡片组件 TSX |
| `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx` | 保持单卡无标题断言；补 section 分隔线选择器 / CSS 规则断言（若现有测试未覆盖） | 不改配置内容与测试替身 |
| `packages/dsh-session-notification/src/client/components/settings/settings-card.module.css` | 对 `.rows` 后续顶层块（事件分组）补分隔线；按稿面对齐事件分组间距，保持分组内无额外线 | 不改 `role="group"`、事件行与试听/上传 DOM |
| `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx` | 补顶层分隔线规则与分组内无额外边线的 CSS / 结构断言；既有分组与上传状态测试保持 | 不重写 upload/preview 行为测试 |
| `packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css` | 只为刷新频率字段行之后的顶层 `ActionRow` 补分隔线；`instanceFields`、列表与路由复合块保持无线 | 不改复合块内部；保留 W7 既有规则 |
| `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` | 保留 W7 测试并新增 / 调整顶层刷新动作行分隔线断言 | 不改写实例增删、分组标题等既有用例 |

> 未列出的包（`dsh-open-in-editor`、`dsh-ui-plus`、`dsh-git-worktree`、`dsh-prompt-hub`）不改源码；它们在共享字段行相邻规则下保持既有分隔线（提示词库为单行无线），由共享字段行测试与浏览器回归覆盖。

### 相关但未修改的文件

| 文件 | 保留职责 / 核对点 |
| --- | --- |
| `packages/dsh-figma-mcp/src/shared/bridge.ts` | `BRIDGE_PLUGIN_RELEASE_URL` 常量保留为下载链接来源；README 链接与其一致 |
| `packages/dsh-figma-mcp/src/client/components/settings/connection-view.ts` | 失败句继续经 `KEY.testFail` 组装，状态句优先级不变 |
| `packages/dsh-figma-mcp/src/client/components/settings/register.ts` | 整包配置槽注册不变，仍仅注册该卡与字段规格 |
| `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css` | 既有 `[data-settings-field-row] + [data-settings-field-row]` 分隔规则保持，不扩容 |
| `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx` | 卡片 JSX、段序、字段与测试替身不变 |
| `packages/dsh-session-notification/src/client/components/settings/settings-card.tsx` | 事件分组、`role="group"`、试听 / 上传与字段行结构不变 |
| `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx` | 刷新字段、刷新动作行、复合块与卡片根结构不变 |

### 外部设计资产（Open Design 项目 `dsh-plugins`，不手改）

| 文件 | 同步职责 |
| --- | --- |
| `00-base.html` | 配置节样张 / 语义与共用层引用同步到卡片、标题与分隔线口径 |
| `01-figma-mcp.html` | 浅 / 深配置节改为卡片与标题、补 section 分隔线、移除使用前置提示块及失败句引用，更新对应几何表与样张 |
| `02-open-design-mcp.html` | 配置节卡片化、标题、section 分隔线与几何表同步 |
| `03-session-notification.html` | 配置节卡片化、标题、事件分组分隔线与几何表同步 |
| `04-ui-plus.html`、`06-open-in-editor.html`、`07-cost-panel.html`、`08-prompt-hub.html`、`09-git-worktree.html` | 配置节卡片化、标题、各页顶层分隔线状态与几何表同步 |
| `screens.md` | 同步各屏准确状态、改动摘要与必要登记 |

- 上述文件全部由 Open Design MCP 生成 / 修改，遵循 `design-dispatch`：按屏拆票、串行派发、验证截图与几何表。
- 视觉值、几何表具体取值由稿面保存；实现代码与测试按稿面与 `ui-design.md` 的结构、文案与状态核对要求对齐。

**交付顺序（任务生成必须保留）**：正式屏同步是视觉依赖任务的硬前置。任务拆分须先安排带 `_UI: SC-1`–`SC-8` 的正式屏同步任务，完成 `00-base.html` 与 `01`–`09` 及 `screens.md` 的稿面更新；依赖稿面取值的共享样式、各包 CSS 与视觉核对任务必须声明依赖对应屏的同步任务。实现期间不得以旧正式屏或原型文件代替已更新稿面作为取值来源；若屏 ID、稿子节点或几何表变化，先更新 `ui-design.md` 并重走 UI 契约核对。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 选择器 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 配置节以卡片容器收拢配置项、动作行与保存 | `PluginConfigPage` | `[data-config-card]` 包裹标题与页面节点 | 页面渲染组合 |
| 1.2 | 标题在卡顶，配置项 / 动作行居中，保存行在卡底 | `PluginConfigPage` + 宿主 `SettingsForm` | `h4[data-config-section-title]`、宿主表单作为卡内页面节点 | 页面渲染组合 |
| 1.3 | 卡片只包含本配置节，不混入页面其它区块或文档 | `PluginConfigPage` | `[data-config-card]` 子节点范围 | 页面渲染组合 |
| 1.4 | 八个配置页采用同一卡片壳层并覆盖浅 / 深主题 | 共享样式 + Open Design 稿面 | `[data-config-card]`、SC-1–SC-8 | 稿面同步 / 观感核对 |
| 2.1 | 配置标题位于卡顶且在首项之前，仅此一处 | `PluginConfigPage` | `h4[data-config-section-title]`：卡内首子节点 | 页面渲染组合 |
| 2.2 | 配置标题档位高于原共享小节标题 | `plugin-config-page.module.css` | `.sectionTitle`（共享模块声明） | 样式应用 |
| 2.3 | 只调整配置节标题，不动其它小节标题与卡内分组标题 | `plugin-config-page.module.css` + 各卡既有样式 | 共享选择器只命中配置标题类 | 样式应用 |
| 2.4 | 无可显示项时不渲染配置标题与卡片 | `PluginConfigPage` | 无可显示项早退路径 | 页面渲染组合 |
| 3.1 | 相邻顶层配置项 / 动作行之间有分隔线 | 共享字段行规则 + 四包顶层规则 | 字段行相邻选择器、Figma / OD section 边界、声音分組边界、成本面板动作行上边界 | 样式应用 |
| 3.2 | 首项前、末项后与保存前无线 | 各页顶层规则 + 宿主表单 | 仅对“后续相邻顶层块”落线 | 样式应用 |
| 3.3 | Figma / Open Design 两段之间有分隔线 | Figma / Open Design CSS 模块 | Figma 验证段挂 `.divider` 类（`.divider { border-top: 0.5px solid var(--dsw-alias-border-l2) }`）；Open Design `.sections > .section + .section` | 样式应用 |
| 3.4 | 在编辑器中打开 / 界面增强 / Git工作树既有分隔线保持 | 共享 `settings-field-row.module.css` | `[data-settings-field-row] + [data-settings-field-row]` 不变 | 回归验证 |
| 3.5 | 声音提醒四组顶层块之间共三条分隔线 | `settings-card.module.css` | `.rows > * + *`（只落顶层子块）；`.eventGroup` 内无额外线 | 样式应用 |
| 3.6 | 成本面板刷新字段与刷新动作行之间一条线，复合块不变 | `settings-card.module.css` | `.card > [data-action-row]`（作用域由模块类限定）；不触碰 `instanceFields` / `route-panel` `.panel` | 样式应用 |
| 3.7 | 提示词库单项无分隔线 | 既有单行结构 | 不新增规则；仅有单项字段行 | 回归验证 |
| 3.8 | 各页分隔线同形且边界规则一致 | 四页顶层规则共用宿主 alias token 与稿面边线口径 | 第二块上边界；不侵入复合块 | 稿面同步 / 观感核对 |
| 4.1 | Figma 配置卡不渲染使用前置提示块 | Figma 卡 + i18n + 卡 CSS | 无 `[data-guide]`、无 guide 键与样式 | 组件渲染 |
| 4.2 | Figma 配置卡不出现下载链接 | Figma 卡 | 卡内无 release `<a>`；常量保留于共享配置模块 | 组件渲染 |
| 4.3 | README 提供下载链接与使用前置步骤 | `README.md`、`README.en.md` | Markdown 链接指向 `BRIDGE_PLUGIN_RELEASE_URL`，保留 3 条前置要求 | 文档维护 |
| 4.4 | 插件详情文档仍保留使用前置说明 | 不改文档正文 | 仅移除配置卡提示块，不触碰文档内容 | 回归验证 |
| 4.5 | 连接失败句自包含，不引用使用前置 | `KEY.testFail` 中英文 + connection-view | `{code}` / `{reason}` 保留；句内含失败原因与下一步动作 | 渲染描述行 |
| 4.6 | 未测试 / 测试中 / 已连接状态句与按钮文案不变 | connection-view + 字典既有键 | 既有档位与按钮状态断言保留 | 状态渲染 |
| 5.1 | 八包保存、草稿、恢复默认逻辑不变 | 共享 `PluginConfigPage` 保存接线 + 各卡 | props / 表单模型不变；回归用例保持 | 回归验证 |
| 5.2 | Open Design 测试与保存先自动读取最新配置不变 | `dsh-open-design-mcp` 既有链路 | 本功能不改其 TSX / 路由 / SaveGate | 回归验证 |
| 5.3 | 连接测试、上传中 / 失败、实例增删等状态与动作行保持 | Figma / OD / 通知 / 成本面板既有逻辑 | 只改容器与线规则，不改操作行 / 按钮 / 事件分组结构 | 回归验证 |
| 5.4 | 卡片外页面内容与文档不变 | 宿主页面 + 各包文档 | 只有 `PluginConfigPage` 作用域内新增卡片；其它区块零改动 | 回归验证 |
| 5.5 | 不新增配置项或动作按钮 | 八包配置字段与卡组件 | 字段规格、JSX 动作与按钮集合零新增 | 回归验证 |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖（P0 / P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| `PluginConfigPage` | 共享客户端 / UI 包装 | 配置页卡片容器与唯一配置标题 | 1.1–1.4、2.1–2.4、5.1 | 宿主 `SettingsForm`（P0）、共享样式（P0） | State、DOM |
| `plugin-config-page.module.css` | 共享客户端 / UI 样式 | 卡片壳层与配置标题样式 | 1.1、1.2、1.4、2.2、2.3 | 宿主 alias token（P0）、稿面（P0） | DOM |
| `FigmaMcpSettingsCard` + i18n | Figma 客户端 / UI 与文案 | 移除提示块、改写失败句、保留连接测试 | 4.1、4.2、4.4–4.6、5.3 | 共享 `ActionRow` / 字段行（P0）、`KEY`（P0） | State、DOM |
| Figma README | 文档 | 前置说明与下载链接 | 4.3、4.4 | `BRIDGE_PLUGIN_RELEASE_URL`（P1） | 文档 |
| 四页顶层分隔线样式 | Figma / OD / 通知 / 成本面板样式 | 顶层块间分隔与复合块保护 | 3.1–3.3、3.5、3.6、3.8 | 各卡 DOM 结构（P0）、宿主 alias token（P0） | DOM |
| `OpenDesignMcpSettingsCard` 样式 | Open Design 客户端 / UI 样式 | section 分隔线与间距对齐 | 3.3、3.8、5.3 | 模板结构（P0） | DOM |
| `NotificationsSection` 样式 | 声音提醒客户端 / UI 样式 | 事件分组顶层分隔与组内保护 | 3.5、3.8、5.3 | 分组 DOM（P0） | DOM |
| `CostPanelSettingsCard` 样式 | 成本面板客户端 / UI 样式 | 刷新动作行分隔与复合块保护 | 3.6、3.8、5.1 | 复合块既有样式（P0） | DOM |
| Open Design 正式屏 + `ui-design.md` | 外部设计资产 | 视觉取值与结构检核来源 | 1.4、3.8、4.1、4.2、4.6、5.4 | Open Design MCP（P0） | UI 契约 |

### Shared / UI 包装：`PluginConfigPage`

**Responsibilities & Constraints**
- 在存在可显示配置项时渲染 `div[data-config-card]`，其内依次为 `h4[data-config-section-title]` 与既有页面节点（宿主 `SettingsForm` 或回退页）；无可显示项时保持不渲染标题与卡片的早退路径。
- 标题文案仍由共享 `settings.configSection` 字典与 `configPageText` 产生；标题样式由共享模块 `.sectionTitle` 承担，卡内不允许出现第二个配置节标题。
- 不改 `PluginConfigPageProps`、注册接口、表单模型、保存 / 放弃 / 恢复默认接线；卡片容器只能包裹配置节自己的标题与页面节点，不能包裹宿主详情页其它区块。

**Dependencies**
- 入向：宿主 `SettingsForm` 与其底部保存行（P0）；共享配置页模型与动作接线（P0）。
- 出向：各插件 `card` 组件通过既有 `createElement` 调用渲染（P0）；不向插件卡传递额外 props。
- 外部：宿主 alias token 由共享样式引用（P0）；Open Design 稿面提供具体视觉值（P1）。

**Contracts**：State [x] / DOM [x]

##### State Contract
- 输入：组件 props 与既有字段 / 配置就绪状态不变。
- 前置条件：调用方已完成配置页注册与模型绑定。
- 后置条件：可显示项存在时，输出树中恰有一个 `[data-config-card]`，其首子节点是 `[data-config-section-title]`，随后是页面节点；不可显示项时输出树中两者均不出现。
- 不变量：标题文案、保存动作、草稿状态与错误传播行为与改动前一致；卡片只包一层，不与宿主外层容器重复。

**Implementation Notes**
- 集成：只修改共享包装层与共享样式模块；编译导出列表不变。
- 校验：共享测试覆盖有项 / 无项、标题顺序、既有视图分支与保存流程；卡片样式断言按稿面归类，不再绑定旧档位值。
- 风险：宿主 `SettingsForm` 内部保存行若不在页面节点内，将破坏“保存按钮在卡内”的验收；实现后需在浏览器逐页确认。

### Shared Client / 顶层分隔线规则

**Responsibilities & Constraints**
- 共享字段行的相邻规则保持不变，作为直接相邻字段行（在编辑器中打开、Git工作树、界面增强）的唯一来源；提示词库单项不新增规则。
- 四类绕开共享规则的结构分别在各自包内声明顶层边界线，作用域只覆盖相邻顶层块，不进入复合块内部或卡片外内容。
- 线宽、颜色、留白、首末规则与圆角均以稿面和 `ui-design.md` 的结构判据为准；共享层不新增通用分隔线组件或公共类。

**顶层结构契约**

| 页面 | 顶层块顺序（按 DOM） | 落线位置 | 不得影响 |
| --- | --- | --- | --- |
| Figma | `params` 字段段、`verify` 连接测试段 | 第二个 `section[data-config-section]` 的上边界 | 段内 `SettingsFieldRow` / `ActionRow`；`data-guide` 已不存在 |
| Open Design | `.sections` 内两个 `.section` | 第二个 `.section` 的上边界；按稿面对齐 `.sections` 间距 | 字段行、操作行与卡片外内容 |
| 声音提醒 | `.rows` 内音量字段行 + 三个 `.eventGroup` | 每个后续顶层子块（三个事件分组）的上边界，共三条 | 分组内事件行与「试听 / 上传」；分组语义 `role="group"` 不变 |
| 成本面板 | `[data-cost-panel-card]` 内刷新字段行、`ActionRow`、可选分组标题、实例列表、额度路由段 | 仅刷新字段行之后的顶层 `ActionRow` 上边界，共一条 | `.instanceFields`、列表行、`route-panel` `.panel` 与其内部既有边框 |
| 其它直接字段行页 | 字段行直接相邻 | 共享字段行相邻规则（既有） | 无新增规则；提示词库仅一项无线 |

**Dependencies**
- 入向：各卡既有根节点 / 段 / 分组类与属性（P0）；共享 `SettingsFieldRow` DOM 钩子（P0）。
- 出向：无新运行时依赖，只增加样式规则与结构断言。
- 外部：宿主 alias token、稿面几何与共用层样式（P0）。

**Contracts**：DOM [x]

**Implementation Notes**
- 集成：Figma / Open Design / 声音提醒 / 成本面板的 CSS 模块各自维护规则；选择器不得泄漏到其它页面或卡片外节点；不修改字段 / 动作行结构。
- 校验：CSS 文本断言与 DOM 结构断言验证条数、边界与复合块无额外线；成本面板 W7 断言必须保持通过；浏览器逐页核对八页。
- 风险：间距与线位置可能在视觉上偏置；稿面几何表与 `ui-design.md` 核对要点作为唯一取值来源，实现时以稿面样张对齐。

### Figma Client / 提示块移除与失败句

**Responsibilities & Constraints**
- 配置卡只保留 `params` 与 `verify` 两个段，不再渲染 `data-guide` 及其标题、说明、链接、端口提示；下载链接常量仍在 `src/shared/bridge.ts` 保留，供 README 文档与测试对照。
- `KEY` 与中 / 英字典同步删除 guide 专用键；`testFail` 中英文改写为自包含失败句，保留 `{code}`、`{reason}` 占位符，句子包含“检查桌面版与插件运行状态”下一步动作，不出现「使用前置」引用。
- 连接测试、状态档位、操作行结构、保存 / 恢复默认与插件详情文档正文不变。

**Dependencies**
- 入向：共享 `ActionRow`、`SettingsFieldRow`、宿主字段组件（P0）；Figma `connection-view.ts` 的失败描述组装（P0）。
- 出向：卡片仅消费既有 `card-api` 与 props（P0）；不改桥或 REST 路由。
- 外部：`BRIDGE_PLUGIN_RELEASE_URL` / `BRIDGE_VERSION` 常量与版本基准（P1）；README 作为文档输出。

**Contracts**：State [x] / DOM [x]

- 失败句两个语言版本必须由同一 `KEY.testFail` 键承载，保持 `fill` 两个占位符的可用性；所有连接状态句与按钮文案键集不被本改动删除。
- 卡片 DOM 不存在 `[data-guide]`、`[data-guide-title]`、`[data-guide-body]` 与 release 链接；提示块相关类不再出现在卡片样式模块。
- README 中文 / 英文均保留使用前置三条步骤，并在该处提供与 `BRIDGE_PLUGIN_RELEASE_URL` 一致的 Markdown 下载链接。

**Implementation Notes**
- 集成：删除卡中 guide JSX 与导入；删除共享模块 guide 样式并加入 section 分隔线规则；i18n 仅保留当前在用键；更新 README 配置卡描述与下载链接。
- 校验：Figma 卡片 / 注册 / 集成 / 连接测试测试均更新；新增断言覆盖无 guide、失败句自包含、键集锁步、README 链接与常量一致。
- 风险：旧测试大量以 guide 节点定位；按本设计逐处改写成对剩余节点或新的结构断言，禁止删除行为覆盖用例。`docs/standards/08-配置页.md:334` 的旧引文不随本功能修改，另案处理。

### Open Design Client / 样式

**Responsibilities & Constraints**
- 仅为现有 `.sections` / `.section` 增加后续 section 的顶层分隔线并按稿面对齐间距；不修改卡片组件 JSX、字段、操作行、测试替身或形态。
- 保留单卡单独渲染时无配置节标题的既有行为（标题由共享包装层提供）。

**Dependencies**
- 入向：`OpenDesignMcpSettingsCard` 既有 `.sections` 与 `.section` 结构（P0）；宿主 alias token（P0）。
- 出向：无新依赖；不改 `open-design-mcp` 的自动读取、保存或路由代码。

**Contracts**：DOM [x]

**Implementation Notes**
- 集成：样式模块新增规则，必要时按稿面调整 section 容器间距，保证线两侧留白与其它页同口径。
- 校验：`settings-card.spec.tsx` 保持单卡无标题断言，补 CSS 分隔规则断言；整包测试与浏览器浅 / 深态回归。
- 风险：间距改变可能影响旧几何表；由 Open Design 稿面几何表与视觉核验一起收口。

### Notifications Client / 样式

**Responsibilities & Constraints**
- 在 `.rows` 的后续顶层子块（三个事件分组）上补顶层分隔线，保持分组内「试听 / 上传」与组内字段行同组无额外线；不改变 `role="group"` 或分组 DOM 顺序。
- 按稿面对齐事件分组间距，使线两侧留白与其它页一致；不改音量滑块字段内容与上传行为。

**Dependencies**
- 入向：`settings-card.tsx` 既有 `.rows` / `.eventGroup` 结构（P0）；宿主 alias token（P0）。
- 出向：无新依赖；不改音频播放、上传、设置字典或 API。

**Contracts**：DOM [x]

**Implementation Notes**
- 集成：仅改 CSS 模块；选择器限定 `.rows` 顶层相邻子块，避免命中 `.eventGroup` 内部。
- 校验：现有分组 / 上传 / 试听测试保持；新增 CSS 结构与线数量断言；浏览器浅 / 深态核对四组顺序与三条线。
- 风险：分组间距变化可能影响上传提示行；由现有上传态测试与稿面样张共同约束。

### Cost Panel Client / 样式

**Responsibilities & Constraints**
- 只给刷新频率字段行之后的顶层 `ActionRow` 加上边界分隔线；首项前、动作行之后、保存前以及复合块内部不加线。
- `instanceFields`、供应商实例列表、`route-panel` 的 `.panel`、列表行、弹层头脚线保持既有样式（W7 测试约束）。
- 不改分组标题触发条件、实例 CRUD、草稿或保存逻辑。

**Dependencies**
- 入向：`settings-card.tsx` 既有顶层子节点与复合块（P0）；宿主 alias token（P0）。
- 出向：无新依赖；不改配置字段或路由面板组件逻辑。

**Contracts**：DOM [x]

**Implementation Notes**
- 集成：样式模块中新增针对顶层动作行的规则，不改复合块内部样式声明。
- 校验：保留 W7；新增顶层刷新动作行分隔线 CSS 断言；整包测试 + 浏览器核对刷新字段、动作行、实例列表、路由段顺序与线数量。
- 风险：`[data-cost-panel-card]` 顶层可能有可选分组标题 / 空态；规则只绑定刷新字段后的动作行，需在新结构中验证不会命中列表内部。

## Data Models

不适用。本功能不新增、修改或迁移配置 schema、配置字段、持久化数据或服务端数据模型；宿主配置草稿与保存值结构保持不变。

## Error Handling

### Error Strategy

- Figma 连接测试失败描述行继续由 `connection-view.ts` 基于 `card-api` 错误结果与字典 `KEY.testFail` 组装；本次只改写失败句文案，状态选择与错误上游逻辑不变。
- Open Design 自动读取 / 测试失败、声音提醒上传失败、成本面板刷新 / 保存 / 删除失败继续走各自既有错误路径；新增层或分隔线不得吞掉、替代或掩盖既有错误呈现。
- 共享包装层不新增错误分支；无可显示项时按既有早退渲染，不产生空标题或空卡片。

### Error Categories and Responses

- **用户错误**：字段校验失败仍由宿主 `SettingsForm` 与字段组件在来源处呈现；本功能不改变校验文案与提交禁用。
- **系统 / 外部集成错误**：桥不可用、安装信息读取失败、上传或写入失败均按既有描述行 / 行内提示呈现；失败句只补充可执行下一步，不隐藏错误原因。
- **边界异常**：单个包的样式规则不得命中其它页面；共享标题选择器只作用于配置标题类；实现后用逐页浏览器核对与测试防止样式泄漏。

### Monitoring

无新增运行期监控或日志。既有错误输出（状态描述行、上传 / 保存 / 删除提示）保持原通道。

## Testing Strategy

### 单元测试

- 共享 `plugin-config-page.spec.tsx`：有可显示项时生成 `[data-config-card]` 且标题为卡内首项；无可显示项时无标题与卡片；保留视图分支、语言切换、保存 / 放弃、错误与只读态断言；旧标题档位断言改为对共享模块结构与稿面口径的断言，不写死旧值。
- 共享 / 分隔线：共享字段行相邻规则测试保持（覆盖直接相邻字段行）；四个补规则页的 CSS 断言验证：Figma / Open Design 第二个段有上边界线；声音提醒三个后续事件分组有线且组内无线；成本面板只有顶层动作行有线且复合块样式不变。
- Figma：`settings-card.spec.tsx` 断言无 guide DOM / 无下载链接 / 两段结构与分隔线；`tests/client/i18n/locales.spec.ts` 断言 guide 键从 `KEY` / `zh` / `en` 消失、新 `testFail` 中英文保留 `{code}` / `{reason}` 且占位符集锁步；`connection-view.spec.ts` 断言失败句含下一步动作且不含「使用前置」；`register.spec.ts` 分块只剩 `params / verify`；`integration-save.spec.tsx` 保持字段、动作与保存顺序并确认无 guide。
- 文档核对：`README.md` 与 `README.en.md` 的配置卡描述不再提提示块，使用前置处有与 `BRIDGE_PLUGIN_RELEASE_URL` 一致的下载链接。

### 集成测试

- 八包各自完整测试（`pnpm -C packages/<pkg> test` 无过滤，按整包运行）：共享包装结构改动后的保存 / 草稿 / 恢复默认回归；Open Design 自动读取与保存测试；声音提醒上传与分组测试；成本面板 W7 与实例增删测试；其余四个包既有测试。
- 设计稿同步核对：Open Design 正式屏 `00`–`09` 与 `screens.md` 经 MCP 更新后，按 `ui-design.md` 逐屏检查浅 / 深两态、屏节点与几何表行同步；不得手改 HTML。

### E2E / UI 测试

- 用本地 DSH 页面（当前 3081 环境可用时）逐页打开八个插件配置页，验证：标题在卡片内且在首项之前；保存按钮在卡内；各页分隔线条数符合 `ui-design.md`（Figma / Open Design / 成本面板 1 条；声音提醒 3 条；在编辑器中打开 1 条；界面增强 0 条；Git工作树 4 条；提示词库 0 条）；Figma 提示块不可见、README 下载链接可见；浅 / 深主题与无横向溢出。
- 状态路径：Figma 测试中 / 失败描述句；Open Design 测试失败 / 读取失败；声音提醒上传中 / 失败；成本面板空实例 / 删除失败等既有状态不回归。
- 不以像素比对替代人工观感核对；核对要点与状态覆盖以 `ui-design.md` 为准。

### 性能 / 负载

不适用。本功能仅增加少量 DOM 包装与 CSS 规则，不引入运行时数据处理、并发或长耗时操作。

## Supporting References

- UI 结构契约与屏清单：`.kiro/specs/20261219-config-page-panel-refine/ui-design.md`
- 差距分析与设计综合：`.kiro/specs/20261219-config-page-panel-refine/research.md`
- 设计稿标准与路径：`docs/standards/09-设计稿.md`、`docs/standards/08-配置页.md`、`docs/projects/设计稿.md`
