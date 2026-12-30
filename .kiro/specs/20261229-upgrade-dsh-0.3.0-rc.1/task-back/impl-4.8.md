# impl-4.8 · ui-plus 客户端类型与服务读取迁移

- 任务：4.8（`_Boundary: ClientRuntimeSurface (dsh-ui-plus)_`）
- 需求：2.1、2.3、3.2、3.3、4.5
- 设计：Client / ClientRuntimeSurface；Compatibility / CompatBaseline
- 范围：仅 `packages/dsh-ui-plus/**`（源码 + 测试）
- 日志：`task-back/impl-4.8.log`（RED 基线、GREEN、第 2–4 轮整改全文）

## 改动

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-ui-plus/src/client/index.ts` | `ClientContext`（已删的 `@deepseek-ai/dsh-client-runtime/client`）→ `@deepseek-ai/cordis` 的 `Context`；新增三条 type-only 服务增强 `@deepseek-ai/dsh-client-locale/client`（`ctx.locale`）、`@deepseek-ai/dsh-client-ui-settings/client`（`ctx.configForms`）、`@deepseek-ai/dsh-client-ui-renderer/client`（`ctx.slots`）；删除本地强转面 `UiPlusClientServices` / `UiPlusScopeLike`；`export const inject = ['slots', 'locale', 'configForms']`（三者均为必选服务，走 Cordis 服务级就绪门）；`apply` 内按属性读 `ctx.locale` / `ctx.configForms`，以 `locale !== undefined` 与 `configForms?.get<ConfigValues>(NS)` 守卫保留「服务/快照缺席按默认值成页」的 fail-open；设置卡注册传原始 `ctx`（共享注册器只读 `slots` / `configForms`，二者已在 inject） |
| `packages/dsh-ui-plus/src/client/behaviors/styles.ts` | `installUiPlusStyles` 入参类型 `ClientContext` → `Context`（行为不变：只经 `ctx.effect` 挂 / 摘激活类名） |
| `packages/dsh-ui-plus/src/client/components/settings/settings-card.tsx` | 补 `import type { JSX } from 'react'`（保留 `JSX.Element` 原写法） |
| `packages/dsh-ui-plus/tests/stubs/ui-primitives.ts` | 同上 |
| `packages/dsh-ui-plus/tests/smoke.spec.ts` | `ClientContext` → `Context`；`INJECTABLE_SERVICES` 为 `['slots', 'locale', 'configForms']`；替身 ctx 按属性暴露这三个服务（`get` 只记录轨迹），并保留缺 `configForms` / 缺 `locale` 两种缺席形态；新增「必选服务按属性读取：apply 不经 `ctx.get` 取 locale / configForms」断言（`queried` 为空）；保留 fail-open、卸载、注册项等既有断言；删除断言里已删包名字面量 `expect(injected).not.toContain('@deepseek-ai/dsh-client-runtime')`（同处 `not.toContain('runtime')` 与 `toEqual(INJECTABLE_SERVICES)` 已独占钉死注册面） |
| `packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts` | 替身 ctx 类型 `ClientContext` → `Context` |

`package.json` 未改动（`dsh.client.inject` 两项 locale / ui-settings 均为 0.3.0-rc.1 现行包；devDependencies 已在任务 2.1 补齐）。本包无 `dsh-client-ui-slots` 引用（槽位/语言命名空间类型模块无需迁移），`@deepseek-ai/dsh-client-ui-primitives` 仅有测试侧 `import type`，保持包根名。

## 行为不变量（需求 4.5）

- 服务面：`slots` / `locale` / `configForms` 三项写进服务级 `inject`，Cordis 在服务就绪后才执行 `apply`；`apply` 内只按属性读取，不再经 `ctx.get` 取服务。
- 设置卡注册项 `{ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: '@heavenzhen999/dsh-ui-plus', locale: NS }` 与注册时机未变（smoke / register-render 断言原样通过）。
- 配置快照缺席（`configForms` 缺 / 快照 `loading` 无 value）仍按 `CONFIG_DEFAULTS` 成页并挂样式（fail-open）：smoke 的「缺 configForms 时不抛错、仍注册配置页，并按默认值挂样式」「快照未就绪时按默认值回落（fail-open）」通过。
- `locale` 缺席时不注册本包字典、不抛错，配置页照常注册并按默认值挂样式。
- 正常读取路径（`enabled: true` / `enabled: false` 快照）样式开关与卡注册断言未改并通过。

## 验证

- RED（改前）`pnpm -C packages/dsh-ui-plus typecheck` → RC=2，7 个错误：`TS2307` 找不到 `@deepseek-ai/dsh-client-runtime/client`（styles.ts、client/index.ts、styles.spec.ts、smoke.spec.ts），`TS2503` 找不到命名空间 `JSX`（settings-card.tsx 1 处、stubs/ui-primitives.ts 2 处）。
- 改前测试基线 `vitest run --maxWorkers=1` → RC=0（9 文件 / 103 用例）。
- 最终 GREEN（本轮后）：`typecheck` RC=0；`vitest run --maxWorkers=1` RC=0（9 文件 / 105 用例）；`oxlint --deny-warnings packages/dsh-ui-plus` RC=0；`pnpm -C packages/dsh-ui-plus build` RC=0（`lib/index.js` + `lib/client.js`，平台模块外置由 tsdown 纯度门把守）。
- 扫描（本包 `src` + `tests` + `package.json`）：`dsh-client-runtime`、`dsh-client-ui-settings-plugins`、`dsh-client-ui-slots`、`UiPlusClientServices`、`ClientContext`、`ReactDOM.render`、`findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、`defaultProps`、`settings.plugin.item`、`SETTINGS_PLUGIN_ITEM_SLOT` 全部零命中；两个含 `JSX.Element` 的文件均带显式 `import type { JSX } from 'react'`。

## 整改历史（含已回退口径）

- 第 2 轮（评审 REJECTED）：`ctx.get('locale')` / `ctx.get('configForms')` 与 `inject` 同名条目并存命中 `R-HOST-OPTIONAL-SERVICE`（oxlint RC=1）→ 当时把 inject 收窄为 `['slots']` 并改惰性读。
- 第 3 轮（任务 6.3 首轮真机）：该收窄导致 `registerSettingsCard(ctx)` 按属性读 `ctx.configForms` 抛 `cannot get property "configForms" without inject`，客户端条目不激活 → 当时改为传显式结构面 `{ slots, configForms }`。
- 第 4 轮（任务 6.3 复验 P2）：`apply` 可能早于服务就绪执行，`ctx.get('configForms')` 取到 undefined 使共享注册器错过唯一一次注册期读取，配置卡落入「命名空间不可用」分支（标签空、复位键显原始 `settingsResetDefault` 键、无保存行）；`dsh.client.inject` 是包级清单、不构成 apply 时序保证 → 恢复服务级 `inject` 三项并改属性读取（属性读在 inject 门内合法，不触发 `R-HOST-OPTIONAL-SERVICE`），设置卡重新传原始 `ctx`；测试替身随之按属性暴露服务，并新增「apply 不经 `ctx.get` 取服务」断言。上两轮口径已被本轮回退，不再保留。

## 未做 / 边界外

- 未改 `package.json`、其它包、共享包、锁文件与 `tasks.md`；`lib/` 为构建产物（gitignored）；未跑 `pnpm install` / `check:pkg` / 全量门禁；未建 git 提交。
- 首轮 GREEN 曾出现 `TS2345: Context 不能赋给 ConfigSlotContext（缺 slots）`，补 ui-renderer 的 type-only 增强后消除；未引入桥接对象或强转。
