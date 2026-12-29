# 任务 4.6 回执：prompt-hub 客户端 JSX 类型迁移

- 任务：4.6「迁移 prompt-hub 客户端 JSX 类型与类型引用」
- 边界：`ClientRuntimeSurface (dsh-prompt-hub)`；只改 `packages/dsh-prompt-hub/**` 源码与测试，另加本回执与日志
- 需求：2.1、2.3、3.2；设计：Client / ClientRuntimeSurface、File Structure Plan / Modified Files
- 命令环境：`nvm use 24.22.3`（v24.22.3）

## Task Brief

- 验收：本包含 `JSX.Element` 的文件全部由显式 `import type { JSX } from 'react'` 提供命名空间；本包 `typecheck` 与 `test` 退出码 0；本包源码 / 测试 / 构建配置无已删客户端包 `@deepseek-ai/dsh-client-runtime`、`@deepseek-ai/dsh-client-ui-settings-plugins` 与 `settings.plugin.item` 引用，无 React 19 移除 API/类型。
- 完成定义：9 个 JSX 文件各补一条类型导入，行为、断言、结构面不变。
- 设计约束：只补显式 JSX 类型导入、保留 `JSX.Element` 写法；按 design 的旧符号 → 新来源映射处理实际需要的类型引用；本包为本地结构面，不无谓重构。
- 验证：`pnpm -C packages/dsh-prompt-hub typecheck`、`pnpm -C packages/dsh-prompt-hub exec vitest run --maxWorkers=1`，外加源码 / 测试扫描。

## 改动

1. 为本包 9 个含 `JSX.Element` 的文件各补 1 行 `import type { JSX } from 'react'`（`JSX.Element` 写法与 React 值导入均保持原样）：
   - `src/client/components/panels/{delete-confirm-modal,entry-form,prompt-hub-launcher,prompt-hub-overlay,prompt-hub-panel}.tsx`
   - `src/client/components/panels/register.ts`
   - `src/client/components/settings/settings-card.tsx`
   - `tests/client/components/settings/settings-card.spec.tsx`
   - `tests/stubs/ui-primitives.ts`
   放置口径与同批 4.1–4.5 一致：紧跟原有 `react` 值导入之后；无 React 值导入的两个文件（`delete-confirm-modal.tsx`、`settings-card.tsx`）置于 import 块首行。
2. 类型引用无需迁移（按实际报错与扫描确认）：
   - 本包客户端入口已用 `@deepseek-ai/cordis` 的 `Context`（`src/client/index.ts:6`），全包无 `ClientContext`。
   - 全包 `@deepseek-ai/dsh-client-ui-slots` 0 命中：槽名常量来自共享包 `client` 面，包内无 `SlotMap` / `LocaleNamespaceMap` 模块增强，故无 `/client` 模块名迁移面。
   - 全包 `dsh-client-runtime` / `dsh-client-ui-settings-plugins` / `settings.plugin.item` 0 命中（任务 2.1 的客户端注入清单清理已生效，本任务未改 `package.json`）。
3. React 19 移除 API/类型 0 命中：`ReactDOM.render`、`findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、函数组件 `defaultProps`、`React.X` 命名空间访问均不存在。

## 验证（完整输出见 `impl-4.6.log`）

- RED（改前）：`[1]` `pnpm -C packages/dsh-prompt-hub typecheck` → `RC_typecheck=2`，14 处 `error TS2503: Cannot find namespace 'JSX'`，分布于上述 9 个文件；`[2]` 基线 `vitest run --maxWorkers=1` → `RC_test=0`，Test Files 29 passed、Tests 637 passed（迁移前行为面本就通过，失败面只在类型检查）。
- GREEN（改后）：`[3]` `typecheck` → `RC_typecheck=0`；`[4]` `vitest run --maxWorkers=1` → `RC_test=0`，Test Files 29 passed (29)、Tests 637 passed (637)，用例数与改前一致。
- 扫描（`[5]`）：含 `JSX.Element` 且缺显式导入的文件 = none；已删客户端包 / `settings.plugin.item` / React 19 移除 API / `React.X` 命中 = none；`dsh-client-ui-slots` 命中 = none。
- 变动面：`git diff --stat -- packages/dsh-prompt-hub` = 9 files changed, 9 insertions(+)，无其它改动。
