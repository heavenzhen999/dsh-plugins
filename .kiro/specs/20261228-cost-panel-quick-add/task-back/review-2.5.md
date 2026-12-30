---
VERDICT: APPROVED
TASK: 2.5
RC: 0（独立复跑：新 spec 单文件 18 例 RC=0；本包 `typecheck` RC=0；两个改动文件 `oxfmt --check` / `oxlint --deny-warnings` RC=0。全包 `test` 读同一份落盘证据 `task-back/impl-2.5.log`：90 files / 2135 tests RC=0，且该证据晚于最后一次文件改动）
EVIDENCE: task-back/impl-2.5.log、task-back/impl-2.5.md、`git diff HEAD -- packages/dsh-cost-panel/src/host/routes/state.ts packages/dsh-cost-panel/tests/host/routes/state-provider-candidates.spec.ts`、`git status --porcelain`、`src/host/routes/state.ts`、`src/host/behaviors/quick-add.ts`、`src/host/index.ts`（路由接线）
---

## FINDINGS

### 机械检查

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | 本评审独立跑 `npx vitest run --maxWorkers=1 tests/host/routes/state-provider-candidates.spec.ts` → 18 passed，RC=0；全包证据 `impl-2.5.log:412-424` 为 90 files / 2135 tests、RC=0。新鲜性成立：`state.ts` mtime 00:16:17、spec mtime 00:17:30，GREEN-final 起于 00:17:36，其后 `git status` 仅这两个文件有改动。例数可对齐：2.4 全包 2127（`impl-2.4.log`）→ 现 2135，+8 = 新增 Q0–Q7，新增用例确实被计入而非被过滤 |
| 无残留占位标记 | CLEAN | 两个改动文件 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中 |
| 无硬编码密钥 | CLEAN | `apiKey` 仅命中 `state.ts:2` 既有 JSDoc 红线句（「不得含 apiKey」），非密钥模式 |
| 静态检查 | PASS | `pnpm typecheck`（`tsc --noEmit`）RC=0；`oxfmt --check` 两文件 RC=0；`oxlint --config .oxlintrc.json --deny-warnings` 两文件 RC=0 |
| 边界遵守 | WITHIN | 改动面恰为 `src/host/routes/state.ts` 与 `tests/host/routes/state-provider-candidates.spec.ts`，另有未跟踪的 `task-back/impl-2.5.md`；`quick-add.ts` diff 为空（2.3 匹配逻辑未动）、客户端组件/弹窗零改动、其它包零改动、`tasks.md` 未动、未提交 |
| 边界审计 | CLEAN | 依赖方向 `shared ← behaviors(quick-add) ← routes(state)` 与 design 一致；只多一处 import 与一次纯函数调用，未新增 deps 缝、未新增 I/O、未新增推送/事件，未把下游（客户端）职责上吸到路由 |
| RED 阶段证据 | VERIFIED | `impl-2.5.log:1-23`：18 tests / 7 failed，Q1–Q7 全红且失败信息为建议字段缺失（`expected undefined to deeply equal [...]`）；Q0 为类型面断言实现前即绿，与实现者 CONCERN ① 所述一致，属预期而非漏测 |

### 判断检查

- **同一次发现快照复用（任务核心）**：`state.ts:199` 取一次 `deps.getActive()` → `channels`；`:218` 取一次 `deps.getConfig().configProviders` → `instances`；`:220` 由同一 `channels` 产出 `candidates`；`:222` 把这三组变量原样交给 `buildQuickAddSuggestions`，`:229` 写进同一份 `StateView` 载荷。全文件只有一处 `getActive` 调用，没有第二个发现来源。**「发现只调用一次」的计数不是表面**：路由装配处传给 `makeRoutes` 的 `getActive` 是 `() => probe.refreshActive()`（`src/host/index.ts:472`），即一次调用等于一次真实发现，故 Q7/S4 的 `toHaveBeenCalledTimes(1)` 是有判别力的计数；若本任务额外取一次快照，生产环境会真的多跑一次发现，断言会红。
- **建议与候选 / 发现快照一致**：建议只遍历 `candidates`（`quick-add.ts:112`），`candidates` 正是手动添加弹窗第一级通道列表的数据源（`settings-card.tsx:632` → `add-provider-dialog.tsx:24`），因此需求 2.1 的「当前出现在手动添加的通道候选中」成立；Q1 逐项等值断言建议（含 `kind` 与顺序）+ 建议 ⊆ `providerCandidates` + ⊆ `activeChannels` + `label` 与候选表同值；Q6 断言空发现时键恒在且为 `[]`。
- **无匹配 / 非法 / 不可候选 / 已占用省略**：Q3 覆盖自定义通道精确命中官方端点；Q5 覆盖非官方端点、`not-a-url`、官方通道凭据不可用；Q4 覆盖已有实例省略且候选表照旧（占用不是候选判据，与 design「matcher 不包揽凭据过滤」一致）；Q6 覆盖空发现。四条与 2.3 的省略判据同源，未在路由层另造一套。
- **只含三键、无凭据与地址**：`quick-add.ts:120` 只 push `{ providerId, label, kind }`；Q2 用 `Object.keys(...).sort()` 闭集断言恰好三键（任何新增字段会红）并加 `label` 不含 `://` 的弱断言。地址只作为匹配输入在 host 内部消费，响应面无承载键。
- **字段可缺、不破坏既有响应结构**：`protocol.ts:205` 的 `quickAddSuggestions?` 保持可选，`StateView` 经 `extends StateResponse` 继承为可选键，故旧 host / 旧夹具不被逼着补占位；Q0 用 `NonNullable<StateView['quickAddSuggestions']>` 钉住「可选数组」，Q6 钉住「本 host 恒下发」。客户端缺键归一在 `api.ts:270`（2.1 范围，本任务不改），与本任务「字段缺失兼容由客户端归一承担」的任务口径吻合。
- **需求 2.7 / 5.1**：`/state` 每次请求读当前 `configProviders`、按通道现解析凭据、并（生产接线）每次刷新一次发现，故下一次 `/state` 自然反映新建实例与新凭据，已创建通道因 `occupied` 不再出现（Q4）；路由是只读投影，无任何写入/迁移路径，5.1 成立。design 明写不新增推送或事件（`design.md:320`），实现未加。
- **测试质量**：RED 已证明移除实现即红；Q1 是可判别断言而非镜像（顺序、`kind`、`label` 三者任一错都会红）；路由测试只替身 I/O 缝（`getConfig` / `getActive` / `getBalances` / `getCredentialState`），`buildCandidates` 与 `buildQuickAddSuggestions` 全为真实模块，非搭架子。
- **错误处理**：`buildQuickAddSuggestions` 全量 `Array.isArray` + 逐项类型守卫 + `new URL` try/catch，不抛错；handler 既有 `catch → internal-error` 口径未改，无静默吞掉的新增失败路径。

### 发现

1. **[FYI] `design.md:145/365` 的「`StateView` 增必填字段」与实现仍存偏差，按本任务裁决保留。** `review-2.1.md:14,27` 曾建议「2.5 落地 host 下发后收紧 `StateView` 并删 `store.ts:184` 的 `?? []`，同步 design」。本任务保持可选键是边界内的正确选择：收紧会把 `tests/client/components/settings/route-panel.spec.tsx` 的夹具拖进来（2.1 评审已实测该文件在 `Shared Protocol, ApiClient, Store` 边界之外），且「字段可缺」本身是旧 host 兼容要件。建议由控制器在规格收口时就地改 `design.md:145/365` 为「`StateView` 继承 `StateResponse` 的可选键，必填契约落在 `CostPanelState`」，使设计与实现单一口径；不改判。
2. **[Suggestion] Q7 的「同一份快照」证据偏弱且与 S4 部分重叠。** 其期望值由 `providerCandidates` 按硬编码官方 id 过滤而来，`kind`/`label` 不参与比较，同源性是「id 集合相等 + `getActive` 计数」推出来的，而非直接比对同一快照的派生结果。若要更硬的机械证据，可断言建议序列等于 `buildQuickAddSuggestions({ candidates: state.providerCandidates, channels: state.activeChannels, instances: [] })` 的 `providerId` 序列，或对组装点注入一次 spy。非阻塞（Q1 已用整数组等值锁住主路径）。
3. **[Suggestion] 自定义通道分支的「候选门」未被单独锁定。** Q5 只覆盖官方通道凭据不可用时的省略；「自定义通道地址精确命中官方端点、但凭据不可用」这一组合没有用例。若实现改为遍历 `channels` 而非 `candidates`，官方通道那条会红（故不是漏洞），但自定义分支的候选门仍无正向防护。补一条该组合用例即可把门固定住。非阻塞。
4. **[FYI] Q2 的「无凭据、无地址」由键闭集承担，`label` 不含 `://` 属辅助断言。** 这已足够：凭据与地址在建议项里没有可承载键，比逐字段否定更不可伪造。

## REMEDIATION

无。2.5 无 Critical / Important 级缺陷；发现 1–4 均为 FYI / 建议项，不阻塞接受。发现 1 的设计文本对齐属控制器侧收口动作（任务边界为 `StateRoute_`，实现者无权改 `design.md`）。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.5 状态路由下发快速添加建议（_Boundary: StateRoute_）
- MECHANICAL_RESULTS:
  - Tests: PASS（本评审独立复跑 `tests/host/routes/state-provider-candidates.spec.ts` → 18 passed，RC=0；全包证据 `impl-2.5.log` → 90 files / 2135 tests，RC=0，晚于最后改动；+8 例与 2.4 的 2127 例对齐）
  - TBD/TODO grep: CLEAN（0 matches）
  - Secrets grep: CLEAN（仅既有 JSDoc 的 `apiKey` 字样）
  - Static checks: PASS（`tsc --noEmit` RC=0；`oxfmt --check` RC=0；`oxlint --deny-warnings` RC=0）
  - Boundary: WITHIN（`src/host/routes/state.ts` + 同名 spec；`quick-add.ts` / 客户端 / 其它包 / `tasks.md` 零改动；未提交）
  - Boundary audit: CLEAN（`shared ← behaviors ← routes` 方向正确，无新增 deps 缝、I/O、推送或隐藏耦合）
  - RED phase: VERIFIED（`impl-2.5.log:1-23`：7 failed / 11 passed，失败均为建议字段缺失）
- FINDINGS:
  1. `/state` 用同一 `getActive` 快照、同一份 `candidates` 与同一 `configProviders` 组装建议，生产接线在该处即 `refreshActive`，故「发现只调用一次」是真实发现计数而非 mock 表面。
  2. 建议只含 `providerId` / `label` / `kind`，键闭集与 `label` 不含地址均已断言，无凭据/地址泄漏面；省略判据（无匹配、非法地址、不可候选、已占用、空发现）逐条有用例。
  3. 字段保持可选、`StateView` 不必填，旧 host 兼容由客户端归一承担，与本任务口径一致；`design.md:145/365` 的必填表述偏差留给控制器收口（发现 1）。
  4. 测试为真实模块 + I/O 替身，RED 可复现；Q7 同源证据与自定义分支候选门可再加固（发现 2、3），非阻塞。
- REMEDIATION: 无
- SUMMARY: 路由在同一发现快照 / 候选表 / 实例列表上派生并下发了三键建议，边界、需求 2.1 / 2.7 / 5.1 与 design 契约均对齐，证据新鲜且可复现，判通过。
