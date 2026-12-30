---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- 客户端类型入口：`ClientContext`（`@deepseek-ai/dsh-client-runtime/client`）→ `@deepseek-ai/cordis` 的 `Context`，并按本包实际访问面补宿主增强 `import type {}`：`dsh-client-locale/client`（`ctx.locale`）、`dsh-client-ui-renderer/client`（`ctx.slots`，ui-renderer 的 `Context` 增强）、`dsh-client-ui-settings/client`（`ctx.configForms`）；涉及 `src/client/index.ts`（`apply(ctx: Context)` 与 import 块）。未补无关包。
- 槽位/语言命名空间类型模块：`@deepseek-ai/dsh-client-ui-slots` → `@deepseek-ai/dsh-client-ui-slots/client`，共 2 处（`src/client/i18n/index.ts` 的声明合并 `import type {}` 与 `declare module` 块，`interface LocaleNamespaceMap { [NS]: FigmaMcpKey }` 原样保留）。
- `tests/stubs/ui-primitives.ts` 的 react 导入补 `type JSX`（本包唯一含 `JSX.Element` 的文件，9 处），写法保持原样，未引入全局 `JSX` 依赖。
- 未改动、语义不变：`src/client/components/settings/register.ts` 仍以 `ConfigSlotContext` 调 `registerBundleConfigPage` 落宿主 `plugins.bundle.config`（槽 key = 包名、`locale` = NS、`FIELDS` 仅 `enabled`）；`inject = ['locale', 'slots', 'configForms']`、`package.json`、`cordis.patch.yml` 与全部文案字典未动。
- `@deepseek-ai/dsh-client-ui-primitives` 的运行时值导入保持包根名（本包为 `dsh-plugin-shared` 内部依赖面，本任务无直接值导入变更）。

## 证据明细

- 脚本与命令：全部经 `source ~/.nvm/nvm.sh && nvm use 24.22.3`（`node -v` = v24.22.3）；命令原始输出见 `task-back/impl-4.2.log`。
- RED 基线（改动前）：`pnpm -C packages/dsh-figma-mcp typecheck` → RC=2：`src/client/index.ts(6,36): error TS2307: Cannot find module '@deepseek-ai/dsh-client-runtime/client'` + `tests/stubs/ui-primitives.ts` 的 `TS2503: Cannot find namespace 'JSX'` × 9。`pnpm -C packages/dsh-figma-mcp exec vitest run --maxWorkers=1` → RC=0，`Test Files 20 passed (20)`、`Tests 486 passed (486)`（vitest 不做类型检查，故基线测试已绿；本轮 RED 由 typecheck 承担）。
- GREEN（改动后）：`typecheck` → RC=0（无 `error TS`）；`vitest run --maxWorkers=1` → RC=0，`Test Files 20 passed (20)`、`Tests 486 passed (486)`，与基线逐条一致，无新增失败、无已知失败用例。
- 范围扫描（`src` + `tests` + `package.json` + `cordis.patch.yml` + `tsconfig.json`）：无 `dsh-client-runtime` / `dsh-client-ui-settings-plugins` / `ClientContext` / `settings.plugin.item`；无 `ReactDOM.render` / `findDOMNode` / `unmountComponentAtNode` / `react-dom/test-utils` / 函数组件 `defaultProps`；无 `@deepseek-ai/dsh-client-ui-slots'` 根名形态；`JSX.Element` 仅存于 `tests/stubs/ui-primitives.ts`（9 处）且该文件已有显式 `type JSX` 导入。
- 文件面（3 改，均在本包内）：`packages/dsh-figma-mcp/src/client/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts`；`tasks.md` 未改、无 git 提交、未跑 `pnpm install` / `check:pkg`、未触碰其它包与共享包。
