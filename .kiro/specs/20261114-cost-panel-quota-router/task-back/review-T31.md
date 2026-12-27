---
VERDICT: APPROVED
TASK: T31
RC: 0
EVIDENCE: task-back/review-T31.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.1（回执 T31）· 第 2 轮复评（按第 1 轮 REMEDIATION R1–R7）
- MECHANICAL_RESULTS:
  - Tests: PASS — 评审自跑 `pnpm -C packages/dsh-cost-panel test` RC=0，`Test Files 68 passed (68)` / `Tests 1739 passed (1739)`（`/tmp/rv2-t31-test.log`；上轮 1727 + 本轮 12）
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` RC=0（`tsc --noEmit` 无输出，`/tmp/rv2-t31-tc.log`）
  - Lint: PASS — `npx oxlint --config .oxlintrc.json --deny-warnings` 本票 9 个改动文件：`Found 0 warnings and 0 errors.`
  - TBD/TODO grep: CLEAN — 9 个改动文件 `TBD|TODO|FIXME|HACK|XXX` 零命中
  - Secrets grep: CLEAN — `sk-[A-Za-z0-9]{8,}` 零命中
  - Static checks: PASS — 无 type-only 当值用、无新运行时依赖；`routes/` 未反向 import `client/`；`HarnessDiscovery` 取自既有 `behaviors/harness-providers.ts`
  - Boundary: WITHIN — 9 文件：`src/routes/route.ts`（新）、`src/routes/index.ts`、`src/routes/shared/{config-write,route-face}.ts`、`src/index.ts`（路由装配段）、`tests/{routes/route.spec.ts, routes/shared/config-write.spec.ts, routes/index.spec.ts, behaviors/apply.spec.ts}`；`behaviors/`、`client/`、`tools/`、`docs/`、`design.md`、`tasks.md`、版本号零改动
  - Boundary audit: CLEAN — 新增的两个触点（`route-face.ts` 的 DI 面、`config-write.ts` 的路由写缝）都只服务本面，未把 route 领域概念推进取数/调度边界；无新的共享所有权
  - RED phase: VERIFIED — `impl-T31.log:5-17` 实现缺席（`Cannot find module …/routes/route.ts` / `Failed to resolve import "./route.ts"`，`Test Files 20 failed | 48 passed`，`RC=1`）；`:18-69` 实现就位、整改断言未满足（`Tests 7 failed | 1732 passed`，`RC=1`，7 条逐一对上 F2/F3/F4）；`:72-85` GREEN 四段 `RC=0`
- FINDINGS:
  1. **FYI（F1 已闭环）** — RED 证据此前缺失、本轮补齐且可核验：两段红（缺实现 / 缺整改）+ 一段绿，失败条数与用例名逐条对应（`impl-T31.log:16-26` 与 `tests/routes/route.spec.ts:755,782,791,807,823`）。判据是失败确实由被整改的行为产生，而非改测试凑红：RED 段 2 的 7 条里，5 条是「发现只取一次 / 候选非空」类，2 条是「缺 `awaitRouteWrite` 应 500」类，与我上轮 FINDINGS 3/4 一一对应。
  2. **FYI（F2 已闭环，附 2 条建议）** — `config-write.ts:110-130` 由单槽 last-wins 改为 FIFO（`write` push / `settled` shift）。配对依据成立：端点的 `route-config` 写入口与 `commitWrite` 的 `awaitWrite()` 之间**无 await 边界**（`routes/route.ts:588-600`），同一同步段内 push→shift 恒等。用例 `config-write.spec.ts:126-147` **真能区分 last-wins**：旧实现下第一个 `settled()` 会取到第二次写的 promise（成功），`rejects.toBe(boom)` 必红；第三句还钉住「无在途写不重复上报」。
  3. **FYI（F3 已闭环）** — `writeSurfaceOf`（`routes/route.ts:447-452`）把 `awaitRouteWrite` 与另外三项同档 fail-closed，且判定发生在读 body 与任何写之前；读端点仍只用 `surfaceOf`（`:516`），用例 `route.spec.ts:807-838` 三面齐备（缺写面 → 500 且写缝零调用；读面 200 不受影响）。
  4. **FYI（F4 已闭环）** — 读组装点改为单次发现：`getDiscovery?.() ?? {...deps.getActive(), models: []}`（`routes/route.ts:524`），`models`、`instances[].broken` 与缺内存态时的补算共用它（`:525-537`）；用例 `route.spec.ts:755-799` 用两个独立计数器钉住 `discoveries()===1`、`activeCalls()===0`（非空 / 空列表 / 第二次读各一条），是真断言不是形式断言。组合根侧 `evaluator.getActive` 改 `probe.getActive()`（`src/index.ts:401`），与调度器 tick 的 `probe.refreshActive()`（`:421`）同源，`onRound` 不再多发一次发现。
  5. **FYI（F5 已上报，等待 spec 裁定；不构成本票阻断）** — `resolveRouteTier` 注释（`routes/route.ts:195-218`）已删掉失实等价句，按事实写明「取首个实例 provider」「`offPeak: null` → `peak`，与 `/state` 的 `flat` 不同口径」；两条用例钉住现状（`route.spec.ts:868-893`）。`design.md` 未被改动（`git status` 实读只有 `task-back/*` 两个未跟踪文件），CONCERNS 1 给了两个互斥选项且未代选——符合本仓「决策归属」口径。**复评意见**：这是 design 的实质空缺，须在 4.x `route-panel` 消费 `tier` 之前裁定（否则混装实例下「仅闲时」条目会在闲时被判 `out-of-window`，用户可观察）；两个选项我都认可，倾向 ①（有闲时窗口的实例才参与全局档位），②会改动 `RouteVerdict.tier` 的类型域、波及 3.4 工具投影与客户端标签，代价更大。
  6. **FYI（F6 已上报，等待 spec 落笔；不构成本票阻断）** — 判定抛错分支取「如实记录 + 用例钉住」：`commitWrite`（`routes/route.ts:459-491`）两段失败口径分开写明，用例 `route.spec.ts:846-861` 断言「落盘已发生（配置=已写入值）+ 内存态不覆盖 + 500 `internal-error`」。CONCERNS 2 把「配置保持原值」收窄到 400/409/落盘失败并请求 design `Error Categories` 补行；补偿回滚确需 `behaviors/route-config` 的写回缝，本票不动是对的。**复评意见**：在 design 落笔前，本票只对 400/409/落盘失败三类负「配置保持原值」责任；该口径必须在特性级校验前由 spec 补齐。
  7. **Suggestion（FIFO 的残余风险，非阻塞）** — 配对依赖「push 与 shift 之间不抛异常」。若 `route-config` 的 `commit()`（`behaviors/route-config.ts:275-278`）在 `deps.write(after)` **之后**、`project(after, deps.instances())` 处抛出（如 `getConfig()` 失败），端点 catch 回 500，但那次 push 会永久留在队首，此后每个请求都取到别人那一次 → 逐次错位。硬化方式：让 `write()` 返回本次 promise 并由端点直接 await（队列只做兜底），或在端点 catch 里清队。低概率，但一旦发生是静默成功/误报 500。
  8. **Suggestion（测试面）** — 并发配对只在写缝层证明（`config-write.spec.ts:126-147`），没有端点级「两个 POST 交错、A 失败只 A 收 500、B 仍 200」的用例；`route.spec.ts` 的替身虽已改 FIFO，但只用单请求路径。建议补一条端点级交错用例，把「同一同步段配对」这条不变量也钉在端点侧。
  9. **FYI（既有窗口，非本票引入）** — 读端点的 `instances[].broken` 取本次刷新的快照，而 `verdict` 取上一轮 tick 的结论，两次刷新之间两者可能短暂不同口径；上轮已登记，本轮未变，不新增风险。
  10. **Suggestion（文档面，非阻塞）** — `docs/limits/cost-panel.md:46` 仍写「四条 REST 路由」，归文档票（7.4 / 收尾）。F7 的三处注释已就地改对：`routes/index.ts:1-10`（五个动作 / 七条路由 / 导入集合补 `route.ts`）、`route-face.ts:1-6`（五个动作）、`src/index.ts:56`（七条）。
- REMEDIATION: 无（APPROVED）。非阻塞项按上列处置：FINDINGS 7/8/10 可并入后续票；FINDINGS 5/6 的两项 spec 待裁定在特性级校验前由控制器交回 spec 侧落笔，本票代码不再改动。
- SUMMARY: 七项整改逐条核实到位——RED 两段红可复现、FIFO 配对有用例能区分旧语义、写面 fail-closed 且读面不受影响、读组装点单次发现并带计数器断言、F5/F6 以「如实注释 + 钉现状用例 + CONCERNS 上报」收口且未擅改 design；门禁自跑 typecheck RC=0、全量 68 文件 / 1739 例 RC=0，无边界外改动。
