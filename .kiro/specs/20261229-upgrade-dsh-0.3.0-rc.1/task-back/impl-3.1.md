# impl-3.1 回执 — 对齐客户端构建的平台模块外置表

- 任务：3.1（自主模式实现者；未改 `tasks.md`、未建提交、未越界）
- 结果：READY_FOR_REVIEW
- 改动文件：`packages/dsh-plugin-shared/tsdown-base.ts`（唯一源码改动）
- 日志：`.kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-3.1.log`

## Task Brief（据 requirements 3.2 / 5.3 与 design 的 ClientRuntimeSurface、Modified Files）

- 验收标准：构建配置（`tsdown-base.ts`）的平台模块表与 0.3.0-rc.1 宿主共享模块清单逐项一致；构建配置不含旧 `@deepseek-ai/dsh-client-runtime` 外部条目与 `RUNTIME_EXEMPTION`；纯度门仍拒绝非平台 `@deepseek-ai/*` 值导入；`@deepseek-ai/dsh-client-ui-primitives` 仍以包根名外置；客户端产物以外部 `require(...)` 取平台模块、不内联 React。
- 完成定义：`PLATFORM_MODULES` 改为宿主 0.3.0-rc.1 的 11 项；`RUNTIME_EXEMPTION` 删除；`CLIENT_EXTERNALS` 直接取平台表。
- 设计约束：`CLIENT_EXTERNALS` 直接取平台表；纯度门规则形态不变；externals 保留 ui-primitives 根名（design「Modified Files」`tsdown-base.ts` 一条）。
- 验证方式：静态+功能检查脚本（node 直接 import 工厂函数）、隔离 `tsc`、`pnpm -C packages/dsh-plugin-shared typecheck`、单包 tsdown 构建并检查 `require` 清单。

## 权威清单出处（未凭设计示例臆造）

`npm pack @deepseek-ai/dsh-client-web@0.3.0-rc.1` → 包内 `src/platform.ts` 的 `PLATFORM_MODULES`
（该包是 0.3.0-rc.1 客户端 shell 的平台清单定义处，被 `src/index.ts` 导出）：

```
react, react/jsx-runtime, react-dom, react-dom/client, @deepseek-ai/cordis,
zod, @tanstack/react-virtual,
@deepseek-ai/dsh-client-store,
@deepseek-ai/dsh-client-ui-slots,
@deepseek-ai/dsh-client-ui-primitives,
@deepseek-ai/dsh-client-ui-dockkit
```

同文件 `PRELOADED_CLIENT_EXTERNALS = []`。旁证：`@deepseek-ai/dsh-client-runtime` 在 npm 只发布到
`0.1.1-rc.2`，0.3.0-rc.1 线已无该包 → 旧豁免必须删除。表中“等”项以该包导出的清单为准，不多不少。

## 实现要点

1. `PLATFORM_MODULES` 换成上列 11 项；注释改指 `@deepseek-ai/dsh-client-web@0.3.0-rc.1` 导出的
   `PLATFORM_MODULES`（不写仓内路径），并按宿主原文归类：`@deepseek-ai/cordis`、`zod` 与 client-store 由
   shell 种子提供，React / React DOM / TanStack Virtual 由 immediately 行 `@deepseek-ai/dsh-client-ui-react`
   的 bundle 提供，ui-slots / ui-primitives / ui-dockkit 是带 `immediately: true` 的动态客户端包。
2. 删除 `RUNTIME_EXEMPTION` 常量与注释；`CLIENT_EXTERNALS: readonly string[] = PLATFORM_MODULES`。
3. 纯度门实现未动：仍按 `@deepseek-ai/` 前缀 + `CLIENT_EXTERNALS` 白名单抛错；`alwaysBundle` 仍只内联
   冻结表外的包。文件头 JSDoc 里“平台种子表、runtime 豁免”改为“平台模块表”。

## 本轮修正（第 1 轮评审 REMEDIATION）

1. `tsdown-base.ts` 平台表注释原写裸仓内路径形态 `src/platform.ts`，命中 R-DOCS-COMMENT-REFERENCES
   （`pnpm check:all` 第 1 步 oxlint）；改为指向 `@deepseek-ai/dsh-client-web@0.3.0-rc.1` 包导出的
   `PLATFORM_MODULES`，不再出现任何文件路径写法。
2. 同段原把 `@deepseek-ai/cordis` 并在“带 `immediately: true` 的动态客户端包”里，与宿主原文不符
   （宿主把 cordis / zod / client-store 列为 shell 种子）；已按宿主实际归类重写，并明确 React 家族与
   TanStack Virtual 来自 `dsh-client-ui-react` 的 immediately 行 bundle。
3. 复跑 `pnpm exec oxlint packages/dsh-plugin-shared/tsdown-base.ts` → RC=0，0 warnings / 0 errors；
   平台表检查仍 14/14 PASS（RC=0）。

## 验证证据

- RED（改前，同一检查脚本）：5 项 FAIL —— 平台表多处不一致、含 `dsh-client-runtime`、旧运行时值导入
  **被放行**、`dockkit` / `client-store` 未登记。RC=1。
- GREEN（改后）：14 项全 PASS（表逐项一致、无旧字符串、旧运行时值导入抛错、新平台模块放行、ui-primitives
  根名外置、`alwaysBundle('react') === undefined`、node 半区 cordis 外置）。RC=0。
- 注释规则门（第 1 轮整改后）：`pnpm exec oxlint packages/dsh-plugin-shared/tsdown-base.ts` → RC=0，
  `Found 0 warnings and 0 errors.`（140 rules）。
- 隔离类型检查：`tsc --noEmit ... tsdown-base.ts` RC=0 无输出。
- 构建产物（`pnpm -C packages/dsh-prompt-hub exec tsdown`，RC=0）：`lib/client.js` 中
  `require("react")` / `require("react-dom")` / `require("react-dom/client")` /
  `require("react/jsx-runtime")` / `require("@deepseek-ai/dsh-client-ui-primitives")`，无 React 内联特征；
  产物头保持 `window.__ModuleLoader__.load({ id: ..., factory: (require) => {`。构建后已删除 `lib/`。

## CONCERNS

- `pnpm -C packages/dsh-plugin-shared typecheck` 当前红：33 × `TS2503 Cannot find namespace 'JSX'`，全部落在
  `src/client/**/*.tsx`、`tests/**` 与 `tests/stubs/ui-primitives.ts`，属需求 2.x / 任务 3.2 的 React 19 全局
  JSX 迁移面；本次改的文件零诊断（隔离 tsc 通过），不能归因于本任务。
- 需求 3.2 的“无旧运行时引用”在全仓范围尚未满足：其余包源码仍有 `import type ... from
  '@deepseek-ai/dsh-client-runtime/client'`（任务 4.x 承接）；本任务只负责构建配置侧，且这些是类型导入，
  经类型擦除后不进纯度门，构建不受影响。
- 仓库内没有针对 `tsdown-base.ts` 的既有共享测试，故未新增/更新测试文件（避免越界新建测试面）；
  验证由临时脚本与单包构建承担，脚本路径与输出已记入日志。
