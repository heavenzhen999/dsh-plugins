# impl-2.12 · open-design 测试 400 的客户端呈现

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.12
边界：`packages/dsh-open-design-mcp/**` 的客户端面（`client/settings/card-api.ts` / `card-model.ts` / 卡组件 / `probe-result.tsx` / `client/i18n/index.ts`）与它们的测试
依赖：2.11（APPROVED，服务端回 `400 draft-invalid`）

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例（全绿） |
| --- | --- | --- |
| `400 draft-invalid` 映射成一条字典文案（zh / en 两侧） | `src/client/i18n/index.ts:123` 新增 `KEY.testDraftInvalid`；`:215`（zh）/ `:298`（en）各一条；`tests/client/i18n/locales.spec.ts` 新增分支组「草稿被拒（400 draft-invalid）」 | `locales.spec.ts` 的键集合等集 + 非空 + 分组覆盖三条（新增键未登记即红） |
| 只对 400 做专门映射（通道层） | `card-api.ts:78` `requestJson` 增加 opt-in 的 `statusKeyOf`；`:156` 只有 `postTest` 传 `(status) => status === 400 ? KEY.testDraftInvalid : undefined`；命中时抛携带字典键的 `CardApiError`（`:86`） | `card-api.spec.ts`「400 落成 CardApiError：携带字典键，报文里没有原始 URL 与状态码」 |
| 结果区呈现该文案，且**不出现**原始 URL、`HTTP 400` | `card-model.ts:54` `CardModel.probeError`（与 `probe` 互斥，`:262-275`）；`probe-result.tsx:132-138` 新分支（进行中优先 → 被拒 → 探测三态），只渲染 `t(errorKey)`；卡 `:321` 传 `errorKey={probeError}` | `probe-result.spec.tsx`「只显示字典文案：不出现原始 URL、状态码与阶段词」；`settings-card.spec.tsx`「结果区显示字典文案：不含原始 URL、HTTP 状态码与阶段词」（`textContent` 逐字等于字典值） |
| 其他非 2xx（413 / 500 / 网络失败）行为不变 | `requestJson` 的映射只在 `statusKeyOf` 命中时生效，其余仍是 `Error('<url> → HTTP <n>')`；`card-model.ts` 的非 `CardApiError` 失败仍走 `transportFailure`（connect 阶段，`card-model.ts:273`） | `card-api.spec.ts`「413 仍按普通 Error 报原文」「500 仍按普通 Error 报原文」「映射只在测试路由：自动填充路由上的 400 不取 draft-invalid 键」；`settings-card.spec.tsx`「其他非 2xx 口径不变：413 仍把 URL 与状态码作为失败摘要上屏」；`card-model.spec.ts` 既有「网络失败落成 connect 阶段的失败支」保持绿（并补 `probeError` 为 null） |
| 探测零调用（可观察完成） | 服务端在草稿解析失败处即回包（2.11 落地，本票零改动）；本票在**真实路由**上以探测桩断言零调用 | `draft-invalid-route.spec.ts`「半截 JSON…探测零调用」「只敲空白字符…」；对照条「草稿可解析时照常探测」证明零调用不是因为链路坏了 |
| 配置逐字段不变（失败不改配置，9.4） | 路由依赖面无写通道（2.11）；客户端 `commit` 只服务「清除配置」，测试路径不调用 | `draft-invalid-route.spec.ts`：`config` 逐字段 + `readers.getResolved()` 前后逐项相等；`settings-card.spec.tsx`：`commit` 零调用、编辑区仍是那段草稿 |
| 服务端零改动 | `src/routes/**`、`src/shared/**` 本票未改（mtime 18:30 = 2.11；本票改动全在 18:46–18:48） | §6 边界核对 |
| 不放宽测试替身 | `settings-card.spec.tsx` 的 `stubChannel` 只多接一个 `probeStatus`（仍走真实 `createCardApi` → `globalThis.fetch`，Response 仍是 `ok/status/json` 三件）；`CardHarness` 未动 | 见 §2 用例与 §6 |

## 2. 用例表（本票新增 13 条 + 2 个文件）

| 文件 | 新增用例 | 判据 |
| --- | --- | --- |
| `tests/client/components/settings/card-api.spec.ts`（新，4 条） | 400 → `CardApiError`（键 + 无 URL/无状态码） | 400 专门映射 |
| 同 | 413 仍是普通 Error（带 URL + `HTTP 413`） | 其他非 2xx 不变 |
| 同 | 500 仍是普通 Error | 同 |
| 同 | 自动填充路由的 400 不取该键（映射只在测试路由） | 只对 400 映射 |
| `tests/client/components/settings/card-model.spec.ts`（+2 条） | 400 → `probeError` 落键、`probe` 为 null、busy 回 idle | 结果区状态来源 |
| 同 | 下一次测试成功即清掉拒绝键 | 三态复位 |
| `tests/client/components/settings/probe-result.spec.tsx`（+2 条） | 被拒支：fail 态 + `role=status` + 只有字典文案（无 URL / `HTTP` / 阶段词） | 呈现口径 |
| 同 | 进行中态优先（重试中不残留拒绝文案） | 分支优先级 |
| `tests/client/components/settings/settings-card.spec.tsx`（+2 条） | 点测试（草稿 `{"servers":`）→ 结果区逐字等于字典文案；`commit` 零调用、草稿原样、只发一次 /test、/detect 零调用 | 可观察完成整句 |
| 同 | 413 → 结果区仍上屏 `HTTP 413` 与路由路径 | 其他非 2xx 不变 |
| `tests/client/components/settings/draft-invalid-route.spec.ts`（新，3 条） | 半截 JSON：真实路由 400 → `probeError` 键、`probe` null、探测零调用、自动填充零调用、配置逐字段不变 | 接缝三条 |
| 同 | 只敲空白字符（`' '` 会发体）：同上 | 日常触发面 |
| 同 | 对照：草稿可解析 → 探测恰好一次且读到草稿命令，配置不被草稿覆盖 | 断言非空转 |

## 3. RED 先行（写测试 → 跑红 → 再实现）

`pnpm -C packages/dsh-open-design-mcp test`（实现前）：**RC=1，6 failed files / 13 failed tests / 277 passed（290）**，日志 `logs/impl-2.12-red.log`。失败项与判据逐条对应：

- `settings-card.spec.tsx`「结果区显示字典文案…」——断言逐字等于字典值时拿到的正是**旧缺陷原文**：
  `"测试失败 · 启动阶段（spawn）/api/dsh-open-design-mcp/test → HTTP 400 — 先启动 Open Design，再重试。"`
- `draft-invalid-route.spec.ts` 两条（真实路由，READ 前服务端已回 400，客户端把它压成了探测结果）：
  `expected { ok: false, stage: 'connect', …(2) } to be null`，收到
  `{ "message": "/api/dsh-open-design-mcp/test → HTTP 400", "ok": false, "stage": "connect", "timedOut": false }`
- `card-model.spec.ts` 三条：`probeError` 期望 `null` 实得 `undefined`（模型没有该成员）；快照键集合 4 键 ≠ 5 键
- `probe-result.spec.tsx` 两条：`errorKey` 未接（不渲染结果区 / 文案 undefined）
- `locales.spec.ts` 一条：新增键未进字典（分组覆盖集与 `KEY` 取值集不等）
- 三条**保护性**断言（413 / 500 / 自动填充 400）在 RED 阶段即通过——它们锁的是「不要动」的既有口径，不是新能力

## 4. 实现要点

1. `card-api.ts`：`requestJson` 增加可选的 `statusKeyOf(status)`；`postTest` 传 `400 → KEY.testDraftInvalid`，其余路由不传。命中时抛 `CardApiError`（该类本就定义为「key 是 locale 键，文案由卡取词」），未命中保持 `Error('<url> → HTTP <n>')`。
2. `card-model.ts`：`CardModel` / `EMPTY_MODEL` 新增 `probeError: OpenDesignMcpKey | null`（与 `probe` 互斥；被拒不是一次探测，没有阶段与超时）。`runTest` 里 `CardApiError` → 落键并清 `probe`；其余失败仍落 `transportFailure`（connect 阶段，口径未变）。
3. `probe-result.tsx`：分支次序固定为 **进行中 → 被拒（`errorKey`）→ 探测三态**；被拒支是 `data-state="fail"` 的方块，只渲染一条字典文案（不套 `testFailedBody` 的「先启动 Open Design」尾注、不带阶段词）。
4. 卡组件把 `model.probeError` 传给结果区；按钮文案逻辑刻意未动（被拒时没有探测发生，仍显示「测试连接」）。
5. `i18n/index.ts`：`KEY.testDraftInvalid`；zh `配置原文无法解析 · 改好原文后再测试`，en `The configuration text cannot be parsed · fix it, then test again`。

## 5. 读数（实现后）

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0，23 files / 290 tests 全绿**（基线 21 files / 277；+2 files / +13 tests）· `logs/impl-2.12-green.log` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`$ tsc --noEmit` 无输出）· `logs/impl-2.12-typecheck.log` |
| `pnpm exec oxlint --deny-warnings packages/dsh-open-design-mcp` | RC=0，53 files / 0 warning / 0 error |
| `pnpm exec oxfmt packages/dsh-open-design-mcp` | `Finished in 14ms on 60 files`（格式化后复跑 test / typecheck 仍全绿） |
| `.only` / `.skip` / `it.todo` | 0 命中（`src` + `tests`） |
| `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中（`src` + `tests`） |
| 服务端零改动 | `src/routes/test.ts` mtime 18:30（2.11），本票改动 18:46–18:48；`src/shared/**` 未触碰 |

## 6. 改动文件

新文件（本票全额，254 行）：

| 文件 | 行数 |
| --- | --- |
| `tests/client/components/settings/card-api.spec.ts` | 73 |
| `tests/client/components/settings/draft-invalid-route.spec.ts` | 181 |

修改文件（9 个；「本票改动行」为按新增标识统计的近似值，不含上下文行）：

| 文件 | 本票改动（近似） | 内容 |
| --- | --- | --- |
| `src/client/i18n/index.ts` | +10 / −1 | 新键 + zh/en 两条 + 头注释 |
| `src/client/components/settings/card-api.ts` | +30 / −6 | `statusKeyOf` 参数 + 400 映射 + 文档 |
| `src/client/components/settings/card-model.ts` | +29 / −17 | `probeError` 成员 + `runTest` 分支 + 文档 |
| `src/client/components/settings/probe-result.tsx` | +23 / −7 | `errorKey` 分支 + 文档 |
| `src/client/components/settings/open-design-mcp-settings-card.tsx` | +2 | 传 `errorKey` + 注释 |
| `tests/client/i18n/locales.spec.ts` | +12 | 新分支组 |
| `tests/client/components/settings/card-model.spec.ts` | +51 / −13 | 2 条新用例 + 快照键 + `probeError` 断言 |
| `tests/client/components/settings/probe-result.spec.tsx` | +24 | 2 条新用例 |
| `tests/client/components/settings/settings-card.spec.tsx` | +74 / −14 | `probeStatus` + 2 条新用例 |

> 注：工作树自 `HEAD` 起的 diff 含 1.x–2.11 全部未提交改动（本票在既有增量之上改），故不列全量 `numstat`；上表按本票新增标识在 diff hunk 内统计。

## 7. 边界核对

- 改动面全在 `packages/dsh-open-design-mcp/src/client/**`（settings 卡 + i18n）与 `tests/client/**`；`src/routes/**`、`src/shared/**`、共享包 `packages/dsh-plugin-shared/**`、`docs/**`、`scripts/**`、`tasks.md`、`.kiro/specs/**`（除本回执与 `logs/`）**零改动**。
- 未创建提交；未使用 `git checkout --` 回滚任何未提交改动。
- `probeError` 只在 client 半区：`ProbeOutcome`（服务端响应契约）未被改动，服务端不会看到该字段。

## 8. CONCERNS

1. **[低] 被拒支也覆盖了「无可用 fetch」这一既有可显示错误。** `CardApiError` 的契约是「key 是 locale 键，文案由卡取词」，本票按契约处理，于是 `fetchUnavailable` 在结果区从「裸键名」变成字典文案（原先是既有小缺陷）。若评审要求严格只映射 400，把 `card-model.ts:269` 的条件收紧成 `error instanceof CardApiError && error.key === KEY.testDraftInvalid` 即可（一行），其余落回 `transportFailure`。
2. **[低] `CardModel` 新增一个键，`card-model.spec.ts` 的快照键断言由 4 键变 5 键。** 该用例的本意（没有本地草稿副本）保留：断言集里仍然没有 `draft`。
3. **[低] 被拒支只有一行文案，没有标题与图标。** 任务要求「一条字典文案」；若后续设计稿要求补标题，需再增一条标题键（不属本票）。
4. **[低] 被拒后按钮仍是「测试连接」而非「重新测试」。** 刻意不扩范围（没有发生探测）；若产品口径要求与失败支一致，另票改 `testLabel` 一处。
5. **[提示] `draft-invalid-route.spec.ts` 把相对路由重接到本机监听端口**（`createCardApi({ fetchImpl })` 的既有注入缝，网络层仍是真实 `fetch` + 真实 HTTP），不是替身放宽。

```
STATUS: DONE_WITH_CONCERNS
TASK: 2.12 open-design 测试 400 的客户端呈现
TASK_BRIEF: 把 POST /test 的 400 draft-invalid 映射成一条 zh/en 字典文案并在结果区呈现（不出现原始 URL 与 HTTP 400）；413 / 500 / 网络失败口径不变；断言探测零调用与配置逐字段不变；服务端零改动
FILES_CHANGED:
  - packages/dsh-open-design-mcp/src/client/i18n/index.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx
  - packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx
  - packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/card-model.spec.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/card-api.spec.ts（新）
  - packages/dsh-open-design-mcp/tests/client/components/settings/draft-invalid-route.spec.ts（新）
REQUIREMENTS_CHECKED: 9.2, 9.3（并守住 9.4 的「失败不改配置」）
DESIGN_CHECKED: design.md「dsh-open-design-mcp 配置卡」的 POST /test 错误面（400 draft-invalid 只来自请求体侧、探测失败仍 200）、结果区三态与「文案全经 t 取词」、Error Handling「测试失败只更新结果区、不改写配置」；未改 design（本票不新增契约，只补客户端呈现）
RED_PHASE_OUTPUT: 实现前 RC=1，6 failed files / 13 failed tests / 277 passed（290）；关键失败原文：结果区实得 "测试失败 · 启动阶段（spawn）/api/dsh-open-design-mcp/test → HTTP 400 — 先启动 Open Design，再重试。"，store 实得 {ok:false,stage:'connect',message:'/api/dsh-open-design-mcp/test → HTTP 400'}，probeError 实得 undefined；三条「其他非 2xx 不变」的保护性断言在 RED 阶段即绿
TESTS_RUN:
  - pnpm -C packages/dsh-open-design-mcp test → RC=0，23 files / 290 tests 全绿（基线 21 / 277）
  - pnpm -C packages/dsh-open-design-mcp typecheck → RC=0
  - pnpm exec oxlint --deny-warnings packages/dsh-open-design-mcp → RC=0（0 warning / 0 error）
  - pnpm exec oxfmt packages/dsh-open-design-mcp → Finished on 60 files（格式化后复跑 test/typecheck 仍 RC=0）
CONCERNS:
  - 被拒支顺带把「无可用 fetch」的既有裸键显示改成字典文案（CardApiError 契约）；若要严格只映射 400，一行收紧条件即可
  - CardModel 新增 probeError 键使快照键断言 4 → 5（仍无 draft 键）
  - 被拒支只有一行文案、无标题/图标；被拒后按钮仍为「测试连接」（均刻意不扩范围）
  - draft-invalid-route 用例把相对路由重接到监听端口（既有 fetchImpl 注入缝，非替身放宽）
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.12-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.12-green.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.12-typecheck.log
```
