# 差距分析：20261228-open-in-editor-session-menu

## 分析摘要

- 本次是棕地改造：`dsh-open-in-editor` 已有工作区菜单贡献、编辑器列表/打开 API、图标槽和测试，可复用度高；缺口集中在「会话头/会话行双目标贡献」与「共享契约扩展」。
- 当前旧实现通过 `open-in-app-menu-seat.tsx` 在槽位渲染期把会话 cwd 写入注册表；迁移后必须改由 `ctx.sessions.list` 快照注入 `sessionCwd`，这是最容易被漏掉的运行时依赖。
- 官方 `open-in-app` 已使用同一 `session`/`sessionHeader` 目标注册 order 500 的打开子菜单；宿主按 order 后按 id 字典序排序且不去重，两包可以并存，验收不应约束相对顺序。
- 共享包新增必填的 `session` 目标会让显式构造 `ContextMenuTargetMapLike` 的共享测试编译失败；`children` 为可选字段，对其它消费包兼容。
- 整体工作量偏小、风险低：改动集中在一个插件包与共享契约，不引入第三方依赖、不改宿主/官方源码；主要回归面是工作区菜单与跨插件复用行为，已有测试可守。

## 1. 现状调查

### 1.1 目录与关键资产

- 入口与接线：
  - `packages/dsh-open-in-editor/src/client/index.ts`：插件 `apply`、字典注册、服务出口、配置卡注册、会话头槽位注入、工作区/会话菜单贡献装配、`setWorkspacePathDeps` 安装。
  - `packages/dsh-open-in-editor/cordis.patch.yml`：包含 `- id: ui-open-in-app` 与 `disabled: true` 停用配置。
- 菜单实现：
  - 会话头自建入口：`src/client/components/menu/open-in-app-menu-seat.tsx`（槽位 props → `setSessionCwd` → 空 cwd 不渲染 → `OpenInAppMenu`）、`register.ts` 的 `openInAppMenuSlotMeta` 与 `OPEN_MENU_SLOT_ID/ORDER`、`open-in-app-menu.tsx`（split button 组件，同时是跨插件 `openInEditorMenu` 服务面的实现来源）。
  - 工作区贡献：`src/client/components/menu/workspace-menu-contribution.ts`，已有 `ctx.contextMenus` 注册、`resolve(target, signal)`、locale `observe`、in-flight 防重入、失败提示与幂等注销。
  - 菜单数据与展示：`editors-api.ts`（列表/打开 API 调用、模块级缓存）、`editor-failure.ts`（错误码 → 本地化文案）、`app-labels.ts`、`editor-icon.tsx`/`editor-menu-icon.tsx`/`copy-path-menu-icon.tsx`、`context-menu-register.ts`（图标槽 key 注册）、`icon-paths.ts`。
- 路径解析：
  - `src/client/behaviors/session-path.ts`：`resolveWorkspacePath` 优先级为显式 `path` → `lookupWorktreePath` → `sessionCwd`（注入优先，模块内 registry 兜底），异常/空值安全返回 `null`。
  - `client/index.ts` 当前只注入 `lookupWorktreePath`，未注入 `sessionCwd`；`setSessionCwd` 只由 Seat 渲染期调用。
- 共享契约：
  - `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`：`WorkspaceMenuTarget`、`SessionHeaderMenuTarget`、`ContextMenuTargetMapLike`（目前仅 `workspace`/`sessionHeader`）、`ContextMenuAction`（无 `children`）、`ContextMenuContribution`、`ContextMenusLike`。
  - `packages/dsh-plugin-shared/src/client/index.ts` 转出类型与部分常量。
- 配置与文案：
  - `src/client/i18n/index.ts` 的 `settings.showMenuItems.label/description`（现为「覆盖会话打开菜单」/ `Override the session open menu`）、`settings.showWorkspaceMenu.*`、菜单文案 `menu.toggle`、`copyPath.failed`、错误码文案。
  - `src/client/components/settings/fields.ts`、`settings-card.tsx`、`locale/zh.json`、`locale/en.json`、`package.json` 描述、`src/shared/config.ts`、`src/shared/types/config.ts`、`src/host/behaviors/config.ts`。
- 文档与门禁：
  - `packages/dsh-open-in-editor/README.md`、`README.en.md`；`docs/limits/open-in-editor.md`；`docs/projects/internal-contracts/open-in-editor.md`；根 `README.md` / `README.en.md` 包表行；`docs/standards/05-测试与能力降级.md` 中 `open-in-editor-context-menus` 登记行；共享包 README 的槽/导出使用方清单。
- 测试：
  - `tests/client-index.spec.ts`、`tests/client/components/menu/{workspace-menu-contribution,menu-service-integration,service,service-face,register,open-in-app-menu,context-menu-register,context-menu-icons,editors-api,icon,app-labels}.spec.*`、`tests/client/behaviors/session-path.spec.ts`、`tests/client/i18n/{locales,error-message}.spec.ts`、`tests/locale-meta.spec.ts`，以及共享包 `tests/client/contracts/client-entry.spec.ts`。

### 1.2 可复用模式与约定

- 菜单动作构造：工作区贡献已经从 `listInstalledEditors(signal)` 生成编辑器动作与末尾复制目录动作，带 `icon.key/src`、`failureLabel`、`run`、`inFlight` 防重入和失败通知。
- 贡献注册：`ctx.get('contextMenus')` 是可选服务，不进 `inject`，缺失时 fail-open；贡献注册返回 disposer，效果在 `ctx.effect` 内挂载/摘除并随 scope 变化重挂。
- 生命周期：`signal` 传入探测 API、`signal.throwIfAborted()`、`disposed` 幂等保护、贡献 `observe` 接 locale 可观察源。
- 配置与文案：`readShowMenuItems` 只把显式 `false` 当关闭；`registerPluginLocale` 注册 zh/en 双字典；`locale/*.json` 的 `meta.title/description`、`package.json.description` 与 `tests/locale-meta.spec.ts` 逐字绑定。
- 测试约定：包级 `test` 不接受 `-- <name>` 过滤；同步更新实现、测试与文档后运行 `pnpm check:all`（含 lint、fmt、repo/pkg/code/docs/test/host/client/config/gov/rule-cases、typecheck、test、build）。

### 1.3 集成面

- 宿主 `ctx.contextMenus`：
  - 支持 `session`（`{ sessionId, displayTitle }`）、`sessionHeader`（`{ sessionId }`）与 `workspace` 目标；`MenuAction` 支持 `children` 子菜单。
  - 注册 key 包含 target + id，不同 target 可复用同一 id；同 target 重复 id 抛错；排序为 `order` 后按 `id.localeCompare`，不去重。
  - 子动作 `run` 失败由宿主捕获并展示 `failureLabel` 或通用失败文案；`sessionHeader` 目标支持 `separatorBefore`。
- 官方 `open-in-app`（0.2.2-rc.5）：在 `session`/`sessionHeader` 注册 `id: 'open-in-app.openWith'`、order 500、父动作带 children，`sessionHeader` 带 `separatorBefore`；`workspace` 注册 `open-in-app.workspace`（order 200）。
- 会话服务：`SessionSummary.cwd` 为可选字段；官方也会把 `ctx.sessions.list` 纳入观察源以处理 cwd 晚到。
- 共享消费方：`dsh-git-worktree` 通过 `openInEditorMenu` 服务复用 `OpenInAppMenu`（管理弹窗中的打开菜单），并使用 `contextMenus` 的 `workspace`/`sessionHeader` 贡献；不直接构造完整的 `ContextMenuTargetMapLike`。

## 2. 需求-资产映射与差距

| 需求 | 现有资产 | 差距标签 | 说明 / 影响落点 |
| --- | --- | --- | --- |
| 1.1/1.2 会话头「更多」菜单与会话行/标题菜单提供入口 | 旧 `open-in-app-menu-seat.tsx` 槽位入口；`workspace-menu-contribution.ts` 作为注册范式 | **Missing** | 当前没有 `session`/`sessionHeader` 双目标贡献；需新增会话菜单位置注册并移除旧槽位入口 |
| 1.3 打开方式子菜单与编辑器/复制目录子项 | `editors-api.ts`、`app-labels.ts`、`editor-menu-icon.tsx`、`context-menu-register.ts` 图标槽、`workspace-menu-contribution.ts` 动作构造 | **Missing** | 共享 `ContextMenuAction` 缺 `children`；本包缺父动作「打开方式」与子动作数组；需新增父图标 key 与注册（archive 已记录 `open-with` key） |
| 1.4/1.5 打开当前会话工作区并复制目录 | `session-path.ts`、`openEditor`、剪贴板失败 `failureLabel` | **Constraint** | 工作区路径优先级与 worktree 逻辑必须原样保持；会话入口打开/复制都用会话路径而非行级显式 path |
| 1.6 无已装编辑器回退 | `editors-api.ts` 空列表；工作区贡献已有回退模式 | **Constraint** | 需保持「只提供可用的复制目录动作、不显示空父菜单」的既有行为 |
| 1.7–1.9 失败提示与重复点击 | `editor-failure.ts`、`contextMenus.notify`、工作区 `inFlight` | **Missing** | 新会话贡献需独立实现打开失败通知、复制失败 label、in-flight 防重入（或复用公共 helper） |
| 1.10 会话 cwd 晚到仍可解析 | `session-path.ts` 的 `sessionCwd` deps 能力；`ctx.sessions.list` 快照 | **Missing** | `client/index.ts` 未注入 `sessionCwd`，Seat 移除后必须从 `ctx.sessions.list` 读取；贡献 `observe` 需纳入会话列表 |
| 2.1/2.2 设置显示名与说明 | `src/client/i18n/index.ts`、`fields.ts`、`locale/zh.json`、`locale/en.json`、`package.json`、`locale-meta.spec.ts`、`locales.spec.ts` | **Missing** | 现有文案仍称「覆盖会话打开菜单」并说明覆盖官方入口；需改为「会话菜单打开方式」并同步所有逐字断言 |
| 2.3–2.6 开关显隐与独立性 | `client/index.ts` 的 `showMenuItems` effect、`readShowMenuItems`、工作区 effect | **Missing** | 现有开关控制旧槽位注册；需改为控制双 target 贡献注册/注销，保持与 `showWorkspaceMenu` 独立及双关时设置卡可访问 |
| 3.1–3.5 移除官方停用、恢复共存与手动停用路径 | `cordis.patch.yml` 的 `ui-open-in-app disabled: true`；文档中共存结论 | **Missing** | 需删除停用块、更新限制文档与包 README/描述；声明不自动检测/隐藏/停用官方；官方功能恢复由移除补丁实现 |
| 4.1 宿主菜单能力缺失降级 | `contextMenusOf` 判空、`client/index.ts` 早退、`contextMenus` 可选读取（`degrade: open-in-editor-context-menus`） | **Constraint** | 既有 fail-open 必须保留；`docs/standards/05-测试与能力降级.md` 行号会因 `client/index.ts` 改动漂移 |
| 4.2–4.6 注销/取消/幂等/最新结果 | 工作区贡献 `disposed` 标志、`signal`、`inFlight`、既有测试模式 | **Constraint** | 两个 target 需一并回收；异步 resolve 与注销竞态需测试覆盖；重复注销幂等 |
| 5.1/5.2 工作区菜单与跨插件复用保持 | `workspace-menu-contribution.ts`、`open-in-app-menu.tsx`、`service.ts`、`dsh-git-worktree` 消费 | **Constraint** | 不应改 `workspace` 贡献语义/order 与 `OpenInAppMenu` props/服务面；注意共享类型新增必填键对消费的影响 |
| 5.3 文档收口 | 包 README 两份、`docs/limits/open-in-editor.md`、内部契约、根 README 包表、共享 README 使用方表 | **Missing** | 多处仍描述会话头自建按钮与官方停用；需一次性同步，避免新旧口径并存 |
| 5.4/5.5 测试与门禁 | 上述测试文件与 `pnpm check:all` | **Missing** | 旧测试断言 Seat/槽位/「覆盖」文案；需迁移为双 target/children/共存断言；全仓门禁需重新验证 |
| 共享契约 session/children | `context-menu.ts`、`shared/src/client/index.ts`、`client-entry.spec.ts` | **Missing + Constraint** | 需新增 `SessionMenuTarget`、`session` 映射键与 `children?`；必填 `session` 会破坏显式 map 的测试编译；`children?` 可选不破坏 `dsh-git-worktree` |
| 版本/发布 | `package.json` 版本 0.1.1 等 | **Constraint（范围外）** | 需求与 brief 明确不发版、不改版本号、不写 CHANGELOG |

### 2.1 需求可行性分析

- 需求中的核心技术项：共享类型扩展 → 会话菜单贡献注册（双 target）→ 动作构造（父动作 + children）→ `sessionCwd` 注入与 `observe` → 文案/文档/测试。
- 可行性已由前期验证确认：`ctx.contextMenus` 支持目标/children/跨 target 同 id；`sessionCwd` 可从 `ctx.sessions.list` 取得；移除官方停用补丁不会与官方路由/图标/store 冲突；无新增依赖或平台限制。
- 复杂度信号：主要是「外部集成 + 模式复用 + 文案测试收口」，无算法或数据模型改造；风险集中在异步生命周期、共享必填键编译失败与文档多入口同步。
- **Unknown / Research Needed**：
  - 会话贡献的 `order` 是否沿用存档中的 500（与官方一致、按 id 排在官方前），还是采用其他值；当前只知宿主排序规则，需求未约束相对顺序。
  - 是否把工作区与会话贡献共用的「编辑器动作 + 复制动作构造」抽成内部 helper（方案 C）；若抽，需要同步工作区贡献测试，属设计取舍。
  - 真实宿主中的共存观感（两个入口顺序、`separatorBefore` 视觉分组）需在实现后做一次人工核对；不阻塞需求与设计，建议列入验证阶段。

## 3. 实施方式选项

### 方案 A：扩展现有工作区贡献组件

- **做法**：在 `workspace-menu-contribution.ts` 内直接增加会话双 target 注册/解析分支，不新建独立模块；`client/index.ts` 调用同一注册入口。
- **改动文件**：`workspace-menu-contribution.ts`、`client/index.ts`、`register.ts`、共享 `context-menu.ts` 与测试/文档。
- **兼容性**：复用现有 `editors-api` 与图标 helper；但同一文件同时拥有 workspace（order 400、`open.workspaceIn` 文案）与会话（父动作 `children`、`app.*` 文案、order 500）两套差异，函数分支增多，现有工作区贡献测试需扩大范围。
- **取舍**：✅ 文件数最少、开发最快；❌ 职责混杂，修改工作区贡献的风险与理解成本上升，单个模块体积变大。

### 方案 B：新建独立会话菜单贡献模块

- **做法**：新建 `src/client/components/menu/session-menu-contribution.ts`，负责 `session`/`sessionHeader` 注册、父动作 children、编辑器与复制动作、生命周期；复用 `editors-api`、`editor-failure`、`context-menu-register`、`session-path`；移除 `open-in-app-menu-seat.tsx` 与旧槽位 meta；`client/index.ts` 增加 `sessionCwd` 注入、会话菜单 effect 与图标 key。
- **改动文件**：新增会话贡献模块与对应测试；`client/index.ts`、`register.ts`、删除 `open-in-app-menu-seat.tsx`、`context-menu-register.ts`（新增父图标 key）、`session-path.ts` 注释；共享 `context-menu.ts` + 导出 + 测试；文案/文档/测试；`cordis.patch.yml`。
- **兼容性**：不触碰 `workspace-menu-contribution.ts` 与 `OpenInAppMenu`，跨插件服务与工作区行为回归面最小；共享只做加法（`children?`）与必填 map 键测试同步；会话贡献独立测试可完整覆盖双 target。
- **取舍**：✅ 关注点分离清晰、隔离测试、回归风险低；❌ 与工作区贡献存在少量编辑器动作/复制动作构造重复（约几十行），文件数略多。

### 方案 C：混合——新建会话贡献并抽取共享动作构造 helper

- **做法**：先按方案 B 新建 `session-menu-contribution.ts`，再把工作区与会话共用的编辑器动作/复制动作构造抽到内部 helper（如 `menu-action-builder.ts`），两个贡献统一调用；`workspace-menu-contribution.ts` 同步改造。
- **改动文件**：在方案 B 基础上增加 helper 与新文件，修改工作区贡献及其测试。
- **兼容性**：减少重复，长期维护更好；但扩大改动面至工作区贡献，需回归其 order、文案、失败提示与全部测试，非本特性必要。
- **取舍**：✅ 消除重复、边界更清晰；❌ 改动面最大、易夹带工作区行为回归，超出「仅迁移会话菜单」最小实现取向。

### 方案对比小结

| 维度 | 方案 A | 方案 B | 方案 C |
| --- | --- | --- | --- |
| 新增/修改模块数 | 最少 | 中 | 最多 |
| 工作区贡献回归风险 | 中 | 低 | 中 |
| 重复代码 | 少 | 少量 | 最少 |
| 独立测试性 | 一般 | 好 | 好 |
| 推荐度 | 低 | **高** | 中（长期可选） |

## 4. 工作量与风险

- **工作量：S**。两包改动、沿用既有工作区贡献模式；测试与文档是主要工作量，无新数据模型或第三方集成。
- **风险：低**。宿主 `ctx.contextMenus` 目标/children/排序语义已验证；无新依赖、不改宿主/官方包；主要风险是共享必填键导致的测试编译失败、cwd 晚到未观察以及文档/文案多入口不同步，均可由类型检查、测试与仓库门禁覆盖。

## 5. 面向设计阶段的建议

- **偏好方式**：优先考虑方案 B（独立会话贡献模块 + 共享窄契约最小扩展 + 保持工作区贡献和 `OpenInAppMenu` 原样）。若设计评审认为动作构造重复不可接受，再评估方案 C，但不建议把会话分支塞进 `workspace-menu-contribution.ts`。
- **关键决策**：
  1. 会话贡献在 `session`/`sessionHeader` 的 order/icon key 与分隔符策略；建议沿用存档的 order 500 与 `sessionHeader` 父动作 `separatorBefore`，不依赖相对官方顺序。
  2. `sessionCwd` 注入来源与快照读取位置；观察源除 locale 外加入会话列表。
  3. 无已装编辑器时仅返回复制动作（与既有行为一致）而非空父动作。
  4. 旧 `open-in-app-menu-seat.tsx`、槽位 meta、相关测试与文档条目完整删除，避免新旧两套会话入口并存。
- **Research Needed（带入设计/验证）**：上述 order 取舍与 helper 抽取由设计确认；实现后建议在真实宿主做一次共存与手动停用官方插件的运行核对（记录结果，不阻塞需求门）。
- **设计注意事项**：共享契约 `ContextMenuTargetMapLike` 新增必填 `session` 后同步 `client-entry.spec.ts`；更新 `docs/standards/05-测试与能力降级.md` 的 `open-in-editor-context-menus` 行号；文案改动同步 `tests/locale-meta.spec.ts`、`tests/client/i18n/locales.spec.ts`、settings 相关测试；不发版、不改版本号。

---

## 6. 设计阶段发现与综合补充

### 6.1 咨询的技能与指引

- 本次为既有插件扩展，采用轻量 discovery：读取 `design-discovery-light.md`、`design-principles.md`、`design-synthesis.md`、`design-review-gate.md` 与 `templates/specs/design.md`。
- 复用 `kiro-heaven-custom`、`session-hygiene` 与项目 `AGENTS.md` 约束；UI 设计门按 `.kiro/settings/rules/ui-design-gate.md` 判定为 `required: false`（只调整既有菜单入口与设置文案，不新增/改动屏级界面结构、区块或组件构成）。
- 代码证据来自 `Requirements` / `Gap` 两阶段已完成的只读调查：当前 `context-menu.ts`、`workspace-menu-contribution.ts`、`register.ts`、`client/index.ts`、`open-in-app-menu-seat.tsx`、`context-menu-register.ts`、`session-path.ts`，以及宿主 `ui-context-menu` / `ui-open-in-app` 契约；无新增外部依赖或 Web 调研需求。

### 6.2 Discovery 摘要

- 扩展点是现成的工作区贡献注册模式与宿主 `ctx.contextMenus` 的 `session`/`sessionHeader` 目标；宿主原生支持 `children` 子动作、跨 target 复用同 id，并按 order 后 id 字典序排序。
- 会话 cwd 必须由 `ctx.sessions.list` 快照注入 `session-path`，并把该列表作为贡献 `observe` 源；旧 Seat 渲染期写注册表的路径被移除后不能遗留隐式依赖。
- 共享包只做加法（`SessionMenuTarget`、`session` 映射、`children?`）；必填的 `session` 键需要同步显式构造 `ContextMenuTargetMapLike` 的测试，其余消费包只泛型使用、兼容。
- 移除 `cordis.patch.yml` 停用块后，官方 `open-in-app` 与本包同以 order 500 注册各自贡献；不要求相对顺序，两者可同时渲染、互不覆盖。

### 6.3 Design Synthesis 结论

1. **泛化**：把「菜单打开编辑器 + 复制目录 + 失败反馈 + 防重入」视为同一底层能力在 workspace 与 session 两类目标上的变体；共享契约只泛化类型面（目标映射与递归 `children`），不泛化业务实现，以免超出现有需求。
2. **自建与采纳**：采纳宿主原生 `session`/`sessionHeader` 菜单目标与 `children` 子菜单，不再自建会话头槽位/按钮，也不自建菜单渲染；采纳现有 `listInstalledEditors`/`openEditor`/`resolveWorkspacePath`/错误码映射；不引入新库。拒绝自动检测官方插件并隐藏本包入口，因为用户明确接受共存、以手动停用官方为准。
3. **简化**：本阶段不抽取工作区与会话共用的 action builder 子模块（方案 C）；仅新建一个内聚的 `session-menu-contribution.ts`，保留工作区贡献文件不动。两处有少量重复的动作构造逻辑，但语义存在差异（工作区用 `open.workspaceIn` 文案与 order 400、会话用应用名与 order 500 及父动作 children），后续出现第三类消费方时再抽取，避免目前引入额外抽象层。
4. **边界决策**：保留 `OpenInAppMenu` 组件与 `openInEditorMenu` 服务供 `dsh-git-worktree` 等跨插件复用；不修改工作区菜单贡献、宿主、官方插件源码与版本发版。

### 6.4 带入设计的确认项

- 会话贡献沿用 `id: 'dsh-open-in-editor.openWith'`、`order: 500`、`Open with` 父动作与 `sessionHeader` 的 `separatorBefore`；不依赖与官方入口的相对顺序。
- `observe` 同时纳入 locale 与 `ctx.sessions.list`；作为 `sessionCwd` 的同一快照源读取 `byId[id]?.cwd`。
- 旧槽位 meta / Seat / `conversation.session.header.utilities` 引用从源码、测试与文档中完整移除；真实宿主共存与手动停用官方插件的运行核对列为交付后的验证建议，不阻塞设计定稿。
