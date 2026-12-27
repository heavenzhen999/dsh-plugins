---
VERDICT: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md, task-back/impl-2.3.log, task-back/impl-2.3-red.log, /tmp/rv23-tc.log, /tmp/rv23-test.log
---

## 变更事实（独立核实）

`git status --porcelain`：3 个未跟踪新文件（`packages/dsh-git-worktree/src/client/components/panels/manager-modal-state.ts`、`packages/dsh-git-worktree/tests/client/components/panels/manager-modal-state.spec.ts`、`task-back/impl-2.3.md`）；无已修改的跟踪文件、无暂存、无提交（HEAD `0f7359b0`）。`tasks.md` 未改动（任务 2.3 复选框仍为 `- [ ]`）。

改动面落在 `_Boundary:_ ManagerModalState` 内：新增文件仅状态源与其单测，`src/client/index.ts` 零改动（接线归 3.1，符合任务文本「无 DOM、无定时器、无网络」与任务 3.1 的依赖声明 `_Depends: 2.1, 2.3_`）。实现逐字对齐 `design.md` 的契约（`ManagerModalTarget` / `ManagerModalState` / `createManagerModalState()`，design.md:360-373）：`getSnapshot()` 关闭态返回同一个 `null`、打开态无变更时返回同一对象引用；`subscribe()` 返回退订闭包、退订后从 `Set` 移除；`open(path)` 写入 `{ path }` 后通知；`close()` 在已关闭时提前返回，零通知。

需求承载核实：3.5（关闭后再次打开不残留上次状态）由 `close()` 置 `null` + `open()` 重建目标覆盖，单测「关闭后再次打开携带新目标，不残留上次目标」与「同一路径重复打开保持可用目标」钉住；3.6（卸载不留监听）在本边界内的份额为「退订即摘除监听、状态源自身不持 DOM/定时器/观察器」，由「退订后不再收到通知」钉住，槽条目 disposer 与卸载回收归 3.1（`design.md` 追溯表 3.6 → PluginWiring）。

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.3
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑受影响单文件 `pnpm exec vitest run tests/client/components/panels/manager-modal-state.spec.ts --maxWorkers=1` → RC=0，1 file / 8 tests；包级全量证据 `task-back/impl-2.3.log`：46 files / 915 tests，`TEST_RC=0`，产生于最后一次源码改动之后，未重跑全量）
  - TBD/TODO grep: CLEAN（0 matches，两文件）
  - Secrets grep: CLEAN（0 matches）
  - Static checks: PASS（`pnpm -C packages/dsh-git-worktree typecheck` 独立复跑 RC=0；`oxlint --config .oxlintrc.json --deny-warnings` 与 `oxfmt --check` 对两文件 RC=0）
  - Boundary: WITHIN（仅 `src/client/components/panels/manager-modal-state.ts` 与其 `tests/client/components/panels/` 单测；`src/client/index.ts` 零改动）
  - Boundary audit: CLEAN（无跨边界协作、无隐藏依赖；状态源不接触 DOM/定时器/网络/宿主服务）
  - RED phase: VERIFIED（`task-back/impl-2.3-red.log`：仅测试文件时 `Cannot find module .../manager-modal-state.ts`，1 failed / 0 用例执行）
- FINDINGS:
  1. FYI：RED 证据形态为模块缺失导致的套件加载失败（0 条用例执行），而非行为断言失败。对全新模块而言这是 TDD 唯一可得的 RED 形态，不视为证据缺失；但它只证明「实现前测试不可能通过」，行为细节由 GREEN 的 8 条断言承担。
  2. FYI（实现者 CONCERNS 裁决）：同一 path 重复 `open()` 会重建目标对象并通知订阅者。`design.md:356` 只要求「重复打开同路径保持可用」，未要求去重；`useSyncExternalStore` 下这是一次值相等的多余重渲染，不会重置宿主 Modal 状态，且 `getSnapshot()` 在无 `open`/`close` 时引用稳定，design.md:378 的稳定快照风险已被覆盖。**不构成缺陷，保持现状**；若后续要消除多余通知，须改 `open()` 加同值短路，并同步 `open` 的通知次数断言——该改动不在本任务边界内。
  3. Suggestion（非阻塞）：「同一路径重复打开」用例只断言快照值，未断言通知次数；实现者已将该行为标为待裁决，若裁决保留「每次 open 都通知」，补一条 `open` 两次 → 2 次通知的断言可把该契约钉死，避免后续改动静默改变通知频率。
  4. FYI：需求 3.6 的卸载回收（槽条目 disposer、无残留覆盖节点/观察器）在本任务只落了「退订摘除 + 状态源无外部资源持有」这一半，完整验收在任务 3.1；本任务不因此驳回，但 3.1 必须补齐 `design.md:530` 的「卸载后无残留注册」断言。
- REMEDIATION: 无需整改。
- SUMMARY: 状态源与 design 契约逐字一致、纯内存无副作用、8 条单测钉住稳定快照与幂等关闭，边界内无越界，独立复跑类型检查与单文件测试均 RC=0。
