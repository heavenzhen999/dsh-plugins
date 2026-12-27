# Brief: 20261026-spec-standard-structure

## Problem

目录形态有三类偏差，都会让「按名字找文件」失效：深层 `index.ts` 充当聚合导出（调用方看不出真正实现在哪）、`src/` 根除了两个入口常量外还堆了业务模块（无法判断哪个是入口）、测试文件留在 `tests/` 根却只 import 一个半区（目录结构不再反映覆盖率分布）。

## Current State

- `pnpm check:repo` 报 `R-1-CM-NAME-5`（barrel）2 处：`packages/dsh-cost-panel/src/host/balance/index.ts`、`packages/dsh-cost-panel/src/host/usage/index.ts`。
- `R-1-CM-RT-14`（`src/` 根只许 `index.ts` 与 `version.ts`）2 处：`packages/dsh-figma-mcp/src/skill.ts`、`packages/dsh-figma-mcp/src/skill-contract.ts`。
- `R-2-CM-DEP-2` 1 处：`packages/dsh-open-in-editor` 缺 `src/version.ts`（版本常量目前在 `src/client/plugin-meta.ts`）。
- `R-1-CM-TEST-8`：多个 spec 留在 `tests/` 根但只 import 单一半区（`check-repo` 的 `tests` 段可逐个点名）。

## Desired Outcome

- 深层 `index.ts` 不再作为聚合入口：调用方直接 import 具体文件，或该目录整体不再需要 barrel。
- `figma-mcp` 的 `src/` 根只剩 `index.ts` 与 `version.ts`，技能相关模块迁入合适半区。
- `open-in-editor` 有 `src/version.ts`，`DEP-2` 的五处 lockstep 点位齐全。
- `tests/` 根的 spec 只剩「跨两半区」或「零半区导入」两类。

## Approach

按目录逐个裁决而不是批量脚本搬移：先读每个 barrel 的调用点，判断是「删 barrel 改引用」还是「保留但下沉到具体文件名」；`figma-mcp` 的两个文件先判定它们属于 host 侧装配还是跨半区契约，再落位；`open-in-editor` 的版本常量从 `plugin-meta.ts` 迁出并在测试里重指；测试则按 `R-1-CM-TEST-7` 的四条规则重算应落目录后下沉。

## Scope

- **In**：上述 4 类偏差的修复，含调用点改写与测试文件移动。
- **Out**：不做 `src/client/` 二级目录的重新划分（`settings/` `panels/` `components/` 等落点表已在 `R-2-CM-PKG-3`，本次不动）；不改文件名（改名属另一类）。

## Boundary Candidates

- 「删 barrel 还是保留下沉」的逐目录裁决点。
- `figma-mcp` 两个根文件的半区归属判定。
- 版本常量从 client 半区迁到 `src/` 根后的 lockstep 关联面（`package.json` / README / `docs/limits/` / 版本测试）。

## Out of Boundary

- 不动 `历史计划归档` 与 `docs/limits/**` 的内容（只改版本 blockquote 的值）。
- 不做 `src/client/` 二级目录的合并或重命名。
- 不补 `R-1-CM-RT-12`（产物落 `lib/`）的判定器——已落地部分不涉及。

## Upstream / Downstream

- **Upstream**：`R-1-CM-NAME-5`、`R-1-CM-NAME-6`、`R-1-CM-RT-14`、`R-1-CM-TEST-1/7/8`、`R-2-CM-PKG-2`、`R-2-CM-DEP-2`。
- **Downstream**：`spec-standard-comments` 与 `spec-standard-types` 依赖本次后的文件路径稳定。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`spec-standard-config-base`（必须先完成，否则搬文件与格式化 diff 混杂）。

## Constraints

- 搬移文件用 `git mv` 保留历史；搬移后必须 `pnpm -r typecheck` 全绿（断链的权威判据）。
- `open-in-editor` 的版本 lockstep 点位数在 `docs/limits/open-in-editor.md` 有登记，改前先核对该清单（历史记录里的行号可能已漂移，以实际操作位置为准）。
