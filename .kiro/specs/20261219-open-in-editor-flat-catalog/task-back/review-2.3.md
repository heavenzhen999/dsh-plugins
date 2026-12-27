---
VERDICT: APPROVED
TASK: 2.3
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.3
- MECHANICAL_RESULTS:
  - Tests: PASS (`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=0，35 files / 615 tests；目标 `last-opened-store.spec.ts` 16 tests)
  - Typecheck: PASS (`pnpm -C packages/dsh-open-in-editor typecheck` RC=0)
  - Repo gate: PASS (`node scripts/check-repo.mjs` RC=0)
  - Format: PASS (`pnpm exec oxfmt --check packages/dsh-open-in-editor` RC=0)
  - Lint: PASS (`pnpm lint` RC=0)
  - TBD/TODO grep: CLEAN (0 matches)
  - Secrets grep: CLEAN (0 matches)
  - Static checks: PASS
  - Boundary: WITHIN（仅新增 `src/host/behaviors/last-opened-store.ts`、`tests/host/behaviors/last-opened-store.spec.ts` 与 `task-back/impl-2.3.md`；`git diff` 为空，未改 `tasks.md`、路由、组合根或其他模块）
  - Boundary audit: CLEAN
  - RED phase: VERIFIED（`task-back/impl-2.3.log`：`Cannot find module '../../../src/host/behaviors/last-opened-store.ts'`、`Test Files 1 failed (1)`、`Tests no tests`、`RC=1`）
- FINDINGS:
  1. [FYI] 领域声明与 design 一致：`open_in_editor` v1、单表 `state`、键 `current`、记录 `{ lastEditorId: string }`（`zod.string().min(1)`）及 `parseLastOpenedRecord`/`lastOpenedDomainSpec`；`StorageDomainFacility`/`LastOpenedStore`/`makeLastOpenedStore` 签名与 design 的 Service Interface 一致，依赖仅 `@deepseek-ai/dsh-storage-domain` 与既有 `zod`。
  2. [FYI] 行为核实：惰性打开并按 `opening` 共享；服务缺席、`storageDomain()` 抛错、open/get/put/close 失败均降级为 `null`/`false`/不抛且不写 `console.error`；打开失败不缓存永久失败、可重试；`close()` 幂等、等待未决打开、清空句柄并允许重开读回持久记录；所有方法无 reject 路径。
  3. [FYI] 测试为真实行为测试：内存夹具复刻领域校验与持久记录跨关闭保留，16 用例覆盖领域声明/记录校验、无记录读取、首次写入与覆盖写、并发共享打开与最后写入生效、服务缺席/取服务抛错/各类失败降级与重试、关闭幂等/等待未决打开/重开读取，且每个用例后断言 `console.error` 未被调用；移除实现或破坏行为即失败。
  4. [Suggestion] `tests/host/behaviors/last-opened-store.spec.ts` 的「空字符串写入返回 false 且不打开领域」用例结尾写入 `'vscode'` 后未 `close()`，仅在内存夹具中留下句柄；不影响其他用例或生产行为。
- REMEDIATION: 无（APPROVED）
- SUMMARY: 任务 2.3 的 `LastOpenedStore` 领域声明、惰性读写、失败降级、幂等关闭与单测完整落在边界内，验证命令全绿。
- EVIDENCE: task-back/review-2.3.md
