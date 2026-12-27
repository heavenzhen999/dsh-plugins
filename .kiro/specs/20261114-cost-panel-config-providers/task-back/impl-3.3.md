STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- **I1（(a) 方案）**：`panelChannelOf` 改为 `isPanelProvider(kind) ? kind : undefined`，删掉 `HARNESS_TO_PANEL` 的 import 与查询；模块头不再出现「投影真源」类表述，如实写成「kind 归属判据 = kind 是否属于 `PANEL_PROVIDERS`」。「`opencode` 判不兼容」保留，理由改为它**不在 `PANEL_PROVIDERS` 内**，不再挂到那张键域为 `HarnessRouteId` 的表上；新增一条正式用例钉住 `kind='opencode'` → `400 incompatible-kind`。
- **I2**：`instances.spec.ts` 三条写失败用例改名为「创建/更新/删除端点单次写、失败即报 500，无半写」，并各加 `store.writes` 长度为 1 的断言——端点失败路径**不补写、不回写**。`config-write.ts` 新增「「失败全量回滚」的责任方」小节：回滚由宿主 `config-editor.edit` 的 reconcile 失败回写保证（`packages/boot/config-editor/src/index.ts:143-150`），本层与端点都不持有配置副本，用例不冒充对回滚本身的测量。
- **I3 登记**：`docs/limits/cost-panel.md` 新增条目「实例增删改会触发插件重挂」——`edit` 走 `fiber.resolveConfig` + loader reconcile ⇒ 每次写入重挂插件；影响面写明①scheduler 停/启、内存态（余额快照、退避计数）归零 ②四条路由重注册、注册表有「摘完未挂」空档 ③client store 是否自动重读**未证实**；并写明 `apply.spec` 的 stub ctx 无 `configEditor` 故该路径零单测，确认由 3.4 集成测试接管。`config-write.ts` 模块头同步一句并指向该 limits 条目。
- **S1**：`apply.spec.ts` 文件头「三条 REST 路由（state / sessions prefix / refresh）」→「四条 REST 路由（state / refresh / 实例集合面 exact / 实例单项面 prefix）」。
- **S2**：`MAX_ID_ATTEMPTS` 的穷尽分支就地标注为**不可达保护**（缺省生成器恒产新 UUID，注入缝只存在用例且都用不撞号的固定值），不再造用例。
- 五条验收全 RC=0：typecheck / test（40 files，**993 passed**，比上轮 +1）/ build / lint / fmt:check；另 `pnpm check:repo` RC=0。
- 功能面未动：写面选型、不可变字段拒绝、字节级不变、错误信封、边界均保持上轮形态；未碰 `src/client/**`、`src/tools/**`、`behaviors/*` 其它文件；不改 tasks.md，不提交。

## 证据明细

### I1 复核（删表后行为等价、且不再自我确认）

`panelChannelOf` 现在只有恒等判据，逐 kind 结果（与评审探针表一致，但不再经由任何跨域表）：

| kind | ∈ `PANEL_PROVIDERS` | `panelChannelOf` | 与 `sourceProviderId='deepseek'` 配对 |
| --- | --- | --- | --- |
| deepseek | 是 | deepseek | 兼容 |
| opencode-go / openrouter / command-code / open-design | 是 | 自身 | `incompatible-kind` |
| opencode | 否 | `undefined` | `incompatible-kind`（**自己的理由**：不在成员表内） |

用例侧：新增「登记留位的 `opencode` 不成任何面板通道 → 400 `incompatible-kind`（不挂到路由映射表上）」；原「不兼容额度类型 → 400 `incompatible-kind`」保留（`deepseek` provider + `opencode-go` kind）。`grep -n "HARNESS_TO_PANEL\|投影" src/routes/shared/instance-ops.ts` → **零命中**。

### I2 复核（用例不再冒领回滚，且比上轮更强）

上轮该用例在评审的**变异 C**（端点失败后再写一遍旧值 / 伪回滚）下**不转红**。本轮加了 `store.writes` 长度断言后重跑同一变异：

| 状态 | 变异 C 结果 |
| --- | --- |
| 整改前（无 `writes` 断言） | `RC=0`（用例不区分有无回滚，评审驳回点成立） |
| 整改后（`writes.toHaveLength(1)`） | `RC=1, 2 failed`（「更新端点单次写…」「删除端点单次写…」转红） |

已还原（`grep MUTATION -r src/` 零命中；`tests/routes/instances.spec.ts` 33→34 例全绿）。

### I3 登记位置

`docs/limits/cost-panel.md` 的「已知功能缺口（不修的理由）」区内（工具注册条之后、键表缺陷段之前），与既有条目同形（事实 + 影响面 + 未覆盖 + 不修的理由）。三条影响面在条目里逐条编号，`client` 侧结论明确标注**未证实**而非猜测性断言。

### 五条验收

| 命令 | RC | 证据 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `/tmp/t33b-tc.log` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `/tmp/t33b-test.log`（40 files / 993 passed） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | `/tmp/t33b-build.log` |
| `pnpm lint` | 0 | `/tmp/t33b-lint.log` |
| `pnpm fmt:check` | 0 | `/tmp/t33b-fmt.log` |

改动面：`git diff --stat HEAD -- packages/dsh-cost-panel/src docs/limits/cost-panel.md` = 5 文件 +149/−13（其中 `docs/limits` 为 I3 登记、`src` 4 文件），另新增 4 个 src 文件 + 2 个 spec；`git status --porcelain -uall` 无临时/探测文件残留。
