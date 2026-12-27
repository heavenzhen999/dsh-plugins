---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.12 open-design 测试 400 的客户端呈现
RC: 0
EVIDENCE: task-back/review-2.12.md
---

## 结论

2.12 的核心判据自己跑通了：用**真实路由**（`makeRoutes` 起真实 HTTP）+ **真实 client 通道**（真 `createCardApi` / `createCardStore`，只把相对路径重接到监听端口）发一次半截 JSON 与一次 `' '`，store 拿到的是 `probeError === KEY.testDraftInvalid`、`probe === null`，探测与自动填充零调用，`config` 与 `getResolved()` 逐项不变；把 400 映射删掉（M1）即 4 条红。结果区口径也不外溢：把 500（M2）、413（M8）、自动填充 400（M7）任一改成走该文案，对应保护性断言即红；把「可显示错误」支放宽成 `instanceof Error`（M9），网络失败与 413 上屏的既有口径立刻红。**阻断项 0**；实现者自报的三条 CONCERNS 全部给出裁决，另发现两条非阻断建议（其中一条是有证无覆盖：`fetchUnavailable` 支零断言）。

## 1. 机械读数

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0，23 files / 290 tests 全绿**（与回执一致；9 个变异复原后复跑同值，共跑 5 次） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`$ tsc --noEmit` 无输出；变异复原前后各一次） |
| `.only` / `.skip` / `it.todo` / `xit` / `xdescribe` | 0 命中（`src` + `tests`） |
| `TBD|TODO|FIXME|HACK|XXX` | 0 命中（`src` + `tests`） |
| 密钥形态（`sk-*` / `ghp_` / `AKIA` / `BEGIN PRIVATE`） | 0 命中（`src` + `tests`） |
| 边界 | **WITHIN**：本票足迹 11 文件，全在 `packages/dsh-open-design-mcp/**`，且 src 面只落在 `client/settings/**` 与 `client/i18n/index.ts`（任务 `_Boundary` 字样） |
| 服务端零改动 | `src/routes/test.ts` mtime 18:30:45、`shared/routes.ts` 18:18:49、`server.ts` 17:51:05、`routes/shared/route-face.ts` 18:13:00——全部早于本票最早的产物（`card-api.spec.ts` 18:43:44），本票自身改动 18:45–18:48 |
| 测试替身 | **未放宽**：`tests/stubs/ui-primitives.ts` mtime 17:37（更早的票）、`draft-harness.tsx` 18:14（2.11），本票未碰；`settings-card.spec.tsx` 的 `stubChannel` 只多接一个 `probeStatus` 参数，仍走真实 `createCardApi` + 全局 fetch 桩 + `makeResponse`（`ok = 200≤s<300`），非 2xx 时不读 `json`——与产线契约同形 |
| RED 证据 | `logs/impl-2.12-red.log`（18:45:35）真实：6 failed files / 13 failed tests / 277 passed；失败项覆盖通道、模型、组件、真实路由、字典五面；**413 / 500 / 自动填充 400 三条保护性断言确实不在失败清单里**（即 RED 阶段即绿，锁的是「不改」） |
| 时序自洽 | red 18:45:35 → 实现文件 18:46:00 / 18:46:30 / 18:46:57 / 18:47:19 / 18:47:40 → green 18:48:57。TDD 顺序没有倒挂 |

## 2. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位（读码确认） | 用例与判别力 |
| --- | --- | --- |
| `400 draft-invalid` → 一条字典文案（zh/en 两侧） | `i18n/index.ts:123` 键常量；`:215` zh、`:298` en 各一条 | `locales.spec.ts` 的「zh/en 键集合 = KEY 取值集合」集合比较 + 非空 + 新分组「草稿被拒（400 draft-invalid）」；新增键不登记即红 |
| 只对 400 专门映射（通道层） | `card-api.ts:78` 为 `requestJson` 增可选 `statusKeyOf`；`:156` **只有 `postTest`** 传 `status === 400`；`:86` 命中抛 `CardApiError`（键在 `:100` 的既有类） | `card-api.spec.ts` 400 条；M7（把映射也传给 `postDetect`）红 1 条 → 只对测试路由生效有判别力 |
| 结果区呈现该文案、**不含** URL 与 `HTTP 400` | `card-model.ts:54` 新增 `probeError`；`:269-271` 被拒支落键并清 `probe`；`probe-result.tsx:132-137` 新分支（进行中 → 被拒 → 三态）；卡 `:321` 传 `errorKey` | `probe-result.spec.tsx` 被拒条断言 `textContent` **逐字等于**字典值；`settings-card.spec.tsx` 400 条同样逐字相等 + 不含 `HTTP` / 路由串 / 阶段词；M1 红 4 条、M4（被拒支要求 `probe !== null`）红 2 条 |
| 半截 JSON 与 `' '` 两种输入都走这条路 | 客户端 `postTest`：空串不发体、`' '` 发体（`card-api.ts:141-150`） | `draft-invalid-route.spec.ts` 两条，各自先 `fetch` 直打确认真实路由回 400，再 `store.runTest` 取 store 读数 |
| 其他非 2xx / 网络失败口径不变 | `requestJson` 未命中映射时仍 `new Error(url → HTTP n)`；非 `CardApiError` 仍 `transportFailure`（`card-model.ts:273`） | `card-api.spec.ts` 413 / 500 / 自动填充 400 三条；`settings-card.spec.tsx` 413 条断言上屏含 `HTTP 413` 与路由串且不含新文案；`card-model.spec.ts` 网络失败条并补 `probeError` 为 null。**判别力自证**：M2（500 也映射）红、M8（413 也映射）红、M9（放宽成 `instanceof Error`）红 2 条 |
| 探测零调用（可观察完成） | 服务端 2.11 已在解析失败处回包（本票零改动） | 真实路由两条 + 对照条（可解析草稿 → 探测恰好 1 次且读到的命令是草稿的）→ 排除「链路整个坏了导致零调用」的假绿 |
| 失败不改配置（9.4） | 客户端只有 `commit` 服务「清除配置」，测试路径不触 | 真实路由条断言 `{...config}` 与 `readers.getResolved()` 前后均 run deep equal；`settings-card.spec.tsx` 断言 `commit` 零调用且 textarea 仍是那段草稿。`getResolved` 是**读活配置**的闭包（`makeReaders(config)`），不是每次新造常量——2.11 评审 §8-7① 指出的弱桩未重演 |
| 服务端零改动 / 不放宽替身 | 见 §1 mtime 与替身两行 | — |

## 3. 变异自证（只在本包内；`cp → 改 → 跑 → cp 回 → md5 比对`）

| # | 变异 | 期望 | 实测 |
| --- | --- | --- | --- |
| M1 | `card-api.ts:156` 的 `status === 400` 改成 `false`（映射整体失效） | 红 | **红 4**：card-api 400、draft-invalid-route ×2、settings-card 400 |
| M2 | 同一映射加 `\|\| status === 500` | 红 | **红 1**：card-api「500 仍按普通 Error」 |
| M8 | 同一映射加 `\|\| status === 413` | 红 | **红 2**：card-api 413 + settings-card 413 |
| M7 | 把同一映射也传给 `postDetect` | 红 | **红 1**：card-api「映射只在测试路由」 |
| M9 | `card-model.ts:269` 的 `instanceof CardApiError` 放宽成 `instanceof Error` | 红 | **红 2**：card-model 网络失败、settings-card 413 |
| M4 | `probe-result.tsx:132` 的被拒支加 `&& probe !== null`（使实际状态不可达） | 红 | **红 2**：probe-result 被拒条、settings-card 400 条 |
| M3 | `card-model.ts:269` **收紧**成 `error.key === KEY.testDraftInvalid`（实现者 CONCERN① 的一行方案） | 若该支被覆盖应红 | **全绿 290** → `fetchUnavailable` 走 `probeError` 这一支**零断言** |
| M5 | 被拒支 publish 去掉 `probe: null` | 若互斥被直接断言应红 | **全绿 290**（入口 publish 已清 `probe`，该字段在此冗余） |
| M6 | 成功支 publish 去掉 `probeError: null` | 同上 | **全绿 290**（入口 publish 已清 `probeError`，冗余） |

复原核对：`card-api.ts` = `01695d952aed8d3de234f5af97c5ee8a`、`card-model.ts` = `07c49f7ef22a48cf1a30330457e3b39a`、`probe-result.tsx` = `dc796592682d506cdd2ca10ef005a91f`，与变异前 md5 逐字相同；复原后基线回到 23 files / 290 tests RC=0，`git status --porcelain -- packages/dsh-open-design-mcp` 条目数仍为 31（与开工时一致），无残留。

## 4. 实现面质量（任务重点取证项 5）

- **`statusKeyOf` 是否只对 `postTest` 生效**：读码为是（`getStatus` / `postDetect` 均不传），且 M7 证明有用例咬住「不外溢」。参数是模块私有函数的位置参数，未导出、未进 `CardApi` 契约，opt-in 形态没有把映射能力漏给调用方。
- **`probeError` 与 `probe` 互斥**：结构上成立——入口 `publish({busy:'testing', probe:null, probeError:null})`（`:262`）先清两者，三条出口（被拒 / 成功 / 普通失败）各自只置一侧。**但这条互斥只被「入口顺手清」保证，没有一条用例走「成功 → 被拒」的序列**（M5/M6 由此全绿）。用户可见面不受影响（`probe-result` 的被拒支优先于 `probe`），故不阻断，作为承接项建议补一条序列断言。
- **`probe-result` 分支次序是否漏掉既有三态**：`testing → errorKey → probe===null → ok/fail`；既有三态用例（pending / ok / fail）全绿，M4 证明被拒支不可达时会红——没有把三态吞掉。
- **`CardApiError` 的传播面**：`postTest` 上能抛出该类的只有两处——`resolveFetch` 的 `KEY.fetchUnavailable`（`:114`）与 400 映射。其余路由抛的 `CardApiError` 分别被 `refreshStatus` 的 `catch`（保留旧快照）与 detect 的 `ok:false` 面消化，不会串进 `probeError`。
- **类型面**：`probeError: OpenDesignMcpKey | null`（不是 `string`），`t(errorKey)` 取词不接受任意串；`EMPTY_MODEL` 与 `CardModel` 同步加键，穷尽性由 typecheck 守住。

## 5. 实现者三条 CONCERNS 的裁决 + 我另外两条

1. **CONCERN①「被拒支顺带把『无可用 fetch』改成字典文案」——接受，但要求补断言。** 判为**不算超范围**：`CardApiError` 的既有类注释（`card-api.ts:100` 附近，非本票引入）本就写着「`key` 是 locale 键，文案由卡经注入的 `t()` 取（`R-1-CL-I18N-3`）」，本票按契约实现是执行既有约定，而非新造行为；且**新呈现反而更正确**——旧路径把该错误塞进 `transportFailure`，用户实际看到的是裸键 `fetchUnavailable` 加一句事实错误的「测试失败 · 启动阶段（spawn）… — 先启动 Open Design，再重试」（根本没 spawn）。代价是这一支现在**零用例**（M3 证据：收紧成只认 400 后 290 全绿），所以不许就此放任：见 §6 承接 1。若后续口径坚持「只映射 400」，实现者给的一行收紧同样可接受，两条路都要落一条断言。
2. **CONCERN②「快照键断言 4→5」——不掩盖。** `card-model.spec.ts:105` 是 `Object.keys(state).sort()` 与五元素数组**全集相等**，不是包含判断：`draft`（或任何新键）回流仍会立刻红。新键是模型层的显式契约成员（类型 + `EMPTY_MODEL` + 用例三处同步），不是断言放宽。
3. **CONCERN③「被拒支只有一行文案、按钮仍『测试连接』」——不影响 9.2 可读性，但留下口径不一致。** 结果区在点过之后出现、带 `role="status"`、`data-state="fail"`（红色块）、文案本身含下一步动作（「改好原文后再测试」），9.2 的可观察要求满足；被拒不是一次探测，保留「测试连接」在语义上也可辩护。**真正的瑕疵是一致性**：413 / 500 / 网络失败后按钮变「重新测试」（卡`:161-163` 只认 `probe !== null && !probe.ok`），400 后不变——同一失败面两种按钮词。建议在 4.2 统一口径或用例钉住，不属本票。
4. **[FYI] `settings-card.spec.tsx` 的 400 桩复用了一次 200 的成功响应体**（`makeResponse(OK_PROBE, 400)`）：真实 400 的体是 `{error:'draft-invalid', detail}` 一类。客户端在 `!ok` 时不读 `json`，故不影响判别力；真实体形态由 `draft-invalid-route.spec.ts` 那条真路由覆盖。无需改。
5. **[FYI] 2.11 评审的承接 2 已由控制器收口**：`tasks.md:177` 的 2.11 措辞已改成「请求体不可解析、或请求体里的配置解析不出条目时回 400……探测连不上仍回 `200 + ok:false`」，与 design 契约逐字一致。承接 3（`docs/todo` 两行结论）不在本票边界，仍待登记。

## 6. 必修项

**阻断：无。**

**承接（不计入本票，须在特性级 GO 前落其一）**

1. **[Suggestion · 有证无覆盖] `fetchUnavailable` 走 `probeError` 这一支零断言。** 落点二选一：① 在 `card-model.spec.ts` 补「api 抛 `CardApiError(KEY.fetchUnavailable)` → `probeError` 为该键、`probe` 为 null」；② 若决定只认 400，把 `card-model.ts:269` 收紧成 `error instanceof CardApiError && error.key === KEY.testDraftInvalid`，同时保证该分支有断言的替代路径。**当前两条路都不满足**（M3 全绿即证据）。
2. **[Suggestion] `probeError` / `probe` 互斥缺一条序列断言。** 建议在 `card-model.spec.ts` 补「先成功探测，再草稿非法」的序列，断言事后 `probe === null && probeError === KEY.testDraftInvalid`——现在这条不变量只靠入口 publish 兜着（M5/M6 变异全绿），改成显式契约更稳。
3. **[Suggestion · 口径] 400 后按钮文案与 413/500 不一致。** 交 4.2 定口径（要么统一「测试连接」/「重新测试」的判据，要么在用例里把「被拒不改按钮词」钉成有意为之），本票不阻断。

## 7. 边界与纪律

- 本票足迹（按 mtime 与回执 FILES_CHANGED 双向核对）：`src/client/i18n/index.ts`、`src/client/components/settings/{card-api.ts,card-model.ts,probe-result.tsx,open-design-mcp-settings-card.tsx}` 5 个 src 文件；`tests/client/i18n/locales.spec.ts`、`tests/client/components/settings/{card-api.spec.ts(新),card-model.spec.ts,draft-invalid-route.spec.ts(新),probe-result.spec.tsx,settings-card.spec.tsx}` 6 个测试文件。**全部在 `packages/dsh-open-design-mcp/**` 的客户端面内**。
- 服务端零改动：`src/routes/**`、`src/shared/**` 的 mtime 全部早于本票动工时间；`route-face.ts` / `routes.ts` 的 diff 内容仍是 2.11 的草稿体契约，未见本票手笔。
- 未跑根级 `pnpm test` / `check:all` / `pnpm -r typecheck`（cost-panel 并行整改中），符合派发约束。

## 8. 事实清单

读了：`tasks.md` 2.12 段与 2.11 段、`requirements.md` 需求 9 / 11、`design.md` 的「dsh-open-design-mcp 配置卡」与 Error Handling / Testing Strategy、`impl-2.12.md`、`review-2.11.md` §6 与 §8、`src/client/components/settings/{card-api.ts,card-model.ts,probe-result.tsx,open-design-mcp-settings-card.tsx}`、`src/client/i18n/index.ts`（键 + zh/en 三处）、`src/routes/test.ts` 与 `src/shared/{routes.ts,server.ts}`（只读、核 mtime）、`tests/client/components/settings/{card-api.spec.ts,draft-invalid-route.spec.ts,card-model.spec.ts,probe-result.spec.tsx,settings-card.spec.tsx}` 相关段、`tests/client/i18n/locales.spec.ts`、`tests/client/components/settings/probe-result-css.spec.ts`、`open-design-mcp-settings-card.module.css` 的结果区段。
跑了：本包 `test` 5 次（基线 → 9 个变异各跑 → 复原后两次）、`typecheck` 2 次；md5 逐次比对复原；未跑根级命令。
