---
VERDICT: APPROVED
TASK: 19.1 候选表与不可选说明行改按 provider 级凭据
RC: 0
EVIDENCE: task-back/review-19.1.md（test/typecheck/fmt/lint 原始输出 /tmp/review-19.1-*.log；变异复现 /tmp/rv19/{mA,mB,post}.log）
---

## 评审结论

**判定：APPROVED。** 本票「`src/routes/state.ts` 零改动」的断言经独立读源码 + 读提交史核实成立，不是漏做；两份测试文件的真链路用例真实、非恒真，判别力经我独立复现两条变异确认（且与实现者报告的失败用例逐条吻合）；边界与 20.2 均未越界。

### 1. 判定依据：候选面与说明行的数据源（关键点 1）

`packages/dsh-cost-panel/src/routes/state.ts`（367 行，工作区零改动，`git diff --numstat` 对该文件为 0 行）：

- **候选表**（`buildProviderCandidates`，74–85 行）：`active.activePanels.filter((id) => credentials.get(id)?.configured === true)`。`activePanels` 由 `behaviors/harness-providers.ts:531` 的 `toActiveProviders` 产出 = `PANEL_PROVIDERS.filter(panelSet.has)`（保序），`panelSet` 由 `activeRoutes × HARNESS_TO_PANEL` 求交。故候选表恰为「存在集合 ∩ 该 provider 在 DSH 侧凭据可解析」，且是 `activePanels` 的保序子序列，没有第二次发现、没有重排、没有回填。
- **说明行**（`buildProviderUnavailable`，111–135 行）：数据源是 `active.activeRoutes`（全量路由）而非 `activePanels`；`selectable` 直接取上一函数的产出（不另算凭据判据）；`mapped === undefined → 'unsupported'`（面板外自定义通道恒走该档，且此分支在查 `selectable` 之前 return，与凭据面无关），`!selectable.has(mapped) → 'no-credentials'`（该档保留）。
- **同一次发现**（handler，314–336 行）：`const active = deps.getActive()` 只出现一次，候选表、说明行、`instances[].broken`、`activeHarnessRoutes` 全部从该快照派生；凭据面 `credentialStates` 只 `await` 一次（320–329 行），候选表只读它。
- **零改动为何成立**：判据的归属可由提交史坐实——`buildProviderCandidates` / `buildProviderUnavailable` 由 `346cc3b` 引入，`command-code` 的发现目标（`PANEL_DISCOVERY_ROUTES['command-code'] = [{ namespace: 'llm-pi-ai', route: 'command-code' }]`）由 `5842218`（18.1）补齐，凭据链收敛为 provider 级单链由 `1b12778`（18.4 邻近）完成，`1a4ff39`（18.4 收口）在 state.ts 只删实例投影的凭据面（`-61/+15`，`+` 侧不含候选/说明行判据）。即：本票要求的两面数据源在 18.1/18.4 之后确实已成立，本票据实只做用例收口，属 §8「验收标准覆盖」下的正确判定，不构成漏做。

结论：任务原文的四条可观察完成与 `_Boundary` 允许的 `routes/state` 改动**均无需新代码**；实现者「判据已成立、只收口用例」的说明与我读到的代码一致。

### 2. 机械检查（我自己跑）

| 命令 | RC | 结果 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **0** | 61 文件 / 1447 例全绿 | `/tmp/review-19.1-test.log` |
| `pnpm -r typecheck` | **0** | `grep -c 'error TS'` = 0 | `/tmp/review-19.1-tc.log` |
| `pnpm fmt:check` | **0** | 618 文件全绿 | `/tmp/review-19.1-fmt.log` |
| `npx oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` | **0** | 0 warning / 0 error | `/tmp/review-19.1-lint.log` |

- **TBD/TODO/FIXME/HACK/XXX**：diff 内 0 命中（CLEAN）。
- **硬编码密钥**：diff 中的 `'sk-command-code'` / `'sk-tokenrouter'` 是注入凭据缝的测试替身假值，不落盘、不进产品代码，且与本仓既有惯例同形（`tests/routes/state-provider-unavailable.spec.ts:61-65` 的 `sk-OPENROUTER` 等、`tests/routes/index.spec.ts:189` 的 `sk-MUST-NOT-LEAK`）。CLEAN。
- **`.only` / `.skip` 残留**：两份 spec 0 命中（CLEAN）。
- **RED 阶段（本票为「判据已成立」型，等价 RED = 变异）**：**VERIFIED**，见下节。

### 3. 用例判别力（关键点 2）：我独立复现了两条变异

我在 `state.ts` 上手动施加变异、只跑这两个 spec 文件（`--maxWorkers=1`），跑完即从备份复原（复原后 `git diff --numstat` 对 `src/` 为 0 行，两个 spec 复跑 31 例全绿）：

| 变异 | 我的实测 | 实现者报告 | 一致性 |
| --- | --- | --- | --- |
| A. 删凭据求交：`...configured === true` 过滤整条替换为 `() => true` | **9 failed / 22 passed**（F2, F5, G2, G4, G5, U1, U2, U4, V2） | 8 红（m1，30 例基线） | 同向（新增 1 例 G5 也翻红，故 9 红） |
| B. 说明行改以「存在」集合为源：`for (const route of active.activeRoutes)` → `active.activePanels` | **9 failed / 22 passed**（G3, G4, U1, U2, U3, U4, V2, X1, X2） | 9 红（m2） | **逐条完全相同** |

- 变异 B 的 9 条失败与实现者 `impl-19.1-m2.log` 的失败清单**逐条一致**，说明「说明行改源」会让 `unsupported` 档整体失守，且新用例（G3/G4/V2）在其中——新用例确实随实现退化而失败，**不是恒真**。
- 变异 A 证明「候选表不按凭据求交」时新用例 G2/G4/G5/V2 与既有 F2/F5/U1/U2/U4 同时翻红。
- 实现者报告的第三条（恢复 18.1 前空发现目标 → 4 红）我未复现（其失败集只涉及发现面，与本票判据改动面不同源，且前两条已足以证明判别力）；其日志 `/tmp/impl-19.1-red-legacy.log` 显示 `4 failed | 26 passed`，形态可信。
- 复原路径已核实：`git status --porcelain -uall` 当前仍只有两个测试文件 `M`，`src/` 无痕。

### 4. 可观察完成四条（关键点 3）：逐条有断言

| 任务原文的可观察完成 | 承载用例 | 断言实质 |
| --- | --- | --- |
| Command Code 在 DSH 侧配了凭据时出现在候选表 | `G1`（candidates spec）、`V1`（unavailable spec） | 发现面先自证 `activeHarnessRoutes === ['command-code']`（段值现算，非手写），再断言候选逐项等于 `PROVIDER_LABELS['command-code']`；`resolve` 恰调 1 次且参数为 `COMMAND_CODE_API_KEY`（证明引用名来自该通道自己的发现目标） |
| 凭据被移除后进说明行并带「凭据不可解析」 | `G2`、`V2` | 通道仍在（`activeHarnessRoutes` 不变）但 `providerCandidates === []`，说明行恰为 `{ command-code, reason: 'no-credentials' }` |
| 面板外自定义通道恒 `unsupported`、且不查其凭据 | `G3` | `tokenrouter` 配了 `apiKey`（凭据可解析）仍是 `unsupported`；`resolve` 总调用次数仍为 1、参数仍只有 `COMMAND_CODE_API_KEY`——面板外通道一条凭据都没问 |
| 三处结论同源（一次发现） | `G4`、`V2` | `getActive` 调用次数恰为 1；两表合并 = `activeHarnessRoutes` 的映射归一（不重不漏）；两表互斥（长度 = 去重后长度） |

补充：`G5` 额外钉住需求 1.6（凭据新增后下一次 `/state` 即进候选、旧条目不留存）；`V1` 额外钉住「空说明行是 `[]` 而非键缺席」（`expect(body).toContain('"providerUnavailable":[]')`）。期望值一律由真源现算（`PROVIDER_LABELS` / `HARNESS_TO_PANEL` / 真发现结果），只有「Command Code 必须出现」这一条是任务原文点名的硬断言，属判别力而非缺点。

### 5. 边界与越界（关键点 4、5）

- `git status --porcelain -uall` 的改动面：`tests/routes/state-provider-candidates.spec.ts`（+194/-1）、`tests/routes/state-provider-unavailable.spec.ts`（+120/-1）——**恰为 `_Boundary` 点名的两个测试文件**。两处 `-1` 只是 import 行拆分，既有用例的 `it` / `expect` 一行未改（无既有判据被悄悄放宽）。
- `src/` 零改动：`git diff --numstat` 对 `src/routes/state.ts`、`src/behaviors/harness-providers.ts` 均为 0 行；`harness-providers.ts` 未碰，实例投影（18.4 已收口）未碰。
- **未越界做 20.2**：diff 内 `instances` / `broken` 关键字 0 命中——损坏态判定没有出现在本票断言里。新增用例 `makeConfig()` 返回的配置不含 `configProviders`（`tests/routes/state-provider-candidates.spec.ts:110-118`），从输入侧也不构造损坏态场景。
- 集成方式合规：新用例注入的两条面接的是**真实现**（`collectHarnessRoutes` → `toActiveProviders`；`createCredentialResolver` → `createCredentialStateReader`），与组合根 `src/index.ts:254-260 / 367-370 / 423-426` 的装配同形——没有为测试另造一条产品里不存在的接线方式。`_Boundary` 之外的 `src/index.ts` 亦未被修改。

### 6. 发现（按严重级别）

1. **[Suggestion]** 两份 spec 各自复制了一份 `ChainInput` / `ChainCall` / `piAiProviders` / `getStateViaChain`（约 60 行）。两者已经出现细微分叉（candidates 版的 `resolve` 有显式泛型与 doc、unavailable 版无），后续再加真链路用例会二次复制。仓内已有 `tests/routes/shared/` 承载共用 helper（`config-write.spec.ts`、`instance-label.spec.ts`）。非阻塞：当前两份副本对同一行为的断言互相独立，反而互为交叉验证。
2. **[FYI]** `task-back/impl-19.1.md` 与 `impl-19.1-progress.md` 仍是未跟踪状态。按 `kiro-heaven-custom`「task-back 随任务提交」，`impl-19.1.md` 应与本票代码改动同次提交（父控提交环节处理，不是本票实现的缺陷）。`handoff-pause.md` 属前序遗留未跟踪文档。
3. **[FYI]** `impl-19.1.md` 的 RED 证据用的是三次变异（等价 RED）而非「先写用例后修实现」的经典 RED——对本票（判据已在前序成立、无产品代码改动）这是唯一可得的 RED 形态，我以独立复现替其补上了对抗性验证。

### 7. 一句话总结

候选面与说明行的 provider 级判据确实在 18.1/18.4 之后已成立，零改动不是漏做；新增的 G1–G5 / V1–V2 在真链路上逐条钉住任务的可观察完成，且我独立复现的「删凭据求交」（9 红）与「说明行改源」（9 红、失败清单与实现者逐条一致）证明它们会随实现退化而失败。
