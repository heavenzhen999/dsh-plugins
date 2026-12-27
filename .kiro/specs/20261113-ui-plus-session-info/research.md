# 调研与设计决策

## 概要

- **功能**：`20261113-ui-plus-session-info`
- **调研范围**：扩展（既有插件包 `dsh-ui-plus` 增补两个会话头徽章）
- **关键发现**：
  - 徽章形态与槽注册已有成熟样板：`dsh-git-worktree` 的 `worktree-badge.tsx` 与 `src/client/index.ts` 的「可重挂 effect + 开关翻转才摘挂」结构，可直接复用，不必新造注册协议。
  - `dsh-ui-plus` 的 client 入口只注入 `['slots','locale','configForms']`，且全包以**本地结构化面**读取 ctx 服务（不依赖 `dsh-client-locale` / `dsh-client-ui-settings` / `dsh-client-ui-conversation` 的类型包）；本 feature 沿用该风格，零新增包名依赖。
  - 门禁已把 `badge` 列入 `src/client/` 二级目录落点表（`scripts/lib/src-scan.mjs` 的 `CLIENT_TABLE_DIRS`），新目录天然合规；`.css` 必须是 `.module.css` 且禁 `!important`。

## 调研日志

### 槽与注册形态

- **背景**：需求 1/3/5 要求两枚徽章可独立挂摘。
- **参考来源**：`packages/dsh-git-worktree/src/client/index.ts:385-420`；`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:24`。
- **发现**：槽 `conversation.session.header.actions` 是 list 槽，注册项形如 `{ name, id, order, locale }` + 渲染函数；`ctx.slots.inject(slot, register)` 返回 disposer。git-worktree 把开关门控放在**入口 effect** 内，组件本身不读设置。
- **影响**：两枚徽章各用一条注册项（`model-badge` / `session-id-badge`），门控在入口，组件保持「给我数据我就画」的纯展示语义。

### 模型取值与 provider 显示名

- **背景**：需求 1.2/1.3 要求三段展示与显示名替换。
- **发现**：显示名解析是三档链：locale 覆盖表 → `ctx.remote.llm` 的 `listProviders()` × `listConfigurableProviders()` 联合 → 原始 provider id 兜底，且**永不 reject**。该文件自带模块级结果缓存与 `ctx.remote.$on('llm/adapters-updated')` 失效钩子，属缓存链。
- **影响**：只迁「三档链 + 永不 reject」的取值规则；不迁结果缓存与事件失效（brief 明确排除缓存回填），改为「一次挂载一次解析 + in-flight 去重 + 失败/未就绪回退原值」。

### 复制反馈

- **背景**：需求 3.3/4.1-4.4。
- **参考来源**：`worktree-badge.tsx:78-112`、`:184-215`。
- **发现**：`writeClipboard` 返回 `Promise<boolean>`；成功切 `IconCheckOutlineRegular` + 1.5s 定时回 idle；失败只改 `aria-live` 文案不弹层；`inFlight` ref 防抖。
- **影响**：session id 徽章按同一形态实现，`COPIED_FEEDBACK_MS = 1500` 与样板同值；会话切换时重置复制状态。

### 样式与门禁

- **背景**：需求 3.2（截断展示）与仓库 `styles` 段判定。
- **参考来源**：`scripts/check-repo.mjs` 的 `styles` 段（`.css` 必须 `.module.css`、禁 `!important`、禁 `:global(.dsh-plugin-shared-*)` 复制共享 chrome）；`tests/smoke.spec.ts` 的注入白名单。
- **发现**：新徽章样式应新建 `src/client/components/badge/badge.module.css`，与设置卡样式文件分离；`INJECTABLE_SERVICES` 白名单不因本 feature 改变（不新增注入）。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| A. 单注册项 + 组件内自行判断两个开关 | 一次 register，组件读设置决定画什么 | 注册点只有一处 | 组件耦合设置面；槽内仍占位；开关翻转要重渲染整项 | 与 git-worktree「编排层门控」形态不一致 |
| B. 两个注册项，入口 effect 各自门控 | 每条开关对应一条 inject/register | 与既有样板同构；关掉即摘槽，零占位；组件纯净可测 | 入口多两段 effect（共用同一 mount 骨架） | **选定** |
| C. 扩 `dsh-plugin-shared` 增加通用徽章包 | 抽公共徽章组件 | 未来复用 | 需改共享包，超出本 spec 边界（roadmap 明示四份 spec 都不改 shared） | 否决 |

## 设计决策

### 决策：槽 props 用本地结构化面，不新增类型包依赖

- **背景**：槽 props 类型来自 `@deepseek-ai/dsh-client-ui-slots` 与 `@deepseek-ai/dsh-client-ui-conversation`，本包均未声明。
- **考虑过的备选**：1) 新增两个 devDependency 并 type-only 导入；2) 本地结构面声明（本包现行写法）。
- **选定**：方案 2。在 `src/client/components/badge/contracts.ts` 声明 `SessionHeaderActionsPropsLike`（`sessionId`、`useSessions`、`t`）与 `ModelSelection` 投影镜像类型。
- **理由**：本包 client 入口与服务读取一贯用本地结构面（`UiPlusClientServices` / `SettingsScopeLike`），新增包名依赖边会引入 `dsh.client.inject` 与 purity 门的连带判断；props 面只有三个成员，结构声明即可表达契约。
- **取舍**：上游若改槽 props 形状，tsc 不会报错，只会运行期静默缺值 → 由徽章的单测（缺 `useSessions` 即不渲染）与 limits 文档的「非公开契约」表兜底。
- **后续事项**：在 `docs/limits/ui-plus.md` 登记该契约。

### 决策：provider 名不缓存结果，只做 in-flight 去重

- **背景**：需求 1.3 要求先显示本地标识、解析后替换；brief 明确不迁缓存链。
- **考虑过的备选**：1) 迁 subsession 的模块级 nameCache + 事件失效；2) 零缓存、每次挂载解析一次。
- **选定**：方案 2，另加同 providerId 的 in-flight 复用，避免同帧多次 `listProviders()`。
- **归属**：显示名真源属 host 侧 `listConfigurableProviders().displayName`；本次本地解析只是客户端兜底，不构成第二真源跨规格口径见 `20261113-prompt-hub` 的 `#### PolishService`（design.md §Components and Interfaces → Host / Model）。
- **理由**：徽章重挂频率低（开关翻转、配置保存去抖后），无缓存不会造成请求风暴；不缓存则 registry 后到时可自愈（下一次挂载拿到显示名）。
- **取舍**：极端情况下每次重挂多一次本地服务调用（非网络）。

### 决策：两个开关在入口用「值翻转才摘挂」的门控

- **背景**：需求 5.2-5.5；`configForms` scope 每次快照替换都会广播。
- **选定**：照抄 git-worktree 的 `mountedValue` 去抖：只在开关值真正翻转时 `dispose()` + 重新 `inject/register`。
- **理由**：避免任何一次配置保存都触发槽重挂；对模型徽章而言重挂=重新解析 provider 名，对复制态而言重挂=状态清零。

## 风险与缓解

- **风险 1**：`ctx.remote` 未注入时读取会抛 cordis 代理错误 — 缓解：`try/catch` 包住取用点，回退原始 provider id。
- **风险 2**：槽 props 形状漂移（上游改 `useSessions` 语义）— 缓解：组件对缺失/异常一律不渲染；limits 登记为依赖的非公开契约。
- **风险 3**：两个徽章与 `worktree-badge` 在同一槽内争排布 — 缓解：order 取负值并排在 worktree 之后（-20 / -10），样式只用自身 `max-width` 与 `flex-shrink`，不改槽容器。
- **风险 4**：session id 截断展示被误认为完整值 — 缓解：`title` 与 `aria-label` 给全值，复制写全值。

## 2026-11-20 修订调研（需求变更后）

- **背景**：需求修订——删除 session id 能力；模型徽章改为三值显示方式、展示 Label、修复思考等级不显示、新增两行复制。
- **发现 1｜模型目录服务**：客户端服务 `ctx.modelDirectories`（`ModelDirectoryResolver`，由 `@deepseek-ai/dsh-client-ui-model-selection` 注册）。`directoryFor(sessionId)` 返回 `{ store }`，快照 `groups: ModelProviderGroup[]`，其中 `ModelProviderGroup { id, name, models }`、`ModelCatalogModel { id, name, reasoning? }`、`ModelReasoning { efforts: { id, name }[], defaultEffort? }`。provider 名、模型名、思考等级可读名三者同源，是 Label 的唯一客户端来源。
- **发现 2｜思考等级缺失的根因**：宿主 `packages/core/agent/src/model-selection.ts` 的 `selectionOfHeader` 为 `adapterDefaults?.reasoningEffort === true ? undefined : config.reasoningEffort`，即「适配器使用默认 effort」时投影不带该字段；投影 view 为 `{ lastUsed, next: pending ?? lastUsed }`。徽章只读投影必然缺第三段，属宿主意向而非 bug 修复对象，客户端需自备兜底值。
- **发现 3｜三选一控件**：`@deepseek-ai/dsh-client-ui-primitives` 导出受控 `SegmentedControl`（`value` / `options` / `onChange`）与 `Menu` / `MenuSurface`。设置卡选 `SegmentedControl`，免去 popover 开合状态。
- **发现 4｜注入作用域**：cordis 提供 `ctx.inject(deps, scope => …)`（DSH 内 `ui-sidebar-documentpreview` / `ui-theme` 等多处先例），依赖缺失时回调不执行且不阻断插件加载。用它包裹徽章注册，可在 profile 未装 ui-model-selection 时保留样式与设置卡。
- **发现 5｜主会话判定**：会话行 `SessionSummary` 带 `parentId?: SessionId` 与 `origin?: 'subagent'`；「仅主会话」以 `parentId` 缺席判定。
- **发现 6｜三值 schema**：`@deepseek-ai/schemastery` 支持 `z.union([z.const(...)])`（`ui-settings-models` 的 provider-form 测试有同类先例），三值键可走既有 `.volatile()` 投影。

### 综合结论

- **泛化**：provider 名、模型名、思考等级可读名是同一目录的三种查表 → 收敛为 `lookupCatalog` 一个纯函数加一个 effort 兜底函数，不做三套解析链。
- **自建与采纳**：采纳平台目录服务与 `SegmentedControl` / `writeClipboard`；不自建命名表、不自绘下拉。
- **简化**：删除 `session-id-badge` 组件与其配置键、文案键、测试；门控布尔面由三键收敛为两键；不新增源文件，纯函数并入既有 `contracts.ts`。

## 参考资料

- `packages/dsh-git-worktree/src/client/components/badge/worktree-badge.tsx` — 徽章与复制反馈样板
- `packages/dsh-git-worktree/src/client/index.ts` — 槽注册与开关门控
- `scripts/lib/src-scan.mjs` — `src/client/` 落点表（含 `badge`）
- `docs/limits/ui-plus.md` — 本包现行限制与「只提供总开关」口径
