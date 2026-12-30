---
STATUS: DONE
TASK: 1.2
RC: test=1 typecheck=0
EVIDENCE: task-back/impl-1.2.log, task-back/impl-1.2-red.log
---

# 任务 1.2 评审回执

本轮为复核：上一轮以「TDD 红态无落盘证据」驳回（该版本未提交，本文件已按其结论改写为复核版），实现者已补落 `task-back/impl-1.2-red.log` 并更新 `task-back/impl-1.2.md`。本轮重新核验该证据与恢复后的代码状态。

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.2
- MECHANICAL_RESULTS:
  - Tests: PASS（红态证据 `task-back/impl-1.2-red.log`（19:19:36）：36 文件 / 653 用例，`Tests 12 failed | 641 passed`、`Test Files 1 failed | 35 passed`、末行 `[ELIFECYCLE] Test failed` 即 RC=1；12 条失败全部落在 `tests/host/behaviors/config.spec.ts`，逐条对应四键默认值、`volatile` 标记、偏好数组 round-trip、元素默认值、非法值拒收等他键新断言，无跑偏到无关文件。绿态证据 `task-back/impl-1.2.log`（19:19）：35 文件 / 650 通过，3 条红点在 `open-in-editor-fields.spec.ts`，判据为「配置面 4 键 vs 字段表 2 项」，属 2.1 / 3.3 承接面。本次复核独立补跑 `pnpm exec vitest run tests/host/behaviors/config.spec.ts --maxWorkers=1` RC=0（15/15）、`pnpm -C packages/dsh-open-in-editor typecheck` RC=0。）
  - TBD/TODO grep: CLEAN（`git diff` 新增行 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（`git diff` 新增行无 api key / secret / token / password / 私钥字面量）
  - Static checks: PASS（typecheck RC=0；上一轮 `pnpm check:repo` RC=0，6 项；无新增运行时依赖、无 type-only 当值使用）
  - Boundary: WITHIN（6 文件，`git diff --stat` 复核后仍为 `6 files changed, 100 insertions(+), 17 deletions(-)`，逐文件行数与上一轮评审时一致；`tasks.md`、`src/client/**` 零改动，无新提交）
  - Boundary audit: CLEAN（临时回退只发生在四个实现文件且已逐字节恢复：`git stash list` 为空、`git status --porcelain` 文件集与评审时相同、四条新增 schema/默认值行在位；`config.spec.ts` 15/15 绿）
  - RED phase: VERIFIED（`task-back/impl-1.2-red.log`；失败集与新断言一一对应，失败文件唯一，且该红态下 `open-in-editor-fields.spec.ts` 反而通过——恰证明随后的 3 条红点由本票扩键引起）
- FINDINGS:
  1. （上一轮阻塞项已闭环）红态证据落盘且与验收标准相关：12 条失败均为本票新增的四键 / 数组元素 / 旧键断言，非环境或无关用例失败；回执 `impl-1.2.md:19` 已把 RED 行改写为指向该文件并写明构造方式（临时回退四个实现文件到 HEAD、保留新测试）。
  2. （FYI）该红态属「事后复现」而非原始先写后写的时序证据：文件 mtime 晚于绿态日志（19:19:36 对 19:19 一轮），因此它证明的是「新测试非空架子、删掉实现即红」，不证明最初的编写次序。机械检查要的就是前者，本项不构成阻塞；后续任务若需时序证据，应在实现前先跑一次并即刻落盘。
  3. （通过）恢复后的实现与上一轮评审内容一致：`CONFIG_DEFAULTS` 四键（`showCopyDirectory: true` / `editorPreferences: [] as readonly EditorPreference[]`）、`ConfigValues` 与 `Config` 的 `Volatile<readonly EditorPreference[]>`、宿主 schema 四键全 `.volatile()`、元素 `id` 默认空串 / `visible` 默认 `true`，逐行与 `design.md`「ConfigSchemaAndDefaults」Contracts 对齐，需求 2.4 / 3.1 / 4.1 / 4.2 / 4.5 在配置真源层均有落点（4.5 的读取侧 fail-open 由 1.4 承接）。
  4. （通过，上一轮已核）`.default([...CONFIG_DEFAULTS.editorPreferences])` 属 schemastery `array<X>` / `default(T)` 只接受可变数组的类型约束所致，代码就地注明理由，单一真源不变量未破；实测默认数组被冻结且每次解析返回新实例（`sameRef=false`、`push` 抛 `object is not extensible`），无跨实例共享可变默认值的污染面。
  5. （建议，非阻塞，沿用上一轮）`tests/host/behaviors/config.spec.ts` 自带本地 `interface EditorPreference`，建议改 `import type` 共享类型，使类型面漂移被测试捕获。
  6. （建议，非阻塞，沿用上一轮）「可由宿主设置服务接受写入」目前由 schema 解析 round-trip 代理，建议在 3.2 保存桥测试中锁一次真实 `mutate` 写入（同一 revision、失败不部分落库）。
  7. （提示承接方）本票后 `CONFIG_DEFAULTS` 为 4 键而 `FIELDS` 只会是 3 条布尔行（`editorPreferences` 由表格承载），`open-in-editor-fields.spec.ts` 的「字段数 = 配置项数」「字段名逐字一致」「默认值表同源」三条判据需在 3.3 一并改写，不得只加行不改判据。
- REMEDIATION: 无
- SUMMARY: 红态证据已补齐且失败集与本票新断言一一对应，恢复后的四键值面、`EditorPreference` 与 volatile schema 与 design / 需求逐行一致，独立复跑类型检查与目标测试 RC=0，改动仍在 `ConfigSchemaAndDefaults` 边界内，评审通过。

## 证据路径
- 改动文件（`git diff --stat`，6 文件 +100/-17）：
  - `packages/dsh-open-in-editor/src/host/behaviors/config.ts`
  - `packages/dsh-open-in-editor/src/shared/config.ts`
  - `packages/dsh-open-in-editor/src/shared/types/config.ts`
  - `packages/dsh-open-in-editor/src/shared/types/index.ts`
  - `packages/dsh-open-in-editor/tests/host/behaviors/config.spec.ts`
  - `packages/dsh-open-in-editor/tests/host/behaviors/index.spec.ts`
- 验证证据：`task-back/impl-1.2-red.log`（RC=1，12 failed / 641 passed，单文件红）、`task-back/impl-1.2.log`（36 文件 / 653 用例 / 650 通过 / 3 红点）、`task-back/impl-1.2.md`；本次复核独立补跑 `vitest run tests/host/behaviors/config.spec.ts --maxWorkers=1` RC=0（15/15）、`typecheck` RC=0、`git diff --stat` 与 `git status --porcelain` 恢复一致性核对、`git stash list` 为空。
- 规格对照：`.kiro/specs/20261229-open-in-editor-menu-config/requirements.md`（2.4、3.1、4.1、4.2、4.5）、`design.md`（Boundary Commitments、ConfigSchemaAndDefaults、Data Models、Testing Strategy）、`tasks.md`（任务 1.2 与 2.1 / 3.3 文件面划分）
