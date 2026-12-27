STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: typecheck=2（12 个 error TS，全部落在 1.2/4.1/4.2/4.4 归属文件；view.ts 报错已清零，无新增）；vitest=1（types.spec.ts 10/10 绿；失败 40 例与上轮同批同数，未引入新类别）
EVIDENCE: /tmp/tc-1.1b.log · /tmp/test-1.1b.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 1.1
- TASK_BRIEF: `PANEL_PROVIDERS` 五键且两新键在末尾、既有三家相对顺序不变；`PROVIDER_LABELS` 补 `Command Code` / `Open Design` 原文品牌名（缺失回落键名）；`ProviderKind` 三类 + `PROVIDER_KINDS` 单一真源，两家取 `percent`；`PROVIDER_COLORS` 键类型放宽为 `Readonly<Partial<Record<PanelProviderId, string>>>` 且零色值新增、零行为改动；缺色登记落到 `docs/todo/`
- FILES_CHANGED: packages/dsh-cost-panel/src/shared/types.ts（上轮）、packages/dsh-cost-panel/tests/shared/types.spec.ts（上轮）、packages/dsh-cost-panel/src/client/components/panels/view.ts、docs/todo/20261114-cost-panel-rail-colors.md（本批新增）
- REQUIREMENTS_CHECKED: 1.2, 6.2
- DESIGN_CHECKED: 111-163（File Structure Plan）、257-268（Components and Interfaces）、435-456（通道类别常量）、469-514（Data Models）
- RED_PHASE_OUTPUT: 上轮已留证：`npx vitest run --maxWorkers=1` → `tests/shared/types.spec.ts (10 tests | 7 failed)`，`expected [ 'deepseek', 'opencode-go', 'openrouter' ] to deeply equal [ … , 'command-code', 'open-design' ]`、`PROVIDER_KINDS` 未定义（/tmp/red-1.1.log）。本批 view.ts 放宽键类型属编译面收口，RED 表现为 `pnpm typecheck` 中 `src/client/components/panels/view.ts(34,14): error TS2741`（上轮 /tmp/tc-1.1.log，13 条）
- TESTS_RUN: `pnpm typecheck` → RC=2，12 条 error TS；`npx vitest run --maxWorkers=1` → RC=1，`Tests 40 failed | 709 passed (749)`，`Test Files 10 failed | 17 passed (27)`；`✓ tests/shared/types.spec.ts (10 tests)`、`✓ tests/client/components/panels/panels.spec.tsx (77 tests)`、`✓ tests/client/components/panels/anchor.spec.ts (7 tests)`
- CONCERNS: ① 按裁决，typecheck 门为批次级——剩余 12 条错误逐文件归属：1.2 → `src/shared/config.ts`、`src/behaviors/config.ts`、`src/index.ts`、`src/client/components/settings/cost-panel-settings-card.tsx`、`tests/behaviors/{apply,cache,credential-chain,scheduler}.spec.ts`、`tests/routes/index.spec.ts`（共 9 条）；4.1 → `src/behaviors/balance/registry.ts`；4.2 → `src/behaviors/harness-providers.ts`；4.4 → `src/behaviors/pricing-table.ts`；无第五条归属、无 `panels/view.ts` 相关错误。② 全量 vitest 的 10 个失败文件（apply、balance/balance、cache、config、credential-chain、pricing-table、scaffold、scheduler、settings、routes/index）与上轮完全同集合同数量（40 例），成因一致为五键连带（配置夹具/行数断言），本批未新增失败类别。③ `PROVIDER_COLORS` 收回全键 `Record` 的条件已写入 todo 条目，待设计标准补色值后回填。④ 未提交：提交由控制器在批次收口统一做
- EVIDENCE: `src/shared/types.ts:20`（union 五键）、`:22-28`（成员清单顺序）、`:39-45`（两家显示名）、`:59`（`ProviderKind` 三类）、`:67-73`（`PROVIDER_KINDS` 唯一真源，两家 `percent`）；`tests/shared/types.spec.ts` 十例三组钉成员位置/显示名/类别；`src/client/components/panels/view.ts:34-44`（`Readonly<Partial<Record<PanelProviderId, string>>>` + 缺色语义注释）；`docs/todo/20261114-cost-panel-rail-colors.md:10`（位置/标准值/现状/影响/建议一行五列）；日志 /tmp/tc-1.1b.log、/tmp/test-1.1b.log

## 变更摘要

1. `PROVIDER_COLORS` 键类型由 `Record<PanelProviderId, string>` 放宽为 `Readonly<Partial<Record<PanelProviderId, string>>>`，消除 `TS2741`（上轮 typecheck 13 → 本轮 12）。
2. 未新增任何色值字面量：表内仍是原有三个品牌色，两个新通道缺键。
3. 使用点 `balance-footer-card.tsx:323` 零改动——缺色时取值 `undefined`，`backgroundColor: undefined` 即不设底色；`tests/client/panels` 77+7 例全绿，证明行为零改动。
4. 放宽理由、色值唯一来源（`docs/standards/2-client-Figma设计稿.md`）与回填条件写进常量上方注释。
5. 新建 `docs/todo/20261114-cost-panel-rail-colors.md`，按 AGENTS.md 五字段登记：位置 = `view.ts` 的 `PROVIDER_COLORS`/rail 窄态入口圆标；标准值 = 待设计补两家品牌色；现状 = 两键缺色；影响 = 首家为新通道时 rail 圆标透明；建议 = 设计补色后回填并收回全键 `Record`。
6. 未改 1.2/4.1/4.2/4.4 归属的任何文件，未改 `tasks.md`，未做任何 git 写操作。
