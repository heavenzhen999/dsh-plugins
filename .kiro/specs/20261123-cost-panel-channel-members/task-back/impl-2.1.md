---
STATUS: DONE
TASK: 2.1
RC: 1
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要
1. `HarnessActiveProviders.activePanels` 退役，改为 `activeChannels: DiscoveredChannel[]`（`{ id, account }`）；`toActiveProviders` 把配置里每条存在路由无条件成一通道，按 `id` 字典序去重。
2. `HARNESS_TO_PANEL` 别名表删除（含其对模型候选与排序的唯一用途）。
3. 账号类判据只一处：`ACCOUNT_CHANNEL_IDS = ['deepseek-account']` + `-account` 后缀，模块私有 `isAccountChannel()` 在通道构造处求值一次，结果落 `account` 标记。
4. `isInstanceDiscovered` 最小等价改写：改查 `activeChannels.some(channel => channel.id === sourceProviderId)`，名称/签名不变。
5. 模型候选：provider 取通道名原值（不再映射），去重后按通道名 + 模型名排序；`ModelCandidate.provider` 由 `PanelProviderId` 放宽为 `ChannelId`（`shared/types.ts` 一行）。
6. 删除以预置五家为键集的 `groupModelsByProvider` / `ModelsByProvider`（键集前提被本任务推翻，无生产消费点）。
7. TDD 开关 `USE_CHANNEL_INVENTORY`：默认 OFF（旧口径）→ 红 → ON → 本文件 47 用例全绿 → 摘开关后仍全绿。

## 证据明细
- RED（开关 OFF）：`pnpm -C packages/dsh-cost-panel test` RC=1；本文件 47 用例 15 失败，关键两条 `注入 opencode-go-2 与 deepseek-account…` → `expected [] to deeply equal [ …(2) ]`、`刷新跟随配置…` 同因。log：`task-back/impl-2.1.red.log`。
- GREEN（开关 ON）：本文件 `tests/behaviors/harness-providers.spec.ts (47 tests)` 0 失败。
- FINAL（摘开关）：`pnpm -C packages/dsh-cost-panel test` RC=1 — 72 文件 / 1838 用例，20 文件 132 失败，**全部**为越界消费点（`activePanels` / `HARNESS_TO_PANEL` 的旧调用）；本文件 47 用例 0 失败。
- `pnpm -C packages/dsh-cost-panel typecheck` RC=2 — 67 条报错，全部在越界文件；`src/behaviors/harness-providers.ts`、`src/shared/types.ts` 零报错。
- `pnpm fmt` + `pnpm fmt:check` RC=0。
- log：`task-back/impl-2.1.log`。

## CONCERNS
1. `DiscoveredChannel` **不带 `baseUrl`**（选择：本任务只引入 `{ id, account }`，不写 `baseUrl: null` 占位），端点字段留给 2.2 一并加入。
2. `isInstanceDiscovered` 保留原名（design 的 `isChannelDiscovered` 改名与判据语义细化归 4.2；改名会额外打断三个越界调用点的导入）。
3. `ModelCandidate.provider` 的域放宽（`ChannelId`）写进了 `src/shared/types.ts`（design 第 42/58 行明示随本特性放宽），否则退役别名表后模型候选无处映射；该改动在 `types.ts` 属本任务文件面之外的一行类型放宽，需评审确认。
4. 越界失败面（承接任务）：`tests/routes/*`（state 候选/不可选、route、instances、index、refresh、followup）→ 4.1；`tests/behaviors/scheduler-instances|apply|discovery-convergence|credential-chain` → 3.x / 2.3；`tests/client/*`（three-face、delete-chain、recovery、add-instance-chain）→ 5.x。根因两类：`src/routes/state.ts:82` 读已退役的 `active.activePanels`（GET /state 500），`src/behaviors/balance-scheduler.ts:658` 缺省降级字面量仍写 `activePanels`。本任务按边界不修改这些文件。
