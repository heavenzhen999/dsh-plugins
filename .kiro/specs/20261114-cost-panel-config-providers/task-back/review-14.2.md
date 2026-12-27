---
VERDICT: APPROVED
TASK: 14.2
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 14.2
- MECHANICAL_RESULTS:
  - Tests: PASS — 评审者独立复跑 `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，`Test Files 59 passed (59)` / `Tests 1387 passed (1387)`（22:10 本机实测，与自报一致）。
  - 证据新鲜度: PASS — `task-back/impl-14.2.log` mtime 22:05:57，晚于末次源码改动（`routes/state.ts` 22:05:04）与末次测试改动（`state-provider-unavailable.spec.ts` 22:04:37）；证据产生于当前代码状态之后。
  - Typecheck: PASS — `pnpm exec tsc --noEmit` → RC=0（`tsconfig` 的 `include` 含 `tests/**`，故两处 `StateView` 夹具补行也被类型面覆盖）。
  - Format: PASS — `pnpm exec oxfmt --check`（8 个改动文件）→ RC=0。
  - TBD/TODO/FIXME/HACK/XXX grep: CLEAN — 8 个改动文件 0 命中。
  - Secrets grep: CLEAN — 仅 `tests/routes/state-provider-unavailable.spec.ts` 的三条 YAML 假值（`sk-OPENROUTER` / `sk-COMMANDCODE` / `sk-TOKENROUTER`），形态是占位词而非真实凭据；生产代码侧无任何 key 值出口。
  - Static checks: PASS（typecheck）；抽查无 type-only import 当值用、无未解析全局、无新增运行时依赖（`shared/protocol.ts` 只加类型，`routes/state.ts` 只是把既有 `HARNESS_TO_PANEL` 从 `import type` 改为值导入 + 内联 type 导入，同模块、无循环）。
  - Boundary: WITHIN（附一处建议）—— 改动面 = `routes/state.ts`、`routes/shared/route-face.ts`、`shared/protocol.ts`、`client/behaviors/api.ts`、`client/behaviors/store.ts` + `shared/types.ts`（见 F12）+ `tests/**`。`behaviors/**`、`src/index.ts`、`client/behaviors/instance-kind.ts`、`tasks.md` 零改动。
  - Boundary audit: CLEAN — 14.1 的候选过滤点（`buildProviderCandidates`）与 14.3 的 `broken` 派生（`isInstanceBroken`）均未触碰；未新增发现来源（`getActive()` 组装内调用次数仍为 1，X3 钉住）；无新增跨边界共享所有权。
  - RED phase: VERIFIED（附 F8 的保留）。
- FINDINGS:

  1. **数据源确为发现结果的全量路由，不是 known 求差（FYI，通过）**。`buildProviderUnavailable`（`src/routes/state.ts:112`）遍历 `active.activeRoutes`（`behaviors/harness-providers.ts:526` 的全量路由字典序集合），逐路由 `HARNESS_TO_PANEL[route]`：`undefined` → `unsupported`（`providerId`/`label` 都取通道名原值），有映射且不在候选 `Set` 里 → `no-credentials`（label 取 `PROVIDER_LABELS`）。这不是「known \ selectable 贴标签」：`known`（`activePanels`）只含映射表命中的五家，面板外通道（`tokenrouter` / `deepseek-modlens` / `zai`…）从不进 known，若以 known 为源 `unsupported` 档恒不可达。判别力被 U1（`tokenrouter` 与 `command-code` 各恰一条，字段逐项字面量）与 U3（`activePanels=[]`、`providerCandidates=[]`，但 `providerUnavailable=[{deepseek-modlens, unsupported}]`）钉死，两条均实测绿。

  2. **五处契约逐个对上（FYI，通过）**。(a) `routes/state.ts` 产出：`buildProviderUnavailable` + handler 内候选/不可选一次构造（`:363-364`），不可选判据直接读候选集合（`Set` 成员判定），不另算凭据判据 ⇒ 两表同源互斥、凭据不重复解析。(b) `routes/shared/route-face.ts`：`getActive()` 的口径改为「一次组装内只取一次，候选/不可选/损坏态三处共用」，旧注释「只用于 `activeHarnessRoutes` 副信息」已与实况不符、本次改正；无新增依赖（派生所需输入已在 `deps` 里），见 F14。(c) `shared/protocol.ts`：新增 `ProviderUnavailableView`（`providerId: string`、`label`、`reason` 两值闭集）+ `StateResponse.providerUnavailable?`。(d) `client/behaviors/api.ts`：`isProviderUnavailable` 谓词 + `normalizeStateView` 缺键/非数组 → `[]`。(e) `client/behaviors/store.ts`：`CostPanelState.providerUnavailable`、`EMPTY_STATE` = `[]`、`freezeState` 冻结拷贝、`reload` 投影。逐文件读过，无一处缺。

  3. **缺键落 `[]` 是真用「响应体没有该键」验的（FYI，通过）**。`normalizeStateView(rawState())` 的入参 `rawState()` 本身**不含** `providerUnavailable` 键（`tests/client/behaviors/provider-unavailable.spec.ts:19-30`），N1 断言 `toEqual([])` + `Array.isArray` + `Object.hasOwn` 为真；S2 让 `store.reload()` 吃同一份缺键载荷，断言投影 `[]`、`status: 'ready'`、`lastError: null`。另有 N3 覆盖 `'nope'` / `null` / 脏行（空 id、未知 reason、缺字段、数字 id）降级丢行不抛错，U5 在 host 侧钉住键恒在（正文含 `"providerUnavailable":[]`，含空发现分支）。不是只测「字段存在」。

  4. **两档原因各一条 + 互斥 + 完备（FYI，通过）**。U1 同一响应内 `unsupported` 恰 1 条且字面量等于 `{providerId:'tokenrouter', label:'tokenrouter', reason:'unsupported'}`、`no-credentials` 恰 1 条且 `providerId='command-code'`、label 取 `PROVIDER_LABELS`；U4 反向覆盖「全家凭据都不可解析」→ 面板三家各一条 `no-credentials`、`tokenrouter` 仍 `unsupported` 不改档。互斥由 X1 用 3 份真源解析出的发现输入 × 3 种凭据面（全可解析 / 全不可 / 部分）求交集为空；完备由 X2 断言两表键集合并 = 全量路由按映射表归一后的键集（不重不漏）。X4 证明两表随下一次 `/state` 同时跟随。

  5. **账号类条目排除（FYI，通过）**。`llm-deepseek-account` 不在 `HARNESS_DIRECT_CHANNEL_PROBES`（`harness-providers.ts:73-75`），X5 断言它既不在 `activeRoutes`/候选/不可选，也不在 `providers[]` 快照，且用例的发现输入里**真有**该条目（YAML_MIXED），不是空跑。

  6. **未越界（FYI，通过）**。`git diff` 在 `routes/state.ts` 只有两个 hunk（插入 `buildProviderUnavailable`、handler 提面两行），`buildProviderCandidates` 函数体与文档一字未动（14.1 口径保持）；`client/behaviors/instance-kind.ts`、`behaviors/balance-scheduler.ts`、`behaviors/harness-providers.ts`、`src/index.ts`、`tasks.md` 零改动（14.3 的 `broken` 派生与发现逻辑未预判）。

  7. **`providerId` 放宽为 `string` 无残留误用（FYI，通过）**。全仓 `providerUnavailable` 的生产侧消费点只有归一层与 store，二者都把它当不透明只读数组；`isProviderUnavailable` 刻意不套 `isPanelProviderId`（否则 `unsupported` 整档被滤掉，注释已写明理由）。未发现把 `providerUnavailable[].providerId` 当面板成员下标/枚举键使用的地方（`PROVIDER_LABELS`、`PANEL_PROVIDERS` 的索引只出现在 host 侧 mapped 分支内，且 mapped 已收窄回 `PanelProviderId`）。15 的渲染面尚未落地，本次无既有调用方被误伤。

  8. **RED 证据存在且形态吻合，计数不可事后复算（FYI，通过，带保留）**。`impl-14.2.log` 的 RED 段记录了实现前 `state-provider-unavailable.spec.ts` 的 `TypeError: Cannot read properties of undefined (reading 'filter'/'map'/'length')` 与 `expect(state.providerUnavailable).toEqual(...)` 失败，正是「字段尚未下发」的形态，且失败项覆盖 U1–U5/X1/X2/X4（可见 8 条，日志截断后用 `...` 收尾）。两条保留：(a) 日志是自报文件，本会话无法重建实现前树复跑，故「15 failed | 2 passed」的精确计数只能核到量级一致、无法逐条复算；(b) 日志里的行号相对当前 spec 有 3–4 行偏移，说明 RED 之后 spec 有小幅编辑（注释/夹具），不影响结论。判别力另由我独立复核：去掉该字段后 U1/U2/U3/U4/X1/X2 会因 `undefined` 直接抛错，测试不会「假绿」。

  9. **门禁证据新鲜且已独立复现（FYI，通过）**。自报 `1387 passed` / `typecheck RC=0` / `fmt:check RC=0`；我在当前树上重跑三项全部 RC=0，数字逐项吻合（见 MECHANICAL_RESULTS）。

  10. **设计修正本身自洽（FYI，通过）**。`design.md` 的四处修正互相一致：`ProviderUnavailableView.providerId: string`（:204）、数据源 = 发现结果全量路由并写明「以 known 为源则 `unsupported` 恒不可达」（:218）、集成条 `= DSH 已配置通道 \ selectable`（:222）、校验条（:223）、测试策略两条（:356/:357）与 `tasks.md:290` 一致；`requirements.md:23`（「DSH 模型配置里存在、但未列为候选」）、`design.md:348`（缺席按空数组）、`:371`（面板外通道以 `unsupported` 被点名）全都对得上，未留「known \ selectable」旧口径残留。唯一措辞建议：`:222`/`:357` 的「DSH 已配置通道 \ selectable」是跨键域简写——实际算法要先按 `HARNESS_TO_PANEL` 把路由名归一，再与 `selectable`（面板成员集合）求差。`:218` 已解释了这层含义，故不算矛盾，但下一轮改 design 时建议补半步（Suggestion）。

  11. **未被覆盖的窄边：面板外通道名与面板成员同名时两表可能重叠（Suggestion）**。`unsupported` 的 `providerId` 直接取路由名原值，而四个面板成员 id 本身就是映射表里的路由名（恒等映射）；唯一未被映射的面板 id 是 `deepseek`（路由名是 `deepseek-official`）。若用户把某条 `llm-pi-ai.providers` 路由直接命名为 `deepseek`，该路由 → `{providerId:'deepseek', reason:'unsupported'}`；若同时存在 `deepseek-official` 且凭据可解析，候选表里也有一条 `deepseek`，于是同一个 providerId 同时出现在两表，违反 design「两表互补且互斥」的不变量，并会把有 adapter 的通道标成「面板无取数通道」。X1 的三份夹具没有这种同名碰撞。当前不阻塞（映射表是 13 定的、此形状罕见），但建议在 15 落渲染或 14.3 之前补一条 guard 或 design 明文，例如分类判据改为 `mapped !== undefined || PANEL_PROVIDERS.some((p) => p === route)`（`isPanelProviderId` 是 `client/behaviors/api.ts:183` 的 client 侧私有谓词，host 侧不宜为这条 guard 反向依赖 client）。

  12. **`_Boundary_` / design 的 Modified Files 表漏列 `src/shared/types.ts`（Suggestion）**。本票任务正文要求「契约三处同步：状态视图的类型定义…」，而 `StateView` 定义在 `src/shared/types.ts`（不在 `shared/protocol.ts`），因此改动该文件是任务正文要求的落点；但 `tasks.md:294` 的 `_Boundary` 与 `design.md` 的 Modified Files 表都只写 `shared/protocol`。判断：不构成越界（有任务正文依据、改动仅为新增一个必填字段 + 注释），但两份文档的文件面与任务正文不一致，建议控制器把 `src/shared/types.ts` 补进 14.2 的 `_Boundary` 与 design 的文件表。

  13. **U2 的期望函数与实现同构（Suggestion）**。`expectedUnavailable`（spec:78-101）按同一算法现算期望，单看有同义反复风险；缓解在于 U1/U3/U4 都有字面量断言（providerId/label/reason 逐项、顺序字面量 `['command-code','tokenrouter']` / `['command-code','deepseek','openrouter','tokenrouter']`），实现换数据源或改顺序仍会红。

  14. **route-face 本次只有文档口径更新（FYI）**。`getActive` 的注释从「不参与成员判定、只用于副信息」改为「三处派生态共用同一快照」，接口签名未变。这与 design `:108`「依赖面补不可选条目的派生态」的最小满足一致（派生无需新依赖，输入已在 `deps` 内）；若下游期望接口层面显式声明该派生态，需先在 design 写明形态，不在本票自行发明。

- REMEDIATION: 无（APPROVED）。四条非阻塞动作：(a) 控制器把 `src/shared/types.ts` 补进 14.2 的 `_Boundary` 与 design 的 Modified Files 表（F12）；(b) design `:222`/`:357` 的差集简写补半步「路由名先经 `HARNESS_TO_PANEL` 归一」（F10）；(c) 15 落渲染或 14.3 之前，为「面板外通道名 = 面板成员 id」的碰撞补 guard 或改分类判据（F11）；(d) 转达 15：`providerUnavailable[].providerId` 是 `string` 域，渲染侧不得直接当 `PanelProviderId` 索引 `PROVIDER_LABELS`（面板外通道的 label 已是通道名原值）。
- SUMMARY: `providerUnavailable` 以发现结果全量路由为源、两档原因分档正确、与候选表互补互斥且同源（`getActive()` 单次），五处契约齐全，缺键在归一层与 store 两处都真实落 `[]` 并被「无键载荷」用例钉住，账号类条目不进表，14.1/14.3 面零触碰；1387 例、typecheck、fmt 由我独立复跑 RC=0，design 修正自洽——仅余四条非阻塞建议（类型文件补进边界、差集措辞、同名碰撞 guard、`string` 域不得回退成面板下标）。
