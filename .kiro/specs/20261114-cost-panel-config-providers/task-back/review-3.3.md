---
VERDICT: REJECTED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3.log
---

## 结论摘要

1. 三门全绿（TC/TEST 992/BUILD 全 RC=0），写面选型（`configEditor.edit` 而非 `settings.mutate`）我**独立复核宿主源码后确认成立**：`settings.write()` 的 `isVolatilePath` 前置（`packages/settings/settings/src/index.ts:383-390`）与 `configProviders` 未标 volatile（`behaviors/config.ts` 仅 thresholds/refreshMs/warnThreshold 标）双向咬合，且 `configEditor.edit` 无该前置、reconcile 失败先回写原文件再抛（`packages/boot/config-editor/src/index.ts:143-150`）。
2. 判据 3/4/8 通过并有变异实证：`IMMUTABLE_KEYS` 运行期拒绝真实生效（我的变异 A 使 3 例转红）；字节级比对用 `JSON.stringify` 且键序反转（B2）、补默认字段（B3）都会转红；抽检实现者 M1/M2 均复现转红，还原后 `git diff --stat HEAD -- src` = 4 文件 +147/−13 与回执一致。
3. **驳回点 I1（兼容性判据的归因不成立）**：`HARNESS_TO_PANEL` 的键域是 `HarnessRouteId`（`deepseek-official` / `opencode-go` / `openrouter`），kind 域是 `PanelProviderId`；探针逐 kind 比对证明该表**零贡献**——`panelChannelOf` 恒等于「kind ∈ PANEL_PROVIDERS 即自身」。故注释与回执里「同一张上游映射表在当前 kind 集合上的投影」是错误归因，`opencode` 判不兼容的真实理由是恒等兜底未命中，与该表无关。
4. **驳回点 I2（用例名与实测对象不符）**：删除/更新的「全量回滚」用例实际只测「端点单次写 + 失败不误报」；我的变异 C（端点加伪回滚再写一遍）**不转红**，证明该用例不区分有无回滚——端点在失败路径上无本地状态，回滚承载方是宿主的 `writeFileAtomic(before)` + `reconcileProfilePatches(beforePatches)`。
5. 边界、占位标记、密钥扫描、既有断言同步（index/apply.spec 由 2 条路由改 4 条，判据从「无 prefix」收紧为「唯一 prefix 在实例路径」）均通过，无削弱。

## 证据明细

### 机械检查
- Tests: PASS（`pnpm -C packages/dsh-cost-panel test` RC=0，40 files / 992 passed）
- Typecheck: PASS（RC=0）；Build: PASS（RC=0）
- TBD/TODO/FIXME/HACK/XXX: CLEAN（改动面 10 文件 0 命中）
- Secrets: CLEAN（无 `sk-…` 类字面量；响应红线另有 `not.toMatch(/apiKey/i)`）
- Boundary: WITHIN（`git status --porcelain -uall` 仅 `src/index.ts`、`src/routes/{index,state}.ts`、`src/routes/shared/route-face.ts` 修改 + 6 个新增文件；`src/client/**`、`src/tools/**`、`behaviors/{credentials,balance*,harness-providers}.ts`、`shared/{config,protocol,types}.ts` 零改动）
- Boundary audit: `routes/shared/instance-ops.ts` 只读 import `behaviors/harness-providers.ts` 的 `HARNESS_TO_PANEL`（不改文件），与 `routes/state.ts` 既有 import `behaviors/*` 同向，不构成越界

### 评审重点逐条

**1. 写面选型** — 结论成立，但证据层级要说清：
- 「`settings.mutate` 不可用」为**宿主源码静态真源**（`settings/src/index.ts:383-390` 循环 `isVolatilePath` 抛 `Config field "…" is not volatile`），不是本包测试；`configEditor.edit` 无此前置（`config-editor/src/index.ts:87-100`）。这一条我认可。
- `config-write.spec.ts` 实测覆盖：写全量数组 ✓、其他键原样带过 ✓、删空写 `[]` 且 `'configProviders' in produced` ✓、深拷贝隔离 ✓、`configEditor` 缺失抛错 ✓、`entry` 缺失抛错 ✓、宿主抛错透传 ✓（7 例）。
- **未覆盖**：「宿主抛错时配置不变」本包无法测（属宿主持久化语义），当前只由宿主源码承担。`instance-item.ts` / `instance-collection.ts` 的 `persist()` 在所有失败分支只写响应、不写配置，端点确实无半写路径。
- `configEditor` / `entry` 取法：`ctx.get('configEditor')` 包 try/catch + `ctx.fiber.entry` 按调用现取，非 loader 装配降级 500 `write-failed`——形态与宿主先例一致（`core/agent-default-model/src/index.ts:82-85` 同用法 `ownerContext.fiber.entry` + `ctx.get('configEditor')`）。故「真实部署恒抛 no config write surface」不成立。

**2. 判据三条 → 既有真源** — 2/3 成立，第 3 条归因错误（见 I1）：
- provider 判据：`PANEL_PROVIDERS.includes` ✓（真源）
- kind 判据：`CONFIG_PROVIDER_KINDS.includes` ✓（真源）
- 兼容性：探针（临时 spec，跑完即删）输出如下，`HARNESS_TO_PANEL[kind]` 与恒等兜底在每个 kind 上**同值**，且该表独有条目 `deepseek-official` 在 kind 域永不可能命中：

  | kind | HARNESS_TO_PANEL[kind] | 恒等兜底 | panelChannelOf |
  | --- | --- | --- | --- |
  | deepseek | null | deepseek | deepseek |
  | opencode-go | opencode-go | opencode-go | opencode-go |
  | openrouter | openrouter | openrouter | openrouter |
  | command-code | null | command-code | command-code |
  | open-design | null | open-design | open-design |
  | opencode | null | null | null |

- 结论：`opencode` 判不兼容由「kind ∉ PANEL_PROVIDERS」推出，**不是**由该表推出；「多路由 → 一面板」的收敛语义在这条路径上不生效（将来若出现 kind 与路由域对齐的收敛条目，此处会静默失效）。

**3. `IMMUTABLE_KEYS` 真拒绝** — 通过。运行期用例 3 条（`instances.spec.ts:487/494/501`）断言 `immutable-field` + `store.writes` 为空。我的变异 A（`UPDATE_KEYS` 并入两键、`immutable` 恒 `undefined`，即静默忽略）：`RC=1, 3 failed | 30 passed`，转红用例恰为这三条。

**4. 字节级不变** — 通过。断言为 `JSON.stringify(written[1]) === JSON.stringify(before[1])`（`instances.spec.ts:471/484/601`）。变异 B2（旁观者键序反转）`RC=1, 2 failed`；变异 B3（旁观者补 `broken:false`）`RC=1, 2 failed`；对照变异 B（重建同内容新对象）`RC=0`——证明断言针对序列化字节而非对象身份，判别力真实。残留 FYI：`JSON.stringify` 会丢弃 `undefined` 值键，若将来出现可选字段则该断言对「删键」不敏感。

**5. 删除失败全量回滚** — 语义正确，用例名过强（见 I2）。`instances.spec.ts:632` 注入写缝抛错，断 `current()` 长度 2 + `JSON.stringify` 全等；但端点只调一次写缝、失败路径无任何本地写，故「回滚」在此是宿主义务。变异 C（端点失败后再写回旧值）`RC=0`，即该用例不能区分有无回滚逻辑。

**6. 既有测试改动性质** — 必要同步，无削弱：
- `tests/routes/index.spec.ts`：`expect(routes.length).toBe(2)`→`4`；「无 prefix 路由」判据改为「prefix 路由恰为 `[PATH_INSTANCES]`」（**收紧**，原判据已失效）；`/sessions` 404 用例的 ① 判据由「无 prefix 路由」改为「无 `/sessions` 路径」（措辞如实标注了原因）。② 的 exact 分发断言未动。
- `tests/behaviors/apply.spec.ts`：路由期望表追加 `PATH_INSTANCES` 的 exact + prefix 两条（顺序断言保留）。文件头注释仍写「三条 REST 路由」，与现况 4 条不一致（Suggestion）。

**7. 边界** — 通过（见机械检查）。

**8. 两次变异自证** — 抽检 2 次均复现：
- M1 等价改法（删 immutable 拒绝）→ `3 failed`，与回执「3 例转红」一致
- M2（删空改 `delete` 该键）→ `config-write.spec` `1 failed`，与回执一致
- 还原证明：`git diff --stat HEAD -- packages/dsh-cost-panel/src` = `4 files changed, 147 insertions(+), 13 deletions(-)`；我自己的 5 次变异（A/B/B2/B3/C/D）全部还原，`diff` 与基线逐字节相同，`git status --porcelain -uall` 仅剩实现者原有改动面。

### 发现清单

- **I1（Important）跨域表的错误归因**：`src/routes/shared/instance-ops.ts:92-106` 的 `panelChannelOf` 用 `HarnessRouteId` 键域的表查 `PanelProviderId` 键域，实测零贡献；模块头 8-14 行与回执第 12 行把判据有效性归给它，属自我确认式论证。功能结果正确，论证与可维护性预期不成立。
- **I2（Important）「全量回滚」用例名掩盖责任归属**：任务验收原文「失败时全量回滚，不留半删除状态」的实际承担者是宿主 `config-editor.edit`，本包用例（`instances.spec.ts:632`）只能证明「写缝抛错 → 端点回 500 且不误报」。变异 C 已证该用例对回滚逻辑无判别力。
- **I3（Important，登记类）真实宿主写路径未验证**：`configEditor.edit` 内部 `fiber.resolveConfig(next)` + loader reconcile ⇒ 每次实例增删改都会**重挂插件**（scheduler / 路由 / client store 随之重建）；`apply.spec` 的 stub ctx 无 `configEditor`，该路径零测试。回执第 40 行只一句带过「重挂后 client 是否自动重读属 3.4」，但「重挂本身」的副作用未在任何 spec 或 limits 登记。
- **S1（Suggestion）`apply.spec.ts` 文件头仍写「三条 REST 路由」**（第 10-11 行），与断言里的 4 条不一致。
- **S2（Suggestion）`instance-collection.ts` 的 `MAX_ID_ATTEMPTS` 穷尽分支无测试**（`could not allocate an instance id` 全仓 0 引用），属不可达保护，可接受但应标注。

### 必需整改

1. **I1**：二选一——(a) `panelChannelOf` 改为「kind 是面板成员即归属自身」，删除 `HARNESS_TO_PANEL` 查询及相应注释；或 (b) 保留但把模块头与回执的因果改写为如实陈述（「该表键域为 HarnessRouteId，kind 域不可能命中其独有条目，当前与恒等映射等价；保留以备 kind 域与路由域对齐」），并补一条正式用例钉住该等价关系（把我上表的探针落成 spec）。**不得**保留「投影真源」这一表述。
2. **I2**：把 `instances.spec.ts:533/632` 两条用例名与注释改为「端点单次写、失败即报 500，无半写」，并在 `config-write.ts` 模块头与回执的「全量回滚」处写明：回滚由宿主 `config-editor.edit` 的 reconcile 失败回写保证，附源码位置（`packages/boot/config-editor/src/index.ts:143-150`）。
3. **I3**：在 `docs/limits/cost-panel.md` 或 `tasks.md` 3.4 前置里登记「实例写操作触发插件重挂」这一事实与影响面（scheduler 重启、路由重注册、client 是否自动重读），并明确由 3.4 覆盖。
4. S1（可选，同一提交内顺手改）。

以上 1-3 落地后重评；功能面（写面选型、三条判据的判定结果、不可变字段拒绝、字节级不变、错误信封、边界）本身未发现破损。
