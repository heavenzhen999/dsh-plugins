---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- 客户端类型入口：`ClientContext`（`@deepseek-ai/dsh-client-runtime/client`）→ `@deepseek-ai/cordis` 的 `Context` + 按实际访问面补的宿主增强 `import type {}`（`dsh-client-ui-renderer/client` 提供 `ctx.slots`、`dsh-client-ui-settings/client` 提供 `ctx.configForms`、`dsh-client-locale/client` 提供 `ctx.locale`）；涉及 `src/client/index.ts`、`src/client/components/panels/register.ts`。
- 槽位类型模块：`@deepseek-ai/dsh-client-ui-slots` → `@deepseek-ai/dsh-client-ui-slots/client`（两处 `declare module`、全部 `import type`，含 `panels/sidebar-strip-panel.tsx` 的 `InjectFace` / `PropsLocale` / `PropsRuntime` 与 `settings/register.ts` 的合并基座）。
- 删除 `src/client/contracts/slot-contract.ts`（`settings.plugin.item` 座位镜像）及其注释引用；`src/client/components/panels/register.ts` 保留 `sidebar.footer.action` 本地增强（owner 仍 `{ wide: boolean }`）并改投 `/client`。
- 配置页注册路径未动：`registerSettingsCard(ctx: ConfigSlotContext)` 仍走 `registerBundleConfigPage` 落宿主 `plugins.bundle.config`（槽 key = 包名、`locale` = NS），`Context` 可直接赋给 `ConfigSlotContext`，无需桥接或强转。
- 8 个含 `JSX.Element` 的本包文件补齐 `import type { JSX } from 'react'`（`RoutePanel` / `SettingsCard` / `AddProviderDialog` / `ConfigProviderCard` / `InstanceDialog` / `InstanceStripCard` / `SidebarStripPanel` / `tests/stubs/ui-primitives.ts`）。
- 槽组件 props 面按新宿主标准座位收口：`SidebarStripPanelProps` 的 `Omit` 追加 `useDocumentPortal` / `useDocumentViewport`（渲染器下发、组件不消费），与既有 `useSessions` / `useWorkspaces` 同款处理。
- 测试侧仅同步类型来源（两份 spec 的 `ClientContext` → `Context`）；未触碰 5.1 承接的两个失败用例逻辑。

## 证据明细

- 脚本与命令：全部经 `source ~/.nvm/nvm.sh && nvm use 24.22.3`（`node -v` = v24.22.3）；命令原始输出见 `task-back/impl-4.1.log`。
- RED 基线（改动前）：`pnpm -C packages/dsh-cost-panel typecheck` → RC=2（`TS2503 Cannot find namespace 'JSX'` × 20+、`TS2307 Cannot find module '@deepseek-ai/dsh-client-runtime/client'` × 3）；`pnpm -C packages/dsh-cost-panel test` → RC=1，`Test Files 2 failed | 85 passed (87)`、`Tests 2 failed | 2001 passed (2003)`，失败为已知 `route-panel.spec.tsx` R10 与 `settings.spec.tsx` W8。
- GREEN（改动后）：`typecheck` → RC=0（无 `error TS`）。`test` → RC=1，`Test Files 2 failed | 85 passed (87)`、`Tests 2 failed | 2001 passed (2003)`，失败项与基线逐条相同：`route-panel.spec.tsx > R10 刷新信号到达后重读 /route`、`settings.spec.tsx > W8 保存成功「已更新」驻留 2 秒后自动回 idle`（任务 5.1 承接，属预期 CONCERNS，非本任务失败）。
- 配置页注册回归：`settings.spec.tsx` 的 `G1 落宿主按包槽：槽 key = 包名、取数用 NS、注册项无 order，且只落一条` 通过，证明 `plugins.bundle.config` 槽位名、配置键（包名）与 `locale` 语义未变。
- 范围扫描（`src` + `tests` + 包清单）：无 `dsh-client-runtime` / `dsh-client-ui-settings-plugins`；无 `settings.plugin.item` / `SETTINGS_PLUGIN_ITEM_SLOT` / `SettingsPluginItemOwnerProps` / `slot-contract` 残留；无 `dsh-client-ui-slots'` 根名导入；无 `ReactDOM.render` / `findDOMNode` / `unmountComponentAtNode` / `react-dom/test-utils` / 函数组件 `defaultProps`；`sidebar.footer.action` 本地增强仍在（`panels/register.ts` 的 `declare module '@deepseek-ai/dsh-client-ui-slots/client'` 块）。
- 文件面（14 改 + 1 删，均在本包内）：`src/client/index.ts`、`src/client/components/panels/{register,sidebar-strip-panel,instance-dialog,instance-strip-card}.ts(x)`、`src/client/components/settings/{register,settings-card,route-panel,add-provider-dialog,config-provider-card}.ts(x)`、`src/client/contracts/slot-contract.ts`（删）、`tests/client/components/panels/sidebar-strip-panel.spec.tsx`、`tests/client/components/settings/settings.spec.tsx`、`tests/stubs/ui-primitives.ts`；`tasks.md` 未改、无 git 提交、未跑 `pnpm install` / `check:pkg`。
