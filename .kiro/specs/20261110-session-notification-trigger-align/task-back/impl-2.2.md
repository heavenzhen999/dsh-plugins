---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: /tmp/red-engine.log /tmp/engine-spec.log /tmp/final-tc.log /tmp/final-test.log
---

# impl-2.2 · 触发引擎重写与客户端接线

## 变更摘要

**引擎（`src/client/behaviors/engine.ts`，整体重写 702 → 145 行）**

- 契约按 design 逐字实现：`EngineDeps = { getConfig, statusSubscribe, play }`、`startEngine(deps): () => void`、`shouldPlay(config, kind, origin)`；`kindOfPending` / `StatusRow` / `OriginEvidence` 从 `status-frame.ts`（任务 2.1）**复用 + 转发**，不再复制定义。
- 判定改为**单订阅行差分**：私有 `Map<sessionId, SessionState{running,pendingKind,pendingKey}>`，首帧只登记基线；`running` true→false → `completed`；`pendingKind` 出现或 `(kind,key)` 更替 → `question` / `approval`；同组合不重发；挂起消失只清状态；会话从帧中消失不发声音（状态只受容量约束）。
- 容量 `MAX_SESSIONS = 512`，`Map` 插入序淘汰最老条目（`while (size > MAX)` 删首个 key）；淘汰后重现按「首次观测」处理（不伪造 running 边，挂起按现值派发一次）。
- 停止函数幂等（`stopped` 门 + 单次 `unsubscribe()`）；订阅建立失败原样上抛，不做半初始化。
- **删除**：`SETTLE_MS` / `TREE_SETTLE_MS` / `SettleState` / `RootState` / `TreeSettle` / `LineageIndex` / `buildLineageIndex` / `subtreeBusy` / `hasDescendants` / `rootOf` / `isBlockedTerminal` / `calibrateKind` / `KIND_ENDPOINT_PATH` / `classifyEdge` / `FAILED_NODE_KINDS` / `BLOCKED_NODE_KIND` / `consumedEdges` / `activePendingIds` / `failedThisEpisode` / `SessionSnapshot` / `SessionRow` / `InteractionItem` 及 `EngineDeps` 的 `sessionsSubscribe` / `interactionsSubscribe` / `fetchKind` / `sessionIdOf` / `originOf` / `now` / `setTimeoutFn`。无别名、无死代码（`grep` 残留检查为 NONE）。

**组合根（`src/client/index.ts`）**

- 一条链：`ctx.uiSession.sessionStatus`（订阅源）× `ctx.sessions.list.getSnapshot().byId`（只读，仅补 origin）→ `statusFrameOf` 成帧 → `startEngine` → `playKindSound`。**删除** `pendingReaderOf` / `PendingReader` / `UiSessionLike.pendingInteractions` 两代归一，删除会话列表订阅。
- `statusSource === undefined` → 完成字典、设置卡、迁移、locale 接线后 `return`（需求 6.1：不启动引擎、不抛错）。
- 保留：字典注册、`configForms` 守卫与设置卡注册、`startLegacyMuteMigration`（`sound:'none'` → `enabled:false`，需求 3.2 迁移面）、locale 接线、`playKindSound` 注入、`configOf` 读值（含旧静音归一与 `CONFIG_DEFAULTS` 回落）。
- `statusSubscribe` 适配器：先 `subscribe` 再同步 `emit()` 首帧，首帧抛错先 `off()` 再 `throw`（订阅建立原子）。

**测试**

- `tests/client/behaviors/engine.spec.ts` 按新契约重写（741 → 274 行，18 例）：E1 首帧基线 / E2 值不变不重发 / E3 完成边单次 / E4 两轮 turn 两声 / E5「跑→停→停→跑→停」两声 / E6 挂起即时与同 key 去重与 key 更替 / E7 消失后重现再发 / E8 去重与标识更替矩阵（5 分支）/ E9 plan-review 归一后的 question / E10 子代理静默 / E11 未知来源静默 / E12 开关关闭静默 / E13 派发形状只含 volume（含缺省 80）/ E14 停止幂等 / E15 订阅抛错上抛 / E16a/E16b 容量 512 淘汰与按现值处理 + `shouldPlay` 纯函数矩阵。
- `tests/client/client-inject.spec.ts`：G4 改为「状态表逐会话入帧，列表行只补 origin（不订阅列表）」；G5 改为状态表驱动的三态 origin + plan-review 归一；集成台 `mountEngineIntegration` 改为 `{ getConfig, statusSubscribe, play }` 三缝（去掉 fake timers / `fetchKind` / `settleMs`）；G7/G8 改为帧驱动（旧静音归一零派发 / 旧音色值正常派发且只带音量）。G1/G2/G3/G6/G9/G10 断言面不变。
- `tests/client/alpha2-compat.spec.ts`：A1/A2/A2b（只有 `sessionStatus` 激活并发声）保留；A3 改为「无任何状态面 → 激活、不启动引擎、不读列表」；**A4 反转**为「旧世代只有 `pendingInteractions` → 不激活、无订阅、无发声」；A6 改为「首帧构建（列表快照）抛错 → 解绑状态表订阅后再抛」。
- `tests/client/components/settings/settings.spec.tsx`：仅把装配替身的 `uiSession` 从 `pendingInteractions` 换成空 `sessionStatus`（装配前提，卡内断言未动）。

## 证据明细

- RED：`pnpm -C packages/dsh-session-notification exec vitest run tests/client/behaviors/engine.spec.ts` → `RC=1`，`Tests 18 failed (18)`；关键行 `AssertionError: expected true to be false`（旧 `shouldPlay` 零配置语义）与旧 `startEngine` 在 `deps.sessionsSubscribe` 处的 TypeError。日志：`/tmp/red-engine.log`。
- GREEN（引擎单文件）：同命令 → `RC=0`，`tests/client/behaviors/engine.spec.ts (18 tests)` 全绿。日志：`/tmp/engine-spec.log`。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → `TC_RC=0`。日志：`/tmp/final-tc.log`。
- 全包测试：`pnpm -C packages/dsh-session-notification test` → `TEST_RC=0`，`Test Files 13 passed (13)` / `Tests 190 passed (190)`。日志：`/tmp/final-test.log`。
- 旧判据残留扫描（src + tests 全包）：`NONE`。

## 契约对照

- 需求 1.1/1.3 → `running` 边发 `completed`（不区分成功失败，无 failed 判据）；1.2 → 重复帧不发；1.4 → E1；1.5 → E10。
- 需求 2.1–2.3 → `pendingKind` 派发（plan-review 归一在 status-frame）；2.4 → E6/E8；2.5 → E6/E8；2.6 → E7；2.7 → E1。
- 需求 3.1 → E12；3.2 → G7 + `configOf` 旧静音归一；3.3 → E13/G8。
- 需求 6.1 → A3/A4 + 组合根早返回；6.2 → `configOf(undefined)` 回落默认值（无 settings 仍可发声）；6.4 → G4/G5 + E11。
- design §TriggerEngine（Service Interface / Implementation Notes / 不变量）、§StatusFrameBuilder（复用）、§System Flows、§Error Handling（订阅建立失败先解绑再抛）、§Existing Architecture Analysis（settle / 树级 / 校准全部退场）。

## 备注

- `shared/config.ts` 仍保留 `failed` 行与 `EventKind` 四元值域、`configOf` 仍投影 `failed` 行：值域收窄属任务 3.1（本任务不改设置卡 / i18n / shared 值域）。
- `tests/client/client-inject.spec.ts` 的 G6 仍以 `play('failed', …)` 验证 locale 影响语音 URL（值域未收窄前成立；3.1 收窄时随之调整）。
