---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- `registry.ts`：`FetchBalanceOptions` 增 `amrProfile?: () => AmrProfile | null`（缺省 `readAmrProfile(process.env)`，惰性——只有 open-design 分支会调）；`fetchBalance` 先归一通道地址再调 `billingBaseOf`，`null` 早返回 `error` + `no-endpoint`（不解析凭据、不发请求），非空结果作为 `AdapterContext.baseUrl`；判定次序仍是「先端点、后凭据」，超时 / 错误归一 / 视图工厂零改动；缓存键未动（仍由调度层按通道地址构成）。
- `balance.spec.ts` 新增「计费端点先于凭据解析」9 例：AMR 替身 `() => null` → 零请求 + `no-endpoint` 且 keyResolver 零调用；AMR 替身给 `apiUrl` → 两跳都打到该地址；command-code 缺通道地址命中固定计费根；openrouter 缺地址回落官方默认、有地址不回落；同域两家跟随通道地址、缺地址仍零请求；非 open-design 零调用 AMR 读取器；404→`http-404` 与 401→`unauthorized` 不混淆。
- 既有用例迁移（同一文件内，均为端点来源改变所致）：视图署名两例与 open-design 主维度回填改为注入 AMR 替身；「registry 自产两类失败视图」按方案分档（deepseek / opencode-go 仍 `no-endpoint`，command-code / openrouter / open-design 端点可解析 → `no-credentials`）；端到端缓存门把替身 transport 指到 command-code 固定计费根与 AMR 档案 `apiUrl`（`AMR_HOME` 指到临时目录）。
- 边界内改动：仅上述两文件；未触碰适配器、`billing-base.ts`、`amr-config.ts`、`balance-scheduler.ts`、两份已知红灯 spec、`docs/**`、`tasks.md`；未建提交、未 `git add`。

## 证据明细

**RED**：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 tests/behaviors/balance/balance.spec.ts` → RC=1，`Tests 5 failed | 54 passed (59)`；5 条新用例如实失败（旧代码按通道地址取端点）：`expected 'network-error' to be 'no-endpoint'`（open-design 无档案仍发了请求）、open-design 两跳 URL 与 `https://amr-billing.test` 不符、command-code / openrouter 缺地址时 `expected [] to deeply equal [ Array(1) ]`、404 用例 `expected 'no-endpoint' to be 'http-404'`。全文见 log 第 1 节。

**GREEN**：同一命令 → RC=0，`Test Files 1 passed (1) / Tests 59 passed (59)`（log 第 2 节）。

**typecheck**：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0（log 第 3 节）。

**全包（一次）**：`pnpm -C packages/dsh-cost-panel test` → RC=1，`Test Files 2 failed | 76 passed (78)`、`Tests 2 failed | 1921 passed (1923)`；失败恰为设计预期的两处中间态（任务 4.1 迁移，本票未改其文件）：

1. `tests/behaviors/apply.spec.ts > host 组合根 apply() · 真实装配 > 设置区不注册 / 三路由注册 / usage tracker 接线 / disposer 清理`（apply.spec.ts:304，「无发现结果时五家全 `error`/`no-endpoint`」— command-code / openrouter 现在落 `no-credentials`）。
2. `tests/behaviors/scheduler-instances.spec.ts > balance-scheduler · 按实例取数（3.3） > 失败归一：四态互不合并，实例其余信息保持（需求 3.3 / 3.4）`（scheduler-instances.spec.ts:335，openrouter 缺端点分支 `inst-no-endpoint` 现落 `no-credentials`）。

不属于上述两处的失败：0 条（log 第 4 节为完整失败块与汇总行）。

**格式门禁**：`pnpm fmt:check` → RC=0（684 files，log 第 5 节）。

**逐条验收对照**

| 任务原文验收点 | 证据 |
| --- | --- |
| 在读数入口调用规则，非空结果作为适配器上下文地址 | `registry.ts` `fetchBalance`：`billingBaseOf(binding.scheme, normalizeBaseUrl(binding.baseUrl), options.amrProfile ?? readAmrProfileNow)` → `ctx.baseUrl`；用例「open-design AMR 替身给 apiUrl」「command-code 固定计费根」「同域跟随通道」逐字断言实际 URL |
| 为空时早返回「无端点」，不解析凭据、不发请求 | 端点在 `resolveKey` 之前判定；用例 open-design `amrProfile: () => null` 断言 `calls === 0`、`keyCalls === 0`、`reason === 'no-endpoint'`；同域缺地址用例零请求 |
| 可注入本地档案读取缝（默认读真实档案） | `FetchBalanceOptions.amrProfile`（缺省 `readAmrProfileNow() → readAmrProfile(process.env)`）；「非 open-design 零调用 AMR 读取器」用例；端到端缓存门走默认缝 + 真实 `AMR_HOME/config.json` |
| 超时与错误归一不变 | registry 其余分支未改；既有失败状态机（401 / 403 / 500 / 断网 / 超时 / 非 JSON）全绿；新增 404→`http-404`、401→`unauthorized` |
| 可观察完成：注入 `() => null` → 零请求且「无端点」 | 见第 2 行 |
| 可观察完成：注入 `{ apiUrl, controlKey }` → 按 `apiUrl` 发请求 | 用例「open-design：AMR 替身给 apiUrl 时请求打到该地址，不用通道地址」（两跳 URL 逐字 + `every(startsWith(AMR_BASE))`） |
| 缓存键仍按通道地址（design 集成点回归） | 未改调度层与缓存键组成；端到端缓存门 `writeBalanceCache…` 绿（log 第 4 节） |

**边界说明（非阻断）**：design Testing Strategy「同源断言走真实档案」指地址与凭据同源（需求 1.2），不在本票边界（1.1 / 4.1）；本票未新增该用例，档案侧凭据来源仍由既有 `credential-chain.spec.ts` 真实档案用例守护。
