---
STATUS: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md
---

## 变更摘要

独立核实 `git status` / `git diff` / 改动文件全文 / 三个被装配模块的 Deps 契约，并复跑四条验证命令，结论 **APPROVED**（含 1 条 Suggestion、3 条 FYI）。

- 工作区改动仅 `M packages/dsh-cost-panel/src/index.ts`（+62/−14，5 个 hunk）+ 未跟踪的 `task-back/impl-4.1.md`，恰在 `_Boundary_: CompositionRoot` 内。
- 四个装配点（llm seam / 探针 / 解析器 / 投影）与 design:477-480 逐字对位；事件订阅与 design:481-504 的「`ctx.effect` 内、引用过滤、合并一次 `refreshNow`、异常吞掉」逐条对位。
- 实测：`typecheck` RC=2（2 处均在 `tests/**` 旧导入）、`tsc -p tsconfig.build.json` RC=0、`build` RC=0、`test` RC=1（4 文件 / 6 例，全部为测试面缺 `ctx.llm` 桩与已删 `parseHarnessSettings`，承接 4.2/5.1）；TBD/密钥扫描 CLEAN。
- 惰性 getter（`llm`/`settings`/`credentials`）、`inject` 必需服务集合、`readyRefreshArmed`/`readyRefreshFired` 闸门零改动；明文面零新增（payload 不落盘、不日志）。
- 非阻塞：① `apply` 的 TSDoc 被新接口隔断（`src/index.ts:98-104`）；② degrade 门仍红（`cost-panel-llm` 未登记属 5.2、`cost-panel-credentials` 标记缺失属 3.3 遗留）；③ 实现者自证 smoke 在本会话不可复现（环境缺传递依赖）。

## 证据明细

### 1. 机械检查

| 检查 | 结果 |
| --- | --- |
| Tests | FAIL（`pnpm -C packages/dsh-cost-panel test` RC=1；`Test Files 4 failed \| 81 passed (85)`、`Tests 6 failed \| 1871 passed (1877)`；全文 `/tmp/rev41-test.log`） |
| typecheck | RC=2（`tests/routes/state-provider-candidates.spec.ts`、`state-provider-unavailable.spec.ts` 各 1 处 TS 错误） |
| src-only tsc | RC=0（`tsc -p tsconfig.build.json --noEmit`，零输出） |
| build | RC=0 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（`grep` 零命中） |
| Secrets grep | CLEAN（无 `sk-…`/`apiKey =` 形态；事件 payload 仅作过滤、不输出） |
| Boundary | WITHIN（仅 `src/index.ts`；`docs/standards/**`、`tests/**`、`behaviors/**`、`routes/**` 零改动） |
| Boundary audit | CLEAN（未把下游语义推入组合根；未新增跨边界依赖；未 import 宿主凭据包） |
| RED phase | N/A（本任务不改测试面，4.2 承接；见 §4） |

### 2. 失败归属（逐例核实，非自报）

- 2 个 suite（`state-provider-*.spec.ts`）`TypeError: parseHarnessSettings is not a function`——2.1 已删该导出，属 5.1/4.2 迁移面。
- `apply.spec.ts` 3 例（`:403` 余额键集缺 `windows`/`monthlyRemaining`、`:461` fetch 0 次、`:690` 模型候选为空）与 `channel-members-e2e.spec.ts` 3 例（候选/损坏态全空）：`grep -rn "'llm'" packages/dsh-cost-panel/tests` 零命中，测试桩未提供 `ctx.llm` → 发现结果恒空。与新增的事件接线无因果关系。
- 复核基线：HEAD 的 `index.ts` 只给探针 `{ settings }`，同样缺 `llm`，故上述 6 例在 4.1 之前即红；4.1 未新增红点。

### 3. 边界内语义逐条对位（驳回项逐项排除）

| 判据 | 实现 | 结论 |
| --- | --- | --- |
| 事件名真实存在 | 宿主 `dsh-mcp-client/lib/index.js:1002` 同款 `ctx.on("credentials/reference-updated", …)` + 本地过滤 `refs.has(...)`；app.asar 命中同一字面量 | 非死订阅 |
| 载荷非法忽略 | `typeof ref !== 'string' \|\| ref.length === 0` 先判 | 符合 design:503 |
| 引用过滤 | `probe.credentialRefs().includes(ref)`（账号/Open Design 引用不在集合内） | 符合 design:488 |
| 同刻合并 | `queued` 标志 + `queueMicrotask(flush)`，flush 先置 `queued=false` | 符合 design:499 |
| 调度器未构造 | `schedulerRef === undefined` 安全返回（顶层注册、调度器后建） | 符合 design:504 |
| 异常不外抛 | handler 整体 try/catch + `refreshNow().catch(() => undefined)`（同步抛也被 flush 的 try/catch 兜住） | 符合 design:488/546 |
| 卸载解绑 | `ctx.effect` 返回 disposer：`disposed=true` 丢弃已排队微任务 + `off()`；fiber 卸载另由 cordis 兜底（`events.ts:register` 用 `fiber.effect`） | 符合 design:481/499 |
| 懒 getter | `llmService()` / `settingsService()` 每次现取、抛错归一 `undefined`；`credentialState` 收 `credentialsSeam` 函数而非调用值 | 符合 design:477-480 |
| 就绪闸门 / inject | diff 无相关 hunk；`readyRefreshArmed`、`schedulerRef = undefined` 的卸载红线原样保留 | 未破坏 |

### 4. 契约一致性（读源码核实，非引用回执）

- `harness-providers.ts` 导出 `LlmCatalogSeam`（:83）与 `SettingsDescribeSeam`（:96），`HarnessProviderProbeDeps = { llm?, settings? }`（:101）——与新装配一致。
- `credentials.ts` 的 `CredentialResolverDeps`（:78-87）已是 `{ credentials?, credentialRefOf?, amrProfile?, onServiceAvailable? }`，无 `settings`——新装配未传 `settings`，旧兼容分支未回潮。
- `credential-state.ts` 的 `CredentialStateReaderDeps`（:35-42）含 `credentialRefOf?`；`get()` 每次 `compute`（:123-129）→ `/state` 每次请求重算（`routes/state.ts:216` 每通道 `getCredentialState`），故事件后下一次读即得新投影，需求 3.1 的「只读状态刷新」不靠事件回调也能满足（design:235 的既定取舍）。
- `SchedulerDeps.getActive = () => probe.refreshActive()`（`index.ts:317` 区段）仍成立，`refreshNow` 会带一次发现刷新。

### 5. 环境与证据缺口

- 实现者自证 `SMOKE_RC=0` 不可复现：`node /tmp/smoke41.mjs` RC=1，`ERR_MODULE_NOT_FOUND: Cannot find package '@deepseek-ai/dsh-scope' imported from …/@deepseek-ai/dsh-tools/lib/index.js`；`pnpm install --frozen-lockfile` 报 "Lockfile is up to date / Done in 28ms"，未修复。该失败点在与本任务无关的 `dsh-tools` 依赖链（node 原生 TS 剥离保留值 import，vitest 走 esbuild 剔除），**不指向事件接线缺陷**；但它意味着「同一微任务窗口 3 事件→1 轮、跨窗口→3 轮、无关/非法载荷→0、卸载后→0」这组行为目前只有代码审读 + 宿主同款订阅先例支撑，真正覆盖仍在 4.2。

### 6. 非阻塞发现

1. `Suggestion` — `src/index.ts:98-104`：`CredentialsUpdatedEventSeam` 被插在 `apply` 的 TSDoc 与其声明之间，`apply`（导出入口）因此失去文档，而该「插件装配入口」文案现在挂在无关接口上（HEAD 中该注释紧贴 `apply`）。修法：把接口与其注释上移到 `apply` 的 TSDoc 之前（一次性挪两行块）。
2. `FYI` — degrade 门当前红（`node scripts/check-repo.mjs degrade` RC=1，2 处）：`src/index.ts:136` 的 `ctx.get('llm')` 未登记 `cost-panel-llm`（tasks.md:99 明确归 5.2），`tests/behaviors/credentials.spec.ts` 缺 `// degrade: cost-panel-credentials` 标记（3.3 已提交的遗留，同归 5.2 校正）。均不在 4.1 边界内，但收口前须清零。
3. `FYI` — 事件四例（相关引用合并一次 / 无关忽略 / 非法载荷与回调异常不抛 / 卸载解绑）的运行时覆盖必须落在 4.2（`apply.spec.ts`）；本任务无非测试证据可用，4.2 若只补「服务缺席」类用例，需求 3.1 将无机器证据。
4. `FYI` — 该改动与 `task-back/*.md` 尚未提交（HEAD 停在 `4ff26ff0`），按 kiro-impl 步骤 e 应与任务同批提交，交控制器收口时补提。
