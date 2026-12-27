---
STATUS: READY_FOR_REVIEW
TASK: 14.2
RC: 0
EVIDENCE: task-back/impl-14.2.md
---

## 变更摘要

按裁决口径（方案 A：数据源 = DSH 全量发现路由，两档原因）落地 `providerUnavailable`，五处契约同步：协议类型 + 状态视图必填字段、host 状态视图产出（与候选表一次构造、互为补集）、路由面 `getActive` 口径、浏览器侧归一层（缺键落 `[]`）、浏览器侧 store 默认值与投影。三类用例全绿：两档各一条、字段缺席不崩、候选/不可选互斥。全包测试 1387 例 RC=0。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 14.2
- TASK_BRIEF: 下发不可选条目（DSH 已配置通道中不在候选表的那部分）并逐条附原因（`'unsupported'` = 面板无取数通道 / `'no-credentials'` = 凭据不可解析）；契约三处同步 + host 产出 + 路由面；旧宿主缺席按空数组；与实例、候选表共用同一次发现。
- FILES_CHANGED:（五处契约逐一对上 + 用例面）
  1. **host 状态视图产出** — `packages/dsh-cost-panel/src/routes/state.ts`（新增 `buildProviderUnavailable(active, candidates)`；handler 内候选表与不可选表一次构造，同一份 `active` 快照）
  2. **路由面契约** — `packages/dsh-cost-panel/src/routes/shared/route-face.ts`（`getActive()` 口径：一次组装内单次取用，候选 / 不可选 / 后续损坏态共用该快照；无新增依赖）
  3. **协议类型** — `packages/dsh-cost-panel/src/shared/protocol.ts`（新增 `ProviderUnavailableView`；`StateResponse.providerUnavailable?`）＋ `packages/dsh-cost-panel/src/shared/types.ts`（`StateView.providerUnavailable` 必填，覆盖可选声明，与 `providerCandidates` 同款）
  4. **浏览器侧归一层** — `packages/dsh-cost-panel/src/client/behaviors/api.ts`（`isProviderUnavailable` 谓词 + `normalizeStateView` 缺键/非数组 → `[]`）
  5. **浏览器侧状态默认值与投影** — `packages/dsh-cost-panel/src/client/behaviors/store.ts`（`CostPanelState.providerUnavailable`、`EMPTY_STATE` 默认 `[]`、冻结拷贝、`pollBalances` 投影）
  - 用例面：新增 `tests/routes/state-provider-unavailable.spec.ts`、`tests/client/behaviors/provider-unavailable.spec.ts`；契约新增必填字段的连带夹具各补 1 行：`tests/client/behaviors/api.spec.ts`、`tests/client/behaviors/store.spec.ts`（均为 `StateView` 字面量补 `providerUnavailable: []`）
- REQUIREMENTS_CHECKED: 1.5, 1.3, 1.6
  - 1.5：不可选条目逐条点名 + 两档原因 → U1/U2/U3/U4（`unsupported` = `tokenrouter`/`deepseek-modlens`；`no-credentials` = 面板内凭据不可解析的家）
  - 1.3：候选表口径未被改动（14.1 的过滤点原样）→ 既有 `state-provider-candidates.spec.ts` 全绿；X1/X2 证明两表互斥且合起来覆盖全量路由归一
  - 1.6：候选与不可选均随下一次 `/state` 跟随 → X4（同一份快照改动后两表同时变化）；X3 钉住一次组装只取一次发现
- DESIGN_CHECKED: 修订后 design「provider 发现与候选面」组件块（`ProviderUnavailableView` 字段名/类型/原因枚举逐字取此；`providerId: string`；数据源 = 发现结果全量路由；账号条目不进本字段）；「System Flows / 新增实例」`:128`；「Data Models」`:256`；「Error Handling」`:347`（`providerUnavailable` 缺席 → client 视为空数组）；「Testing Strategy」说明行与同源两条；`requirements.md:23`；`research.md:68/100`；`tasks.md:289-296`
- RED_PHASE_OUTPUT: 先写用例后跑，`Test Files 2 failed (2)` / `Tests 15 failed | 2 passed (17)`（两条新 spec 在实现前分别因 `providerUnavailable` 不存在 / `state.providerUnavailable is not iterable` 翻红）。原始输出见 `task-back/impl-14.2.log`
- TESTS_RUN:
  - `pnpm -C packages/dsh-cost-panel test` → **RC=0**，`Test Files 59 passed (59)` / `Tests 1387 passed (1387)`（最终树上重跑一次确认）
  - `pnpm -C packages/dsh-cost-panel typecheck` → **RC=0**
  - `pnpm exec oxfmt <10 个改动文件>` → RC=0；`pnpm run fmt:check` → **RC=0**（616 文件格式正确）
  - 新增用例计数：`state-provider-unavailable.spec.ts` 11 例、`provider-unavailable.spec.ts` 6 例（17 例全绿）
- CONCERNS:
  1. **连带夹具两处**（`tests/client/behaviors/api.spec.ts`、`store.spec.ts` 各 1 行）：`StateView.providerUnavailable` 取「必填 + 兼容面收在归一层」的 14.1 同款口径，故这两处 `StateView` 字面量补了 `providerUnavailable: []`。若你更希望该字段在 `StateView` 上保持可选，改 `types.ts` 一处即可（用例不受影响）。
  2. **面板外通道的 label = 通道名原值**（按裁决）：`PROVIDER_LABELS` 键集恒等于 `PANEL_PROVIDERS`，不为之自建映射表；说明行文案由 15.2 的键决定，本票只下发数据。
  3. **14.1 留存的跨票缺口未动**（属 14.3）：`src/client/behaviors/instance-kind.ts` 的 `isInstanceBroken` 仍以 `providerCandidates` 判损坏，需 14.3 改用 known/nknown 口径；本票按边界未触碰。
  4. 未改候选表过滤逻辑（14.1）、未改损坏态判定（14.3）、未改发现逻辑（13）；`tasks.md` 未改；无提交、无 `git add`。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: 本文件 + `task-back/impl-14.2.log`

## 证据明细

### 1. 口径（裁决后）

`providerUnavailable` = **DSH 模型配置里当前存在的通道**（`HarnessActiveProviders.activeRoutes`）中不进 `providerCandidates` 的那部分：

| 情形 | 判据 | `reason` | `providerId` / `label` |
| --- | --- | --- | --- |
| 面板无取数通道（`tokenrouter` / `deepseek-modlens` / `zai`…） | 通道名不在 `HARNESS_TO_PANEL` | `'unsupported'` | 通道名原值 / 通道名原值 |
| 面板内但凭据不可解析 | 映射到面板成员且不在候选表 | `'no-credentials'` | 面板 id / `PROVIDER_LABELS` |

三条不变量：
- **互斥**：不可选判据直接读 `buildProviderCandidates` 的产出（`Set` 成员判定），不另算凭据判据 ⇒ 两表无重叠、无第二份凭据解析。
- **同源**：只读 handler 已取的 `active`；`getActive()` 调用次数不变（X3 钉住 = 1）。
- **账号条目**：`llm-deepseek-account` 发现面本就不探测，故两表都不出现（X5 钉住）。

### 2. 五处契约（逐一对上）

| # | 契约面 | 文件 | 落点 |
| --- | --- | --- | --- |
| 1 | host 状态视图产出 | `src/routes/state.ts` | `buildProviderUnavailable`；handler 内 `providerCandidates` / `providerUnavailable` 一次构造 |
| 2 | 路由面契约 | `src/routes/shared/route-face.ts` | `getActive()` 文档口径改为「一次组装内单次取用」（原注释「不参与成员判定…只用于 `activeHarnessRoutes` 副信息」已与实况不符） |
| 3 | 协议类型 / 状态视图类型定义 | `src/shared/protocol.ts`、`src/shared/types.ts` | `ProviderUnavailableView`（`providerId: string`）+ `providerUnavailable?:` 可选声明 + `StateView` 必填覆盖 |
| 4 | 浏览器侧归一层 | `src/client/behaviors/api.ts` | `isProviderUnavailable`（不套候选表谓词，否则 `unsupported` 整档被滤掉）+ 缺键/非数组 → `[]` |
| 5 | 浏览器侧状态默认值与投影 | `src/client/behaviors/store.ts` | `CostPanelState` 字段、`EMPTY_STATE` = `[]`、`freezeState` 冻结、`pollBalances` 投影 |

### 3. 用例面（新增 17 例）

`tests/routes/state-provider-unavailable.spec.ts`（11 例，发现输入一律经真源 `parseHarnessSettings` 现算）
- T1 类型面：`StateView.providerUnavailable` 必填、`providerId` 是 `string`、`reason` 是两值闭集
- U1 混合样本 → `unsupported`（`tokenrouter`）与 `no-credentials`（`command-code`）**各恰一条**，字段逐项正确
- U2 整表逐项等于真源现算（含顺序 = 路由字典序、两种 label 口径）
- U3 只有面板外通道 → 候选为空、不可选一条 `unsupported`（**该例在「以 known 为源」的实现下必红**，即数据源的判别点）
- U4 全家凭据都不可解析 → 面板成员逐家 `no-credentials`，`tokenrouter` 仍为 `unsupported`（不改档）
- U5 差集为空（含空发现）→ `"providerUnavailable":[]` 键恒在
- X1 互斥：三份发现输入 × 三种凭据面，候选 ∩ 不可选 = ∅
- X2 完备：两表合并 = 全量路由按映射表归一的键集（不重不漏）
- X3 一次组装 `getActive()` 恰 1 次
- X4 改动发现输入 → 候选/不可选/`activeHarnessRoutes` 同时变化
- X5 账号条目不进两表、也不进 `providers[]`

`tests/client/behaviors/provider-unavailable.spec.ts`（6 例）
- N1 旧宿主缺该键 → 归一层落 `[]`（非 `undefined`），键在
- N2 两档样本逐项透传（**含面板外通道名**，证明没套 `isPanelProviderId`）
- N3 非数组 / `null` / 脏行（空 id、未知 reason、缺字段、数字 id）→ 降级不抛错，坏行丢弃、好行保留
- S1 `EMPTY_STATE.providerUnavailable` = `[]`
- S2 旧宿主响应 → `reload()` 后 store 投影为 `[]`，`status: 'ready'`、无 `lastError`、不崩
- S3 带该键 → 同序投影且 `Object.isFrozen` 为真

### 4. 命令实测

```
pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 <两条新 spec>   → 实现前 RC=1：Tests 15 failed | 2 passed (17)
                                                                               → 实现后 RC=0：Tests 17 passed (17)
pnpm -C packages/dsh-cost-panel typecheck                                      → RC=0
pnpm -C packages/dsh-cost-panel test                                           → RC=0：Test Files 59 passed (59) / Tests 1387 passed (1387)
pnpm exec oxfmt <10 文件>                                                       → RC=0
pnpm run fmt:check                                                             → RC=0：All matched files use the correct format（616 files）
```
