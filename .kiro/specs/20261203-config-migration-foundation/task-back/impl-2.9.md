STATUS: READY_FOR_REVIEW

# impl-2.9 · session-notification 事件行字段化

## 1. 判据 → 实现位 → 用例

| 判据 | 实现位 | 用例（`tests/client/components/settings/settings.spec.tsx`） |
| --- | --- | --- |
| 三行事件各自成为字段行并各带复位按钮；试听 / 上传 / 清除留在字段区操作位 | `notifications-section.tsx`：`EVENT_FIELDS`（每类一条 `ConfigFieldSpec`）+ 每行 `SettingsFieldRow`，字段行下接 `.fieldActions`（试听 / 状态 / 已上传 / 清除 / 上传） | `· 事件行与字段区操作位` 5 条（group / 开关草稿 / 试听 / 上传 / 报错）；`· 字段行与常驻复位` 前两条 |
| 三行事件的配置键是嵌套形态，字段规格用 `path` 登记 | `eventFieldOf(kind)` → `{ field: kind, path: [kind, 'enabled'] }`；注册期由共享 `projectConfigScope` 造投影（本包不改共享包） | `字段规格按嵌套 path 登记，文字面只带字典键（zh / en 两侧齐备）` |
| 写入仍先进草稿、由深路径投影在保存时一次落地 | 卡只调 `actions.edit(kind, 'true' \| 'false')` / `actions.reset(kind)`；共享页把单段 op 展开成深路径（1.6） | `开关的保存一次落地深路径 completed.enabled，兄弟键不被改写`；`复位后保存只写该行的深路径 unset` |
| 启用字段与其他配置项平级，行开关与启用字段互不改写 | 四行（音量 + 三事件）同处一个 `.rows` 容器，无分组标题 / 无插件级开关行；每次写入只含被编辑字段自己的深路径 | 同上两条 + `三行事件各成一个 group…`（仅 3 个 switch） |
| 每个配置项带「恢复默认」；标签数 = 复位按钮数；默认态禁用、偏离态可点、点击只改草稿 | 四行都走共享 `SettingsFieldRow`（自带 `SettingsResetButton` 与 `isAtDefault` 判据）；卡在 `onReset` 只把本地草稿拨回默认并调 `actions.reset` | `每个配置项都成为字段行：字段标签数与复位按钮数相等（4 = 4）…`；`默认态复位禁用；偏离态可点`；`点复位只改草稿：不写配置，控件回到默认态` |
| 文案全部进字典（键进字段规格，渲染期取词） | `KEY` 新增 `hintVolume` / `fieldInvalid` / `buttonReset` / `secretConfigured` / `secretUnconfigured` / `secretShow` / `secretHide`，zh/en 两侧齐备；规格只带 `labelKey` / `hintKey` | `字段规格按嵌套 path 登记，文字面只带字典键（zh / en 两侧齐备）`；既有 `字典键集覆盖 Object.values(KEY)` / `zh/en 键集一致` |
| 只读部署下编辑类控件禁用（`ConfigCardState.writable`） | `disabled = !state.writable \|\| state.saving`：音量行 / 事件字段行（含复位）/ 试听 / 上传 / 清除 | `· 只读部署（writable=false） > 字段、复位与字段区操作位全部禁用` |
| 越界草稿给出独立原因（2.8 CONCERN ③） | 音量 `hintKey` 与行内 `labels.invalid` 拆成两句；`fieldInvalid` 不再复用范围说明 | `· 音量字段的非法原因 > 越界草稿给出独立原因，不复用范围说明` |

### 1.1 扁平叶值契约（lead 校正）的读取路径改动

共享页投影后，卡拿到的 `state.value` 是「字段名 → 叶值」面。本包改了 **3 处读取**：

1. `configValuesOf`：事件项从 `raw[kind].enabled` 改为直接读 `raw[kind]`（boolean 叶值），非布尔一律回落 `CONFIG_DEFAULTS[kind].enabled`；
2. 事件行渲染与本地草稿初始化：`value[kind]` 直接是叶值布尔，不再做父对象解引用；
3. 事件行复位：本地草稿回 `CONFIG_DEFAULTS[kind].enabled`（与字段规格 `defaultValue` 同一真源）。

音量是浅路径（`raw.volume` 数字），读取与 `setMasterVolume` 路径不变。`src/client/index.ts` 的旧静音迁移与 `engine.ts` 的 `getConfig()` 走未经投影的真 scope（嵌套 `ConfigValues`），不在本次改动面。

## 2. RED（先红后绿，失败输出）

先改测试、后改实现。`pnpm -C packages/dsh-session-notification test` → **RC=1，9 failed / 222 passed / 15 files**（全量日志：`logs/impl-2.9-red.log`）。失败项：

```
× 开关可拨动且只进草稿 — 点击不写配置，开关就地显示草稿态
× 每个配置项都成为字段行：字段标签数与复位按钮数相等（4 = 4），三行事件各一枚「恢复默认」
× 默认态复位禁用；偏离态可点
× 点复位只改草稿：不写配置、控件回到默认态
× 复位后保存只写该行的深路径 unset
× 开关的保存一次落地深路径 `completed.enabled`，兄弟键不被改写
× 字段规格按嵌套 path 登记，文字面只带字典键（zh / en 两侧齐备）
× 字段、复位与字段区操作位全部禁用
× 越界草稿给出独立原因，不复用范围说明
```

关键失败原文（抽搐点，非环境问题）：

```
TypeError: Cannot read properties of undefined (reading 'disabled')   // resetButtons()[0] 不存在
AssertionError: expected 'true' to be 'false'                        // 开关只读，点击不改 aria-checked
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "恢复默认"
```

说明：RED 时事件开关仍是 `disabled` 的中间态、`CONFIG_FIELDS` 只有音量一项，字段行 / 复位按钮整体不存在；行为断言失败，不是类型或环境失败。

## 3. GREEN 读数（格式化后终态）

- `pnpm -C packages/dsh-session-notification test` → **RC=0，231 passed / 15 files**（基线 223 全绿；本文件 15 → 23 条：删 1 条「中间态只读」，新增 9 条并保留业务槽 4 条）。日志：`logs/impl-2.9-final-test.log`。
- `pnpm -C packages/dsh-session-notification typecheck` → **RC=0**。日志：`logs/impl-2.9-final-typecheck.log`。
- `pnpm exec oxfmt packages/dsh-session-notification` → **RC=0（45 files）**。日志：`logs/impl-2.9-fmt.log`。格式化未触碰本任务之外的文件（`src/client/index.ts`、`tests/client/client-inject.spec.ts`、`tests/stubs/ui-primitives.ts` 的 mtime 早于本会话，属 2.8 的未提交改动）。

## 4. 改动文件与 diffstat

本任务只改本包 4 个文件（`git diff --numstat` 对 HEAD；其中两个大文件的 HEAD 侧还含 2.8 的未提交重写，故行数大于本票逻辑改动）：

| 文件 | +/− | 本票改动 |
| --- | --- | --- |
| `src/client/components/settings/notifications-section.tsx` | +250 / −214 | 四行字段化（音量 + 三事件走 `SettingsFieldRow`）、嵌套 `path` 规格、扁平叶值读取、本地草稿 + 复位、`writable` 接线、`VOLUME_HINT` 硬编码中文删除 |
| `src/client/components/settings/notifications-section.module.css` | +4 / −18 | `.rowStack` → `.fieldActions`（字段区操作位）；卷音量滑块类随 2.8 退场 |
| `src/client/i18n/index.ts` | +30 / −0 | 7 个键：`hintVolume` / `fieldInvalid` / `buttonReset` / 4 个凭据行文案；zh/en 两侧 |
| `tests/client/components/settings/settings.spec.tsx` | +332 / −514 | 中间态用例退场，新增字段行 / 复位 / 深路径 / writable / 非法原因用例；文件头注释同步 |

红线：未改 `packages/dsh-plugin-shared/**`、其他包、`docs/**`、`scripts/**`、`.kiro/**` 正文与 `tasks.md`；未创建提交；无 `TODO`/`FIXME`/`HACK`/`XXX`/`.only`/`.skip`/`it.todo`（`grep` 零命中）。

## 5. 边界核对

- `git status --porcelain -- packages/dsh-session-notification` → 本票 4 个文件 + 2.8 遗留的 3 个未提交文件（`src/client/index.ts`、`tests/client/client-inject.spec.ts`、`tests/stubs/ui-primitives.ts`，本票未编辑）。
- `git status -- packages/dsh-plugin-shared` → 共享包有评审代理的未提交改动；本票零触碰。共享包本轮新增的 `placeholderKey` 本包未使用（本包无占位文案）。
- 同一 worktree 内有并发代理改 `dsh-cost-panel` / `dsh-open-design-mcp`；本包两轮测试期间未出现无关失败。
- 注册面保持不变：`CONFIG_FIELDS` 仍是 `registerBundleConfigPage` 的唯一字段表；卡仍只消费 `{ state, actions, t }`，不自造写入通道。
- 共享包零改动的代价：`ConfigCardProps` 仍不暴露单字段草稿态，卡按 2.8 既有模式各自维护本地草稿（见 CONCERNS ①）。

## 6. CONCERNS

1. ~~**单字段草稿面仍缺（2.8 CONCERN ② 的残留，判断项）**~~ → **已闭合（评审后整改，见 §7.4）**：共享面 1.7 的 `ConfigCardState.field()` 落地后，卡删掉两份本地草稿，全部改读 `state.field(field).text` / `.invalid`。
2. **`writable` 接入点（4 处，全部落地）**：① 音量字段行 `disabled`（内部透传宿主字段 + 复位）；② 三行事件字段行 `disabled`（含事件开关与复位）；③ 试听按钮；④ 上传 / 清除按钮（隐藏 `<input type=file>` 未加 `disabled`，但「上传」按钮禁用后不可达）。判据统一为 `!state.writable || state.saving`。用例：`只读部署（writable=false）` 一条覆盖四类控件（含上传后出现的「清除」）。
3. **数字草稿的复位判据**：`isAtDefault` 按值严格比较，故字段行收到的音量草稿取「十进制规范写法 → 数字，其余文本原样」。`"80"` → 80（默认态禁用），`"40"` → 40（可点），`"80.0"` / `" 80 "` / `"abc"` 原文保留（可点）。这样输入框不会被就地规范化，代价是文本层面偏离默认的写法即使数值相等也判非默认；点击复位即回规范默认文本。
4. **`labels.invalid` 是整行共用文案**：本包只有数字可能非法，故文案写成音量专属「取值不合法：需为 0 – 100 的数字」；事件行（布尔）不可达该分支。若将来出现布尔非法态，需要共享面按字段给 invalid 文案。
5. **「行开关与启用字段互不改写」在本包的落点**：本包配置里没有 open-design 那种插件级 `enabled` 字段；三个事件的 `enabled` 就是本页的启用字段，四行平级、无插件级开关行。插件列表行开关由宿主渲染、不在卡内，卡不读不写。用例断言每次保存只含被编辑字段自己的深路径 `[kind, 'enabled']`，兄弟事件行的 `enabled` 保持不变。若控制器期望的是「配置页另有一个插件级 enabled 字段」，本包现状不适用，需按 spec 确认。
6. **2.8 退场 2 条闭合结论**：
   - `:329` 事件 `enabled` 2 段深路径写 → **闭合**：`开关的保存一次落地深路径 completed.enabled…` 与 `复位后保存只写该行的深路径 unset` 直接断言 `path: ['completed','enabled']` 的 set/unset。
   - `:657` 端到端「写回 `enabled=true` → 二次加载不再迁移」→ **写回侧闭合**（本票的深路径保存用例把 `enabled=false` 写回 scope）；迁移幂等侧仍由 `client-inject.spec.ts` G9/G10 守护，本票未改迁移代码，无需新增。
7. **格式化面**：`oxfmt` 按指令跑了整包；被重排的只有本票改过的文件，2.8 的 3 个未提交文件 mtime 未变（未被本轮格式化触碰）。

## 7. 整改（评审后）

评审回执：`task-back/review-2.9.md`（REJECTED：1 Critical + 2 Important，全部落在本包 tests/替身与回执；另有 1 条「顺带对齐共享面 1.7」与 F1/F4/F5 三条建议）。

| 原驳回项 | 改法 | 变异 → 是否打红 | 新读数 |
| --- | --- | --- | --- |
| **Critical 1**：叶值读取零守护（M3/M3b 后 23/23 全绿） | ① 恢复被变异改坏的叶值读取：`configValuesOf` 的 `enabledOf` 读 `raw[kind]` 布尔叶值，缺项才回退 `CONFIG_DEFAULTS`；② 开关的渲染位改走共享面 1.7 的 `state.field(kind).text`（卡内两份本地草稿整体删除，不再有第二份草稿真相）；③ 新增夹具 B 用例：`makeScope({...defaults, completed:{enabled:false}})` → 该开关 `aria-checked="false"`、`question`/`approval` 为 `true`、该行复位可点、零写入 | 等价变异「事件行 `text` 恒传 `CONFIG_DEFAULTS[kind].enabled`」→ **6 failed**（首条即新增用例）。旧的 `enabledOf` 已不在渲染路径上（读取迁进共享模型），其恒默认变异已无对应实现位 | 233 passed / 15 files（231 → +2） |
| **Important 2**：音量行复位零守护（M4 后全绿） | 新增「音量行复位只改草稿」：夹具带 `user:{volume:80}`（让「复位即保存」真的会写）→ 改成 40 → 点复位 → `mutateCalls` 0、输入回 `'80'`、复位复灰 | 音量 `onReset` 追加 `actions.save()` → **1 failed**（正是该用例） | 同上 |
| **Important 3**：`unset` 证据只在非忠实替身下成立 | 选方案 a：`makeScope` 增加 `user` / `base` 两层（`base` 缺省 = `CONFIG_DEFAULTS`）；复位用例夹具传 `user:{approval:{enabled:true}}`；本包替身 `SettingsFormModel` 按真机三处口径补齐——`plan()` 的 `clear` 加 `stored(field)` 闸门（`user` 层 `Object.hasOwn`）、`resetField` 文本改成 `spec.format(baseValue(field))`、`field()` 的 `overridden` 也按 `user` 存在性 | 自证：把该用例的 `user` 层去掉（闸门保留）→ **1 failed**（清除不产生任何写入，与真机同夹具行为一致），说明断言的成立条件已等于真机条件。M4b（事件 `onReset` 追 `save`）仍 **2 failed** | 同上 |
| 顺带对齐共享面 1.7 | 卡内 `volumeDraft` / `enabledDrafts` 与两处回填 effect 全部删除；`text` 取 `state.field(field).text`、非法位取同处的 `invalid`（音量行不再被别行的非法态污染） | — | 8.3「越界草稿给出独立原因」仍绿 |
| F1（`4 = 4` 依赖替身属性） | 计数标记从 `[data-settings-field-label]`（数字行那枚生产 DOM 没有、只由替身自加）改成 `[data-settings-field-row]`（共享行根，生产存在）；同时删掉替身 `SettingsValueField` / `SettingsSecretField` 上自加的 `data-settings-field-label`，夹具不再依赖生产不存在的属性 | 实测 M1 等价变异（`completed` 行改回自绘 `role="switch"`）→ **9 failed**（含「字段行数 = 复位按钮数（4 = 4）」） | 4 = 4 用例改名为「字段行数与复位按钮数相等」 |
| F4（CSS 注释漂移） | `notifications-section.module.css` 注释改「字段区操作键（3 个「试听」+ 3 个「上传」+ 条件出现的「清除」）」 | — | — |
| F5（用例名宽于断言） | `:314` 用例名改「开关按已保存取值显示（默认夹具全开）」，夹具 B 另立一条 | — | — |

### 7.1 未回退项与再验证

四行字段化、`path: [kind,'enabled']` 登记、保存一次深路径 `set`、`writable` 四处接入都未改动；整改后重跑了两条此前已打红的变异，仍红：

| 变异 | 结果 |
| --- | --- |
| M1 `completed` 行改回自绘 `role="switch"`（不再走 `SettingsFieldRow`） | **9 failed**（含 4 = 4 计数） |
| M6 `path: [kind]`（去掉 `'enabled'` 段） | **8 failed** |
| M5 `disabled = state.saving`（忽略 `state.writable`） | **1 failed** |

`settings.spec.tsx:329` 的深路径闭合证据（`复位后保存只写该行的深路径 unset`）现在挂在 `user` 层与 `stored` 闸门之上，与真机 `SettingsFormModel.plan()` 同口径（`lib/index.js:7117` 的 `if (this.stored(field))`、`:7166-7173` 的 `stored`）。

### 7.2 `ConfigCardState` 夹具

本包的测试夹具**不逐字面量构造 `ConfigCardState`**：卡一律经共享 `FormConfigPage` 的投影拿到 `state`（`applyAndCapture` → 注册项 → `renderRegistered`），因此 `field(f)` 由 1.7 的投影提供，无需在夹具里手写，也没有 `as any`。替身侧的 `SettingsFormModel.field()` 早于本票就存在，本轮只补齐 `overridden` 口径（`user` 层存在性）。

### 7.3 新读数（复原后终态）

| 命令 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification test` | `RC=0`，**15 files / 233 tests passed**（`logs/impl-2.9-remediation-test.log`） |
| `pnpm -C packages/dsh-session-notification typecheck` | `RC=0` |
| `pnpm exec oxfmt packages/dsh-session-notification` | 45 files 已格式化（无残余差异） |
| 变异复原 | 每次 `cp` 回原文件后 `md5sum` 与改前一致（`notifications-section.tsx` = `1d841afb51df33d17c70b60376a93931`），复原后 233 绿 |

本轮改动文件（4，全在本包）：`src/client/components/settings/notifications-section.tsx`（删本地草稿与 `numericDraftValue`、改读 `state.field`）、`src/client/components/settings/notifications-section.module.css`（1 行注释）、`tests/client/components/settings/settings.spec.tsx`（+2 用例、3 处夹具加层、计数标记）、`tests/stubs/ui-primitives.ts`（`stored` 闸门 / `base` 复位文本 / `overridden` 口径 / 删两处自加标记）。未改共享包、其他包、`docs/**`、`scripts/**`、`tasks.md`；未提交。

## Status Report（首轮，评审前）

```
STATUS: READY_FOR_REVIEW
TASK: 2.9
TASK_BRIEF: session-notification 事件行字段化 — 三行事件成为字段行并各带复位；嵌套键用 path 登记、保存时深路径一次落地；平级且互不改写；文案进字典；writable 接线
RC: 0
TEST: pnpm -C packages/dsh-session-notification test → RC=0, 231 passed / 15 files（基线 223）
TYPECHECK: pnpm -C packages/dsh-session-notification typecheck → RC=0
FMT: pnpm exec oxfmt packages/dsh-session-notification → RC=0（45 files）
RED: RC=1, 9 failed / 222 passed / 15 files（失败项与原文见 §2；日志 logs/impl-2.9-red.log）
FILES_CHANGED: src/client/components/settings/notifications-section.tsx（+250/−214）、src/client/components/settings/notifications-section.module.css（+4/−18）、src/client/i18n/index.ts（+30）、tests/client/components/settings/settings.spec.tsx（+332/−514）
REQUIREMENTS_CHECKED: 4.1（每项带复位、标签数=按钮数）、4.2/4.3（默认态禁用/偏离可点）、4.4（点击只改草稿）、6.1（草稿+单保存）、7.1（启用字段平级、与行开关互不改写）、7.5（只读禁用）、8.1/8.2（数字/布尔形态、越界不落草稿）、8.3（非法原因）、11.1（文案取词键）、11.2（范围说明）
DESIGN_CHECKED: SC-03（字段行 + 宿主 Switch + 每项恢复默认、标签在字段上方、无覆盖徽章）；共享 1.6 的洞路径投影与 `ConfigCardState.writable`
CONCERNS: ①单字段草稿面仍缺（共享面，残留）；②writable 4 处接入已覆盖；③数字草稿复位按值判定；④invalid 文案整行共用；⑤本包无插件级 enabled；⑥2.8 退场 2 条已闭合（:329 全闭、:657 写回侧闭合）；⑦oxfmt 未触碰非本票文件
EVIDENCE: task-back/impl-2.9.md；logs/impl-2.9-red.log、logs/impl-2.9-final-test.log、logs/impl-2.9-final-typecheck.log、logs/impl-2.9-fmt.log（logs/ 不入库，读数已在本正文留档）
```

## Status Report（评审后整改，终态）

```
STATUS: READY_FOR_REVIEW
TASK: 2.9
TASK_BRIEF: session-notification 事件行字段化 — 三行事件成为字段行并各带复位；嵌套键用 path 登记、保存时深路径一次落地；平级且互不改写；文案进字典；writable 接线
RC: 0
TEST: pnpm -C packages/dsh-session-notification test → RC=0, 233 passed / 15 files（首轮 231，+2）
TYPECHECK: pnpm -C packages/dsh-session-notification typecheck → RC=0
FMT: pnpm exec oxfmt packages/dsh-session-notification → 45 files（无残余差异）
RED: 本轮违约项均先复现（M3b 等价变异 6 failed、M4 1 failed、M4b 2 failed、去 user 层探针 1 failed），复原后 233 绿
FILES_CHANGED: src/client/components/settings/notifications-section.tsx、src/client/components/settings/notifications-section.module.css、tests/client/components/settings/settings.spec.tsx、tests/stubs/ui-primitives.ts（本轮 4 个；i18n 与 2.8 的 3 个文件本轮未动）
REQUIREMENTS_CHECKED: 4.1（字段行数=复位按钮数，计数改用生产标记）、4.2/4.3（默认态禁用/偏离可点，草稿判据）、4.4（复位只改草稿，音量与事件行各有用例）、6.1（草稿+单保存）、7.1（平级、互不改写）、7.5（只读禁用）、8.1/8.2/8.3、11.1/11.2
DESIGN_CHECKED: SC-03；共享 1.6 深路径投影 + 1.7 的 `ConfigCardState.field()`（卡内零本地草稿）
CONCERNS: ①单字段草稿面已由 1.7 闭合，卡改读 `state.field`；②`writable` 4 处接入仍被 M5 打红；③音量复位由新用例守护；④7.1/7.4 的插件级启用字段仍待控制器裁决（本包无该字段，见 §6.5）；⑤`unset` 证据已按真机 `stored(field)` 口径重建
EVIDENCE: task-back/impl-2.9.md（§7 整改 + 本节）；logs/impl-2.9-remediation-test.log（logs/ 不入库，读数已在本正文留档）
```
