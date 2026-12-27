---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

# 票 4.2 回执 · 模型解析与可用性判定

## 变更摘要

- 新增 `src/behaviors/polish.ts`（119 行，含头注）：`PolishErrorCode` / `PolishError` / `PolishLlmSeam` / `ModelAvailability` 与 `resolveModelAvailability()` 一个函数，只回答「这一对 `provider`+`model` 现在能不能用」。
- 判据照 `task-back/spike-llm.md` §2/§8：`listProviders()` 命中 `provider` 的 `id` **且** `resolveModelInfo(provider, model, signal)` 成功；provider 未注册时根本不进 model 解析（区别于「model 不被认识」）。
- 不可用只有一种结论 `{ ok: false, error: { code: 'model-unavailable', retryable: false } }`；`llm` 未挂载、provider/model 为空或纯空白、`listProviders` 抛错、`resolveModelInfo` reject 全部收敛到它，**不留未捕获 reject**、不回退到其它模型。
- 只引用设计已封闭的 `model-unavailable`，**未新增任何错误码**；`PolishErrorCode` 的另外六个码只钉在类型上，映射留给 4.4。
- 未发起任何真实模型调用、未写润色文本逻辑（4.3）、未碰 `src/routes/**`（3.3）、未碰 client 半区、未引用 `shared/config`（provider/model 由路由层传入）。
- 依赖：`package.json` 的 devDependencies 加 `@deepseek-ai/dsh-llm: ^0.1.1-rc.2`（版本同 `packages/dsh-git-worktree/package.json:51`），**仅 `import type`**；`pnpm install --lockfile-only` + `pnpm install --frozen-lockfile` 后 `pnpm-lock.yaml` 出现该 importer 条目（`:403-405`）。
- 新增 `tests/behaviors/polish.spec.ts`（10 用例，假 llm 面按宿主语义建模）；未改 `tests/routes/prompts.spec.ts`、未改 `tasks.md`/`design.md`/`requirements.md`、未建 git 提交。

## 证据明细

### RED（断言级，先跑出失败再实现）

`task-back/impl-4.2-red.log`：用例先落地，`resolveModelAvailability` 只是恒回 `{ ok: true }` 的桩（保证导入即可，不制造模块缺失错误）。

```
❯ tests/behaviors/polish.spec.ts (10 tests | 9 failed) 9ms
     × provider 有效但 model 无效时判不可用，且不回退到其它模型
AssertionError: expected true to be false // Object.is equality
 ❯ tests/behaviors/polish.spec.ts:80:23
     80|     expect(result.ok).toBe(false)
Tests  9 failed | 115 passed (124)
```

失败原因是断言不成立（`expected true to be false`），不是 import/模块缺失。唯一在 RED 阶段即绿的是源级守卫用例（桩版模块头未提 `shared/config`，落地版提到后已把该断言收紧为**只查 import 语句**、非全文匹配）。

### 变异自检（`task-back/impl-4.2-mutation.log`）

变异：`await llm.resolveModelInfo(provider, model, signal)` → `.catch(() => undefined)`，即把「model 无效」的 reject 吞成成功。

```
=== MUTANT: await llm.resolveModelInfo(...).catch(() => undefined); return { ok: true } ===
❯ tests/behaviors/polish.spec.ts (10 tests | 1 failed) 8ms
FAIL  tests/behaviors/polish.spec.ts > 润色 · 模型可用性判定 > provider 有效但 model 无效时判不可用，且不回退到其它模型
Tests  1 failed | 123 passed (124)
```

恰好票面点名的那条转红（其余 9 条仍绿，说明用例不是靠同一处断言批量连坐），`RC=1`；随即从备份还原，`diff` 为空（`RESTORED_OK`）。

### 测试计数与门禁（`task-back/impl-4.2.log`，`RC` 行在文件内）

```
✓ tests/behaviors/polish.spec.ts (10 tests) 5ms
Test Files  8 passed (8)
     Tests  124 passed (124)
RC=0                          # pnpm -C packages/dsh-prompt-hub test
RC=0                          # pnpm exec oxfmt --check packages scripts
RC=0                          # pnpm exec tsc -b packages/dsh-prompt-hub
```

`polish.spec.ts` 的 10 条 = 6 个行为用例（provider 有效 model 无效 / provider 未注册 / provider|model 为空或空白 4 例参数化 / llm 未挂载 / 列举即抛 / 双有效）+ 1 条源级守卫。

### 是否加依赖及理由

**加**。理由按 `task-back/decisions.md` 的裁决执行：宿主改 `LlmProviderInfo` / `LlmResolvedModelInfo` 或 `resolveModelInfo` 签名时编译期即红，而 `import type` 不进运行时产物。窄接口 `PolishLlmSeam` 仍在本包声明（值不 import），`ctx.get('llm')` 的取值与断言留给 3.3 装配。若不加，`PolishLlmSeam` 只能自造 `{ id: string }` 之类的形状，恰好丢掉这层漂移保护。

### 未做（边界确认）

- 未做超时/限流/鉴权/网络四类映射与 12000 字符截断（4.4）；未接 `stream`（4.3）；未做空草稿 `empty-draft`（4.5）。
- `resolveModelInfo` 期间被 abort 时本票返回 `model-unavailable`（非重试）；取消语义属 4.3/4.4 的调用面，未在此处猜造 `timeout` 分支。
