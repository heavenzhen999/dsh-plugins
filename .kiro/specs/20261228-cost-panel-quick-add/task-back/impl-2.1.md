---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: typecheck=0；vitest=0（本包全量 87 文件 / 2012 例全绿）；oxfmt=0；oxlint=0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- 派发路由：model=`deepseek-v4.1-flash`，reasoning_effort=`high`。
- 共享协议：`protocol.ts` 新增 `QuickAddSuggestion`（`providerId` / `label` / `kind` 三项，`kind` 取 `ConfigProviderKind`），`StateResponse` 增可选键 `quickAddSuggestions?`（缺省不省略语义由 client 兜）。
- 数据桥：`api.ts` 增 `isQuickAddSuggestion` 谓词（通道非空、标签为字符串、方案属既有集合），`normalizeStateView` 逐项过滤：缺键/非数组 → `[]`，脏项丢弃。
- 客户端状态：`store.ts` 的 `CostPanelState` 增必填 `quickAddSuggestions: readonly QuickAddSuggestion[]`，纳入 `EMPTY_STATE`（冻结空表）、`freezeState`（冻结副本）与 `pollBalances` 的 `setState`（随 `/state` 整体落快照，`reload()` 复用同一读路径）。
- 测试：`api.spec.ts` +4 例（旧 host 缺键、非数组脏载荷、合法往返与键集、六类脏项丢弃），`store.spec.ts` +4 例（快照逐项一致且冻结副本、旧 host 缺键 → `[]`、`reload()` 整体替换且旧快照不被就地改写、`EMPTY_STATE` 稳定默认）；两份 fixture 补 `quickAddSuggestions: []`。
- 与 design 的偏差（1 处，已核）：design.md:145 写 `StateView` 增**必填**字段；实际把必填契约落在 `CostPanelState`，`StateView` 保持继承来的可选键。原因：host 的 `/state` 组装点（`src/host/routes/state.ts:220`）也用 `StateView` 作出参类型，而 host 侧建议生成不在本任务边界（Shared Protocol / ApiClient / Store）内；把 `StateView` 收紧为必填会迫使 `host/routes/state.ts` 与 `tests/client/components/settings/route-panel.spec.tsx` 填占位值（实测 `tsc` 正是这两处报错），属越界。行为等价：`normalizeStateView` 恒返回数组，`CostPanelState` 上必填，下游展示面读到的恒是数组。
- RED→GREEN 留证：先跑新增测试 → RC=1，`Test Files 2 failed (2)` / `Tests 9 failed | 47 passed (56)`（含既有 `getState 返回 StateView 原样` 一例，因 fixture 先带上了新键）；实现后同命令 RC=0 / 56 passed，全量 RC=0 / 2012 passed。
- 未改 `domain.ts`（中途试过必填字段，已完整回滚，`git diff` 零差异）、未改 `tasks.md`（工作树里 `tasks.md` 的 `_Blocked` 行删除非本任务所为，未触碰）、未改其它包、未提交。

## 证据明细

### 命令与退出码

| 命令 | RC | 输出位置 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | 0 | 未落盘（锁文件未变，893ms） |
| RED：`vitest run tests/client/behaviors/{api,store}.spec.ts --maxWorkers=1` | 1 | `task-back/impl-2.1.log`「RED」段 |
| 最小集：同上 | 0 | `impl-2.1.log`「GREEN」段（56 passed） |
| `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` | 0 | `impl-2.1.log`（87 files / 2012 tests passed） |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `impl-2.1.log`（末次无 error TS 行） |
| `pnpm exec oxfmt --check <5 个改动文件>` | 0 | `impl-2.1.log` |
| `pnpm exec oxlint <5 个改动文件>` | 0 | 0 warnings / 0 errors（140 rules） |

### RED 阶段输出（`impl-2.1.log` RED 段尾部）

```
× start 后快照与 `/state` 归一结果逐项一致，且是冻结副本
× 旧 host 缺该键 → 快照里是 `[]` 而不是 undefined
× reload() 后建议随新载荷整体替换，旧快照不被就地改写
× EMPTY_STATE: 建议字段有稳定默认值（未装配时消费方读到的恒是数组）
× getState: GET 相对路径 + accept json，返回 StateView 原样
× 旧 host 不下发该键 → 空列表（不是 undefined）
× 字段非数组（脏载荷）→ 空列表，不崩
× 合法载荷逐项往返：通道、展示名、读数方案原样保留，且只带这三项
× 脏项逐条丢弃：空/非字符串通道、非字符串标签、越界方案、缺字段与非对象
 Test Files  2 failed (2)
      Tests  9 failed | 47 passed (56)
```

### 实现锚点

- `src/shared/protocol.ts:191`（`QuickAddSuggestion`，三项字段带单行注释）、`:205`（`StateResponse.quickAddSuggestions?`，注明旧 host 归一落 `[]`）。
- `src/client/behaviors/api.ts:173`（`isQuickAddSuggestion`：`isChannelId` ∧ `typeof label === 'string'` ∧ `isPanelProviderId`）、`:270`（归一：非数组 → `[]`，逐项 `filter`）。
- `src/client/behaviors/store.ts:45`（`CostPanelState.quickAddSuggestions` 必填）、`:88`（`EMPTY_STATE` 冻结空表）、`:118`（`freezeState` 冻结副本）、`:184`（`pollBalances` 落 `view.quickAddSuggestions ?? []`，`??` 只兜注入替身/旧 host 的类型面）。
- `tests/client/behaviors/api.spec.ts:314-355`（4 例 + `suggestionRow` / `stateOf` 辅助）、`:40`（fixture 补键）。
- `tests/client/behaviors/store.spec.ts:712-768`（4 例 + `suggestion` 辅助）、`:33`（fixture 补键）。

### 覆盖对照

| 任务判据 | 用例 |
| --- | --- |
| 旧 host 不下发 → 归一为空列表 | api.spec `旧 host 不下发该键 → 空列表`；store.spec `旧 host 缺该键 → 快照里是 [] 而不是 undefined` |
| 合法载荷沿协议往返 | api.spec `合法载荷逐项往返…且只带这三项`（键集全集断言）；store.spec `start 后快照与 /state 归一结果逐项一致` |
| 非法项丢弃 | api.spec `脏项逐条丢弃…`（空/非字符串通道、非字符串标签、越界方案、缺方案、字符串与 `null` 条目）、`字段非数组（脏载荷）` |
| 快照冻结 | store.spec `…且是冻结副本`（`Object.isFrozen` + 非同一引用）、`EMPTY_STATE: 建议字段有稳定默认值` |
| 刷新 | store.spec `reload() 后建议随新载荷整体替换，旧快照不被就地改写` |
| 缺失字段不导致崩溃 | api.spec `旧 host 不下发该键`、`字段非数组（脏载荷）`（`asObject` 对 `null`/原始值不抛） |

## Status Report

```
- STATUS: READY_FOR_REVIEW
- TASK: 2.1
- TASK_BRIEF: 在共享协议新增快速添加建议载荷（通道、展示名、读数方案），让客户端状态归一化与快照搬运该字段；旧 host 不下发时归一为空列表，非法项丢弃；补客户端状态与 API 测试（旧 host 兼容、合法载荷、脏项、快照冻结与刷新），本包全量测试与类型检查通过。
- FILES_CHANGED: packages/dsh-cost-panel/src/shared/protocol.ts、packages/dsh-cost-panel/src/client/behaviors/api.ts、packages/dsh-cost-panel/src/client/behaviors/store.ts、packages/dsh-cost-panel/tests/client/behaviors/api.spec.ts、packages/dsh-cost-panel/tests/client/behaviors/store.spec.ts、.kiro/specs/20261228-cost-panel-quick-add/task-back/impl-2.1.md（回执）、同目录 impl-2.1.log（命令原始输出，不跟踪）
- REQUIREMENTS_CHECKED: 2.7, 3.1, 5.3
- DESIGN_CHECKED: design.md:285-301（Service Interface 的 QuickAddSuggestion 形态）、:309-338（StateRoute API Contract：可选字段与旧 host 兼容）、:340-357（Client 字段搬运：逐项校验与 CostPanelState 必填）、:443-469（Data Models 与 Data Contracts）、:107-158（File Structure Plan 的 Modified Files）
- RED_PHASE_OUTPUT: 先写测试后写实现。`vitest run tests/client/behaviors/api.spec.ts tests/client/behaviors/store.spec.ts --maxWorkers=1` → RC=1，`Test Files 2 failed (2)` / `Tests 9 failed | 47 passed (56)`（8 例新增全红 + 既有 `getState 返回 StateView 原样` 因 fixture 先补键而红）；实现后同命令 → RC=0 / `Tests 56 passed (56)`。全文见 task-back/impl-2.1.log（RED 段与 GREEN 段以分隔行区分）。
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` → RC=0（`Test Files 87 passed (87)` / `Tests 2012 passed (2012)`）；`pnpm -C packages/dsh-cost-panel typecheck` → RC=0（无 error TS）；`pnpm exec oxfmt --check <5 文件>` → RC=0；`pnpm exec oxlint <5 文件>` → 0 warnings / 0 errors。
- CONCERNS: ① 与 design.md:145 的偏差：`StateView` 未收紧为必填，必填契约落在 `CostPanelState.quickAddSuggestions`。理由：`src/host/routes/state.ts:220` 复用 `StateView` 作出参类型，host 侧建议生成不在本任务边界；收紧会让该文件与 `tests/client/components/settings/route-panel.spec.tsx:697` 必须填占位（实测 tsc 报这两处），属越界改他人文件面。行为等价：归一恒返回数组，展示面读到的恒是数组；若评审要求严格照 design，需同批改这两处越界文件。② `store.ts:184` 的 `?? []` 是类型面兜底（归一已保证运行时为数组），注释已写明只服务注入替身/旧 host；若后续把 `StateView` 收紧可删。③ host 侧真正生成建议由 StateRoute 任务承接，本任务只保证字段可沿协议与客户端状态往返。④ 工作树内 `tasks.md` 的 `_Blocked` 行删除非本任务所为（未触碰该文件），提交时勿把它算进本任务改动。
- BLOCKER: 无
- MISSING: 不适用（host 侧建议生成不在本任务边界，见 CONCERNS ③）
- EVIDENCE: task-back/impl-2.1.log（RED/GREEN/typecheck/oxfmt 全文与退出码）；代码锚点见「实现锚点」节
```
