STATUS: READY_FOR_REVIEW
TASK: 5.2
RC: 0（`pnpm fmt:check` RC=0（576 files 全合规）；`node scripts/check-repo.mjs` RC=0（含 R-2-CM-DEP-2 五处 lockstep）；`cd packages/dsh-cost-panel && npx vitest run --maxWorkers=1` RC=0（30 files / 857 tests））
EVIDENCE: /tmp/test-5.2b.log · /tmp/repo-5.2b.log · /tmp/fmtchk-5.2.log · /tmp/fmt-5.2.log · /tmp/test-5.2.log · /tmp/check-repo-5.2.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 5.2
- TASK_BRIEF: 五处版本点位同值递增（`package.json` version、`src/version.ts` 常量、`tests/version.spec.ts` 断言、包 README 抬头、`docs/limits/cost-panel.md` 抬头）由 0.6.0 → 0.7.0；运行时依赖清单逐项不变；版本断言通过、`check:repo` 零违规、`pnpm fmt:check` RC=0；除版本号、两处抬头与表格列宽重排外不改任何内容
- FILES_CHANGED: packages/dsh-cost-panel/package.json、packages/dsh-cost-panel/src/version.ts、packages/dsh-cost-panel/tests/version.spec.ts、packages/dsh-cost-panel/README.md、docs/limits/cost-panel.md
- REQUIREMENTS_CHECKED: 7.2, 7.4
- DESIGN_CHECKED: Components and Interfaces → 交付面清单（design.md:「版本五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md:3`、`docs/limits/cost-panel.md:3`）」）；Requirement Traceability 表 7.4 行（「版本 lockstep 与 README 表述 | 版本五处 + `README.md`」）
- RED_PHASE_OUTPUT: 不适用（纯版本号 lockstep 任务，无行为变更；版本断言是既有测试的既有约束，非新增行为）。改动前基线：`rg -n '0\.6\.0' packages/dsh-cost-panel README.md docs/limits/cost-panel.md` 命中 5 个 lockstep 位 + 2 属历史沿革
- TESTS_RUN: ①`pnpm exec oxfmt packages/dsh-cost-panel/README.md` → FMT_RC=0，1 file（M1 整改，见 /tmp/fmt-5.2.log）②`pnpm fmt:check` → RC=0，「All matched files use the correct format.」（576 files，/tmp/fmtchk-5.2.log）③`node scripts/check-repo.mjs` → RC=0，「check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））」（/tmp/repo-5.2b.log）④`npx vitest run --maxWorkers=1` → RC=0，`Test Files 30 passed (30)`、`Tests 857 passed (857)`（/tmp/test-5.2b.log:42/43）⑤`git diff packages/dsh-cost-panel/package.json` = 单行 `"version"` 0.6.0 → 0.7.0，`rg '^[+-].*(dependencies|@)'` 对该 diff 零命中
- CONCERNS: ①版本号选 0.7.0 的依据除「0.x 新增功能抬 minor」（史例 0.3.0/0.4.0/0.5.0 均按 feat 抬 minor）外，还有强证据：5.1 已落盘文档正文多处按 `v0.7.0` 记口径（README:63/66/70/87/95/101/107/188/193、docs/limits:20/22/29/30/31），只有抬头还停在 v0.6.0——本次即把抬头对齐正文既有口径。②M1 整改只跑 `oxfmt` 于 `packages/dsh-cost-panel/README.md` 一个路径，未波及任何其它文件：`git status --porcelain` 的改动集合与整改前完全一致（仍为 tasks.md〔开工前已 M〕、docs/limits/cost-panel.md、README.md、package.json、src/version.ts、version.spec.ts 六项 + 4 个 task-back 新文件），故无无关文件需回退。③格式化只重排 `providers.*` 配置表（`git diff` 中 18 行表格为纯列宽 padding，字段名/类型/默认值/说明逐字未变）；表格外改动仅 5.1 正文 + 第 3 行版本抬头。④残留 `0.6.0` 仅 `tests/client/components/panels/panels.spec.tsx:805/1584` 两处 describe/it 标题「（v0.6.0）」——属卡片模板与浮层层级的历史沿革标注，非当前版本展示位，按派发口径保留。⑤根 `README.md` 无该包版本举例（仅索引行与画卡插件包名列举），未动。⑥未做任何 git 写操作（无 add/commit/checkout/reset），未改 tasks.md，未动源码逻辑，未改版本取值，未新增第三方依赖。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 无
- MISSING: 无
- EVIDENCE: packages/dsh-cost-panel/package.json:3（`"version": "0.7.0"`，唯一真源）；packages/dsh-cost-panel/src/version.ts:13（`definePluginVersion(PLUGIN_NAME, '0.7.0')`）；packages/dsh-cost-panel/tests/version.spec.ts:27（`toBe('0.7.0')` 字面量回归）；packages/dsh-cost-panel/README.md:3（`> 当前版本：**v0.7.0**`）；docs/limits/cost-panel.md:3（`> 对应当前版本：**v0.7.0**`）；依赖清单对比位 packages/dsh-cost-panel/package.json:38-71（dependencies 仅 `@deepseek-ai/schemastery`，devDependencies 19 项、peerDependencies 3 项，全部零增删）；fmt 日志 /tmp/fmt-5.2.log、/tmp/fmtchk-5.2.log

## 变更摘要

1. `packages/dsh-cost-panel/package.json:3`：`"version": "0.6.0"` → `"0.7.0"`（唯一真源）。
2. `packages/dsh-cost-panel/src/version.ts:13`：`definePluginVersion(PLUGIN_NAME, '0.7.0')`。
3. `packages/dsh-cost-panel/tests/version.spec.ts:27`：字面量回归断言改为 `toBe('0.7.0')`，另有 `assertVersionMatchesPackageJson` 与 `toBe(pkg.version)` 双保险未动。
4. `packages/dsh-cost-panel/README.md:3`：`> 当前版本：**v0.7.0**`；另经 `oxfmt` 重排 `providers.*` 配置表 18 行列宽 padding（字段名/类型/默认值/说明一字未改）。
5. `docs/limits/cost-panel.md:3`：`> 对应当前版本：**v0.7.0**`。
6. 依赖清单零增删（`git diff` 无任何依赖行变动）；无源码逻辑、无测试行为、无 tasks.md 改动；未新增第三方包。
7. 残留 `0.6.0` 只在 `tests/client/components/panels/panels.spec.tsx` 两处历史沿革标注，按口径保留。
