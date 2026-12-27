---
STATUS: REJECTED
VERDICT: REJECTED
TASK: 2.9
RC: 0
EVIDENCE: task-back/review-2.9.md
---

## 变更摘要

- 判定 **REJECTED**：四行确实都走共享 `SettingsFieldRow`（音量 + 三行事件），深路径草稿/单保存/`writable`/`path` 登记四件事都是真的，且我对它们做的变异都能打红；但**叶值读取零守护**——把 `configValuesOf` 改成「恒返回 `CONFIG_DEFAULTS[kind].enabled`」（即完全无视已保存叶值），本包 **23/23 全绿**，三行开关全部恒显示「开」，没有任何用例发现。
- 第二处零守护：**音量行的复位**没有「点后只改草稿」的用例。我给音量 `onReset` 加上 `actions.save()`（即立即写盘），**23/23 全绿**；被守护的只有事件行那条复位路径。
- 第三处是证据口径：`复位后保存只写该行的深路径 unset` 只在**不忠实替身**下成立。真机 `SettingsFormModel.plan()` 对 `clear` 只在 `stored(field)`（`user` 层存在该字段）时才发 `unset`；用例的 `user` 恒为 `undefined`，真机在这个夹具里保存键会是禁用的、**一条写都不会发**。
- 上述三条全部落在本包 `tests` 与回执，不需要动 `src`：实现本体我逐条读过，未发现功能缺口。
- 机械面：本包 test `RC=0 / 231 passed / 15 files`（变异复原后再跑一次同读数）；typecheck `RC=0`；残留标记 / `.only` / 密钥全 CLEAN；改动全在本包。
- CONCERN ① 判定：**不使本票任何可观察完成不成立**（4.1 / 7.1 / 8.1 / 11.1 的可观察面都不依赖逐字段草稿面），按「承接共享面」处理，不作为驳回根据。

## 证据明细

### 机械读数（本人本轮跑出）

| 项 | 读数 |
| --- | --- |
| 开工前置 | `pnpm install --frozen-lockfile` → `Already up to date`（235ms，RC=0） |
| 本包 test（开工基线） | `RC=0`，`Test Files 15 passed / Tests 231 passed`（`/tmp/rev29-test.log`） |
| 本包 test（变异全部复原后） | `RC=0`，`15 files / 231 tests`（`/tmp/rev29-test2.log`） |
| 本包 typecheck（两次） | `RC=0`（`tsc --noEmit`，`/tmp/rev29-tc.log`、`/tmp/rev29-tc2.log`） |
| 残留标记 | CLEAN：`src`+`tests` 对 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中 |
| 跳测标记 | CLEAN：对 `\.only(\|\.skip(\|it\.todo\|describe\.todo` 0 命中 |
| 密钥 | CLEAN：无 `sk-` / `ghp_` / 私钥块 / 硬编码 key 赋值 |
| RED 证据 | 存在且与回执一致：`.kiro/specs/.../logs/impl-2.9-red.log` → `1 failed (1 file) / 9 failed | 222 passed`；失败名逐条与 impl §2 的 9 条吻合（非环境失败） |
| GREEN 证据 | `impl-2.9-green1.log`（1 failed，收尾窗口）→ `green2.log` / `final-test.log`（`15 passed / 231 passed`）；与我的复跑同读数 |
| 边界 | WITHIN：本票 4 个文件全在 `packages/dsh-session-notification`（`src/client/components/settings/notifications-section.{tsx,module.css}`、`src/client/i18n/index.ts`、`tests/client/components/settings/settings.spec.tsx`）；另 3 个未提交文件（`src/client/index.ts`、`tests/client/client-inject.spec.ts`、`tests/stubs/ui-primitives.ts`）mtime 15:23/15:49/15:50 属 2.8，本票 4 个文件 mtime 16:35 |
| 共享面 | 本包零改动可归因；`packages/dsh-plugin-shared` 的未提交改动 mtime 16:09–16:49，晚于/交叠 2.9 窗口，按「另有评审在判共享面」不归因本票 |
| 复原 | 三文件 md5 前后一致：`015df402b1f05747159a9742596ef71a`（tsx）、`a981654eba9286e15b498021c684ede7`（i18n）、`192760f41813c2958241227fccc610d9`（spec）；`git status --porcelain -- packages/dsh-session-notification` 回到原 7 个 M，无新增文件 |

### 判据 → 实现位 → 用例

| 判据（任务/需求） | 实现位 | 用例（`tests/client/components/settings/settings.spec.tsx`） | 断言性质（我的判定） |
| --- | --- | --- | --- |
| 三行事件各成字段行、各带复位；试听/上传/清除留字段区操作位（2.9 / 4.1） | `notifications-section.tsx:334-355`（每行 `SettingsFieldRow`）+ `:357-412`（`.fieldActions`） | `:314`、`:353`、`:364` | **真实**：DOM 计数 + 真实 `Switch`/按钮；M1 打红，计数不是常量互比 |
| 标签数 = 复位按钮数 = 4（4.1） | 共享 `settings-field-row.tsx:366-487`（每行一枚 `SettingsResetButton`） | `:380-386`（`fieldLabels()`=4、`resetButtons()`=4、逐枚文案 `恢复默认`） | **真实但计数标记见 FYI-1**：数的是 DOM 节点；数字行的 `data-settings-field-label` 由本包替身自加（见「承接项」F1） |
| 嵌套键用 `path` 登记（2.9） | `notifications-section.tsx:93-101` `path: [kind,'enabled']`；`:115-120` 字段表 | `:440-466`（逐条断言 `path`/`kind`，并断言 label/hint 只是字典键、无中文） | **真实**；M6（改成 `[kind]` 单段）→ 3 failed |
| 写入仍先进草稿，保存时一次深路径落地、兄弟键不改写（6.1 / 2.9） | 卡只调 `actions.edit/reset`（`:322-330`、`:346-354`）；共享 `plugin-config-page.tsx:210-250` 投影展开单段 op | `:331-340`（点击零写）、`:423-438`（保存一次 `set ['completed','enabled']`，兄弟键不变） | **真实**；M2（onEdit 后 `actions.save()`）→ 4 failed |
| 复位只改草稿（4.4） | 事件行 `:351-354`、音量行 `:327-330`，均只调 `actions.reset` | 事件行：`:401-411`（零写、控件回默认）；**音量行：无用例** | 事件行**真实**（M4b → 2 failed）；音量行 **M4（onReset 后 save）→ 全绿，零守护** |
| 默认态复位禁用、偏离态可点（4.2/4.3） | 共享 `config-field-specs.ts:215-218` `isAtDefault` + `settings-field-row.tsx:484` | `:388-399` | **真实**；M1 打红 |
| 开关显示**已保存取值**（2.9 / 3.1 的显示面） | `:149-158` `configValuesOf` 读 `raw[kind]` 叶值；`:195-214` 本地草稿 | `:314-329` 只覆盖默认 `true` 的夹具；`:423-438` 保存后的 `false` 又被本地草稿掩盖 | **叶值读取零守护**：M3/M3b → 23/23 全绿 |
| 只读部署全禁用（`writable=false`）（设计 361） | `:183` `disabled = !state.writable \|\| state.saving`，接入音量行/事件行（含复位）/试听/上传/清除 | `:469-493` | **真实**：音量、3 开关、3 试听、3 上传、3 复位、清除逐项断言；M5（去掉 `writable`）→ 1 failed |
| 越界不落草稿 + 独立非法原因（8.1 任务口径 / 2.8 承接） | 共享 `config-field-specs.ts:141-167` `parseDraft`；`:77-85` `min/max`；`:303-310` 行文案拆句 | `:266-278`（150/101/-1/abc/0x10/1e3 零写）、`:280-304`（0/100/`" 50 "`）、`:497-501`（独立原因） | **真实**（2.8 驳回项 1/2 已闭合：0/100/`" 50 "`/101/abc 都有） |
| 文案全部取词（11.1） | `i18n/index.ts` 新增 7 键 zh/en；规格只带 `labelKey`/`hintKey` | `:440-466`、`:527-554` | **真实**：源码非注释中文 0 命中；键集覆盖与 zh/en 一致有用例 |
| 7.4 平级 / 7.1 互不改写 | 四行同处 `.rows`，无分组标题、无插件级开关行；`src/behaviors/config.ts:71-76` 无插件级 `enabled` | `:314`（3 group/3 switch）、`:423-438`（只写被编辑字段的深路径） | **部分**：本包无插件级 `enabled` 字段可「互不改写」；见「承接项」F2 |

### 变异自证（只在本包内；`cp → 改 → 跑 → cp 回 → md5`）

| # | 变异 | 运行 | 结果 | 判定 |
| --- | --- | --- | --- | --- |
| M1 | `completed` 事件行改回自绘 `role="switch"`（不再走 `SettingsFieldRow`） | `vitest run tests/client/components/settings/settings.spec.tsx` | **3 failed**（含 `:380` 的 4=4 计数；行内不再有共享标签/复位） | 计数判据对「改回自绘」敏感 ✓ |
| M2 | 事件开关 `onEdit` 里追加 `actions.save()`（绕过草稿、即时写） | 同上 | **4 failed**，首条即 `开关可拨动且只进草稿`（`mutateCalls` 0 → 1） | 需求 6.1 的草稿面有真实守护 ✓ |
| M3 | `configValuesOf` 改回对象读法（`raw[kind].enabled`，叶值为 boolean 时回落默认） | 同上 | **23 passed** | **零守护**（见阻断项 1） |
| M3b | 更彻底：`enabledOf` 恒返回 `CONFIG_DEFAULTS[kind].enabled`（完全无视已保存叶值） | 同上 | **23 passed** | **零守护确认**（三行开关恒「开」也不红） |
| M4 | 音量 `onReset` 追加 `actions.save()`（复位即写盘） | 同上 | **23 passed** | **零守护**（见阻断项 2） |
| M4b | 事件 `onReset` 追加 `actions.save()` | 同上 | **2 failed**（`点复位只改草稿`、`复位后保存…`） | 事件复位路径有守护 ✓ |
| M5 | `disabled = state.saving`（忽略 `state.writable`） | 同上 | **1 failed**（只读禁用用例） | `writable` 接线有守护 ✓ |
| M6 | `path: [kind]`（去掉 `'enabled'` 段） | 同上 | **3 failed**（`:413`、`:423`、`:440`） | 深路径登记有守护 ✓ |

复原后复跑基线：`RC=0 / 231 passed / 15 files`；typecheck `RC=0`。

### 边界

- 本票改动 = 4 个文件，全在 `packages/dsh-session-notification/**`；`src` 侧只碰 `settings/notifications-section.{tsx,module.css}` 与 `i18n/index.ts`，未碰 `src/shared/**`、未碰 `src/behaviors/**`（schema 与 `getConfig()` 仍是嵌套真 scope，与本票读取面无冲突）。
- 未改共享包、未改其他包、未改 `docs/**` / `scripts/**` / `tasks.md`（`tasks.md` 的 M 是别的票）。
- 工作区里 `dsh-plugin-shared`、`dsh-cost-panel`、`dsh-open-design-mcp` 的未提交改动来自并发代理（共享面改动 mtime 16:09–16:49，晚于本票收尾 16:38），不能归因本票。
- 说明：本票的 test 只经 `vitest` 的 `ui-primitives` 替身跑（`vitest.config.ts` 的 `stubs: ['ui-primitives']`），下面 F1 与阻断项 3 都由此而来。

### 承接项 / 非阻断判断

**F1（Suggestion）`4 = 4` 的「4」对数字行依赖替身属性。** 真机 `SettingsValueField`（`lib/index.js:6773-6800`）渲染的是 `<label className=...>`，**不带** `data-settings-field-label`；该属性只由本包替身 `tests/stubs/ui-primitives.ts:171`（以及共享替身 `:127/:181`）自加。生产 DOM 里这个计数标记只有 3 个（三行布尔行由共享 `nativeFieldOf` 自绘）。M1 仍能打红（删一行掉两个标记），所以判据不是空转；但「4」是夹具属性而不是生产可观察标记。**建议**：计数改 `[data-settings-field-row]`（共享行根标记，生产存在，见 `settings-field-row.tsx:479`）或改按可见标签文本计数。

**F2（承接 spec 歧义）需求 7.4 的「启用字段」在本包没有承载物。** `src/behaviors/config.ts:71-76` 只有 `volume` + 三行 `{enabled}`，没有 open-design 那种插件级 `enabled`；design 对 session-notification 的文件计划（`design.md:170-173`）与 SC-03 核对要点（`ui-design.md:34-41`）也只写「三行事件各自字段行」，未要求另加启用字段行。因此 7.1「行开关与启用字段互不改写」在本包成立的方式是**不存在可被改写的启用字段**（卡不读不写宿主插件行开关），7.4 的「带说明文案」也无落点。这与 impl CONCERN ⑤ 是同一处。**请控制器确认**：若期望本包另加插件级 `enabled`，那是 spec 缺项（需回需求）；若否，把 7.x 的 traceability 行限定到 cost-panel / open-design。

**F3（承接共享面）CONCERN ①「单字段草稿面仍缺」判定：成立，但不阻断本票。** 依据：`ConfigCardProps` 只有整页 `state.value`（`plugin-config-page.tsx:69-73`），确实没有 `field(field)` 面；卡因此本地维护草稿（`notifications-section.tsx:16-17`、`:184-219`）。可观察后果只有一个：**外部推值落在同一字段时**，本地草稿被已保存值覆盖，而宿主模型的 staged 草稿仍在（`:205-214`），可能出现「界面显示 A、保存写 B」；同类边缘还有「复位后显示的默认值 vs 来自 base 层的真实偏离值」。这两条都不触及本票的可观察完成（4.1 计数/禁用、7.1 互不改写、8.1 形态、11.1 取词都不依赖逐字段草稿面），故按承接处理：由共享面补「按字段读取面」（或 `ConfigCardState` 加法）+ 后续 4.x 断言。**REMEDIATION（承接）**：在共享面加 `field(field)`（或按字段的 draft 文本读面）后，删本包两份本地草稿；在此之前不要在 2.9 追加「草稿显示与已保存值强一致」类断言（当前面无法成立）。

**F4（Suggestion）CSS 注释漂移。** `notifications-section.module.css:6` 仍写「5 个按钮（3 个「试听」+「上传」+「还原」）」，实际是 3 试听 + 3 上传 + 条件清除（`KEY.clear`），且没有「还原」。就地改注释即可。

**F5（FYI）测试名的「显示已保存取值」比断言宽。** `:314` 的用例名声称覆盖已保存取值，夹具却全是默认 `true`；这与阻断项 1 是同一缺口，修阻断项 1 时把名字与夹具一起对齐。

### 必修项

**阻断（REJECTED，全部落在本包 `tests/client/components/settings/settings.spec.tsx` 与回执口径，无需动 `src`）**

1. **补叶值读取的守护（M3/M3b 全绿是硬证据）。** 现状：`configValuesOf` 读错或完全不读已保存叶值时，`231` 用例全绿，三行开关恒显示「开」。**改法**：把 `:314` 改造成两组夹具，或新增一条用例：
   - 夹具 A（默认）：三行 `aria-checked="true"`（保留现有断言）；
   - 夹具 B：`makeScope({ ...structuredClone(CONFIG_DEFAULTS), completed: { enabled: false } })`，断言 `switchOf('completed')` 的 `aria-checked === 'false'`、`question`/`approval` 仍 `'true'`，且 `resetOf('completed').disabled === false`（已保存值偏离默认 → 复位可点）；
   - 再补一条「保存后显示跟随新叶值」：M3 的掩盖来自本地草稿，故夹具 B 直接验初始渲染即可；若想同时验保存后，断言 `scope.getSnapshot().value.completed.enabled === false` 后 `switchOf('completed')` 仍 `'false'`。
   验收：把 `enabledOf` 改成恒返回默认值（M3b）后该用例必须红。

2. **补音量行的「复位只改草稿」守护（M4 全绿是硬证据）。** 需求 4.4 对每个字段成立，现在只有事件行有断言。**改法**：新增一条：
   ```
   const scope = makeScope()
   renderRegistered(applyAndCapture(scope))
   fireEvent.change(volumeInput(), { target: { value: '40' } })
   expect(resetButtons()[0]!.disabled).toBe(false)
   fireEvent.click(resetButtons()[0]!)
   expect(scope.mutateCalls).toHaveLength(0)      // 未保存前不写盘
   expect(volumeInput().value).toBe('80')          // 草稿回默认（CONFIG_DEFAULTS.volume）
   expect(resetButtons()[0]!.disabled).toBe(true)
   ```
   验收：把音量 `onReset` 追加 `actions.save()`（M4）后该用例必须红。

3. **把「复位后保存 → 深路径 unset」的证据改成真机语义（不忠实替身）。** 现状证据：真机 `SettingsFormModel.actions().resetField`（`lib/index.js:7039-7046`）只登记 `clear:true`，`plan()`（`:7103-7130`）对 `clear` **只在 `stored(field)`（`user` 层有该字段，`:7166-7173`）时**才产出 `unset`；而测试夹具 `makeScope` 的 `user` 恒为 `undefined`（`:78-85`），替身 `plan()` 又对 `clear` **无条件**产出 `unset`（`tests/stubs/ui-primitives.ts:434-437`）。因此该用例断言的行为（保存发一条 `unset`）在真机同夹具下**不会发生**（`shell().dirty` 为假，保存键禁用）。**改法（二选一，推荐 a）**：
   - a. 忠实化：`makeScope` 接受 `user` 层；`:413` 的夹具传 `user: { approval: { enabled: true } }`（照共享面真机用例 `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:645` 的形态）；同时给本包替身的 `plan()` 加 `stored(field)` 闸门（用投影后的 `user` 存在性），`resetField` 的 `text` 用 `spec.format(baseValue(field))`。改完 M4b 仍应打红。
   - b. 不改替身：把断言降级为「复位只登记清除、保存前零写；存在 `user` 层覆盖时保存以深路径 unset 落地」并把这条显式标成「宿主模型侧契约（由共享面用例守护）」，同时不要在回执里把它当作 `:329` 的唯一闭合证据。

**承接（不阻断 2.9，需控制器分派）**

- **F3 / CONCERN ①**：共享面补按字段草稿读取面（见上 REMEDIATION），本包删本地草稿；承接票建议 4.3 或共享面小改。
- **F2**：7.1/7.4 在本包缺插件级启用字段，属 spec 口径问题；请控制器裁决「补字段」还是「限定 traceability 范围」。
- **F1**：4=4 的计数标记对数字行依赖替身，属判据口径打磨，可与 4.3 的「取值等于已保存值」断言同批处理。

**非阻塞（Suggestion，可同批）**

- **F4**：`notifications-section.module.css:6` 注释「5 个按钮…还原」与现状不符，就地改。
- **F5**：`:314` 用例名与断言范围对齐（与阻断项 1 同一处）。

### 附：我读过的关键实现位（供控制器复核）

- `notifications-section.tsx:93-101`（`path`）、`:115-120`（字段表）、`:149-158`（叶值读取）、`:184-219`（本地草稿 + 回填）、`:315-331`（音量行）、`:334-355`（事件行）、`:357-412`（字段区操作位）、`:303-310`（行文案）。
- 共享：`settings-field-row.tsx:366-487`（行 + 常驻复位）、`config-field-specs.ts:141-167/215-218`（解析与默认比较）、`plugin-config-page.tsx:210-250`（深路径投影）。
- 真机：`lib/index.js:6718`（`SettingsForm`，`blocked = !dirty || invalid || saving`）、`:6773-6800`（`SettingsValueField`，无 `data-settings-field-label`）、`:7039-7046`（`resetField`）、`:7103-7130`（`plan`）、`:7170-7173`（`stored`）。
- 替身：`tests/stubs/ui-primitives.ts:166-194`（`SettingsValueField` 自加标记）、`:332-450`（`SettingsFormModel`，`plan` 无 `stored` 闸门）。
