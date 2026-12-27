---
VERDICT: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/review-2.3.md
---

## 发现明细

无阻塞项（Critical / Important 均为 0）。以下 6 条非阻塞。

1. **Suggestion — `connected` 缺 `toolCount` 时按 `0` 兜底（`src/behaviors/status.ts:91`）。** 上游 `connected` 支**必带** `toolCount`（`task-back/api-findings.md` 第三项：`toolCount` / `connectedAt` 只在 `connected` 支存在），故该兜底在生产不可达；且 `RegistrationState` 的 `connected` 支 `toolCount: number` 是必填（`src/shared/server.ts:50`），本票边界禁改既有类型 → `0` 是类型内唯一可写形态。判 **Suggestion 而非 Important**：既不是「不知道伪装成已知」的实质缺陷（不可达），也不能在边界内改掉。建议 3.4 / 3.7 渲染时按「已连接但未报数」不显数目，而非显「0 个工具」。

2. **Suggestion — 管理器 `disabled` / `closed` 归 `failed` 与票面无冲突（`status.ts:17,94`）。** `list()` 对 `entry.enabled === false` 兜底 `{ state:'disabled' }`（api-findings 第三项），`McpConnectionStatus` 还含 `closed` / `waiting-credentials`。`tasks.md:106` 的⑦是**闭集兜底**（原文「其余（含 `reconnecting`）→ `failed`」），故三者入 `failed` 是字面结果，不构成与 design.md:207-219 状态机或票面⑦的冲突（状态机无 `disabled` / `closed` 节点，属「其余」）。且本插件 `register` 恒以 `enabled: true` 注册（api-findings 第二项），`disabled` 仅在外部改管理器时可达。语义上「被停用显示成失败」略怪，但改判需改票面，不属本票缺陷。

3. **Suggestion —「缺失」只有一个约定级标记（空串），不是独立字段（`status.ts:22-23,94`）。** `tasks.md:106` 要求「缺失时留空并在视图里标明缺失」。实现取 `view.reason ?? ''`，测试 `tests/behaviors/status.spec.ts:168-173` 把空串钉成「缺失标记」。判：**在边界内已做到**——`failed` 支的 `reason: string` 为必填（`shared/server.ts:51`），加 `reasonMissing` 之类字段须改 `shared/server.ts`，越界；空串是类型内唯一可表达「缺失」的形态，且模块头与测试头都把该约定写成显式口径。代价是消费方（3.4 / 3.7）必须按 `reason === ''` 分支，建议在那两票的实现说明里写明判据。

4. **Suggestion — 模块 docstring 的「不抛异常」略强于行为（`status.ts:43`）。** 挂载错误支确实不触达 `getViews`（见「逐条核实」第 4 条），但其余分支若注入的 `getViews()` 自身抛错（典型：3.1 写成 `ctx.get('mcpManager').list()` 而管理器缺席），错误会原样外泄给状态路由。建议 3.1 装配时把读取器写成「管理器缺席返回 `[]` 且给出 `getMountError()`」，同时把该 docstring 改成「不主动抛异常；读取器抛错按传播处理」。

5. **FYI — `design.md:522` 与 `tasks.md:106` 对失败原因兜底文案的归属不一致。** 前者写「取不到时用 state 兜底文案」，后者写「兜底文案不在此处取，由 3.4 / 3.7 从 3.3 字典取」。实现按后者（`status.ts:22-23` 声明本函数不拼任何面向用户的文字），属**非静默**的战面归属选择（票面明文）。建议控制器收口时把 `design.md:522` 就地改写为同一口径（本仓约定：同一事实不得新旧并存），不改本票实现。

6. **FYI — 2.2 在本评审期间才落到 `HEAD`（现已入库，边界结论不变）。** 评审起始时工作区实况是：`HEAD` = `2861f8e`（2.1），2.2 的 5 个文件处于**暂存区未提交**（`git status --porcelain -uall` 为 `A`）；评审过程中它们被提交为 `8236f3a feat(open-design-mcp): 自动填充端点推断`，现 `HEAD` = `8236f3a`，故票面「2.2 已在 `HEAD`」此刻成立。本票自身边界**未越界**：工作区仅 4 条 `??`（两个源文件 + `impl-2.3.md` + 本文件）。另注：上述提交未改动任何文件内容（仅为暂存内容入库），故本文件的门禁证据仍对应当前代码状态，无需重跑。

## 逐条核实

**机械检查**

| 项 | 结果 |
|---|---|
| 测试 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → RC=0，`Test Files 8 passed (8)` / `Tests 88 passed (88)` |
| 类型 | `pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0（`tsc --noEmit` 无输出） |
| lint | `oxlint --config .oxlintrc.json`（两文件）→ RC=0，`0 warnings and 0 errors` |
| 占位标记 | `TBD/TODO/FIXME/HACK/XXX` → 0 命中 |
| 密钥 | 密钥模式 → 0 命中（唯一 `token` 命中是 `status.spec.ts:44` 的字符串 `'Unexpected token }'`） |
| 边界 | WITHIN：本票新增仅 `src/behaviors/status.ts`、`tests/behaviors/status.spec.ts`（+ 回执 `task-back/impl-2.3.md`）；`src/shared/server.ts` 未改；无路由（3.2）、无组件（3.4–3.7） |
| RED 证据 | VERIFIED（`impl-2.3.md:41-52`，`Cannot find module .../status.ts`，`Tests no tests`；与已接受的 `impl-2.2` 同形态，见 `review-2.2.md:91-93`。严格说属「模块缺失型」RED，不证明断言可失败，留作后续票改进） |

**1. 折叠次序（`tasks.md:103` / `:106` 逐条对齐）**

`status.ts:74/78/81/84/88/91/94` 依次为 ①`getMountError()` 非空→`failed`（reason 用该错误）②`parsed === null`→`idle` ③`!enabled`→`idle` ④`!parsed.ok`→`unparsed` ⑤无条目或 `state==='connecting'`→`connecting` ⑥`connected`→`connected`（带 `toolCount`）⑦其余→`failed`（reason 取条目 `reason`）。与票面文字**先后逐条一致**，含最容易写反的相邻对「停用（③）压过解析失败（④）」——自建探针 H 实测「`enabled:false` + 解析失败 → `idle`」，与 `impl-2.3.md:86` 自审一致。

自己构造的两组组合实测（临时探针 spec，9 例全绿，跑完即删，`git status` 无残留）：**A** `getMountError()='boom'` + `getViews()` 空 + 启用且解析成功 → `{kind:'failed',reason:'boom'}`（未误落 `connecting`）；**B** `'boom'` + 视图为 `connecting` → `{kind:'failed',reason:'boom'}`（未误落 `connecting`）；另测 `mountError=''` 不触发失败（落 ⑥ `connected`）。

**2. `command` 字段（两向）**

`status.ts:55` 判据为 `resolved.enabled && parsed !== null && parsed.ok`，取 `parsed.server.command`；否则 `undefined` 且**键不出现**（`:63` 展开条件对象）。实测：启用+解析成功 → `/custom/bin/od`；未启用（解析成功）→ `undefined`、`'command' in view === false`；启用+解析失败 → `undefined`。与 `design.md:515`「未启用或未解析时为缺省（`undefined`）」**逐字一致**（票面只给这两个条件，故「挂载失败但配置合法」仍给 `command`，不违约束）。覆盖见 `status.spec.ts:175-186` 及 ①/③/⑤/⑥ 各例复证。

**3. `reason` 缺失时的行为**

上游 `cleanup` 支只带 `result`、无 `lastError`（api-findings 第三项），扁平化后条目无 `reason` → `status.ts:94` 给 `{kind:'failed', reason:''}`。「标明缺失」不是只丢空串：模块头（`status.ts:22-23`）与测试头（`status.spec.ts:15-16`）都把「空串即上游没给原因」写成显式约定，测试 `:171-172` 用「空串与有原因可区分」钉住。受 `shared/server.ts:51`（`reason: string` 必填）与边界「既有类型未被改」约束，无更强的表达空间——见发现 3。

**4. CONCERNS 三点逐个判**

- **(a) `toolCount ?? 0`**：**Suggestion**。上游必带、生产不可达、类型必填三重原因使它既非缺陷也无边界内改法（详见发现 1）。
- **(b) `disabled` 归 `failed`**：**不冲突**。票面⑦是「其余」闭集兜底，`tasks.md:106` 明写「其余（含 `reconnecting`）」；design 状态机无 `disabled` / `closed` 节点，故归「其余」正确。实践不可达（register 恒 `enabled:true`）。探针 E 实测 `disabled` / `closed` / `waiting-credentials` 三者均 → `failed`。
- **(c) `getViews()` 惰性读取**：**成立且无读取顺序副作用**。`foldState` 接收函数引用（`status.ts:57,71`），仅在⑤（`:87`）调用；探针 D 用计数器实测「①支调用 0 次、其余支恰好 1 次」；`status.spec.ts:84-93` 用「`getViews` 抛错仍判 `failed`」把「挂载错误分支不依赖管理器」钉死。单次调用内的读取顺序固定为 `getResolved → getMountError →（至多一次）getViews`，无重复读、无跨调用状态。

**5. 单测覆盖（10 例逐条数）**

`status.spec.ts` 共 10 个 `it`：① 两组（`:68-82` 空 views 压过 connecting + `parsed=null` 压过 idle；`:84-93` 管理器抛错仍 failed）、②（`:95-101`）、③（`:103-112`）、④（`:114-121`）、⑤（`:123-141`，含无条目 / `connecting` / 名字不匹配三支）、⑥（`:143-151`）、⑦（`:153-166`，`reconnecting` + `failed/load` 带 reason）、⑦ 补（`:168-173` cleanup 无 reason）、command 两向（`:175-186`）。票面点名的 7 项**全部命中**，且断言都落在关键字段（整体 `toStrictEqual` 钉 `kind`，另断 `hasConfig` / `enabled` / `command` / `toolCount` / `reason`），并刻意构造「次序写反就会判成另一态」的输入（②给 `connecting`、③给 `connected`、④给 `connected`、①给空 views），不是 happy-path 架子——移除 `status.ts` 任一分支断言即红。唯一留白：`closed` / `waiting-credentials` 未单测（票面只点名 `reconnecting`），探针 E 已补测通过，不构成缺口。

**6. 边界**

本票只新增两个源文件，未提前写路由（3.2）与组件（3.4–3.7）；无 `watch` 订阅、无定时器、无兜底文案表、无常量表；不与配置层或管理器产生新耦合（只经 `StatusReaders` 三方法）。`requirements.md:57`（5.1）由 `StatusView` 五态 + `hasConfig` 提供六形态底座，`requirements.md:60`（5.4）由「同一份快照供折叠态与展开态」（`design.md:493`）满足；5.2 / 5.3 属 3.x 渲染，不在本票。

**7. 自跑门禁**

与实现者自述一致：88 passed / RC=0、typecheck RC=0、oxlint RC=0（见上表）。
