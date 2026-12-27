---
STATUS: READY_FOR_REVIEW
TASK: T31
RC: 0
EVIDENCE: task-back/impl-T31.log
---

> 第 2 轮（按 `task-back/review-T31.md` 的 REMEDIATION R1–R7 整改）。RED 记录见
> `RED_PHASE_OUTPUT` 段，原始输出见 `task-back/impl-T31.log` 的 `== 1. RED ==` / `== 2. RED ==`。

## 变更摘要

- R1/F1 补真实红态：先移走 `src/routes/route.ts` 跑全包（RC=1，20 文件失败），再恢复实现、只带整改断言跑出 7 条失败（RC=1），整改后转绿；三段原始输出落盘。
- R2/F2 `createRouteConfigWriter` 的落盘等待从单槽 last-wins 改 FIFO 队列（`write` push / `settled` shift）：每个写请求只等自己那一次，失败不串号。
- R3/F3 新增 `writeSurfaceOf`：`awaitRouteWrite` 与另外三项同档 fail-closed（写端点缺省 → 500 `internal-error`，且不发起落盘）；读端点不受影响。
- R4/F4 读组装点改单次发现：`getModels` 换成 `getDiscovery`（`HarnessDiscovery`），`models` / `broken` / 缺内存态时的补算共用一份快照；判定装配的 `getActive` 在组合根改读探针缓存快照，`onRound` 不再多发一次发现。
- R5/F5 删掉失实等价注释：按事实写明「档位取首个实例 provider」「`offPeak: null` → `peak`，与 `/state` 的 `flat` 不同口径」，并用两条用例钉住现状；档位来源属规格空缺，见 CONCERNS 1。
- R6/F6 判定抛错分支取「如实记录 + 用例钉住」：500 `internal-error` 且配置为**已写入值**（无补偿写入口，回滚需越界改 `behaviors/route-config`）；保证收窄见 CONCERNS 2。
- R7/F7 注释同步：`routes/index.ts` 头注「四条」→「五个动作 / 七条路由」并补 `route.ts`；`src/index.ts:56`「四条」→「七条」。
- 门禁：typecheck RC=0；test RC=0（68 文件 / 1739 例 = 上轮 1727 + 本轮 12）；oxlint 0 告警；oxfmt 通过。边界内 7 文件，`client/`、`tools/`、`docs/`、版本号、`tasks.md`、design 未动。

## 证据明细

### RED_PHASE_OUTPUT（可核验，两段）

| 段 | 做法 | 结果 |
| --- | --- | --- |
| 1 | `mv src/routes/route.ts /tmp/` 后跑 `pnpm -C packages/dsh-cost-panel test` | `RC=1`，`Test Files 20 failed \| 48 passed (68)`，`Tests 20 failed \| 1533 passed (1553)`；失败面为 `Cannot find module …/src/routes/route.ts` 与 `Failed to resolve import "./route.ts" from "src/routes/index.ts"`（实现缺席即整面不可用） |
| 2 | 恢复实现，只带本轮整改断言（未改 `src/`） | `RC=1`，`Test Files 2 failed \| 66 passed (68)`，`Tests 7 failed \| 1732 passed (1739)` |

第 2 段 7 条失败的归属（每条都对应一处整改，整改后逐条转绿）：

| 失败用例 | 归属 |
| --- | --- |
| `config-write · 两次写交错：落盘等待与各自那一次配对，失败不串到别人身上` | F2（单槽 last-wins：第一个 `settled()` 拿到第二次写） |
| `routes · 200 + 五段：config / verdict / tier / models / instances` | F4（读组装点不再走 `getModels`，候选恒空） |
| `routes · GET 的 models 与 instances.broken 同源：一份发现快照，只取一次` | F4（`discoveries()` 期望 1，实际 0） |
| `routes · 空列表同样只取一次发现（按需取数不等于跳过组装）` | F4（同上） |
| `routes · 内存态已在：读端点不重算，但发现快照照旧只取一次` | F4（同上） |
| `routes · 条目写端点缺 awaitRouteWrite → 500 internal-error，且一个字节都不落` | F3（缺省 fail-open，实际 200） |
| `routes · 限制模式写端点缺 awaitRouteWrite → 500 internal-error` | F3（同上） |

F5 / F6 的两组用例属**钉现状**（无行为变更）：`offPeak: null → peak`、混装首实例 → `offPeak` 条目闲时
`out-of-window`、判定抛错 → 500 且配置为已写入值——三条实现即绿，红态不适用，故不冒充红态证据。

### GREEN（整改后，硬门禁实跑）

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0`（`tsc --noEmit` 无输出） |
| test | `pnpm -C packages/dsh-cost-panel test` | `RC=0`，`Test Files 68 passed (68)` / `Tests 1739 passed (1739)` |
| lint | `npx oxlint --config .oxlintrc.json --deny-warnings`（本票 7 文件） | `Found 0 warnings and 0 errors.` `RC=0` |
| fmt | `npx oxfmt --check packages/dsh-cost-panel/src packages/dsh-cost-panel/tests` | `All matched files use the correct format.` `RC=0` |

### 文件面（本轮整改 7 个，全部在票面边界内；上轮已改的 `tests/routes/index.spec.ts` / `tests/behaviors/apply.spec.ts` 本轮未再变动）

| 文件 | 整改落点 |
| --- | --- |
| `src/routes/route.ts` | `writeSurfaceOf`（F3）；读端点单次发现 + 补算复用快照（F4）；`createRouteEvaluator` 收发现快照入参（F4）；`commitWrite` 两段失败口径与 `resolveRouteTier` 注释（F5/F6） |
| `src/routes/shared/route-face.ts` | `getModels` → `getDiscovery`（F4）；`awaitRouteWrite` 标为写端点必需并写明 fail-closed（F3）；头注「五个动作」（F7 同类） |
| `src/routes/shared/config-write.ts` | `pending` 单槽 → FIFO 队列，`RouteConfigWriteSurface` 契约注释同步（F2） |
| `src/routes/index.ts` | 头注「四条」→「五个动作 / 七条路由」，导入集合补 `route.ts`（F7） |
| `src/index.ts` | `getDiscovery: () => probe.refreshActive()`；判定装配 `getActive: () => probe.getActive()`（F4）；`:56` 四条 → 七条（F7） |
| `tests/routes/route.spec.ts` | 替身改 FIFO 在途队列 + 发现面计数（`discoveries()` / `activeCalls()`）；新增 9 例（F3 ×3、F4 ×3、F5 ×2、F6 ×1） |
| `tests/routes/shared/config-write.spec.ts` | 新增 3 例：并发配对、单次失败上报、缺宿主服务延迟上报（F2） |

### 关键整改的判据（供复评）

1. **F2 配对不变量**：`write()` 把 `run` push 进队列，`settled()` shift 队首；端点的「写入口 → `settled()`」在同一同步段内完成（`commitWrite` 首句即 `await surface.awaitWrite()`），故取走顺序恒等于发起顺序。用例连做三次 `settled()`：第一次 reject（发起方 A 的失败）、第二次 resolve（B 成功）、第三次 resolve（无在途写不重复上报）。
2. **F3 同档 fail-closed**：`writeSurfaceOf` = `surfaceOf` 三元组 ∧ `awaitRouteWrite`；缺失时端点在任何落盘之前回 500，用例断言 `writes` 为空。读端点只用 `surfaceOf`，故缺写面不影响读面。
3. **F4 一次组装一次发现**：`GET /route` 调 `getDiscovery()` 恰 1 次，`activeCalls()` 恒 0（判定、`broken`、补算共用同一份）；两条用例覆盖「条目非空 / 空列表」，第三条钉住「第二次 GET 仍是 1 次且不重算」。组合根把判定装配的 `getActive` 换成 `probe.getActive()`（缓存快照），`onRound` 的重算因此与调度器那一轮 tick 同源且不再多发一次发现。
4. **F5 注释与事实对齐**：`resolveRouteTier` 注释删掉「与 `/state` 的 `tierOf` 同表同默认值」这句不实等价，改写为「同表同默认值，但 `offPeak: null` 的回落不同口径（`/state` 落 `flat`）」并点名「混装首实例 → 闲时仍 `out-of-window`」。
5. **F6 口径**：`commitWrite` 注释与用例同时声明「第 1 段失败 = `write-failed` 且配置原值；第 2 段失败 = `internal-error` 且配置为已写入值」。

### CONCERNS（需 spec 侧裁定，本票不越界改 spec）

1. **F5 规格空缺（阻断复评的实质项）**：design `#### routes/route.ts`（`:424-431`）只写「当前时段取自既有峰谷判定函数」，**未定义全局档位取哪一家的闲时窗口**，也未定义 `offPeak: null` 如何回显。当前实现取「首个实例的 `sourceProviderId`」、`null` 回落 `'peak'`（因 `RouteVerdict.tier` 的类型域 `PriceTierName` 只有 `peak` / `offPeak`，无 `flat`），与 `/state` 的 `tierOf`（`null → 'flat'`）**不同口径**。
   - 建议（择一，需 spec 落笔）：① 全局档位改按「当前配置里**第一个有闲时窗口**的实例」取基准，`null` 家不影响全局档位；② 把 `RouteVerdict.tier` 扩成 `ProviderPriceTierName`（含 `flat`）并在 client 侧不显示忙闲标签，与 `/state` 完全对齐。
   - 本轮已做的最小处置：删掉失实注释 + 两条用例钉住现状（`offPeak:null → peak`；混装首实例 → `offPeak` 条目闲时 `out-of-window`），未自行裁定口径。
2. **F6 保证收窄**：design `Error Categories`（`:553`）写「写入请求参数非法 → 400，配置保持原值」；本次整改把「配置保持原值」的适用范围钉为「400 / 409 / 落盘失败」三类，**判定抛错的 500 `internal-error` 不在其中**（配置为已写入值）。建议 spec 在 `Error Categories` 补一行「落盘成功但判定抛错 → 500 `internal-error`，配置为已写入值、内存态不覆盖」；补偿回滚需 `behaviors/route-config` 增「写回整份配置」的缝，属越界，本轮未做。
3. **F5 附带**：`docs/limits/cost-panel.md:46`「四条 REST 路由」仍待文档票（7.4 / 收尾）更新，本票按边界未动。
