# 任务 4.3 回执：git-worktree 客户端类型与槽位模块迁移

- 任务：4.3「迁移 git-worktree 客户端类型与槽位模块」
- 边界：`ClientRuntimeSurface (dsh-git-worktree)`；只改 `packages/dsh-git-worktree/**` 源码与测试
- 需求：2.1、2.3、3.2、3.3、3.4、4.5；设计：Client / ClientRuntimeSurface、Compatibility / CompatBaseline

## 改动

1. 补显式 JSX 类型导入（原 `JSX.Element` 写法不变），按实际文件全包覆盖 7 个文件：
   - `src/client/components/base/branch-select.tsx`
   - `src/client/components/base/reuse-select.tsx`
   - `src/client/components/base/searchable-select.tsx`（紧随既有 react 值导入之后）
   - `src/client/components/menu/fork-entry-menu-icon.tsx`
   - `src/client/components/menu/workspace-manage-menu-icon.tsx`
   - `src/client/components/settings/settings-card.tsx`
   - `tests/stubs/ui-primitives.ts`（测试替身，紧随 `} from 'react'` 之后）
2. 删除 `src/client/contracts/slot-contract.ts`：`settings.plugin.item` 局部座位镜像（含对共享 `SETTINGS_PLUGIN_ITEM_SLOT` / `SettingsPluginItemOwnerProps` 的 re-export 与 `declare module '@deepseek-ai/dsh-client-ui-slots'` 增强）。删除后本包 `src` / `tests` / 配置中已无该模块名引用，故无需改投 `/client`；共享包侧的常量与座位归属其它任务，本任务未动。
3. 未改动项（核对结论）：
   - `@deepseek-ai/dsh-client-ui-primitives` 8 处运行时值导入保持包根名。
   - 已删客户端包 `@deepseek-ai/dsh-client-runtime` / `dsh-client-ui-settings-plugins` 在本包已无任何引用（0 命中），无需清理。
   - 宿主 `Context` 入口：host 侧早已用 `@deepseek-ai/cordis` 的 `Context`；client 侧是本包自有的 `WorktreeClientContext` 结构面，按边界保持不动。
   - 槽位注册行为未变：`plugins.bundle.config`（`registerBundleConfigPage`）与 hero / header / overlay / 菜单注册点、`SlotsService` 结构面均未触碰。
   - 无 React 19 移除 API（`ReactDOM.render`、`findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、`defaultProps`）0 命中。
   - 测试只新增 `import type { JSX }`，未删除或弱化任何既有断言；本包测试本就不引用旧槽位常量/座位。

## 验证（Node 24.22.3；完整输出见 `impl-4.3.log`）

- RED（改前）：`pnpm -C packages/dsh-git-worktree typecheck` RC=2，29 条 `error TS2503: Cannot find namespace 'JSX'`（6 个 src tsx + tests/stubs/ui-primitives.ts）；同时 `vitest run --maxWorkers=1` RC=0 / 916 tests（改前测试本为绿，红点只在类型面）。
- GREEN（改后）：`pnpm -C packages/dsh-git-worktree typecheck` RC=0。
- GREEN（改后）：`pnpm -C packages/dsh-git-worktree exec vitest run --maxWorkers=1` RC=0，44 test files / 916 tests 全过。
- 扫描（`src` `tests` `vitest.config.ts` `tsconfig*.json`）：旧座位 `settings.plugin.item`、槽位模块旧根名 `@deepseek-ai/dsh-client-ui-slots'`、两个已删客户端包、React 19 移除 API 全部 0 命中。

## 说明（不阻断）

- 本包 `devDependencies` 仍声明 `@deepseek-ai/dsh-client-ui-slots`，删除座位文件后已无引用；包清单归任务 2.1 面，本任务按边界未改，后续如需收口再单独处理。
- `lib/` 是生成物，仓内仍留有旧的 `lib/types/client/contracts/slot-contract.d.ts`；按设计「不修改 `lib/` 生成物」未触碰，重新 `build` 时自然消失。
