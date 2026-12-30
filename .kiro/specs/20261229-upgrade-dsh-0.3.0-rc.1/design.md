# 设计文档：20261229-upgrade-dsh-0.3.0-rc.1

## Overview

**Purpose**：把本仓 9 个包（8 个插件包与共享库）从 DSH 0.2.2-rc.5 系基线升级到 DSH 0.3.0-rc.1 单基线，保证插件在新宿主上可安装、可编译、可构建、可加载，且既有配置页、面板、菜单、探测与通知行为不变。

**Users**：在 DSH 0.3.0-rc.1 上安装本仓插件的用户；维护本仓依赖、类型、测试与文档的开发者；需要按包真实宿主运行验证结果的发布维护者。

**Impact**：统一 9 包引擎 / 依赖 / 锁文件；把客户端类型入口从已删除的 `dsh-client-runtime` 迁移到 `@deepseek-ai/cordis` 的 `Context` 与宿主各服务包的声明合并；把槽位类型模块改到 `@deepseek-ai/dsh-client-ui-slots/client`；修 `dsh-open-design-mcp` 的 `mcpClientHost` 探测与 `dsh-open-in-editor` 的配置快照类型；删除死槽位镜像与旧包引用；修复 `pnpm smoke` 路径定位与 2 个 React 19 下失败的 `dsh-cost-panel` 用例；同步 README 与 `docs/limits`。不发布、不改版本号、不改规则面。

## Boundary Commitments

### This Spec Owns

- 9 个包的 `engines.node`、8 个插件包的顶层 `engines.dsh`、宿主 / React / cordis / schemastery 的依赖与 peer 区间、锁文件与 workspace 配置。
- React 19 客户端类型兼容、`Context` 类型迁移、`ConfigFormSnapshot` / `SessionSummary` / `SessionListState` 等现行类型替换、`@deepseek-ai/dsh-client-ui-slots/client` 槽位类型模块迁移、旧客户端包与 `settings.plugin.item` 槽位常量 / 类型座位 / 镜像清理。
- `dsh-open-design-mcp` 连接测试的宿主服务接入（`ctx.get('mcpClientHost')` 与探测配置新必填默认值）及既有失败分级行为保持。
- `dsh-open-in-editor` 配置读取的现行类型适配与 fail-open 行为保持。
- `scripts/base/install/shared.mjs` 的 `REPO_ROOT` 修复、`dsh-cost-panel` 两个失败用例的修复、全量验证与真实宿主验证。
- 根 README、9 个包 README（中英）、`docs/limits/*.md` 与受影响内部契约文档的事实同步。

### Out of Boundary

- 版本号递增、changeset、CHANGELOG、npm publish、推送部署。
- 规则面文件：`docs/standards/**`、`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`；其中「版本号与发布动作另立步骤」写入 `AGENTS.md` 属单独的规则面提交或规格。
- 同时兼容 `0.2.2-rc.5` 的双分支、运行时降级路径或双测试矩阵。
- 功能新增、对外配置键 / 命令 / 工具 / 槽位名 / 文案语义变化、界面重设计、视觉回归或新设计稿。
- 改写既有 spec 的 requirements / design / tasks 产物；修改宿主仓源码。

### Allowed Dependencies

- DSH 0.3.0-rc.1 公开包与类型声明（`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/schemastery@3.20.0`、`@deepseek-ai/dsh-*@0.3.0-rc.1`、React 19.3.1 与对应类型）。
- 共享包既有的结构适配面与注册器：`ConfigSlotContext`、`registerBundleConfigPage`、槽名常量表与测试替身机制。
- 既有构建与测试工具链（tsdown、vitest、TypeScript、oxlint / oxfmt、pnpm 11.x）。
- 不得新增第三方运行时依赖，也不得用新的兼容包或全局适配层替代宿主公开类型。

### Revalidation Triggers

- `engines.dsh`、`engines.node`、peer 区间或 devDependencies 钉值再次变化。
- 宿主 0.3.0-rc.1 的服务声明合并包名、槽位模块名（`/client`）、`McpClientHost` 接口或 `Config` 必填字段变化。
- 客户端类型入口策略变化（例如改为 shared 别名或重新引入 `/client` 值导入）。
- `scripts/base/install/shared.mjs` 的仓库根解析或 `pnpm smoke` 形态变化。
- `dsh-cost-panel` 的组件实现被改动，或两个失败用例的修复超出已复现的测试面方案时，相关组件或测试面需要重新评审。
- 文件面越出本设计列出的包 / 文档范围，或需要触碰规则面文件。

## Architecture

### Existing Architecture Analysis

- 9 个包是一组插件包加共享库；共享库提供 `tsdown-base.ts` / `vitest-base.ts` 工厂、UI 组件、槽位常量与配置卡注册器。依赖方向为插件包 → 共享库 → 宿主包（类型与运行时服务），宿主不依赖插件包。
- 客户端入口以 `apply(ctx)` 接入，服务通过 Cordis 的 `inject` 声明与 `ctx` 访问；现有共享注册器（`registerBundleConfigPage`）接收结构化的 `ConfigSlotContext`，不直接依赖宿主类型。
- 既有客户端类型从 `dsh-client-runtime` 的 `ClientContext` 别名取全部服务声明；`dsh-client-ui-slots` 的本地 `SlotMap` / `LocaleNamespaceMap` 增强基于根模块名。0.3.0-rc.1 已把服务声明拆到各服务包并增强 `@deepseek-ai/cordis` 的 `Context`，槽位增强改到 `@deepseek-ai/dsh-client-ui-slots/client`。
- 测试在 jsdom / node 下运行，`vitest-base.ts` 以根 specifier 替身替换 `@deepseek-ai/dsh-client-ui-primitives` 等包；构建侧 `tsdown-base.ts` 以 `CLIENT_EXTERNALS` 做 browser 纯度门并外置宿主平台模块。
- 执行前置：worktree 首次开工需 `pnpm install --frozen-lockfile`；本机 Node 当前为 24.22.2，需先安装 24.22.3；单包测试不能用 `-- <name>` 过滤。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Host[DSH host 0.3.0-rc.1]
    Shared[dsh-plugin-shared]
    Plugins[Eight plugin packages]
    Cost[dsh-cost-panel]
    Probe[dsh-open-design-mcp]
    Editor[dsh-open-in-editor]
    Context[Cordis Context]
    McpHost[McpClientHost service]
    ConfigForms[ConfigForms service]
    Sessions[Session service]
    Host --> Plugins
    Plugins --> Shared
    Host --> Cost
    Host --> Probe
    Host --> Editor
    Probe --> Context
    Editor --> Context
    Cost --> Context
    Context --> McpHost
    Context --> ConfigForms
    Context --> Sessions
```

**Architecture Integration**：

- 选定模式：**就地扩展现有包 + 宿主公开类型采纳**。所有改动落在既有文件与既有结构面，不新增适配包；仅保留 `ProbeDeps.probeServer` 这个既有测试注入接缝。
- 领域/功能边界：基线清单与文档归兼容基线 / 文档同步面；客户端类型与槽位迁移归客户端运行面；两个宿主服务断点各自归独立行为组件（探测、配置读取）；构建、脚本、测试与真机验收归验证面。
- 保留的既有模式：`apply(ctx)` + `inject` 服务声明；`ctx.effect` 生命周期回收；`registerBundleConfigPage` 结构注册面；`vitest-base.ts` 替身；`tsdown-base.ts` 平台外置与纯度门；测试目录归属与门禁脚本。
- 新组件的理由：不新建源码组件；`ProbeAdapter` 与 `EditorConfigReader` 只是既有行为文件在本次设计中的职责命名。
- Steering 符合度：仅改 WHAT 对应的宿主契约与清单；不引入新架构层；符合 `docs/standards/**` 的既有门禁；不修改规则面。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 前端 / Client | React 19.3.1、`@types/react` `~19.3`、`@deepseek-ai/cordis` `~4.2.0`、`@deepseek-ai/dsh-client-*` `0.3.0-rc.1` | 客户端渲染、上下文服务、槽位与配置表单 | 类型入口改用 `Context` + 各服务包 declaration merging；槽位类型用 `/client` |
| 后端 / Host | `@deepseek-ai/dsh-*` `0.3.0-rc.1`（`dsh-mcp-client`、`dsh-settings`、`dsh-host-webserver` 等）、Node `^24.22.3 || >=26.13.1` | 宿主服务、插件加载、MCP 探测、配置表单 | devDependencies 精确钉 `0.3.0-rc.1`；peer 区间 `>=0.3.0-rc.1 <0.4.0` |
| 数据 / 存储 | 无变更 | 不涉及持久化结构变更 | 既有 `storageDomain` / 配置文件契约不变 |
| 基础设施 / 运行时 | `.nvmrc` `24.22.3`、pnpm 11.x、tsdown 0.22.2、vitest 4.x、TypeScript 5.7.2 | 构建、类型检查、测试、启动冒烟 | `@deepseek-ai/schemastery` `~3.20.0`，workspace override 同步单一版本 |
| 外部集成 | DSH 0.3.0-rc.1 CLI 与临时 `DSH_HOME` | 启动冒烟与真机 GUI 验证 | `pnpm smoke` 依赖 PATH 上的 `dsh` CLI |

## File Structure Plan

### Directory Structure

```text
.
├── .nvmrc                                         # 24.22.3
├── .kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/   # 本 spec 产物（不在实现代码面）
├── pnpm-workspace.yaml                            # schemastery override 与 age 豁免
├── pnpm-lock.yaml                                 # 重新生成
├── packages/
│   ├── dsh-plugin-shared/
│   │   ├── package.json
│   │   ├── tsdown-base.ts
│   │   ├── src/client/contracts/slot-names.ts     # 删 SETTINGS_PLUGIN_ITEM_SLOT
│   │   ├── src/client/contracts/settings-slot.ts  # 删除
│   │   ├── src/client/index.ts                    # 删对应导出
│   │   └── tests/client/contracts/{slot-names.spec.ts, client-entry.spec.ts}
│   ├── dsh-cost-panel/
│   │   ├── package.json
│   │   ├── src/client/{index.ts, components/panels/register.ts, components/settings/register.ts}
│   │   ├── src/client/contracts/slot-contract.ts  # 删除
│   │   └── tests/client/components/{settings/route-panel.spec.tsx, settings/settings.spec.tsx, panels/sidebar-strip-panel.spec.tsx}
│   ├── dsh-figma-mcp/
│   │   ├── package.json
│   │   └── src/client/{index.ts, i18n/index.ts}
│   ├── dsh-git-worktree/
│   │   ├── package.json
│   │   └── src/client/contracts/slot-contract.ts  # 删除
│   ├── dsh-open-design-mcp/
│   │   ├── package.json
│   │   ├── src/client/index.ts
│   │   ├── src/host/behaviors/probe.ts
│   │   └── tests/host/behaviors/probe.spec.ts
│   ├── dsh-open-in-editor/
│   │   ├── package.json
│   │   ├── src/client/index.ts
│   │   ├── src/client/components/menu/register.ts
│   │   ├── src/client/contracts/slot-contract.ts  # 删除
│   │   └── tests/client-index.spec.ts / tests/client/behaviors/session-path.spec.ts
│   ├── dsh-prompt-hub/
│   │   └── package.json                           # 仅清单与 inject 清理
│   ├── dsh-session-notification/
│   │   ├── package.json
│   │   ├── src/client/index.ts
│   │   ├── src/client/contracts/slot-contract.ts  # 删除
│   │   └── tests/{index.spec.ts, client-inject.spec.ts}
│   └── dsh-ui-plus/
│       ├── package.json
│       ├── src/client/{index.ts, behaviors/styles.ts}
│       └── tests/{smoke.spec.ts, client/behaviors/styles.spec.ts}
├── scripts/base/install/shared.mjs                # REPO_ROOT 修正
└── README.md / README.en.md
    packages/*/README.md / README.en.md
    docs/limits/{open-design-mcp,figma-mcp,open-in-editor,plugin-shared,cost-panel,ui-plus}.md
    docs/projects/internal-contracts/{open-design-mcp,plugin-shared,session-notification}.md
```

### Component to File Mapping

| 组件 | 文件 |
| --- | --- |
| CompatBaseline | `.nvmrc`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`packages/*/package.json`（9 个包） |
| ClientRuntimeSurface | 9 个 `package.json` 的 `dsh.client.inject`；47 个含 `JSX.Element` 的 `src/**` 与 `tests/**` 文件；14 个引用 `dsh-client-runtime/client` 的 `src/**` / `tests/**` 文件；全部 `declare module '@deepseek-ai/dsh-client-ui-slots'` 与类型导入文件；`packages/dsh-plugin-shared/src/client/contracts/{slot-names.ts,settings-slot.ts}`、`packages/dsh-plugin-shared/src/client/index.ts` 及其测试；4 个待删 `src/client/contracts/slot-contract.ts`（cost-panel / git-worktree / open-in-editor / session-notification）；`packages/dsh-plugin-shared/tsdown-base.ts`；`packages/dsh-open-in-editor/src/client/components/menu/register.ts` 及对应测试 |
| ProbeAdapter | `packages/dsh-open-design-mcp/src/host/behaviors/probe.ts`、`packages/dsh-open-design-mcp/tests/host/behaviors/probe.spec.ts` |
| EditorConfigReader | `packages/dsh-open-in-editor/src/client/index.ts`、`packages/dsh-open-in-editor/src/client/components/menu/register.ts`、`packages/dsh-open-in-editor/tests/client/behaviors/session-path.spec.ts`、`packages/dsh-open-in-editor/tests/client-index.spec.ts` |
| VerificationHarness | `scripts/base/install/shared.mjs`、`packages/dsh-cost-panel/tests/client/components/settings/route-panel.spec.tsx`、`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`；9 个包的 `typecheck` / `test` / `build` 脚本与 `pnpm check:all` / `pnpm smoke` |
| DocsSync | 根 `README.md` / `README.en.md`；9 个包的 `README.md` / `README.en.md`；`docs/limits/{open-design-mcp,figma-mcp,open-in-editor,plugin-shared,cost-panel,ui-plus}.md`；`docs/projects/internal-contracts/{open-design-mcp,plugin-shared,session-notification}.md` |

### New Files

无新增生产源码文件。删除 5 个死槽位文件：

- `packages/dsh-cost-panel/src/client/contracts/slot-contract.ts`
- `packages/dsh-git-worktree/src/client/contracts/slot-contract.ts`
- `packages/dsh-open-in-editor/src/client/contracts/slot-contract.ts`
- `packages/dsh-session-notification/src/client/contracts/slot-contract.ts`
- `packages/dsh-plugin-shared/src/client/contracts/settings-slot.ts`

### Modified Files

- `.nvmrc` — 改为 `24.22.3`。
- `pnpm-workspace.yaml` — `overrides['@deepseek-ai/schemastery']` 改为 `~3.20.0`；清理旧 `minimumReleaseAgeExclude` 条目并按安装实际拦截结果更新为 0.3.0-rc.1 所需条目；保留既有安全 overrides 与 `allowBuilds`。
- `pnpm-lock.yaml` — 重新安装生成。
- 9 个 `packages/*/package.json` — 更新 `engines.node`、8 个插件包顶层 `engines.dsh`、宿主 / cordis / schemastery / React 依赖与 peer 区间；移除 `dsh-client-runtime`（依赖、peer、inject）与 `dsh-client-ui-settings-plugins`（inject）；补测试缺失的 `@deepseek-ai/dsh-error` devDependency（预演涉及的 4 个包，按实测报错收窄）；按类型增强需要补 `@deepseek-ai/dsh-client-ui-renderer`、`@deepseek-ai/dsh-api-session-controller` 等到相应包的 `devDependencies`（钉 `0.3.0-rc.1`）；不修改包版本号。
- `packages/dsh-plugin-shared/tsdown-base.ts` — `PLATFORM_MODULES` 对齐 0.3.0-rc.1 宿主共享模块表（含 `zod`、`@tanstack/react-virtual`、`@deepseek-ai/dsh-client-store`、`@deepseek-ai/dsh-client-ui-dockkit` 等），删除 `RUNTIME_EXEMPTION`，`CLIENT_EXTERNALS` 直接取平台表，更新顶部核验注释。
- 47 个含 `JSX.Element` 的 `packages/*/src/**`、`packages/*/tests/**` 文件 — 每个文件追加 `import type { JSX } from 'react'`，保留 `JSX.Element` 写法；不手动改 `lib/` 生成物。
- 引用 `@deepseek-ai/dsh-client-runtime/client` 的 14 个文件（含测试） — `ClientContext` 改为 `import type { Context } from '@deepseek-ai/cordis'` 与 `Context` 注解；`SessionSummary` / `SessionListState` 改从 `@deepseek-ai/dsh-api-session-controller/client`；`SettingsScopeSnapshot` 改 `ConfigFormSnapshot`（来自 `@deepseek-ai/dsh-client-ui-settings/client`）；各文件按实际访问的服务保留或新增宿主 augmentation 的 `import type {}`（`ctx.slots` → `ui-renderer/client`，`ctx.locale` → `locale/client`，`ctx.configForms` → `ui-settings/client`，`ctx.sessions` → `api-session-controller/client`，`ctx.uiWorkspace` → `ui-workspace/client`，`ctx.workspaces` → `api-workspace-controller/client`，`ctx.contextMenus` → `ui-context-menu/client`，`ctx.conversation` / `uiConversation` → `ui-conversation/client`）。
- 所有 `import type ... from '@deepseek-ai/dsh-client-ui-slots'` 与本地 `declare module '@deepseek-ai/dsh-client-ui-slots'` 改为 `@deepseek-ai/dsh-client-ui-slots/client`；`ui-primitives` 运行时值导入保持包根不变；本地 `sidebar.footer.action` 槽镜像改投 `/client` 后保留。
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`settings-slot.ts`、`src/client/index.ts`、`packages/dsh-plugin-shared/tests/client/contracts/{slot-names.spec.ts,client-entry.spec.ts}` — 删除 `SETTINGS_PLUGIN_ITEM_SLOT`、`SettingsPluginItemOwnerProps` 与相关镜像 / 断言，更新槽名计数与导出断言。
- 4 个 `packages/{dsh-cost-panel,dsh-git-worktree,dsh-open-in-editor,dsh-session-notification}/src/client/contracts/slot-contract.ts` — 删除；同步清理 `dsh-session-notification/tests/client-inject.spec.ts` 对 `SETTINGS_PLUGIN_ITEM_SLOT` 的断言及相关注释。
- `packages/dsh-open-design-mcp/src/host/behaviors/probe.ts` 与 `tests/host/behaviors/probe.spec.ts` — 默认探测从已移除的 `probeServer` 导入改为 `ctx.get('mcpClientHost')` + `host.probe(config, options)`；`toProbeConfig` 补 `toolLoading: 'eager'` 与 `catalogDescriptionMaxLength: 160`；保留 `deps.probeServer` 注入；补服务缺席与服务可用两条默认路径测试。
- `packages/dsh-open-in-editor/src/client/{index.ts, components/menu/register.ts}` 及 `tests/client/behaviors/session-path.spec.ts` — 配置读取改用 `ctx.get('configForms')` 与 `ConfigFormSnapshot`（删除不兼容强转与旧类型名）；会话列表改用 `ctx.get('sessions')` 与新 `SessionListState`；`signature` 处显式标注回调参数类型；保持 fail-open 早退顺序。
- `packages/dsh-cost-panel/tests/client/components/settings/{route-panel.spec.tsx, settings.spec.tsx}` — 按已复现根因修复（均为测试面，不改组件）：R10 在 `setCostPanelStore(store)` 与 `render` 之前先 `await store.reload()` 预热 store 到 `ready`；W8 从 `@testing-library/react` 引入 `act`，把 1960 ms 与 60 ms 的 `vi.advanceTimersByTimeAsync` 推进放进 `await act(async () => { ... })`（首段 0 ms 可一并包裹）。
- `scripts/base/install/shared.mjs` — `REPO_ROOT` 由 `'../..'` 改为 `'../../..'` 并更新注释，使 `pnpm smoke` 正确找到仓库根的 `packages/`。
- 文档：根 `README.md` / `README.en.md` 与 9 个包 `README.md` / `README.en.md` 的 Node / dsh 前置区间；`docs/limits/open-design-mcp.md`（版本区间与 `mcpClientHost` 探测口径）、`docs/limits/figma-mcp.md`（`dsh-tools` 区间）、`docs/limits/open-in-editor.md`（删除 `settings.plugin.item` 类型座位描述）、`docs/limits/plugin-shared.md`（槽名常量表删除 `SETTINGS_PLUGIN_ITEM_SLOT`）、`docs/limits/cost-panel.md`（`ui-settings-plugins/PluginCard.module.css` 旧来源改写为历史/自持说明）、`docs/limits/ui-plus.md`（`dsh-client-runtime` 相关现行描述收口）；`docs/projects/internal-contracts/{open-design-mcp,plugin-shared,session-notification}.md` 同步现行契约描述。不改历史版本记录与 CHANGELOG。

## System Flows

### 流程 F1：open-design-mcp 连接测试的默认探测路径

```mermaid
sequenceDiagram
    participant UI as Web UI
    participant Route as OpenDesignRoute
    participant Probe as ProbeBehavior
    participant Context as CordisContext
    participant Host as McpClientHost
    UI->>Route: 点击测试连接
    Route->>Probe: runProbe ctx server timeout
    alt 测试注入桩
        Probe->>Probe: deps.probeServer
    else 生产路径
        Probe->>Context: get mcpClientHost
        Context-->>Probe: McpClientHost 或 undefined
        alt 服务缺席
            Probe-->>Route: 结构化失败 connect
        else 服务可用
            Probe->>Host: probe config options
            Host-->>Probe: McpProbeResult
        end
    end
    Probe-->>Route: ProbeOutcome
```

- 关键决策：只在默认分支读取 `ctx.get('mcpClientHost')`；服务缺席时由 `runProbe` 的既有捕获转成 `{ ok: false, stage: 'connect', ... }`，不向上抛未处理异常；`deps.probeServer` 注入路径保持不变，单测不依赖宿主服务。探测配置在新字段上使用上游默认值，保持“无注册副作用、日志不含 env 值、一次探测恰一条日志”的既有不变量。

### 流程 F2：升级验证顺序

```mermaid
flowchart TD
    Install[pnpm install] --> Typecheck[全仓类型检查]
    Typecheck --> Build[全仓构建]
    Build --> Tests[全包单测]
    Tests --> Gate[pnpm check all]
    Gate --> Smoke[真实 0.3.0-rc.1 启动冒烟]
    Smoke --> GUI[临时 DSH_HOME 真机 GUI 与连接测试]
```

- 关键决策：依赖安装后先跑类型检查与构建，再跑全包测试与门禁；冒烟与真机 GUI 放在最后并使用真实 0.3.0-rc.1 CLI。全量测试/门禁结果按仓库纪律落盘并在 review / validate / verify 三个环节复用同一份证据；单包测试过滤不生效，执行成本按全包计算。真机 GUI 必须覆盖配置页、侧栏、菜单、输入区浮层、通知与 open-design-mcp「测试连接」，并检查浏览器控制台无 React 19 报错。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
|------|------|------|------|------|
| 1.1 | 8 个插件包 `engines.dsh` 统一新区间 | CompatBaseline | `package.json` engines | — |
| 1.2 | 9 包 `engines.node` 与 `.nvmrc` | CompatBaseline | `package.json` engines、`.nvmrc` | — |
| 1.3 | 宿主 / React / cordis / schemastery 依赖声明 | CompatBaseline | 9 个 `package.json` 依赖与 peer | — |
| 1.4 | 锁文件解析与声明一致 | CompatBaseline | `pnpm-workspace.yaml`、`pnpm-lock.yaml` | — |
| 1.5 | 0.3.0-rc.1 宿主兼容校验通过 | CompatBaseline, VerificationHarness | `engines.dsh` + 真实 CLI 安装/启动 | F2 |
| 2.1 | React 19 类型检查通过 | ClientRuntimeSurface | `import type { JSX } from 'react'`、`Context` 类型入口 | — |
| 2.2 | 客户端加载与渲染无 React 19 报错 | ClientRuntimeSurface, VerificationHarness | 客户端构建 + 真机 GUI 检查 | F2 |
| 2.3 | 不使用 React 19 已移除 API 与类型 | ClientRuntimeSurface | 源码扫描 + 类型检查 | — |
| 3.1 | `package.json` 不残留已删客户端包 | CompatBaseline | 依赖、peer、`dsh.client.inject` | — |
| 3.2 | 源码 / 测试 / 构建配置不引用已删包 | ClientRuntimeSurface | 源码导入、`tsdown-base.ts` 外部表 | — |
| 3.3 | 客户端类型来自 0.3.0-rc.1 公开包 | ClientRuntimeSurface | `Context` + 宿主 augmentation、`ConfigFormSnapshot`、`SessionSummary` / `SessionListState` | — |
| 3.4 | 配置页仍在 `plugins.bundle.config`，无旧槽位座位 | ClientRuntimeSurface | `ConfigSlotContext` 注册面、删除 `settings.plugin.item` 常量与镜像 | — |
| 3.5 | `dsh.client.inject` 与实际平台包、值导入一致 | CompatBaseline, ClientRuntimeSurface | 9 个 `package.json` + `R-PKG-INJECT-CLIENT` | — |
| 4.1 | open-design-mcp 探测可用且不依赖移除导出 | ProbeAdapter | `probeViaClientHost`、`toProbeConfig` | F1 |
| 4.2 | 探测失败 / 超时结构化且副作用受控 | ProbeAdapter | `runProbe` 捕获、`withDeadline`、单次日志 | F1 |
| 4.3 | open-in-editor 配置与菜单行为一致 | EditorConfigReader | `ConfigFormSnapshot`、`ctx.get('configForms')` | — |
| 4.4 | 可选服务缺席时 fail-open | EditorConfigReader | 可选 `configForms` 早退、默认字段成页 | — |
| 4.5 | 对外配置 / 命令 / 工具 / 槽位 / 文案语义不变 | CompatBaseline, ProbeAdapter, EditorConfigReader, VerificationHarness | 既有测试与行为不变量 | — |
| 5.1 | `pnpm check:all` 全绿 | VerificationHarness | 9 项门禁 | F2 |
| 5.2 | 全部单测通过含 2 个 cost-panel 失败用例 | VerificationHarness | `route-panel.spec.tsx`、`settings.spec.tsx` | F2 |
| 5.3 | 全仓构建成功且平台模块外置 | ClientRuntimeSurface, VerificationHarness | `tsdown-base.ts`、构建产物 | F2 |
| 5.4 | `pnpm smoke` 正确定位并以 0.3.0-rc.1 启动 | VerificationHarness | `scripts/base/install/shared.mjs`、`pnpm smoke` | F2 |
| 5.5 | 真实宿主 GUI 逐面可操作且无 React 报错 | VerificationHarness | 临时 `DSH_HOME` profile 人工验证 | F2 |
| 5.6 | 真机探测与 open-in-editor 验证 | ProbeAdapter, EditorConfigReader, VerificationHarness | 真机「测试连接」、配置读取与菜单入口 | F1, F2 |
| 6.1 | 中英文 README 基线同步 | DocsSync | 根与 9 包 README | — |
| 6.2 | limits 相关事实与实现一致 | DocsSync | `docs/limits/*.md` | — |
| 6.3 | 文档不残留已删包 / 旧槽位现行描述 | DocsSync | README、limits、内部契约文档 | — |
| 7.1 | 无版本号 / changeset / 发布改动 | CompatBaseline | 交付 diff 范围 | — |
| 7.2 | 规则面文件未被修改 | CompatBaseline | 交付 diff 范围 | — |
| 7.3 | 既有 spec 产物未被改写 | CompatBaseline | 交付 diff 范围 | — |
| 7.4 | 无 0.2.2 兼容分支或双测试矩阵 | CompatBaseline, ProbeAdapter | 单基线、单一探测路径 | F1 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
|------|----------|------|----------|----------|------|
| CompatBaseline | manifests / toolchain | 统一 9 包引擎、依赖与锁文件，守住交付边界 | 1.1–1.5, 3.1, 3.5, 4.5, 7.1–7.4 | pnpm workspace（P0）、宿主 0.3.0-rc.1 包（P0）、Node 24.22.3（P0） | State |
| ClientRuntimeSurface | client / types | React 19 类型、`Context` 与槽位类型迁移、旧包与死槽位清理、构建平台表 | 2.1–2.3, 3.2–3.5, 4.5, 5.3 | `@deepseek-ai/cordis`（P0）、宿主 augmentation 包（P0）、`dsh-client-ui-slots/client`（P0）、shared 槽常量（P1） | State |
| ProbeAdapter | host / behavior | 在 0.3.0-rc.1 宿主上以 `mcpClientHost` 完成有界探测并保持既有结果语义 | 4.1, 4.2, 4.5, 5.6, 7.4 | `McpClientHost`（P0）、`Config` 新必填字段（P0）、Cordis `ctx.get`（P0） | Service |
| EditorConfigReader | client / config | 用现行配置快照类型读取编辑器设置并保持可选服务 fail-open | 4.3–4.5, 5.6 | `ConfigFormSnapshot`（P0）、`ConfigForms`（P0）、`ISessions`（P1） | Service |
| VerificationHarness | scripts / tests | 修 `pnpm smoke` 定位与 cost-panel 失败用例，完成真实宿主验证 | 1.5, 2.2, 4.5, 5.1–5.6 | Node 24.22.3（P0）、真实 0.3.0-rc.1 CLI（P0）、临时 `DSH_HOME`（P0） | State |
| DocsSync | docs | 让 README、limits 与内部契约描述与新基线一致 | 4.5, 6.1–6.3 | 现行实现事实（P1） | State |

### Compatibility / CompatBaseline

| 字段 | 细节 |
|------|------|
| Intent | 统一 9 包兼容声明与依赖解析，并约束交付文件范围 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 3.1, 3.5, 4.5, 7.1, 7.2, 7.3, 7.4 |

**Responsibilities & Constraints**

- 8 个插件包顶层 `engines.dsh` 统一 `>=0.3.0-rc.1 <0.4.0`；共享包保持不声明 `engines.dsh`；9 包 `engines.node` 为 `^24.22.3 || >=26.13.1`；`.nvmrc` 为 `24.22.3`。
- 宿主包 devDependencies 钉 `0.3.0-rc.1`；peerDependencies 中宿主包为 `>=0.3.0-rc.1 <0.4.0`；`@deepseek-ai/cordis` 为 `~4.2.0`；`@deepseek-ai/schemastery` 为 `~3.20.0`；`react` / `react-dom` peer/dev 为 `^19.3.1`；`@types/react` / `@types/react-dom` 为 `~19.3`。
- 删除 `@deepseek-ai/dsh-client-runtime` 与 `@deepseek-ai/dsh-client-ui-settings-plugins` 全部引用；补 `@deepseek-ai/dsh-error` 等测试实际需要的 devDependency；包版本号与 `private`、发布字段不变。
- workspace overrides 保持 schemastery 单一版本；`minimumReleaseAgeExclude` 只保留安装实际需要的新版本条目。
- 不修改规则面文件与旧 spec 产物；不新增 changeset 或发布命令。

**Dependencies**

- 入向：无。
- 出向：9 个包 `package.json`、`.nvmrc`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`。
- 外部：pnpm 11.x 与宿主 0.3.0-rc.1 包版本（P0）。

**Contracts**：State。

**Implementation Notes**

- 集成：先改 manifest，再跑 `pnpm install` 生成锁文件；若 pnpm minimumReleaseAge 拦截新 rc 包，按实际拦截清单补豁免条目并重新安装，不删除既有安全 overrides。
- 校验：`R-PKG-ENGINES-DSH` 校验全仓一致；`R-PKG-ENGINES-NODE` 校验 engines.node 与 `.nvmrc`；`pnpm check:all` 与包级 `typecheck` 验证。
- 风险：旧 `engines.dsh` 上界在宿主 `includePrerelease` 下会放行 rc.1，不能以安装成功替代类型与运行验证。

### Client / ClientRuntimeSurface

| 字段 | 细节 |
|------|------|
| Intent | 完成 React 19 类型与客户端服务类型入口迁移、槽位模块迁移、旧包与死槽位清理、构建平台表对齐 |
| Requirements | 2.1, 2.2, 2.3, 3.2, 3.3, 3.4, 3.5, 4.5, 5.3 |

**Responsibilities & Constraints**

- 47 个文件、153 处 `JSX.Element` 只增补 `import type { JSX } from 'react'`；不修改 `lib/` 生成物。
- `ClientContext` 迁移到 `@deepseek-ai/cordis` 的 `Context`；每个文件按实际服务访问保留或新增对应的 `import type {}`，使 `Context` 通过宿主包声明合并得到服务类型。旧服务符号与新来源映射：

  | 旧符号 / 模块 | 0.3.0-rc.1 来源 |
  | --- | --- |
  | `ClientContext`（`@deepseek-ai/dsh-client-runtime/client`） | `Context`（`@deepseek-ai/cordis`） + 服务包 augmentation |
  | `SettingsScopeSnapshot<T>` | `ConfigFormSnapshot<T>`（`@deepseek-ai/dsh-client-ui-settings/client`） |
  | `SessionSummary` / `SessionListState` | 同名类型（`@deepseek-ai/dsh-api-session-controller/client`） |
  | `ctx.slots` | `@deepseek-ai/dsh-client-ui-renderer/client` |
  | `ctx.configForms` | `@deepseek-ai/dsh-client-ui-settings/client` |
  | `ctx.locale` | `@deepseek-ai/dsh-client-locale/client` |
  | `ctx.sessions` | `@deepseek-ai/dsh-api-session-controller/client` |
  | `ctx.workspaces` | `@deepseek-ai/dsh-api-workspace-controller/client` |
  | `ctx.uiWorkspace` | `@deepseek-ai/dsh-client-ui-workspace/client` |
  | `ctx.contextMenus` | `@deepseek-ai/dsh-client-ui-context-menu/client` |
  | `ctx.conversation` / `ctx.uiConversation` | `@deepseek-ai/dsh-client-ui-conversation/client` |

- 槽位类型模块名从 `@deepseek-ai/dsh-client-ui-slots` 改为 `@deepseek-ai/dsh-client-ui-slots/client`；本地 `declare module`、`LocaleNamespaceMap` / `SlotMap` 增强与所有相关 `import type` 同批改；`@deepseek-ai/dsh-client-ui-primitives` 运行时值导入保留包根，`tsdown-base.ts` 的 externals 保留根名。
- 删除 `settings.plugin.item` 的共享常量 / 类型导出、4 个本地类型座位文件与相关测试断言；`sidebar.footer.action` 本地镜像改投 `/client` 后保留（与宿主 owner 形状 `{ wide: boolean }` 一致）。
- `packages/dsh-plugin-shared/tsdown-base.ts` 的 `PLATFORM_MODULES` 对齐宿主 0.3.0-rc.1 共享模块表并删除 `RUNTIME_EXEMPTION`；纯度门仍禁止非平台模块值导入。
- `ConfigSlotContext` 等共享结构适配面保持不变。已在 TypeScript 5.7.2 + `@deepseek-ai/cordis@4.2.0` + ui-renderer / ui-settings / ui-slots `0.3.0-rc.1` 类型声明下用独立类型探针确认：加载 renderer / settings 增强后的 `Context` 可直接赋值给 `ConfigSlotContext`，无需桥接对象或强转。
- 新增宿主类型 / 测试 devDependencies（钉 `0.3.0-rc.1`，仅 `devDependencies`）：`@deepseek-ai/dsh-client-ui-renderer` → cost-panel、figma-mcp、open-design-mcp、open-in-editor、ui-plus；`@deepseek-ai/dsh-api-session-controller` → session-notification、open-in-editor；`@deepseek-ai/dsh-client-locale` 与 `@deepseek-ai/dsh-client-ui-settings` → ui-plus（既有包已声明的不重复）；`@deepseek-ai/dsh-error` → cost-panel、figma-mcp、git-worktree、open-in-editor（测试依赖，若全量测试实际报错面不同则按报错收窄或补齐）。

**Dependencies**

- 入向：CompatBaseline 的依赖版本（P0）、shared 槽位常量表（P1）。
- 出向：47 个 JSX 文件、14 个运行时引用文件、`ui-slots` 模块增强文件、4 个待删镜像文件、shared 槽位文件与 `tsdown-base.ts`。
- 外部：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-client-ui-renderer`、`@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-api-session-controller` 等宿主类型（P0）。

**Contracts**：State。

**Implementation Notes**

- 集成：先清依赖与槽位模块名，再以 `pnpm -r typecheck` 逐个消除错误；`ui-slots/client` 与根模块的增强必须在同一模块名下；确保没有值导入从新 `/client` 路径进入 bundle。
- 校验：全仓 `typecheck` 无 React 19 JSX 错误；`grep` 确认无 `dsh-client-runtime`、`ui-settings-plugins`、`settings.plugin.item` 在源码 / 测试 / 清单中的有效引用；`pnpm -r build` 通过。
- 风险：不给 `ConfigSlotContext` 增加宿主类型耦合或适配层；直接赋值由类型探针与全仓 `typecheck` 双重验证，若后续宿主版本变化导致不兼容，按 Revalidation Triggers 重新设计。

### Host / ProbeAdapter

| 字段 | 细节 |
|------|------|
| Intent | 在 0.3.0-rc.1 宿主上通过 `mcpClientHost` 完成有界连接探测，并保持失败分级与副作用约束 |
| Requirements | 4.1, 4.2, 4.5, 5.6, 7.4 |

**Responsibilities & Constraints**

- 默认探测路径从 `@deepseek-ai/dsh-mcp-client` 的已移除 `probeServer` 导出改为宿主服务 `ctx.get('mcpClientHost')` 的 `probe(config, { timeoutMs, signal })`；不保留 0.2.2 探测路径。
- `toProbeConfig` 返回的新 `Config` 补齐必填字段：`toolLoading: 'eager'`、`catalogDescriptionMaxLength: 160`（与上游 0.3.0-rc.1 默认值一致），其余字段语义不变。
- 保留 `ProbeDeps.probeServer` 注入契约供单测替换；`runProbe` 的超时、清理宽限、单条日志、异常转结构化失败、不触碰已注册连接与不泄露 `env` 值的不变量不变。

**Dependencies**

- 入向：`@deepseek-ai/cordis` 的 `Context`（P0）、`@deepseek-ai/dsh-mcp-client` 的 `McpClientHost` / `Config` / `McpProbeOptions` / `McpProbeResult`（P0）。
- 出向：`runProbe`、`toProbeConfig`、`toOutcome` 与测试。
- 外部：宿主 `mcpManager` 插件注册的 `mcpClientHost` 服务（P0）。

**Contracts**：Service。

##### Service Interface

```typescript
type ProbeServer = (
  ctx: Context,
  config: McpClientConfig,
  options: McpProbeOptions,
) => Promise<McpProbeResult>

async function probeViaClientHost(
  ctx: Context,
  config: McpClientConfig,
  options: McpProbeOptions,
): Promise<McpProbeResult> {
  const host = ctx.get('mcpClientHost')
  if (host === undefined) throw new Error('mcpClientHost service is unavailable')
  return host.probe(config, options)
}

function toProbeConfig(server: ParsedServer, timeoutMs: number): McpClientConfig
```

- 前置条件：调用方已解析出 `server` 配置；`timeoutMs` 为正数。
- 后置条件：返回 `McpProbeResult` 或抛出错误，由 `runProbe` 统一转为 `ProbeOutcome`；一次 `runProbe` 只写一条日志。
- 不变量：超时与清理上限不变；探测不注册、不修改已注册连接；日志不包含 `env` 取值；`mcpClientHost` 缺席时返回失败而非未处理异常。

**Implementation Notes**

- 集成：`ctx.get('mcpClientHost')` 通过 `@deepseek-ai/dsh-mcp-client` 的模块增强获得类型，不使用 `as` 强转；`runProbe` 的 `try/catch` 已捕获默认实现的缺失错误，无需新增分支。
- 校验：单测保留既有桩覆盖，并补两条默认路径测试（服务缺席 → 结构化失败；服务可用 → 传入 `probe` 与配置默认值）；真机 GUI 点一次「测试连接」。
- 风险：真实 profile 中 `mcp-manager` 是否总在探测时提供 `mcpClientHost` 需真机确认；缺席时按既有失败面处理。

### Client / EditorConfigReader

| 字段 | 细节 |
|------|------|
| Intent | 用 0.3.0-rc.1 配置快照类型读取 open-in-editor 设置并保持可选服务 fail-open |
| Requirements | 4.3, 4.4, 4.5, 5.6 |

**Responsibilities & Constraints**

- `SettingsScopeSnapshot<T>` 替换为 `ConfigFormSnapshot<T>`（`@deepseek-ai/dsh-client-ui-settings/client`）；`SettingsScopeRead` / `SettingsScopeLike` 类型签名同步更新。
- `apply` 中通过 `ctx.get('configForms')` 读取可选设置服务（带 `Context` 增强类型），替代原 `ctx as { configForms?: ... }` 的强转；`ctx.get('sessions')` 读取会话列表替代结构强转；缺失服务时保持原早退顺序与默认字段成页行为。
- 菜单、开关读取、服务提供与设置卡注册的既有语义与效果回收不变；`registerSettingsCard(ctx)` 继续在早退前执行。

**Dependencies**

- 入向：`@deepseek-ai/cordis` 的 `Context`（P0）、`@deepseek-ai/dsh-client-ui-settings/client` 的 `ConfigForm` / `ConfigFormSnapshot` / `ConfigForms`（P0）、`@deepseek-ai/dsh-api-session-controller/client` 的 `ISessions` / `SessionListState`（P1）、`@deepseek-ai/dsh-client-locale/client`（P1）。
- 出向：open-in-editor `apply`、菜单设置读取与相关测试。
- 外部：宿主可选的 `ui-settings` 服务（P0）。

**Contracts**：Service。

##### Service Interface

```typescript
type SettingsScopeRead<T> = {
  subscribe(listener: () => void): () => void
  getSnapshot(): ConfigFormSnapshot<T>
}

type SettingsScopeLike<T = SessionMenuSettingsView> = {
  getSnapshot(): ConfigFormSnapshot<T>
}
```

- 前置条件：`ctx` 为已通过宿主声明的客户端 `Context`；`configForms` 可能缺席。
- 后置条件：服务存在时读取与升级前一致的设置快照；服务缺席时返回默认值与「按默认值成页」行为。
- 不变量：设置读取不改变菜单开关语义；设置卡在早退前注册；`ctx.effect` 注册的清理顺序不变。

**Implementation Notes**

- 集成：`ConfigForms.get` 在服务存在时返回 `ConfigForm<T>`（非 `undefined`），可选性只由 `ctx.get('configForms')` 表达；不新增包装层。
- 校验：现有 register / readShowMenuItems / session-path 测试调整类型引用后通过；全仓 typecheck 通过；真机检查配置页与菜单入口。
- 风险：`ConfigFormSnapshot` 的 `value` 字段类型为 `T | undefined`，读取逻辑沿用现有可选访问，不改变默认值回落。

### Client / EditorConfigReader 之外的客户端测试适配

- `dsh-cost-panel` 的 `tests/client/components/settings/settings.spec.tsx` 与 `sidebar-strip-panel.spec.tsx`、`dsh-ui-plus` 的 `tests/smoke.spec.ts` 与 `tests/client/behaviors/styles.spec.ts` 中原 `ClientContext` 注解改为 `Context`（或对应结构面），保留 `as unknown as` 测试替身构造。
- `dsh-session-notification/src/client/index.ts` 的 `ClientContext, SessionSummary` 改为 `Context` 与 `@deepseek-ai/dsh-api-session-controller/client` 的 `SessionSummary`；`ctx.sessions` 依赖 `api-session-controller/client` 增强；`inject` 数组与清单同步。
- `dsh-ui-plus/src/client/index.ts` 将 `UiPlusClientServices` 强转改为 `ctx.get('locale')` / `ctx.get('configForms')`（补 locale/client、ui-settings/client 类型导入），`behaviors/styles.ts` 的上下文参数改为 `Context`。

### Verification / VerificationHarness

| 字段 | 细节 |
|------|------|
| Intent | 修 `pnpm smoke` 路径与 2 个 React 19 失败测试，并完成全套门禁与真实宿主验证 |
| Requirements | 1.5, 2.2, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6 |

**Responsibilities & Constraints**

- `scripts/base/install/shared.mjs`：`REPO_ROOT` 由 `'../..'` 改为 `'../../..'`，注释改为「本文件的上三级」；`PACKAGES_DIR` 随正确根目录指向仓库 `packages/`，让 `pnpm smoke` 以 `dsh` CLI 在临时 `DSH_HOME` 启动并检查零未激活条目。
- `dsh-cost-panel` 失败用例（均已在 React 19.3.1 复现环境定位并验证修法，均为测试面修复）：
  - `route-panel.spec.tsx` 的 R10：刷新信号到达后重读 `/route`，首次加载 1 次、轮询与手动刷新各 1 次，总调用应为 3。根因：测试新建的 store 未启动、`status` 为 `idle`，`store.reload()` 会先写 `loading` 再写 `ready` 两次快照；React 19 的 `act` 两次都触发 RoutePanel effect，使 `/route` 总调用变为 4。修法：在 `setCostPanelStore(store)` 与 `render` 之前先 `await store.reload()` 把 store 预热到 `ready`，此后 `reload()` 与 `refreshNow()` 各只写一次快照；复现环境该文件 20 个用例全绿、调用次数为 3。
  - `settings.spec.tsx` 的 W8：保存成功态「已更新」驻留 2 秒后回 idle。根因：假定时器推进未包在 `act` 中，React 19 下定时器回调里的 `setRowStatus('idle')` 未在断言前 flush，2020 ms 后「已更新」仍在。修法：从 `@testing-library/react` 引入 `act`，把 1960 ms 与 60 ms 的 `vi.advanceTimersByTimeAsync`（实现时可把首段 0 ms 一并包裹）放进 `await act(async () => { ... })`；复现环境该文件 71 个用例全绿，1960 ms 仍在、2020 ms 后清除。
- 门禁证据落盘：全量 `pnpm check:all`、`pnpm -r typecheck`、`pnpm -r test`、`pnpm -r build`、`pnpm smoke` 的输出按 ≤40 行 + 退出码落盘为 `task-back/verify-full.md` / `.log`，review / validate-impl / verify-completion 复用同一份证据。
- 真机 GUI 检查：临时 `DSH_HOME` + 0.3.0-rc.1 CLI 安装 8 个插件包，打开 Web GUI 检查配置页、侧栏、会话/工作区菜单、上下文菜单、输入区浮层、通知功能，控制台无 React 19 报错；点击 open-design-mcp「测试连接」并检查 open-in-editor 配置读取。探测前记录宿主是否提供 `mcpClientHost`；缺席时确认插件仍正常加载且「测试连接」返回结构化失败，并在验证记录中注明 `mcp-manager` 需启用。
- 执行前置（阻塞项，必须作为首批任务最先完成）：
  1. 本机安装并切换到 Node 24.22.3：`nvm install 24.22.3 && nvm use 24.22.3`，以 `node -v` 确认输出 `v24.22.3`（本机现有版本最高为 24.22.2）。
  2. 每个 worktree 首次执行 `pnpm install --frozen-lockfile`；依赖清单改完后重新 `pnpm install` 生成锁文件。
  3. 先修 `scripts/base/install/shared.mjs` 的 `REPO_ROOT`，再执行 `pnpm smoke`。
  不满足时记为环境阻断项，不跳过验收，也不降级到旧 Node。

**Dependencies**

- 入向：CompatBaseline、ClientRuntimeSurface、ProbeAdapter、EditorConfigReader 的改动（P0）、真实 0.3.0-rc.1 CLI（P0）、Node 24.22.3（P0）、9 个包安装后的依赖（P0）。
- 出向：验证证据文件与最终交付结论。

**Contracts**：State。

**Implementation Notes**

- 集成：先按执行前置安装切换 Node 24.22.3 并修 `scripts/base/install/shared.mjs`，随后应用两个已复现的测试面修复，再按 F2 顺序跑全套命令；出现新的失败再按根因处理，不改断言放过问题。
- 校验：`pnpm check:all` 返回 0；`pnpm smoke` 输出 8 个条目入 roster、零未激活条目、HTTP 可达；真机检查逐面记录。
- 风险：单包测试不可过滤，成本按全包；全量测试 / 门禁在同一 feature 生命周期只跑一次并复用证据，重跑仅限代码改动后。

### Docs / DocsSync

| 字段 | 细节 |
|------|------|
| Intent | 让 README、limits 与内部契约反映 0.3.0-rc.1 基线，且不留新旧矛盾口径 |
| Requirements | 4.5, 6.1, 6.2, 6.3 |

**Responsibilities & Constraints**

- 根 README 与 9 个包 README（中英）：Node 前置改为 `24.22.3` / `^24.22.3 || >=26.13.1`，dsh CLI 区间改为 `>=0.3.0-rc.1 <0.4.0`；同步任何仍写旧区间的安装说明。
- `docs/limits/open-design-mcp.md` 更新版本区间与 `mcpClientHost` 探测口径；`docs/limits/figma-mcp.md` 更新 `dsh-tools` peer 区间；`docs/limits/open-in-editor.md` 删除「`settings.plugin.item` 类型座位」现行描述；`docs/limits/plugin-shared.md` 从槽名常量表与说明删除 `SETTINGS_PLUGIN_ITEM_SLOT`；`docs/limits/cost-panel.md` 把 `ui-settings-plugins/PluginCard.module.css` 的来源改写成历史 / 自持说明；`docs/limits/ui-plus.md` 收口 `dsh-client-runtime` 相关描述；`docs/projects/internal-contracts/{open-design-mcp,plugin-shared,session-notification}.md` 同步现行实现事实。
- 只改描述现行事实的段落；保留历史版本记录、CHANGELOG 与旧 spec 产物；不触碰规则面文件。

**Dependencies**

- 入向：实现后的实际代码与配置事实（P1）。
- 出向：文档文件集合。
- 外部：无。

**Contracts**：State。

**Implementation Notes**

- 集成：在代码与配置收口后统一扫旧串（旧 Node / 旧 dsh 区间 / 已删包 / 旧槽位）定点改写；中英文成对同步。
- 校验：对根与包 README 做成对结构检查；`grep` 确认无将已删包 / 旧槽位描述为现行能力的条目；`pnpm check:docs` 通过。
- 风险：limits 中历史性表述与新事实并存时，以「当前事实唯一」为准改写，不留双口径。

## Error Handling

### Error Strategy

- **探测失败**：`runProbe` 捕获 `mcpClientHost` 缺席、配置拼装错误与上游探测拒绝，统一返回结构化 `ProbeOutcome`（`ok: false`，`stage` 按上游或 `connect`，`timedOut` 按耗时比较）；不向调用方抛未处理异常；迟到拒绝被 `pending.catch(() => undefined)` 吞掉；仍保证一次探测一条日志。
- **可选服务缺席**：`open-in-editor` 在 `configForms` 缺席时保持早退与默认字段成页；`ui-settings` 裁剪不影响服务提供与设置卡注册。`dsh-mcp-client` 的 `mcpClientHost` 缺席同样转结构化失败而非插件启动失败。
- **类型 / 构建失败**：`pnpm -r typecheck` 与 `pnpm -r build` 作为硬门禁；不使用 `skipLibCheck` 之外的手段绕过；React 19 类型错误只在源码修复，不改共享 tsconfig 的严格语义。
- **测试失败**：已复现并定位的 2 个 cost-panel 用例按测试面修法修复（R10 预热 store 到 `ready`；W8 用 `act` 包裹假定时器推进）；其他新失败按根因修对应责任面，不通过改窄断言或跳过用例过关。
- **环境故障**：Node 24.22.3 未安装导致命令不可执行时，记录为环境阻断并停下报告，不降级到旧 Node；`pnpm smoke` 在仓库根定位失败视为脚本缺陷，修 `REPO_ROOT` 后重试。

### Monitoring

- 探测行为保持既有 `logger.info` 单条摘要日志（不含 `env` 取值）；冒烟输出保留启动 URL 与零未激活条目检查；门禁结果落盘为验证证据供后续环节读取。

## Testing Strategy

### Default sections

- **单元测试**：
  1. `dsh-open-design-mcp` 现有探测桩测试保持通过，并新增默认路径两条：`ctx.get('mcpClientHost')` 返回 `undefined` → 结构化失败 `stage: 'connect'`；返回带 `probe` 的服务 → 传入显式配置（含 `toolLoading: 'eager'`、`catalogDescriptionMaxLength: 160`）并拿到既有结果分级。
  2. `dsh-open-in-editor` 的 `readShowMenuItems` / 菜单注册 / 设置卡相关测试在 `ConfigFormSnapshot` 类型下通过；服务缺席仍按默认值成页。
  3. `dsh-plugin-shared` 的槽名常量与客户端入口导出台账更新为删除 `SETTINGS_PLUGIN_ITEM_SLOT` 后的集合（12 条官方槽名），断言与导出列表一致。
  4. `dsh-cost-panel` 的 R10 与 W8 用例按已复现根因修复后通过（R10 预热 store 后总调用 3 次；W8 1960 ms 仍在、2020 ms 后清除）。
- **类型与静态检查**：
  1. `pnpm -r typecheck` 全绿：验证 React 19 JSX 导入、`Context` 服务声明合并、`/client` 槽位模块与现行类型来源。
  2. `grep` 静态扫描：源码 / 测试 / 包清单无 `dsh-client-runtime`、`ui-settings-plugins`、`settings.plugin.item` 的有效引用；`tsdown-base.ts` 不含旧 runtime 豁免。
- **构建与门禁**：
  1. `pnpm -r build` 全绿；检查客户端 bundle 仍以外部 require 引用平台模块（React、cordis、ui-primitives）。
  2. `pnpm check:all` 9 项全绿；`pnpm smoke` 在真实 0.3.0-rc.1 CLI 下启动临时 profile，8 个插件条目全部激活、零未激活条目、HTTP 可达。
- **集成 / E2E**：临时 `DSH_HOME` + 0.3.0-rc.1 Web profile 人工检查（对应 2.2、4.1、4.3、4.4、5.5、5.6）：八个插件的配置页、侧栏面板、会话/工作区与上下文菜单、输入区浮层、通知功能可操作；浏览器控制台无 React 19 报错；open-design-mcp「测试连接」返回与升级前语义一致的结果；open-in-editor 配置读取与菜单入口正常。
- **性能 / 负载**：不适用（不改变探测预算、渲染路径或并发模型）；安全面保持既有不变量（探测日志不泄露 `env` 值、无新增外部网络权限）。

## Open Questions / Risks

- **R1：真实 profile 的 `mcpClientHost` 可用性** — `open-design-mcp` 仅 `inject = ['webServer']`，探测通过 `ctx.get('mcpClientHost')` 惰性读取；若 `mcp-manager` 未启用或服务缺席，插件仍正常加载并返回结构化失败；真机验证时记录服务存在性并确认默认 profile 下「测试连接」可用。
- **R2：本机 / CI 的 Node 24.22.3 获取** — 本机现有版本最高为 24.22.2；按执行前置安装切换，若 CI 或本机无法提供则按环境阻断报告，不改回旧 Node 验证。
- **R3：limits / 内部契约中的历史表述** — 只改写描述现行事实的条目；对 `ui-settings-plugins/PluginCard.module.css` 等历史来源改为历史/自持说明，避免把已删包当作现行依赖。

## Supporting References

- 宿主调研与预演记录：`research.md`（同目录，含差距分析与设计阶段调研补充）。
- 宿主 0.3.0-rc.1 公开类型依据：`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/dsh-mcp-client@0.3.0-rc.1`、`@deepseek-ai/dsh-client-ui-settings@0.3.0-rc.1`、`@deepseek-ai/dsh-api-session-controller@0.3.0-rc.1`、`@deepseek-ai/dsh-client-ui-renderer@0.3.0-rc.1`、`@deepseek-ai/dsh-client-ui-slots@0.3.0-rc.1` 的 `lib/types` 声明。
- 本仓规范：`docs/项目结构.md`、`docs/standards/README.md`、`pnpm-workspace.yaml`、根 `package.json` 脚本与 `scripts/base/install/shared.mjs`。
