# Brief: 20261103-spec-config-face-split

## Problem

`20261101-spec-src-faces` 的任务 3.1 按需求 12 把 host 侧 `z.object(...)` 并入各包 `src/shared/config.ts`，使该文件同时承担两个互斥角色：既是浏览器会打包的值面（`CONFIG_DEFAULTS` / `resolveBool` / `ENTRY_ID` / `PLUGIN_SHORT` / `BRIDGE_*`），又是需要 `@deepseek-ai/schemastery` 的 schema 面。`dsh-figma-mcp` 两包的 `src/client/**` 以值引用它，client bundle 出现到 `@deepseek-ai/schemastery` 的运行期边，被 client bundle purity 门禁判红（任务 6.8 用「值面下沉 `src/shared/defaults.ts`」应急，留下第二份值面文件与一个只在打包期才触发的判据漏洞）。

## Current State

- 9 个插件包（`dsh-plugin-shared` 不是插件包、无 `Config`）的 `src/shared/config.ts` 均含 `import z from '@deepseek-ai/schemastery'` 与 `Config` / `z.object(...)`，同时承载值面常量与 `defaultConfig`（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-session-notification` 有 `defaultConfig`，其余按需）。
- 2 个包已拆出 `src/shared/defaults.ts`：`dsh-figma-mcp`（`ENTRY_ID` / `PACKAGE_NAME` / `PLUGIN_SHORT` / `ConfigValues` / `CONFIG_DEFAULTS` / `BRIDGE_*`）；`shared/config.ts` 用 `export * from './defaults.ts'` 转出，client 值引用指向 `defaults.ts`。
- `dsh-session-notification` 的 client 三处（`client/index.ts`、`client/behaviors/engine.ts`、`client/behaviors/custom-audio.ts`）对 `shared/config.ts` 只有 `import type`（类型擦除，不产生运行期边，故 build 绿）。
- 9 包 `src/index.ts` 已是「从 `./shared/config.ts` 原样再导出 `Config`」形态，`Config` 只经模块根暴露。
- `scripts/check-repo.mjs` 的 `config` 段（`checkConfig()`）只判 `RT-3` / `RT-4` / `RT-5`（`tsconfig` / `tsdown` / `vitest` 单一真源），**没有任何 `CFG` 判定**；`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行状态是「待补 `cfg` 段 / 待落地」。
- `docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1` 标题与条款要求「schema 落 `src/shared/config.ts`」，违规示例明确写「schema 落在 `src/behaviors/config.ts` 等进程侧面目录」；文件头的判定方式口径写 `scripts/check-config.mjs`（该文件不存在）。
- `docs/standards/2-common-插件包骨架.md` 的 `R-2-CM-PKG-1` 把「配置面（`Config` schema、值导入 `@deepseek-ai/schemastery`）」列为 `shared/` 三类内容之一，并在判定方式里写明「`@deepseek-ai/schemastery` 是配置面允许的 schema 依赖，不在此列」。
- `scripts/check-repo.mjs` 的 `R-1-CM-TYPE-6` 面隔离只认 `client` 与四个 Node 面目录；`faceOf('shared')` 返回 `undefined` → 浏览器侧引用 `shared/**` 放行。改后 schema 落 `behaviors/`，浏览器侧误引即直接报 `TYPE-6`。
- `CLIENT_EXTERNALS`（`scripts/lib/tsdown.base.ts`）= `PLATFORM_MODULES` + runtime 豁免，`@deepseek-ai/schemastery` 不在表内；`purityPlugin` 对表外 `@deepseek-ai/*` 值导入在构建期 throw。

## Desired Outcome

- `src/behaviors/config.ts` 承载 `Config` 接口、`Config` schema、`defaultConfig` 与进程侧专属常量；`src/shared/config.ts` 只留浏览器可安全引用的值面（`ConfigValues` / `CONFIG_DEFAULTS` / `resolveBool` / 标识常量 / `BRIDGE_*`），零 `schemastery` 依赖。
- 3 包的 `src/shared/defaults.ts` 并入 `src/shared/config.ts` 后删除，client 值引用改回 `shared/config.ts`，全仓只剩一份值面真源。
- 9 包 `src/index.ts` 的 `export { Config }` 指向 `./behaviors/config.ts`；`src/` 下 `z.object(` 只在 `behaviors/config.ts` 出现一次。
- `R-1-HS-CFG-1` 与 `R-2-CM-PKG-1` 就地改写为「schema 落进程侧、shared 只放值面」，并把判据落到 `check-repo.mjs` 的 `config` 段；负例两条可复验。
- `20261101-spec-src-faces` 的需求 12、任务 3.1、任务 6.8 就地改写为方向变更后的口径，不留新旧并存。
- 十包 `test` / `typecheck`、9 包 `build` 全绿；client 面零 `schemastery`、零 `behaviors/config.ts` 引用；九项门禁全绿。

## Approach

先改判据（条款 + `check-repo.mjs` 的 `config` 段 + 负例实测），再用判据驱动 9 包搬迁：schema 与 `defaultConfig` 迁 `behaviors/config.ts`，值面收拢回 `shared/config.ts`，删除 `defaults.ts`，改 `src/index.ts` 再导出与 client 引用点，最后跑验收与文档同步。判据先行保证搬迁期不会把「引用 `shared/config.ts` 的合法值导入」重新引回浏览器 bundle。

## Scope

- **In**：9 包配置面拆分、3 包 `defaults.ts` 合并删除、`src/index.ts` 再导出改指、条款 `R-1-HS-CFG-1` / `R-2-CM-PKG-1` 改写、`2-common-插件包骨架` 的 `shared/` 三类改写、`check-repo.mjs` 的 `config` 段新增 `CFG` 判定与两条负例、`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行落地、`20261101-spec-src-faces` 需求 12 与任务 3.1 / 6.8 的就地改写、`docs/todo/20261026-规范落地差距.md` 的裁决条目追加反转结论。

## Out of Boundary

- 不改 `CLIENT_EXTERNALS` / `PLATFORM_MODULES` / `purityPlugin`（`scripts/lib/tsdown.base.ts`）。
- 不在 client 侧复写常量或默认值。
- 不改业务语义、运行期行为、配置键集与默认值取值。
- 不补 `ROUTE` / `VIEW` / `DEGRADE` / `SURFACE` 等其余待落地门禁段。

## Upstream / Downstream

- **Upstream**：`20261101-spec-src-faces`（已完成；本 spec 部分推翻其 3.1 / 6.8 的方向）、`20261101-spec-gate-faces`（`check-repo.mjs` 分段结构）。
- **Downstream**：无。本 spec 完成后配置面进入稳定态：schema 在 `behaviors/`、值面在 `shared/`。

## Constraints

- 搬移一律 `git mv` 保留历史；`defaults.ts` 的内容合并属删除文件，用 `git rm`。
- `pnpm -C packages/<pkg> test -- <name>` 过滤不生效，恒跑全包。
- 验收命令输出 ≤40 行且必须带退出码；门禁全文落盘只回退出码与尾部。
- 同一验证命令在本 feature 生命周期内只跑一次全量，结果落盘为 `验证证据：<路径> ｜ RC=<n> ｜ 失败清单=<...>`。
