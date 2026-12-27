---
VERDICT: APPROVED
TASK: 3.3
---

## Review Verdict

评审对象：工作区未提交的 9 个文件（`git status --porcelain` 只含本包 9 项 + 未跟踪的 `impl-T03.3.md`）。
评审期间父控制器提交了 3.2（HEAD → `90ebf88`），本包改动未被波及，diff 基线无变化。

**机械结果（自跑）**

- `rg -n "INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps" …/src/client/components/settings/` → **退出码 1**
- `rg -n 'cardTitle|cardDescription' …/src` → **退出码 1**
- 占位标记 / 密钥探针（改动面 7 个文件）→ 均 **退出码 1**
- 边界：9 个改动文件全部落在 `_Boundary` 五处 + 授权的两处例外内，无越界
- RED：`impl-T03.3.log:1-25` 落盘 RC=1 / 16 failed / 262 passed，失败原因是 `KEY` / `SETTINGS_DEFAULTS` 未导出 + 旧卡仍解构 `draft`，与验收标准相关

**命门 A — wrapper scope 整层删除（核过，无残余）**

- 交付形态：`settings-card.tsx:264` `scope={subsessionSettings}`，右值即注册点注入的原始 scope（`register-settings-card.ts:85` `binder.get<SubsessionSettings>(NS)`），不是包装物。
- 卡内零写穿透：`rg -n 'scope\.(set|unset|mutate|write)\('` 于卡文件只剩 `:48` `import { parseNumberInput } from './draft.ts'` 与 `:12` 一段说明旧包装已删的注释；`draft|setDraft|current|buildOps|titleKey|descriptionKey|useSyncExternalStore|useMemo` 同文件零命中。

**命门 B — 数字「原始文本」中间态留在卡内（四条全中）**

- 两个数值字段各有本地缓冲：`:147` `useState<string>(String(value.cacheMaxEntries))`、`:148` 同理 `cacheTtlDays`。
- 回灌：`:149-151` / `:152-154` 两个 `useEffect` 按 `value.<field>` 重设原文（测试 ⑨ 钉死：推送 42 后输入框从 `999` 变为 `42`，且零 `set`）。
- 非法：`:205-206` / `:225-226` `status={issue === undefined ? statusOf(field) : 'error'}`、`statusText={issue ?? rowStatusTextOf(...)}` —— 本地提示优先且不 `commit`（测试 ⑦ 覆盖 `''` / `'-1'` / `'1.5'` 三值 + `setCalls` 为空）。
- 合法：`:214-216` / `:234-236` `onBlur` 时 `commit('cacheMaxEntries', Number(maxText))`，写回 `number`（测试 ⑧ / ⑧b 断言 `typeof === 'number'`）。回车未接，见 F1。

**命门 C — `draft.ts` 收缩不丢判据**

- `parseCount` 逐字保留（`:16-22`），`0` 合法（`raw >= 0`，数值与字符串两条分支同判）；`countIssue` → `parseNumberInput`（`:34-36`），判据与 `invalidMessage` 文案键（`KEY.cacheMaxEntriesInvalid` / `cacheTtlDaysInvalid`）一并保留。
- `diffOps` / `toDraft` / `DRAFT_DEFAULTS` / `SubsessionSettingsDraft` / `DraftMessages` 已删净（`rg 'DraftMessages|SubsessionSettingsDraft|countIssue'` 只剩 `draft.ts:9` 一句「沿用原 `countIssue`」的血缘说明）。文件头已改写为「数字输入解析」。

**命门 D — 默认值纪律**

- `DEFAULT_FLAGS` 保留（`defaults.ts:26`）；`DEFAULT_CACHE_MAX_ENTRIES` / `DEFAULT_CACHE_TTL_DAYS` 两别名删除，缓存数值直连 `src/shared/protocol.ts` 的 `CACHE_DEFAULTS`（`:48-49`）。
- `SETTINGS_DEFAULTS`（`:45-50`）**不是第三份真源**：四个值全部是 `DEFAULT_FLAGS.x` / `CACHE_DEFAULTS.x` 引用，零字面量；且壳的 `initialDraft: T` 要求完整值（`settings-card-shell.tsx:106`、`:226` `snapshot.value ?? initialDraft`），本包两个真源无法单独满足，故该组合入口必要（理由与待办见 F2）。
- 行为侧 `Partial<>` **未削弱 fail-open**：`:107-119` 只有类型行变化，运行时判据逐行保持 —— `s === undefined || s.status !== 'ready'` → `{...DEFAULT_FLAGS}`，`s.value ?? {}`，两个键各 `?? DEFAULT_FLAGS.x`。改前 `SubsessionSettings` 四字段全可选，改后为 `Partial<>`，语义等价。

**命门 E — 第六处例外**

`tests/client/client-index.spec.ts` 的 diff 只有一处断言 + 一行 import + 注释：`toEqual` 未降级、未顺手改别的断言、语义改写为 `{ ...SHELL_TEXT_ZH, ...zh }` / `..._EN` 的通用层垫底形态，与被测行为同义。授权范围内。

**其余逐条**

1. render prop 面：children 只解构 `{ value, commit, statusOf, disabled }`（`:267`），`SettingsBodyProps` 同四面；`commitPath` / `commitOps` 按模板 A / H「按本包是否有非单段字段取用」不取用（四字段全单段标量）——仍在 6 字段面之内，未多解构。`:89` 一带的 `useSyncExternalStore` 已删。
2. 四行全接状态：`:170` / `:186` 经 `row()` 展开，`:205` / `:225` 显式三态；非法数字路径用本地提示覆盖，仍算接了状态（需求 5.4）。
3. 文案：`KEY` 常量对象 14 键 + `SubsessionCardKey = (typeof KEY)[keyof typeof KEY]`（`:62`、`:69`）；`CARD_ZH` / `CARD_EN` 均 `satisfies Record<SubsessionCardKey, string>`（`:113`、`:181`）；`XXX_KEYS` 数组形态已无；壳 chrome 键与保存/放弃类历史键零命中；`ctx.locale.register` 零命中，`registerPluginLocale` 已换（`client/index.ts:86-89`，`NOOP` + `ctx.effect` 形态与已批的 2.1 / 2.2 / 2.3 / 3.1 / 3.2 一致）。
4. 分层后类型保护仍在：卡层两段由 `satisfies` 直接锁；用量层两段虽未加 `satisfies`，但 `zh = {...USAGE_ZH, ...CARD_ZH}` 与 `SubsessionKey = keyof typeof zh`（`:190`）→ 任一侧键名拼错都会让 `en: Record<SubsessionKey, string>`（`:198`）缺键并在 `tsc` 报错；键序由 `locales.spec.ts` 的 L1 / L2 锁死（全绿）。未失去保护。
5. `pageTitle` 核实：`git show HEAD:…/i18n/index.ts` → `:66 'settings.pageTitle'`、`:67 'settings.cardDescription'`，**无 `cardTitle`**。实现者所述属实（F3）。
6. 测试：⑦ 非法不 `commit` + 行内提示、⑧ / ⑧b 合法 `commit(field, number)`、② / ②b 同值不发写、④ / ⑤ 行内 `saved` / `error` 两态、⑨ 外部改写回灌、⑥ 写飞期间 `disabled`、⑬ `Object.values(KEY)` 键集断言；Save / Discard / 未保存 / revision 围栏整块用例已随迁移删除（③ 反向断言按钮不存在）。`makeScope` 带 `setCalls` / `push`，无 `mutate`（本包全单段，模板 F 不要求）。

## 发现

**F1（CONCERNS · 需求与 design 冲突，需父控制器裁决）· 回车未接**
位置：`src/client/components/settings/settings-card.tsx:94-105`（`NumberInputControl` 只有 `onChange` / `onBlur`，无 `onKeyDown`）。
问题：需求 7.6 写「提交时机为该输入框失焦**或**按下回车」，而 design「特殊点 6」的规范代码块只给 `onBlur`；实现照 design 做。
后果：在输入框内按回车不提交（原生 number input 无 form 可提交、也不触发 blur），要再点一下别处才写回。值不丢（缓冲保留），但需求字面未闭合。
补救：二选一 —— ① 加 `onKeyDown`（Enter → 合法即 `commit`，非法不出写）并补一条测试，约 3 行；② 判定 design 已覆盖需求、把口径结论登记到 3.4 收口记录。本评审不据此拒绝（design 是 HOW 的批准件，且 ticket 命门 B 的「失焦/回车」以失焦满足）。

**F2（CONCERNS · 需备案）· `SETTINGS_DEFAULTS` 是新造常量**
位置：`src/client/components/settings/defaults.ts:45-50`。
问题：需求 4.3 末句「不得为迁移新造别名常量或就地写默认值字面量」。该常量是新造的，但**不是别名**（无单一既有常量可指，本包真源分居 `DEFAULT_FLAGS` 与 `CACHE_DEFAULTS`）、也**不含字面量**；壳要完整 `T`，不组合就只能就地写对象字面量（更差）。
后果：不构成第三份真源，无锁步风险；但「新造常量」与需求 4.3 字面有张力，不备案会在 5.1 / 5.2 收口时被当成违规。
补救：按 tasks.md 已有机制（「实测差异」第 2 条的先例）在 3.4 或收口记录里加一条备案。代码不动。

**F3（CONCERNS · spec 记载偏差）· 旧键名是 `pageTitle`，不是 `cardTitle`**
位置：需求 3.5 与 design `:409` 均写 `settings.cardTitle`。
实测（`git show HEAD`）：`:66 'settings.pageTitle'`、`:67 'settings.cardDescription'`。
后果：不影响本任务判据（改名到 `settings.title` / `settings.description` 是对的，`cardTitle|cardDescription` 零命中亦已达成），但 spec 字面错误会误导 4.2 / 收口复跑。
补救：父控制器补文档（tasks.md「实测差异」追加一条，或需求 3.5 加注）。不判 REJECTED。

**F4（Suggestion）· 「`0` 合法」这条判据没有测试钉死**
位置：`tests/client/components/settings/settings-card.spec.tsx:210-232`。
问题：⑦ 只覆盖 `''` / `-1` / `1.5`，⑧ / ⑧b / ⑨ 用 `1000` / `14` / `999`；全文无 `queryByRole('alert')` 的否定断言。
后果：若日后把 `next >= 0` 写成 `next > 0`，默认 `cacheTtlDays: 0` 行会立刻报错，但**没有任何用例会红**。
补救：⑧ 里加一组 `'0'` → `commit('cacheTtlDays', 0)`（或默认态断言无 alert）。

**F5（Suggestion）· 两处判断的前提读起来互相拆台**
位置：`defaults.ts:16-17` 注释「行为入口…仍需对『宿主只回显已写入键』保持 fail-open」 vs `defaults.ts:13-15` 的收必填判据（② schema 挂了 `.default(...)` ⇒ 值完整）。
后果：若「宿主只回显已写入键」为真，卡内 `String(value.cacheMaxEntries)` 会渲染 `undefined` 并落到非法提示。当前实现按判据 ② 正确（四字段 schema 均有 `.default(...)`），行为侧 `Partial<>` 只是把既有 `??` 兜底如实标注，不构成缺陷；但注释口径让人以为两处前提冲突。
补救：3.4 统一措辞（「schema 默认值使快照值为完整形状；`Partial<>` 仅作为行为侧对宿主裁剪的冗余防御」）。

**F6（FYI）**
- `src/client/components/settings/register-settings-card.ts:17` 注释「卡本体（`settings-card.tsx`）保持零改动」已被本次迁移打破（该句本意是「注册点不改卡 props 名」，但字面已失真）。
- `src/client/index.ts:145` 仍是 `binder.get<SubsessionSettings>(NS).subscribe(sync)`，与 `:109` 的 `Partial<>` 不一致；`subscribe` 不吃 value，纯类型观感问题。

**F7（范围判断 · 不改）· `src/behaviors/config.ts:47` 的旧行号注释**
结论：**不在 3.3 的 `_Boundary` 内**（五处文件面 = `src/client/components/settings/`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/components/settings/`；两处例外是 `tests/client/client-index.spec.ts` 与 `tests/client/i18n/locales.spec.ts`，均不含它），也**不在 1.3 的独占面**（1.3 只覆盖 cost-panel / open-in-editor / session-notification 三包的 `src/behaviors/config.ts`）。故 3.3 保留未改是正确的，不应据此扣分。
漂移确认：`:47` 引用 `settings-card.tsx:108-110`，现该行区间是 `rowStatusTextOf` 的文档与函数首行，数字校验已移到 `NumberInputControl`（`:78-106`）+ `parseNumberInput`（`draft.ts:34`）；注释的语义主张（客户端与 `z.natural()` 同判）仍成立，只有行号失效。
处置建议：3.4 的票面只授权「三包复跑 typecheck/test/四符号 + 全仓 typecheck + lint/fmt」，未授权改本包 `src/behaviors/config.ts`。请父控制器择一：① 在 3.4 显式追加一条「注释口径」授权（仅注释、不加文件面）；② 推迟到 5.x 收口时统一登记。不改不阻塞任何门禁（四符号 `rg` 只扫 `src/client/components/settings/`，该注释不在判据面）。
