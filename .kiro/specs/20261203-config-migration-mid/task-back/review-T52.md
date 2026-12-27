---
STATUS: APPROVED
TASK: T52
RC: test 0（32 files / 645 passed）/ typecheck 0 / oxlint 0（0 warnings, 0 errors）/ oxfmt 0
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/review-T52-test.log、review-T52-typecheck.log、review-T52-oxlint.log、review-T52-oxfmt.log
---

# 评审单 T52 · dsh-open-in-editor 测试改写

## 结论

**APPROVED**，无 Important。51 条 test 红 + 3 条 typecheck 红全部闭合，且**未发现靠放宽断言变绿**：
36 条是替身补类（合法修法），12 条是随卡面迁移整组失效的旧用例改写，2 条 fail-open 是 4.2
行为反转的必然重写，1 条是 2.2 新键进闭集白名单，3 条 service.spec 是精确全等换精确全等。
两处计数（effect 5→6、`configForms.get(NS)` 1→2）已逐一对源码核实为新契约的必然结果，不是
改期望值凑绿。

3 条 Suggestion 全部是**证据力/口径**问题（徽章断言结构性恒真、`key = 包名` 自证、stub 的 `as`
先例），不涉及行为错误，见 FINDINGS。

## 一、机械读数（评审者自跑，非采信回执）

| 项 | 命令 | RC | 读数 |
| --- | --- | --- | --- |
| test | `pnpm -C packages/dsh-open-in-editor test` | 0 | `Test Files 32 passed (32)`、`Tests 645 passed (645)` |
| typecheck | `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | `tsc --noEmit` 无输出 |
| oxlint | `npx oxlint --deny-warnings packages/dsh-open-in-editor` | 0 | `Found 0 warnings and 0 errors`（72 files / 119 rules） |
| oxfmt | `npx oxfmt --check packages/dsh-open-in-editor/tests` | 0 | `All matched files use the correct format.`（34 files） |
| 旧子槽（src） | `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-open-in-editor/src` | — | **0** |
| 旧子槽（tests） | 同上 `tests` | — | **0**（测试名/注释均含） |
| 旧子槽（全包） | 同上 `packages/dsh-open-in-editor` | — | 5，全部落在 `lib/client.js`（4）/`lib/client.js.map`（1）；`lib/` 被 `packages/dsh-open-in-editor/.gitignore:2` 排除、未跟踪，属陈旧构建产物，不在票面 `src/**`/`tests/**` 判据内 |
| 其它旧槽名 | `settings.plugins.tab` / `settings.plugin.item`（tests） | — | 0（src 仅 `contracts/slot-contract.ts:2,29` 座位与 `index.ts:18` 说明注释，票面允许） |
| skip/todo | `grep -rn '\.skip\|\.todo\|xit\|xdescribe' packages/dsh-open-in-editor/tests` | — | 原始 12 命中**全部是 `exit` / `exitCode` 子串误命中**；真实 `.skip`/`.todo`/`xit(`/`xdescribe`/`.only` = 0 |
| diff 新增行 `as` | `git diff packages/dsh-open-in-editor/tests` 仅 `+` 行 | — | **5 行**，全在 `tests/stubs/ui-primitives.ts`：4 行取值收窄（:465/:484/:538/:542）+ 1 行 `as const`（:468） |
| diff 新增行 `any` | 同上 | — | 0 |
| diff 新增行 `@ts-expect-error` | 同上 | — | 0 |
| 边界 | `git status --porcelain packages/dsh-open-in-editor` | — | 本票 5 个 `tests/**` 文件为 `M`；`M src/client/index.ts`（mtime 00:19）、`M …open-in-editor-settings-card.tsx`（23:50）、`?? src/client/components/settings/register.ts`（00:13）均早于本票测试改动（00:48–00:57），且已由 review-T33 / review-T42 记录为既有改动；无 staged、无新提交 |
| HEAD | `git log --oneline -1` | — | `75241d6d feat(open-in-editor): 配置页字段表与字典键` |

测试条数对账（基线 → 当前）：

| 文件 | 基线 | 当前 | 差 | 落点 |
| --- | --- | --- | --- | --- |
| `client-index.spec.ts` | 22 | 20 | −2 | 删 S1/S1b/S1c/S1d（4 条座位协商），加「按包槽恰一条」「缺 configForms 仍注册」（2 条） |
| `settings-card.spec.tsx` | 12 | 8 | −4 | 旧实时写入/行内反馈/快照重渲染/`data-last`/卡头 fail-open 整组删除，保留 8 条新卡面行为断言 |
| `locales.spec.ts` | 16 | 16 | 0 | L1d 白名单 +3 键（闭集仍是闭集） |
| `menu/service.spec.ts` | 6 | 6 | 0 | 3 条 inject 面断言改精确全等 |
| `menu/service-face.spec.tsx` | 20 | 20 | 0 | **未改**，16 条红随替身补类自愈 |
| 合计 | 651 | 645 | **−6** | 即上两行的 −2 与 −4 |

基线复现（评审者读取实现者留存的 `T5.2-baseline-test.log` 并对齐 review-T42）：
`Test Files 5 failed | 27 passed`、`Tests 51 failed | 600 passed`、`SettingsFormModel is not a constructor` 恰 36 次。
51 的构成：client-index 19（17 构造失败 + 2 旧 fail-open）/ service-face 16（全构造失败）/
service.spec 3（全构造失败）/ settings-card 12 / locales 1。与回执「36 = 17+16+3，另 12+1+2」逐项吻合。

## 二、六条判定

### 1. 变绿是靠修替身还是靠放宽断言 → 修替身 + 迁移失效断言改写，无一条靠放宽

- **36 条构造失败**：`tests/stubs/ui-primitives.ts` 补 `SettingsFormModel`（:290），与
  `dsh-cost-panel/tests/stubs/ui-primitives.ts:749` 起同名类逐字同款；另补 `Button`（:220）供共享
  `SettingsResetButton` 使用。这是补齐测试替身，属允许的「按新契约补替身」，不是断言改动。
  client-index 17 / service.spec 3 在新类补上后显形为「inject 面仍列旧槽」，由精确断言收口；
  service-face 16 条无断言可改，**文件未动**即转绿，反证了缺口在替身侧。
- **12 条 settings-card**：整文件重写。逐条核 `-`/`+` 行，删除的旧断言都属迁移后不再存在的契约：
  实时写回 `scope.set`、行内「已更新/更新失败」、快照静默替换/广播重渲染、`data-last` 行锚、
  卡头 `（OpenInEditor）`/`v0.12.0`、卡级 `scope` 缺席 fail-open。保留下来的行为没有一条被换成
  `toBeDefined` 或删关键 expect；新增的 8 条见第 2 点。
- **2 条旧 fail-open**（S6b 与 `· fail-open`）：由「零注入 / 零注册」反转为「按包槽恰一条注入、
  `factory()` 后 `registerCalls` 恰 1」，是 4.2 把注册移到早退之前的**行为反转**，不是宽松化。
  反转后的断言比旧断言更具体（点名槽 + 注册 meta + effect 数）。
- **1 条 locales**：L1d 是闭集锁（`Object.keys(zh)` 与 expected 全等），只把 2.2 新增三键补进
  `CARD_KEYS`；actual 侧仍须逐字命中，未放宽为子集判断。
- **3 条 service.spec**：`arrayContaining` + `toHaveLength(3)` → `toEqual([两个新槽])`，
  强度持平且更精确（顺序也钉住）。
- **两处计数**：见第 4 点。
- 新增行里唯一两处「弱形态」——`settings-card.spec.tsx:265` 的 `toBeTruthy()` 紧跟在 :264 的
  逐字 hint 断言之后（重复确认 `getByText` 在场）；:313 的 `not.toContain` 是新增的负向文案守卫。
  两者都不是「以弱代强」，也不是删掉强断言的替代品。
- 6 条减少的落点见上表，非静默减测。

### 2. 卡测试是否真守行为 → 四项均有真实渲染断言，非 mock 空转

| 票面要求 | 断言位置（`settings-card.spec.tsx`） | 判读 |
| --- | --- | --- |
| 三项字段数/行序 | :173–:186：字段行 = 标签数 = 复位按钮数 = `BOOLEAN_FIELDS.length`；每行恰 1 枚复位；`fieldRows.map(fieldOfRow) === FIELD_NAMES`；`aria-checked` 恰 `['true','true','true']`（三个字面量同时把「恰 3 项」钉死） | 真实 DOM，行序/缺漏/重排都会红 |
| 编辑只调 `actions.edit` | :194–:208：`edit` 恰 1 次且实参 `('showMenuItems', false)`；`reset`/`save` 0 次；**同时**断言渲染态 `aria-checked` 由 true 变 false、已保存 `value` 未变 | mock + 真实渲染双证，不是只数调用次数 |
| 复位只调 `actions.reset` | :210–:224：`reset('showMenuItems')` 恰 1 次；`edit`/`save` 0 次；**同时**断言控件回到默认、该行复位按钮变禁用（共享 `isDraftAtDefault` 真逻辑） | 同上 |
| 联动禁用与恢复、第三项草稿保留 | :254–:283：第三项 `disabled`；说明位逐字等于 `fmt(zh[disabledReason], {field: zh[menuLabel]})`；重开第二项后第三项 `disabled=false` 且 `aria-checked` 仍 `'false'`；随后点击才发 `edit('showWorkspaceEditorRows', true)` | 判据走真实共享字段行与卡内 `menuOnOf`，草稿保留是真实重渲染结果 |
| 无覆盖徽章/空徽章容器 | :300–:315：行内 `[data-tone]` 0、`[data-host-field-badge]` 0、`[data-tone]:empty` 0；正文不含「已覆盖」「已更新」 | **在本包 stub 下结构性恒真**，证据力弱，见 FINDING 1；行为本身由共享字段行保证 |

另：:238–:251 的只读/保存中用例对 `writable:false` 断言了开关与复位按钮全禁用，对 `saving:true`
只断言了开关全禁用；复位按钮在 saving 下同样由 `editable = writable && !saving` 禁用，但未显式断言
（低价值 Suggestion 3）。

没有发现「用 mock 调用次数替代真实渲染结果」的空转：所有动作 mock 断言都配有 DOM 断言；唯一的
纯 mock 断言（`save` 0 次）另有 :191「不存在名为『保存』的按钮」兜底。

### 3. 注册断言反转四项 → 精确断言，不是「不含某些键」的松散判断

- **按包槽恰一条**：`client-index.spec.ts:312–:314`，`slotsUsed` 全量 `toEqual([bundle, header])`，
  并单独 `filter(bundle).toHaveLength(1)`。这同时封死了「聚合 Tab / 子槽再出现」的第二条渲染路径。
- **key = 包名 / locale = 命名空间**：`:324–:330` 用 `toEqual({ name, key, locale })` **三键全等**
  （三键全等本身就证明无 `id`/`order`/`tab`），且 locale 写**字面量**
  `'heavenzhen999-dsh-open-in-editor'`；另 `:332–:334` 三条 `toBeUndefined()` 显式点名。
  key 用 `PLUGIN_PACKAGE_NAME` 常量（见 FINDING 2 的强度保留）。
- **缺 `configForms` 仍注册**：`:337–:351` 断言 `apply` 不抛、注入面恰 `[bundle]`、`factory()` 后
  `registerCalls` 恰 1 且 meta `{name, key, locale}` 命中、安装期 effect 恰 4。这是**注册调用本身**
  被断言，不是旁路判断。
- service.spec 侧（真 cordis 树）`:148`、`:180`、`:188` 三处同样是精确全等 `[bundle, header]`。

### 4. 两处计数更新是否被悄悄重设 → 均为新契约的必然结果，已逐一对源码核实

- **effect 5→6**：`src/client/index.ts` 现有 6 个 `ctx.effect`：:124 字典、:143 服务 provide、
  :155 session-path、:174 **设置卡注册**、:183 头部菜单、:207 工作区菜单。第 6 个是 4.2 新增的
  设置卡注册 effect，T52 只是把期望值从 5 改成 6；`client-index.spec.ts:425`、`:454` 仍是**精确等值**，
  不是 `toBeGreaterThanOrEqual`。
- **`configForms.get(NS)` 1→2**：`index.ts:133` 顶层为主菜单取一次；shared
  `plugins-config-slot.ts:90` 注册期为表单模型取一次。`client-index.spec.ts:386–:388` 断言总次数
  **恰 2** 且两次实参都是 `NS`；设置翻转后 `:407` 再次断言仍恰 2，仍守「渲染/scan 内不得再 get」。
  这不是「为了让测试绿而改期望」，是注册改经 shared 后的必然计数。

### 5. 替身里的 5 行 `as` → 4 行收窄 + 1 行 `as const`，与 cost-panel 同款，不构成本票新增类型缺口

- 逐行：`ui-primitives.ts:465`（`snapshot.value as Readonly<Record<string, unknown>>`）、
  `:484`（`snapshot.base as …`）、`:538`（`snapshot.value as …`）、`:542`（`snapshot.user as …`），
  以及 `:468` 的 `{ kind: 'clear' as const }`（const 断言，不是类型逃逸）。
- 与 `dsh-cost-panel/tests/stubs/ui-primitives.ts:749` 起的同名类逐字同款（含注释）；同一份类目前在
  cost-panel / git-worktree / open-design-mcp / session-notification / shared / open-in-editor
  六个包各存一份（单个 200–300 行）。
- 成本：共享注册器的类型契约以官方 `SettingsFormModel` 为准做 `tsc`，而测试运行期被 vitest alias
  换成替身——**替身与官方 API 漂移不会被 typecheck 发现**，只能靠 `as` 抹平；风险集中在
  `SettingsFormScope` 快照的 `value/base/user` 形状变化。
- 口径建议：本票按票面「照同款实现」逐字复制，属先例同款，不判违规；但应**与 cost-panel 同步立口径**
  （见 FINDING 4），不要继续在第七个包里复制。

### 6. 早退之后的菜单注入断言仍绿 → 保留，且未被顺手改弱

- S2–S5（头部菜单 register spec / 注入面 / 设置变更 dispose+重注册 / S3b）与 S8a–S8i（工作区行
  装配、native 探针、双布尔门、locale 订阅）全部还在；`git diff` 对它们的改动只有**两处计数**
  （S8a 的 effect 5→6、设置翻转用例的 get 1→2），断言主体未动。
- S8a 仍逐项断言 deps 面：`workspaces.list` 空、`enabled()`/`editorRows()` 为真、`items()` 空、
  `nativeSlotPresent()` 假、`subscribeNativeSlot` 返回函数、`workspaceT('rename') === 'rename'`；
  S8h/S8i 仍断言真实 `ctx.locale.subscribe` 的正向/裁剪两支。
- `makeCtx` 的 `locale.bind` 替身由「所有 NS 都查本包 zh」改为「只有本包 NS 查本包字典，其余返回
  键原文」，语义更接近真机（本包只注册本包 NS），且 S8 的行文案断言取键原文，未因此变弱。
- `service.spec` 的真 cordis 树侧仍以精确全等 `[PLUGINS_BUNDLE_CONFIG_SLOT, CONVERSATION_SESSION_HEADER_UTILITIES_SLOT]` 断言早退前后的注入面。

## 三、FINDINGS

### Important

无。

### Suggestion

**1. 「无覆盖徽章/空徽章容器」断言在本包替身下结构性恒真（证据力弱，非行为错误）**

- 证据位置：`settings-card.spec.tsx:300–:315`；`tests/stubs/ui-primitives.ts` 的导出面（:19–:290）
  没有 `Tag`，也没有 `SettingsValueField`；共享 `settings-field-row.tsx:459–:469` 的徽章分支只在
  **非 native** 字段走 `SettingsValueField` 时存在，且 `overridden` 被硬编码为 `false`；本卡三项全为
  `boolean`，走 `nativeFieldOf`（`settings-field-row.tsx:304–:356`），该分支根本不渲染徽章节点。
  因此 `[data-tone]` / `[data-host-field-badge]` / `[data-tone]:empty` 在本文件里恒为 0，即使卡侧
  行为改变也无法让它变红（除非有人 import 不存在的 `Tag` 导致运行期报错，那是另一种红）。
- 该行为真正的护栏在共享包：`packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:351–:357`
  （替身有 `data-host-field-badge` 分支，字段收到 `data-overridden="false"`）。建议在本包用例注释里
  写明这一点，或把本包这三条改为「引用共享层结论」的冒烟，不要把它当作卡级行为证据。
- 不判 Important：卡侧确实**没有**任何徽章渲染路径（`OpenInEditorSettingsCard` 不传 `overridden`，
  三项全 native），需求 5.1/5.2 的行为成立；只是本包这条断言的证明力为零。

**2. `key = 包名` 用生产常量自证，未独立校验包名**

- 证据位置：`client-index.spec.ts:326`、`:346` 用 `PLUGIN_PACKAGE_NAME`；该常量只有
  `src/client/components/settings/register.ts:45` 一个字面量，测试内 `grep '@heavenzhen999/dsh-open-in-editor'`
  为 0。若常量与 `package.json:2` 漂移，本测试与生产注册会一起错，宿主按包名找不到槽，测试仍绿。
- 4.2 的 review 已核过「常量逐字等于 package.json:2」，所以不是未验证，只是 T52 的断言不是独立证据。
  建议后续在 `client-index.spec.ts` 用字面量断言 key（与 locale 的处理一致），或从 `package.json`
  读 `name` 对比。

**3. 「只读/保存中」用例对 `saving` 只断言开关，未断言复位按钮**

- 证据位置：`settings-card.spec.tsx:238–:251`。`writable:false` 分支同时断言 `switches` 与
  `resets` 全禁用；`saving:true` 分支只断言 `switches`。卡侧 `editable = writable && !saving`
  会一并禁用复位按钮，行为正确，只是缺一条断言。可按票面「只读/保存中全禁用」补齐一行
  `expect(resets().every((b) => b.disabled)).toBe(true)`。

**4. 替身 `as` 先例应与 cost-panel 同步立口径，避免第七份复制**

- 证据位置：`tests/stubs/ui-primitives.ts:465/:484/:538/:542`（4 行收窄）、`:468`（`as const`）；
  同款类已存在于 6 个包（`wc -l`：cost-panel 878、git-worktree 897、open-in-editor 419（含其它面）、
  shared 534、session-notification 464、open-design-mcp 462）。
- 建议：把 `SettingsFormModel` + 其消费面抽成共享测试工具（或至少立一条「替身 API 变更必须同步
  cost-panel」的口径），本票不为此改动，但不要无声地接受第 7 份。

## 四、REMEDIATION

不适用（APPROVED，无驳回项）。上述 4 条 Suggestion 可作为后续票的可选跟进；其中 FINDING 1 建议
在本票内以一行注释补记证明力边界（不改断言也可），FINDING 2 建议并入 6.2 版本/文档票时顺手补字面量。

## 五、SUMMARY

T52 的 5 个 `tests/**` 文件改动与票面四项可观察完成一一对应：注册断言四项精确反转、缺配置服务仍
注册且断言到注册调用本身、卡测试覆盖三项字段数/只改草稿/联动禁用与草稿保留/无徽章、旧子槽名与
卡头版本断言归零且不悬空。机械门禁全绿（test 645/645、typecheck、oxlint、oxfmt），51+3 条红全部
闭合且无一条靠放宽断言。两处计数更新已按源码证实为新契约必然结果。剩余问题仅为证据力与口径
（徽章断言恒真、key 自证、saving 下复位未断言、替身复制成本），不构成阻塞。
