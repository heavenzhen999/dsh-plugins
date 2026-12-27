---
STATUS: APPROVED
VERDICT: APPROVED
TASK: 2.9
RC: 0
EVIDENCE: task-back/review-2.9b.md
---

## 变更摘要

- 窄范围复审（只判上一轮 1 Critical + 2 Important 是否闭环、有无越界/回退）。**判定 APPROVED**：三条驳回项都真闭合，且我自己重跑的变异都打红；未发现回退，未发现越界。
- Critical 1（叶值读取零守护）：夹具 B 真实存在（`completed:{enabled:false}` → 该行 `aria-checked="false"`、另两行 `"true"`、该行复位可点、零写入）。**口径说明**：上一轮那条原变异（`enabledOf` 恒返回默认值）现在 **233 全绿**——因为显示位已改读 `state.field(kind).text`（共享 1.7），`enabledOf` 的产物只落到 `SettingsFieldRow.value`，而布尔字段的 `value` 在共享行里只参与凭据/只读分支，**对可观察输出无影响**，该变异已成为行为等价变异。在其真实读面上做等价变异（事件行 `text` 恒传默认值）→ **6 failed，首条正是新增的夹具 B 用例**；故「显示无视已保存叶值」这一类缺陷有真实守护。
- Important 2（音量行复位零守护）：新增用例存在；音量 `onReset` 追加 `actions.save()` → **1 failed**（正是该用例）。
- Important 3（reset→unset 忠实性）：`makeScope` 确实加了 `user`/`base` 两层，本包替身 `plan()` 的 `clear` 分支确实加了 `stored(field)` 闸门，且与真机三处口径逐行同形（见证据表）。去掉用例的 `user` 层（闸门保留）→ **1 failed**（`expected [] to have a length of 1`，即真机同夹具下一条写都不发）。
- 顺带对齐 1.7：卡内 `volumeDraft`/`enabledDrafts` 两份本地草稿与回填 effect 已删，`text`/`invalid` 逐字段取自 `state.field(f)`；`useState` 只剩上传标记与行内错误两条业务态。变异「音量行读取换回已保存值」→ **3 failed**；「事件行 `invalid` 换回整页 `state.invalid`」→ **1 failed**（逐字段非法位有守护）。
- 回退：四行字段化、深路径单保存、`writable` 五处禁用、`path` 登记全部在。抽验 M1/M5/M6 三条原变异**全红**（M1 6、M5 1、M6 8 failed）。
- 机械面：本包 test `RC=0 / 15 files / 233 tests`；typecheck `RC=0`；`TBD|TODO|FIXME|HACK|XXX` 与 `.only/.skip/.todo` 双零命中；改动全在本包。**必修项 0 条**。
- 唯一提请控制器注意的口径项：本轮 `src` 侧与上一轮相比只有「删本地草稿 + 改读 `state.field`」与 1 行 CSS 注释；`i18n/index.ts` 的 md5 与上一轮评审记录值逐字相同（`a981654e…`），可机械证明字典未被本轮触碰。

## 证据明细

### 1. 逐条验收（原驳回项 → 现状 → 我的读数）

| 原驳回项 | 现状（我自己验的，不采信回执） | 读数 |
| --- | --- | --- |
| **Critical 1**：叶值读取零守护（M3/M3b → 23/23 绿） | 夹具 B 在 `tests/client/components/settings/settings.spec.tsx:346-358`：`makeScope({...CONFIG_DEFAULTS, completed:{enabled:false}})` → `switchOf('completed')==='false'`、`question`/`approval`==='true'、`resetOf('completed').disabled===false`、另两行复位 `true`、`mutateCalls` 为空。原变异 `enabledOf` 恒默认 → **233 passed**（已无落点，见摘要口径说明）；等价变异「事件行 `text` 恒传 `CONFIG_DEFAULTS[kind].enabled`」→ **6 failed**，首条 `已保存叶值偏离默认时照实显示` | **闭合**（等价变异红） |
| **Important 2**：音量行复位零守护（M4 → 全绿） | 用例 `:443-455`：`user:{volume:80}` → 改 40 → 复位 → `mutateCalls` 0、输入回 `'80'`、复位复灰。变异「音量 `onReset` 追加 `actions.save()`」→ **1 failed**（该用例） | **闭合** |
| **Important 3**：`unset` 证据只在非忠实替身成立 | ① `makeScope(initial, writable, {user?, base?})`（`spec:67-100`），快照带 `base`/`user`，`base` 缺省 = `CONFIG_DEFAULTS`；② 替身 `plan()` 的 `clear` 分支加 `stored(field)` 闸门（`stubs/ui-primitives.ts:441-443`），`stored` = `Object.hasOwn(user, field)`（`:456-458`）；③ `resetField` 文本 = `spec.format(baseValue)`（`:387`）；④ `field().overridden` = `stored(field)`（`:369`）。与真机逐行同形：`lib/index.js:7117`（`if (this.stored(field))`）、`:7170-7172`（`stored`）、`:7039-7044`（`resetField`）、`:7014-7018`（`field`）。探针：把 `:459` 的 `user:{approval:{enabled:true}}` 去掉 → **1 failed**（`expected [] to have a length of 1`） | **闭合** |
| **顺带对齐 1.7**：卡内本地草稿副本 / 整页共用非法位 | 卡内两份本地草稿与两处回填 effect 已删（`notifications-section.tsx` 全文无草稿 `useState`，仅 `uploadedNames`/`feedback` 两条业务态）；音量读 `state.field(VOLUME_FIELD)`（`:172,276-277`），事件行逐类读 `state.field(kind)`（`:294,300-301`）。变异 a「音量 `text` 换回 `String(value.volume)`」→ **3 failed**；变异 b「事件行 `invalid` 换回 `state.invalid`」→ **1 failed**（多行同时出现非法文案） | **闭合** |
| **F1**：`4 = 4` 依赖替身自加属性 | 计数改 `[data-settings-field-row]`（`spec:206-209`）；`[data-settings-reset]` 亦为生产标记（`settings-reset-button.tsx:28`、`settings-field-row.tsx:499`）；替身里 `data-settings-field-label` 自加已删（grep 0 命中） | **闭合** |
| **F4**：CSS 注释漂移 | `notifications-section.module.css:6` 现为「字段区操作键（3 个「试听」+ 3 个「上传」+ 条件出现的「清除」）」 | **闭合** |
| **F5**：用例名宽于断言 | `spec:329` 改为「开关按已保存取值显示（默认夹具全开）」，夹具 B 另立一条 | **闭合** |

### 2. 变异自证（只在本包内；`cp → 改 → 跑 → cp 回 → md5`）

| # | 变异 | 结果 | 判定 |
| --- | --- | --- | --- |
| V1 | 上一轮原变异：`configValuesOf` 的 `enabledOf` 恒返回 `CONFIG_DEFAULTS[kind].enabled` | **233 passed（绿）** | 已成行为等价变异（`value` 对布尔行无可观察作用）；缺陷类由 V2 守护 |
| V2 | 等价变异：事件行 `text` 恒传 `CONFIG_DEFAULTS[kind].enabled`（新架构下的真实读面） | **6 failed**（首条 = 夹具 B 用例） | 守护成立 ✓ |
| V3 | 音量行 `onReset` 追加 `actions.save()`（Important 2 原变异） | **1 failed**（音量复位用例） | 守护成立 ✓ |
| V4 | 音量行 `text` 换回已保存值 `String(value.volume)` | **3 failed** | 草稿读面有守护 ✓ |
| V5 | 事件行 `invalid` 换成整页 `state.invalid` | **1 failed** | 逐字段非法位有守护 ✓ |
| V6 | 去掉 `:459` 夹具的 `user` 层（闸门保留） | **1 failed**（零写入） | 忠实性探针成立 ✓ |
| V7 | M1 等效：`completed` 行改回自绘 `role="switch"`（不走 `SettingsFieldRow`） | **6 failed**（含 `4 = 4` 计数） | 字段化未回退 ✓（我这条构造只换行本体、保留字段区操作位，故计数 6 与回执的 9 不同，属构造差异，方向一致） |
| V8 | M5：`disabled = state.saving`（忽略 `state.writable`） | **1 failed**（只读禁用用例） | `writable` 未回退 ✓ |
| V9 | M6：`path: [kind]`（去掉 `'enabled'`） | **8 failed** | `path` 登记未回退 ✓ |

复原核对：`notifications-section.tsx` md5 `1d841afb51df33d17c70b60376a93931`、`settings.spec.tsx` `6e4c9265290eafdaf3605ed70034c269`、`stubs/ui-primitives.ts` `3d505c592f40499436d7e7e02a05fe6c`，三者在变异前/复原后逐字一致；复原后复跑基线 **15 files / 233 tests passed，RC=0**；typecheck `RC=0`。未对未提交改动使用 `git checkout --`，未碰共享包。

### 3. 越界与回退核对

| 项 | 读数 |
| --- | --- |
| 边界 | WITHIN：`git status --porcelain -- packages/dsh-session-notification` 为 7 个 `M`，全在包内。本轮窗口（17:20–17:29）落笔的是 `notifications-section.tsx`、`settings.spec.tsx`、`stubs/ui-primitives.ts`、`notifications-section.module.css`；`src/client/index.ts`（15:50）与 `tests/client/client-inject.spec.ts`（15:23）属 2.8 遗留，本轮未动 |
| 本轮 `src` 功能性改动 | 只有「删两份本地草稿 + 改读 `state.field(f)`」与 1 行 CSS 注释；`src/client/i18n/index.ts` md5 `a981654eba9286e15b498021c684ede7` 与上一轮评审记录**逐字相同**（字典未被触碰）。未发现其他实现改动 |
| 四行字段化 | 在：音量 + 三事件全部经 `SettingsFieldRow`（`:273`、`:297`），四行同处 `.rows`，无分组标题、无插件级开关行 |
| 深路径草稿与单保存 | 在：卡只调 `actions.edit`/`actions.reset`（`:281-286`、`:305-310`），无 `actions.save`；用例断言保存一次只发 `{op:'set', path:['completed','enabled']}` 且兄弟键不变（`:468-483`） |
| `writable` 接入 | 在：音量行 `disabled`（`:278`）、事件行 `disabled`（`:302`）、试听（`:318`）、清除（`:341`）、上传（`:352`），判据统一 `!state.writable \|\| state.saving`（`:170`） |
| `path` 登记 | 在：`eventFieldOf` → `path: [kind,'enabled']`（`:94-102`），规格表用例逐条断言（`:485-511`） |
| 占位标记 / 跳测 | CLEAN：`src`+`tests` 对 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中；`.only(\|.skip(\|it.todo\|describe.todo` 0 命中 |
| 密钥 | CLEAN：无 `sk-`/`ghp_`/私钥块/硬编码 key |

### 4. 必修项

**0 条。**

### 5. 非阻塞备注（不要求整改）

- **N1（FYI，口径）**：验收条目要求「原变异必须红」，该条现在不成立（V1 绿）。原因是显示位已迁到共享 1.7 的 `state.field().text`，`enabledOf` 的产物对布尔行不再可观察；若强求原变异打红，只能断言一个 DOM 不可观察的 prop，属反向质量。缺陷类本身由 V2 守护（红）。判为已闭合。
- **N2（FYI）**：卡只消费 `field().text` / `field().invalid`，未消费 `field().overridden`——复位按钮的启用态由共享行按「草稿 vs 默认」判定，`overridden` 在本卡确无可观察落点，不构成缺口。
- **N3（承接不变）**：需求 7.1/7.4 的「插件级启用字段」在本包仍无承载物（本包配置无该字段），属 spec 口径问题，仍待控制器裁决（同 `review-2.9.md` F2）。
