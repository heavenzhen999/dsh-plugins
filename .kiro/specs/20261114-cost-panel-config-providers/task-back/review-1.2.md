---
VERDICT: REJECTED
TASK: 1.2
RC: 1
EVIDENCE: task-back/review-1.2.log
---

## 结论摘要

1. 门禁四项全绿（typecheck / test 877 / build RC=0），改动落在 `src/shared/config.ts` + 新测试，**边界 WITHIN**；RED 有证据（impl-1.2.md RED-1/RED-2，RC=1）。
2. **Critical｜删空实例后旧实例「复活」**：迁移不落盘且无迁移完成标记，`migrateLegacyProviders()` 以「`configProviders` 为空」作为唯一的迁移触发前提。用户把实例删到 0 条后，下一次 `readConfigValues()` 重新看到 `providers` 里残留的 `apiKey`/非默认阈值，把五条实例整批重造出来——需求 3.2 的「空态」永久不可达，属功能破损。
3. **Important｜「凭据引用与旧值逐项相等」被替换成「等于 registry 的 envKey」**：旧形态唯一凭据写入面是明文 `apiKey`，常量表 `LEGACY_PROVIDER_CREDENTIAL_REFS` 与旧值无关；`command-code` / `open-design` 在 `PANEL_DISCOVERY_ROUTES` 里无路由可发现，迁移后这两家的实例必然落到「未配置凭据」，旧 `apiKey` 不再被任何实例解析链消费。测试 `expect(credentialRef).toBe(CHANNELS[index].envKey)` 是同一常量表自我确认，不能证明验收句。
4. **Important｜「实例条数等于旧 provider 条数」未成立**：`hasLegacyWrite()` 只迁有写入痕迹的行。取舍本身与 1.1「实例数组默认为空」、需求 5.6 相容（按字面恒造 5 条则空态与新装默认都被推翻），故**判为合理的规格落地取舍而非越界**；但 tasks.md 的可观察完成句必须同步改写，属规格修订，实现者不得自改。
5. **Important｜「旧字段不再作为写入目标」未落地**：`settings-model.ts:258-284` 仍按 `['providers', id, field]` 逐叶写入，本任务未声明该子句移交给 5.1。
6. **FYI｜`kind = id` 不是偷换**：旧行键域恒为 `PANEL_PROVIDERS`（五项），而 `HARNESS_TO_PANEL` 是把 harness 路由收敛到面板 provider 的上游多对一映射（3 → 3 键），不产生面板外 kind；`opencode` 无 registry 通道，迁移确实产不出它。判据成立，但注释把它说成「推导」略强，实为「成员面上恒等」。
7. REMEDIATION 见 `## 证据明细` 末节。

## 证据明细

### 机械检查

| 检查 | 结果 |
| --- | --- |
| Tests | PASS：`pnpm -C packages/dsh-cost-panel test --maxWorkers=1` → `Tests 877 passed (877)`，TEST_RC=0（日志第 44/48 行） |
| Typecheck | PASS：TC_RC=0（第 2 行） |
| Build | PASS：BUILD_RC=0（第 84 行） |
| TBD/TODO grep | CLEAN（`src/shared/config.ts`、新 spec 文件零命中） |
| Secrets grep | CLEAN（唯一命中是测试假值 `sk-legacy-${id}`，非真实密钥；`LEGACY_PROVIDER_CREDENTIAL_REFS` 存的是引用名不是值） |
| Static checks | PASS（typecheck + build；改动仅新增纯函数与常量，无运行时敏感导入） |
| Boundary | WITHIN：`src/shared/config.ts`（+128/−6）、`tests/behaviors/config-providers-migration.spec.ts`（新增 6 条），未触 client/routes/tools/credentials/balance/harness-providers/protocol |
| Boundary audit | CLEAN：`config.ts` 未新增对外运行时依赖，registry 未引入共用面 |
| RED phase | VERIFIED（impl-1.2.md）：RED-1 RC=1 5 失败/871 通过；RED-2 RC=1 1 失败/876 通过 |

### 争议点逐项核实

**（1）「逐 provider 生成」 vs `hasLegacyWrite()` 过滤**

- 任务原文「逐 provider 生成一条实例」「实例条数等于旧 provider 条数」；旧形态 `providers` 恒有 5 行（`Config.providers: Record<PanelProviderId, ProviderRowConfig>`），按字面每次加载都产 5 条。
- 与已批准条款冲突：1.1「实例数组默认为空」、需求 5.6「尚不存在任何实例时显示空态」、需求 3.2「删空回到空态」——按字面均不可达。
- 判据：**可观察完成句与已批准 requirements 冲突时，以上游 requirements 为准**（kiro-review 判断检查 9/10）。实现者的取舍方向是对的，但这是对验收句的重新解释，不能由实现者单方面定价。
- 结论：**不驳回其取舍，驳回其未同步口径**。tasks.md 1.2 的可观察完成应改为「旧配置中被写入过的 provider 各生成一条实例；未被写入的行不生成」。此项由控制器裁决并改 tasks.md，实现者不改。

**（2）`kind` 推导**

- `shared/types.ts:19` `PanelProviderId` 五项 = `PANEL_PROVIDERS:22`；`ConfigProviderKind = PanelProviderId | 'opencode'`（:286）。
- `harness-providers.ts:40` `HARNESS_TO_PANEL` 三条：`deepseek-official→deepseek`、`opencode-go→opencode-go`、`openrouter→openrouter`——是把 harness 路由收敛到面板键的**上游映射**，键域是路由而非额度类型，不产出面板外 kind。
- `balance/registry.ts:33-72` `CHANNELS` 五项与 `PANEL_PROVIDERS` 逐项同序同键，无 `opencode`。
- 迁移循环 `for (const id of PANEL_PROVIDERS)`（config.ts:272），`id` 恒在面板五项内，故 `kind = id` 与「由既有 provider 与通道的映射关系推导」在这一面上**等价（恒等映射）**，不是把推导偷换成恒等；`opencode` 确实产不出。
- 保留意见：注释把恒等说成「推导」偏强；若未来旧配置含面板外键（未知 provider），`providers` 的 schema 固定五键会先丢弃它，属 1.3「旧配置含未知 provider」的覆盖面，本任务不越界。

**（3）`credentialRef` 派生（本项最实质）**

- `credentials.ts` 三级链：步骤 1 读**配置行明文 `apiKey`**（:291-294，`source:'explicit-key'`）；步骤 2 按 `PANEL_DISCOVERY_ROUTES` 从 settings.yaml 的 `apiKeyEnv` 发现 **ref 名**再经 credentials 缝解析；步骤 3 仅 `open-design` 读 AMR。
- 故「引用」= DSH credentials 服务里的 ref 名，旧形态下的等价物是 `apiKeyEnv` 配置值，**不是** `registry.ts` 的 `envKey`（后者是环境变量回退名，且已标 `@deprecated`）。旧部署若把 `apiKeyEnv` 写成自定义名（如 `MY_DS_KEY`），迁移产出的 `DEEPSEEK_API_KEY` 与该实例的真实 ref 不等。
- `command-code` / `open-design`：`PANEL_DISCOVERY_ROUTES` 为 `[]`（harness-providers.ts:135-136），旧形态下这两家只能靠 `apiKey` 明文或 AMR；迁移给的常量 ref 在多数部署里无对应凭据 → 实例必然「未配置凭据」，**旧 `apiKey` 不再被实例解析链消费**（2.1 之后按实例解析时彻底断链）。
- 两张表会漂移：测试 `spec.ts:79-83` 逐项钉住 `LEGACY_PROVIDER_CREDENTIAL_REFS[id] === CHANNELS[index].envKey`，锚点是 `@deprecated` 字段；envKey 一旦按注释所述被移除，迁移表立刻失去真源且该测试变红。
- 结论：**验收句「凭据引用与旧值逐项相等」未被满足，测试亦无独立证据**。要么承认降级并在 tasks.md 写明「明文 apiKey 不可迁移，实例以既有引用名占位，未配置时按『未配置凭据』展示」，要么在 2.1 保留 provider 级 `apiKey` 回落并把这一条写进 2.1 的验收。二者都需 spec 裁决。

**（4）「写回实例数组」与「旧字段只读、不再写入」**

- 现状：迁移只在 `readConfigValues()` 投影点（config.ts:320-336）替换返回值里的 `configProviders`；`config.configProviders` 本身未赋新值、未落盘。消费面（`index.ts:150` 的 `getConfig()`）每次拿到的都是迁移结果，功能上等价「写回」，但**没有迁移已完成的可持久证据**——这正是 Critical 项的根因。
- 「不再作为写入目标」不成立：`client/settings/settings-model.ts:258-284` 仍以 `['providers', id, field]` / `['providers', id, 'quota', key]` 逐叶写入，schema 侧 `providers` 也仍是可写键。本任务未声明该子句移交 5.1。

### Critical 复现路径（空态复活）

1. 旧部署 `providers.deepseek.apiKey = 'sk-…'`（或不含 key、仅阈值偏离默认）。
2. 首次加载：`configProviders=[]` → 迁移生成 `legacy-deepseek` 等实例，用户看到并可用。
3. 用户按需求 3 删除全部实例 → 持久化的 `configProviders` 变回 `[]`。
4. 下一次 `readConfigValues()`：`existing.length === 0` 成立 → 再次遍历 `providers` → 旧行痕迹仍在（旧字段按要求「只读保留」从不清理）→ **整批实例复活**，用户无法回到空态；且复活条数随旧行而变，违反需求 3.2、需求 5.6、设计「id 删除后不复用」（同一 `legacy-<id>` 被重复使用）。
   - 触发条件是本任务设计出来的（不落盘 + 无标记），非 3.3 端点实现引起，故归属 1.2。

### REMEDIATION（驳回项，按序）

1. **加迁移完成标记**（必需）：在 config 值面新增一次性标记（如 `configProvidersMigrated: boolean`，schema 默认 `false`），`migrateLegacyProviders()` 只在 `!migrated && existing.length === 0` 时生成，并在 `readConfigValues()` 返回的标记置 `true`——使「删空后不再复活」可机械验证；补一条用例：迁移 → 删空 → 再读仍为 0 条。（若控制器选「首迁后写盘一次」方案，则须同时给回滚口径。）
2. **凭据引用口径二选一并落进已批准 spec**：①明示降级（常量 ref 为占位，缺失时按需求 2.4「未配置凭据」展示，并把 tasks.md 1.2 的验收句改写为「凭据引用等于既有引用名」）；②在 2.1 保留 provider 级 `apiKey` 回落并写进其验收。二选一由控制器裁决，实现者不得自选。
3. **tasks.md 口径同步**（控制器裁决后改，不由实现者改）：1.2 的「实例条数等于旧 provider 条数」→「等于被写入过的 provider 条数」；「旧字段不再作为写入目标」→ 标注由 5.1 承载。
4. **（Suggestion）** `LEGACY_PROVIDER_CREDENTIAL_REFS` 的锚点换成非 `@deprecated` 的来源，或在 registry 侧为该表补一个稳定的通道常量，避免测试钉在将废弃字段上。
5. **（FYI）** 迁移失败时的 UI「提示」由后续 UI 任务承载；本任务只保证「不写盘 + 降级为空」，该点成立。

model: deepseek-v4.1-flash-eco ｜ reasoning_effort: 未显式指定（继承子代理默认）
