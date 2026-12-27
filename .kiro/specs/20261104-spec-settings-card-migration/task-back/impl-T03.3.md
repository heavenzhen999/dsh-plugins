---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-T03.3.log
---

## 变更摘要

1. **wrapper scope 甄别结论（删前必做）**：`rg -n 'shellScope|toDraft'` 命中仅 `settings-card.tsx:35/102/117/144` 与 `draft.ts:40/87`——`shellScope` 声明与唯一使用点同在该文件（`useMemo` → `scope=`），`toDraft` 的另一处调用在 `diffOps` 内部；`rg -n 'settings-card\.tsx'` 的另三处是注释（`behaviors/config.ts:47`、`register-settings-card.ts:17`、测试）与注册点 import（`register-settings-card.ts:39`，取 `SettingsCard` 组件，不取 scope 面）。**结论：无其他用途**，整层（`:89` 订阅 + `:102`–`:127` 包装 + `:144` 传壳）删除无残余。
2. 卡 `settings-card.tsx` 重写为实时写入面：只解构 `{ value, commit, statusOf, disabled }`；删 `useSyncExternalStore`、`SettingsScopeLike`、`SettingsScopeSnapshotFace`、`useMemo`、`buildOps`、`titleKey` / `descriptionKey`；四行逐行接 `status` / `statusText`，首末行 `first` / `last`。
3. **`toDraft` 的适配移到卡内**：两个数值行各自 `useState<string>(String(value.<field>))` 本地文本缓冲 + `useEffect` 按 `value.<field>` 回灌（外部改写不留在过期文本上）；`parseNumberInput(rawText, t(KEY.xInvalid))` 判非法——非法时 `status='error'` 且 `statusText` 用本地提示覆盖、失焦不 `commit`；合法时失焦 `commit(field, Number(rawText))`（写回 `number`，非字符串）。合法行仍走 `statusOf`（需求 5.4）。
4. `draft.ts` 收缩为 `parseNumberInput`（保留原 `countIssue` 的判据与非负整数口径，含 `0` 合法），删 `diffOps` / `toDraft` / `DRAFT_DEFAULTS` / `SubsessionSettingsDraft` / `DraftMessages`；文件头改写为「数字输入解析」，`:4` 的 `buildOps` 旧词随之消失。
5. `defaults.ts`：删 `DEFAULT_CACHE_MAX_ENTRIES` / `DEFAULT_CACHE_TTL_DAYS` 别名，缓存数值直连 `src/shared/protocol.ts` 的 `CACHE_DEFAULTS`；`DEFAULT_FLAGS` 保留（自身即唯一真源）；四字段按三条判据收必填，新增 `SETTINGS_DEFAULTS`（两真源组合、零新增字面量）作为 `initialDraft` 唯一入口。行为侧（`client/index.ts` 座位 sync）改按 `Partial<SubsessionSettings>` 读，`DEFAULT_FLAGS` fail-open 语义不变。
6. 文案：`i18n/index.ts` 改 `KEY` 常量对象（14 键）+ `SubsessionCardKey`，`CARD_ZH/CARD_EN` 用 `[KEY.x]` 且 `satisfies Record<SubsessionCardKey, string>`；用量视图层（28 键）单列 `USAGE_ZH/EN` 后合并导出 `zh`/`en`（键序两边逐字一致）；`settings.pageTitle`→`settings.title`、`settings.cardDescription`→`settings.description`（实测旧名是 `pageTitle` 而非 spec 字面的 `cardTitle`）；删 9 个壳 chrome / 保存类历史键。
7. 注册点：`src/client/index.ts` 改 `registerPluginLocale`（`NOOP` + `ctx.effect` 形态，注释口径同批改）；`i18n/index.ts` 的 `locale.register` 注释同批改写。
8. **边界例外一处（实测新发现，需在 tasks.md 登记）**：`tests/client/client-index.spec.ts:171` 硬断言 `locale.register` 收到的 dicts **逐字等于** `{ zh, en }`。换 `registerPluginLocale` 后实际传入 `{ ...SHELL_TEXT, ...本包字典 }`，该断言必红。它与 tasks.md「2.1 的第六处例外」是同一类，但已被 `rg -ln 'localeCalls'` 的探针漏掉（本包变量名是 `localeRegisterCalls`）。动作与第六处例外逐字同一类：断言语义同步为通用层垫底的形态，不改被测行为、不降级匹配器。
9. 第七处例外 `tests/client/i18n/locales.spec.ts`：`KEY_SET` 删 9 个已迁往通用层的 chrome / 保存类键（留注释「已由通用层自持」）、两处旧键改名、键数 51→42；L5 移出 chrome 键取值断言、补 `settings.title` / `settings.description` 覆盖位断言；`toEqual` / `toHaveLength` 一律保留，无降级、无删无关断言。
10. 用例 `tests/client/components/settings/settings-card.spec.tsx` 按模板 F 重写：`makeScope(initial, onSet)` 带 `setCalls` + `push`；补「非法数字不 commit 且行内提示」「合法数字 `commit(field, number)`」「同值不发写（零交互 / 同值快照推送）」「行内 `saved` / `error` 两态」「外部改写回灌」「写飞期间 disabled」；删 Save / Discard / 未保存 / revision 围栏整块用例。另删 CSS 中已无用的 `.rowHint`（行内提示改由共享 `SettingRow` 的 `statusText` 渲染）。

## 证据明细

- RED：先改测试、未动实现时首次跑 **RC=1，16 failed / 262 passed**，失败原因正确——`KEY` / `SETTINGS_DEFAULTS` 尚未导出（`TypeError: Cannot read properties of undefined (reading 'cacheMaxEntries')`），旧卡仍在解构 `draft` / 传 `buildOps` / 渲染 Save + Discard。落盘见 `impl-T03.3.log`。
- 未跑 `pnpm check:all`、未 `git add` / `commit`；未触碰批 B 另两包（`git status --porcelain` 只含本包 9 个文件）。
- 遗留（不在本任务文件面，只登记不改）：`src/behaviors/config.ts:47` 的注释引用 `src/client/components/settings/settings-card.tsx:108-110`（该行号区间是旧数字输入校验的位置），行号已漂移到卡内 `NumberInputControl` + `parseNumberInput`；该文件不属本任务五处文件面，故未改，建议 3.4 收口时一并改口径。

## 评审整改（R1 · CONCERN ①：Enter 提交，需求 7.6）

- **整改动作**：两个数值输入框补 Enter 提交，且提交逻辑只有**一份**——卡体内抽局部函数
  `submitCount(field, raw, issue)`（`issue !== undefined` 即返回，不 `commit`；合法才
  `commit(field, Number(raw))`），`onBlur` 与 `onKeyDown` **都调它**；`onKeyDown` 由
  `submitOnEnter(field, raw, issue)` 产出，只认 `event.key === 'Enter'`，其余键原样放行
  （不拦 Tab / 方向键 / 快捷键）。`NumberInputControl` 因此新增一个 `onKeyDown` 透传 prop。
- **未做的事**（按裁决）：提交后不主动 `blur()`（输入框保持焦点、原文与展示一致；重复提交同一值
  由壳的同值判据短路）；未引入任何额外 state 或防重入机制。
- **新增用例 2 条**（`tests/client/components/settings/settings-card.spec.tsx`）：
  - ⑧c「按下 Enter = 与失焦同一条提交路径」：`change '1000'` + `keyDown Enter` →
    `setCalls === [{ field: 'cacheMaxEntries', value: 1000 }]` 且 `typeof value === 'number'`；
  - ⑧d「非法值时按 Enter 不 commit 且行内显示本地提示」：`change '1.5'` + `keyDown Enter` →
    `setCalls === []`、`role="alert"` 文案为 `zh[KEY.cacheTtlDaysInvalid]`。
- **TDD**：先补两用例，未接 Enter 时 **RC=1 / 1 failed（⑧c）280 passed**，失败原因正确
  （⑧c 实收 `[]`——Enter 无通路；⑧d 此时通过，因「非法不写」本就成立，它守住的是 Enter 不绕过判据）。
  抽 `submitCount` 后 **RC=0 / 24 files · 281 tests 全绿**。落盘见 `impl-T03.3.log`。
- **附检复跑**：`typecheck` RC=0（`error TS` 计数 0）；`oxlint --deny-warnings` RC=0；
  四符号 `rg` 与 `cardTitle|cardDescription`
  `rg` 仍均退出码 1。
- **仅记录（不改代码，按裁决）**：CONCERN ②`SETTINGS_DEFAULTS` 合规判定已由控制器备案；
  CONCERN ③旧键实测为 `pageTitle`，文档由控制器补；F7 `src/behaviors/config.ts:47` 旧行号注释
  留待 3.4 显式授权处理，本次未动。
