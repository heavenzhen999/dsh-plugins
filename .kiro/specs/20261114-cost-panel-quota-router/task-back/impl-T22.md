---
STATUS: READY_FOR_REVIEW
TASK: T22
RC: 0
EVIDENCE: task-back/impl-T22.log
---

## 变更摘要

- **R1（FINDING 1+2）**：`moveEntry` 改在**投影**上判定相邻并换位，再把投影顺序写回持久化的可见槽位、悬空条目原槽位不动（`route-config.ts:350-379`）；首末边界取投影首末。`[e1, ghost, e2]` 上移一次投影即变 `[e2, e1]`；`[e1, ghost]` 可见末条下移、`[ghost, e1]` 可见首条上移均为零写入。
- **R2（FINDING 3）**：`addEntry` 归一改 `{ ...input, id: makeEntryId(before) }`（`:312`），生成 id 位于展开之后，载荷自带 `id` 不再入盘。
- **R3（FINDING 4）**：`setLimitMode` 加 `instanceExists` 校验（`:387`），未知实例不落盘、不造孤儿键，与 `addEntry`/`updateEntry` 同口径，端点 3.1 据此回 409；空串键与既有孤儿键口径不变。
- **R4**：spec 补 4 例（悬空条目 × 上移、悬空条目 × 边界零写入、载荷 id 覆盖、未知实例写限制模式），实现未改时 4 例全红、改后全绿；另补 2 例钉死 REVIEW FINDING 6 的两条口径（空串限制模式键保留、思考等级写 `null` 即清键）。
- **R5**：取方案②——不改 design，改回执表述：删去「逐字对齐 Service Interface」，改为「签名形态偏离及理由」，落档见下 `### CONCERNS`。
- 门禁：typecheck RC=0；全量 test RC=0（66 文件 / 1685 例，较上一版 +6 = 本票新增）；lint 0 警告；边界仍只两文件。

## 证据明细

### 整改逐条落点

| 条目 | 测评点 | 落点 | 判据 |
|---|---|---|---|
| R1 | FINDING 1 上移失效 / FINDING 2 边界仍落盘 | `src/behaviors/route-config.ts:350-379` | `index`/`target` 取自 `project()`；`reordered` 回写可见槽位，`visible` 集合外的持久化条目原样保留 |
| R1 注释面 | 契约表述 | 同文件 `:111-118`（`moveEntry` 接口注释） | 「相邻」显式声明按投影判定、悬空条目不占位次 |
| R2 | FINDING 3 id 被载荷覆盖 | `:310-314` | `{ ...input, id: makeEntryId(before) }` |
| R3 | FINDING 4 未知实例造孤儿键 | `:382-390` | `!nonEmptyString(...) \|\| !instanceExists(...)` → 返回现状、不 `write` |
| R5 | FINDING 5 回执表述不实 | 本文件 `### CONCERNS` | 偏离有理由、已落档；design 未改 |

### RED → GREEN

- RED（实现未改，只加用例）：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 tests/behaviors/route-config.spec.ts` → **RC=1**，`Tests 4 failed | 39 passed (43)`。四条失败分别是
  - `载荷不能覆盖生成的 id` → `expected 'custom-99' to be 'route-1'`（FINDING 3）
  - `持久化含悬空条目时按投影判定相邻` → `expected [ 'e1', 'e2' ] to strictly equal [ 'e2', 'e1' ]`（FINDING 1）
  - `悬空条目不影响边界判定` → `expected [ { …(2) } ] to have a length of +0 but got 1`（FINDING 2，`writes` 应为 0 实为 1）
  - `未知实例不造孤儿键` → 返回配置与现状不等（FINDING 4）
- GREEN（实现改完）：同命令 **RC=0**，`Tests 43 passed (43)`；基线 37 → 43。

### 门禁实测

- `pnpm -C packages/dsh-cost-panel typecheck` → **RC=0**（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-cost-panel test` → **RC=0**，`Test Files 66 passed (66)` / `Tests 1685 passed (1685)`；上一版 1679，差值恰为本票新增 6 例。
- `pnpm exec oxlint --deny-warnings <两文件>` → **RC=0**，`Found 0 warnings and 0 errors.`。
- 日志：`task-back/impl-T22.log`（RED/GREEN/门禁/边界逐段摘录），机器日志 `/tmp/t22c-red.log`、`/tmp/t22c-green.log`、`/tmp/t22-tc.log`、`/tmp/t22-test.log`、`/tmp/t22c-lint.log`。

### 边界

`git status --porcelain -uall` 仅 `src/behaviors/route-config.ts`、`tests/behaviors/route-config.spec.ts`（外加本回执/日志与评审件）。未碰 `routes/`、`tools/`、`client/`、`shared/`、文档、版本号；未改 `tasks.md`；未提交。

### CONCERNS

**R5 取方案②：签名形态偏离 design 364-369，不回改 design。** 回执据此更正上一版的失实表述——**不是**「逐字对齐 Service Interface」，而是：

- design 给的是模块级函数 `readRouteConfig(instances)` / `addEntry(input)` / `updateEntry(input)` / `removeEntry(id)` / `moveEntry(input)` / `setLimitMode(input)`；
- 实现是工厂 `createRouteConfig(deps): RouteConfigStore`，`readRouteConfig()` 无参、实例列表由 `deps.instances()` 现取。

偏离理由（三条，均不改变对外语义）：① deps 注入才可测——`read`/`write`/`instances` 三个替身即可覆盖全部归一与落盘分支，无需起宿主配置面；② 与同包既有的 `createUsageIndex` / `createRollup` / `createCredentialStateReader` 同一形态，包内一致；③ `deps.instances()` 现取贴合 `R-1-HS-CFG-3`（设置页改值后下一次写入口即见），若按 design 把 instances 作形参，调用方得自己每调现取，等于把真源外移。

选择不改 design 的理由：改 design 会与同节其它模块（`usage-index` 等工厂形态）产生口径分裂，且 3.1/3.2 的端点在读这份 design 时已按函数面写，单改这一节留下「design 一套、实现一套」的残余风险最小化路径是改回执。若评审坚持 design 为唯一真源，本纠正可扩为 design 364-369 的改写，但那属文档面，超出本票 `_Boundary: behaviors/route-config_`，需另开票。

**残留（未纳入本次整改，供 3.1 端点复用时决断）**：`normalizePersisted` 保留空串键 `limitModeByInstance['']`（已补用例钉死现状）；`updateEntry` 对 `reasoningEffort: null` 视同清键（已补用例钉死现状）。二者均不改规格。
