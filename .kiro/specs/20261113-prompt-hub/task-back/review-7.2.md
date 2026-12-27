---
STATUS: APPROVED
TASK: 7.2
RC: 0
EVIDENCE: task-back/impl-7.2.log
---

## 变更摘要

- VERDICT：APPROVED（首轮评审）。票面四条必需路径各有行为断言且经变异实测钉死；无阻断项，余下 6 条 Suggestion + 3 条 FYI。
- 改动面：`src/client/components/panels/polish-action.tsx`（新增 590 行）、`polish-action.module.css`（新增 175 行）、`tests/client/components/panels/polish-action.spec.tsx`（新增 514 行 / 13 例）、`tests/stubs/ui-primitives.ts`（+19 行测试支撑）。未建提交，无第三方依赖新增。
- 自查实验由我独立完成：4 次变异（摘 `disabled`、摘 `setDraft`、抽空 `abandon`、摘序号闸门），前三次各 1 例红、第四次**全绿**（见 F-N3）；还原后 SHA-256 与改动前逐字一致（`RESTORED_MATCH=YES`）。

## 证据明细

### 机械检查

| 项 | 结果 |
| --- | --- |
| 测试 | PASS（记录件 `impl-7.2.log:56-61` → 20 文件 / 617 例、`RC=0`，mtime 14:46:48 晚于最后源码改动 14:46:37，未重跑全量；我另跑单文件 13 例 `RC=0` 复核） |
| 类型 | PASS（我自跑 `pnpm typecheck` → `RC=0`；记录件 `impl-7.2.log.typecheck.log` 亦 `RC=0`，mtime 14:46:57） |
| 占位标记 / 密钥 | CLEAN（`TBD|TODO|FIXME|HACK|XXX|sk-…|api_key` 四文件零命中） |
| 静态 | PASS（`oxlint --deny-warnings packages/dsh-prompt-hub` → `RC=0`，含 `dsh(no-plan-coordinate)`；`oxfmt --check` 四文件 → `RC=0`；`src/client/**` 除 `i18n/` 外中文字面量 0 命中，中文只在注释） |
| 边界 | WITHIN（一处正当溢出：`tests/stubs/ui-primitives.ts`，见 F-N5） |
| 边界审计 | CLEAN（只 import `panel-anchor` 契约与 `prompt-hub-panel` 的两个几何常量，与 7.1 同类常量复用） |
| RED | WEAK（模块解析失败、`collect 0 例`，见 F-N2；断言钉死改由我的变异实验补证） |
| 命令计数自洽 | PASS（604 + 13 = 617，与 `impl-7.2-red.log` 的 604 绿吻合；`RC=` 行在单一 log 内） |

### 票面四条路径的钉死核对（含实测）

| 路径 | 断言位置 | 变异实测 |
| --- | --- | --- |
| 进行中禁用 | `spec.tsx:312-328`（`disabled` / `aria-busy="true"` / 文案 / 再点请求数仍 1） | 摘 `disabled={running}` → `RC=1`，该例红 |
| 取消丢弃（抢答） | `spec.tsx:330-346`（取消**之后**才 resolve 成功结果，断言面板卸载、`drafts()==[]`、`draft()` 字面仍 `原始草稿`、按钮回可用） | `abandon` 抽空（不 cancel、不推序号）→ `RC=1`，该例红 |
| 替换生效（互斥边） | `spec.tsx:348-366`（展示期 `drafts()` 为 `[]`；点替换后恰 1 次且入参为润色正文） | 摘 `replaceDraft` 的 `setDraft` → `RC=1`，该例红 |
| 放弃不变 | `spec.tsx:368-382`（`drafts()==[]` + `draft()` 字面仍 `原始草稿`） | 同上（`abandon` 无 `setDraft`，全模块唯一写点在 `:327`） |
| 关闭面板 = 放弃 | `spec.tsx:384-397`（关闭按钮）、`:399-413`（`Esc`）两例，均同时断言 `drafts()==[]` 与 `draft()==='原始草稿'`——是字面不变，不是「未变更标志」 | 覆盖于 M3 |

- 「不发送消息」双锁：模块内 `submit` 只出现在注释与类型说明（`polish-action.tsx:6/541`），值面无 `submit`；`registerPolishButton` 只把 `setDraft` 从平台 props 透出（`:585`），连平台塞进来的 `submit` 都在类型层被丢掉。用例另有 `submits()===0` 断言（`:327/345/365/381`）。
- 取消/超时形状符合已定口径：`{ ok: false }` 且 `error` 缺省（`:87`，用例 `:483-495` 断言 `'error' in outcome === false`）；超时归协议已有的 `timeout` 码 + `error.timeout`（`:91`、用例 `:497-513`），未新增码、未借 `model-unavailable`；30s 常量化、无配置项（`:56`）。
- 剪贴板单源：`polish-action.tsx:40` 值 import `writeClipboard` 于 `@deepseek-ai/dsh-client-ui-primitives`（`package.json:43` 已在依赖中），模块内无 `navigator.clipboard` 包装。

### 新增非阻断 findings

- **F-N1 Suggestion｜结果面板形态判据用了被裁决退场的数值哨兵**：`polishPlacement`（`polish-action.tsx:228-240`）以 `rect === null || rect.width <= 0 || rect.top > viewportHeight` 定形态、**完全不读** `PanelAnchorRect.source`。而该契约（`panel-anchor.ts:30`、`:68`）写着「每个矩形都带 `source`，调用方按它分支」，`prompt-hub-panel.tsx:250-252` 正是据此裁决过「判据只看标记：位置数值不参与形态判定」。后果：降级矩形 `{ top: viewportHeight(), source: 'css-var' }`（`panel-anchor.ts:112`）走不进 `fallback`（`top > vh` 为假），被当成 `anchor` 渲染，`data-polish-placement` 误报 `anchor`——只因该 `top` 恰好等于视口高，几何看上去仍是贴底 8px，属「碰巧对」。同时整条 `fallback` 分支零用例（无用例断言 `data-polish-placement="fallback"`）。整改：形态改判 `rect.source === 'css-var'`（「卡片已滚出视口」如需保留，写成显式附加条件并加注），补一条降级/无锚点用例。
- **F-N2 Suggestion｜首轮 RED 只证明「文件不存在」**：`impl-7.2-red.log:59` 只有 `Failed to resolve import … Does the file exist?`，该 spec `collect 0 例`、`AssertionError` 计数 0，说明没有任何断言被跑过；对照 7.1 的 RED 是 6 条真实 `TypeError` / `AssertionError`。RED 满足「测试先于实现」的字面事实，但不证明断言能钉住行为——本票的钉死我已用 M1–M3 独立补证，故不阻断；后续票建议把 RED 造在「实现故意写错 → 断言红」上。
- **F-N3 Suggestion｜序号闸门无独立作用，「取消丢弃」的真实机制是 `settled`**：M4 变异（摘掉 `runPolish` 里 `.then` 的 `if (seq !== seqRef.current) return`）后 13 例**全绿**——因为 `startPolishRun` 的 `finish` 只兑现一次，取消后迟到的 `accept` 是空操作。这意味着 `seqRef` 那套记账（`:276`、`:295`、`:315`、以及卸载副作用里的 `+= 1`）在当前实现下不可达，而 `impl-7.2.md:44`「草稿不变不靠时序侥幸」把机制归给序号闸门，归因不准。整改：或删掉闸门（写清「单次兑现已足够」），或保留但在注释里改述真实机制，别让后人以为还有一层保护。
- **F-N4 Suggestion｜复制失败分支零用例**：`copyResult` 的失败落点（`:439-443`，`copyFailed → KEY.errorUnknown`）没有任何用例——`clipboard` 返回 `false` 与 reject 两条都没断言，本模块唯一「对用户可见却无行为断言」的错误路径。文案复用 `errorUnknown`（「未知错误」）本身**可接受**：design（`design.md:486`）要求「失败按同一错误提示语义处理」，且 `i18n/` 属 5.4 已收口面、本票不该改字典；这不构成需求 6.7 的落空（6.7 管的是不发消息/只动当前草稿，文案硬编码红线在 9.4，组件走的是字典键）。建议补一例（`clipboard` 返回 `false`）：断言提示出现、结果正文仍在、`drafts()` 仍为 `[]`。
- **F-N5 Suggestion｜边界溢出未登记**：`tests/stubs/ui-primitives.ts`（`+19` 行：`writeClipboard` + `clipboardWritesSnapshot`）在 `_Boundary: client/panels/polish-action_` 之外。判为**正当测试支撑、不是绕过被测实现**：`scripts/lib/vitest.base.ts:29/65-78` 把 `@deepseek-ai/dsh-client-ui-primitives` 整块 alias 到该替身，缺这个导出会让本模块的**值 import** 在收集期就解析失败（票面又明确要求复用该包的 `writeClipboard`，import 不可省）；替身签名 `(text: string) => Promise<boolean>` 与真实 `lib/types/clipboard.d.ts:8` 逐字一致。反证：若实现改自写 `navigator.clipboard` 包装，`spec.tsx:450-462` 的 `sharedClipboard` 例（断言替身快照增长）会红——该例确实钉住了「走共享件」这一条。请控制器按 review-7.1 的 F-N2 口径把这处登记进 `tasks.md` / `decisions.md`，免得复评重复质疑。
- **F-N6 Suggestion｜错误三元组抄了第二份映射**：`timeoutOutcome` / `unmappedOutcome`（`polish-action.tsx:91/96`）手写 `{ kind, code, key }`，等于把 `api.ts` 的 `KIND_BY_CODE` + `i18n` 的 `ERROR_KEY_BY_CODE` 再抄一份（`api.ts:155` 的 `failure(code)` 正是这条单源，只是未导出；`api.ts:24` 的注释还专门警告过「不抄第二份名单」）。今日取值一致（`timeout→unavailable`、`unknown→failed`），但改表会漏。建议把 `failure` 导出后复用，或至少让 `key` 取自 `ERROR_KEY_BY_CODE`。
- **F-N7 FYI｜`registerPolishButton` 暂无调用方，属正当分工**：`tasks.md:244-252` 把「开关关闭即不注册、重开即挂回」明确交给 **7.4**（`_Depends: 7.2`），`tasks.md:286` 的 **9.1** 又明写「client 侧注册……三处槽位（两个 `conversation.input.left` 项……）」。故本票只提供注册函数与 id/order 元数据不是半截实现；`:269-308` 的元数据用例（槽名经共享常量、`id !== 'prompt-hub'`、`order === 13`、退订可用）足以支撑 7.4 接线。
- **F-N8 FYI｜取消不中止底层请求**：design 的润色链路写「请求带 `AbortSignal`，取消/卸载时中止」（`design.md:256`），本票的 `PolishCall` 是 `(text) => Promise<…>`、取消只丢弃结果。`tasks.md:341` 已把 `signal` 传导与「取消分支不写日志」用例一并归 **9.1**，故界内；但 `impl-7.2.md` 的 CONCERNS 只写了超时不中止，没写取消也不中止，9.1 收口时别漏这一条。
- **F-N9 FYI｜`.panel` 的 `max-width: 640px` 会箍住「宽度取卡片实测宽」**：锚定态若 composer 卡片宽于 640，面板比卡片窄且左对齐（无用例，纯视觉）。票面不管样式，留 9.3 的人工项清单。

## 结论

票面四条必需路径逐条有行为断言，其中三条经我亲手变异验证为「删掉必红」（`MUT_RC=1`），第四条依赖同一 `abandon` 的唯一写点与字面断言；「关闭面板 = 放弃」断言的是草稿字面值不变；不发送消息在类型面与用例面双锁；取消/放弃/关闭/卸载四路共用 `abandon` 且取消形状与已定口径逐字一致；`writeClipboard` 确取自共享包。语言、坐标、格式化与类型门均通过，边界溢出属正当测试支撑但需登记。余下均为 Suggestion / FYI，不影响接受本任务。
