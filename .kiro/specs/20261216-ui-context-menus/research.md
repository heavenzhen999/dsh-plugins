# 调研与设计决策记录

## 概要

- **功能**：`20261216-ui-context-menus`
- **调研范围**：复杂集成（跨三个包 + 宿主 rc.2 上下文菜单服务的迁移与清理）
- **关键发现**：
  - 宿主提供 `ctx.contextMenus` 服务（`@deepseek-ai/dsh-client-ui-context-menu`），支持 `workspace` 与 `sessionHeader` 目标、`order` 排序、异步 `resolve(target, signal)`、`observe(target)` 响应式重解析、`failureLabel` / `notify` 失败反馈、keyed 槽 `contextMenu.icon` 图标渲染；当前宿主包版本为 `0.2.2-rc.5`。
  - 三包现有菜单实现全部依赖 DOM 注入、`aria-label` / 文案反查、`MutationObserver` 与共享 `borrowCellClasses`；共享包还导出只作探针的伪槽 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`。
  - 三包 `devDependencies` 中没有 `@deepseek-ai/dsh-client-ui-context-menu`（目前锁文件里的 `@deepseek-ai/dsh-client-ui-*` 为 `0.1.1-rc.2`），且 `dsh-open-in-editor` 没有声明 `@deepseek-ai/dsh-client-ui-workspace` 依赖；迁移前必须补齐类型与运行期注入声明，这是设计阶段需要明确的关键决策。
  - 宿主菜单目标类型由 `ui-workspace` / `ui-conversation` 声明合并提供：`workspace` 目标值为 `{ workspaceId, path, displayTitle }`，`sessionHeader` 目标值为 `{ sessionId }`；宿主内置工作区菜单贡献的 `order` 为 rename=100、delete=300。
  - 菜单注册与解析契约对「既有行为保持」有数处约束：同一目标重复贡献 id 会抛错；同一贡献内重复动作 id 会拒绝该提供方结果；`resolve` 可返回 Promise 或同步数组，关闭/卸载会 abort 传入的 `signal`；动作 `run` 拒绝时只经 `failureLabel` / 持久覆盖层提示，无法像旧注入行那样保持菜单打开并显示行内错误；`MenuAction` 没有默认态字段，需设计默认态的等价表达。
  - 三个包当前版本均为 `0.16.0`，版本 lockstep 点位：`dsh-open-in-editor` 与 `dsh-git-worktree` 各五处（`package.json`、`src/version.ts` 版本常量、`tests/version.spec.ts`、包 `README.md` 版本 blockquote、`docs/limits/*.md` 版本 blockquote）；`dsh-plugin-shared` 四处（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`），其 `src/version.ts` 是版本工厂、无版本字面量。

## 调研日志

### 宿主上下文菜单服务契约

- **背景**：确认迁移目标契约与既有实现能力的对应关系。
- **参考来源**：宿主 `app.asar` 内 `@deepseek-ai/dsh-client-ui-context-menu/src/client/types.ts`、`registry.ts`、`index.ts`、`src/client/README.zh.md`，以及 `docs/upgrade-guide/v0.2.1-rc.2/context-menu-services`、`v0.2.2-alpha.2/context-menu-target` 迁移指南。
- **发现**：
  - `ContextMenus.register({ id, target, order, observe?, resolve })` 返回注销函数；卸载会终止提供方、取消未完成查询并移除可见动作。
  - `resolve(target, signal)` 接收捕获的目标与 `AbortSignal`；贡献先按 `order`、再按 `id` 排序。`observe(target)` 返回的数据源变化时会对同一捕获目标重新解析并替换回调。
  - `MenuAction` 字段：`id`、`label`、`commandId?`、`disabled?`、`icon?{key,src?}`、`danger?`、`separatorBefore?`、`afterContent?`、`children?`、`failureLabel?`、`run?`；没有默认态或 `title` 字段。
  - `ctx.contextMenus.notify(text, success?, action?)` 可显示共享 Toast；动作 `run` 拒绝时覆盖层用 `failureLabel` 或回退提示，不会把拒绝抛回调用方。
  - 图标按 `icon.key` 在 keyed 槽 `contextMenu.icon` 中查找组件；组件接收捕获的 `icon`（含 `src`）。
- **影响**：
  - open-in-editor 的编辑器行可用「一个贡献 + 动态动作列表」实现，编辑器图标可注册一个 keyed 图标组件并读取 `src`（指向 `/api/dsh-open-in-editor/icon/<id>`）；复制目录行可共用同一贡献或独立贡献。
  - git-worktree 的静态图标（文件夹、分叉）可注册对应 `contextMenu.icon` key。
  - 失败反馈从旧的行内文案改为 `failureLabel` / `notify`；默认态表达需要设计阶段选定等价方案（例如通过图标变体、顺序或禁用/标签表达之外的可行方式），并与「不改产品文案」约束对齐。
  - 多插件贡献遵循宿主排序，工作区菜单内各包可使用大于 300 的 `order` 以保证出现在官方 rename/delete 之后，同时保持各自动作内部顺序。

### 宿主目标与触发入口

- **背景**：确认 `workspace` 与 `sessionHeader` 目标已经由宿主触发，不再需要插件探针或 DOM 反查。
- **参考来源**：宿主 `ui-workspace/src/client/contract/slots.ts`、`rows/Rows.tsx`、`index.ts`；`ui-conversation/src/client/contract/slots.ts`、`skeleton/ConversationSession.tsx`。
- **发现**：
  - `ui-workspace` 为工作区行声明了 `workspace: { workspaceId, path, displayTitle }` 目标，并用 `contextMenu.button` 工厂渲染行尾菜单按钮；官方贡献 id 为 `workspace.rename`（order 100）与 `workspace.delete`（order 300）。
  - `ui-conversation` 在会话头 utilities 区域渲染 `contextMenu.button`，目标为 `sessionHeader: { sessionId }`；「⋯ 更多操作」按钮即由该工厂提供。
  - 会话头 utilities 槽 `conversation.session.header.utilities` 仍供 open-in-editor 自建「打开方式」按钮使用，不受迁移影响。
- **影响**：两个消费包只需按目标注册贡献，无需渲染触发按钮或监听 DOM；既有会话头自建按钮保留在原槽位。

### 三包现状与改动面

- **背景**：确定要删除、迁移和保留的资产。
- **参考来源**：`packages/dsh-open-in-editor/src/client/**`、`packages/dsh-git-worktree/src/client/**`、`packages/dsh-plugin-shared/src/client/**`、`docs/limits/*.md` 与对应测试。
- **发现**：
  - open-in-editor：DOM 注入位于 `client/workspace-menu/`（`dom.ts`、`mount.ts`、`workspace-menu-row.tsx`、`rows.module.css`）；菜单数据面已有 `menu/visible-editors.ts`、`menu/editors-api.ts`、`menu/editor-icon.tsx`、`menu/app-labels.ts`、`menu/open-in-app-menu.tsx`；`client/index.ts` 导出伪槽常量并装配注入；`client/menu/register.ts` 已有开关读取函数。旧行为包含编辑器行（名册顺序、组内去重、默认项标记）、末尾「复制目录」、双开关门控、记忆默认编辑器、失败行内文案。
  - git-worktree：DOM 注入位于 `legacy/workspace-menu-adapter.ts` 与 `menu/fork-entry-menu.ts` 及各自 CSS；`menu/fork-entry-actions.ts` 已封装分叉动作；`client/index.ts` 装配 `showWorkspaceMenuRow`、`showForkEntries` 开关与 Toast 通道；会话头 utilities 槽只保留一个写入当前会话 id 的探针组件（`ForkEntrySessionProbe`），迁移后可由注册贡献的 `resolve(target)` 直接读取 `sessionId`，探针可评估是否仍需保留。
  - plugin-shared：`client/behaviors/menu-cell.ts`（`borrowCellClasses` / `classToken` / `OfficialCellClasses`）、`client/contracts/slot-names.ts` 的 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 及 `client/index.ts` 的对应导出；测试 `tests/client/behaviors/menu-cell.spec.ts`、`tests/client/contracts/slot-names.spec.ts`；README 与 `docs/limits/plugin-shared.md` 记录了这些契约。
  - 旧测试以 DOM 夹具驱动：`dsh-open-in-editor/tests/client/components/workspace-menu/*`、`dsh-git-worktree/tests/client/legacy-menu.spec.tsx`、`legacy-menu-fakes.ts`、`menu/fork-entry-menu.spec.tsx`、`client-index.spec.ts` 等。
- **影响**：实现面覆盖三包源码、测试、README、limits 与版本点位；必须同批收口共享导出删除，不留中间断链状态。

### 依赖与运行期声明

- **背景**：确认迁移所需的新依赖与宿主服务注入方式。
- **参考来源**：三包 `package.json`、`pnpm-lock.yaml`、宿主 `@deepseek-ai/dsh-client-ui-context-menu/package.json` 与迁移指南。
- **发现**：
  - 当前仓库与锁文件没有 `@deepseek-ai/dsh-client-ui-context-menu`，也没有 `@deepseek-ai/dsh-client-ui-workspace` 作为类型依赖；宿主运行包中两者均存在（宿主版本 `0.2.2-rc.5`）。
  - 包 `dsh.client.inject` 列表声明客户端插件依赖的模块 id；`ui-context-menu` 的指南要求外部插件声明 `@deepseek-ai/dsh-client-ui-context-menu` 并注入 `contextMenus` 服务。
  - 既有实现用 `ctx.get('someService')` 做可选服务读取，以支持「对端缺席 fail-open」；`inject` 数组若加入必需服务名会导致服务缺席时插件不激活，与需求的降级口径冲突。
- **影响**：
  - 设计需明确依赖声明方式与版本范围（与宿主引擎 `>=0.2.2-rc.2 <0.3.0` 对齐）；本 spec 最终选择自持窄结构类型、不新增 npm 依赖条目，也不改锁文件（见设计决策）。
  - `contextMenus` 服务需按可选能力读取（或使用宿主支持的 optional inject 机制），确保服务缺失时插件其余功能（设置卡、自建按钮、命令等）仍可用且不注入 DOM 兜底。
  - 类型侧需要引入 `workspace` 与 `sessionHeader` 目标声明的包类型（`@deepseek-ai/dsh-client-ui-workspace/client`、`@deepseek-ai/dsh-client-ui-conversation/client`），并评估 `tsdown` / `tsconfig` 的解析与声明产物影响。

## 需求-资产映射与差距

| 需求 | 既有资产 | 差距类型 | 说明 |
| --- | --- | --- | --- |
| 1 工作区编辑器行与复制目录行 | `menu/visible-editors.ts`、`menu/editors-api.ts`、`editor-icon.tsx`、`workspace-menu-row.tsx` | Missing / Constraint | 可见行计算与数据面可复用；需新建 `contextMenus` 贡献与图标槽注册；DOM 行组件/样式删除；旧「行内错误 + 菜单保持打开」改为宿主 `failureLabel` / `notify`；默认态需设计等价表达（`MenuAction` 无默认字段，Research Needed）。 |
| 2 工作区菜单开关与降级 | `menu/register.ts` 的 `readWorkspaceMenuConfig`、`scope.subscribe` | Constraint | 开关读取可复用；需把「注册/注销贡献」纳入 effect 生命周期并处理开关变化；`contextMenus` 缺失时可选读取 fail-open。 |
| 3 git-worktree 工作区菜单行 | `legacy/workspace-menu-adapter.ts`、`client/index.ts` 的 `onManage` / `openManagerFor` | Missing | 需新建 `workspace` 目标贡献，复用 `openManagerFor`；旧 adapter 与 CSS 删除；`showWorkspaceMenuRow` 驱动注册；图标经 `contextMenu.icon` 注册。 |
| 4 会话头分叉两行 | `menu/fork-entry-actions.ts`、`menu/fork-entry-menu.ts`、`client/index.ts` | Missing / Constraint | 需新建 `sessionHeader` 目标贡献；动作逻辑复用 `fork-entry-actions.ts`；worktree 归属查询异步完成（旧 `fetchLookupPath` 恒 resolve）；失败反馈改走 `failureLabel` / 现有 Toast；旧 DOM 注入与探针（如不需要）清理。 |
| 5 生命周期、顺序与异步一致性 | 宿主注册表语义 | Constraint | 宿主已提供 `signal` 取消、贡献注销、顺序与幂等注销（重复注销早退）；插件侧需保证 `ctx.effect` 生命周期与开关重注册不泄漏，避免重复 id 抛错；异步结果由宿主 `signal` 门控，但插件内部异步逻辑应尊重 `signal`。 |
| 6 共享包清理与无 DOM 依赖 | `menu-cell.ts`、`slot-names.ts`、消费包注入实现 | Missing | 删除导出与测试；两个消费包同步删除 DOM 注入、`MutationObserver`、aria/文案反查、类名借用与专属 CSS；全仓引用清理（含 `src/client/index.ts` 的伪槽 re-export、README/limits）。 |
| 7 保留项与配置语义 | `open-in-app-menu.tsx`、`open-in-app-menu-seat.tsx`、`menu/register.ts`、设置卡 | Constraint | 自建按钮、三开关与跨插件菜单一致性保持；不得顺带改配置字段、文案与打开菜单组件契约。 |
| 8 文档、测试、版本与本机确认 | 三包 README、limits、version 点位、测试套件 | Missing | 改写 limits 旧 DOM/伪槽条目（就地改写，不留双口径）；更新 README；版本三包 lockstep 0.16.0 → 0.17.0（阶段 11 统一目标）并更新全部点位；测试改为验证 `contextMenus` 注册/解析结果；需实机确认宿主菜单行为。 |

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 方案 A：扩展现有模块 | 在现有 `client/index.ts` 与 `menu/` / `client/menu/` 目录内新增注册函数，不新建独立软件包 | 改动面小，复用现有开关、数据面与动作逻辑 | 需清理旧注入文件，避免残留引用；`client/index.ts` 组合根可能变大 | 与既有「组合根装配 service 探针」风格一致 |
| 方案 B：新建菜单注册模块 | 两个消费包各新建独立文件（如 `menus/context-menu.ts` / `menu/context-menu.ts`）承载贡献注册与图标组件，组合根只接线 | 注册逻辑内聚、便于单测注册/解析结果；与旧 DOM 注入目录彻底隔离 | 新增文件与导出边界; 需要防止测试只测新模块而漏掉组合根接线 | 适合本仓「一职责一模块」风格 |
| 方案 C：混合方式 | 方案 B 承载新注册逻辑，扩展现有 `client/index.ts` 做生命周期接线；共享包仅做删除；配置读取/动作逻辑沿用现有模块 | 兼得内聚与最小改动；旧文件删除干净 | 需仔细安排 effect 清理与开关重注册，避免重复注册抛错与异步泄漏 | 推荐作为设计阶段基线选项 |

## 设计综合（泛化 / 自建与采纳 / 简化）

- **泛化**：两个消费包面对的是同一个宿主 `ctx.contextMenus` 服务与同一组目标值形状；把最小结构类型（贡献、动作、图标、服务、目标值）与槽名常量收进共享包，一次定义、两包复用，不各自复制一份宿主服务形状。
- **自建与采纳**：菜单渲染、触发、焦点、排序、超时、关闭与失败覆盖层全部采纳宿主 `ctx.contextMenus` 与 `contextMenu.icon` 槽，自建代码只保留贡献注册、解析与动作；图标复用现有 `EditorIcon` 与宿主 primitives 图标，不新增图标资源。
- **简化**：不新增 npm 依赖版本条目，避免为类型升级整组 `@deepseek-ai/dsh-client-*`（仓库现有类型依赖为 0.1.1-rc.2、缺少 `workspace` 目标声明）；只在包清单 `dsh.client.inject` 声明 `@deepseek-ai/dsh-client-ui-context-menu` 模块依赖。删除 git-worktree 常驻 holder 的 Toast 分支与 `ForkEntrySessionProbe`，因为分叉反馈改走 `notify`、会话 id 直接取目标值。

## 设计决策

### 决策：上下文菜单依赖与类型来源
- **背景**：三包当前没有 `@deepseek-ai/dsh-client-ui-context-menu` 与 `workspace` 目标声明依赖，现有 `@deepseek-ai/dsh-client-*` 类型依赖停留在 `0.1.1-rc.2`。
- **考虑过的备选**：
  1. 不新增 `devDependencies`/锁文件条目；共享包新增窄结构契约类型（`contracts/context-menu.ts`）与 `CONTEXT_MENU_ICON_SLOT`；两包在 `dsh.client.inject` 声明运行时模块 id。
  2. 新增 `@deepseek-ai/dsh-client-ui-context-menu` 以及 `workspace` 目标声明依赖并升级整组客户端平台包。
- **选定的做法**：方案 1。`ContextMenusLike`、`ContextMenuAction`、`ContextMenuContribution` 与目标值形状自持在共享包类型文件中，仅类型导出；`ctx.get('contextMenus')` 结果判空后窄化；`package.json` 的 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`。
- **理由**：避免触发整组客户端平台包升级与类型契约漂移，符合本仓既有「宿主服务 lite 结构面自持」模式；`R-1-CM-RT-8` 只要求值导入的客户端平台包进 `inject`，窄契约不需要额外 devDependency。
- **取舍**：与宿主 `ContextMenus` 的类型绑定从编译期变为结构兼容 + 契约测试；宿主契约变化时需按 Revalidation Triggers 复评。
- **后续事项**：实现期核对宿主 `ctx.contextMenus` 实际对象与窄契约字段一致，并覆盖在测试替身与实机验证中。

### 决策：`contextMenus` 服务缺失时的可选读取
- **背景**：需求 2.3 / 3.5 要求未提供宿主服务时 fail-open 且其余功能照常；`R-1-HS-LIFE-4` 要求可选服务经 `ctx.get()` 读取且不写进 Cordis `inject`。
- **考虑过的备选**：
  1. 在两包 `client/index.ts` 用 `ctx.get('contextMenus')` 惰性读取、判空；`contextMenus` 不加入 Cordis `export const inject`，但在 `dsh.client.inject` 清单声明模块 id。
  2. 使用 Cordis 可选注入声明或把服务写入必需 `inject`。
- **选定的做法**：方案 1；两包 `client/index.ts` 为降级读取口，登记到 `docs/standards/2-common-能力降级.md` 的登记数据行并各配一个带 `// degrade:` 标记的用例；该文件仅增删/校正本 spec 的登记数据行，不改条款正文，属登记数据维护而非规则面条款改动，与其它 spec 顺序合并，收口方复核行号并运行 `node scripts/check-repo.mjs degrade`。
- **理由**：满足 `R-1-HS-LIFE-4` 与 `R-2-CM-DEGRADE-2`，服务缺席不影响设置卡、自建菜单、徽章、命令等其它 effect。
- **取舍**：新增两条降级登记行；必须在测试中构造无服务上下文断言不抛且不注册贡献。
- **后续事项**：确认 `dsh.client.inject` 的模块声明不使插件在旧宿主下无法加载（rc.2 起宿主提供该模块，范围外宿主不在支持范围）。

### 决策：默认编辑器态的等价表达
- **背景**：旧工作区注入行用 `data-default`、`aria-current` 与 `title` 表达默认编辑器；宿主 `MenuAction` 没有对应展示字段，且需求 7.3 / 边界要求不改产品文案。
- **考虑过的备选**：
  1. 通过图标 key 区分默认态：为每个编辑器注册普通与默认两套图标 key，默认图标在编辑器线稿/图像上附宿主现有对勾图标（`IconCheckOutlineRegular`）。
  2. 仅靠可见列表顺序，不加额外标记。
  3. 用 `commandId` 快捷键展示位表达（语义不符）。
- **选定的做法**：方案 1；图标 key 为 `dsh-open-in-editor.editor.<id>` 与 `dsh-open-in-editor.editor.default.<id>`，组件共用 `EditorIcon`，默认变体附加对勾标记。
- **理由**：不改文案、不改变动作字段语义，满足需求 1.2 的「可辨认的默认态表达」，图标注册在单个 `slots.inject` 循环中完成。
- **取舍**：图标槽注册 key 数量增加（每个名册编辑器两 key），但全在单次注入循环内；视觉上比旧行多一个对勾标记。
- **后续事项**：确认宿主 primitives 已导出 `IconCheckOutlineRegular`，并在实机确认默认态可辨认。

### 决策：失败反馈与「菜单保持打开」的差异
- **背景**：旧实现失败时菜单保持打开并在行内显示错误文案；宿主菜单选择后即关闭，失败经 `failureLabel` / `notify` 反馈。
- **考虑过的备选**：
  1. 全部动作直接拒绝并配静态 `failureLabel`。
  2. 需要动态错误码映射的动作在 `run` 内捕获后调用 `contextMenus.notify`，其余静态失败用 `failureLabel`；分叉动作的成功/失败文案经 `notify` 呈现。
- **选定的做法**：方案 2。编辑器打开失败捕获后 `notify(openEditorFailureText(cause, t))` 并正常结束；复制目录失败拒绝并配 `failureLabel: t('copyPath.failed')`；git-worktree 分叉动作把既有 `showError`/`showNotice` 适配到 `contextMenus.notify`，不再使用 holder 自渲染 Toast；`failureLabel` 仅作兜底。
- **理由**：保留既有错误码映射文案与成功提示文案，符合需求 1.4 / 1.6 / 4.3 / 4.4，同时遵守「失败反馈使用宿主菜单契约（failureLabel 或 notify）」。
- **取舍**：失败后菜单已由宿主关闭，用户需重新打开菜单重试（宿主契约限制）；不再保留行内错误文案。
- **后续事项**：测试断言 `notify` 调用与 `failureLabel` 文案；实机确认覆盖层提示可见。

### 决策：git-worktree 会话头会话 id 来源
- **背景**：旧实现通过挂在 `conversation.session.header.utilities` 的 `ForkEntrySessionProbe` 写入模块级 `currentHeaderSessionId`；新 `sessionHeader` 目标直接带 `{ sessionId }`。
- **考虑过的备选**：
  1. 贡献 `resolve(target)` 直接使用 `target.sessionId`，删除探针与槽注册。
  2. 保留探针。
- **选定的做法**：方案 1。搜索确认 `currentHeaderSessionId` 仅用于分叉菜单 `sessionIdOf`，删除 `ForkEntrySessionProbe`、模块变量与 utilities 槽注册。
- **理由**：消除不再需要的间接状态与槽位依赖，满足需求 4 与 6.2。
- **取舍**：若后续还有别的会话头功能需要 id，应直接从各自目标或槽位 props 获取，不恢复模块级变量。
- **后续事项**：更新 `client-index.spec.ts` 中断言探针槽注册的用例。

### 决策：共享包写面顺序、版本点位边界与降级登记性质
- **背景**：跨规格评审确认共享包由本 spec → spec 3 prompt-hub-overlay → spec 2 hero-slot 顺序合并写入。
- **选定的做法**：本 spec 内共享包 client 入口导出由 2.3 收口（新增窄契约类型与 `CONTEXT_MENU_ICON_SLOT`）、旧契约删除由 5.1 收口，后续 spec 可继续追加导出；本 spec 完成后槽名表为 10 条，后续 spec 3 加 1 条到 11、spec 2 加 2 条到 13。版本点位：两插件包各五处，共享包四处（`src/version.ts` 是版本工厂、无版本字面量，不改），阶段 11 统一目标 `0.17.0`。降级登记：`docs/standards/2-common-能力降级.md` 仅增删/校正本 spec 的登记数据行，不改条款正文，属登记数据维护而非规则面条款改动；与其它 spec 顺序合并，收口方复核行号并运行 `node scripts/check-repo.mjs degrade`。
- **理由**：避免把局部收口写成独占共享文件的绝对表述，并使版本点位与登记维护边界与仓库事实及并行规格一致。

### 设计阶段咨询的技能与指引
- 已加载并遵循 `session-hygiene`、`kiro-heaven-custom`、`kiro-spec-design` 与项目 `.kiro/settings/rules/` 的 `design-principles.md`、`design-discovery-light.md`、`design-synthesis.md`、`design-review-gate.md`；查阅项目 `docs/standards/` 中的槽位、类型与依赖、跨包共享、能力降级、工程基线与包骨架条款以约束文件落点与门禁形态。

## 风险与缓解

- **依赖版本与锁文件风险**：`@deepseek-ai/dsh-client-ui-context-menu` 在仓库锁文件中不存在，且现有 `@deepseek-ai/dsh-client-ui-*` 为 `0.1.1-rc.2`，宿主运行包为 `0.2.2-rc.5`。缓解：本 spec 选择自持窄结构类型、不新增 npm 依赖条目与锁文件改动，仅在两包 `dsh.client.inject` 声明模块 id；实现期验证 `pnpm install --frozen-lockfile`、类型检查与构建产物，并在 Revalidation Triggers 登记宿主契约变化。
- **图标槽注册与清理风险**：`contextMenu.icon` 是 keyed 槽，注册随插件与槽声明生命周期清理；若用 `ctx.slots.inject` 注册工厂并在插件卸载时遗漏清理，会残留或重复 key 冲突。缓解：沿用宿主示例的生命周期模式（`ctx.slots.inject` + `ctx.effect`/返回清理），并加测试验证卸载后图标注册与贡献均清理。
- **重复注册风险**：宿主对同一目标重复贡献 id 直接抛错；设置变化若「先注册后注销」会产生冲突。缓解：所有注册放入 `ctx.effect` 返回的 disposer，开关切换时先注销再按新状态注册，并加测试覆盖重复切换。
- **默认态表达风险**：宿主 `MenuAction` 无默认态字段，若设计无法给出与「不改文案」兼容的可辨认表达，需在设计评审阶段显式记录取舍并回看需求 1.2。缓解：优先采用图标变体等不改文案的方案，并在设计评审中确认。
- **旧测试与文档残留风险**：DOM 注入相关测试/limits/README 较多，容易遗漏「仍引用已删除共享导出」的残留。缓解：以全仓 `grep` 核验 `menu-cell`、`borrowCellClasses`、`classToken`、`OfficialCellClasses`、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 及旧注入 marker 属性为 0，并同步改写 limits 与 README。
- **实机确认依赖**：最终实机确认需要在真实宿主里验证菜单条目与操作，属于需求 8.4；若当前环境无法运行真实宿主，应在实现/验收阶段按阻塞项上报而非以单测代替。

## 调研结论

差距分析未发现 `requirements.md` 存在缺失或自相矛盾的需求；设计阶段已按上述选项与风险完成选型。**validate-gap 结论：通过（无需求缺口/矛盾），供 design 引用。**

## 参考资料

- 宿主契约：`@deepseek-ai/dsh-client-ui-context-menu/src/client/types.ts`、`registry.ts`、`index.ts`（来自宿主 `app.asar`，版本 `0.2.2-rc.5`）
- 宿主迁移指南：`docs/upgrade-guide/v0.2.1-rc.2/context-menu-services/guide.zh.md`、`docs/upgrade-guide/v0.2.2-alpha.2/context-menu-target/guide.zh.md`
- 宿主目标声明：`@deepseek-ai/dsh-client-ui-workspace/src/client/contract/slots.ts`、`@deepseek-ai/dsh-client-ui-conversation/src/client/contract/slots.ts`
- 本仓现状：`packages/dsh-open-in-editor/src/client/**`、`packages/dsh-git-worktree/src/client/**`、`packages/dsh-plugin-shared/src/client/**`、`docs/limits/open-in-editor.md`、`docs/limits/git-worktree.md`、`docs/limits/plugin-shared.md`
- 相邻规格：`.kiro/specs/20261113-open-in-editor-decouple/requirements.md`（需求 3、7）、`.kiro/specs/20261026-spec-standard-shared-surface/design.md`（槽常量表）

## 设计校验记录（kiro-validate-design）

- **结论**：GO。
- **关键关切（非阻断）**：
  1. 观察源适配：`observe` 中的 locale 可观察源需在实现期用宿主 `locale` 的 `getSnapshot`/`subscribe`（或等价适配）实测可用；不可用时菜单仍按打开时解析，不崩溃。
  2. 跨包重复扫描：两个消费包的图标注册助手与 locale 适配逻辑须保持包内特化，避免触发 `R-2-CM-SHARE-1` 跨包重复判定；共用类型已在共享包单一定义。
  3. 实机确认：需求 8.4 的真实宿主确认需在实现完成后按测试策略逐项执行并落盘证据，不能以单测代替。
- **优点**：贡献边界清晰，菜单渲染/触发/反馈完全交给宿主；旧 DOM 注入、伪槽与类名借用删除面与需求一一对应；共享窄契约避免整组客户端平台包升级；降级路径、开关生命周期与异步取消都有明确落点。
