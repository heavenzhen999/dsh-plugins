---
STATUS: DONE
TASK: 9.1
RC: 0
EVIDENCE: task-back/review-9.1.md
---

## 第 3 轮复评（L1 关闭）— 2026-11-14 17:41

**VERDICT: APPROVED**。本轮只核实 L1 四条修复，其余结论沿用第 2 轮判定（C1/I1/I2/I3/I4/I5/承接 1、2/S1、S3–S7 均已由我自做突变与独立复跑确认关闭）。

### L1 三条逐条

1. **三个 `it` 标题已改行为口径 → 已关**。`tests/client/index.spec.ts` 现为「取数失败降级为「读取失败」且条目不伪装成空，空词库则不算降级」「删除成功收起表单，删除失败回可读错误键」「润色请求把调用方传入的中止信号透传给底层请求」，三行内无评审编号、无章节坐标。
2. **`prompts.spec.ts` 断言语义仍在 → 已关**。`:225-227` 改为 `const firstCall = dispatch.mock.calls[0]?.[0] as { signal?: unknown } | undefined` + `expect(firstCall).toBeDefined()` + `expect(firstCall?.signal).toBeInstanceOf(AbortSignal)`：`signal` 缺失时 `firstCall?.signal` 为 `undefined`，`toBeInstanceOf` 仍会红，未被短路成恒真；`toBeDefined()` 同时替掉了原来的非空断言副作用，强度不降。
3. **lint 日志与我的复跑一致 → 已关**。`task-back/impl-9.1.log.lint.log`（17:38:35）含 `RC=0`；我在 17:40 独立跑 `pnpm lint`（`--deny-warnings`）得 **RC=0**，输出零问题行（4 → 0）。

### 本轮我独立复跑（当前工作树）

| 命令 | 结果 |
|---|---|
| `pnpm lint` | **RC=0**（`/tmp/r91l.log`，无 problems 行） |
| `pnpm -C packages/dsh-prompt-hub typecheck` | **RC=0** |
| `pnpm -C packages/dsh-prompt-hub test` | **RC=0**，708 passed |

### FYI（不阻断、不开新票）

- 同文件两个 `describe` 标题仍带历史坐标（`:462`「（9.1 评审 C1）」、`:552`「（9.1 评审 I1 / I4 / S1）」）。它们不在 L1 命中的三行内，`pnpm lint` 亦未报（规则未命中该形态）；如需彻底统一可留 9.3 顺手改，不影响本轮结论。
- `prompt-hub-launcher.tsx` / `prompt-hub-panel.tsx` / `polish-action.tsx` 的 mtime 落在 17:3x 是**我第 2 轮做突变-还原**所致；还原时逐字节断言相等，内容未变（`git diff` 与该轮一致），不是整改改动。

---

## 复评结论（第 2 轮，2026-11-14 17:35）

**VERDICT: REJECTED（仅剩一条 Important：本任务把仓库 lint 门禁打红）**。第 1 轮的全部驳回项经我
独立复核与自做突变均已真闭合（不是采信自述）；功能面无新增 Critical/Important。

### 驳回项逐条结论（第 2 轮）

| 项 | 结论 | 我的独立依据 |
|---|---|---|
| C1 | **已关** | 两个槽位组件各消费 `seat.useInput(s => s.draft)`（`polish-action.tsx:637-641`、`prompt-hub-launcher.tsx:337-339`，宿主 `input.left` 的 standardProps 确含 `useInput`）；`tests/client/index.spec.ts` 用 `apply` 真实注册出的座位 + 可写 `useInput` 替身，断言润色 POST 体为草稿原文、非空草稿点覆盖先出确认且未写草稿、追加载荷为 `已有草稿\nA 正文` |
| I1 | **已关** | `deleteEntry` 返回 `EntryDeleteResult` 并在成功/not-found 时 `setForm(null)`；表单侧 `confirmDelete` 异步处理、成功 `onDeleted`、失败写 `entry-form-save-error`；装配层、面板层（成功 + 被拒）、表单层三层用例各覆盖 |
| I2 | **已关** | 响应桩具备 `once/removeListener/writableEnded/emitClose/closeListeners`；用例在 dispatch 内 `emitClose()` 后断言 `signal.aborted === true`、`writableEnded` 时不 abort、退出后监听数 0，并补 `logError` 正控（带 `type=Error` 且不含异常原文） |
| I3 | **已关** | 用例改为同一次挂载内 `state.setForm({ entry: entries[1] })`（不经 cancel 卸载），断言输入框换成「B 标题」 |
| I4 | **已关** | 生产改调 `registerClipAction(ctx, mount, label)`（`src/client/index.ts:470`，浮标与提示宿主同一 effect），该函数不再是孤儿；`apply` 层新增首屏 GET、剪藏 POST 载荷、提示宿主带 `data-prompt-hub-surface`、`ClipToast` 两态、枚举成功/失败断言 |
| I5 | **已关** | `api.polish(text, signal)` → `init.signal`；`startPolishRun` 建 `AbortController`，`cancel()` 先 `abort()` 再收口；按钮层用例断言「取消后 signal.aborted 为真、不写草稿、不落结果」（`polish-action.spec.tsx:421-432`），装配层断言 fetch 收到同一 signal |
| 承接 1 | **已关** | 服务端触发源 + 客户端中止双端闭环，两侧各有鉴别性用例 |
| 承接 2 | **已关** | `decodeLibrary` 改为「任何一行非法即整份契约失败」（空数组仍正常），`api.spec.ts:333/353` 正反两例 |
| S1 / S3–S7 | **已关** | 失败降级 `unavailable` + `KEY.emptyLoadFailed`（无路径行）、空词库 `degraded: null`；`panel-state.spec` 标题同步；`createClipNoticeRenderer()` 去参；CSS 注释归位；卡侧类型改为协议 DTO 别名；`polish.spec` 补正控；`fmt` 已落盘 |

### 我自做的突变（不是看它的日志；每项改后跑对应 spec，改后字节级还原，`git status` 无残留）

| 突变 | 结果 |
|---|---|
| launcher 座位退回 `readDraft={shares.readDraft}` | **RC=1，2 failed**（覆盖确认 + 换行分隔两条红） |
| polish 座位退回 `readDraft={shares.readDraft}` | **RC=1，1 failed**（润色读到草稿那条红） |
| 摘掉 `route-face` 的 `controller.abort()` | **RC=1，1 failed**（`signal.aborted` 那条红；`writableEnded` 对照例仍绿） |
| `key={form.entry?.id ?? 'new'}` 换成常量 | **RC=1，1 failed**（切条目那条红，实际输出 `'A 改过' !== 'B 标题'`） |

### 我自己复跑的三件套与门禁（当前工作树）

- `typecheck`：`RC=0`；`test`：`RC=0`，**708 passed**（与自述一致）；`build`：`RC=0`（client 192.84 kB）。
- `check:repo`：`RC=0`；`pnpm fmt:check`：`RC=0`（`fmt` 日志 `impl-9.1-fmt.log` 亦为 `FMT_RC=0`）。
- **`pnpm lint`：`RC=1`，4 problems**（见 L1）——本任务把仓库 lint 门禁打红。

### 本轮新发现

- **L1（Important，本轮驳回项）｜`pnpm lint` 红：3 条 `dsh(no-plan-coordinate)` 错误 + 1 条 `no-unsafe-optional-chaining` 警告（`--deny-warnings` 下即失败）**
  ① `tests/client/index.spec.ts:655`（`…（S1）`）、`:673`（`…（I1）`）、`:690`（`…（I5）`）的用例标题把评审项号写进 `it` 名，被 `R-1-CM-DOC-2` 的 `dsh(no-plan-coordinate)` 判为计划期坐标——`tasks.md` 的 Implementation Notes 明写「测试的 `describe` / `it` 标题同受此约束」，且该规则曾拦过 pre-commit；② `tests/routes/prompts.spec.ts:225` 的 `(dispatch.mock.calls[0]?.[0] as …).signal` 触发 `no-unsafe-optional-chaining`（第 1 轮新增行，我上轮只跑 `check:repo` 未跑 lint，属我的漏检，本轮补齐）。
  改法（4 行）：标题去掉 `（S1）/（I1）/（I5）` 编号，改写成行为口径（如「取数失败给读取失败降级」）；`:225` 改为 `dispatch.mock.calls[0]?.[0]?.signal`（配合 `expect(...).toBeInstanceOf` 已能处理 undefined）或先 `const input = dispatch.mock.calls[0]?.[0]` 再断言非空。

- **FYI｜RED 记录形态变了**：`impl-9.1-red.log` 现为四条突变的日志（`C1_RC=1` / `I1_RC=1` / `I2_RC=1` / `I3_RC=1`），不再是「先写测试后实现」的红阶段记录。就新用例的鉴别力而言，突变红比 RED 红更强，我自己也复现了 4/4，故不判缺陷；但「测试先于实现」这一条只能用第 1 轮的红记录（已被本轮覆盖）证明。
- **FYI｜客户端超时不停请求**：`startPolishRun` 的 30s 计时器只收口为 `timeout`，不 `controller.abort()`，超时后服务端模型调用会继续跑完；design 只要求「取消/卸载中止」，超时属本地等待上限，不判缺陷，留给 9.3 人工项或后续票按需收紧。
- **FYI｜`useInput` 的调用是条件表达式**：`seat.useInput === undefined ? undefined : seat.useInput((s) => s.draft)` 在宿主裁剪标准 props 的假设变化时会改变 hook 调用序；当前 platform 对该槽恒给 `useInput`，且 lint 未报 rules-of-hooks，可接受，但建议注释写明「平台恒给，条件仅防御裁剪」。

### 本轮 REMEDIATION（只剩 lint 一条）

1. 修 `L1` 的两处（3 个用例标题 + 1 处可选链），改完把 `pnpm lint` 的 `RC=0` 落盘到 `task-back/impl-9.1.log`（或单独 `impl-9.1-lint.log`）。
2. 其余驳回项无需再动；C1/I2/I3/I4/I5 的行为断言已由我自做突变验证，复评时只需 `typecheck`/`test`/`build`/`lint` 四行 `RC=0`。

---

## 第 1 轮评审摘要（保留作对照）

- **VERDICT: REJECTED**。六面里的「host 装配 + 两服务 + 两槽位 + 设置卡枚举 + ClipToast」是真的；
  但装配把**草稿读面**留成 `() => ''` 并在同一 diff 里删掉了「草稿读面归集成装配」这句承诺（C1），
  这条让需求 3.3 / 6.1 / 6.3 在真实宿主里不可达、3.1 的「换行分隔」落空；另有删除路径的状态残留（I1）与三处
  「声称被钉住、实际不红」的证据缺口（I2 / I3 / I4）。
- 我自跑：`build RC=0`、`check:repo RC=0`（18 段 / 10 包）；`typecheck` / `test`（683/23 文件）
  读 `impl-9.1.log` 的 `RC=0`，源码 mtime ≤16:38:52 < 日志 16:39:14，证据新鲜，未重复跑全量。

- 目录：**第 3 轮复评（L1 关闭，APPROVED）** 8 ／ 第 2 轮复评结论 33 ／ 第 1 轮：机械检查 100、承接项 115、Findings 132

## Review Verdict

- VERDICT: REJECTED
- TASK: 9.1

### 机械检查

| 项 | 结果 | 依据 |
|---|---|---|
| typecheck | PASS | `task-back/impl-9.1.log:2` `RC=0` |
| test | PASS | `impl-9.1.log:61-66` 23 files / 683 passed / `RC=0` |
| build | PASS | `impl-9.1.log.build.log:36` `RC=0`；我复跑 `RC=0`，体积同（58.45 kB / 188.73 kB） |
| check:repo | PASS | 我跑 `node scripts/check-repo.mjs` → `RC=0`（含 `R-1-CM-DOC-2` 的坐标门） |
| TBD/TODO grep | CLEAN | 改动文件 0 命中 |
| Secrets grep | CLEAN | 0 命中 |
| 中文字面量（除 i18n） | CLEAN | 新增行逐行截图式过滤，仅注释中文 |
| 边界 | WITHIN | 改动全在 `packages/dsh-prompt-hub/**`，未建 `tools/` / `commands/` |
| RED 阶段 | VERIFIED | `impl-9.1-red.log` `RC=1`，4 文件 / 7 failed / 1 unhandled（非解析失败） |
| 槽位注册 | 2 处（真实注册） | `rg "slots.inject\(CONVERSATION_INPUT_LEFT_SLOT"` → `prompt-hub-launcher.tsx:337`、`polish-action.tsx:625`；`rg "conversation.input.left"` 4 命中**全是注释**（见 S8） |

## 承接项 1–6 逐条核实

| # | 承接项 | 结论 | 证据 / 理由 |
|---|---|---|---|
| 1 | 请求中止入 `polish()` + 取消零日志 | **半做** | 传导链真通：`route-face.ts:202-211` 造 `AbortController` → `dispatch({signal})` → `PolishRouteInput.signal`（`routes/polish.ts:66-67`）→ 装配 `src/index.ts:154-160` 注入 → `polish()` 已用 `signal`（`behaviors/polish.ts:305,342`）。但**触发源零覆盖**（I2）；**客户端侧不中止**（I5） |
| 2 | 6.7 四条 | **半做** | ① 已做：`EntrySaveResult` 加 `error.key`，`entry-form.tsx:296-299` 渲染 `entry-form-save-error`，有用例；③ 已做：`catch` → `errorUnknown` + 1 例；④ 已做：3 例（`invalid-entry`/`empty-draft`/`body-invalid`）；② **半做**：全丢改 `failure('unknown')`（`api.ts:221`），**部分丢仍静默**且被新用例钉成「故意」（S2） |
| 3 | 7.2：`polishPlacement` 用 `source` | **已做** | `polish-action.tsx:258` 改判 `rect.source === 'css-var'`；2 例（css-var / 宽度零）；错误三元组收成 `promptHubFailure` 单源（`api.ts:159`、`polish-action.tsx:110,115`） |
| 4 | 7.4 F-2 对齐 shared 契约 | **已做** | `settings/switches.ts:32` 改 `Pick<SettingsScopeFace<ConfigValues>, 'getSnapshot'>`，自造快照契约已删 |
| 5 | 8.1 F-5 / F-6 | **已做** | `positionOf`/`BADGE_HEIGHT` 导出 + 5 例（放下、翻转、恰好边界、双端夹取、层级）；面板 `prompt-hub-panel.tsx:352`、润色面板 `polish-action.tsx:395` 均挂 `data-prompt-hub-surface` |
| 6 | 8.2 F-3/F-4/F-5/F-7 | **已做** | F-3 改接真实 `createClientShares()`（断言词库刷新 + 1 次 POST + 零 polish，有鉴别力）；F-4 `#e8a33d`；F-5 `PLUGIN_SURFACE_LAYER=995 > 990`；F-7 `void capture.save(state).catch(...)` |

## 实现者三个 CONCERNS 的裁决

1. **`GET /providers` 扩了路由面？** → **design 自身不一致，实现是对的，控制器补 design 一行即可**。design.md:430-434 的五条端点表没有它，但 design.md:518 明写「provider 显示名取 host 侧 `listConfigurableProviders().displayName`（**经本包路由透出**）」，且 tasks.md:286 与本票要求同一句；不新增端点则该句无法兑现（设置卡只能自建命名表）。实现形态也合规：路径走 `PROTOCOL` 常量、枚举经组合根惰性注入、未装 llm 回 `{providers: []}`。**不需要换实现**，需要 design 补端点表一行 + File Structure 补 `routes/providers.ts`。
2. **`panel-state` 扩到 `open/filter/form/entries/degraded`？** → **`form` 是 design 明许的，`entries`/`degraded` 属未同步的越界，判「正当集成需要 + design 补一句」**。design.md:475 原文就写「内部状态（搜索词、选中标签、**编辑中的条目**）由 `panel-state.ts` 持有」，所以 `form` 正当；但 design.md:160 的「panel-state.ts # 面板开合/筛选状态的极小订阅（非缓存层）」没有词库快照，实现就地改写了模块头「不存条目」的注释而 design 未改。**不判与单一真源冲突**：词库仍只有 host store 一份权威，client 侧只有这一份快照，降级标记与条目同响应同源，反而消除了「面板 props / 按钮 shares 两份」的分裂；但 design 需补「panel-state 亦持词库快照与降级标记」一句，否则属静默替换设计（S3）。
3. **删除失败无表单内反馈位？** → **是，需求落空半条，且比「无反馈」更硬的是「删成功后表单停在已删条目」**（I1）。需求 4.4 只要求确认+移除，但边界上下文（requirements.md:11）要求「写入与调用失败一律降级为可读态」，`deleteEntry`（`client/index.ts:274-281`）把 API 失败与异常两条都吞掉，表单侧 `onDelete` 无返回通道也无任何提示位；同时 `onDelete` 后不 `state.setForm(null)`，表单继续持有一个已不存在的目标。**判：需整改**（最小形态：`onDelete` 返回结果或让装配面在成功后关表单；失败给出 `entry-form-save-error` 同款提示位）。

## Findings

- **C1（Critical，阻断）｜草稿读面在装配里是死参数：润色、覆盖确认、换行分隔在真机落空**
  `src/client/index.ts:284` `const readDraft = (): string => ''`，同实例喂给两个按钮（`:296`、`:301`）。
  design.md:245 明写 `Pol->>Pol: read draft via useInput`，design.md:486 把 `useInput` 列为槽位标准 props；宿主契约 `SessionStandardProps.useInput: SnapshotSelectorHook<InputState>`、`InputState.draft`（`packages/client/ui-conversation/src/client/contract/input.ts:306-308`）确实可达。
  后果（全部由现状代码直读）：① `polish-action.tsx:332` 取到 `''` → 永远 `empty-draft`（需求 6.1/6.3 不可达，「润色」这半个特性在真机不可用）；② `prompt-hub-panel.tsx:443` 取到 `''` → 「草稿非空先确认」永不触发，非空草稿点「覆盖」直接整段替换（需求 3.3 不可达）；③ `prompt-hub-panel.tsx:427-428` 取到 `''` → 追加载荷永不带前置换行（需求 3.1「以换行分隔」不满足）；插入位置由宿主 `insertText` 决定（落在捕获选区而非草稿末尾，属 3.1 的既存偏差，不归本票），仅当两次 `insertText` 都被拒时才回落 `setDraft('' + payload)` 吃掉草稿（罕见路径）。
  加重情节：本票同一 diff 删掉了 `client/index.ts` 旧头「Vertically wiring the listing, **the draft read face** and the provider enumeration belongs to the integration assembly」——即这张票自认的第三项集成工作被删去承诺而非完成；tasks.md 全篇（含 9.2/9.3/10.1）再无第二处承载点。`apply` 层对此零断言（`tests/client/index.spec.ts` 8 例无一条涉及草稿读面）。
  整改（可执行）：两个槽位组件在 `seat` 上消费 `useInput(s => s.draft)` 作为 `readDraft`（或由 `apply` 侧经 slot 组件桥接），并补一条「向输入机写入草稿后，润色读到同一文本、非空草稿的覆盖先要确认」的用例；若控制器判定该项不属于 9.1，则必须**先**新建承载票并保留注释指针，不能在无主状态下通过。

- **I1（Important）｜删除路径：成功后表单停在已删条目，失败时零反馈**
  `prompt-hub-panel.tsx:541-542` 的 `onDelete: (entry) => { void deleteEntry(entry) }` 不关表单，`client/index.ts:274-281` 的 `deleteEntry` 成功后只 `refresh()`、不清 `panel-state.form`，失败/异常两条都静默。现象：编辑 A → 删除 → 表单仍显示 A，再点保存对已删 id 发 PATCH → 用户看到「未知错误」。`entry-form.tsx:246-250` 的 `confirmDelete` 也只回调、不复位。无任何删除用例（面板 spec 里 `deleteEntry={async () => {}}` 只用于他例）。
  整改：`onDelete` 走 Promise 结果并在成功后 `state.setForm(null)`；失败复用 `entry-form-save-error` 位显示可读键；各补一例。

- **I2（Important）｜中止的「触发源」零覆盖，删掉 `controller.abort()` 仍全绿**
  `route-face.ts:202-211` 的 `res.once('close', …)` / `!res.writableEnded` / `controller.abort()` 在测试里从不执行：`tests/routes/polish.spec.ts:67` 的响应桩只有 `{writeHead, end}`，`events.once?.(…)` 直接跳空（实现自述的「能力探测跳过」），全仓 `rg "'close'" tests` 仅命中 polish 模型侧无关断言。承接项 1 只证明了「signal 被塞进入参」，未证明「客户端断开 → abort」。另：本文件新增的零调用断言无正控（该 spec 里 `logError` 从未被期望调用过一次），鉴别力偏弱（S7）。
  整改：给响应桩加最小事件面（`once/removeListener` 记录 + 手动 `emit('close')`），断「未写完时 close → dispatch 收到的 signal.aborted === true」「已 `writableEnded` 时不 abort」各一例。

- **I3（Important）｜`key` 隔离「有用例」但不钉 `key`**
  票面要求 `key={entry?.id ?? 'new'}` 隔离 `entry` 变更，用例名同名（`prompt-hub-panel.spec.tsx`「切到另一条时不残留上一条的输入」），但流程是 **A → cancel（`form=null`，EntryForm 卸载）→ 编辑 B（重新挂载）**：删掉 `key` 后该例仍绿，`key` 的唯一作用域（form 在同一次挂载内 A→B）没有任何路径覆盖。属「声称被钉住、实际不红」。
  整改：用例直接 `state.setForm({entry: b})`（不经 cancel）断言标题换成 B；或用例注释降级为「卸载/重挂不残留」，票面 `key` 只由代码保证。

- **I4（Important）｜装配面的新增注册在 `apply` 层零断言，且存在两条剪藏注册路径**
  `tests/client/index.spec.ts`（8 例，本票未改）只覆盖两个 `input.left` 槽的开关挂摘与设置卡；`apply` 里新增的四件事——剪藏挂载（`client/index.ts:423-440`）、`ClipToast` 渲染面、首屏 `refresh()`、卡的 `loadProviders` 注入——**一条断言都没有**。反过来 `registerClipAction`（`clip-action.ts:328`，带 `ctx.effect` 的正规注册面）有用例（`clip-action.spec.ts:295`）却**没有生产调用方**，生产走的是 `apply` 内联另一条等价路径：被测的不是在跑的那条。
  整改：给 `apply` 补 2–3 条（剪藏 mount 被调、提示 host 带插件面标记、卡拿到非空枚举），并二选一：让生产改调 `registerClipAction`，或删掉该导出及其用例。

- **I5（Important，设计一致性）｜客户端取消不中止请求（design.md:258 未落地）**
  design.md:258「请求带 `AbortSignal`，取消/卸载时中止」；实现 `PolishCall = (text: string) => Promise<…>`（`polish-action.tsx:90`）、`api.polish(text)`（`api.ts:290`）均无 signal 位，取消只丢结果（需求 6.6 的可观察面满足，但 design 强制路径未实现）。tasks.md:344 只把「signal 传导到 `polish()`」归了 9.1，客户端侧自此无主。
  整改：`api.polish(text, signal)` + 取消/卸载时 `controller.abort()`（服务端已有 close 兜底），或由控制器在 design 里显式改成「取消只丢结果」。

- **S1（Suggestion）｜`refresh()` 把一切取数失败折叠成引导态**
  `client/index.ts:246-252`：`!listed.ok` 或抛错 → `setEntries([], null)`，面板显示「还没有提示词」。与 6.7 ② 同类的「空词库伪装」，只是从解码层挪到了装配层；`PromptHubDegrade` 没有「取数失败」这一种 reason。建议给一个可读提示位或扩 reason，至少注释写明取舍。

- **S2（Suggestion）｜部分行被丢仍静默，且已被用例钉成「故意」**
  `api.ts:224` 只拦「非空但全丢」；`api.spec.ts` 新增「部分行非法时仍成功」把静默丢行固定下来。行为可辩护（单行坏不该整份失败），但没有任何降级信号，与「不伪造数据」仍有一线张力；建议注释里写明「行级丢弃是防御性容错」，别让后继票读成覆盖完整。

- **S3（Suggestion）｜`panel-state` 的注释与 design、用例标题三处不同步**
  `panel-state.ts` 模块头「不存条目」已就地改写，但 design.md:160/475 未同步（CONCERNS ② 裁决）；`panel-state.spec.ts` 用例标题仍是「快照只有开合与筛选两项」，断言已换成 `toMatchObject({...form, entries})`——标题与断言相悖。建议同批改标题与 design 一句。

- **S4（Suggestion）｜`createClipNoticeRenderer(t)` 的 `t` 是死参**
  `client/index.ts:315-348`：函数体从不使用 `t`，JSDoc 自认「这里只用于兜底类型」。删参或真用（提示文案若需兜底就该用它）。

- **S5（Suggestion）｜CSS 注释错位**
  `prompt-hub-panel.module.css` 在 `/* 单行条目：标题在上、动作在下… */` 与 `.item` 之间插入了 `.toolbar`，该注释现在描述的是工具条而非条目。

- **S6（Suggestion/FYI）｜provider 选项类型有两份**
  卡侧 `PromptHubProviderOption`（`prompt-hub-settings-card.tsx:55-58`）与协议侧 `ProviderOption`（`protocol.ts:370-377`）结构相同、各自声明；`register.ts` 靠结构相容跨界，改一侧会静默漂移。建议卡侧改 import 协议 DTO。

- **S7（Suggestion）｜`fmt RC=0` 无落盘证据；`logError` 零调用断言缺正控**
  `impl-9.1.md:36` 声称 `pnpm fmt` `RC=0`，task-back 无对应日志（9.3 会跑全门禁，不阻断）；`polish.spec.ts` 的 `expect(logError).not.toHaveBeenCalled()` 在该文件内没有「该被调用一次」的对照例，读者无法自证 spy 活着。

- **S8（FYI，控制器需改票面）｜票面的字面验收命令不可满足**
  票面写 `rg -n "conversation.input.left" … 命中两处注册`，实际 4 命中全是注释；真实注册用共享常量 `CONVERSATION_INPUT_LEFT_SLOT`（`R-1-CL-SLOT-1` 零字面量纪律），等价命令恰 2 命中且都在 `slots.inject(...)` 内。**实现正确，票面措辞该改**（改为 `rg "slots.inject\(CONVERSATION_INPUT_LEFT_SLOT"` 命中两处），否则后续复核会反复把它读成未达标。

- **FYI｜无关重构抽查**：`git diff` 29 文件全部围绕本票六面（host 装配 / providers / protocol / 五处 client 面板 / 设置注册 / 对应 spec），未见顺手夹带的对外重构；`panel-state`/`api` 的注释改写属必要同步（S3 要求再同步 design）。

## REMEDIATION

1. **C1（必须）**：把真实草稿读面接上——两个槽位组件消费 `useInput(s => s.draft)` 作为 `readDraft`；补一条「草稿写入后润色读到同一文本、覆盖先要确认」的行为用例；若控制器判定不属 9.1，则新建承载票并在 `client/index.ts` 注释与 tasks.md 同时留指针后再谈通过。
2. **I1（必须）**：删除成功后关表单（`state.setForm(null)`）、失败经 `EntrySaveResult` 同款错误键反馈；补成功/失败各一例。
3. **I2（必须）**：给响应桩补最小事件面，钉住「close 未写完 → abort」与「writableEnded 后不 abort」两例；顺带给该 spec 一条 `logError` 被调用的正控。
4. **I3（必须）**：用例改成不经 cancel 的 `setForm({entry: b})` 路径，或在票面把 `key` 降级为「代码保证」。
5. **I4（建议同批）**：`apply` 层补剪藏/枚举/首屏刷新断言；二选一统一剪藏注册路径。
6. **I5**：控制器裁决——补客户端 abort，或改 design 258 的措辞。
7. **S1–S8 + 三个 CONCERNS 的 design 补丁**（providers 端点表一行、`routes/providers.ts` 文件清单、`panel-state` 持快照一句、票面验收命令措辞、`panel-state.spec` 标题）由控制器在 10.1 之前一并落地。

## 一句话总结

六面里的 host 装配、`/providers` 枚举、设置卡接线、`ClipToast` 挂载、`EntryForm` 挂到面板都是真的且证据自洽；但装配把草稿读面留成 `() => ''` 并删掉那句「归集成装配」的承诺，使需求 6.1/6.3 与 3.3 在真机不可达、3.1 的换行分隔落空，另有删除路径状态残留与三处「声称钉住、实际不红」的证据缺口——**REJECTED**，按上述 1–5 整改后可转 APPROVED。
