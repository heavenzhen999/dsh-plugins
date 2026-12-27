---
VERDICT: APPROVED
TASK: 4.2
---

## Review Verdict

### 机械检查（全部自跑，独立于实现者报告）

| 判据 | 命令 | 实测 |
|---|---|---|
| typecheck | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=0，`grep -c 'error TS'` = **0**（基线 6 处归零） |
| test | `pnpm -C packages/dsh-open-in-editor test` | RC=0，**23 files / 346 tests passed** |
| A1 渲染值唯一 | `rg -n 'getSnapshot\(\)\.value' …/src/client/components/settings/` | RC=1（零命中） |
| A2 订阅清零 | `rg -n 'useSyncExternalStore' …/src/client/components/settings/` | RC=1（零命中） |
| 四符号 | `rg -n 'INITIAL_DRAFT\|UNAVAILABLE_SNAPSHOT\|makeFallbackScope\|buildOps' …/src/client/components/settings/` | RC=1 |
| 1.9a | `rg -n 'scope\.(set\|unset\|mutate\|write)\(' …/src/client/components/settings/` | RC=1 |
| 注册点 | `rg -n 'ctx\.locale\.register\(' …/src/client/` | RC=1 |
| 占位标记 | `rg -n 'TBD\|TODO\|FIXME\|HACK\|XXX'`（五个改动源文件） | RC=1 |
| 硬编码密钥 | `rg -n 'sk-\|ghp_\|AKIA\|password *=\|secret *='`（`src/client/components/settings/`） | RC=1 |
| 零改动面 | `git diff --stat -- packages/dsh-plugin-shared packages/dsh-ui-plus` | 空 |
| 边界 | 9 个改动文件 + `tasks.md` + `task-back/impl-T04.2.md` | 3 处例外均获授权 |
| RED 证据 | `task-back/impl-T04.2.md:22` | 有：RC=1 / 24 failed，失败源为旧卡解构已删的 `draft` |

### A. 渲染值来源唯一 —— 通过

`readScopeSnapshot`（旧 `:406`）与 `useSyncExternalStore`（旧 `:407`）整对消失；旧 `:419` 的 `const current = scope.getSnapshot().value ?? {}` 与旧 `:478` 的 `scope.getSnapshot().value?.workspaceMenuItems ?? EMPTY_ITEMS` 一并撤除。新卡取值点唯一：

- `open-in-editor-settings-card.tsx:446` `value.customCommands`（旧 `:408` 快照读）
- `:449` `value.workspaceMenuItems`（旧 `:419`/`:478` 两处裸读）

`git show HEAD:…:419/:478` 与新版逐处对照，无第三处取值来源。**卡内不存在任何 `scope.getSnapshot()` / `scope.subscribe` 调用**（`rg` RC=1；仅文件头注释 `:7` 提及旧契约，属模板 G 要求的说明性文字）。

### B. `initialDraft` 语义等价性 —— 通过（本项为独立核算）

旧兜底取自 `git show HEAD:…:70/:73/:75`：`DEFAULTS = { showMenuItems: true, showWorkspaceMenu: true }`、`EMPTY_COMMANDS = []`、`EMPTY_ITEMS = []`。逐键比对 `src/shared/config.ts:56`–`:61`：

| 键 | 旧兜底 | `CONFIG_DEFAULTS[key]` | 等价 |
|---|---|---|---|
| `showMenuItems` | `true`（`:421`/`:462`） | `true` | ✅ |
| `showWorkspaceMenu` | `true`（`:422`/`:463`） | `true` | ✅ |
| `customCommands` | `[]`（`:424`/`:464`） | `[]` | ✅ |
| `workspaceMenuItems` | `[]`（`:434`/`:465`） | `[]` | ✅ |

四键**无一处不等**，故「`?? {}` + 逐字段 `?? 兜底`」与「壳 `snapshot.value ?? initialDraft`」给出同一组显示值。壳侧判据已核：`dsh-plugin-shared/…/settings-card-shell.tsx:226` 正是 `const value = snapshot.value ?? initialDraft`，`initialDraft` 无第二用途（`:220` / `:226` 两处）。

**`workspaceMenuItems` 的专门核验（票面点名）**：旧 `EMPTY_ITEMS` 是模块级**稳定引用**，旧注释 `:74` 明写「不得写 `?? []`（`sameItems` 会永远为假 → 脏写）」。新落点 `CONFIG_DEFAULTS.workspaceMenuItems` 同样是模块级稳定 `[]`（非每次渲染新造），故**连引用稳定性都等价**；且旧 `sameItems` 引用的 diff 逻辑随 `buildOps` 一并消失，唯一残留的数组内容比较是 `sameCommands`（`:104`–`:114`，**内容比较**而非引用），不存在「区分 `undefined` 与 `[]`」的依赖点。判定：**等价成立**，实现者说明的等价依据（卡头 `:9`–`:15`）与实测一致。

补强依据（实现者主张的第②条，已自核）：`src/behaviors/config.ts:55`–`:58` 四键**全部**挂 `.default(CONFIG_DEFAULTS.x)`，且该文件不在本次改动面（`git status` 未列）——就绪快照经 schema 解析必带四键，"卡内直读 `value.x`、不留第二层 `??`"成立（需求 4.2）。

### C. 整数组单段写 —— 通过

`open-in-editor-settings-card.tsx:464` `commit('workspaceMenuItems', [...ordered, ...新增])`——**单段整数组一次写**，未拆元素、未拆 2 段。旧码实测同为 `path: ['workspaceMenuItems']`（`git show HEAD:…:435/:484`）。`customCommands` 同形（`:596` `commit('customCommands', next)`）。`commitPath` / `commitOps` 未取用，与模板 H「本包全单段」一致。

### D. 两处已授权例外 —— 通过，红线未破

1. `tests/client/client-index.spec.ts`：`:242`–`:250` 同义改写为 `toEqual({ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } })`；`toEqual` **未降级**、`NS` 断言与 `toHaveLength(1)` 保留、无无关断言删除。
2. `tests/smoke.spec.ts`：`:32`–`:37` `toHaveBeenCalledWith` **未降级**，形参改为通用层垫底后的 dicts；仅此一处 + 一行注释（+ 一处动态 import）。
3. **越界核验**：`tests/client/components/menu/service-face.spec.tsx` **未被改动**（`git status --porcelain packages/dsh-open-in-editor/tests/client/components/menu/` 无输出），符合「全仓定论」的免改判定。
4. 第三处 `tests/client/i18n/locales.spec.ts`（任务票面第 7 处例外，tasks.md:79–83）只动了 `CARD_KEYS` 清单：9 个 chrome/保存类键移出 + 一段注释说明「已由通用层自持」；`L1d`（`:188`–`:193`）仍是 `toEqual` 全键集双向断言，`KEY` 集合未动、无关断言未删。**未降级**。

`tests/smoke.spec.ts` 实现者自陈「票面未登记、请追认」——实测 tasks.md:69 的「全仓定论：共四处」**已含**该文件，无需追认。

### 其余逐条

1. **render prop 面**：`:629` 只解构 `{ value, commit, statusOf, disabled }`；`draft` / `setDraft` / `current` 零残留（仅 `uidRef.current` / `lastEmitted.current` 等本地 ref 与 `CommandDraft` 本地输入缓冲，非旧 render prop）。卡内无 `scope.set/unset/mutate/write`；`:626` `scope={scope}` 右值为 `scope` 本身。
2. **行内状态**：`:421`–`:424` 的 `row()` 按模板 4 行形态接线；四字段全覆盖——`showMenuItems`（`:493`）、`showWorkspaceMenu`（`:508`）走 `SettingRow` 的 `status`/`statusText`；`workspaceMenuItems`（`:511`）、`customCommands`（`:589`）经 `SectionStatus` 接同一契约（`role=status`/`role=alert`）。`rowStatusTextOf`（`:135`–`:139`）与模板 B 逐字同形。
3. **文案**：`KEY` 常量对象 `:39`–`:167` `as const` + `OpenInEditorKey = (typeof KEY)[keyof typeof KEY]`（`:170`）+ `zh`/`en` 双 `satisfies Record<OpenInEditorKey,string>`（`:263`/`:320`）；`XXX_KEYS` 数组零残留；壳 chrome 键仅存于注释、字典内零键。`src/client/index.ts:161` 一带换 `registerPluginLocale` + `NOOP` disposer（`:58`）。
4. **用例**：补了需求 7.4 的关键钉子 `:186`「渲染值来源唯一：改 scope 快照不重渲染、通知推送新 value 后重渲染」（`replaceSilently` vs `push` 双路），并另有 `:210` 用 `replaceSilently` 塞 `app:ghost` 断言写回值不含快照内容——**该条若卡内残留 `scope.getSnapshot()` 必红**，是真正的判别器。`:227`/`:238` 补 `saved`/`error` 两态。旧 `buildOps`/`save`/`draft`/revision 围栏/未保存标记类断言**整块清除**（`rg` 只剩 `:165`–`:168` 三行「必须不存在」的否定断言，属保留正确）。
5. **typecheck 归零**：RC=0 / 0 error（基线 6 处）。

### 结论

判据 A / B / C / D 与全部逐条核验通过，无 Critical / Important 发现。**APPROVED**。

## 发现

**F1（Suggestion）「同值不发写」用例偏弱** — 位置：`tests/client/components/settings/settings-card.spec.tsx:172`。问题：该用例只推入一条内容相同的新快照后断言 `setCalls` 为空；快照推入本身不产生写动作，故它对「拨到相同档位不发写」（需求 5.5）几乎没有判别力。后果：需求 5.5 的短路语义在本包仍未被任何用例钉住（壳侧由 `settings-card-shell.spec.tsx` 覆盖，本包属间接覆盖）。补救：可留待后续，不必回退——需求 6.2 只要求「同值不发写」与「两态」**至少一项**，本包两态已两条实钉（`:227`/`:238`），且数组内容比较由 `:294`（回推同内容快照不重置缓冲）实质覆盖。

**F2（CONCERN，非阻断）直读 `value` 的运行时部分值风险** — 位置：`open-in-editor-settings-card.tsx:446`（`value.customCommands.map`）、`:449`。问题：旧码对数组有 `?? EMPTY_COMMANDS` / `?? EMPTY_ITEMS` 兜底，新码直读并在其上 `.map` / spread，若某宿主在 `status: 'ready'` 下回推**缺键**的 `value`，会抛 `TypeError`（并非退回默认值）。已核等价依据充分：`src/behaviors/config.ts:55`–`:58` 四键全挂 `.default(...)`，就绪快照经 schema 解析必带四键；且该风险与本 spec 其余 7 包的同款直读口径一致（需求 4.2 明确禁 `?? <字面量>`）。后果：仅在「宿主违约回推部分值」这一非法输入下崩溃。补救：无需在本任务动作；实现者已按票面要求在卡头 `:9`–`:15` 写明等价依据，符合「逐处核对并在实现里说明」的要求。

**F3（FYI）`translate` 省略 `t === undefined` 回退** — 位置：`:617`。模板 A 骨架的 `t === undefined ? key : t(key)` 未照抄；本包 `t` 由 `PropsLocale<typeof NS>` 声明为**必填**，故运行时不可能缺席。与同类编辑器形态卡一致（`dsh-figma-mcp:281`、`dsh-session-notification:406` 同款）。不构成缺陷。

**F4（FYI）被删的 `裸传 scope.getSnapshot 脱离实例调用必抛`（旧 `:605`）** — 该用例钉的是 fake scope 与上游同形，不是被废弃的 `buildOps`/`save`/`draft` 契约；卡内既已不再调用 `getSnapshot`，用例随之失效，删除可接受。仅记录：fake scope 少一道「与上游同形」的钉子。

**F5（FYI）新增 CSS 两个类** — `open-in-editor-settings-card.module.css:136`–`:147` 新增 `.statusOk` / `.statusError`，为整宽区块承载行内反馈所必需；`var(--dsw-alias-state-success-primary)` 是本仓既有 token（`dsh-figma-mcp/…:88` 同用），且改动面在 `src/client/components/settings/` 内、不触壳 `classes.ts`（需求 1.10 / 5.3 的零改动面成立）。
