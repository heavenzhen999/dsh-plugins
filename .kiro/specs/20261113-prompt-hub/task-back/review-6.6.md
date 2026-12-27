---
TASK: 6.6
VERDICT: APPROVED
REVIEWER: rev-6-6
ROUND: 1（首评）
PROTOCOL: ~/.agents/skills/kiro-review/SKILL.md
---

# 6.6 条目维护表单 — 首评

## 一、范围与证据面

- 票面：`tasks.md:208–216`（新增/编辑三字段、保存禁用与就地提示、标签解析与两档拒绝、`source` 只读、删除二次确认文案）。
- 必核章节：`requirements.md:54–59`（需求 4.1–4.6）、`:68`（需求 5.3）；`design.md:469–479`（PromptHubPanel 职责，含「编辑中的条目由 `panel-state` 持有」）、`:164`（`entry-form.tsx` 落点）、`:304`（`EntryForm` → 文件映射）、`:525–526`（Domain Model 不变量：`title` 可为空、`body` 非空、`tags` ≤10 且去重）、`:581`（`entry-form.spec.tsx` 覆盖面）。
- 限值真源：`src/shared/prompt-entry.ts`（`validateDraft:210`、`normalizeEntry:169`、`normalizeTags:133`、`PromptFieldError:96`）。
- 证据：回执 `task-back/impl-6.6.md`；日志 `impl-6.6-red.log`、`impl-6.6-mut1..3.log`、`impl-6.6.log`。
- 改动面（`git status --porcelain`）：新增 `src/client/components/panels/entry-form.tsx`（315 行）、`entry-form.module.css`（117 行）、`tests/client/components/panels/entry-form.spec.tsx`（417 行 / 18 例）+ `task-back/impl-6.6.md`；修改 `src/client/i18n/index.ts`（6 行）、`src/client/components/panels/prompt-hub-panel.tsx`（+8）、`tests/client/components/panels/prompt-hub-panel.spec.tsx`（+25）。三份 spec 文档零改动。

## 二、机械检查

| 检查 | 结果 |
|---|---|
| Tests | PASS。定向自跑 `vitest run entry-form.spec.tsx + prompt-hub-panel.spec.tsx --maxWorkers=1` → 2 files / 53 passed / RC=0（18+35）；全量读落盘 `impl-6.6.log:30–35`（17 files / 559 passed / RC=0），未重复跑 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（三个新增文件 0 命中） |
| Secrets | CLEAN（无密钥/凭据模式；新增内容为文案键与 JSX） |
| 静态检查 | PASS。自跑 `oxfmt --check`（6 个改动文件，RC=0）、`oxlint --config .oxlintrc.json packages/dsh-prompt-hub`（41 files / 0 warnings / 0 errors，RC=0）；`tsc -b` 读 `impl-6.6.log:42–43`（RC=0），其后代码无改动故不重跑 |
| 裸 `§数字` | CLEAN（`§` 在 4 个落的文件里 0 命中，`describe`/`it` 标题同处复核） |
| 中文字面量 | PASS。`entry-form.tsx` 仅 `:249` 一处 JSX 注释含中文，渲染面全走 `t(KEY.*)`；与既有面板同形态 |
| Boundary | 见核实点 8：两处溢出均有据（i18n 必需 + 承接 6.5 评审） |
| Boundary audit | CLEAN（表单不 import `behaviors/api`、不持条目集、不排序、不生 `id`/时间戳） |
| RED phase | 见核实点 8：16/17 断言级、1 条为用例作者错误（已由评审侧独立变异补证） |

## 三、八项独立核实

### 1. 限值是否真的复用 — PASS（唯一校验入口）

- `entry-form.tsx:35–41` 只从 `../../shared/prompt-entry.ts` 取 `normalizeEntry` / `validateDraft` / 类型；校验面只有 `entryFormIssues:118–122` 一个函数，先取 `normalizeEntry(draft).title` 判空、再拼 `validateDraft(draft)`——`validateDraft` 就是 `normalizeEntry(...).errors`（`prompt-entry.ts:210–212`），是同一次归一的同一实现，不存在第二套判定。
- **限值零重写**：对 `entry-form.tsx` 做 `\b(200|20000|20_000|10|24|40)\b` 检索，唯一命中是 `:6` 的模块注释（复述 `prompt-entry.ts` 的限值说明），代码无任何数值。标签分隔符也没有在组件里重写；`TAG_INPUT_SEPARATOR = ', '`（`:45`）只用于把既有标签串**回显**进输入框，不参与解析。
- **字段错误映射**：`issueKey:97–106` 按 `PromptFieldError.field`/`reason` 映射到 `KEY.formErrorTitleRequired` / `formErrorBodyRequired` / `formErrorTagLimit` / `formErrorTagLength`；`prompt-entry.ts` 的两支 `tags` reason 各对应一键，无遗漏、无兜底分支逃逸。
- 附带一处**唯一真源的实证**：`entry-form.spec.tsx:292–299` 断言 `entryFormIssues` 回的 `limit` 恰为 `PROMPT_TAGS_MAX_COUNT` / `PROMPT_TAG_MAX_LENGTH`，边界值也全部由共享常量构造（`:246`、`:252`、`:263`、`:269`），若有人把 10/24 写死进表单，这条用例会红。

### 2. 标题必填的补丁位置 — 合理，且不与存储层打架

- 事实链：`PromptFieldError` 只有 `body:empty` 与 `tags:too-many|tag-too-long`（`prompt-entry.ts:96–98`）；存储层**允许**空标题（`prompt-entry.ts:163` 注释、`design.md:526` 的 Domain 不变量「`title` 可为空（显示兜底在 UI 层，需求 4.6）」）。需求 4.1 要求「标题或正文为空禁止保存并就地提示」，故这条只能落在表单层。
- 补法正确：`entryFormIssues:118–122` 在 `validateDraft` 之外**只加一条** `{ field: 'title', reason: 'empty' }`，判据读的是 `normalizeEntry` 的**修剪后**标题（`'   '` → 空串即命中，见 `entry-form.spec.tsx:290`），没有在组件里另写「空串」判定；未改 `PromptFieldError` 联合，未动存储层契约。
- 表现形态符合票面：「禁存 + 就地提示」两件都在——`canSave = issues.length === 0`（`:167–168`）驱动 `disabled`（`:272`），问题行以 `role="alert"` 就地渲染（`:255–270`），且 `submit` 在 `!canSave` 时直接 return（`:190`），被绕过的提交也不调 `onSave`（`:190` + 用例 `:199–200`）。
- **6.7 接真实 API 是否被 400 顶掉：不会。** 服务端 `normalizeEntry` 不产生标题错误，请求也不会带上空标题——表单在 `canSave` 为假时根本发不出请求，而通过表单的草稿标题必非空。真正的约束风险在反方向：别处的写入路径（如剪藏，5.1 用选中文本首行预填 ≤40 字符）若写下空标题，服务端**不会**拦，这正是 4.6 显示兜底存在的理由。两套规则不冲突，是「客户端紧、存储层松」的常见分层。

### 3. 标签解析 — 全部成立，含一处口径差异的有据说明

- 双分隔符：`TAG_SEPARATOR = /[\s,，]+/u`（`prompt-entry.ts:40`）覆盖半角逗号、中文逗号与任意空白；用例 `entry-form.spec.tsx:231` 的 `'  alpha, beta  gamma，alpha  '` → `['alpha','beta','gamma']` 一次钉死「逗号/空格/中文逗号 + 去首尾空白」。
- **去重**：`seen` 为 `Set<string>` 精确匹配（`prompt-entry.ts:142–145`），故**大小写敏感**（`Tag` 与 `tag` 视为两个），**保序**取首次出现位置。需求 4.5 只要求「去重」，未要求大小写归一，判定合理；用例 `:284`（`' a,,   ,a , b '` → `['a','b']`）钉住保序与去重。
- 两档拒绝齐备且有断言：11 个 → `too-many` + `KEY.formErrorTagLimit` + 保存禁用 + 直接提交不调回调，退到 10 个即放行（`:240–255`）；25 字符 → `tag-too-long` + `KEY.formErrorTagLength`，退到 24 字符放行（`:257–272`）。两例都验了边界两侧，不是只验拒绝侧。
- **「空标签丢弃」vs 票面「三类拒绝」的口径差异 — 有据**：`normalizeTags` 对空段是 `continue` 丢弃（`prompt-entry.ts:143`），`PromptFieldError` 也无第三种 reason，故「空段不是错误」是共享真源既有语义，不是本票的放松；把它当错误需要新增错误码与文案键，那是对需求 4.5 的加码（4.5 只点名「超 10 个 / 单标签超 24 字符」两类拒绝）。实现者没有留下沉默地带，反而补了显式用例 `:274–285` 声明这一语义。票面 `tasks.md:213` 的「标签超限三类拒绝」按语义读作「标题空 / 正文空 / 标签超限」三**类**拒绝（标签侧含两个 reason），实测覆盖 4 个拒绝 reason，是票面要求的超集。措辞歧义建议在 9.3 收尾时顺手理顺，非本票缺陷。

### 4. 删除与 `source` — PASS

- 二次确认：编辑态才出删除入口（`entry === null || pendingDelete` 时隐藏，`:280`），点击先进确认态（`:285–287`），确认条就地展开（`:293–312`），确认后才调 `onDelete`（`:206–209`）。用例 `:304–316` 断言 `onDelete` 未被调用、`:318–328` 断言确认后恰调一次并拿到当前条目、`:330–340` 断言取消只收起、`:342–345` 断言新建态无入口。
- **文案两要素到场**：`i18n/index.ts` 的 `form.deleteConfirm` 是**同键就地改写**（zh `'删除后不可恢复，也不会进入回收站，确认删除？'`、en `'This cannot be undone and it will not go to the recycle bin. Delete it?'`），无新旧键并存、无新增键（`git diff` 该文件仅 3 处改动，含 1 处注释）。用例 `:311–314` 同时断言渲染文案等于该键、且该键文案含「不可恢复」与「回收站」——断的是文案本身，不是键名。
- **`source` 真只读**：渲染面只有 `<p data-testid="entry-form-source">`（`:250–254`），`sourceTextOf:134–143` 出「时间 · 角色」；用例 `:355` 断言该行内 `input, textarea, select, [contenteditable]` 数为 0，`:357–359` 进一步断言全表可编辑控件恰 3 个且没有控件的 `value` 含采集时间串——比「没有 input」更严。
- **缺角色只显示时间**：`sourceTextOf` 的 role 三分支（user / assistant / null），null 时只返回时间模板；用例 `:362–369` 断言文本等于时间模板且不含任一角色文案。时间占位 `{time}` 由表单显式替换（`:135`），因为 `t` 是一元函数。

### 5. 排序归属 — 分工成立，但 `onSave` 的同步签名是 6.7 的返工点

- `onSaved` 确实带回落库条目：`submit:198–202` 只在 `result.ok` 时 `onSaved?.(result.entry)`，用例 `:398–399` 断言 `onSaved.mock.calls[0][0].updatedAt === SAVED_AT`（时间戳由上层注入，表单不生成）。
- **排序确实不需要表单做**：`src/behaviors/prompt-service.ts:31–33` 明写「内存与磁盘共用一条规范顺序：`updatedAt` 降序，新增即进首位」，`:115–121` 是降序比较实现。表单不持条目集、无排序对象，把 4.2 交给服务层是正确分层——本条**不会**让 6.7/9.1 为排序返工。
- **但返工点在另一处**：`onSave: (draft) => EntrySaveResult`（`:80`）**是同步的**，`EntrySaveResult` 还要求返回完整 `PromptEntry`。6.7 接真实 HTTP 时必须把它改成异步（`Promise<EntrySaveResult>`）并引入 in-flight 禁用，届时本票 2–3 处用例（`:386–400`、`:402–416`、以及 `makeSave` 夹具 `:147–154`）要一起调整。按 Suggestion 计（票面未要求异步形态，design 也未给接口；同步签名在有 in-flight 之前是最小形态，不是错误分解）。**判断**：6.7 需扩签名，属同一 seam 的自然延伸（一个 prop 类型 + 一个 `saving` 态），不需要重写表单结构；9.1 不涉及签名。

### 6. 开合复位 — 通过，且我自做变异证明该用例会转红

- 改动：`prompt-hub-panel.tsx:344–350` 新增「`snapshot.open` 为假时清 `notice` / `pendingOverwrite`」的 effect。`notice` 仅回落路径写入、`pendingOverwrite` 仅展开/确认/取消时写，面板关闭走 `if (!snapshot.open) return null` 而组件不卸载，故两处临时态确会跨开合残留。
- **自做变异（去复位）**：把 `setNotice(null)` / `setPendingOverwrite(null)` 两行删掉，定向跑 `-t '关一次再开'` → `MUTANT_RC=1`，`Tests 1 failed | 34 skipped`，失败信息 `AssertionError: expected <p class="_notice_2189db" …(2)></p> to be null`（残留的正是 `prompt-hub-notice`）；`cmp` 复原后 `RESTORED_RC=0`、`Tests 1 passed`。该用例有区分力，非假绿。
- 复位范围克制：只清这两处，筛选条件不动——用例 `:883` 断言 `state.getSnapshot().filter.query === ''` 后仍成立，`prompt-hub-panel.spec.tsx:512` 那条「重开面板仍显示上次关键词」的既有用例在本轮全量里仍绿（`impl-6.6.log` 559 passed）。

### 7. 偏差④（`panel-state` 未持「编辑中的条目」）— 边界外留待，但**任务图缺承接票**（需控制器裁决）

- design 侧：`design.md:473` 把「搜索词、选中标签、**编辑中的条目**」三项一并划给 `panel-state.ts`；本票 `_Boundary: client/panels/entry-form_`，`panel-state.ts` 不在边界内，票面 `tasks.md:208–213` 也只要表单本身。故**不属本票应做而未做**——形式上是「边界外留待」。
- 但承接票**不存在**：`tasks.md` 全文没有任何票把 `EntryForm` 挂进面板（`grep entry-form|EntryForm|新建` 只命中 6.6 票面本身与 6.4/6.5 的「引导态可新建」文案）。6.7 的边界是 `client/behaviors/api`（票面只写取数与降级），9.1 的票面是「host 装配 routes 与服务；client 注册字典、三处槽位与设置卡」，`_Requirements: 8.7, 9.4`——都不含面板内新建/编辑/删除入口的接线。代码侧也验证了这一点：`EntryForm` 目前**零消费者**（只有 `prompt-service.ts:26` 的注释提到它）。
- 结论：偏差④登记的「待 6.7/9.1 决定」两个候选**都不覆盖**它。建议由控制器二选一并落进 `tasks.md`（不改 spec 文档是本票纪律）：① 9.1 扩票，明确「`PromptHubPanel` 内挂载 `EntryForm`、编辑目标经 `panel-state` 持有、`onSave`/`onDelete` 接到 `behaviors/api`」；② 在 6.7 与 9.1 之间新增一张「面板内条目维护接线」票。**否则需求 4.1–4.4 的用户可观察行为在装配后不可达**，6.6 的表单会成为一个没有入口的组件。

### 8. 门禁与证据 — 基本过硬，一处证据陈述需改述

- **门禁**：`impl-6.6.log:30–35`（17 files / 559 passed / RC=0）、`:36–41`（oxfmt RC=0）、`:42–43`（`tsc -b` RC=0）、`:44–47`（oxlint RC=0）。我另自跑 oxfmt（6 文件 RC=0）与 oxlint（41 files / 0/0），与落盘一致。
- **三次变异独立还原 — 已核**：`mut1/2/3` 各 `MUTANT_RC=1`（分别 3 / 2 / 3 failed）与 `RESTORED_RC=0`；mut1/mut2 的复原段除 `Start at 12:16:13` 与 `12:16:14` 外逐字相同——我一度怀疑是同一次输出复贴，两处时间戳之差证明是两次真实运行（时长巧合相同），**独立还原成立**。
- **RED — 16/17 断言级，第 17 条不是**：`impl-6.6-red.log` 共 17 failed（`Tests 17 failed | 542 passed`），其中 16 条为 `AssertionError: expected null not to be null` / `expected [] to deeply equal [...]`，即实现缺失导致的断言失败；第 17 条是 `ReferenceError: pressKey is not defined`（`impl-6.6-red.log:318–321`，命中用例「关一次再开…」的 `pressKey(mustDialog(), 'Escape')`），属**用例作者错误**，不是断言级。且最终版该用例已改写为 `state.setOpen(false)`（`prompt-hub-panel.spec.tsx:869–874`），说明 RED 期这条从未以正确形态转红。回执 `impl-6.6.md:25` 的「17 条全是断言失败」与日志不符。
- 该缺陷**未构成功能风险**：我用独立变异（核实点 6）在最终形态上把那一条打红，证据链已由评审侧补齐；且实现者把含 `ReferenceError` 的原始日志原样落盘、未做裁剪，属陈述概括失准而非隐瞒。按 Suggestion 要求改述回执（把 `impl-6.6.md:25` 改为「16 条断言级 + 1 条用例作者错误（`pressKey` 未定义，最终版已改写为 `state.setOpen`），复位行为由评审独立变异补证」）。
- **三份 spec 文档零改动**：`git status --porcelain` 中无 `requirements.md` / `design.md` / `tasks.md`（`tasks.md:208` 的复选框仍为 `- [ ]`，留给控制器）。

## 四、发现清单

| # | 级别 | 发现 | 位置 |
|---|---|---|---|
| 1 | Important（**上报，非本票整改**） | 需求 4.1–4.4 的接线无承接票：`EntryForm` 零消费者，design `:473` 的「编辑中的条目由 `panel-state` 持有」无落点；6.7/9.1 票面均不含入口接线 | `tasks.md:208–216`、`:218–225`、9.1 票面 |
| 2 | Suggestion | 回执「RED 17 全断言级」与日志不符：第 17 条为 `ReferenceError: pressKey is not defined`，且该用例 RED 后已改写，RED 溯源无效（已由评审独立变异补证） | `impl-6.6.md:25`、`impl-6.6-red.log:318–321` |
| 3 | Suggestion | `onSave` 同步签名，6.7 接 HTTP 时须扩为 async + in-flight，届时 2–3 处用例与夹具同步调整（排序归属本身无需返工） | `entry-form.tsx:80`、`:147–154`、`:386–416` |
| 4 | Suggestion | 限值的第二份副本在文案里：`form.errorTagLimit` / `form.errorTagLength` 硬写 10 / 24，而表单忽略 `PromptFieldError.limit`；建议后续用 `limit` 插值（键非本票新增） | `i18n/index.ts:184–185`、`:266–267`；`entry-form.tsx:97–106` |
| 5 | Suggestion | `entry` prop 变更不同步（`useState` 只在挂载时初始化）：6.7/9.1 挂载须 `key={entry?.id ?? 'new'}`，否则切换编辑目标会显示上一条 | `entry-form.tsx:153–155` |
| 6 | FYI | `entryFormIssues` 对同一 draft 调 `normalizeEntry` 两次（`validateDraft` 内部一次）；纯函数无副作用，仅多一次 O(n) | `entry-form.tsx:118–122` |
| 7 | FYI | `normalizeEntry.truncated` 未被消费：标题 >200 / 正文 >20000 静默截断且无提示；design 的「超长截断」如此规定，票面不要求提示，非缺陷 | `entry-form.tsx:191–197` |
| 8 | FYI | 需求 4.6 的落点不在本票：面板侧 `displayTitleOf` 消费 `displayTitle`（6.5 已落地），6.6 票面 `_Requirements` 引 4.6 属交叉引用，无缺口 | `prompt-hub-panel.tsx:281`、`:488` |
| 9 | FYI | 边界溢出两处均有据：① `i18n/index.ts` 同键改文案——组件零中文字面量所迫，且 4.4 要求文案补「不进回收站」；② `prompt-hub-panel.tsx` 开合复位——承接 `review-6.5.md:88`（Suggestion 1：`notice`/`pendingOverwrite` 不随关闭复位，建议 9.1 前消化）。两处均在回执 `impl-6.6.md:17–18` 声明，不判违规 | `git diff` 两文件 |

## 五、裁决

**APPROVED**。理由：需求 4.1–4.5、5.3 的可观察行为逐条在位；限值、分隔符、去重、空正文判定全部取自 `src/shared/prompt-entry.ts` 单一真源，表单零数值重写；标题必填的补丁位置正确且不与存储层规则冲突（6.7 不被 400 顶掉）；删除文案两要素到场且是同键就地改写；`source` 只读的断言比「无 input」更严；18 例全为行为级、边界两侧都验、设了变异能转红的哨兵（我另做了一次独立变异）。**无 Critical、无 Important 级代码缺陷**；表内第 1 条是任务图缺口的上报项，不属本票整改范围。

## 六、需控制器动作

1. 裁决偏差④的承接票（发现 1）：9.1 扩票或新增接线票，落进 `tasks.md`（评审不改 spec 文档）。这是**接受 6.6 之后、合并特性之前必须闭合**的一项，否则 4.1–4.4 装配后不可达。
2. 要求实现者按发现 2 改述 `impl-6.6.md:25` 的 RED 描述（无需改代码；可引用本源文件核实点 6/8 的变异与日志行号）。
3. 提交时按 `kiro-heaven-custom` 暂存：三个新增文件 + 三个修改文件 + `task-back/impl-6.6.md` + 本文件 `task-back/review-6.6.md`（`.log` 不跟踪）；`tasks.md:208` 的勾选由控制器在裁决后打。
