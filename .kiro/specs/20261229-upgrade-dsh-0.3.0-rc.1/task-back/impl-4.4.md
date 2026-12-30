# 任务 4.4 回执：open-design-mcp 客户端类型迁移与宿主探测服务接入

- 任务：4.4「迁移 open-design-mcp 客户端类型并接入宿主探测服务」
- 边界：`ClientRuntimeSurface (dsh-open-design-mcp)`、`ProbeAdapter`；只改 `packages/dsh-open-design-mcp/**`（源码与测试）
- 需求：2.1、2.3、3.2、3.3、4.1、4.2、4.5；设计：Client / ClientRuntimeSurface、Host / ProbeAdapter、System Flows / F1

## 改动

1. `src/client/index.ts`：客户端类型入口从已删 `@deepseek-ai/dsh-client-runtime/client` 的 `ClientContext` 迁到 `@deepseek-ai/cordis` 的 `Context`；按本包实际访问的服务补三条 type-only 声明合并基座——`@deepseek-ai/dsh-client-locale/client`（`ctx.locale`）、`@deepseek-ai/dsh-client-ui-renderer/client`（`ctx.slots`，`apply` 把 ctx 交给 `registerSettingsCard` 的 `ConfigSlotContext`）、`@deepseek-ai/dsh-client-ui-settings/client`（`ctx.configForms`）。`inject`、注册顺序、effect 键与 disposer 形态保持不变；无槽位本地镜像，故不做槽位迁移。
2. `src/host/behaviors/probe.ts`：
   - 默认探测路径由已移除的 `@deepseek-ai/dsh-mcp-client` 的 `probeServer` 导出改为 `probeViaClientHost`：`ctx.get('mcpClientHost')` 取宿主 `McpClientHost` 服务（类型来自该包的 Context 声明合并，无 `as` 强转），服务缺席抛 `Error('mcpClientHost service is unavailable')`，由 `runProbe` 既有 `catch` 转成 `{ ok: false, stage: 'connect', ... }`，插件加载不受影响；运行时不再动态 import 上游包。
   - `toProbeConfig` 补齐新必填字段 `toolLoading: 'eager'` 与 `catalogDescriptionMaxLength: 160`（上游默认值），其余字段与语义不变。
   - 保留 `ProbeDeps.probeServer` 注入接缝、`DEFAULT_PROBE_TIMEOUT_MS` 预算 + 1 s 清理宽限、单次探测恰一条日志、不注册工具 / 不触碰已注册连接、日志不含 `env` 取值等既有不变量；同步更新模块与两处契约 JSDoc（不再声称取上游同名导出）。
3. 测试：`tests/stubs/draft-harness.tsx`、`tests/stubs/ui-primitives.ts` 补 `import type { JSX } from 'react'`（`JSX.Element` 写法不变；本包 src 无 `JSX.Element` 用法）。
4. `tests/host/behaviors/probe.spec.ts`：`makeCtx` 支持按 key 返回 `mcpClientHost`（管理器分支不变），新增默认探测路径两条用例——①服务缺席 → 结构化失败（`ok:false`、`stage:'connect'`、`timedOut:false`、message 含 `mcpClientHost`），不外抛；②服务可用 → 以含 `toolLoading:'eager'` / `catalogDescriptionMaxLength:160` 的配置与 `{ timeoutMs, signal }` 调宿主 `probe`，并按既有分级映射成功结果（工具数/工具名/端点/耗时）。既有 11 条注桩用例未改语义。
5. 未改动：`lib/` 生成物、`package.json`、`cordis.patch.yml`、`src/shared/**`、`src/host/routes/**` 与其它任何包；未跑 `pnpm install` / `check:pkg`（不改锁文件）；无 git 提交。

## 验证（Node 24.22.3；完整输出见 `impl-4.4.log`）

- RED（实现前，仅跑 `tests/host/behaviors/probe.spec.ts`）：RC=1，`Tests 2 failed | 11 passed (13)`——①`expected 'Error: Cannot find package '@deepsee…' to contain 'mcpClientHost'`；②`expected { ok:false, stage:'connect', …(2) } to deeply equal { ok:true, toolCount:2, …(3) }`（旧默认路径引已移除导出）。
- 改前基线：`pnpm -C packages/dsh-open-design-mcp typecheck` RC=2，11 条错误全部落在本任务三处——`dsh-client-runtime/client` 缺模块 1 条、`probeServer` 不存在 1 条、`Config` 缺两必填字段 1 条、`JSX` 命名空间 8 条。
- GREEN（改后）：
  - `pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0，无输出。
  - `pnpm -C packages/dsh-open-design-mcp exec vitest run --maxWorkers=1` → RC=0，`Test Files 24 passed (24)`、`Tests 293 passed (293)`。
  - `oxlint --config .oxlintrc.json --deny-warnings packages/dsh-open-design-mcp/{src,tests}` → RC=0；`oxfmt --check` 五个改动文件 → RC=0。
- 扫描（本包 `src` / `tests` / `package.json`）：`dsh-client-runtime`、`dsh-client-ui-settings-plugins` 0 命中；React 19 移除 API（`ReactDOM.render`、`findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、`defaultProps`）0 命中；`JSX.Element` 文件全部已有显式 `import type { JSX }`；`probeServer` 仅剩注入接缝（`ProbeDeps.probeServer` 定义与用例注桩），无对已移除上游导出的依赖。

## 说明（不阻断）

- 默认路径依赖宿主 `mcp-manager` 在探测时提供 `mcpClientHost`；缺席时按设计走既有失败面（结构化 connect 失败），真机 GUI 的「测试连接」归验证任务。
- 本包 `devDependencies` 已含 `@deepseek-ai/dsh-client-ui-renderer` 与 `@deepseek-ai/dsh-client-ui-settings`，本次未新增依赖声明，包清单面未动。
