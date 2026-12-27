---
STATUS: DONE
SCOPE: matrix
RC: 0
EVIDENCE: task-back/validate-matrix.md; ../../packages/dsh-cost-panel/src/behaviors/balance/{billing-base.ts,registry.ts}; ../../packages/dsh-cost-panel/tests/behaviors/{balance/billing-base.spec.ts,balance/balance.spec.ts,balance/open-design.spec.ts,balance/command-code.spec.ts,apply.spec.ts,scheduler-instances.spec.ts,credential-chain.spec.ts}; ../../docs/limits/cost-panel.md
---

# 特性级校验 · 需求覆盖与边界（HEAD = 19e68e54）

校验对象：requirements.md + design.md「Requirements Traceability / File Structure Plan / Boundary Commitments / Revalidation Triggers」。
所有实现位与测试位均为实际读到的行（未做「大概在某文件」推断）。定向运行：`billing-base.spec.ts`、`balance.spec.ts`、`apply.spec.ts`、`scheduler-instances.spec.ts` 共 96 用例，RC=0。

## 需求覆盖矩阵

| 需求 | 实现位 | 测试位 | 判定 |
| --- | --- | --- | --- |
| 1.1 | `src/behaviors/balance/billing-base.ts:51-76` `billingBaseOf` 的 `switch`（五条分支各一条来源）；调用点 `registry.ts:130-134` | `tests/behaviors/balance/balance.spec.ts:291`（command-code 通道缺地址仍命中固定根）、`:298`（openrouter 回落）、`:305`（有地址不回落）、`:311`（同域跟随通道） | COVERED |
| 1.2 | `billing-base.ts:64-66`（open-design 取 `readAmrProfile()?.apiUrl`）+ `registry.ts:133,176-179`（缺省读真实档案） | `tests/behaviors/apply.spec.ts:375-420`「同源：open-design 的端点与凭据都取自临时 AMR_HOME 的同一份 config.json」（端点 = apiUrl、Bearer = 同文件 controlKey）；`tests/behaviors/credential-chain.spec.ts:461`（I1 真实档案） | COVERED |
| 1.3 | 无配置面改动：实例 schema / client / 新增弹窗零改动（`git diff --name-status` 面）；方案表仍只有 `scheme`，见 `registry.ts:33-35` | `balance.spec.ts:118-122`「方案表只描述…每项只有 scheme，不带端点与凭据名」+ 改动面（未新增字段） | COVERED（结构性证据：否定式需求以改动面为准） |
| 2.1 | `billing-base.ts:64-66`（端点取 AMR `apiUrl`）+ 既有适配器窗口映射 `open-design.ts:55` | `balance.spec.ts:280-289`（两跳命中 AMR 域名、`status:'ok'`）；窗口面 `open-design.spec.ts:179`（倒序仍映射 rolling+weekly）、`:333`（剩余百分比钳位） | COVERED（分层证据：端点层 1 用例 + 窗口层 1 用例，无单点端到端断言） |
| 2.2 | `billing-base.ts:61-63`（固定计费根） | `apply.spec.ts:429-513`（实例级：`windows` rolling 剩余 75 / weekly 剩余 80 + `monthlyRemaining: 12`，端点恒为固定根）；适配器面 `command-code.spec.ts:91,143` | COVERED |
| 2.3 | `billing-base.ts:67-69`（通道地址，缺失回落官方默认） | `balance.spec.ts:298-303`（回落默认后 `status:'ok'`、total/used）；`balance.spec.ts:437-452`（remaining = total−used） | COVERED |
| 2.4 | 无迁移、无 schema 变更（`src/behaviors/config.ts` 未在改动面）；绑定仍按实例下发 `balance-scheduler.ts:674`（未改） | `apply.spec.ts:429`（既有 `configProviders` 实例不重建，两轮刷新 `status:'ok'` 且 `fetchedAt` 前进） | COVERED |
| 2.5 | `registry.ts:156-160` 失败归一 + 既有 `BalanceHttpError` 三态；`adapter.ts:49-52` `failureView`（`fetchedAt:0`） | `balance.spec.ts:344-355`（401 → `unauthorized`、`fetchedAt` 为 0）、`:601`、`:607` | COVERED |
| 2.6 | 同上（非 2xx → `error` + `http-<status>`） | `balance.spec.ts:344-348`（404 → `error`/`http-404`）；保留卡片与实例信息 `scheduler-instances.spec.ts:292`（四态互不合并、实例其余信息保持） | COVERED |
| 3.1 | `billing-base.ts:57-60`（同域原样返回通道地址） | `balance.spec.ts:311-318`（ds/og 各打自身端点）；`scheduler-instances.spec.ts:142`（两条同方案不同通道各为自身端点） | COVERED |
| 3.2 | 发现结果直传：`balance-scheduler.ts:282` `channelBaseUrlOf` → `:674` 绑定（均未改） | `scheduler-instances.spec.ts:242`（改一条通道端点后只有它换源）、`balance.spec.ts:124-138`（两通道两端点） | COVERED |
| 3.3 | 无新用户配置项（schema/client 零改动，见改动面） | `balance.spec.ts:118-122`（方案表不含端点/凭据半）+ 改动面 | COVERED（结构性证据） |
| 4.1 | `registry.ts:130-137`（先解析端点，`null` 早返回 `error/no-endpoint`，不解析凭据） | `balance.spec.ts:261-278`（open-design 无档案：零请求、零凭据解析）、`:320-329`（同域缺地址 `no-endpoint` 零请求）、`:140-148`；`apply.spec.ts:304-316`（迁移后按方案分流、全程 `fetch` 零调用） | COVERED |
| 4.2 | `balance-scheduler.ts:661` `runInstance` 的逐实例 `failStreak` / `retryNotBefore`（未改） | `scheduler-instances.spec.ts:387`（超时 → error，其余实例照常）、`:424`（A 退避时 B 每轮照常）；`balance.spec.ts:656`（一成功一 401 互不覆盖） | COVERED |
| 4.3 | `billing-base.ts:56-75`（规则穷举、无跨家回落；`never` 兜底） | `billing-base.spec.ts:143-147`「不跨厂商回落：无自身地址的方案不借用别家地址」、`:99-103`（无档案 → `null`，不借用） | COVERED |
| 5.1 | 文档位 `docs/limits/cost-panel.md:15`（五套方案端点来源表 + 固定私有地址 + 「自建中转通道不兼容」②） | 同文件 `:15`（文档类需求以文档位为验收面） | COVERED |
| 5.2 | 既有错误分级（`adapter.ts` `failureView`/`toFailure` + `http.ts`）；文档 `docs/limits/cost-panel.md:15` ①「上游改名/改路径/下线 → 降级为失败，不波及其它方案与实例」 | `balance.spec.ts:344`（404 → error）、`command-code.spec.ts:339`（网络失败 → `network-error`、永不抛错）、`scheduler-instances.spec.ts:424`（不影响其它实例） | COVERED（代理证据：不能真改上游常量，以 404/network-error 代理「下线」） |

## 设计对齐

**File Structure Plan 核对（`git diff --name-status e93ebf1e..HEAD`，28 文件）**

- 计划内且到位：`src/behaviors/balance/billing-base.ts`（新，76 行）；`registry.ts`（改，+33/-…）；`tests/behaviors/balance/billing-base.spec.ts`（新，148 行）；`tests/behaviors/balance/balance.spec.ts`（改，+170）；`docs/limits/cost-panel.md`（改）；版本 lockstep 五处全部到位（`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/cost-panel.md`，0.11.0 → 0.12.0）。
- 计划内「不改」且确实零改动：五个适配器（`deepseek.ts` / `opencode-go.ts` / `openrouter.ts` / `command-code.ts` / `open-design.ts`）无一出现在改动面。
- 计划外：**无**（代码侧无计划外新文件；`lib/types/**` 为构建产物，未入库）。
- 计划清单遗漏（不影响结论）：`tests/behaviors/apply.spec.ts`（+173）与 `tests/behaviors/scheduler-instances.spec.ts`（+16/-2）确实被改，但「Modified Files」一节未列；两处均为 design「Overrides」与「Testing Strategy · 用例迁移」明文要求，属清单漏写，不是越界。

**依赖方向**：`registry.ts:24` → `billing-base.ts`；`billing-base.ts:16-17` 只 import `shared/types.ts`（type）与 `amr-config.ts`（`AmrProfile` type）。无反向边：全仓 `billingBaseOf` 的生产引用仅 `registry.ts:130`；`billing-base.ts` 不 import registry / scheduler / adapter / fs / http。适配器只吃 `ctx.baseUrl`（`deepseek.ts:28`、`opencode-go.ts:39`、`openrouter.ts:23`、`command-code.ts:47`、`open-design.ts:55`），零改动，语义变化对它们透明。

**Revalidation Triggers 三条**

1. `AdapterContext.baseUrl` 语义变为「计费根」：全仓 `AdapterContext` 消费方只有 5 个适配器 + `registry.ts:145` 组装点，无第二处把它按「通道地址」消费（含 `src/index.ts`、`routes/**`、`client/**`）。遗留文档漂移（不阻断）：`adapter.ts:41` 仍注「已解析的 baseUrl（绑定端点，无尾斜杠）」、`open-design.ts:17`「端点只取绑定端点」——语义未错但未点明「计费根」，建议后续同一处同步。
2. `FetchBalanceOptions` 增 `amrProfile`（`registry.ts:94-95`）：两个调用点 `balance-scheduler.ts:580-581`、`:709-710` 都按名构造对象（`{ dimension }`），未按位置传参；测试替身 `scheduler-instances.spec.ts:99` 形参只有 `(binding)`；`FetchBalanceFn` 三元签名未变。→ 无自建调度层或替身被打断。
3. 方案集合未新增：`PANEL_PROVIDERS`（`shared/types.ts`）未改；`billing-base.ts:70-74` 的 `const exhaustive: never` 兜底在位，新增第六套方案会编译期报错。

**缓存键**：仍按通道地址——`balance-scheduler.ts:299-300` `readCacheKeyOf = [channelId, scheme, binding.baseUrl, dimension]`（未改），`binding.baseUrl` 取自发现结果的 `channelBaseUrlOf`（`:282`），不是解析后的计费根。守卫用例 `scheduler-instances.spec.ts:516`（四分量缺一撞键）、`:242`（改端点换源）；`docs/limits/cost-panel.md` 已把「端点分量实为通道地址、不是计费根」写明。

## 边界审计

- **零改动核对（全部通过）**：`src/behaviors/credentials.ts`、`src/behaviors/harness-providers.ts`、`src/behaviors/balance-scheduler.ts`、五个适配器、实例 schema（`src/behaviors/config.ts`）、client 面（`src/client/**`）——均不在 `git diff --name-status e93ebf1e..HEAD` 列表中。
- **改动面正当性**：代码侧仅 6 个文件（billing-base.ts 新增、registry.ts、两个 spec 迁移、version.ts）+ 文档/版本位（limits、README、package.json、version.spec.ts）；其余为 `.kiro/specs/**` 交付物（brief/design/requirements/research/spec.json/tasks.md/task-back）。无越界改动。
- **孤儿代码**：`billing-base.ts` 三个导出均被消费——`billingBaseOf`（`registry.ts:130` 唯一生产调用点 + 两个 spec）、`COMMAND_CODE_BILLING_BASE`（`billing-base.ts:63` 内部使用 + 断言）、`OPENROUTER_DEFAULT_BASE`（`billing-base.ts:69` 内部使用 + 断言）。无死导出。
- **冲突实现**：厂商地址常量在 `src/` 内只有 `billing-base.ts:24,27` 一处（`grep 'api.commandcode.ai|openrouter.ai/api/v1' src/` 无第二处），registry 不自己拼任何厂商地址（`registry.ts:121` 声明 + 实现一致），不存在两套端点来源。
- **职责未被抹平**：调度器仍只产出「方案 + 通道地址」绑定且不感知计费根；`billing-base` 纯函数（不读 env、不触网络、不缓存，只对 open-design 调 AMR 读取器，见 `billing-base.spec.ts:134-141` 零调用断言）；registry 仍是唯一装配点。

GAPS: 无
