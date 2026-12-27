---
VERDICT: APPROVED
TASK: 2.3
---

## Review Verdict

改动面（`git status --porcelain`）：包内 6 文件 `M` —— `src/client/components/settings/figma-mcp-settings-card.tsx`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/i18n/locales.spec.ts`、`tests/client/components/settings/figma-mcp-settings-card.spec.tsx`，加未跟踪的 `task-back/impl-T02.3.md`。前五处落在 tasks.md「8 包文件面清单」，第六处是「第七处例外」，回执属本层规定的交付物；包外零改动。批 B/C 的并行改动未出现在本工作区，未纳入评审。

### 机械门禁（本人独立复跑，非采信回执）

| 命令 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-figma-mcp typecheck > /tmp/rv23-tc.log` | `RC=0`，`grep -c 'error TS'` = **0** |
| `pnpm -C packages/dsh-figma-mcp test > /tmp/rv23-test.log` | `RC=0`，**18 files / 430 tests passed** |
| `rg -n "INITIAL_DRAFT\|UNAVAILABLE_SNAPSHOT\|makeFallbackScope\|buildOps" packages/dsh-figma-mcp/src/client/components/settings/` | `RC=1`（零命中） |
| `rg -n 'useSyncExternalStore' packages/dsh-figma-mcp/src/client/components/settings/` | 2 行 = `:29` import + `:305` 唯一调用；按父控制器口径 = **一处订阅** |
| `rg -n '\bstatusTextOf\(' …/figma-mcp-settings-card.tsx` | 零命中（无裸露旧名） |
| TBD/TODO/FIXME/HACK/XXX、密钥模式 | 两者均 `RC=1` |

### A. 命名冲突处置（design 特殊点 1）— 通过

- 既有「测试连接」文案函数已改名 `bridgeStatusTextOf(t, status: BridgeStatusSnapshot | null)`（`:126`），调用点同步为 `:150`（原 `:237` 位置，文件已重构）。
- 模板 B 新增 `rowStatusTextOf(t, status: FieldStatus)`（`:97`–`:101`），**正是 4 行形态**：`saved → t(SHELL_KEY.updated)`、`error → t(SHELL_KEY.updateFailed)`、`return undefined`。
- 两个语义不同的函数不再同名；`bridgeStatusTextOf` 只被三段式状态行消费，未被误用成行内提示（行内提示唯一消费点是 `:171` 的 `rowStatusTextOf`）。

### B. 唯一豁免「只订阅标量 status」— 通过

- `subscribeStatus`（`:297`–`:300`）、`readStatus`（`:301`–`:304`）均 `useCallback`，依赖数组都是 `[scope]`，引用稳定。
- `readStatus` 只返回 `scope.getSnapshot().status`（缺席时 `'unavailable'`），**未返回整个 snapshot、未取 `value`**；全文件 `getSnapshot` 仅出现在 `:302` 这一处。
- 豁免理由与两条形态纪律写在 `:286`–`:296` 的块注释里，并点名需求 2.1 / 7.1。

### C. 删除项确认「真的删了」— 通过

- 四符号零命中（上表第三条），且注释里的同词也已清除。
- 原 `:259` 的值订阅已不存在；`current` 推导不存在（`:292` 只余一句「本卡不推导 `current`」的说明）。`getSnapshot` 唯一读取点只取 `.status`，不存在改名留存的第二处值订阅。
- `buildOps`（函数与 prop）、`titleKey` / `descriptionKey` 零命中；`INITIAL_DRAFT` / `UNAVAILABLE_SNAPSHOT` 零命中。

### D. 第七处例外 `tests/client/i18n/locales.spec.ts` — 在授权范围内

- 旧 `:40-67` 的 **8 个 chrome 键**（`settings.saveFailed` / `saveSucceeded` / `saveFailedMark` / `saveRejected` / `unsaved` / `save` / `discard` / `loading`）从必查清单移出，只余 18 个本包键（`:39`–`:58`），并留 `:37`–`:38`「已由通用层自持」注释。
- 红线未破：`Object.hasOwn(zh, key)).toBe(true)`（`:60`–`:61`）未降级；`toEqual`（`:27` / `:32`）原样；PAT 负例 `toBe(false)`（`:75`–`:76`）原样；被测 `KEY` 集合未被改动（`i18n/index.ts` 的 `KEY` 仍 18 键，`rg -c '\[KEY\.'` = 37 = 18×2 + 1）。无用例被顺手删除。

### 逐条核对

1. **render prop 面**：children 只解构 `{ value, commit, statusOf, disabled }`（`:317`），是模板 A 六字段的子集（本包单段标量，取 `commit` 即可）；`scope={scope}`（`:314`）右值就是 `scope` 本身，无包装。卡内无 `scope.set/unset/mutate/write`，`:11` 只有一条禁止性文档注释。
2. **每行接状态**：唯一可写行 `:224` 展开 `{...row('enabled')}`，`row`（`:169`–`:172`）同时给 `status` 与 `statusText`；无「已 commit 未接状态」的行。
3. **文案**：`KEY` 常量对象 18 键（`:35`–`:72`）+ `FigmaMcpKey = (typeof KEY)[keyof typeof KEY]`（`:75`）；`zh`（`:98`）与 `en`（`:125`）都以 `satisfies Record<FigmaMcpKey, string>` 收口、键写 `[KEY.x]`；无 `*_KEYS` 数组；chrome 键已删；`src/client/index.ts:68` 已换 `registerPluginLocale`（`:10` / `:43` 注释同步）。
4. **类型面**：`ConfigValues.enabled: boolean` 已收必填、`CONFIG_DEFAULTS: ConfigValues`（去掉 `Required<>`）；三条判据成立 —— ① 默认值 `enabled: false`；② `src/behaviors/config.ts:37` `z.boolean().default(CONFIG_DEFAULTS.enabled)`；③ 卡内不需区分「未写入 / 值为假」（`statusRowTextOf` 不看 value）。卡内 `value.enabled` 直读，typecheck 0 错。
5. **测试**：同值不发写（`:289`）、行内 `saved`（`:304`）/ `error`（`:319`）、豁免点两条（`:336` / `:353`）齐备；`makeScope`（`:62`）符合模板 F（`getSnapshot` / `subscribe` 引用稳定、`set` 推 `setCalls`、单段包无需 `mutate`），并注明「卡内绕过壳直写会暴露为无通道 → error」。
6. **RED 证据**：`task-back/impl-T02.3.md` 的 RED 阶段为 16 failed / 414 passed、原因正确（卡仍按 `draft` / `setDraft` 解构），非空、与验收相关。

### 「不可达分支」的独立核验

读 `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`：`:348` `const ready = snapshot.status === 'ready'`，`:370`–`:377` 为 `open && (ready ? children({...}) : <div className={css.loading}>{t(KEY_LOADING)}</div>)`。**实现者的说法成立**：卡体只在 `ready` 时挂载，故 `FigmaMcpSettingsCard` 传给 Body 的 `settingsStatus` 在 DOM 级必为 `'ready'`，`statusRowTextOf` 的 `settingsStatus !== 'ready'` 分支（`:149`）不可达。

结论：**保留该分支并注释，比删掉更符合需求 7.1**。理由三条：① 需求 7.1 原文要求本卡**自己**判 `status !== 'ready'`（不得演变成对值的二次订阅），删掉即失去「卡侧自判」这一被明文要求的形态，而壳的挂载假设是壳的实现细节、不是卡可依赖的契约；② 该分支正是那处 status 订阅的唯一消费点，删掉后豁免失去正当理由，需求 2.1 的唯一豁免点将变成无消费者的死订阅；③ `:140`–`:141` 已写明「壳只在快照 ready 时挂载卡体，故 ① 在正常链路上不出现」并交代保留原因，阅读者不会被误导。此点不影响本任务判据，需求侧口径由父控制器收口。

## 发现

- **C1（Suggestion，非阻断）**：`tests/client/components/settings/figma-mcp-settings-card.spec.tsx:336`–`:351` 以「只推 value → 状态行文案不变」表达「status 订阅不引起值重渲染」，断言的是 DOM 文案而非渲染次数。**后果**：若将来 `readStatus` 被改成返回整个快照对象，该用例仍会通过（status 字面量不变 → 文案不变），回归不会被这条钉子抓住。**补救**：加一条渲染计数断言（`render` spy 或 `useSyncExternalStore` 的调用计数），或在注释里把「只取标量」标为靠类型 `ScopeStatus` + 代码评审守，不靠用例守。
- **C2（CONCERN，不判 REJECTED）**：需求 6.4 的「断言本包字典不再持有壳 chrome 键」未以负例形式落实——`locales.spec.ts` 只把 8 键移出必查清单，没有 `Object.hasOwn(...) === false`。**原因可辩护**：第七处例外的授权动作是「旧键改名 + 移出必查清单」，明确「不得扩大」，加负例断言会越出该授权。**后果**：若有人日后把 chrome 键加回本包字典，本包套件不会报红（只有通用层垫底掩盖）。**补救方向**：在 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 内补一条 chrome 键负例（不触碰例外文件边界），或在收口时回报需求侧把 6.4 的落点改到卡内套件。此条属需求落点问题，不在实现者的可裁决面内。
- **FY1（FYI）**：`src/client/index.ts` 新增 `NOOP` disposer（`:53`–`:54`、`:68`），因 `registerPluginLocale` 返回不透明 `unknown` 而必须自带 disposer。形态正确，属模板 D 的自然产物，非偏差。
- **FY2（FYI）**：`statusRowTextOf`（`:148`）是模板外的第三个辅助函数，承载本包「三段式状态行」业务判断，与 `rowStatusTextOf` / `bridgeStatusTextOf` 三者职责互不重叠，可接受。

**SUMMARY**：机械门禁全绿、命名冲突按特殊点 1 处置到位、唯一豁免只订阅 status 标量、删除项全部真删、第七处例外守住红线；两条 CONCERN/Suggestion 均非阻断，判 APPROVED。
