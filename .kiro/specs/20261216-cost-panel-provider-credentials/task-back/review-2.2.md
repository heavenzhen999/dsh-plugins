---
STATUS: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- 文件面：`tests/behaviors/harness-providers.spec.ts`（重写，39 例）、`scheduler-recovery.spec.ts`（改目录桩驱动，3 例）、`discovery-convergence.spec.ts`（+2 行替身转发）、删除 `harness-providers-catalog.spec.ts`（9 例并入）；生产源码零改动（`git status` 仅 4 个测试路径）。
- 独立复跑：定向三文件 `3 passed / 44 passed` RC=0；`tsc --noEmit` RC=2、7 条错误全在承接面（`src/behaviors/credentials.ts` ×4、`src/index.ts` ×1、两条路由 spec ×2）；全包 `pnpm test` RC=1、`8 failed / 51 failed` 全属 3.3/4.1/4.2/5.1，三个目标文件在同一轮全绿；定向 oxlint RC=0。
- 覆盖对得上任务：目录新增/改名/移除与乱序去重、非默认命名空间与根路径、`describe` 恒以 `{ redactSecrets: true }` 请求（`redactSecretsRequests === [true] / [true, true]`）、明文不进入任何出口、旧 `settings.yaml` 存在不影响发现、模型候选两个全局命名空间、官方直连 origin 与默认回落、一般通道未配为 `null`、两类服务缺失/抛错降级（`// degrade: cost-panel-llm`、`// degrade: cost-panel-settings` 各就位）、引用名合法性与账号/OpenDesign 缺省、引用集合去重排序并随通道移除消失、快照副本隔离。
- 迁移保真：`scheduler-recovery.spec.ts` R1/R2/R3 标题与断言口径逐条保留（损坏态 `disabled` + `fetchedAt: 0`、退避封顶后放回立即取数、零写配置且实例引用不变），新增 `directory.reads() >= 3` 钉住「每轮重读」。
- 删除合理性：被删 catalog 9 例在合并后文件逐条有等价或加强用例（目录定位、脱敏选项、origin/回落、模型候选、映射缺省、字典序去重、两类服务缺席），非净损失。
- 残留扫描（三个目标文件）：仅 `harness-providers.spec.ts:306` 一处临时 `settings.yaml` 路径——该用例自身落盘后断言「不参与发现」，属任务允许的临时文件；`redactSecrets: false` / `maskSecret` / `parseHarnessSettings` / 旧 `settings.get` 零命中；无 TBD/TODO/FIXME，无硬编码密钥（明文夹具均为可辨识占位值）。
- 非阻塞观察：实现者回执与原始输出落在 `<worktree>/task-back/`（仓库根、未跟踪），而非本 spec 的 `task-back/`；其 `EVIDENCE` 指向 `.log`。提交前应移入 `.kiro/specs/20261216-cost-panel-provider-credentials/task-back/` 并把 `EVIDENCE` 改为 `task-back/impl-2.2.md`。

## 证据明细

### 1. 文件面（`git status --porcelain`）

```
 M packages/dsh-cost-panel/tests/behaviors/discovery-convergence.spec.ts
 D packages/dsh-cost-panel/tests/behaviors/harness-providers-catalog.spec.ts
 M packages/dsh-cost-panel/tests/behaviors/harness-providers.spec.ts
 M packages/dsh-cost-panel/tests/behaviors/scheduler-recovery.spec.ts
?? task-back/
```

`git diff --stat HEAD`：4 files changed, 653 insertions(+), 953 deletions(-)。生产源码（`src/**`）零改动，改动全部落在 `_Boundary: HarnessProviderProbe 测试_` 内。

### 2. 定向验证（本评审独立复跑）

```
pnpm exec vitest run tests/behaviors/harness-providers.spec.ts \
  tests/behaviors/scheduler-recovery.spec.ts tests/behaviors/discovery-convergence.spec.ts --maxWorkers=1
DIR_RC=0
 ✓ tests/behaviors/discovery-convergence.spec.ts (2 tests)
 ✓ tests/behaviors/scheduler-recovery.spec.ts (3 tests)
 ✓ tests/behaviors/harness-providers.spec.ts (39 tests)
 Test Files  3 passed (3)   Tests  44 passed (44)
```

### 3. 类型检查（中间态，承接面）

```
pnpm exec tsc --noEmit -p tsconfig.json   → TSC_RC=2，7 条错误
src/behaviors/credentials.ts(9..12) 缺 readDiscoveredCredentialRef / settingsRouteNodeOf / CredentialDiscoveryTarget / SettingsReader  → 承接 3.1
src/index.ts(12) 缺 SettingsReader                                                                                              → 承接 4.1
tests/routes/state-provider-candidates.spec.ts(13)、state-provider-unavailable.spec.ts(13) 缺 parseHarnessSettings             → 承接 5.1
```

三个目标测试文件在 `tsc` 输出中零错误。

### 4. 全包测试（中间态，承接面）

```
pnpm test   → FULL_RC=1
 Test Files  8 failed | 77 passed (85)
 Tests       51 failed | 1801 passed (1852)
失败文件：credentials(12)、provider-credential-source(21)、credentials-by-channel(7)、credential-chain(5) → 3.3；
          apply(3)、channel-members-e2e(3) → 4.1/4.2/5.1；
          routes/state-provider-candidates、state-provider-unavailable（文件级 import 失败）→ 5.1
```

三个目标文件均在 passed 集合内，失败清单不含本任务文件。

### 5. 静态检查与残留

```
oxlint --config .oxlintrc.json --deny-warnings <三个文件>  → LINT_RC=0
grep -rn 'settings\.yaml|redactSecrets: false|maskSecret|parseHarnessSettings|readFileSync' <三个文件>
  → 仅 harness-providers.spec.ts:306（用例内主动落盘的临时旧配置文件路径）
grep -rnE 'TBD|TODO|FIXME|HACK|XXX' <三个文件>  → 0
grep -rn 'degrade:' <三个文件>  → 479 cost-panel-llm、518 cost-panel-settings
```

### 6. 需求/设计一致性逐条

- 1.1/1.2/1.4：通道集合只来自 `listProviders()`，新增/改名/移除各在下一次 `refreshActive()` 生效（`mutableDirectory`，含 `reads()` 计数）；旧配置文件存在时结果不变（临时目录 `settings.yaml` 用例）。
- 1.3：非默认命名空间（`custom-llm`）、根路径（`settingsPath: []`）、同命名空间多通道隔离、`settingsNs` 缺失/`settingsPath` 非法时跳过定位但保留通道。
- 1.5 / Security：`redactSecretsRequests === [true]`、`[true, true]`；描述符保留 `apiKey` 的对照用例断言发现结果与 `credentialRefs()` 均不含明文。
- 2.5：引用名从 `apiKeyEnv` 读出并 trim；非字符串/空白读作未配置。
- 3.2/3.3/3.4：`llm` 缺失（带降级标记）→ 空发现；`llm` getter 抛错、`listProviders` 抛错、`settings` getter 抛错、`describe` 抛错/方法缺失/非数组 → 只留通道或空发现，均不抛；目录与设置延迟挂载各有一例恢复。
- 4.3/4.4：`scheduler-recovery` 保留「移出→放行回 → 下一轮 tick 自愈」「退避账清空后立即取数」「恢复全程零写配置」；端点用例覆盖「一处通道读自己 `baseURL`、`defaultBaseURL` 不改写、官方直连取 origin、缺失/非法回落 `https://api.deepseek.com`」。
- 5.2：夹具全部经 `tests/stubs/host-services.ts`（1.2 交付）驱动，明文仅可辨识占位值；`resolveDshHome` 的 4 例随共享包去重删除，`packages/dsh-plugin-shared/tests/host/dsh-home.spec.ts` 已完整覆盖同名导出，无覆盖净损失。
- design「HarnessProviderProbe」契约：测试装配的 `HarnessProviderProbeDeps`（`llm` / `settings` 惰性 getter）与 `refreshActive/getActive/credentialRefOf/credentialRefs` 四个方法逐一对齐，未引入契约外字段。

### 7. 回执落盘位置

`<spec>/task-back/` 下缺 `impl-2.2.md` / `impl-2.2.log`；实际位于 `<worktree>/task-back/`（未跟踪）。任务文本 `tasks.md:5` 只写 `task-back/`，未写 spec 前缀，故按文档歧义处置，不判为边界违规；建议控制器提交前移入 spec 目录并按约定把 `EVIDENCE` 指向 `.md`。
