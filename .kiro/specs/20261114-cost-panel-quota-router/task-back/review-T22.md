---
VERDICT: APPROVED
TASK: T22
RC: 0
EVIDENCE: task-back/impl-T22.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.2（回执 T22）· 第 2 轮复评（整改后）
- MECHANICAL_RESULTS:
  - Tests: PASS — `pnpm -C packages/dsh-cost-panel test` RC=0，`Test Files 66 passed (66)` / `Tests 1685 passed (1685)`（评审自跑，`/tmp/r2-test.log`）
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` RC=0（`tsc --noEmit` 无输出，`/tmp/r2-tc.log`）
  - Lint: PASS — `oxlint --deny-warnings` 两文件 RC=0，`Found 0 warnings and 0 errors.`（`/tmp/r2-lint.log`）
  - TBD/TODO grep: CLEAN — `route-config.ts` 与 `route-config.spec.ts` 零命中
  - Secrets grep: CLEAN — `apiKey|secret|token|password` 零命中
  - Static checks: PASS — `import type` 用于 `RouteInstanceView`（无 type-only 当值用）；`shared/route.ts` 的 `ROUTE_WINDOWS` / `LIMIT_MODES` / `DEFAULT_*` 均为真实值导出；无新运行时依赖
  - Boundary: WITHIN — `git status --porcelain -uall` 仅 `src/behaviors/route-config.ts`、`tests/behaviors/route-config.spec.ts` 与 `task-back/` 两回执；两文件都在 design「New Files」清单内
  - Boundary audit: CLEAN — 未碰 `routes/` `tools/` `client/` `shared/` 文档 版本号 `tasks.md`；依赖方向 `shared/ ← behaviors/route-config.ts ←(type) behaviors/route.ts`，无反向依赖 client，未把下游职责（HTTP 码、判定、刷新）拉进本模块
  - RED phase: VERIFIED — `impl-T22.log` [1] RC=1 `Tests 4 failed | 39 passed (43)`，四条失败逐条对应第 1 轮 FINDING 1–4 的现象（`'custom-99' vs 'route-1'`、投影仍 `[e1,e2]`、`writes` 长度应为 0 实为 1、未知实例返回现状不等）

### 第 1 轮 FINDINGS 逐条核实（全部 FIXED）

1. **[原 Critical] `moveEntry` 按持久化下标换位** → FIXED。`:354-379` 改为在 `project()` 上判定相邻与换位，再把投影顺序回写可见槽位、悬空条目原槽不动。用例 `:432` 断言投影 `['e2','e1']` 且落盘 `['e2','ghost','e1']`；评审独立探针 P1（`[g1,e1,g2,e2,g3]` + `moveEntry(e2,-1)`）实测 `projection=[e2,e1] persisted=[g1,e2,g2,e1,g3] writes=1` — 多悬空交错下投影确实改变、悬空条目不动、恰好一次写入。
2. **[原 Important] 边界「空操作」仍落盘** → FIXED。边界判据取投影首末（`:359-361`）；用例 `:449` 断言两个方向 `writes` 长度 0；探针 P2（可见末条已到投影末尾再下移）实测写入增量 0。
3. **[原 Important] 载荷可覆盖生成 id** → FIXED。`:312` 为 `normalizeEntry({ ...input, id: makeEntryId(before) })`；用例 `:267` 断言 `route-1` 且落盘 `['route-1']`；探针 P3 载荷 `{id:'x', priority:9}` 实测 id=`route-1`、落盘键仅 `id/instanceId/model/window`（`priority` 亦被归一丢弃）。`updateEntry` 的 id 不可变（`:327-333`，用例 `:319`）与探针 P4 一致 —— 无任何路径能把载荷 id 写进盘。
4. **[原 Important] `setLimitMode` 不校验实例、凭空造孤儿键** → FIXED（行为侧完整）。`:387-389` 加 `nonEmptyString` + `instanceExists`，不落盘不造键；用例 `:500` 断言返回与落盘均无该键、`writes` 0；探针 P6 实测未知实例写入后 `limits={gone:'unavailable'}`（既有孤儿键未受污染）、`writes=0`。
5. **[原 Important] 回执「逐字对齐 design Service Interface」失实** → FIXED（取方案②）。`impl-T22.md` 已无「逐字对齐」表述，改在 `### CONCERNS` 明列 design 364-369 函数面 vs 实现工厂面，并给出三条偏离理由与「不改 design 的理由」。
6. **[原 Suggestion] 归一侧两条小口径未覆盖** → FIXED。`:140` 空串限制模式键保留、`:349` 思考等级写 `null` 即清键，两例钉死现状，与 `### CONCERNS` 的残留声明一致。

### 新 FINDINGS（本轮独立审出，均非阻塞）

1. **[Suggestion] 同文件两处注释对「未知实例」的 HTTP 推断互斥，且都不可由返回值推出** — `:30-31` 写「参数层面的非法（未知实例、越界 `delta`）……端点据此回 200 而不是 400」，`:119` 写「未知实例为幂等空操作（不造孤儿键，端点据此回 409）」。真源是 design 427（`/entries` 409 实例不存在）与 553/554。实测本模块对「未知实例」与「同值重写」返回同一份配置（探针 P5：同值重写 `writes=0`），返回值**不能**区分 409 与 200，故 `routes/route.ts` 必须自己对实例列表判码。建议把两处注释统一为「本模块不抛错、不落盘、返回现状；HTTP 码由端点按 design 553/554 自行判定」，并同步用例标题 `:500` 的括注（该表述源自第 1 轮 R3 的措辞，行为侧无缺口）。
2. **[Suggestion] id「删除后不复用」有未写明的前置：每进程单例 store** — `issuedSeq` 记在 `createRouteConfig` 闭包里（`:272`），只在同一 store 长活时成立；跨进程重启后 `nextSeqFrom` 只从现存条目推最大值，删过最大号条目再重启新增会复用该号。design 的 `RouteConfig` 无持久化计数器字段（471-472），绝对口径本身不可完全实现。建议在 `RouteConfigDeps` / 工厂注释写明「每进程一个 store」前置，并把该口径带到 3.1 与特性级校验。
3. **[Suggestion] 变动路径缺「只写一次」的显式断言** — `:380` / `:386` 两个正常换位用例未断言 `writes` 长度，只有 `:432` 钉了持久化顺序。实现结构上每调用至多一次 `deps.write`（`:275-278`），建议在一条变动用例补 `expect(writes).toHaveLength(1)`，防 3.1 复用后回归成逐条写。
4. **[FYI] 被拒的新增也消耗一个序号** — `makeEntryId`（`:312`）在 `:316` 的载荷/实例校验之前求值，落下一个永不出现的 id 空档（如 `route-1` 从未存在、下一条为 `route-2`）。不与 design 378「稳定、删除后不复用」冲突，无需改；3.1 若要连号才需调整求值顺序。
5. **[FYI] design 364-369 仍是函数面签名**，实现为工厂面；本轮按第 1 轮 R5 方案②只改回执档，design 侧未同步 —— 3.1 实作以工厂面为准，该差异应在特性级校验（`kiro-validate-impl`）收口。

- REMEDIATION: 无（本轮 APPROVED）。上列 `Suggestion` / `FYI` 建议在 3.1 开工前由同文件 owner 收口注释，不构成再次驳回条件。
- SUMMARY: 第 1 轮四条必修（含同根因的 Critical + Important）已逐条修好并有断言与独立探针双重证据，本轮未见新的行为缺口、边界越界或口径破裂，判 APPROVED。

## 证据明细

- 门禁（评审自跑，不复用实现者日志）：typecheck RC=0（`$ tsc --noEmit` 无输出）；全量 test RC=0 `Test Files 66 passed (66)` / `Tests 1685 passed (1685)`（与回执「1679→1685，差值 = 本票 +6」一致）；`oxlint --deny-warnings` 两文件 RC=0。日志 `/tmp/r2-tc.log`、`/tmp/r2-test.log`、`/tmp/r2-lint.log`。
- 独立探针（临时 spec，跑完已删，工作区复归 4 项）：P1 `projection= [e2,e1] persisted= [g1,e2,g2,e1,g3] writes= 1`；P2 第二次下移 `writes` 增量 0；P3/P4 载荷 `id`/`priority` 杂键既不进返回值也不进落盘，落盘键仅 `id/instanceId/model/window`；P5 同值重写 `writes= 0`；P6 未知实例写入 `limits= {gone:'unavailable'}` / `writes= 0`；P7 对悬空条目 id 移动 `writes= 0`。`Tests 6 passed (6)` RC=0。
- 规格对账：design 355-357（三条归一规则、顺序即唯一真源、悬空剔除在读取时做）、364-373（后置条件与 `moveEntry` 边界幂等）、378（id 由本模块生成）、471-483（字段约束与孤儿键口径）、427/553/554（错误码真源）；requirements 1.1 / 1.5 / 2.1 / 3.6 / 4.1 / 4.2 / 4.3 逐条对照，均有可观察行为承载（3.6 由 `:481`「写入即在下一读可见、不经缓存」承载）；tasks 2.2 四句验收（五入口返回整份配置 / 四条归一 / 首末幂等 + 无 `priority` 字段 / 边界 `behaviors/route-config`）全部成立。
- 文件面：`git status --porcelain -uall` = `route-config.ts`、`route-config.spec.ts`、`task-back/impl-T22.md`、`task-back/review-T22.md`；无越界文件、未提交。
