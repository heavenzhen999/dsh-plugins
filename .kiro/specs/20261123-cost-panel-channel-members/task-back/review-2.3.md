---
VERDICT: APPROVED
TASK: 2.3
---

## 核查摘要

1. 解析入口已收通道标识：`resolve` / `withSecret` / `runChain` 入参均为 `ChannelId`；解析面为 `llm-pi-ai.providers.<通道名>`，别名表 `PANEL_DISCOVERY_ROUTES` 定义与 `discoveryRoutes` 注入点均已删除，全仓无残留引用。
2. 两个特例各一处、未扩散：`deepseek-official` 追加 `llm-deepseek` 根回落（自己路由优先）；`open-design` 门控在链上，零目标、只走本机 AMR。除这两条外无按名字特判的分支。
3. 账号通道无第二处判定：`credentials.ts` 中 `account` 仅出现在注释；`deepseek-account` 因账号凭据不在 `llm-pi-ai.providers` 解析面而自然不可解析（测试证明 seam 零调用）。
4. 新增红点核实：`comm` 比对基线（`f3308819`）与终态失败清单，**新增恰好 1 条**（`credential-chain.spec.ts > B1`），基线 132 条无一被修复；该红点需「方案↔通道」分离（registry/scheduler），边界外，归 3.1/3.3 成立，非 2.3 可修。
5. 边界内套件：`credentials` 20 ✓、`provider-credential-source` 28 ✓、`credentials-by-channel` 10 ✓、`harness-providers` 49 ✓、`config-providers-migration` 10 ✓；`credential-chain` 12 中 4 红 = B1（新）+ M2/M3/I2（基线既有）。
6. 越界触碰 `harness-providers.ts` 仅删死表定义与随之无用的 `PanelProviderId` 导入，属 design:160 指定退役项，判 WITHIN；连带删旧表断言 8 条、改 3 条、新增 10 条，1844→1849 计数自洽。
7. 无明文出口：`resolve()` 返回值键集经测试钉死为 `ref/source/state`；`ref` 只是 `apiKeyEnv` 名；明文唯一出口是 `withSecret` 回调；`masked` 仍由 `credential-state.ts` 的 `maskSecret` 在 host 生成，未变。
8. 测试证明行为而非 happy path：含「通道路由未配置 → 不借用别通道（seam 零调用）」「回落特例不外溢」「open-design 无档案不回落 DSH」「出口无明文 + 键集」「依赖面已无 `discoveryRoutes`」（编译期钉子）。
9. 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、无 `any`/`as any`；RED 证据有效（开关 OFF 时 4 条失败，均落本任务新增能力）。
10. 结论：APPROVED；余下两项为跨任务提示（见发现 1、2），不构成本任务整改。

## 发现明细

### 新增红点清单与承接归属（相对基线 `f3308819`）

| 红点 | 现象 | 承接任务 | 归属是否成立 |
| --- | --- | --- | --- |
| `tests/behaviors/credential-chain.spec.ts > B1：自定义 ref 经 credentials 解析 → 余额请求带 Bearer <解析值>` | `requests.length` 为 0（`AssertionError: expected 0 to be greater than 0`，spec:204） | 3.1（方案表与通道绑定分离）/ 3.3（调度按实例取数） | 成立。B1 走真实 `apply()`：`balance-scheduler.ts:623` 把 `spec` 交给 `keyResolver`，而 `spec` 仍由 `CHANNELS[].providerId`（旧方案名 `deepseek`）选出 → 凭据链按通道名解析到不存在的路由。要变绿只能改 registry/scheduler（3.1 把 `providerId` 拆成 `scheme` + 通道绑定），属边界外；在本任务内「修」等于复活刚退役的别名表，与任务原文冲突。 |

其余 132 条红点与 67 条类型错逐条与基线一致（按文件聚合比对：`routes/state*`、`routes/route*`、`routes/instances*`、`client/*`、`apply`、`scheduler-instances`、`discovery-convergence`、`credential-chain` 集成用例），承接 3.x / 4.1 / 4.2 / 5.x / 6.3。

### 发现 1（Suggestion，需控制器指派承接点）

`design.md:292-314` 的 `ChannelCredentialResolution { configured, source: 'explicit-key'|'api-key-env'|'amr-profile', ref, masked }` **未收口**：实现沿用既有 `{ state: 'configured'|'no-credentials', ref?, source?: 'explicit-key'|'discovered'|'amr-profile' }`。实现者报告称「命名与字段收口归 6.3」，但 `tasks.md:118-123` 的 6.3 只覆盖「下游额度路由的读取、入参校验与注释」，并未承接此形状；3.1/3.3 也不含它。即该契约缺口目前**无人承接**。

不阻塞本任务的理由：`resolve` 的解析面与「返回值不含明文」两条不变量已满足（`masked` 由 `credential-state.ts:76` 的 `maskSecret` 在 host 生成，安全性质未变），改形状需连带改 scheduler/routes（边界外）。建议控制器在 3.1 之前把它指派到具体任务，否则 6.x 收尾时会重新被发现。

### 发现 2（Important，跨任务、非 2.3 违约）

删别名表后，旧实例（`sourceProviderId` = 旧方案名，如 `deepseek`）的凭据解析落到 `llm-pi-ai.providers.deepseek`（真实路由是 `deepseek-official`）→ 解析不到 key。这正是新增红点 B1「0 请求」的直接成因，也是 `design.md:133`「旧配置迁移：kind=id 语义保留，**无数据搬迁**」与 `tasks.md:112-116` 6.2「旧实例不损坏…读数行为不变」之间的张力：若不做 legacy→通道映射，旧 DeepSeek 实例不仅读数变化，还会因通道不在 `activeChannels` 而转损坏态。

处置：2.3 的任务原文明确要求「不再依赖别名表」，实现符合任务；此处应由控制器在 6.2 之前裁决承接点（旧 id 映射到真实通道，或显式接受损坏并在 spec 中改写 6.2 的可观察），不得由 2.3 静默保留别名。

### 发现 3（FYI，边界判定）

`packages/dsh-cost-panel/src/behaviors/harness-providers.ts` 被改动（−28 行）：仅删除 `PANEL_DISCOVERY_ROUTES` 定义段与随之无用的 `PanelProviderId` 导入。该表是 `design.md:160` 指定由本任务退役的对象，物理位置在发现文件里；删除后全仓零残留引用（`grep` 仅命中本任务新增测试里的编译期钉子与其它任务未完成的 `HARNESS_TO_PANEL`）。判为 **WITHIN**：属退役的实义清理，无行为改动。

### 发现 4（FYI，非本任务范围）

`HARNESS_TO_PANEL`（另一张「通道 → 预置成员」表）仍被 `src/routes/state.ts:32,120` 与 `src/routes/route.ts:68,155` 使用。凭据链已完全不再引用它；其退役落在候选/投影改造（4.1 / 4.2）范围内，2.3 未越界触碰，正确。

### 发现 5（FYI，测试面等价迁移核验）

删除 8 条旧表断言（`harness-providers.spec.ts` 4 条、`provider-credential-source.spec.ts` 4 条），改写/新增 3 条同义断言 + 新文件 10 条，计数 1844→1849 自洽。被删断言承载的行为在新文件中均有对应：逐通道目标 → `%s：该通道路由配了 apiKeyEnv`；非通配 → `%s：该通道路由的引用被抹掉 → 不再可解析`；DeepSeek 顺序短路 → `deepseek-official 两个目标按序短路`；open-design 不入表 → 两条 AMR 用例 + `回落特例只属于官方直连`。未发现覆盖净损失。

### 机械检查

- Tests：`pnpm -C packages/dsh-cost-panel test` RC=1，20 文件 / 133 失败 / 1849 用例（基线 132 / 1844）；新增 1 条已归属。
- TBD/TODO/FIXME/HACK/XXX：0；`any`/`as any`：0（改动文件面）。
- Secrets：改动文件无硬编码凭据；`resolve()` 出口键集由测试钉死，无 `apiKeyEnv` 值外流。
- Static：`typecheck` 67 条与基线同数，全部落在 `routes/*`、`client/*`、`balance-scheduler.ts`、`index.ts` 等边界外文件（入参由 `PanelProviderId` 放宽为 `ChannelId` 只可能减少报错，不会新增）。
- RED：`impl-2.3.red.log` 存在且有效（开关 OFF：4 失败 / 10，失败项正是本任务新增能力）。
