---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.log
---

## 结论摘要

APPROVED（第 2 轮复评）。上一轮唯一阻断项已闭合：`fakeObservable.getSnapshot()` 改为按副本发布后，把 `index.ts` 改成缓存 status 快照**引用**（M5'）→ RC=1、仅 G4b 红；浅拷贝缓存（M5b）同样红；改回后全量 15 文件 / 238 用例 RC=0。
断言未被削弱：工作区与 HEAD 的差异只有「fake 按副本发布」（fixture 收紧）与 G4d 改形（与上一轮逐字相同）；G4b/G4c/G1d 的断言体零改动。
三层取消守卫独立复核成立：L-A（`cancelRoot` 不调 `cancel()`）/ L-B（去条目身份校验）/ L-C（去 `expire` 忙态复查）单点各 15/15 绿，三层同拆红 T2（隔离跑红在「不得发声」断言）。第三层在当前控制流下不可独立观测，属 design「到期仍空闲才派发」的冗余兜底，保留合理，不是死代码。
T2 的窗口区分力由 ms=0（M3c）固定：隔离跑 T1、T2 红；T1 的真树聚合由 M6（`rootOf` 退化为自身）实证红。G4d 的 RED 独立复现（HEAD 实现 + 当前测试 → RC=1，`expected 1 to be +0`）；M1（删 catch 释放）红 G4d。
边界与残留合规：改动仅 `src/client/index.ts` 与 `tests/client/client-inject.spec.ts`；`tasks.md` / `engine.ts` / `status-frame.ts` 零改动；无 TODO/FIXME/TBD、无密钥；`pnpm test` RC=0、`tsc --noEmit` RC=0、`fmt:check` RC=0。
报告需修正两处表述（非阻断）：M3d / M3c 行里的 T3 红是同文件前序用例失败后的级联污染（隔离跑 T3 绿），T3 的真实取证是 M4c；M2 是测试 fixture 变异，需与实现侧 M6 配对才构成完整取证。

## 证据明细

### 1 机械检查（整改后、变异全复原）

| 项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 回归安全 | `pnpm -C packages/dsh-session-notification test` | RC=0，15 文件 / 238 用例 |
| 类型 | `pnpm exec tsc --noEmit -p .` | RC=0 |
| 格式 | `pnpm fmt:check` | RC=0，569 文件 |
| 占位标记 | rg `TBD|TODO|FIXME|HACK|XXX` 两个改动文件 | 0 命中 |
| 密钥 | rg 密钥模式两个改动文件 | 0 命中 |
| 边界 | `git status --porcelain -uall` / `git diff --name-only` | 仅 `src/client/index.ts`、`tests/client/client-inject.spec.ts`（+ 未跟踪 `task-back/*.md`）；`tasks.md` 零改动 |
| 边界审计 | 对照 design「This Spec Owns / Out of Boundary」 | `engine.ts`、`status-frame.ts`、`CompletionEngine` 契约零改动；无新增依赖 |

### 2 上一轮 REMEDIATION 逐项核验

1. **必改项（fake 副本发布）**：`tests/client/client-inject.spec.ts` 的 `fakeObservable` 新增 `snapshot()`，`getSnapshot` 改为每次返回副本（`Map` → `new Map`，普通对象 → 浅拷贝）。独立重做 M5'（在 `statusSubscribe` 内缓存 `statusSource.getSnapshot()` 的**引用**）→ RC=1，`Tests 1 failed | 16 passed (17)`，失败名 G4b；M5b（浅拷贝缓存）同样红 G4b。复原后全量绿。上一轮「全量套件无法区分 ref-cache」的缺口已闭合。
2. **取消路径取证纠正**：M3b 不再冒充取消路径证据，改为三层单点 + 组合，见 §3。
3. **HANDOFF 诊断**：复核成立——`client-inject.spec.ts` 的 `startEngine` 替身只截获 deps（:38-60），apply 期订阅不发生，故旧「列表订阅抛错 → fiber reject」断言恒 resolved；`alpha2-compat.spec.ts:364` 的 A6 用真实引擎覆盖「帧构建抛错 → 解绑订阅后 reject」，与本票 G4d（deps 面：状态订阅先建、列表订阅抛错 → 释放并原样抛）合起来覆盖两条失败路径。

### 3 三层取消守卫复核（T2）

| 变异 | 内容 | 结果 |
| --- | --- | --- |
| L-A | `cancelRoot` 里不调用 `cancel()`（句柄仍置空） | 绿 15/15 |
| L-B | 去掉到期回调的条目身份校验 | 绿 15/15 |
| L-C | 去掉 `expire` 的 `entry.busy` 复查 | 绿 15/15 |
| L-ABC | 三层同拆 | 红 T2（隔离跑：`expected ... not to be called ... called 1 times`） |
| L-ABC · 仅 T3 | 同拆后单跑 T3 | **绿（1 passed / 14 skipped）** |
| M3c | 窗口时长 `ms = 0`（`setTimeout(0)` 仍异步） | 全文件 3 failed；隔离：T1 红、T2 红、**T3 绿** |

判定：三层守卫针对同一可观察不变量（忙时不得发声 / 过期计时不得借用），任拆一层行为不变，故单点绿是正确结果而非测试盲区；组合变异红 T2 证明测试能抓住真实行为破坏。**可达性说明**：`expire` 仅由到期回调调用，回调先过条目身份校验；空闲条目被忙帧替换后该回调直接返回，因此在 L-A/L-B 均生效时 L-C 不可独立到达——它是第三层兜底（直接实现 design「到期仍空闲才派发」），保留合理，但不宜作为 T2 的独立证据。T2 的窗口机制由 M3c 独立固定。

### 4 其余断言区分力（与上一轮同法复核）

- 真树聚合：M6（`rootOf` 退化为返回 sessionId）→ 隔离跑 T1 红（`expected ... not to be called ... called 1 times`）。`e2e-playback.spec.ts:64` 的 `listOf` 带 `parentId`，T1 用「250ms 仍静默、1200ms 才响」钉死有后代档位。
- 订阅原子性：M1（删 catch 里的 `offFns` 释放）→ 红 G4d；RED 独立复现（HEAD 版本实现 + 当前测试）→ RC=1，`expected 1 to be +0`。
- 两快照订阅 / 状态面缺失：上一轮 M4（去列表订阅）红 G4c/G4b/G4d、M5（去 `statusSource` 早退）红 G1d；本轮测试文件除 fake 与 G4d 外无改动，结论沿用。
- 端到端：T1/T2/T3 均由真实 apply + 真实 `startEngine` + 真实 `statusFrameOf` 驱动，仅播放出口替身；T3 的去重取证为 M4c（上一轮实测红 T3 + R2）。

### 5 断言强度对比（未削弱）

`git diff` 对测试文件只有两处 hunk：① `fakeObservable.getSnapshot` 改为按副本发布（收紧 fixture，所有断言原样保留）；② G4d 改形（与上一轮逐字相同）。`G4b` / `G4c` / `G1d` 区域零 hunk，断言体与上一轮完全一致；`G4d` 仍断言「错误原样抛出 + 状态侧订阅归零 + 列表侧无残留」。修复前后唯一差异是 fixture 从「同一可变 Map」变为「每次副本」，对被测实现是更强的约束。

### 6 非阻断建议

1. [Suggestion] `e2e-playback.spec.ts` 的 `afterEach` 补 `vi.useRealTimers()`：T1/T2 中途断言失败时不会执行到用例末尾的 `vi.useRealTimers()`，`afterEach` 的 `flushAsync`（`setTimeout`）被伪造计时器卡住，表现为 10s hook 超时与后续用例连带失败（本轮 M3c / M3d 全文件跑均复现）。同时建议在 `impl-3.2.md` 变异表标注「T3 红属级联、隔离跑绿」。
2. [FYI] M2（丢弃 `parentId`）是测试 fixture 变异而非实现变异；实现侧等价物是 M6，两者合起来才构成「真树断言有区分力」的完整取证。
3. [FYI] 三层守卫的 L-C 不可独立观测（见 §3），若未来重构取消层，T2 仍会因组合破坏变红，覆盖不丢。
