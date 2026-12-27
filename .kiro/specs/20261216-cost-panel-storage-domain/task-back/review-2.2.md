---
STATUS: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- 第 1 轮唯一阻塞项 F1（关闭竞态把已关闭 store 留在 `failed`）已闭合：实测 `markFailed`（`163-172`）在 `disposeRequested` 后只告警不改状态、`close()`（`313-338`）在 `finally` 复位 `phase='unavailable'` 并清 `failure`/`retryableFailure`，并在起手清空 `readyListeners`（`317`）。
- 评审独立自验 8 例全过（临时用例跑完即删）：两种关闭竞态终态均为 `unavailable`、`lastError()` 为空、句柄仍被关闭；正常（非关闭期）失败仍保持 `failed` + `lastError`，未因早退分支退化。
- 五项门禁在整改后的当前工作树上重跑：typecheck / test（87 文件 1936 例）/ build / check-repo / fmt:check 全 RC=0；范围仍只有 `storage-domain.ts`（`+268/−4`），无占位标记、无密钥。
- 遗留为非阻塞观察：实现报告仍写 `+257/−4`（实际 `+268/−4`），正式断言归 tasks.md 2.4。
- 结论：2.2 行为与 design 一致，边界内，可接受。

## 证据明细

### 1. 机械检查（复评实测，未提交改动的当前状态）

| 检查 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，87 文件 / 1936 例全过 |
| `pnpm -C packages/dsh-cost-panel build` | RC=0 |
| `node scripts/check-repo.mjs` | RC=0 |
| `pnpm fmt:check` | RC=0 |
| TBD/TODO/FIXME/HACK/XXX | 0 命中（上轮） |
| 密钥模式 | 0 命中（上轮） |
| 边界 | WITHIN：`git diff --numstat` = `storage-domain.ts` +268/−4，无其它源码/配置改动 |

工作树：`M storage-domain.ts` + 两个未跟踪 `task-back/*.md`（评审临时用例已删除，未留痕）。

### 2. F1 整改核实（本轮重点）

- `markFailed`：`164-167` 在 `disposeRequested` 为真时只 `deps.warn` 后返回，不改 `failure`/`retryableFailure`/`phase`。该早退只影响关闭已开始的路径——`disposeRequested` 仅由 `close()` 入口置真，非关闭期语义不变。
- `close()`：`315-317` 置 `disposeRequested`、`phase='unavailable'`、`readyListeners.clear()`；`331-335` 的 `finally` 无条件复位 `phase='unavailable'` 并清 `failure`/`retryableFailure`，覆盖「在途 open/导入在等待期内失败」与「句柄关闭抛错」两条路径。
- 两处改动与 design `#### CostPanelDomainStore`「先停止接受新写并等待本地队列落定，再 `await domain.close()`，随后置 `unavailable`」及 `### Error Handling` 状态表「`unavailable` 含已关闭」一致；句柄仍在 `324-330` 关闭，无残留。
- 独立自验（harness 自写、不入库、跑完即删）8 例全过，覆盖：服务缺席只告警一次、导入单次整体 `put` 后就绪且快照即时可见、导入普通失败保持 `failed` 不重试、关闭幂等 + 关闭后读写按未就绪 + `lastError` 清空 + 句柄只关一次、**关闭期打开失败**、**关闭期导入失败（句柄仍被关闭）**、关闭期打开成功不触发就绪通知（监听已清）、快照读 `unknown-state` 转 `failed` 且可重开。

### 3. 第 1 轮发现处置

| 编号 | 上轮级别 | 处置 | 复评 |
| --- | --- | --- | --- |
| F1 关闭竞态 | Important（阻塞） | `markFailed` 早退 + `close.finally` 复位 | 已关闭（自验两例由 `failed` 转 `unavailable`） |
| `readyListeners` 未随 close 清空 | Suggestion | `close()` 起手 `clear()`（`317`） | 已关闭 |
| `lastError` 重开成功即清 | Suggestion | 保持原实现（design 未要求跨失败保留） | 接受，不再提 |

实现侧 RED 证据核实：`impl-2.2.log` 的 `== RED-R2`（整改前 2/3 失败，两例即关闭竞态）/ `== GREEN-R2`（3/3 通过）/ 五项 `== GATE *（整改后）` 与本次实测一致。

### 4. 非阻塞观察（不拦 APPROVED）

- 实现报告 `impl-2.2.md` 第 8、30 行仍写 `+257/−4`，实际 `+268/−4`；属报告数字未随整改刷新，建议随下次提交更新。
- 2.2 行为的正式断言仍归 tasks.md 2.4（`_Depends: 1.3, 2.3`），当前 `pnpm test` 的 1936 例不含本任务断言；2.4 落盘前该行为只有临时用例证据，不宜把「2.2 已验收」当成已有回归护栏。
- 写提交体留白（`commitField` 显式拒绝）仍属 tasks.md 2.3 切分；接口形状与 design Service Interface 一致，未锁定与 2.3 冲突的错误语义。
