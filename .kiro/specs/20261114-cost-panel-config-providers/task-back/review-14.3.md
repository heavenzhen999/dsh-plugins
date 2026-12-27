---
VERDICT: APPROVED
TASK: 14.3
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 14.3
- MECHANICAL_RESULTS:
  - Tests: PASS — 读落盘证据 `task-back/impl-14.3.log`（第 196–209 行）：`61 passed (61) / 1396 passed (1396)`，`RC=0`，Start 22:33:31；末次源码改动 `routes/refresh.ts` 22:32、末次测试改动 `state-instance-broken.spec.ts` 22:32:39 → **证据晚于末次改动，新鲜**（按 kiro-heaven-custom「同一验证命令只跑一次全量」，未重跑）
  - TBD/TODO grep: CLEAN（改动文件与两个新用例文件均无 TBD/TODO/FIXME/HACK/XXX）
  - Secrets grep: CLEAN（无硬编码密钥；新增字段 `broken` 为派生布尔）
  - Static checks: PASS — `typecheck RC=0`、`lint RC=0`、`oxfmt RC=0`、`fmt:check RC=0`（同日志 213–229 行）
  - Boundary: WITHIN — 任务卡 14.3 **无 `_Boundary:_` 字段**（14.1/14.2 有，见 F8），故按任务语义范围判定：12 个 src + 6 个 tests 全部围绕「broken 派生 / 下发 / 消费」与 props 收窄，无越界文件
  - Boundary audit: CLEAN — 14.1 的候选过滤（`buildProviderCandidates`）与 14.2 的 `buildProviderUnavailable` 逐行未被改写（`routes/state.ts` diff 只增 `broken` 实参与注释）；发现来源仍唯一（`probe.refreshActive()`），无第二份发现来源
  - RED phase: VERIFIED — `task-back/impl-14.3.red.log`：`5 failed | 2 passed (7)`，含 host 侧 B1/B2/B3/B4（`expected undefined to be false`，`broken` 未下发）与 client 侧 `broken=true → 损坏`（`expected false to be true`，旧判定吃候选表）；两场景各有一条 RED（B1=凭据移除不损坏、B3=通道移除转损坏）。C11/C12 未单独留 RED 输出，见 F1
- FINDINGS:

  1. **Suggestion — 缺「14.1 后误判」的端到端 RED 原始输出（C11/C12）**。`impl-14.3.red.log` 只跑了两个新文件（5 红）。场景①真正的端到端判别力在 `tests/client/recovery-three-face.spec.tsx` 的 C11：旧实现里 store 的 `providerCandidates` 为空（凭据被摘），设置卡按其求交会把实例判损坏 → `data-broken` 应为 `'true'` 而断言 `'false'`，**静态推理必红**，但回执未留该条 RED 输出；C12 在旧实现下本就为绿（只是回归保护）。建议后续在 RED 段补记三面用例的原始失败输出，或改为「先改 C11 再改实现」的顺序留证。
  2. **Suggestion — `docs/limits/cost-panel.md` 第 59/61 条已与实现矛盾**。第 59 条仍写「`ConfigProviderCard` 有 `providerCandidates` 可选 prop」「10.2 补一行接线」，第 61 条仍写「client 侧 `isInstanceBroken` 求的是同一份发现快照」。本票把该 prop 删除、client 改为只读下发值，两条描述已不成立（`docs/规范维护.md:82` 要求 limits「随宿主契约变化更新」）。同族的 14.1 / 14.2 / 13 均未回写，属 **feature 级欠账**，建议在 `kiro-validate-impl` 收尾统一更新，不在本票内扩范围。
  3. **Suggestion — 陈旧测试注释与冗余 mock**。`tests/client/components/settings/settings.spec.tsx:318-322` 仍写「缺了这一项 `isInstanceBroken` 会把每张卡都判成损坏」，且 `makeStore` 仍注入已不被消费的 `providerCandidates: candidatesOf(instances)`；注释与数据都成了误导项。
  4. **Suggestion — 调度器注释未同步口径**。`src/behaviors/balance-scheduler.ts:139` 仍写「判据与 `/state` 的 `providerCandidates` 是同一份发现结果」。改注释的位置覆盖了 `harness-providers` / `index` / `store` / `protocol` / 两张卡与弹层，唯独漏了这一处，字面容易被读成「候选表即判据」。
  5. **Suggestion — `broken` 派生表达式两处重复**。`routes/state.ts:230`（`buildInstanceViews`）与 `:387`（`makeStateRoute` 内联）都写 `!isInstanceDiscovered(instance, active)`。判据函数已单一，但表达式两处，将来换口径易漏改；可抽 `deriveBroken(instance, active)`。
  6. **Suggestion — `/refresh` 请求内现发生两次发现**。`refreshNow()` → `tick()` → `executeInstances` 的 `discovery()` 已调一次 `probe.refreshActive()`，路由再调 `deps.getActive()` 一次；两次快照理论上可不同，即回包 `broken` 与同一次刷新里调度跳过判据可能不一致（概率极低，下一次 `/state` 会纠正）。不是「新增来源」（同 `probe.refreshActive()`），但建议复用同一次快照，或加用例钉「回包 `broken` 与调度口径同源」。
  7. **FYI — `instances[].broken` 为可选，且写端点回包不发该键**。`shared/protocol.ts:285` 声明 `broken?: boolean`，缺省语义「不知道 → 不损坏」与旧 host 一致（`isInstanceStateView` 不要求该键，旧 host 实例不会被丢弃，**不崩**）；design.md Data Models / 组件块只说「known 求交派生」，未登记「可选 + 写回包缺席」这一契约细节，实际只在 protocol 注释与 `instances-integration` 的显式差异断言里。集成用例的逐字节比对因此收敛为「配置面比对 + 显式断言 `/state` 有布尔、回包无该键」（`instances-integration.spec.ts` 新增 `configText`/`stripBroken`），属诚实取舍，非掩盖；建议后续回写 design 或在 limits 登记。
  8. **FYI — 任务卡 14.3 缺 `_Boundary:_`**（14.1/14.2 均有），机械边界比对无法执行；本评审按任务正文语义判定 WITHIN。属 spec 卡质量欠账，不归实现。
  9. **FYI — 「照常取数」的自动化证据是投影 + 渲染层**。B1 用 `getInstanceQuota` 替身、C11 用 `setQuota` 模拟 host 本轮读数，未新增 scheduler 级「凭据移除仍发请求」用例；scheduler 判据本票未改（仍 `isInstanceDiscovered`），对偶用例 `scheduler-instances.spec.ts:160`（损坏实例零请求）仍在，风险低。

- **独立核实结论（逐条对应用户给的必须核实点）**：
  1. **口径正确**：唯一判据 `!isInstanceDiscovered(instance, active)`；`isInstanceDiscovered`（`harness-providers.ts:278-283`）函数体只有 `active.activePanels.includes(instance.sourceProviderId)`，**不触碰** `providerCandidates` / `selectable` / `credentialConfigured`；`routes/state.ts` 中该派生与 `buildProviderCandidates(active, credentialStates)` 平行，凭据 Map 只喂候选表，不参与 broken。
  2. **client 误判没了**：全包 `rg 'isInstanceBroken'` 只剩定义（`instance-kind.ts:44`，函数体 `instance.broken === true` 一行）、两处消费（卡片、弹层）与测试；`rg 'providerCandidates' src` 在 client 半区仅剩 `add-provider-dialog` 的第一级候选与 settings 卡的 `providers={state.providerCandidates}`，无「不在候选表 ⇒ 损坏」残留；旧的 `!candidates.some(...)` 已随函数签名一起删除。
  3. **两场景各有用例且红转绿**：场景①= `state-instance-broken.spec.ts` B1（RED 红，`expected undefined to be false`）+ `recovery-three-face.spec.tsx` C11（三面 `data-broken='false'`、无徽标、三面读数 8%/57%/33% 一致）；场景②= B3（RED 红）+ C12（`data-broken='true'`、损坏说明文案、条位 `—`）。C11 的 RED 原始输出缺失见 F1。
  4. **三处同源**：`makeStateRoute` 内 `const active = deps.getActive()` 只取一次（`:356`），候选表、不可选条目、`broken` 三者全部从该 `active` 派生；B4 以 `getActive` 调用计数 `= 1` 钉住。无新增发现来源；`/refresh` 是唯一新增的 `getActive()` 调用点（同源、请求内首次，见 F6）。
  5. **契约**：`broken?: boolean` 可选；旧 host 缺席 → `normalizeInstanceRows` 丢弃非布尔键 → `isInstanceBroken` 得 `false`，**不崩**；`isInstanceStateView` 不要求 `broken`，旧实例不会被过滤掉。与 `design.md:133-140 / 218 / 256`、`requirements.md` 需求 4.1/4.4/4.6 语义一致（4.6「凭据不可解析不改变存在判定」由 B1/B2/C11 三向钉住）；文档未登记「写回包缺席」见 F7。
  6. **不越界**：14.1 候选过滤与 14.2 `providerUnavailable` 的产生逻辑零改动，唯一贴合性改动是 `buildInstanceViews` 增加可选第三参与 `/refresh` 传入一次发现——都是适配，未改语义。
  7. **证据新鲜度**：末次源码 22:32（`refresh.ts`）、末次测试 22:32:39，全量测试起于 22:33:31、`impl-14.3.log` 22:34:20、回执 22:35 —— **门禁 RC 晚于末次改动**。

- REMEDIATION: 不适用（APPROVED）。F1–F6 建议在后续票或特性收尾处理，F7/F8/F9 属记录项。
- SUMMARY: 损坏态判据确实收敛为 host 侧「存在集合」派生、client 只读下发布尔，14.1 遗留的「不在候选表即损坏」推算已在代码与用例两侧同时收掉，登记缺陷为真收口而非绕开。
