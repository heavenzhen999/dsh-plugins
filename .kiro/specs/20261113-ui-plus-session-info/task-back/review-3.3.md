---
STATUS: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3.md
---

## 变更摘要

- **VERDICT：APPROVED**（复评）。上一轮唯一阻断项（定时器清理无守护）已闭合：新增两条用例，我独立做反向变异，删 `session-id-badge.tsx:86` 的 `clearTimer()` → `RC=1`（`assertion failed` 落在 spec:274，`expected 1 to be +0`）；删 `:92` 整段卸载清理 effect → `RC=1`（spec:319，同一断言）。与实现者自报 `REVERSE_CLEAR_RC=1` / `REVERSE_UNMOUNT_RC=1` 逐字一致。
- **但**：这两条用例的**行为断言不具区分力**，判别力 100% 来自 `vi.getTimerCount()`。我实测：把 :274 与 :282 两句 timer 断言删掉、只留「B 的对勾不被打回」等 DOM 断言，同时在变异体（缺 `:86`）在场的情况下跑 → **11 例全绿 `RC=0`**。原因见下条。
- **我上一轮的 remediation 场景写错了，此处更正**：我写「A 复制 → 推 1000ms → 切 B → B 复制 → 推 500ms，旧定时器把 B 的对勾提前打回」，实测不成立——B 点击时 `onCopy` 里 `:102` 的 `clearTimer()` 会顺手把 A 的残留定时器清掉。所以缺 `:86` 在当前实现下是**纯资源泄漏**（多一个挂起定时器），不是用户可见的画面错误。实现者照抄了这个错误场景，`:284` 的注释因此不实（见 FINDINGS 3）。
- 该不变量（切换 / 卸载清定时器）在行为上不可观测，`getTimerCount()` 是当时唯一可用的抓手，且 spec:271-272 已诚实标注「纯 DOM 断言抓不住」。故判为**守护成立、判据 §11 满足**，不构成阻断；行为断言的零区分力与 `:284` 注释不实记为 Suggestion。
- 实现代码本轮未被改动：文件仍 153 行，关键片段逐字复核一致；回环变异复现上轮两个判别点（删 `inFlight` 守卫 → 红、`COPIED_FEEDBACK_MS` 改 1000 → 红）结果与上轮完全相同。
- 实跑：`RC=0`、`Test Files 12 passed (12)`、`Tests 115 passed (115)`（基线 104 + 11）；`TC_RC=2`、`error TS` = 9（`ui-plus-settings-card.spec.tsx` 8 + `smoke.spec.ts` 1），本票两文件命中 0。
- 保留的两条 Suggestion（按钮可访问名无动作语义、`aria-label` 挂在无 role 的 `span` 上）已由控制器裁决**留待 4.2 后统一处置**，不构成本票放行条件。

## 证据明细

### 0. 机械检查

| 检查 | 结果 |
|---|---|
| 测试 | `pnpm -C packages/dsh-ui-plus test` → **RC=0**，`Test Files 12 passed (12)` / `Tests 115 passed (115)`；`grep -c '^\s*it('` = 11 |
| typecheck | `pnpm typecheck` → `TC_RC=2`，`error TS` = **9**：`ui-plus-settings-card.spec.tsx` 8 + `smoke.spec.ts` 1；`grep 'error TS' \| grep -c 'session-id-badge'` = 0（= 基线） |
| 占位标记 | 两文件 `TBD\|TODO\|FIXME\|HACK\|XXX` → 0 命中 |
| 密钥 | 0 命中 |
| 静态检查 | `oxlint` 两文件 `0 warnings and 0 errors`；`oxfmt --check` → `All matched files use the correct format.` |

### 1. 反向验证（我自己做，非采信自报）

两次变异，用 `vitest run tests/client/components/badge/session-id-badge.spec.tsx --maxWorkers=1`，跑完即还原并校验 SHA-256 逐字一致：

```
REVERSE_CLEAR    （删 :86 clearTimer()）
  RC=1 | × 切换会话时清掉旧的成功态定时器：新会话的对勾不被上一会话提前打回
         Tests  1 failed | 10 passed (11)  |  AssertionError: expected 1 to be +0

REVERSE_UNMOUNT  （删 :92 整段 useEffect(() => clearTimer, [clearTimer])）
  RC=1 | × 卸载清掉成功态定时器：挂起的定时器归零，事后推进时间无更新
         Tests  1 failed | 10 passed (11)  |  AssertionError: expected 1 to be +0
```

两处失败都只挂对应那一条用例、其余 10 例全绿 —— 咬住的是缺陷本身，不是断言噪音。坐标与自报（spec:274 / `getTimerCount()`）一致。

### 2. 区分力归属探针（我新增的证据，也是对上轮 remediation 的更正）

为验证「行为断言是否单飞」：把 `:274`（切 B 后 `getTimerCount()===0`）与 `:282`（B 复制后 `getTimerCount()===1`）两句删掉，只保留 DOM 行为断言，同时在变异体（缺 `:86`）在场下跑：

```
PROBE_BEHAVIOR_ONLY_WITH_MUTANT  RC=0   Tests  11 passed (11)
```

即**行为断言零区分力**。为弄清原因，我另写一次性探针（跑完即删）打点：

```
P1 A复制后          check=true   timers=1
P2 +1000ms          check=true   timers=1
P3 切到 B           check=false  timers=1   ← :86 缺失时 A 的定时器残留在这里
P4 B 复制后         check=true   timers=1   ← :102 的 clearTimer() 顺手清掉 A 的残留
P5 +500ms           check=true   copy=false live=已复制   ← 未被打回
P6 +1000ms          check=false  copy=true                ← B 自己的 1500ms 正常到点
```

结论：**「B 的对勾被 A 旧定时器提前打回」在当前实现下不可复现**——`onCopy` 的 `:102` 已把残留定时器清掉。我上轮据此写出的 remediation 场景是错的，实现者照抄进 `:284` 的注释，故该行注释不实（FINDINGS 3）。`getTimerCount()` 之所以是唯一抓手，正因为它检查的是「切换/卸载后不留挂起定时器」这一资源不变量，而不是画面。

### 3. 实现代码本轮未变

- 文件仍 153 行（与上轮一致）；`:1-62`、`:70-119`（`clearTimer` / 两个 effect / `onCopy`）、`:121-152`（渲染）逐字复核，与上轮所读版本一致。
- 回环变异复现上轮两个判别点，结果与上轮完全相同：删 `:95` 的 `inFlight` 守卫 → `× 连点两次只触发一次写入` 红；`COPIED_FEEDBACK_MS = 1500 → 1000` → `× 成功 → 对勾图标…1500ms 后回默认态` 红（并带红新增的跨会话用例，属预期：两者都依赖 1500ms）。
- 因此 3–11 项（属性锚点、直接子节点、截断、完整值可访问、失败双路径、在途去重、播报位、只吃 `sessionId`/`t`）的结论**沿用上轮且仍然成立**，本轮无逻辑改动需重核。

### 4. 越界（WITHIN）

```
$ git status --porcelain -uall
?? .kiro/specs/20261113-ui-plus-session-info/task-back/impl-3.3.md
?? .kiro/specs/20261113-ui-plus-session-info/task-back/review-3.3.md
?? packages/dsh-ui-plus/src/client/components/badge/session-id-badge.tsx
?? packages/dsh-ui-plus/tests/client/components/badge/session-id-badge.spec.tsx
$ git diff --stat / git diff --cached --stat → 均为空

$ git log --oneline -1 -- <上游文件>
502f570 contracts.ts ｜ ef34112 badge.module.css ｜ 893f455 model-badge.tsx
172cca9 tests/stubs/ui-primitives.ts ｜ 243130a src/client/i18n/index.ts
7878f4b src/client/index.ts ｜ tasks.md 仍 893f455
```

变异体、探针（`tests/client/components/badge/__probe.spec.tsx`）全部已删；结束时工作区只剩上面四行，无我留下的临时文件。

### 5. 实跑（照抄，复原后重跑）

```
$ pnpm -C packages/dsh-ui-plus test
RC=0
 Test Files  12 passed (12)
      Tests  115 passed (115)

$ cd packages/dsh-ui-plus && pnpm typecheck; grep -c 'error TS'
TC_RC=2
9
```

### FINDINGS

1. **Suggestion（已由控制器裁决延后）** — 按钮可访问名 `aria-label={sessionId}`（`:137`）无动作语义，AT 用户听到文字位与按钮两个同名节点，无法判断后者可点。本票禁扩 i18n（六键锁死），故**不构成本票放行条件**；控制器已裁决留待 4.2 后统一处置，届时改为 `${t(badgeCopyAction)}: ${sessionId}` 并保留全值，以免打破需求 3.2。
2. **Suggestion（已由控制器裁决延后）** — `:130` 文字位 `aria-label` 挂在无 `role` 的 `span` 上，ARIA 1.2 下 generic 不可命名，全值的可访问名实际由 `<button aria-label>` 承载；名实不符，同属 4.2 后统一处置范围。
3. **Suggestion（新）** — `spec:284` 注释「再过 500ms 正是 A 旧定时器的到点时刻：它若还活着，会把 B 的对勾提前打回」不实：B 点击时 `:102` 的 `clearTimer()` 已清掉 A 的残留（实测 P5 未被打回）。这与上一轮我批评 `:236` 的「无分辨力注释」是同一类问题，只是换了个位置。建议改为如实表述——「A 的残留定时器已在切会话时清掉、B 的对勾不受其影响；本用例的判别力来自 `getTimerCount()`」，或直接删除该段推导。
4. **Suggestion** — 两条新用例的判别力收敛到**一句**断言（`spec:274` 的 `getTimerCount()===0`）；`spec:319` 同理。`:322-326` 的 `expect(...).not.toThrow()` 与 `:284-289` 的 DOM 断言恒真（React 18 对已卸载组件的 setState 不再告警），属装饰性冗余。建议在注释里标明哪一句是判别点，避免后来者删掉 `:274` 后以为覆盖仍在。
5. **Suggestion** — `vi.getTimerCount()` 是全局挂起定时器数，对无害重构敏感（未来组件或依赖引入任何定时器即误伤）。当前是无行为抓手时的合理选择，记录风险即可，不必现在换。
6. **FYI** — `spec:314` 的 `rootMounted = false` 写在 `root.unmount()` 之前；若 unmount 抛错，`afterEach` 会跳过清理。概率极低，仅记录。
7. **FYI** — 上一轮 REJECTED 结论中「B 的对勾被打回」这一场景经本轮实测不成立，已在本文档第 2 节更正；该错误不影响本轮裁决方向（上轮阻断理由始终是「无守护」而非「有可见 bug」）。

### 结论

上一轮唯一阻断项已闭合：清理逻辑现在有反向可证的守护（我独立复现两处红），实现代码未变、越界干净、实跑与自报一致。行为断言的零区分力与 `:284` 注释不实是同源缺陷的残余（都源自我那处错误的场景描述），属 Suggestion，不足以拒绝。两条 App 可访问性建议按控制器裁决延后到 4.2 后统一处置。**接受本任务**；未改源码、未改 `tasks.md`、未提交。
