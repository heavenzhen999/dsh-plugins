# 差距分析：20261219-config-page-panel-refine

> 分析日期：2026-12-19。需求文档尚未批准（`approvals.requirements.approved=false`），按技能要求继续做差距分析，供 design 与需求复核使用。

## 概要

- **范围**：八个插件配置页的卡片容器、标题层级、顶层配置项分隔线；Figma 配置节「使用前置」提示块移除、失败句改写与 README 补链；对应 Open Design 正式屏、几何表与 `screens.md` 同步。
- **现状**：八个包都经共享 `PluginConfigPage` 输出「`h4` 配置标题 + 宿主 `SettingsForm`」，但两者仍是兄弟节点；`SettingsFieldRow` 的相邻行分隔线只对直接相邻的字段行生效，四类页面结构绕开了它；Figma 配置卡仍渲染 `data-guide` 提示块、下载链接与引用「使用前置」的失败句。
- **可行方式**：优先扩展现有共享包装层与既有卡片样式；不新建对外组件，不改变宿主表单与配置语义。真正的设计取舍集中在「分隔线归共享层还是各卡本地」与「旧规则文档里旧失败句引文的处置」。
- **工作量 / 风险**：**M（3–7 天） / 中**——代码改动点集中且模式成熟，但牵涉 9 个包的测试回归与 9 张设计稿（含深浅两态、几何表、`screens.md`）同步，设计稿一致性是本轮主要成本。
- **建议**：design 阶段优先采纳方案 A，并在设计契约中确定分隔线的单一取值来源；把旧规则引文与设计稿范围作为显式待决项。

## 1. 现状调查

### 1.1 共享包装层与字段行

- `packages/dsh-plugin-shared/src/client/settings/plugin-config-page.tsx:209-225`：`PluginConfigPage` 在存在可显示字段时以 `Fragment` 输出 `h4[data-config-section-title]` 与 `page`（`SettingsForm` 或回退页）两个兄弟节点；标题文案取 `settings.configSection`，无包装容器。
- `packages/dsh-plugin-shared/src/client/settings/plugin-config-page.module.css`：`.sectionTitle` 为 `font-size:14px; line-height:20px; font-weight:500; margin:0`，当前没有卡片/容器类。
- `packages/dsh-plugin-shared/src/client/settings/settings-field-row.module.css:32-33`：`[data-settings-field-row] + [data-settings-field-row] { border-top: 0.5px solid var(--dsw-alias-border-l2); }`，这是当前唯一的分隔线来源，只命中直接相邻的字段行。
- `packages/dsh-plugin-shared/src/client/settings/action-row.tsx` / `action-row.module.css`：动作行本身没有与相邻配置项的分隔线。
- 宿主 `SettingsForm` 的底部保存按钮由宿主渲染，插件侧不能替换；当前卡片化只能包在共享包装层外层，不动宿主表单。
- 测试：`packages/dsh-plugin-shared/tests/client/settings/plugin-config-page.spec.tsx:1070-1147` 断言 `html.startsWith('<h4')` 与 `.sectionTitle` 的 `14px / 20px / 500`，卡片改造后必须同步改测试期望。

### 1.2 八个插件配置卡的顶层结构与现有分隔线

| 包 | 顶层结构 | 现有顶层分隔线 | 与需求的差距 |
| --- | --- | --- | --- |
| `dsh-figma-mcp` | `div[data-figma-settings-card]` 下 `section[data-config-section=params]`、`section[data-config-section=verify]`、`div[data-guide]` | 无（两个 `section` 不是 `SettingsFieldRow` 相邻兄弟） | 缺 1 条分隔线；`data-guide` 整块要移除 |
| `dsh-open-design-mcp` | `div[data-open-design-settings-card].sections`（`gap:20px`）下两个 `section[data-config-section]` | 无 | 缺 1 条分隔线 |
| `dsh-session-notification` | `div.rows` 下「音量」字段行 + 三个 `div[role=group].eventGroup`（各含一字段行与 `fieldActions`） | 无（字段行被 `eventGroup` 包住） | 缺 3 条分隔线（音量↔完成、完成↔提问、提问↔授权） |
| `dsh-cost-panel` | `div[data-cost-panel-card]` 下刷新字段行、`ActionRow`、可选 `h3[data-group-title]`、`div[data-instance-list]`、`RoutePanel` | 无（字段行与动作行相邻但规则只认字段行+字段行） | 缺 1 条分隔线（刷新字段↔刷新动作行）；复合块内部保持原样 |
| `dsh-open-in-editor` | 三个 `SettingsFieldRow` 直接相邻 | 有 2 条（共享规则） | 无 |
| `dsh-git-worktree` | 五个 `SettingsFieldRow` 直接相邻 | 有 4 条（共享规则） | 无 |
| `dsh-ui-plus` | 两个 `SettingsFieldRow` 直接相邻 | 有 1 条（共享规则） | 无 |
| `dsh-prompt-hub` | 单个 `SettingsFieldRow` | 无（无需） | 无 |

- 上表「顶层结构」与缺失条数已在 3081 实机探针中核对；探测时临时套用共享卡片与分隔线规则后，8 个页面均无横向溢出。
- 约束/既有测试：`packages/dsh-cost-panel/tests/client/settings/settings.spec.tsx:1151-1167`（W7）断言 `.instanceFields` 与 `route-panel` 的 `.panel` 不得有 `border-top`，并保留列表行/弹层头脚的线；新规则不能碰这些复合块内部。
- 约束/既有测试：`packages/dsh-open-design-mcp/tests/client/settings/settings-card.spec.tsx:241` 断言卡片单独渲染时 `[data-config-section-title]` 为 0；标题由共享包装层添加，不应进入卡片组件。
- 约束/既有测试：`packages/dsh-session-notification/tests/client/settings/settings.spec.tsx:283-330, 344-420` 依赖 `role="group"` 与行内「试听 / 上传」结构；只加 CSS 边线、不改分组节点与动作结构最安全。

### 1.3 Figma「使用前置」提示块与失败句

- 组件：`packages/dsh-figma-mcp/src/client/settings/figma-mcp-settings-card.tsx:85-134` 渲染 `params` 段、`verify` 段、`div[data-guide]`（标题、桌面版要求、导入步骤、下载链接、端口占用提示）；`data-guide` 不在 `section` 内，是卡片根的第三个子块。
- 样式：`packages/dsh-figma-mcp/src/client/settings/figma-mcp-settings-card.module.css` 只含 `.guide*` 规则，无卡片布局类；移除提示块后该模块可能只剩空文件或需删除。
- 链接常量：`packages/dsh-figma-mcp/src/shared/config.ts:35` 定义 `BRIDGE_PLUGIN_RELEASE_URL`；组件内唯一消费点是提示块 `<a>`，测试中仍有引用（见下），README 当前**没有**该下载链接。
- 文案：`packages/dsh-figma-mcp/src/client/i18n/index.ts:74` 的 `testFail` 中英文都引用「使用前置」；`:83-88` 与 `:116-121` 是提示块专用键 `guideTitle` / `guideDesktop` / `guideImport` / `guideRelease` / `guidePort`，删块后两语言键集需同步删除。
- 现有测试需同步改写或删除的断言：
  - `packages/dsh-figma-mcp/tests/client/settings/register.spec.ts:123-124, 176-182`：断言配置卡分块为 `['params','verify','guide']` 且存在 `[data-guide]`。
  - `packages/dsh-figma-mcp/tests/client/settings/figma-mcp-settings-card.spec.tsx:239-395, 666-680`：大量使用 `guideNode` / `guideTitleNode` / `guideBodyNode`，并读卡片 CSS 断言 `.guide*` 规则。
  - `packages/dsh-figma-mcp/tests/client/settings/integration-save.spec.tsx:413-420`：断言 `[data-guide]` 位于字段行之后、保存按钮之前。
  - `packages/dsh-figma-mcp/tests/client/settings/connection-view.spec.ts:83` 等测试用 `KEY.testFail` 文案插值，改动字典后随用随过但需要确认新句仍包含占位符 `{code}` / `{reason}`。
- 文档：
  - `packages/dsh-figma-mcp/README.md:13-22` / `README.en.md` 有「使用前置」准备步骤，但无下载链接，需要补 `BRIDGE_PLUGIN_RELEASE_URL` 对应链接。
  - `packages/dsh-figma-mcp/README.md:61` 描述「配置节自上而下 … → 使用前置提示块」，移除提示块后需同步改写；英文 README 对应段同步。
  - `docs/projects/内部契约-figma-mcp.md:50` 等内部契约描述配置卡结构，需在 design 阶段确认是否同批更新。
  - `docs/standards/08-配置页.md:334`（`R-CONFIG-29` 的立据核查）引用了旧 `testFail` 文案：「…按「使用前置」检查后再点一次「测试」。」；改动失败句后该引文过时。该文件属规则面，按仓约不能与功能改动混在同一提交，需决定另开规则面 spec 或如何处置。

### 1.4 设计稿现状

- Open Design 项目 `dsh-plugins` 的正式屏为平铺文件：`00-base.html`、`01-figma-mcp.html`、`02-open-design-mcp.html`、`03-session-notification.html`、`04-ui-plus.html`、`06-open-in-editor.html`、`07-cost-panel.html`、`08-prompt-hub.html`、`09-git-worktree.html`。
- 现状均按旧版式：`00-base.html:607-738` 含配置节样张；`01-figma-mcp.html:328-486, 568-596` 有「使用前置」提示块及深色态、失败态文案引用了该块；各页几何表中含 `.fig-guide*` 行（`01-figma-mcp.html:882-898` 等），其它页无卡片容器与 20px 标题行。
- 已在 `proto/config-container-b.html` 与 `proto/config-panel-prototype.css` 做过方案 B 轻量版原型（12px 圆角、12/16 内边距），仅 `proto/` 下，正式屏未改。
- `screens.md:20` 起登记每屏当前状态与 run 历史，改稿后需同步。
- 约束：设计稿只能经 Open Design MCP 生成/修改，不手写 HTML；按 `design-dispatch` 需按屏拆票且串行，深浅两态、几何表和 `screens.md` 同批同步。

## 2. 需求-资产映射与差距（标签：Missing / Unknown / Constraint）

| 需求 | 现有资产 | 差距 |
| --- | --- | --- |
| 需求 1 配置节卡片容器 | `PluginConfigPage` 结构、共享 CSS、八个插件卡、宿主 `SettingsForm`、3081 验证截图 | **Missing**：包装层无卡片容器，无卡片样式；**Missing**：8 个正式屏与 00 底座未画卡片；**Constraint**：保存按钮由宿主表单渲染，卡片只能由共享包装层包裹整个 `page`，不得改宿主；**Constraint**：现有共享测试断言 `h4` 为首节点，需改断言 |
| 需求 2 标题层级 | 共享 `.sectionTitle`、测试、各屏「配置」标题 | **Missing**：标题移入卡片与 20/28/500 档位未实现；**Missing**：设计稿标题行与几何表未改；**Constraint**：只改配置节标题，其它小节标题与卡片组件内部标题（如成本面板分组标题）不能受影响 |
| 需求 3 顶层分隔线 | 共享字段行相邻规则、四类缺线结构、W7 等测试 | **Missing**：Figma / Open Design / 声音提醒 / 成本面板各缺对应分隔线规则；**Constraint**：成本面板复合块内部不得加线（W7 测试）；**Unknown**：分隔线归属共享层还是各卡本地、边线落点如何与各卡 padding/gap 协调（尤其 Open Design `.sections` 的 20px 间距、声音提醒 group 内边距） |
| 需求 4 Figma 提示块与失败句 | 卡片 TSX / CSS、i18n 两语言、`BRIDGE_PLUGIN_RELEASE_URL`、5 处测试、双语 README、设计稿 01 | **Missing**：提示块 DOM / CSS / 5 个 i18n 键 / 下载链接 / 失败句均未移除改写；**Missing**：README 没有下载链接且配置卡描述仍提提示块；**Missing**：01 深浅两态提示块与几何表未删；**Constraint**：`docs/standards/08-配置页.md:334` 旧引文属规则面不能混改；**Unknown**：是否另开规则面 spec 处理该引文 |
| 需求 5 既有行为与范围 | 八个插件全部测试；共享 `SettingsForm` / `PluginConfigPage` 逻辑 | **Missing**：无功能缺口，主要回归风险；**Constraint**：改动必须保持 8 包测试通过（单包 `pnpm -C packages/<pkg> test` 无过滤，恒跑全包）；**Unknown**：旧 spec 的 Override 条目是否需要在 design 的 Overrides 节逐条落明（需求已列相邻期望） |

## 3. 实施方式选项

### 方案 A：扩展现有共享包装层 + 各卡本地 CSS/标记

- **做法**：在 `PluginConfigPage` 外增加卡片容器并调整标题类；在 Figma / Open Design / 声音提醒 / 成本面板各自模块中添加顶层分隔线规则（必要时在 JSX 上补 `data-*` 顶层标记）；Figma 删除提示块并改字典、测试、README；设计稿经 Open Design 逐屏同步。
- **影响面**：共享 2 个源码文件 + 约 4 个包少量 TSX/CSS + 5 个测试文件 + Figma 双语 README + 规则文档引文待另案；不新增公共导出，不改变卡组件 API。
- **兼容性**：保持 `ConfigCardProps` / `SettingsForm` 契约不变；但属于共享包装层视觉结构改动，所有插件页都会变，需要全包测试与 3081 实机回归。
- **复杂度与维护性**：改动集中、单一职责基本保持；代价是分隔线的视觉效果分散在 4 个包的 CSS 中，需靠设计契约约束同一取值来源（0.5px、`--dsw-alias-border-l2`）与测试断言。
- **取舍**：最少文件与最少 API 变动；一致性依赖评审与设计契约，不靠架构强制。

### 方案 B：新建共享「配置节容器 / 分隔线」组件

- **做法**：新建共享导出组件（如配置节列表与分隔线原语），由八个插件卡把顶层内容交给它管理；共享包装层只负责页面标题与宿主表单接线。
- **理由**：顶层配置项由同一处拥有，分隔线规则天然统一，不依赖各包本地 CSS。
- **集成点**：`dsh-plugin-shared` 导出面、八个 `register.ts` / 卡片组件、测试与 README 导出口清单。
- **取舍**：一致性最强、可测性好；但要重构八张卡片的顶层 JSX，触及成本面板实例列表等复杂结构，改动面和回归成本显著更大，且可能破坏既有 `data-config-section` / `role=group` 测试契约。

### 方案 C：混合——共享包装层承载卡壳/标题，共享层提供顶层标记约定或统一样式

- **做法**：方案 A 的卡壳与标题放共享包装层；分隔线不由各包自由发挥，而由共享层定义约定（如在顶层配置块上加统一的 `data-config-item` 标记，或共享层 CSS 统一选择器处理通用结构），各卡只补少数结构性标记/局部边距。
- **取舍**：一致性与改动量折中；但会形成跨包的数据属性契约，需要更新共享契约文档与测试，并处理成本面板复合块、声音提醒 `eventGroup` 的特殊边界。

### 对比

| 选项 | 改动量 | 一致性保障 | 回归风险 | 适用条件 |
| --- | --- | --- | --- | --- |
| A | 最小 | 依赖设计契约与评审 | 低–中 | 继续沿用现有包内样式职责，优先小步落地 |
| B | 最大 | 强（共享组件强制） | 中–高 | 后续持续新增配置页且顶层行结构会频繁变化 |
| C | 中 | 较强（共享标记/样式） | 中 | 希望降低 4 包重复 CSS、但不重构整套 JSX |

## 4. 复杂度与风险

- **工作量：M（3–7 天）**。代码改动本体小且已在 3081 做过规则探针；主要成本在 9 个包的测试更新与回归、Figma 字典/文档联动，以及 9 张 Open Design 屏（深浅两态、几何表、`screens.md`）的串行改稿与核对。
- **风险：中**。技术路径无未知（共享包装层结构已实测）；风险集中在：分隔线规则与既有 W7 分组线约束的冲突、设计稿跨页几何表逐字一致性（`R-DESIGN-3`）、旧规则文档引文过时，以及共享包装层结构改变引发既有测试批量更新。
- **复杂度信号**：多包 UI 结构收口 + 跨资产（代码/测试/README/设计稿）同步；无数据库、无外部协议、无新依赖。

## 5. 面向设计阶段的建议与待调研项

### 偏好与关键决策

1. 建议 design 优先按**方案 A** 展开，把共享包装层的卡片/标题作为唯一壳层改动；只有设计评审认为分隔线必须由共享层拥有时再升级为方案 C。方案 B 成本过大，不建议为四类页面引入。
2. 分隔线设计必须显式处理：
   - 线与块的关系：线加在目标块 `border-top` 还是独立分隔节点；与各卡既有 padding/gap 的间距口径。
   - 成本面板：仅顶层刷新字段行与刷新动作行之间有 1 条线；`instanceFields` 与 `route-panel` 等复合块内部保持 W7 约束。
   - 声音提醒：`eventGroup` 三条线落在 group 边界，不能破坏 `role="group"` 与「试听 / 上传」同行结构。
   - 分隔线取值只在稿面/设计契约里定一次；实现侧统一取宿主 alias token，不引入新颜色。
3. 设计稿同步按 `design-dispatch` 拆屏，先 00 底座定共用类（卡片容器、标题档位、分隔线）与 01 示例屏，再串行改 02–09；每屏深浅两态、几何表、`screens.md` 一并收口。
4. 不修改既有 spec 产物；在 `design.md` 的 Overrides 节逐条承接需求已列出的旧需求推翻项（`20261214` 1.3/4.2/6.1、`20261215` 1.1/1.2/5.1/5.3、`20261211` 3.1 部分与 6.2）。

### Research Needed（带入 design）

- **R1 分隔线归属与选择器**：确定方案 A/C 取舍；尤其 Open Design `.sections` 的 `gap:20px` 与 Figma 无布局 CSS 的根块如何落线才能与其它页间距一致。
- **R2 规则面旧引文**：`docs/standards/08-配置页.md:334` 的旧 `testFail` 引文是否需要另开规则面 spec 修订；本轮功能 spec 不得夹带规则文档改动。
- **R3 设计稿几何表**：新增/改写的配置卡、标题、分隔线行在 00–09 各页几何表中的逐字行文本、命中区与共享行一致性，待设计稿 mock 与 `ui-design.md` 共同定稿。
- **R4 文档联动范围**：`docs/projects/内部契约-figma-mcp.md`、`packages/dsh-figma-mcp/README*.md` 中配置卡结构描述与下载链接落点；其余包 README / limits 是否需要同批更新。
- **R5 测试改写清单**：Figma 五处测试与共享三处旧断言的最终替身/断言；成本面板 W7 保持不变的前提下新增顶层线测试；全包回归命令按无过滤口径执行。

## 设计综合与决策（`/kiro-spec-design -y`，2026-12-19）

> 咨询指引：`kiro-heaven-custom`（UI 设计门与批准口径）、`kiro-spec-design`、`.kiro/settings/rules/design-principles.md`、`design-discovery-light.md`、`design-synthesis.md`、`design-review-gate.md`；设计稿机制参照 `design-dispatch`（稿子只经 Open Design MCP 修改，不手改 HTML）。阶段：扩展（既有共享包装层与八个插件卡），轻量 discovery，外部依赖无新增。

### 泛化、自建与采纳、简化

- **泛化**：八个配置页的三种差异——四个绕开字段行相邻规则、四个已具备相邻线——归为同一顶层能力：「相邻顶层配置块之间有分隔线，首项前 / 末项后 / 保存前没有」。统一接口保持为现有 `PluginConfigPage` 与既有 `SettingsFieldRow` / `ActionRow`，不抽象跨包的通用"分隔线组件"。
- **自建与采纳**：采纳既有宿主 `SettingsForm` / 字段组件与宿主 alias token；沿用共享包装层和四个包内 CSS 模块。自建仅限既有文件内的局部规则；没有现成组件能同时覆盖 Figma 两个 `section` 与 Open Design `.sections` 的间距结构而不改 JSX 或扩大公共导出，因此否决方案 B（新建共享组件）。
- **简化**：按方案 A 落地。共享包装层只新增一个容器元素与样式类，不改 `PluginConfigPageProps`、存储、数据模型或宿主表单；分隔线在各页原有 CSS 模块就地声明，必要的结构选择子沿用现有属性/类，不引入新文件与公共 API。原方案 C 的跨包 `data-config-item` 契约属推测性扩展，本轮不需要。

### 决策：共享包装层承担卡片容器与唯一配置标题

- **背景**：标题与 `SettingsForm` 当前是兄弟节点，保存按钮由宿主在表单内渲染；八个插件卡都不知道宿主底部保存行。
- **选定做法**：`PluginConfigPage` 在有可显示配置项时以 `div[data-config-card]` 包裹 `h4[data-config-section-title]` 与页面节点；无配置项时保持原早退（不渲染标题和卡片）。标题样式沿用 `.sectionTitle` 类并移入卡内，成为本页唯一的配置节标题；卡片样式仅覆盖卡壳与标题，取值全部以稿面与 `ui-design.md` 为准。
- **理由**：这是唯一能同时包住宿主保存按钮且不改宿主 `SettingsForm` 的落点；8 页自动获得一致壳层，无需逐卡改造。
- **取舍 / 后续**：共享测试中关于首节点与旧标题档位的断言同批改写；新增数据属性 `data-config-card` 作为测试与后续样式的稳定钩子；不新增 props。

### 决策：分隔线按四类既有结构就地补规则，保留复合块内部

- **背景**：`[data-settings-field-row] + [data-settings-field-row]` 只处理实际相邻字段行；Figma、Open Design、声音提醒、成本面板的顶层项结构绕开了它。
- **选定做法**：
  - 共享字段行相邻规则保持不变（在编辑器中打开、Git工作树、界面增强现有分隔线继续生效；提示词库单项无线）。
  - Figma 在第二段 `section[data-config-section]` 边界落线；Open Design 在 `.sections` 的后续 section 边界落线，并按稿面校正 section 间距，使边线与字段行内衬协调；声音提醒在 `.rows` 的后续顶层子块（事件分组）落线，分组内「试听 / 上传」不加线且不动 `role="group"`；成本面板只在刷新频率字段行与后续顶层 `ActionRow` 之间落线。
  - 成本面板 `instanceFields`、`route-panel` 的 `.panel` 等复合块内部保持原样（W7 测试）；Open Design `.sections` 间距仅作稿面对齐，不改变 section 数量与顺序。
- **理由**：保持现有组件边界与选择器可读性，避免共享层知道各包内部结构，也不为单一页面的独立布局新建公共组件。
- **取舍 / 后续**：分隔线的视觉一致性由 `ui-design.md` 与稿面约束；实现后用各包既有测试 + 新增结构断言（顶层线数量、首前/末后/保存前无线、W7 仍绿）核验。

### 决策：Figma 提示块移除并重写自包含失败句，README 承接前置说明与下载链接

- **背景**：配置页不再有「使用前置」提示块，但使用前置仍是 README 的必备说明，失败句也需要保留下一步动作。
- **选定做法**：
  - 删除 `figma-mcp-settings-card.tsx` 的 `[data-guide]` 子树与链接，删除卡 CSS 的 `.guide*`，并在同一 CSS 模块补 section 分隔线；删除 `KEY.guide*` 与两语言字典键；失败句改写为不引用「使用前置」、同时包含失败原因与下一步的自包含句，仍经字典键 `KEY.testFail` 呈现。
  - `BRIDGE_PLUGIN_RELEASE_URL` 保留在 `src/shared/config.ts` 作为下载链接常量；README 中英文补下载链接并更新配置卡结构描述；`docs/limits/figma-mcp.md` 不涉及提示块，保持不动。
  - 旧规则文档 `docs/standards/08-配置页.md:334` 的旧失败句引文属规则面，不在本功能 spec 改动；登记为后续规则面维护事项，不在代码或 README 中掩盖。
- **取舍 / 后续**：Figma 卡测试需删除 guide 子树断言并补缺失断言；`connection-view` 测试与字典锁步测试随键集变化更新；README 链接需与常量同 URL。

### 决策：UI 契约经 `-y` 代批准，正式屏与契约同步列入实现任务

- **背景**：需求批准后，UI 设计门 `required=true`；本次调用带 `-y`，按本仓批准口径同时放开 UI 门，但 `ui-design.md` 与正式屏须成为可追踪交付物。
- **选定做法**：先写 `ui-design.md`（SC-1–SC-8，引用 Open Design 项目 `dsh-plugins` 正式屏与共用层）并按 `2026-12-19 / -y 代批准` 记录；正式屏（00 底座与 01/02/03/04/06/07/08/09）的卡片、标题、分隔线与 Figma 提示块移除经 Open Design MCP 同步，列入实现任务，不手改 HTML；契约与几何表随屏收口。
- **理由**：视觉取值只存在于稿面；设计与代码不复制取值。UI 契约给出结构、状态覆盖与核对要点，作为任务 `_UI: SC-n_` 引用与最终观感核对依据。
- **取舍 / 后续**：现行正式屏尚未反映新形态，实现阶段须先/同步经 Open Design 生成稿面；`design.md` 与 `tasks.md` 不抄录像素值与色值。

### 风险与缓解

- 旧测试与旧断言的回归 → 在 design 的测试策略中逐包列出改写点；实施时跑 8 包整包测试与 `pnpm check:all`。
- 分隔线与成本面板 W7 冲突 → 不在复合块内部加线，只加刷新字段/动作行顶层边界，并把 W7 作为保留断言。
- 设计稿一致性 → 只经 Open Design MCP 更新正式屏；正式屏几何表按同元素逐字同步；UI 契约仅引用路径与节点。
- 规则面准入 → `docs/standards/**`、`scripts/**` 不混入实现提交；旧条款引文另案处理。
- 规则面跟进单 → 独立更新 `docs/standards/08-配置页.md:334`（`R-CONFIG-29` 立据核查）引用的 Figma `testFail` 旧文案；不并入本功能实现提交。
