---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log（RED 日志：task-back/impl-2.3-red.log）
---

## 变更摘要
- 新增 `packages/dsh-git-worktree/src/client/components/panels/manager-modal-state.ts`：按 design 契约导出 `ManagerModalTarget` / `ManagerModalState` / `createManagerModalState()`；`getSnapshot()` 关闭态返回同一个 `null`、打开态无变更时引用不变，`subscribe()` 返回退订闭包，`open(path)` 写入 `{ path }` 并通知，`close()` 幂等置 `null`（已关闭时零通知）。
- 纯内存实现：不触碰 DOM、不建定时器、不发网络请求；无可变单例，状态随 `createManagerModalState()` 每次调用独立。
- 新增 `packages/dsh-git-worktree/tests/client/components/panels/manager-modal-state.spec.ts`（8 条）：初始稳定 `null`、`open` 携带 path 且通知一次、打开态快照引用稳定、`close` 归 `null` 且通知一次、重复关闭零通知、退订后零通知、关闭后再开不残留上次目标、同路径重复打开保持可用。
- 未改 `src/client/index.ts`（组合根接线归后续任务）、未改 `tasks.md`、未暂存、未提交。

## 证据明细
- RED（实现前，仅新增测试文件）：`cd packages/dsh-git-worktree && pnpm exec vitest run tests/client/components/panels/manager-modal-state.spec.ts --maxWorkers=1` → RC=1，1 个测试文件失败 / 0 条用例执行（`Cannot find module '../../../src/client/components/panels/manager-modal-state.ts'`），全文 `task-back/impl-2.3-red.log`。
- GREEN：`pnpm -C packages/dsh-git-worktree typecheck` → RC=0；包内全量 `pnpm exec vitest run --maxWorkers=1`（等价包 `test` 脚本，并发压到 1）→ RC=0，46 个测试文件 / 915 条用例全通过（含新增 8 条），失败条数 0，全文 `task-back/impl-2.3.log`（首段 `TYPECHECK_RC=0`、末段 `TEST_RC=0`）。
- 附加自查：`oxfmt --check` 与 `oxlint --config .oxlintrc.json --deny-warnings` 对两个新增文件 RC=0（非任务验收命令，仅防后续门禁返工）。
