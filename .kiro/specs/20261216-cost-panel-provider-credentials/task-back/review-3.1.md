---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- 边界内实现已核实：`src/behaviors/credentials.ts` 单文件改动（`git status` 另仅 task-back 证据文件），依赖面为 `{credentials, credentialRefOf, amrProfile, onServiceAvailable}`，与 design「CredentialResolver / Service Interface」逐项一致。
- 独立复跑门禁：`typecheck` RC=2（51 条 TS 错误，`credentials.ts` 零错误，全部落在 3.2 的 `credential-state.ts`、4.1 的 `index.ts`、3.3/5.1 的 `tests/**`）、`build` RC=2（同 3 条）、`test` RC=1（8 failed 文件 / 38 failed 例，集合全为旧夹具或被移除读面），与改前基线同文件集合、无新增失败文件。
- 独立行为探针（评审自写，落 `/tmp`，不污染仓库）29/29 PASS：宿主 source 透传与 `discovered` 回落、单次 `resolve(ref)` 且只带引用名、`resolve` 出口无 `value`、非法/空白引用零宿主调用、四类失败归一 `no-credentials` 不抛、`open-design` 零宿主调用走 AMR、AMR 缺失 `no-credentials`、就绪回调一次性且延迟挂载后恢复、getter 抛错不冒泡、无 `maskSecret` 导出。
- 明文面：模块内明文仅出现在 `CredentialResolution.value` 与 `withSecret` 回调参数；无日志、无错误消息携带值；`resolve` 结论无明文字段。
- 掩码面：本地 `maskSecret` 及常量整体删除，残留扫描（`maskSecret|readExplicitKey|channelTargets|settingsRouteNodeOf|redactSecrets: false`）0 命中；`CredentialDescription` 仅透传宿主 `masked`。
- 非阻塞项：`impl-3.1-contract-check.mts` 为未跟踪的评审期证据脚本，提交前必须删除（不入库）；`CredentialSource` 放宽为 `string` 后 `Exclude<..., 'none'>` 退化为恒等，属可读性小瑕疵。

## 证据明细

### 1. 文件面与边界
`git status --porcelain`：` M packages/dsh-cost-panel/src/behaviors/credentials.ts`、`?? task-back/impl-3.1.md`、`?? task-back/impl-3.1-contract-check.mts`（后者应删）。`tests/**`、`index.ts`、`credential-state.ts`、`harness-providers.ts`、`tasks.md` 零改动，与 `_Boundary: CredentialResolver_` 相符；无越界修改，也无把 3.2/4.1 的接线提前塞进本文件的跨边界协作。

### 2. 设计契约逐条核对（design.md:359-419）
- 引用来源：只来自注入的 `credentialRefOf`；`refOf` trim 后用 `isCredentialRefName` 校验，非法/空白/抛错 → `null`，**不调宿主**（Security 节「非法 apiKeyEnv 名字不调用宿主服务」）。
- 取数：`seam.resolve(credentialRef(ref))`；`value` 非字符串或 trim 空 → `no-credentials`；`source` 取宿主字符串，缺失/空白回落 `'discovered'`，与 design:369 一致。
- 删除项：`maskSecret` / `readExplicitKey` / `channelTargets` / `settingsRouteNodeOf` / `redactSecrets: false` / `SettingsReader` / `CredentialDiscoveryTarget` / `DEEPSEEK_OFFICIAL_CHANNEL` 导入全部退场，`settings` 依赖已从接口移除（design:367,417）。
- AMR 例外：`runChain` 首行短路 `open-design` → `amrOnly`，不读 `credentialRefOf`、不触达 seam（需求 2.4 / design:368）。
- 就绪：`observeServices()` 每次现取 `seamOf`，`readyFired` 保证一次性回调，无负结果缓存；`probeReadiness()` 返回 `readyFired`（幂等），`onServiceAvailable` 抛错被吞（design:371）。
- 形状：`resolve` / `withSecret` / `probeReadiness?` 签名不变；`CredentialSeam.resolve` 改 `ResolvedCredentialLike`、`CredentialDescription` 增 `masked?`，均与 design:382-411 逐字对应；`credentialRef` / `isCredentialRefName` / `CREDENTIAL_REF_PATTERN` 导出保留。

### 3. 独立行为探针（评审自写，非实现者脚本）
以 `/tmp/r31-indep.mts` 直接驱动 worktree 内 `credentials.ts`，29 条断言全 PASS、RC=0。覆盖与实现者脚本重叠的高风险面，并额外核对「非法引用零宿主调用」「getter 抛错双通道均不冒泡」「AMR 分支在宿主同名引用存在时零调用」。

### 4. 实现者证据复核
- `task-back/impl-3.1-contract-check.mts`：本人复跑 `RC=0`，`PASS 28 / FAIL 0`，与回执一致；脚本本身可作评审证据，但**不是**可入库交付物。
- RED 证据形态：`git show HEAD:…/credentials.ts` 仍含 `maskSecret`、`settings?`、`channelTargets`、`explicit-key`，故新契约在改动前必然为红；`tests/**` 属 3.3 边界，本任务以「改前基线 + 桩驱动契约脚本」替代真实 RED 用例，可接受，真实用例由 3.3 承接（需求 2.x 的正式覆盖仍在 3.3）。
- 回执格式：首段 YAML 缺 `---` 围栏（2.2 同款遗留），且 `RC: 0` 取「本任务口径」而非包级门禁值；均属格式一致性 FYI，不影响裁决。

### 5. 门禁红点归属（本人实测，非采信回执）
- `typecheck` RC=2：`grep -c 'error TS'` = 51；`credentials.ts(错误行)` 仅作为被 import 方出现在 `credential-state.ts(8,10)` 与 `credentials.spec.ts(12,3)` 的 `maskSecret` 缺失报错里，本文件自身 0 条。
- `build` RC=2：同 3 条（`credential-state.ts` ×1、`index.ts` ×2）。
- `test` RC=1：失败文件 8 个——`apply.spec`(3)、`channel-members-e2e`(3)、`credential-chain`(4)、`credentials-by-channel`(4)、`credentials`(12)、`provider-credential-source`(12)、`state-provider-candidates`(集合级)、`state-provider-unavailable`(集合级)；逐条看均为旧语义断言（`maskSecret`、显式 `apiKey` 优先、`llm-pi-ai`/`llm-deepseek` 硬编码目标、`settings` 依赖）或 3.2 未落的投影/集合导入失败，无一条是本任务应保留行为的回归。
- `oxlint packages/dsh-cost-panel/src/behaviors/credentials.ts`：0 warnings / 0 errors，RC=0；无 `TBD/TODO/FIXME/HACK/XXX`，无硬编码密钥样式。

### 6. Findings
1. **[Suggestion]** `task-back/impl-3.1-contract-check.mts` 未跟踪，属评审期证据脚本；提交前删除（`git add` 清单只含 `impl-3.1.md` + `review-3.1.md`），避免 3.3 真实用例与它长期并存。
2. **[Suggestion]** `CredentialSource = string` 后 `source: Exclude<CredentialSource, 'none'>` 恒为 `string`，该 `Exclude` 已无判定力；后续可改为 `source: string` 或保留字面量联合再 `| string`，纯可读性问题。
3. **[FYI]** 回执首段缺 `---` 围栏、`RC: 0` 为本任务口径（包级门禁实为 2/1/2），已在回执正文说明，不构成误导性结论。

### 7. 结论
边界内契约、明文/掩码退场、失败归一、AMR 例外隔离、就绪语义五项均有独立实测支撑；无跨边界耦合新增，无越界改动。APPROVED。
