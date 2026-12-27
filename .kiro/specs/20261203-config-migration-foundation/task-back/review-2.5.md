---
STATUS: APPROVED
TASK: 2.5
RC: 0
EVIDENCE: task-back/impl-2.5.log
---

## 变更摘要

- 判定 APPROVED：切槽与卸旧在同一改动内完成，两条可观察完成都有**真实行为**断言（不是常量字符串自证）；旧路径在本包零引用零定义；`inject` 保留 `configForms`，disposer 真挂在 `ctx.effect` 上；替身只补注册期实际加载的最小面，变异自证会红。
- 判据 A（包详情页在描述之后渲染配置页）：注册走 `registerBundleConfigPage`（`src/client/components/settings/register.ts:51-56`），槽 key 逐字取包名（`:30`），宿主的渲染位次已实测确认（DSH 仓 `PluginManagerPage.tsx:811` 描述 → `:819-823` `data-plugin-config` 段 slot → `:827` 行列表），且 `entryKey` 用 `pkg.name`（`:822`），与 `PACKAGE_NAME` 同值。
- 判据 B（聚合 Tab 里不再出现该包）：旧注册只用 `PLUGINS_SETTINGS_ITEM_SLOT` 这一条通路，本包已整段删除（`register.ts` diff 删掉 `registerPluginsSettingsCard` 调用），用例对「旧槽无条目」与「旧槽声明零读取」双向取证。
- 中间态（空 `fields`）不是空壳卡：注册期 `new SettingsFormModel(scope, [])` 是真构造（shared `plugins-config-slot.ts:89-93`），整页走 `FormConfigPage`（`plugin-config-page.tsx:143-174`），卡作为宿主表单子节点仍渲染自身全部内容——`register.spec.tsx:167-177` 就是在页面里找到卡内的「展开」/「配置 JSON」/「保存并注册」并真点保存的。副作用是宿主保存行与卡自绘动作行并存且前者恒禁用，实现者已在回执 CONCERNS 1 披露、归 2.6。
- 发现（不阻塞）：① spec 面——没有任何任务显式承接本包 `fields` 表的字段行化，2.6 的可见完成只写到「启用字段独立成行」，可被自绘行满足；② disposer 接线无判别力用例；③ `registerSettingsCard` 名称与「配置页注册点」语义漂移。

## 证据明细

### 机械检查（读数均为本人本轮跑出）

| 项 | 结果 |
| --- | --- |
| 开工前置 | `pnpm install --frozen-lockfile` → `Already up to date`（251ms） |
| 回归（本包） | PASS：`pnpm -C packages/dsh-open-design-mcp test` → **RC=0，20 files / 224 tests**（改动后与变异复原后各跑一次，两次同读数） |
| 静态（本包） | PASS：`pnpm -C packages/dsh-open-design-mcp typecheck` → **RC=0**（走真实平台 d.ts，替身不参与类型面） |
| 共享面 | PASS：`pnpm -C packages/dsh-plugin-shared test` → **RC=0，22 files / 282 tests**（未改共享包源码，仅确认依赖面绿） |
| 残留标记 | CLEAN：本包 `src` + `tests` 对 `\.only\|\.skip\|it\.todo\|describe\.todo\|test\.todo` **0 命中**；6 个改动文件对 `TBD\|TODO\|FIXME\|HACK\|XXX` **0 命中** |
| 密钥 | CLEAN：改动文件无私钥 / `sk-` / `ghp_` 形态 |
| 边界 | WITHIN：6 个改动文件全在 `packages/dsh-open-design-mcp`（含 `tests/stubs/ui-primitives.ts`，属本包测试面，见 §6） |
| 行数 | `git diff --stat -- packages/dsh-open-design-mcp` → **6 files changed, 423 insertions(+), 117 deletions(-)**；`--numstat` 逐文件：README 2/1、index.ts 7/7、register.ts 34/37、client-index.spec.ts 40/21、register.spec.tsx 106/49、ui-primitives.ts 234/2 |
| RED | VERIFIED：`impl-2.5.log` 实测 **5 failed / 219 passed**，失败正是 5 条新判据（client-index 2 条 + register 3 条），失败因由与实现者回执 §RED 逐字吻合 |

### 1. 任务验收面：判据 → 实现位 → 用例

| 判据 | 实现位 | 用例 | 断言性质 |
| --- | --- | --- | --- |
| 包详情页在描述之后渲染配置页 | `register.ts:51-56`（`registerBundleConfigPage`）+ `:30`（槽 key = 包名）；shared `plugins-config-slot.ts:94-104`（`inject('plugins.bundle.config')` + 注册项 `{name, key, locale}`）；`index.ts:95-98`（取 scope、注册、effect 持有） | `client-index.spec.ts:160`「apply 把配置页挂进宿主按包配置槽：槽 key 取包名、locale 取本包 NS、不带卡序」 | **真实行为**：在真实 cordis 树上跑真实 `apply()`，从 fake slots 的注册记录里取条目，断言 `meta.key === '@heavenzhen999/dsh-open-design-mcp'`、`meta.locale === NS`、`component` 是函数、且 `order`/`priority` 键不存在（`:165-169`） |
| 同上（页面确实能渲染，不是空壳） | `register.ts:50` 座位映射 + shared `plugin-config-page.tsx:143-174` | `register.spec.tsx:147`「宿主注入面 → 卡 props 的映射在注册点…」 | **真实行为**：只给宿主注入面 `{view:'page', t}` 就真渲染，等卡内状态行出现（`statusIdleHint`）、点「展开」、改「配置 JSON」、点「保存并注册」，断言 `commit` 收到 `{rawConfig, enabled:true}`（`:163-176`）；`t` 与 `commit` 都被真消费 |
| 设置弹窗的聚合 Tab 里不再出现该包 | `register.ts` 整段删掉旧注册（`git diff` 显示 import 与调用一并消失），全包旧名 0 命中 | `register.spec.tsx:139`「同一提交内卸旧：不再往聚合子槽注册，也不再读它的声明」 | **真实行为**：跑真实注册点后断言 (a) 旧槽 `PLUGINS_SETTINGS_ITEM_SLOT` 没有任何条目、(b) `slots.spec` 的读取记录为空 `[]`（fake 里显式记录，`:105-115`）——不是断言常量值 |
| （辅助）取数仍走 profile 条目 id、旧 `{scope}` 注入面不再挂 | `register.ts:48-56` 只传 `namespace: NS`，无 `scope` | `client-index.spec.ts:173` | **真实行为**：`configForms.get` 的入参集合恰为 `{NS}`，注册项上无 `inject` 键 |

结论：两条可观察完成**不是**常量字符串自证。唯一无法在包内取证的是「描述之后」这个位次，它由宿主渲染顺序决定，已按 DSH 源码实测（`PluginManagerPage.tsx:811` 描述、`:819-823` `plugins.bundle.config` 段、`:827` 行列表）落成外证；跨包层面的「只在一处出现」由 3.1 承接。

### 2. 旧路径是否真卸干净

- 本包内四名零命中：`grep -rn "registerPluginsSettingsCard\|PluginsSettingsTab\|PLUGINS_SETTINGS_CARD_ORDER\|PLUGIN_SHORT" packages/dsh-open-design-mcp` → **无输出，RC=1**。
- 全仓 `packages/*/src` 仍有引用，全部落在**别人边界**（不计本任务必修）：
  - `dsh-figma-mcp/src/client/components/settings/register.ts:18,57,63`、`contracts/slot-contract.ts:6-13`
  - `dsh-git-worktree/src/client/components/settings/register-settings-card.ts:24-26,86,88,92`
  - `dsh-open-in-editor/src/client/index.ts:30-33,249-255`
  - `dsh-prompt-hub/src/client/components/settings/register.ts:23-25,88-94`
  - `dsh-session-notification/src/client/index.ts:39-42,325-334`（本 spec 的 2.8 承接）
  - `dsh-ui-plus/src/client/components/settings/register.ts:21-23,75-82`
  - 定义侧 `dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:64,218` 与 `components/plugins-settings-tab.tsx:49`（末批删除，本 spec 范围外）
- 反向核对：本包测试仍 import `PLUGINS_SETTINGS_ITEM_SLOT`（`register.spec.tsx:22`），但只用于「旧槽无条目」的负向断言，属正当用法，不是残留注册路径。

### 3. `inject` 与 dispose 语义

- `inject` 仍含 `configForms`：`index.ts:40` `['locale','slots','configForms']`；用例 `client-index.spec.ts:146` 逐字钉住该数组，负向用例 `:184` 证明缺 `locale` 时真实 fiber 抛 `cannot get property "locale" without inject`。
- disposer 真会被调用：`registerBundleConfigPage` 返回真 disposer（shared `plugins-config-slot.ts:106-110`：删 map 条目 → `model?.dispose()` → 槽 `inject` 的注销函数）；`index.ts:98` 以 `ctx.effect(() => disposeCard, 'dsh-open-design-mcp: settings card')` 交出，cordis 的 effect 契约是「body 返回的 disposer 在 fiber 卸载时按逆序执行」（cordis 4.0.4 `src/fiber.ts:69-80` 类型注释、`:415-418` 重载），返回形态正确。
- 缺服务的 fail-open：`configForms` 是可选服务，缺它时注册**照常发生**、整页走默认值回退（`plugins-config-slot.ts:89-93` → `plugin-config-page.tsx:132` → `DefaultValuesPage:181-213`），不抛错。`slots` 缺失确实会在 `plugins-config-slot.ts:94` 抛 `TypeError`（旧实现这里是返回 `undefined` 的 fail-open），但 `slots` 在 `inject` 里（`index.ts:40`），cordis 注入守卫保证 apply 执行时它已在位，该路径正常不可达；`index.ts:97` 因此去掉了旧的 `disposeCard !== undefined` 守卫，与新注册器的 `() => void` 返回类型一致，由 typecheck 兜住。
- 附带观察（非阻塞）：`index.ts:96` 与 shared `plugins-config-slot.ts:89` 各 `get(NS)` 一次。宿主 `ConfigForms.get` 按 entryId 缓存同一只 form（DSH `packages/client/ui-settings/src/client/config-form.ts:285-293`），故不是两份真相——实现者 CONCERNS 2 的陈述成立。

### 4. 替身是否掩盖真实缺口（变异自证）

- 改动面：`tests/stubs/ui-primitives.ts` 新增 `SettingsFormModel`（`:105`）与 `SettingsForm`（`:242`），另铺 8 个结构兼容类型（`:19-103,230-241`）。
- 最小性核对：与 shared 包的同类替身按类体逐行做 diff，`SettingsFormModel` **除测试内省三件（`settingsFormModelLog` / `bindCount` / `listenerCount`）外语义完全一致**（草稿只入 staged、`save` 才 `mutate`、空草稿按 `clear`、`bind` 缓存式 store、`dispose` 清监听）；`SettingsForm` 与真机 props 逐字同形（DSH `SettingsForm.tsx:32-48`：`labels/state/onSave/onDiscard/children`），只少镜像卸载时丢弃草稿的 effect（无用例依赖）。未给 `SettingsValueField` / `Switch` / `StateDot` 铺路（留给 2.6），符合「不提前铺」的既有口径。
- **变异自证**（造模型那行在 shared 注册器，不在本包 `register.ts`——本包只有「传字段表」，故按真实造模型点变异）：先把 `plugins-config-slot.ts:90` 改为 `const model = undefined as never`，跑 `pnpm -C packages/dsh-open-design-mcp test` → **RC=1，1 failed / 223 passed**，红的是 `register.spec.tsx:147`「宿主注入面 → 卡 props 的映射…」，报 `TestingLibraryElementError: Found multiple elements with the role "status"`（页面掉进 `DefaultValuesPage` 回退分支，多出一行范围说明）。即「模型没造出来」**不能**绿。
- 复原与核对：`git checkout -- packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts` 后复跑 → RC=0（20/224）；md5 前后一致——`register.ts` `99bdb80cfc015763f43542dc03010a10`（自始未动）、`plugins-config-slot.ts` `c963a09e822d15fce9dfb9956b8a79c1`。题面给的复原命令指向本包 `register.ts`，但变异点实际在 shared 侧：若照原话 checkout `register.ts` 只会是一次空操作，真需复原的是 shared 文件，已按实际点复原并核 md5。
- 另一条「替身会不会替真机兜底」的检查：空 `fields` 是否会让真机抛错被替身吞掉——真机 `SettingsFormModel` 构造只做 `new Map(specs.map(...))`，对空表无任何非空断言（DSH `form-model.ts:195-228`），`shell()` 的 `plan()` 为空 → `dirty=false`。空表在真机是合法输入，不是「本该失败却绿」。

### 5. `fields` 空表：设计内中转还是缺陷

- design 未禁止空表：`design.md:332` 的 `BundleConfigPageOptions.fields: readonly ConfigFieldSpec[]` 只要求必填，没有「非空」约束；`register.ts:33` 传 `[]` 类型合法，typecheck RC=0。design 也没有为这个中间态单列一句许可——严格说是「类型与设计都不禁止、但没有明文背书」。
- 会不会变空壳：不会。整页分支是真 `SettingsForm` + 卡（`plugin-config-page.tsx:163-173`），卡的 props 面本票不变（仍 `{t, commit}`），所以三段的旧内容照样渲染；`register.spec.tsx:147` 的通过本身就证明页面里有可点的「展开」「配置 JSON」「保存并注册」。空表的实际副作用是**宿主保存行存在但恒禁用、与卡自绘动作行并存**，即需求 6.2「底部只有一枚保存」在当前中间态不成立。
- 定性：属**中间态**，不是本任务缺陷。依据是本票任务原文明确允许中间态（`tasks.md:96`「卡仍在旧注入面上时按缺省不渲染，切槽提交不要求当次全绿」），且实现者已在回执 CONCERNS 1 披露并把 `enabled` / `rawConfig` 的行化写给 2.6。
- 但要记一个 spec 面风险（见下「发现 1」）：**没有任何一条任务的文字显式承接本包 `fields` 表的字段行化**，2.6 的可见完成只写「启用字段独立成行、带说明」，自绘行也能满足；4.2 的四组断言也不含「字段标签数 / 恢复默认按钮数」。需求 2.3 在本包上因此缺少被点名的承载者。

### 6. 边界

- 6 个改动文件全在 `packages/dsh-open-design-mcp`：`README.md`、`src/client/index.ts`、`src/client/components/settings/register.ts`、`tests/client/client-index.spec.ts`、`tests/client/components/settings/register.spec.tsx`、`tests/stubs/ui-primitives.ts`。
- `tests/stubs/ui-primitives.ts` 是**本包测试面**，不是共享包文件：路径在本包 `tests/stubs/`，由本包 `vitest.config.ts:7` 的 `stubs: ['ui-primitives']` 经 `scripts/lib/vitest.base.ts` 的 alias 生效（只改本包测试解析，不影响共享包）。共享包有自己一份同源替身 `packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts`，本票未动它；本次两份的语义一致性已按 §4 的 diff 核对。
- `README.md` 落在 boundary 的边缘：它改的是注册机制那一句（旧「席位表 / ORDER 表」→ 按包槽），属同一条事实的就地纠正，可接受；但 `tasks.md:170`（3.2）明确把「三包包说明里『自有 list 子槽 / 聚合 Tab / order』旧叙述删改」列为 3.2 的范围，本票先改了一行，3.2 届时会看到一句已改好的文本，不构成冲突，记 FYI。

### 7. 机械项

- `.only` / `.skip` / `it.todo` / `describe.todo` / `test.todo`：本包 `src`+`tests` **0 命中**。
- `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`：6 个改动文件 **0 命中**（`register.ts` 的「中转态」注释是中文说明，不是占位标记）。
- `git diff --stat`：**6 files, +423 / −117**（本包）；仓级 stat 另含 cost-panel / session-notification 的并行改动，不属本票，未纳入评判。
- 测试 / 类型读数：`test` RC=0（20 files / 224 tests，两次）、`typecheck` RC=0、shared `test` RC=0（22 files / 282 tests）。

### 发现（按严重级别）

1. **Important（spec 面，不属本任务缺陷）** — 本包 `fields` 表的字段行化无人点名。`register.ts:33` 的空 `FIELDS` 是合法中转，但 `tasks.md` 里没有任何一条给出本包字段规格表的内容与验收：2.6 的可见完成只要求「启用字段独立成行、带说明」，自绘行同样能过；2.6 的 `_Requirements` 是 7.1/7.2/7.4/9.1–9.4/9.8，不含 2.3；4.2 的四组断言也不含字段标签数与「恢复默认」数量。请调度侧在 2.6 正文里点名「`enabled`（boolean，默认 false）与 `rawConfig`（multiline，默认 ''）进 `FIELDS`、参数段/启用段由字段行承载」，或在 4.2 补一条计数断言，否则需求 2.3 在本包上无承载者，且 `ConfigFieldSpec.label` 是静态字符串、注册期拿不到随语言切换的 `t` 这一取词口径也会悬空（实现者 CONCERNS 1 已点到同一处）。
2. **Suggestion** — disposer 的接线没有判别力用例。`index.ts:98` 的 `ctx.effect(() => disposeCard, …)` 若被改成 `ctx.effect(() => () => {}, …)`（丢掉 `disposeCard`），本包全套仍会绿：fake slots 的 `inject` 返回的是空函数、且不清条目（`client-index.spec.ts:57-68`），4 条用例的 `fiber.dispose()` 之后没有任何「条目已消失」的断言。建议后续在装配用例里让 fake `inject` 返回会 `splice` 条目的注销函数，dispose 之后断言 `entries` 为空——成本约 5 行。
3. **Suggestion** — 名称漂移：模块已改称「配置页注册点」，导出仍叫 `registerSettingsCard` / `SettingsCardDeps`（`register.ts:36,48`）。2.6 再动这个文件时顺手改名（`registerConfigPage`）可避免「卡/页」两套词汇并存。
4. **FYI** — `index.ts:96` 与 shared `plugins-config-slot.ts:89` 的两次 `get(NS)` 当前无害（宿主按 entryId 缓存）；2.6 若把保存改走宿主表单，可只留注册器那一次。
5. **FYI** — 旧名在其余 6 个包与共享包定义处仍有引用（见 §2 清单），均属其他边界或末批删除范围，本任务不必修。

### 必修项

- 无（APPROVED）。上面第 1 条属 spec 面承接问题，需调度侧在 2.6 / 4.2 的文字里落点，不是本任务代码的必修项。
