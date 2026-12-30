# 任务 4.5 回执：open-in-editor 客户端类型迁移与配置读取适配

- 任务：4.5「迁移 open-in-editor 客户端类型并适配配置读取」
- 边界：`ClientRuntimeSurface (dsh-open-in-editor)`、`EditorConfigReader`；只改 `packages/dsh-open-in-editor/**` 源码与测试
- 需求：2.1、2.3、3.2、3.3、3.4、4.3、4.4、4.5；设计：Client / ClientRuntimeSurface、Client / EditorConfigReader、Compatibility / CompatBaseline

## 改动

1. 客户端上下文类型入口：`ClientContext`（`@deepseek-ai/dsh-client-runtime/client`）→ `@deepseek-ai/cordis` 的 `Context`，并按本包**实际**访问面补 4 个宿主增强 `import type {}`：
   - `@deepseek-ai/dsh-api-session-controller/client`（`ctx.get('sessions')`）
   - `@deepseek-ai/dsh-client-locale/client`（`ctx.locale`）
   - `@deepseek-ai/dsh-client-ui-renderer/client`（`ctx.slots`）
   - `@deepseek-ai/dsh-client-ui-settings/client`（`ctx.get('configForms')`）
   未补 `workspaces`（只出现在 `inject` 名单，代码不访问）与 `contextMenus`（走 `ctx.get(name: string)` 的无类型回退重载）。签名同步：`apply(ctx: Context)`、`mountContextMenuFeatures(hostCtx: Context, …)`。
2. 槽位 / 语言命名空间类型模块：`@deepseek-ai/dsh-client-ui-slots` → `@deepseek-ai/dsh-client-ui-slots/client`；`declare module`（`LocaleNamespaceMap`）与 `import type {}` 基座同批改投；`tests/client/behaviors/session-path.spec.ts` 的 `MaybeSnapshotSelectorHook` 同批改投 `/client`。`@deepseek-ai/dsh-client-ui-primitives` 的 7 处运行时值导入保持包根名。
3. 删除 `src/client/contracts/slot-contract.ts`：`settings.plugin.item` 座位镜像（`SlotMap` 增强 + `SETTINGS_PLUGIN_ITEM_SLOT` / `SettingsPluginItemOwnerProps` re-export）与模块头注释一并移除；删除后本包源码、测试、配置对该模块 0 引用，无残留注释。
4. 配置读取适配（EditorConfigReader）：
   - `components/menu/register.ts`：`SettingsScopeSnapshot<T>` → `ConfigFormSnapshot<T>`（`@deepseek-ai/dsh-client-ui-settings/client`）；`SettingsScopeRead` / `SettingsScopeLike` 签名同步；最小读面 `SettingsSnapshotRead`（只需 `status` + `value`）按设计不动。
   - `src/client/index.ts`：`ctx as { configForms?: { get<S>(…): … } }` 强转 → `ctx.get('configForms')`（增强后为 `ConfigForms | undefined`，`get(NS)` 返回 `ConfigForm<T>`，可选性只由服务缺席表达）；随之删除只服务于该强转的 `SettingsScopeOf` 别名与 `SettingsScopeLike` 导入。
   - 会话列表：`(ctx as unknown as { sessions?: unknown }).sessions` → `ctx.get('sessions')`；结构判空适配器 `sessionListOf`（形状不全 → `undefined`）保留，fail-open 语义不变。
   - 顺序与失败开放不变：字典注册 → 读 `configForms`（可选）→ 服务 `provide`（早退前）→ 读 `sessions`（可选）→ 解析依赖 → 设置卡注册（早退前）→ 仅 `scope === undefined` 时早退。configForms 缺席仍按字段默认值成页；sessions 缺席仍降级到模块内 cwd 注册表。
5. JSX 类型：8 个含 `JSX.Element` 的文件补 `import type { JSX } from 'react'`（原写法保留）：`components/menu/{copy-path-menu-icon,editor-icon,editor-menu-icon,open-in-app-menu}.tsx`、`components/settings/settings-card.tsx`、`tests/stubs/ui-primitives.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/client/components/menu/service-face.spec.tsx`。
6. 测试同步：
   - `tests/client-index.spec.ts`：fake ctx 的 `get` 如实分发本包两条新读面（`configForms` / `sessions`，其余仍走 `services` 表，原属性面保留给 `locale` / `slots`）；4 处 `getCalls` 断言同步为 `['configForms', 'sessions', 'contextMenus']`；「worktree 服务惰性」断言改为只统计该服务的解析次数（新读面下「安装期 0 次 `ctx.get`」不再成立），用例标题同口径收窄。
   - `tests/client/behaviors/session-path.spec.ts`：Seat 替身的 select 回调补显式参数类型与 `byId` 索引面（`Record<SessionId, …>` 不能按 `string` 索引）。
   - 未删除、未弱化任何既有行为断言。

## 验证（Node 24.22.3；完整输出见 `impl-4.5.log`）

- RED（改前）：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=2，27 条 error（`TS2503 Cannot find namespace 'JSX'` ×22、`TS2307` 已删包 ×3、`TS7006` 隐式 any ×2）；`exec vitest run --maxWorkers=1` → RC=0，36 files / 647 tests（改前测试本为绿，红点只在类型面）。
- GREEN（改后，末轮）：`typecheck` → RC=0；`exec vitest run --maxWorkers=1` → RC=0，36 files / 647 tests。
- 关键用例全绿：`tests/client-index.spec.ts`（22，服务出口 / 设置卡注册 / 双开关 / fail-open / 菜单接线 / 上下文菜单降级）、`tests/client/components/menu/register.spec.ts`（9，开关三态与显式 false 判定）、`tests/client/behaviors/session-path.spec.ts`（23）、`tests/client/components/settings/settings-card.spec.tsx`、`tests/client/components/menu/open-in-app-menu.spec.tsx`、`tests/client/components/menu/menu-service-integration.spec.tsx`（真 cordis 组合根，服务经 `provide` 提供）。
- 扫描（`src` + `tests` + `vitest.config.ts` + `tsconfig*.json` + `package.json`）全部 0 命中：`settings.plugin.item` / `SETTINGS_PLUGIN_ITEM_SLOT` / `SettingsPluginItemOwnerProps` / `slot-contract` / `@deepseek-ai/dsh-client-runtime` / `dsh-client-ui-settings-plugins` / `ClientContext` / `SettingsScopeSnapshot` / 旧根名 `@deepseek-ai/dsh-client-ui-slots'` / `ReactDOM.render` / `findDOMNode` / `unmountComponentAtNode` / `react-dom/test-utils` / `defaultProps` / `TODO|FIXME|TBD`；含 `JSX.` 的文件全部带 `import type { JSX } from 'react'`。

## 第 2 轮整改（评审 4.8 暴露 `R-HOST-OPTIONAL-SERVICE` 冲突）

- 冲突事实：`ctx.get()` 读取的 `configForms` / `sessions` 仍留在 `export const inject` 里，违反「可选服务不得写进 `inject`」；`pnpm lint` 首步报 2 条 `dsh(R-HOST-OPTIONAL-SERVICE)`（`src/client/index.ts:132`、`:148`）。
- `export const inject` 由五服务收为三服务：`['slots', 'locale', 'workspaces']`；`configForms` / `sessions` 改为纯 `ctx.get` 惰性读取 + fail-open；数组上方注释与相关措辞同步（删掉「configForms 在 inject」一类失实描述，明确二者是可选依赖）。
- 设置卡注册改为传**显式结构面**：`registerSettingsCard({ slots: ctx.slots, configForms: binder, locale: ctx.locale })`。原因：共享 `registerBundleConfigPage` 按**属性**读 `ctx.configForms`，cordis 对「未进 inject 的属性读」抛 `cannot get property "configForms" without inject`（`locate()` 只在 `impl` 存在或 `name in fiber.inject` 时命中）；因此既不能把 `configForms` 留在 inject，也不能把裸 `ctx` 传进共享注册器。此为本轮对 design「`Context` 可直接赋给 `ConfigSlotContext`，无需桥接对象」的唯一偏离（该口径以旧 inject 为前提），行为不变：服务缺席仍按字段默认值成页。
- 测试同步：
  - `tests/client/components/menu/service.spec.ts` 静态契约改三服务 `['slots', 'locale', 'workspaces']`；原两条负向（「inject 缺 configForms → 线上事故」「无 configForms → inject 守卫拦下 apply」）按新语义改写为 fail-open：未提供 `configForms` 时 apply 仍完成装配、照常 provide `openInEditorMenu`、设置卡仍在早退前注册；未提供 `sessions` 时同理。`mountPlugin` 增设 `provideSessions` 开关以构造「无 sessions 服务」的真实 cordis 树（不保留旧断言）。
  - `tests/client/behaviors/session-path.spec.ts` 的 `inject` 断言同步为三服务。
  - 未削弱任何行为断言：`client-index.spec.ts` 的 `getCalls` 序列（`configForms` / `sessions` / `contextMenus`）与 fail-open、双开关、菜单接线断言原样保留（结构面复用同一次 `ctx.get` 取值，未新增读取次数）。

### 第 2 轮验证（Node 24.22.3；输出见 `impl-4.5.log` 的 `ROUND2` 段）

- RED：`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-in-editor` → RC=1，2 条 `dsh(R-HOST-OPTIONAL-SERVICE)`。
- GREEN：同一 lint 命令 → RC=0；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0；`pnpm -C packages/dsh-open-in-editor exec vitest run --maxWorkers=1` → RC=0，36 files / 647 tests（`service.spec.ts` 7 例，含两条 fail-open）。

## 说明（不阻断）

- 本包 `devDependencies` 未改（清单面归任务 2.1）；未跑 `pnpm install` / `check:pkg`，未创建提交，未改 `tasks.md`，未触碰其它包。
- `lib/` 是生成物，按设计未触碰，仍留有旧的 `lib/types/client/contracts/slot-contract.d.ts`；重新 `build` 时自然消失。
- `@deepseek-ai/dsh-client-store` 未安装在本工作区，`MaybeSnapshotSelectorHook` 在 program 内退化为 `any`（`skipLibCheck` 使 ui-slots 的 d.ts 引用失败保持静默）；测试侧因此显式标注 select 回调参数类型，不依赖该类型推断。
