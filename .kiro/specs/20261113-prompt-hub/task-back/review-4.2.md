---
STATUS: DONE
TASK: 4.2
VERDICT: APPROVED
RC: 0
EVIDENCE: task-back/review-4.2.md
---

## 评审结论

**APPROVED**。任务 4.2（模型解析与可用性判定）交付 `src/behaviors/polish.ts` 的 `resolveModelAvailability()` 与 `tests/behaviors/polish.spec.ts`（10 用例），判据与 `task-back/spike-llm.md` §2/§8 逐字对齐（`listProviders()` 命中 **且** `resolveModelInfo(provider, model, signal)` 成功，两件任一不成立即不可用），不可用只产出设计已封闭的 `model-unavailable`（`retryable: false`），无回退路径、无模型调用、无 `shared/config` 引用。四项独立核实点（`import type`、四类分支、不发起调用、RED/变异）全部通过，边界未溢出。

## 机械检查

| 检查 | 结果 |
|---|---|
| Tests | PASS — 独立复跑最小集 `vitest run tests/behaviors/polish.spec.ts --maxWorkers=1` → `1 passed / 10 passed`，`SPEC_RC=0`；落盘证据 `impl-4.2.log` 为 `8 files / 124 passed`、`RC=0` |
| 证据新鲜度 | PASS — 最终源改动 `polish.ts` mtime `22:39:45`（变异还原时刻）早于 `impl-4.2.log` `22:39:56`，green 运行发生在还原之后 |
| TBD/TODO grep | CLEAN（0 匹配，`src/behaviors/polish.ts` + `tests/behaviors/polish.spec.ts`） |
| Secrets grep | CLEAN（0 匹配；错误对象只有 `code` + `retryable`，不含模型名/凭据） |
| Static checks | PASS — `pnpm exec tsc -b packages/dsh-prompt-hub --force` `TSC_RC=0`（**强制重建**，非增量空跑）；`pnpm exec oxfmt --check packages scripts` `OXFMT_RC=0`（599 files，独立复跑） |
| Boundary | WITHIN（见「边界」节） |
| Boundary audit | CLEAN（无隐藏依赖、无私自扩码、未越到 `routes/` 与 client 半区） |
| RED phase | VERIFIED（行为断言级，非装配级） |

## 独立核实（7 点，逐条）

### 1. `import type` 名副其实 — 通过

`rg -n "dsh-llm" packages/dsh-prompt-hub/src packages/dsh-prompt-hub/tests` 共 3 条命中：

- `src/behaviors/polish.ts:33` — `import type { LlmProviderInfo, LlmResolvedModelInfo } from '@deepseek-ai/dsh-llm'`
- `src/behaviors/polish.ts:63` — 注释提及（非导入）
- `tests/behaviors/polish.spec.ts:21` — `import type ...`（类型）

`rg -n '^import (?!type)' -P src tests` 的结果清单里，**没有任何一条指向 `@deepseek-ai/dsh-llm`**；`polish.ts` 对宿主 LLM 的唯一导入就是那条 `import type`。devDependency 不进运行时产物这一裁决（`task-back/decisions.md`）在代码上成立，宿主里不会出现值导入炸点。`PolishLlmSeam` 是包内自声明的窄接口（`listProviders` / `resolveModelInfo` 两法），值面不 import。

### 2. 判定语义 — 四类分支各有独立断言，无回退路径

| 分支 | 承载用例 | 断言 |
|---|---|---|
| provider 有效 + **model 无效**（票面点名） | `provider 有效但 model 无效时判不可用，且不回退到其它模型` | `result.ok === false` + `toEqual({ok:false,error:{code:'model-unavailable',retryable:false}})` + `resolved` 轨迹 `[['deepseek','deepseek-nonexistent']]` |
| provider 无效 | `provider 未注册时判不可用，且不进入 model 解析` | `toEqual(不可用)` + `resolved === []`（连 model 解析都没进） |
| provider 空 | `it.each` 第 1、3 例（`''` / `'   '`） | `toEqual(不可用)` + `resolved === []` |
| model 空 | `it.each` 第 2、4 例（`''` / `'  '`） | 同上 |

四类**各为独立用例**（`it.each` 展开为 4 个具名用例），不是一条用例兼判；另有 `llm` 未挂载、`listProviders` 抛错两条退化分支与一条 `ok: true` 正例。

**无回退**：`resolved` 轨迹断言是硬证据——「回退到第一个可用模型」必然留下第二次 `resolveModelInfo` 调用，轨迹长度就不等于 1。实现里也没有 `listModels` 成员判断（spike §8 第 2 条明确禁止，catalog 是 advisory），没有 `?? catalog[0]` 一类猜测路径。

### 3. 不发起调用 — 通过（静态不可达 + 轨迹可查）

- `rg -n "\bstream\(" packages/dsh-prompt-hub/src` → 0 命中；`polish.ts` 全文只有 `listProviders()` 与 `resolveModelInfo()` 两个宿主调用。
- `PolishLlmSeam` 窄接口**不含 `stream`**，实现拿不到调用面，类型层面即不可达。
- 测试用假 llm 面（`makeSeam`，按宿主语义建模：未知 provider → `NO_ADAPTER`、未知 model → `UNKNOWN_MODEL`，均 reject），全部断言落在被测函数翻出的错误码与调用轨迹上，未针对假件本身。
- 「未发起调用」无显式计数断言（如 `streamCalls === 0`），但由窄接口保证；见建议 2。

### 4. RED 与变异 — 够格

- **RED**（`impl-4.2-red.log`，185 行，含 `RC=1`）：`Tests 9 failed | 115 passed (124)`，原文 `AssertionError: expected true to be false` 指向 `polish.spec.ts:80` 的 `expect(result.ok).toBe(false)` —— 落在**行为断言**上，不是 import/装配失败。恒回 `{ok:true}` 的桩下恰好 1 条转绿（源级守卫），与「9 failed」自洽。
- **变异**（`impl-4.2-mutation.log`，59 行，`RC=1`）：把 `resolveModelInfo` 的 reject 吞成成功（`.catch(() => undefined)`）后 `1 failed | 123 passed`，转红的是**票面点名的那条**——`FAIL tests/behaviors/polish.spec.ts > 润色 · 模型可用性判定 > provider 有效但 model 无效时判不可用，且不回退到其它模型`，其余 9 条仍绿，证明用例不是靠同一处断言批量连坐。
- **还原**：我复读 `polish.ts:112` 为 `await llm.resolveModelInfo(provider, model, signal)`，无 `.catch` 残留，`RESTORED_OK` 成立。

### 5. 契约对齐 — 与 design §Host / Model 一致

- design `PolishResult.error` 为 `{ readonly code: PolishErrorCode; readonly retryable: boolean }`；`ModelAvailability` 的失败臂为 `{ ok: false; error: { code: 'model-unavailable'; retryable: false } }` —— **同构**，4.3 可直接并进 `PolishResult`（成功臂 `{ok:true}` 对应 `ok:true` 且 `text` 缺省）。
- design 规定「**先**解析模型，确认可用后才发起调用」；实现把解析拆成独立函数而不塞进 `polish()`，正是该顺序的最小落点，且未提前实现 4.3 的调用面。
- design 把空串校验写在「前置条件（空则由路由层直接回 `model-unavailable`）」；本票票面明写「任一为空或不可用即返回不可用结论」，实现重复兜一层，两处结论码相同，不构成分歧。
- **错误码未私扩**：`PolishErrorCode` 为 design §Host/Model 与 §Error Handling 已列的 7 码逐字对应（`empty-draft` / `model-unavailable` / `timeout` / `rate-limited` / `auth` / `network` / `unknown`）；本票实际只产出 `model-unavailable`，其余只钉在类型上，未新增任何码名。
- 类型面核实：宿主 `LlmProviderInfo { id; name }`、`LlmResolvedModelInfo extends LlmModelInfo { provider; id; name; ...? }`（必需字段恰为三者）、`resolveModelInfo(provider, model, signal?)` —— 与窄接口声明逐字一致，`tsc -b --force` 复跑 `RC=0` 佐证。

### 6. 边界 — 未溢出

`git status --porcelain` 全量：

```
 M packages/dsh-prompt-hub/package.json
 M pnpm-lock.yaml
?? .kiro/specs/20261113-prompt-hub/handoff.md
?? .kiro/specs/20261113-prompt-hub/task-back/impl-4.2.md
?? packages/dsh-prompt-hub/src/behaviors/polish.ts
?? packages/dsh-prompt-hub/tests/behaviors/polish.spec.ts
```

- **未碰** `src/routes/**`、client 半区、`shared/config`（`rg` 该词在 `polish.ts` 只出现在注释里，无 import）、`requirements.md` / `design.md` / `tasks.md`（三件 `git status` 空）。
- `package.json` **只增** devDependencies 一行 `@deepseek-ai/dsh-llm: ^0.1.1-rc.2`；`pnpm-lock.yaml` **只增** 3 行 importer 条目（`@@ -400,6 +400,9 @@`，即 `:403-405`，与自述相符），无其它依赖漂移、无 resolution 变化。
- 新增面严格落在 `_Boundary: behaviors/polish_`（源码 + 同路径测试）。

### 7. 格式门 — 绿（独立复跑，非取自述）

`pnpm exec oxfmt --check packages scripts` → `OXFMT_RC=0`，`All matched files use the correct format.`（599 files / 12 threads）。上一票因该门被驳回过，此处已自证。

## 发现

1. **FYI** — `resolveModelInfo` 期间被 abort 时同样收敛为 `model-unavailable`（`retryable: false`）。本票错误码集被票面限定为单一码，故此时唯一可行；但用户主动取消（需求 6.6）若在 4.3/4.4 继续落到「模型不可用」，会给出误导性提示。回执 `impl-4.2.md:70` 已明示「取消语义属 4.3/4.4」，无需在本票整改，**4.3 接调用面时必须区分 `signal.aborted` 与不可用**。
2. **Suggestion** — 「未发起调用」目前靠窄接口（无 `stream`）静态保证，测试无显式计数断言。4.3 一旦把 `stream` 并进 seam，建议补一条调用次数断言（正例计 1、不可用分支计 0），防止未来在解析失败时误发一次调用。
3. **FYI** — `package.json` / `pnpm-lock.yaml` 在 `_Boundary: behaviors/polish_` 之外，且 `task-back/decisions.md` 原定落点是「4.3 开工时改」。本票先改的合理性：其公开窄接口 `PolishLlmSeam` 本轮就要用 `LlmProviderInfo` / `LlmResolvedModelInfo`，不加则只能自造形状、丢掉类型漂移保护。变更形态符合评审要点 #6 的许可（只增 devDependency + 对应 importer 条目），不追加整改。
4. **FYI** — `PolishErrorCode` 一次性钉全 7 码（含本票不产出的 `empty-draft` / `timeout` 等）。这是设计封闭词表的类型化，非私扩；但 4.3/4.4/4.5 落日志与响应时仍须守住 `R-1-HS-CFG-6`（不含模型名与凭据）——当前实现在错误对象里只留 `code` + `retryable`，已合规。
5. **FYI** — `polish.ts` 尚无装配点（`src/index.ts:39` 只有一行提到未来装配的注释），`rg "behaviors/polish"` 除测试外无引用。属计划内：装配归 3.3 / 4.3，本票「可观察完成」只要求测试与日志，不构成缺陷。

## 机械证据附录

```
# 独立复跑（本次评审）
SPEC_RC=0   vitest run tests/behaviors/polish.spec.ts --maxWorkers=1 → 1 passed / 10 passed
TSC_RC=0    pnpm exec tsc -b packages/dsh-prompt-hub --force
OXFMT_RC=0  pnpm exec oxfmt --check packages scripts（599 files）

# 落盘证据（实现者）
impl-4.2.log          RC=0（8 files / 124 passed）+ RC=0（oxfmt）+ RC=0（tsc）
impl-4.2-red.log      RC=1（9 failed / 115 passed，`expected true to be false` @ spec:80）
impl-4.2-mutation.log RC=1（1 failed / 123 passed，票面点名用例转红）
```
