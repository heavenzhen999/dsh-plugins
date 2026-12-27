# Brief: 20261026-spec-standard-config-base

## Problem

同一个编译开关要在 10 个包里各改一次：`tsconfig.json` 逐字复制、`tsdown.config.ts` 与 `vitest.config.ts` 各留一份。改一处口径（例如新增 `verbatimModuleSyntax`）就要改十处，漏一处不报错只漂移。同时全仓格式没有基线，`fmt:check` 当前对 418 个不一致 / 567 个检查报差异，导致任何后续改动都无法从 diff 里看清语义变化。

## Current State

- `packages/*/tsconfig.json`：10 份自包含写法，compilerOptions 逐字相同（注释略有差异），无一份 `extends`。
- `packages/*/tsdown.config.ts`：10 份（共享库包无此文件）；`packages/*/vitest.config.ts`：10 份。
- 仓库根无 `tsconfig.base.json`、无共享工厂。
- `pnpm check:repo` 的 `config` 段：`R-1-CM-RT-3` 11 处、`R-1-CM-RT-4` 9 处、`R-1-CM-RT-5` 10 处。
- `pnpm fmt:check` 报 418 个不一致 / 567 个检查（两个数不是一回事，别混成一个）。

## Desired Outcome

- 仓库根存在 `tsconfig.base.json`，每个包 `tsconfig.json` 只写 `extends` + 包内差异（`rootDir` / `outDir` / `include` / `types`）。
- 每个包的 `tsdown.config.ts` 与 `vitest.config.ts` 只调用共享工厂并传该包的差异参数。
- 全仓 `pnpm fmt:check` 零差异；此后任何提交的 diff 只反映语义改动。
- `pnpm -r typecheck && pnpm -r test && pnpm -r build` 与改动前等价（产物内容不变，只换配置来源）。

## Approach

先抽 `tsconfig.base.json`（合并现有 compilerOptions，含 `verbatimModuleSyntax` / `moduleResolution: bundler` / `allowImportingTsExtensions` 等），逐包把 `tsconfig.json` 改成 `extends`；再比对 10 份 `tsdown.config.ts` 与 `vitest.config.ts` 的实际差异，把差异收敛成工厂参数（入口、externals、CSS 处理、测试环境 `node` / `jsdom`），各包配置只留参数；最后一次性 `oxfmt --write` 落地格式化，单独提交。

## Scope

- **In**：根 `tsconfig.base.json`；`scripts/lib/tsdown.base.ts` 与 `scripts/lib/vitest.base.ts`；10 个包的三个配置文件改造；全仓格式化。
- **Out**：不改 `verbatimModuleSyntax` 等开关的**取值**（只搬位置）；不改 `tsdown`/`vitest` 版本；不改包产物形态（`main`/`exports`/`files` 不动）。

## Boundary Candidates

- 编译开关的单一真源（根 base）与包内差异（`rootDir` 等）的分界。
- 构建配置的差异参数面（每个包传什么）与工厂实现的分界。
- 格式化的提交边界（一次全仓 vs 分目录）。

## Out of Boundary

- 不新增或删除编译开关——开关集的变更属于条款变更，走规范流程。
- 不重构任何 `src/**` 代码（本 spec 只动配置文件与格式）。
- 不动 `.oxlintrc.json` 的规则集。

## Upstream / Downstream

- **Upstream**：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-3` / `RT-4` / `RT-5` / `RT-6` / `RT-15` 是判据来源。
- **Downstream**：`spec-standard-structure` 及之后四个 spec 的文件改动都建立在本次格式化基线上。

## Existing Spec Touchpoints

- **Extends**：无（首个 spec）。
- **Adjacent**：`spec-standard-structure` 会移动文件，必须在格式化落地之后，否则格式化 diff 会与搬文件混在一起。

## Constraints

- `tsdown` 0.22.2、`vitest` 4.x 的配置 API 以现有 package.json 版本为准，不升级。
- `pnpm-workspace.yaml` 的 `autoInstallPeers: false` 与 `overrides` 不动。
- 产物等价性验证：改动前后各跑一次 `pnpm -r build`，比对 `packages/*/lib/` 的文件清单与大小量级（内容哈希会因格式化变化，不要求逐字节相同）。
