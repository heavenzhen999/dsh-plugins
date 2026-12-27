---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 【整改·必改】`tests/client/client-inject.spec.ts` 的 `fakeObservable.getSnapshot()` 改为按副本发布（`Map` → `new Map`，普通对象 → 浅拷贝），与真实宿主「每次给新快照对象」对齐。此前返回同一可变 `Map`，实现侧缓存引用等于缓存了后续原地变更，G4b 只在浅拷贝变异下才红。
- 【整改·附带】纠正取消路径取证：`schedule` 同步调用 `fn` 属异步契约违约（得 0 期望 1），不作为取消路径证据。取消路径三层（`cancelRoot` 的 cancel、到期回调的条目身份校验、`expire` 的忙态复查）逐层单点破坏实测均不红，改以「三层同拆」组合变异取证；另补单点变异 `ms = 0`（不违约异步契约）证明 T2 对窗口机制本身有区分力。
- G4d 改形：本文件 mock 了 `startEngine`，订阅建立不在 apply 期发生，原「列表订阅抛错 → fiber reject」恒 resolved（HANDOFF 的「ctx.effect 吸走异常」诊断不成立：cordis 4.0.4 `fiber._execute` 以 `composeError` 包裹 `runner.execute`，同步异常冒泡；alpha2-compat A6 已实证 reject）。改为直接驱动 apply 交出的真实 `deps.statusSubscribe`，断言错误原样抛出 + 状态订阅已解绑（0）+ 列表侧无残留。
- `src/client/index.ts` 的 `statusSubscribe` 加固：两次订阅与首帧构建放进同一 `try`，`offFns` 收集后统一释放（disposer 同样统一释放），替代原先只包住 `emit()` 的 try 与 `offStatus`/`offList` 两个裸变量。
- 端到端 T1/T2/T3 与装配 G4b/G4c/G1d 沿用 wip 快照 `67d81f0`，本轮只补区分力取证。
- 未改 `tasks.md`、未提交、未动 `engine.ts` / `status-frame.ts` 契约（变异临时破坏均原样写回，`git status` 仅剩上述两文件）。

## 证据明细

**RED（先写测试，实现未加固）**：`pnpm -C packages/dsh-session-notification exec vitest run tests/client/client-inject.spec.ts` → RC=1，`AssertionError: expected 1 to be +0`（`expect(uiSession.liveSubscribers()).toBe(0)`：列表 `subscribe` 抛错后状态订阅泄漏），`Tests 1 failed | 16 passed (17)`。

**GREEN / 门禁**：`pnpm -C packages/dsh-session-notification test` RC=0（`Test Files 15 passed` / `Tests 238 passed`）；`tsc --noEmit -p .` RC=0；`oxfmt` 与 `pnpm fmt:check` RC=0（`All matched files use the correct format`）。

**变异表**（性质列标明单点 / 组合 / 无效，失败的取证不留在表里冒充成立）：

| 编号 | 破坏点 | 结果 | 性质 |
| --- | --- | --- | --- |
| M1 | `index.ts` catch 去掉 `for (const off of offFns) off()` | 红 G4d（1 failed / 16 passed） | 单点 |
| M2 | e2e `listOf` 丢弃 `parentId`（假树，子代理各自成根） | 红 T1×2 + T2（3 failed / 12 passed） | 单点 |
| M5' | `index.ts` 缓存 status 快照**引用**（本轮 fake 返回副本后重测） | 红 G4b（1 failed / 16 passed） | 单点 |
| M5b | `index.ts` 浅拷贝缓存 status 快照 | 红 G4b（1 failed / 16 passed） | 单点 |
| M3c | `engine.ts` 窗口时长 `ms = 0`（`setTimeout(0)` 仍异步） | 红 T1×2 + T2（3 failed / 12 passed） | 单点 |
| M3e | `engine.ts` `cancelRoot` 不调用 `cancel()` | 绿（15 passed；被条目身份校验兜住） | 单点 |
| M3f | `engine.ts` 到期回调去掉条目身份校验 | 绿（15 passed；被 `expire` 忙态复查兜住） | 单点 |
| M3g | `engine.ts` `expire` 去掉忙态复查 | 绿（15 passed；被前两层兜住） | 单点 |
| M3d | 三层同拆：不取消 + 不校验条目身份 + 不复查忙态 | 红 T2 + T3（2 failed / 13 passed） | 组合 |
| M3 | `index.ts` `schedule` 返回空取消函数 | 绿（15 passed） | 单点 |
| M3b | `index.ts` `schedule` 同步调用 `fn` | 红（6 failed / 9 passed），但源于异步契约违约（得 0 期望 1） | 不作取消路径取证 |
| M4 | `engine.ts` `played` 去重失效 | 红 R2（1 failed / 14 passed） | 单点 |
| M4b | `engine.ts` 挂起边不看上一帧 | 绿（15 passed；被 `played` 记忆兜住） | 单点 |
| M4c | 同时拆 M4 + M4b | 红 T3 + R2（2 failed / 13 passed） | 组合 |
| M5（首轮） | `index.ts` 缓存 status 引用（旧 fake 返回同一 `Map` 实例） | 绿 | 无效变异，已由 M5' 取代 |

**结论**：G4b / G4d / T1 / T2 / T3 均有可复现红证据。取消路径（T2 的变忙取消）与挂起去重（T3）在实现层各有多层互为兜底的防护，单点破坏不产生可观察差异，已如实以组合变异取证并说明原因（M3e/M3f/M3g 绿、M3d 红；M4b 绿、M4c 红）。完整命令输出见 `task-back/impl-3.2.log`。
