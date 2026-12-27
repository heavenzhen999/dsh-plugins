---
STATUS: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.md
---

## 变更摘要

独立核实 `git status` / `git diff` / 四个文件全文与两份生产模块（`credentials.ts`、`credential-state.ts`），并复跑定向、全包、typecheck、lint 与残留扫描，结论 APPROVED。要点：

- 工作区仅四个凭据测试文件 `M`（+回执 `??`），`src/**` 零改动，恰在 `_Boundary_: CredentialResolver 测试, CredentialStateReader 测试` 内。
- 定向命令 RC=0：`Test Files 4 passed (4)`、`Tests 95 passed (95)`，分文件 21/36/23/15，与实现者自报逐项一致。
- 断言对准真实生产路径（引用 trim、`source` 回落 `discovered`、`masked` 非串→`null`、`writable === true`、Open Design 不触 `describe`/`withSecret`），键集合与调用序列均被显式钉住，破坏实现必红。
- 残留与明文：`maskSecret|settings\.yaml|redactSecrets: false` 0 命中，`sk-…`/显式 `apiKey` 夹具 0 命中；夹具明文一律 `placeholderSecret()`（前缀 `stub-placeholder:`）。
- 包级 test RC=1（6 例）、typecheck RC=2（5 错）全部落在 `src/index.ts`（4.1）、`apply.spec/channel-members-e2e`（4.1/4.2）、`routes/state-provider-*`（5.1），本任务四文件零失败零错误。
- 非阻塞项见「证据明细」§7（apply 级用例承接清单的传递、两处类型钉子、未提交）。

## 证据明细

### 1. 边界与真实改动

- `git status --porcelain`：`M tests/behaviors/credential-chain.spec.ts`、`M …/credentials-by-channel.spec.ts`、`M …/credentials.spec.ts`、`M …/provider-credential-source.spec.ts`、`?? …/task-back/impl-3.3.md`。无 `src/**`、无 `routes/**`、无 `apply.spec.ts`、无 `tasks.md`。
- `git diff --stat -- packages/dsh-cost-panel/tests`：4 文件 1012+/1042−；`tests/stubs/host-services.ts` 未被改动，夹具复用的是 1.2/3.2 已落库的桩工厂。
- 边界审计：未新增跨边界依赖；四个文件只 import 本包 `src/behaviors/{credentials,credential-state,amr-config}.ts` 与 `tests/stubs/host-services.ts`；无「顺手改成集成任务」的迹象（apply 级用例反而被移出，见 §6）。

### 2. 机械检查（复跑，非引用实现者自报）

- 定向：`pnpm -C packages/dsh-cost-panel exec vitest run <四文件> --maxWorkers=1` → RC=0，`4 passed`、`95 passed`（`/tmp/r33-target.log`）。
- 全包：`pnpm -C packages/dsh-cost-panel test` → RC=1，`4 failed | 81 passed (85)`、`6 failed | 1871 passed (1877)`；失败面 = `apply.spec.ts:403/461/690`（3 例）、`channel-members-e2e.spec.ts`（3 例）、`routes/state-provider-candidates|unavailable.spec.ts`（导入已删的 `parseHarnessSettings`，0 test）。
- typecheck：RC=2，5 错全在边界外——`src/index.ts:12/180/291`（`SettingsReader`、`settings` 依赖、`credentials` 未按 getter 传入 → 4.1）、两个 routes 测试 `:13`（→ 5.1）；四文件 0 错。
- lint：`npx oxlint --deny-warnings <四文件>` → RC=0，`0 warnings and 0 errors`。
- 残留：`rg -n "maskSecret|settings\.yaml|redactSecrets: false" <四文件>` → 0 命中；`rg -n "sk-[A-Za-z0-9]{3,}|apiKey\s*:\s*['\"]"` → 0 命中。
- 占位标记：`rg -n "\.skip|\.todo|\.only|TODO|FIXME|HACK|XXX|TBD" <四文件>` → 0 命中（无用例被禁用、无推迟标记）。
- RED 阶段：`impl-3.3.log` §1 有改前实测片段（`Test Files 4 failed (4)`、`Tests 32 failed | 38 passed (70)`），与「旧断言期待本地掩码/显式 apiKey 优先」的判定相符 → VERIFIED。

### 3. design 一致性

- `#### CredentialResolver`：引用只经注入的 `credentialRefOf`（`credentials.spec.ts:44-51`、`credentials-by-channel.spec.ts:65-80`）；`resolve` 出口键集 `['ref','source','state']` 被显式断言并验 `JSON` 不含明文（`:257-258`）；`source` 透传与空白回落 `discovered`（`:92-114`、`credential-chain.spec.ts:32-55`）；`undefined`/空值/空白值/抛错/服务缺席/`resolve` 缺失/非法 ref/`credentialRefOf` 缺失-抛错-非字符串一律 `no-credentials` 且不触达宿主（`:140-243`）；Open Design AMR 唯一来源、宿主同名引用隔离、其余四家 AMR 零调用（`credentials-by-channel.spec.ts:109-178`、`credential-chain.spec.ts:125-183`）；就绪一次性 + 延迟挂载 + getter 抛错恢复 + 钩子抛错吞掉（`:325-441`）；`probeReadiness` 语义（`:391-420`）。
- `#### CredentialStateReader`：四字段逐项透传且 `describe` 收到通道自身引用（`provider-credential-source.spec.ts:83-94`）；`masked` 缺失/非字符串 → `null` 且不补掩码（`:96-132`）；`source` 缺失/空串 → 无该键（`:116-124`）；`writable` 缺省 `false`（`:108-114`）；描述缺失/未实现/`configured:false`/抛错/服务缺席/`credentialRefOf` 抛错 → 未配置常量且 `refresh` 不抛（`:135-216`）；Open Design `{configured:true, source:'amr-profile', masked:null, writable:false}` 且 `describe`/`refOf`/`withSecret` 零调用（`:237-263`）；`get`/`peek`/`refresh` 快照语义与按通道隔离（`:299-368`）。
- `## Security Considerations`：出口无明文字段（`:266-296`，逐值 `String(value)` 不含明文）；掩码真源只取宿主；非法引用不问宿主（`credentials.spec.ts:208-220`）；`maskSecret` 已无任何断言或调用（残留扫描 0）。
- `## Testing Strategy` 凭据解析 / 只读投影两组清单逐条有承载用例；`## File Structure Plan:138` 明确 `credential-chain.spec.ts` = 「引用解析 + AMR + 无凭据」，本文件当前结构（4 个 describe）与之吻合。

### 4. 需求覆盖

- 2.1 只经宿主服务取值（`credential-chain.spec.ts:103-122` 塞入设置读面不改变结论）；2.2 描述驱动投影；2.3 缺失/未配置降级；2.4 AMR 唯一来源与隔离；2.5 引用名按非敏感信息处理（`credentialRef` 语法与 `ref` 回传断言）；2.6 日志/输出无明文；3.3 延迟挂载恢复（`credentials.spec.ts:366-389`、`credential-chain.spec.ts:272-288`、`provider-credential-source.spec.ts:350-367`）；3.4 服务缺席可观测降级（`probeReadiness()===false`、未配置常量）；4.5 投影形状与未配置常量不变；5.2 桩驱动、夹具仅占位值。
- 需求 2.5 / 3.4 各有至少一条可观察断言承载，无「只靠类型」承载的验收项。

### 5. 测试质量

- 断言形态：显式期望对象 + 键集合 + 调用序列（`resolveCalls`/`describeCalls`/`vi.fn` 调用次数）三者并用；不存在「只断言 resolves 不失败」的空壳用例。
- 可失败性抽检：把 `credentials.ts` 的 `HOST_SOURCE_FALLBACK`、`masked` 类型收敛、`writable === true`、Open Design 分支任一改坏，均有具名用例转为失败（对应断言位置见 §3），不依赖实现细节的内部结构。
- 夹具：明文值只来自 `placeholderSecret(ref)`（`stub-placeholder:` 前缀，同 ref 稳定），桩在构造期拒绝形似真实密钥的字符串；断言侧另有 `JSON.stringify(...).not.toContain(secret)` 防止明文漏进输出。
- 真实读盘用例（`credential-chain.spec.ts:185-240`）用 `mkdtemp` + `AMR_HOME` 隔离并在 `afterEach` 清理，不依赖宿主真实档案。

### 6. 交接与承接面（apply 级用例）

- 旧 `credential-chain.spec.ts` 的 `describe('凭据链集成（B1/M2 · apply() 真实装配）')` 与第三级中的 `apply()` 调用被移除；design 把组合根集成定位在 `apply.spec.ts`（design:586），任务 4.2 明列「状态路由输出形状不变 / 凭据字段集不变 / 掩码来自宿主描述 / 账号类与 Open Design 既有语义不变」，归属成立，不构成本任务越界或漏覆盖。
- 承接点当前是活的：`apply.spec.ts:403/461/690` 三处失败用例仍覆盖「实例注入凭据后刷新 ok」「服务就绪后补一次刷新」等 apply 级语义，4.1/4.2 修好即恢复；语义清单已写入 `impl-3.3.md` §交接。

### 7. 非阻塞发现

① `Suggestion`：移出用例的语义清单只落在 `impl-3.3.md` §21，4.2 派发时应把该清单转抄进任务卡（尤其「首帧 `/state` 的 configured/masked/usable」「真实 AMR 两跳 Bearer」「AMR 缺失零请求」三条），否则承接面可能只按 4.2 的概括项补齐、漏掉细节。
② `Suggestion`：两处「类型钉子」用例（`credentials.spec.ts:444-448`、`credentials-by-channel.spec.ts:199-202`）运行时恒真，实际效力只来自 typecheck；保留可作文档化护栏，但不应计入行为覆盖。
③ `Suggestion`：四文件改动与 `review-3.3.md` 尚未提交（HEAD 停在 3.2 的 `7eacf485`），按 kiro-impl 步骤 e 应与任务同一次提交，交控制器收口补提。
④ `FYI`：`tests/behaviors/harness-providers.spec.ts:306`、`apply.spec.ts:674,676`、`quota.spec.ts:341` 仍有 `settings.yaml` 类残留，属 5.1 收口面，不在 3.3 边界。
