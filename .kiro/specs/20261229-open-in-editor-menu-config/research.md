# 差距分析：20261229-open-in-editor-menu-config

> 需求当前尚未批准（`approvals.requirements.approved=false`）；本分析基于已生成的 `requirements.md`，需求修订后需同步更新本文件。

## 1. 现状调查

### 1.1 相关资产

- 配置值面与 schema：`packages/dsh-open-in-editor/src/shared/config.ts`（`showMenuItems`、`showWorkspaceMenu` 两键，默认均 `true`）、`src/shared/types/config.ts`、`src/host/behaviors/config.ts`（两键均为 `.volatile()`）。
- 组合根：`src/host/index.ts`（按 `showMenuItems ∨ showWorkspaceMenu` 注册/摘除路由，监听 `loader/volatile-update` 重判）、`src/client/index.ts`（设置 scope、设置卡注册、服务出口、会话/工作区菜单贡献的挂载与开关订阅）。
- 会话菜单贡献：`src/client/components/menu/session-menu-contribution.ts`（`session` 与 `sessionHeader` 双目标，order 500；父项 `menu.toggle`「打开方式」，`children` 为全部已装编辑器 + 末尾「复制目录」；`sessionHeader` 父项与子项内复制行带 `separatorBefore`）。
- 工作区菜单贡献：`src/client/components/menu/workspace-menu-contribution.ts`（`workspace` 目标，order 400；平铺编辑器行 + 末尾「复制目录」；无 `separatorBefore`）。
- 菜单图标与设置读取：`src/client/components/menu/context-menu-register.ts`（`OPEN_WITH_MENU_ICON_KEY` 目前用通用编辑器兜底图形）、`src/client/components/menu/register.ts`（`readShowMenuItems` / `readWorkspaceMenuConfig`，缺省/非 ready 视为 `true`）。
- 设置卡：`src/client/components/settings/fields.ts`（两行 boolean 字段规格）、`settings-card.tsx`（共享 `SettingsFieldRow` 渲染两行）、`register.ts`（`registerBundleConfigPage` 注册到 `plugins.bundle.config`）。
- 编辑器探测与数据面：`src/client/components/menu/editors-api.ts` 的 `listInstalledEditors`（模块级缓存，非空结果永久复用；失败返回 `[]`）、`src/shared/editor-catalog.ts`（35 项名册）、`src/shared/protocol.ts`。
- 文案与文档：`src/client/i18n/index.ts`、`locale/zh.json` / `locale/en.json`、`README.md` / `README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md`。
- 测试：`tests/client/components/menu/session-menu-contribution.spec.ts`、`workspace-menu-contribution.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/client-index.spec.ts`、`tests/host/behaviors/config.spec.ts`、`tests/host/behaviors/index.spec.ts`、`tests/client/i18n/locales.spec.ts` 等。

### 1.2 既有约定与约束

- **配置模块规则**：`src/host/behaviors/config.ts` 只导出 `Config`，必须拆 `configForm`（全部字段 `.volatile()`，进入设置表单）与 `configPlain`（非 volatile，进程内消费、不进设置表单），展开顺序 `...configForm → ...configPlain`；默认值唯一真源是 `src/shared/config.ts` 的 `CONFIG_DEFAULTS`；数组字段默认值非空时须带 `.max(...)` 约束（`R-HOST-CONFIG-FILE`）。
- **设置表单**：宿主 `dsh-settings` 只把 volatile 字段投影进设置表单；共享 `ConfigFieldSpec` 目前只有 `boolean / select / text / number / slider / multiline / readonly / group` 八种形态，没有数组或对象形态；`ConfigCardActions.edit(field, value)` 会被 shared 包装层转成字符串草稿，再由宿主表单字段的 `parse(text)` 转回写入值。
- **自定义配置卡的既有先例**：`dsh-cost-panel` 的实例数组不放进设置表单，而是通过 `configPlain` 存配置 + 自定义 REST 写面 + 领域存储（`storageDomain`）；其配置卡通过 `wrapScope` 拦截草稿保存。该先例说明数组类配置需要单独解决表单投影与写入通道。
- **菜单贡献契约**：共享 `ContextMenuAction` 已支持 `children`、`separatorBefore`、`danger` 等字段；宿主 `ctx.contextMenus` 对 `workspace` / `session` / `sessionHeader` 目标均可用；贡献按 `order` 排序（工作区 400，会话/会话头 500），`observe` 可返回可观察源触发重新解析。
- **设置卡字段行**：`SettingsFieldRow` 只负责单字段行（标签/控件/恢复默认），不承载列表或排序操作；共享包已有 `ActionRow` 与自定义卡能力。
- **旧键约束**：内部契约记录已下线的旧键包括 `showCopyPath`、`showWorkspaceEditorRows` 等，schemastery 非 strict 会静默忽略残留键；新增 `showCopyDirectory` 不得与旧键混淆，也不复活旧键语义。
- **跨插件边界**：`openInEditorMenu` 服务只暴露 `{ OpenInAppMenu }`，其 props 四字段冻结；`dsh-git-worktree` 管理弹窗复用该组件；官方 `open-in-app` 与本包共存，不被自动停用。

### 1.3 集成面

- 宿主：`ctx.contextMenus`（注册、排序、`children`、`separatorBefore`、`notify`）、`ctx.configForms`（设置 scope 读写）、`ctx.sessions.list`、`ctx.workspaces`、`@deepseek-ai/dsh-client-ui-primitives`（图标、按钮、菜单组件）。
- 共享包：`@heavenzhen999/dsh-plugin-shared/client` 的 `ContextMenuAction`、`ConfigFieldSpec`、`SettingsFieldRow`、`registerBundleConfigPage`、`SHELL_TEXT_*`。
- 数据面：本包 host 路由 `/editors`（已装编辑器探测 + 内联图标）与 `/open-editor`；本包不依赖官方 `open-in-app` 的客户端部件或路由。
- 持久化：设置命名空间 `heavenzhen999-dsh-open-in-editor`（profile 条目 id），默认编辑器持久化走 host 侧既有记录。

## 2. 需求-资产映射与差距

| 需求 | 现状资产 | 差距标签 | 说明 |
| --- | --- | --- | --- |
| 需求 1：父项文案与官方图标 | `session-menu-contribution.ts` 的 `menu.toggle`；`context-menu-register.ts` 的 `OPEN_WITH_MENU_ICON_KEY` | Missing | 需把「打开方式 / Open with」改为「在应用中打开 / Open in」，并把父项图标换成官方同款箭头图标（`IconRightUpOutlineRegular`）；工作区菜单目前没有父项。 |
| 需求 1：工作区菜单折叠 | `workspace-menu-contribution.ts` 平铺编辑器行 | Missing | 需改为返回带 `children` 的父项（「在应用中打开」），子项含可见编辑器；工作区菜单不再平铺。 |
| 需求 2：复制目录顶层化与独立开关 | 会话贡献把复制行放在 `children` 末尾；工作区贡献末尾平铺复制行；`showMenuItems` / `showWorkspaceMenu` 控制整块贡献 | Missing + Constraint | 需在三个目标提供顶层复制行并带 `separatorBefore`；新增 `showCopyDirectory` 布尔配置；贡献挂载不能再只由打开入口开关决定，需处理「打开入口关、复制行开」的组合。 |
| 需求 3：`editorPreferences` 与设置卡表格 | 配置无数组键；`ConfigFieldSpec` 无数组形态；`listInstalledEditors` 有模块缓存；设置卡只有布尔行 | Missing + Unknown | 需新增数组配置与表单读写方案（见研究项 R1）；需新建只列已安装软件的表格（显隐开关 + 上下排序）；需确认已装列表刷新与探测失败的表现（R2）；`ui_design.required=true`，表格属屏级界面结构变更（R3）。 |
| 需求 4：既有开关职责收窄 | `showMenuItems` / `showWorkspaceMenu` 当前控制整块贡献；`readShowMenuItems` / `readWorkspaceMenuConfig` 只读单开关 | Constraint | 需改文案、挂载判断与 `resolve` 结果；`showMenuItems` 关、`showCopyDirectory` 开时仍需保留会话贡献；旧键 `showWorkspaceEditorRows` / `showCopyPath` 保持忽略。 |
| 需求 5：分隔线规则 | 宿主支持 `separatorBefore`；工作区无分隔；会话头父项与子项复制行有分隔；会话行菜单无顶层复制行 | Missing | 需按目标与条目是否出现动态决定 `separatorBefore`，避免无相邻项时出现多余分隔线；工作区父项或首项前需分隔。 |
| 需求 6：既有能力保持与收口 | 名册/定位/启动/默认项/图标/跨插件服务/共存 | Constraint | 不动既有实现面与冻结的 `OpenInAppMenu` 服务面；需同步 README、limits、内部契约、locale 元数据与测试；旧测试大量断言两键配置与平铺形态。 |

## 3. 实施方式选项

### 方案 A：扩展现有组件

- **做法**：直接在现有 `config.ts` / `fields.ts` / `settings-card.tsx` / 两个菜单贡献文件上扩展；`showCopyDirectory` 与 `editorPreferences` 直接加入现有 schema 与字段表；工作区贡献原地改为父项 + children；设置卡在原文件里加表格。
- **优点**：新增文件最少，沿用现有注册与贡献模式，初期改动快。
- **缺点**：设置卡会从简单两行布尔卡膨胀为含表格与排序逻辑的组件；`editorPreferences` 的数组表单转换可能迫使扩展共享 `ConfigFieldSpec` 或绕过设置表单；菜单贡献与设置卡各自承担过多职责，测试与维护成本上升。
- **范围估算**：中（M）。

### 方案 B：新建组件

- **做法**：新建独立的编辑器偏好配置模块、菜单动作构造器（统一三个目标的父项/子项/复制行与分隔线）、独立设置卡表格组件；现有贡献只做薄接线。
- **优点**：关注点分离清晰，表格与菜单构造可独立单测，降低现有文件复杂度。
- **缺点**：需要设计跨模块接口与数据流；共享包配置形态问题仍需解决；文件与测试面更多，协调成本高。
- **范围估算**：中（M）。

### 方案 C：混合方式

- **做法**：配置 schema 与字段表扩展现有文件（加 `showCopyDirectory`、`editorPreferences`）；把三个菜单目标的「父项 + 子项 + 顶层复制行 + 分隔线」抽成共用构造器（可新建模块）；设置卡把「布尔开关行」留在原处，把已安装软件表格抽成独立组件；按需为数组配置选择共享字段扩展或自定义写路径。
- **优点**：在既有接线与职责拆分之间平衡；菜单规则只写一份，设置卡表格可独立测试；对既有接口破坏小。
- **缺点**：需先决定数组配置的表单/写入方案与表格组件边界，规划稍复杂；若扩展共享字段形态，需同步共享包测试与文档。
- **范围估算**：中（M）。

## 4. 实施复杂度与风险

- **工作量：M（3–7 天）**。涉及配置 schema、设置卡表格、三个菜单目标、i18n/文档/测试与 UI 设计门，但无新外部依赖与架构级迁移。
- **风险：中**。主要不确定性是数组配置在 volatile 设置表单中的读写方式、已装编辑器列表的刷新/失败语义，以及设置卡表格需要先过 UI 设计门（`ui_design.required=true`）；其余菜单与配置改动沿用成熟模式。

## 5. 面向设计阶段的建议

### 偏好方式

建议采用**方案 C（混合方式）**：配置与贡献接线沿用现有结构，菜单规则抽共用构造器，设置卡表格独立组件；具体组件切分与数据流在 design 阶段定稿。

### 需带入设计阶段的调研项

- **R1：`editorPreferences` 的配置形态与表单读写**。确认数组/对象在 volatile 设置表单中的投影与写入路径：扩展共享 `ConfigFieldSpec` 增加数组/JSON 形态、改为 JSON 字符串配置、或沿用 `dsh-cost-panel` 的自定义写面（`configPlain` + 路由/存储）；同时核对 `R-HOST-CONFIG-FILE` 对数组 `.max(...)` 与默认值的要求。
- **R2：已安装编辑器列表的刷新与失败语义**。`listInstalledEditors` 当前对非空结果做模块级永久缓存、失败返回 `[]`；设置卡表格需要反映当前已装列表并区分「无已装软件」与「探测失败」，需决定是否增加刷新入口/重置缓存或新的数据面。
- **R3：设置卡表格的 UI 契约与宿主组件**。`ui_design.required=true`，需在 design 前经 Open Design 出稿并产出 `ui-design.md`；确认表格、显示开关、上下移动按钮使用宿主 primitives 还是共享组件，以及空/加载中/错误/无权限状态。
- **R4：三个菜单目标的贡献挂载与排序**。确认 `showMenuItems` / `showWorkspaceMenu` / `showCopyDirectory` 独立变化时的挂载策略（单一贡献按 `resolve` 过滤，或拆分打开入口/复制行贡献），以及工作区/会话头/会话行目标的分隔线与顺序；确认宿主 `contextMenus` 对 `workspace` 目标 `children` 的支持边界。
- **R5：文案、locale 元数据与文档测试清单**。盘点需同步的 zh/en 字典、`locale/*.json` 元数据、README/README.en、limits、内部契约与现有测试断言（旧两键配置、平铺工作区菜单、旧 `showWorkspaceEditorRows` 用例等）。

---

## 6. Design Synthesis（design 阶段补充）

- **咨询的规则与技能**：`design-discovery-light`（扩展类轻量发现）、`design-synthesis`、`design-principles`、`design-review-gate`、`ui-design-gate`、`docs/standards/06-主机运行时.md`、`docs/standards/08-配置页.md`、`docs/standards/09-设计稿.md`；复用既有 `dsh-cost-panel` 自定义配置卡与 `instance-draft` 保存桥模式。
- **泛化**：三个菜单目标的「父项 + 可见编辑器子项 + 顶层复制行 + 分隔线」收敛为一个共用动作构造器；编辑器顺序/显隐解析收敛为一个纯函数，供菜单贡献与设置卡表格共同使用。
- **自建与采纳**：采纳宿主 `ctx.contextMenus` 的 `children` / `separatorBefore`、共享 `SettingsFieldRow` / `SettingsResetButton` / `registerBundleConfigPage`、宿主 `Switch` / `Button` / 图标原语；沿用 `dsh-cost-panel` 的「草稿标记字段 + 设置 scope 包装保存桥」写入数组配置，不改共享 `ConfigFieldSpec`；新建 `EditorPreferencesTable` 因宿主与共享包没有「行内开关 + 上下移动」表格组件。
- **简化**：不为复制行单独注册贡献（单贡献按 `resolve` 过滤）；不引入 REST 路由或 `storageDomain` 持久化 `editorPreferences`；不为数组配置扩展共享字段形态；路由改为随插件生命周期常驻，避免所有开关关闭时设置卡无法探测已安装软件。
- **R1 结论**：`editorPreferences` 作为 `configForm` 的 `.volatile()` 数组字段（默认 `[]`），客户端经 `SettingsFormScope.mutate` 直接写入数组；设置卡用隐藏标记字段 + 保存桥拦截保存，并把数组 op 与其余字段 op 合并为同一次 `scope.mutate`，不扩展共享 `ConfigFieldSpec`。
- **R2 结论**：`editors-api.ts` 增加 `refreshInstalledEditors` 强制探测（绕过缓存、成功时刷新缓存、失败返回 `null`）；设置卡挂载时调用并区分加载中/空/错误，菜单继续用缓存读取。
- **R3 结论**：已产出 `ui-design.md`（SC-1，`-y` 代批准）；`06-open-in-editor.html` 的表格块同步由实现期经 Open Design MCP 执行，不手写 HTML。
- **R4 结论**：三个目标各保留一个贡献；挂载门改为相关开关的 OR；`resolve` 每次读取最新设置快照，`observe` 增加设置 scope 源；分隔线由构造器按「首项 / 复制行」规则计算。
- **R5 结论**：需同步 i18n、locale 元数据、README/README.en、limits、内部契约与既有测试断言（两键配置、平铺工作区、`showWorkspaceEditorRows` 旧用例）。
- **风险与缓解**：数组配置保存桥沿用成熟模式但需测试标记字段过滤与保存失败；已装列表刷新需避免与菜单缓存竞态；Open Design 稿面同步依赖 Open Design MCP 可用。
