---
STATUS: DONE
TASK: 6.2
RC: 1
EVIDENCE: task-back/impl-6.2.log
---

## 变更摘要

（≤10 行）

- `src/shared/config.ts`：新增模块内旧标识别名表 `LEGACY_CHANNEL_ALIAS`（`deepseek` → `deepseek-official`）与导出 `normalizeChannelId()`；`projectInstance()` 对 `sourceProviderId` 归一，故**迁移分支与已持久化分支在读入投影处一次性收口**——读入即投影为现标识，落盘值**惰性收敛**（下一次实例 PATCH/DELETE 的整组回写才写回，此后幂等）。
- `src/routes/state.ts`：`providers[]` 旧行的凭据解析入参由「方案名」改为 `normalizeChannelId(providerId)`（handler 与同步兜底两处），`credentialTargets` 改为「五家的现通道标识 ∪ 发现通道」，不再拿 `deepseek` 当通道去问凭据缝。
- `src/behaviors/balance-scheduler.ts`：**只在既有注释里**就地写明「无实例五家老路径」的失效前提（把 `providerId` 同时当通道名与方案名 = 本特性已删的「通道 == 方案」等式；出口无渲染消费方），代码行为未改。
- 测试新增：`tests/shared/channel-identity.spec.ts` 的「旧配置兼容回归（迁移投影）」5 例、`tests/routes/state-instances.spec.ts` 的「providers[] 旧行的凭据按现通道解析」1 例；`credential-chain` M2/M3 断言锚点由 `command-code` 改回 `deepseek`。
- 测试同步（行为有意变更后的期望更新，未删例、未放宽）：`config-providers-migration(-matrix)`、`config.spec` 的通道期望改为现通道标识（字面表 `LEGACY_CHANNEL`，不用被测函数算期望）；`instances-integration` 夹具保持旧标识 `deepseek`，写缝断言改为「写回后收敛为 `deepseek-official` 且其余字段逐字节不变」。
- 无新增依赖、无 `any`、无桩/占位/`TODO`；未改 client 展示、未改下游额度路由判定、未改 `tasks.md`、未建提交。

## 证据明细

**验证命令与结果（照票面执行，产物见 `task-back/impl-6.2.log`）**

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | 1 | `Test Files 6 failed / 70 passed (76)`；`Tests 44 failed / 1844 passed (1888)` |
| `pnpm -C packages/dsh-cost-panel typecheck` | 2 | 15 条（与基线同数：`src/index.ts` 1、`src/routes/route.ts` 4、属 6.3 的 6 个测试文件 10；本票改动文件 0 条） |
| `pnpm fmt` → `pnpm fmt:check` | 0 | `All matched files use the correct format.`（652 files） |

**相对基线（失败 44 / typecheck 15）的增删**

- 失败清单与基线**逐条相同**（`comm` 双向比对为空）：无新增、无消除；44 条全归 6.3（route.spec 24、index 10、route-integration 4、refresh-instances 3、state-credential-follow 2、instances 1）。
- 通过数 1838 → 1844（+6 = 本票新增 6 例）。
- RED 留证：`task-back/impl-6.2.red.log`（`Tests 50 failed / 1838 passed`，多出的 6 条恰为本票新增/改锚用例，例：`AssertionError: expected [ 'deepseek', 'opencode-go', …(3) ] to deeply equal [ 'deepseek-official', …(4) ]`）。

**TDD 与 Feature Flag Protocol**

本仓无实验开关设施（全仓 `rg -ni 'feature.?flag'` / `DSH_*FLAG` / `EXPERIMENTAL` 零命中，与 `task-back/impl-1.2.md`「Feature Flag Protocol 说明」同况），本票的「开关」也只能是「归一未启用 / 已启用」，在生产侧加开关即为留桩。故按标准 RED → GREEN：先写断言跑出 6 条红（等价开关 OFF，留 `impl-6.2.red.log`），再落实现至全绿；**无开关可摘**，交付为无条件执行的归一。

**三件待收口事项的处理与结论**

1. **旧标识归一（已做）**：落点 `src/shared/config.ts` 的 `migrateLegacyProviders()` → `projectInstance()`（两个分支共用的唯一投影点，也是 `readConfigValues()` 这一 InstanceStore 边界的唯一出口）。别名表只有 `deepseek → deepseek-official` 一行——旧 `HARNESS_TO_PANEL`（`5b0400ed^` 版本）的值域正是这唯一一对异名，其余四家两侧同名。**落盘语义按事实写**：归一本身不写盘，落盘值惰性收敛——任一次实例 PATCH/DELETE 按投影整组回写（`routes/instance-item.ts:54` 的 `current` → `routes/shared/config-write.ts` 的整组写入）即把 `deepseek-official` 写回，此后幂等；实例 id 仍为 `legacy-<旧键>`（路由配置按 id 引用，不随通道改名）。
2. **无实例时五家 provider 老路径（归属已由 lead 裁决，本票不改行为）**：它的失效前提成立——`balance-scheduler.ts` 把 `providerId` 同时当通道名与方案名（`scheme = channelId`），即本特性已删除的「通道 == 方案」等式；旧标识 `deepseek` 在这里既不是方案也不是现通道，端点取不到即恒落 `no-endpoint`；出口 `getBalances()` / `/state.balances` / `providers[].balance` 在 client 侧只被 `store.ts` 原样搬运、无渲染消费方。按裁决**不另立任务、不塞给 6.3、不改 `tasks.md`**，差异由 lead 登记到 7.1；本票只在模块注释与 `runProvider()` / `execute()` 的既有注释里就地写明上述前提，无旁挂段落、无 `TODO`。
3. **`/state.providers[]` 的凭据仍按方案名当通道名（未自然修好，已单独改）**：该表行键是方案名、与实例无关，实例归一不触及它；归一前 `deepseek` 旧行恒 `configured:false`（凭据缝按 `llm-pi-ai.providers.deepseek` 查，该路由不存在；`credentials.ts` 的官方直连特例只认 `deepseek-official`）。改法：handler 与 `buildProviderState()` 的同步兜底两处都经 `normalizeChannelId()` 取凭据键，`credentialTargets` 换成现通道标识，使 `deepseek` 旧行重新读到 `deepseek-official` 的凭据（= 升级前的可见行为）。
4. **6.1 的 e2e M2/M3 已同步更新（未放宽）**：两条由 `command-code`（与方案同名的通道，恰好掩盖了第 3 条）改锚 `deepseek`，断言项数不变（`ref` / `configured` / `source` / `writable` / `masked` / `usable` + 明文不外流红线），并在用例里写明「`providers[]` 行键是方案名、凭据按现通道解析」。

**第 1 轮评审三项整改**

1. **落盘口径改为事实（就地改写）**：`src/shared/config.ts` 的三处注释（`normalizeChannelId()`、`projectInstance()` 的条目、`migrateLegacyProviders()` 的「归一」条）由「不改写落盘值 / 落盘值一个字节都不写回」改为「归一惰性收敛：读入即投影为现标识，落盘值在下一次实例写操作（PATCH/DELETE 的整组回写）时收敛，幂等」；「不写盘、不加标记文件」那条补括注，指明落盘收敛只发生在实例写操作。回执内同类表述一并更正（见上「变更摘要」与第 1 项）。
2. **守卫恢复（不靠换夹具绕过）**：`tests/routes/instances-integration.spec.ts` 的 `makeInstance()` 通道改回旧标识 `deepseek`（并在注释里写明「刻意保留旧标识，这条路径靠本夹具才有覆盖」）；创建用例的写缝断言改为「写回后 `sourceProviderId === 'deepseek-official'`，把该字段复原成 `deepseek` 后整条实例序列化逐字节等于 `makeInstance()`」；更新用例的两条守卫恢复为对真实语义的断言（更新不改通道、写面不拿 `kind` 反推、不把旧标识写回）。
3. **第 2 件的注释**：`src/behaviors/balance-scheduler.ts` 的模块注释「无实例形态」条、`runProvider()` 与 `execute()` 的既有注释已按上条第 2 项就地写明失效前提；无代码行为改动（本文件 44 条红点与基线逐条相同）。

**改动面**：`git status --porcelain` 为 10 个已跟踪文件（3 源码 + 7 测试）+ 本回执；未触碰 `tasks.md`、未建提交。
