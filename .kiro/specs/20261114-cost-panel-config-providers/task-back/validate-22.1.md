# 特性级校验报告 · 22.1（Open Design 凭据来源修正）

## Validation Report
- DECISION: MANUAL_VERIFY_REQUIRED
- MECHANICAL_RESULTS:
  - Tests: PASS — 提交 `8872486` 的 pre-commit `pnpm check:all` 9/9 RC=0（含 lint / fmt / check:repo / check:standards / check:gate / check:git / typecheck / test / build；test 为 61 文件 1383 用例）
  - TBD/TODO grep: CLEAN（改动面零匹配）
  - Secrets grep: CLEAN（仅测试替身常量 `AMR_CONTROL_KEY`，非真实密钥）
  - Smoke boot: MANUAL_REQUIRED — 本 worktree 无 dsh CLI，`pnpm smoke` 不可执行（RC=1），与批三 `verify-completion.md` 登记的是同一缺件
- INTEGRATION:
  - Cross-task contracts: PASS — `18.1` 发现表（`open-design` 空数组）→ `18.3` `runChain()` 链首分岔到 AMR → `18.4` 装配 → `19.1` 候选面（`configured` 来自同一次 `resolve`，AMR 命中即进候选、缺失则进说明行且实例不判损坏）。22.1 只改前两处，下游无需改
  - Shared state consistency: PASS — `/state` 与 `balance-scheduler` 共用同一 `resolve` 结果；`getCredentialState` 为同一份快照
  - Boundary audit: PASS — 改动限 `behaviors/{credentials,harness-providers}.ts`、`tests/behaviors/*`、`tests/client/three-face-consistency.spec.tsx`（20.1 断言同批同步）、`docs/limits/cost-panel.md`；无上游溢漏、无新增隐藏依赖
- COVERAGE:
  - Requirements mapped: 43/43（沿用批三 `validate-batch3.md` 矩阵；22.1 仅细化 1.3 / 1.12 的凭据口径与 2.7 的措辞，不增删需求）
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无 — design 的组件节、`## System Flows › ### 凭据解析`、边界代价段三处已同口径（族分岔、`open-design` 不进表）
  - Dependency direction: 无违规 — `credentials.ts` 不反向依赖 routes / client
  - File Structure Plan vs actual: 一致（无新增 / 删除文件）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无
- REMEDIATION: 无（非 NO-GO）。唯一缺件是运行时冒烟：需在有 dsh CLI 的宿主上以 web profile 启动，确认侧栏额度条与实例详情里 Open Design 读数从「余额获取失败」变为真实窗口百分比

## 与批三结论的关系

批三 `task-back/validate-batch3.md` 的结论同样为 `MANUAL_VERIFY_REQUIRED`（唯一缺件＝冒烟）。22.1 改变了 Open Design 的凭据来源与一处 20.1 显示一致性断言，**没有**改变缺件集合，因此结论档位不变，覆盖矩阵不重算。
