---
VERDICT: APPROVED
TASK: 3.1
---

## 核查摘要

1. RED/变异证据可复核：`task-back/impl-3.1.mutation.log` 头部的 `diff -u` 显示 4 处变异均落在实现路径上——`CHANNELS` 加回 `defaultBaseUrl`、`ctx.channelId = binding.scheme`、`resolveKey` 强制按 `binding.scheme` 取凭据、`normalizeBaseUrl` 空值回落 `https://api.deepseek.com`；对应污染 4 条新用例各自的前提，日志中 4 例全部 `×`（4/4）。
2. 还原属实（不采信日志末行的自述）：当前 `registry.ts` 内 `grep 'api.deepseek.com|channelId: binding.scheme|...binding, channelId'` 零命中；且还原后全量重跑为 157 失败 / 1848 例，与变异轮的 162 失败 / 1848 例同分母，说明变异只加了 5 条红、未动测试总量。
3. 旧说法已更正：回执第 19 行改为「本任务确有可观察行为变化……先前『无运行时双轨所以不需要 flag』的说法不成立，改以变异作为 RED 证据」，与实测一致（缺端点由回落内建默认改为零请求 + `error`；视图标识由方案名换通道）。
4. 死端点回落已收口：`AdapterScheme` 只剩 `scheme`（`adapter.ts:33-36`）；`open-design.ts:55 const apiUrl = ctx.baseUrl`，`resolveApiUrl` / `readProfileApiUrl` / `OpenDesignDeps` / `stripTrailingSlash` 全部删除，`balance/` 内无 `readProfile` 残留（AMR 档案仍由 `credentials.ts` 消费，属其本面）；头注释 `:17` 就地改写为「端点只取绑定端点：不读本地档案，也不回落任何内建地址」。
5. 其 spec 同步而非旁挂：`open-design.spec.ts` 删「端点回落」4 例、改为「两跳都只用绑定端点（不读档案、不回落内建地址）」1 例并同时断言两跳 URL；37 → 34 例全绿（减少的 3 例全是已不可达路径的用例）。
6. 无主红点已清：`harness-providers.spec.ts` 删除 `CHANNELS.map(c => c.defaultBaseUrl)` 派生，改断言「未配端点 → null（方案表不再提供默认端点）」，同 describe 的端点断言仍在（非盲删）；typecheck 78 → 77，新增可点名 **10 条**（`balance-scheduler.ts` 7、`scheduler.spec:12`、`scheduler-instances.spec:179`、`state-credential-follow.spec.tsx:203`）。
7. 红点归属仍成立：相对 `ac143a68`（133 失败 / 67 条类型错）`comm` 逐名比对，新增 24 例测试红（`scheduler.spec` 14 / `scheduler-recovery` 3 / `balance.spec` 生产链路 4 / `cache` 2 / `credential-chain` 1）与 10 条类型错，**零条无主、零条被悄悄修绿、零条凭空消失**。
8. 接线仍留给 3.3：`balance-scheduler.ts` 零改动（不在 `git status` 修改面），24 红与 7 条类型错正是它的调用面；`harness-providers.spec.ts` 属上一轮裁决指定的收尾改动，非越界。
9. 边界内：`balance.spec` 35/39 绿（4 红全在「生产链路装配 → scheduler」两节）、`open-design.spec` 34 ✓、`command-code.spec` 16 ✓、`config.spec` 49 ✓、`harness-providers.spec` 49 ✓；`fmt:check` RC=0，无 `any`/`TBD`/`TODO`/桩。
10. 结论：APPROVED。4 项整改全部落地且可独立复核；余两项为非阻断建议（见发现 4、5）。

## 发现明细

### 逐条核实整改请求

| 整改项 | 结论 | 证据 |
| --- | --- | --- |
| 1 变异/RED 证据 | 成立 | `impl-3.1.mutation.log:1-31`（4 处 `diff -u`,均改实路径）、`:34-38`（4 例 `×`）、`:3647-3648`（162 失败 / 1848）；还原由本评审独立核验（当前文件无变异残留 + 还原后 157/1848） |
| 2 死端点回落 | 成立 | `adapter.ts:33-36`（无 `baseUrl` 字段）、`open-design.ts:17/55`、`balance/` 无 `readProfile`/`OpenDesignDeps` 残留、`open-design.spec.ts` 4 例并 1 例 |
| 3 `harness-providers.spec.ts:678` | 成立 | 该文件删除 `CHANNELS` 派生与 `not.toContain` 半句，改断 `baseUrl: null`；typecheck 78 → 77，新增 10 条且无该文件 |
| 4 红点归属 | 成立 | 24 例 + 10 条类型错全部可点名 3.3（`state-credential-follow.spec.tsx:203` 亦可归 4.x），无「无人承接」项 |

### 新增红点清单与承接归属（相对基线 `ac143a68`，133 失败 / 67 条）

| 红点 | 现象 | 承接 | 成立 |
| --- | --- | --- | --- |
| `scheduler.spec.ts` 14 | 旧 `ChannelSpec` 调用面（`:12` 引入即类型错） | 3.3 | 是 |
| `scheduler-recovery.spec.ts` 3 | 快照/恢复走 scheduler | 3.3 | 是 |
| `balance.spec.ts` 4 | 生产链路视图变 `error/no-endpoint`（`fetchedAt: 0`） | 3.3 | 是 |
| `cache.spec.ts` 2 | 缓存保留/覆盖断言拿到失败占位 | 3.3 | 是 |
| `credential-chain.spec.ts` 1（B1） | `requests.length === 0`（缺端点提前 error） | 3.3 | 是 |
| 类型错 10 条 | `balance-scheduler.ts` 7 + 3 个 spec 各 1 | 3.3 / 4.x | 是 |

### 发现 1（FYI）变异日志的还原记录是自述行
第 3653 行只有一句「还原：cp 备份回 registry.ts，cmp 校验一致（RESTORED_OK）」，没有 `cmp`/`git status` 的实际输出。本轮已由本评审独立核实（当前文件干净 + 还原后全量重跑同分母），不影响判定；建议后续把还原命令的输出一并追加落盘，使他人不必复跑即可复核。

### 发现 2（FYI）`unsupported` 状态位仍在类型面
`AdapterFailureStatus` 仍含 `'unsupported'`（registry 已不再产出，`REASON_UNSUPPORTED` 已删）。属 5.1「移除『本面板不支持读数』文案」的收尾面，无需在 3.1 处理。

### 发现 3（FYI）客户端谓词仍未放宽（延续上一轮，属别处）
`src/client/behaviors/api.ts:353 isBalanceView` 仍按五家字面量校验余额行；3.3 下发通道标识后这些行会被客户端丢弃。spec 文件面未列该文件，建议控制器在进 3.3 前指定承接（5.1 或 6.3）。

### 发现 4（Suggestion）3.2 的实作已被 3.1 吸收
`failureView`/`okView`/`toFailure` 首参改 `ChannelId`、5 个适配器取 `ctx.channelId`、`BalanceView.providerId: ChannelId`，即 tasks.md 3.2 的可观察项。因 design:366/163 把它写在 ChannelBinding 契约内且 3.1 的 `_Requirements` 含 3.2，判 WITHIN；建议把 3.2 收成验证项，避免重复派工。

### 发现 5（Suggestion）设计原文与实现仍不一致（本任务不承担）
design:353-357 `ChannelBinding.baseUrl: string`，同段 prose 与 design:366 又说「`null` 时绑定失败」。实现取 `string | null`（唯一能满足「缺端点不发请求」的形状），判正确；建议改设计原文，避免 3.3 照 `string` 实现。

### 机械检查

- Tests：`pnpm -C packages/dsh-cost-panel test` RC=1，157 失败 / 24 文件 / 1848 例；边界内全绿（新增 4 例 0 失败）；新增 24 条逐条归 3.3，基线 133 条无一消失。
- Typecheck：RC=2，77 条 = 基线 67 + 新增 10，消失 0；新增 10 条全部着落在调度层/路由调用面。
- TBD/TODO grep：CLEAN。Secrets grep：CLEAN（仅 `TEST_KEY` 类占位常量，变异日志无凭据值）。Fmt：RC=0。
- Boundary：WITHIN（13 文件：`balance/*` 7 + `shared/types.ts` 1 行 + 5 个 spec，含上一轮指定的 `harness-providers.spec.ts` 收尾；未触 `balance-scheduler.ts`）。Boundary audit：无新增隐藏依赖，registry 仍只依赖 adapter/credentials 类型。
- RED phase：VERIFIED（变异证据 + 本评审独立还原核验）。
