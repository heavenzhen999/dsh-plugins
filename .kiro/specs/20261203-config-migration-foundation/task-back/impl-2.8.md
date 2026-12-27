---
STATUS: READY_FOR_REVIEW
TASK: 2.8
RC: 0
EVIDENCE: task-back/impl-2.8.md
---

# 2.8 (P) session-notification 注册点切槽

## 状态

`READY_FOR_REVIEW`。本包 `test` RC=0（223 passed / 15 files）、`typecheck` RC=0；未提交（改动留工作区），`tasks.md` 未改（勾选由控制器统一处理）。评审 REJECTED 的 4 条必修已按「只改测试与回执」完成整改，见「整改（评审后）」。

## 任务摘要

1. **注册点切槽**：`apply()` 里的 `registerPluginsSettingsCard`（聚合 list 子槽 `heaven.plugins.settings.item` + 宿主聚合 Tab 席位协商）整段删除，改为 `ctx.effect` 内调共享包 `registerBundleConfigPage` 注册进 `plugins.bundle.config`；同一处代码里旧注册零残留（无两条并存）。槽 key 逐字取 `package.json` 的 `name`（`PACKAGE_NAME`），取数命名空间仍为本包 `NS`（profile 条目 id），映射只在注册调用出现一次。
2. **注册项去 `order`**：注册器本身不写排序字段；断言 `registration.order === undefined` 且 `id === undefined`。
3. **`inject` 保留 `configForms`**：清单未动（`['slots','locale','sessions','configForms','uiSession']`），负向守卫用例（G1/G2）继续守。
4. **音量滑块 → 数字输入**：卡的 props 面由 `{ scope }`（旧壳实时写入）改为注册器给的 `{ state, actions, t }`；音量改宿主数字字段 `SettingsValueField`（`numeric`，编辑只进草稿），字段规格登记 `min: 0` / `max: 100`。越界（`150` / `101` / `-1`）与非十进制字面量（`abc` / `0x10` / `1e3`）由共享面 `config-field-specs.parseDraft` 判为不可接受：保存被阻塞、草稿不落进配置、零写入（断言快照取值保持 80、`scope.mutate` 零调用）；边界 `0` / `100` 各写一条，`" 50 "` 按 trim 口径写 `50`。
5. **事件行**：保留既有业务槽（试听 / 上传 / 清除，均不写配置），`enabled` 开关在 2.8 暂为只读（见「中间态红点」与 CONCERNS ①）。

## 改动文件（仅本包 6 个）

- `packages/dsh-session-notification/src/client/index.ts` —— 注册段切槽（`:290-296`）、`PACKAGE_NAME`（`:90`）、旧席位件与 `isTranslate` 删除、头注释就地改写；`inject`（`:83`）未动。
- `packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx` —— 卡改为 `ConfigCardProps`；`CONFIG_FIELDS`（`:78-87`，volume 数字字段 0–100）、音量字段（`:230-246`）、事件行只读开关（`:264-268`）；上传/清除/试听链保持。
- `packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css` —— 头注释改按包槽；删滑块专用死类（`.volumeControl` / `.volumeSlider` / `.volumeValue`）。
- `packages/dsh-session-notification/tests/client/client-inject.spec.ts` —— G1b 改为「按包槽唯一注册、`spec` 零调用、无 order/id/inject 缝」；G1d 注册数 2→1；G3b 改为本包不再代注册共享 Tab NS。
- `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx` —— 按新架构重写（旧的共享壳/折叠/行内状态用例随旧壳退场）：注册断言、音量草稿与越界、摘要视图、事件行业务槽、默认值单一真源、字典契约。
- `packages/dsh-session-notification/tests/stubs/ui-primitives.ts` —— 补 `SettingsFormModel` / `SettingsForm` / `SettingsValueField` / `SettingsSecretField` / `Button` / `Tag` 替身（草稿语义与官方一致：任一草稿不可接受则整次保存不发写）。

## 中间态红点（如实列出）

| 红点 | 为何该红 | 承接 |
| --- | --- | --- |
| 三行事件的 `enabled` 开关在配置页上只读（`disabled`），不能拨动 | 宿主表单模型层只写单段字段（`plan()` 写死 `path: [field]`），事件叶子是 2 段深路径 `[kind,'enabled']`；`scope.mutate` 本身收任意深度 `path`，缺的是 `ConfigCardActions` 的一层转发（CONCERNS ①） | 2.9（事件行字段化）；前提是共享面补 `editPath` 类动作，本包只接线 |
| 旧「共享壳」用例退场（旧 `settings.spec.tsx` 26 条 → 整改后 15 条） | 旧壳 `SettingsCardShell` 与实时写入模型随按包槽架构退场。按评审的 16 行逐条对照：真由宿主/共享承接 3 条（保存失败文案、无 scope 不渲染、经注册路径上传清除），形态消失 2 条（行内「已更新」、默认折叠），随 2.9 功能态退场 2 条（`enabled` 深路径写、端到端写回），**其余 9 条无守护**——同值不发写、`writable=false` 控件禁用、`saving` 禁用、上传键 DOM 顺序、存量槽已上传、清除失败行内文案等 | 4.3 补新架构下的快照/停用态用例；`writable` 属共享面缺口（`ConfigCardState` 无该字段），另立项 |
| 事件行没有「恢复默认」按钮、未字段行化；每项复位的 4.1 计数断言缺位 | 本票边界是注册点 + 音量；字段行与复位按钮属 2.9 / 1.4 组合 | 2.9 / 4.3 |
| 包装组件的 5 个框架文案（范围说明、只读、保存失败、保存、保存中）在 `en` 下会落到共享的中文兜底 | 三包字典尚未补这 5 键（2.10 才写 `i18n/index.ts`） | 2.10 |
| 4.5 的「包详情页在描述之后渲染配置页」实机逐屏对照未做 | 属人工核对票；本票只以注册断言（bundle 槽 key = 包名）与整页渲染用例作代理证据 | 4.5（SC-03） |

## 需求核对

| 需求 | 落点 | 证据 |
| --- | --- | --- |
| 1.1 配置页渲染在包描述之后、条目列表之前 | 注册进 `plugins.bundle.config`，key = npm 包名（宿主按 key 落位） | `settings.spec.tsx`「槽 key 逐字等于 package.json 的 name…」；`client-inject.spec.ts` G1b 断言 `injectCalls === [plugins.bundle.config]` |
| 1.2 同一配置项只在一处出现 | 旧聚合子槽与 Tab 协商整段删除（`slots.specCalls` 与旧槽注入均零命中） | G1b：`specCalls` 长度 0、`injectCalls` 恰一条、不含 `heaven.plugins.settings.item` / `settings.plugins.tab`；`grep src` 旧注册点零命中 |
| 2.1 经按包槽注册、无卡序 | 注册器不写 `order`；断言 `order` / `id` 皆 `undefined` | 同上两条用例 |
| 8.1 字段只用八形态 | 音量使用「数字」形态（宿主 `SettingsValueField` + `numeric`）；事件行保持既有业务行，2.9 字段行化 | `settings.spec.tsx`「默认渲染 — 音量是宿主数字字段（inputMode=numeric）…」 |
| 8.2 有限集合/值域校验 | 字段规格 `min: 0` / `max: 100`，解析口径取共享面 `parseDraft`（trim 判空、只收十进制、双向越界返回 undefined → 阻塞保存、边界值本身可接受） | 「越界 / 非十进制不落草稿 — 150 / 101 / -1 / abc / 0x10 / 1e3 都挡在保存之前（零写入、取值不变）」；「边界值 0 / 100 可落草稿并保存」（两次保存分别写 `set 0` / `set 100`）；「草稿两端空白按 trim 口径解析 — `" 50 "` 保存写 `set 50`」 |

## RED 输出

首轮（新测试已落地、实现仍是旧卡/旧注册）：

```
RC=1  Tests 14 failed | 207 passed (221)
 FAIL client-inject.spec.ts > G1b … 经按包配置槽注册
   AssertionError: expected [ Array(2) ] to have a length of +0 but got 2
 FAIL client-inject.spec.ts > G1d … 注册数
 FAIL client-inject.spec.ts > G3b … 共享 Tab NS
 FAIL settings.spec.tsx > · 音量字段 ×5（默认渲染 / 编辑只进草稿 / 越界 / 边界 / 摘要）
 FAIL settings.spec.tsx > · 事件行 ×5（group / 只读 / 试听 / 上传 / 超大与非法音频）
 FAIL settings.spec.tsx > 契约 · 默认值单一真源
```

失败原因均为「新注册点/新卡面尚未实现」（旧注册仍注入两条、卡仍是 `{scope}` 面），不是断言选错。

## 测试读数

- 基线（未改动）：`pnpm -C packages/dsh-session-notification test` RC=0，**234 passed / 15 files**。
- 实现后：同命令 RC=0，**222 passed / 15 files**（差额 = 旧共享壳/折叠/行内状态 13 条用例随旧壳退场，新增 1 条按包槽 key 锁 package.json）。
- 整改后：同命令 RC=0，**223 passed / 15 files**（`settings.spec.tsx` 15 条；新增 1 条 trim 用例，边界与越界两条就地扩样）。
- `pnpm -C packages/dsh-session-notification typecheck`：RC=0。
- 本包测试耗时约 0.9 s（transform 2.1 s）。
- 复跑（整改前）：同一命令连续 3 次 RC=0 / 222 passed（`/tmp/sn-r1..3.log`）。
- **一次瞬时红（归因已按评审改正）**：实现收尾后的首轮全包跑出 `4 failed | 218 passed`，失败形态是「宿主表单只渲染 unavailable 行、找不到保存键」。当时归因为「并发代理改别的包」，评审指出该解释不成立（本包 vitest 的输入集只有本包 `src`/`tests` + 平台包替身 + 共享包源码，别的包的改动不进入本包模块图）；正确归因是**收尾窗口内的中间态**（新 spec 已落地、卡文件写到一半，旧卡没有宿主 `SettingsForm`）。之后单文件跑与连续 3 次全包跑均全绿、复现不出。

## CONCERNS

1. **宿主表单模型层无深路径入口；`scope.mutate` 有，缺的是 `ConfigCardActions` 的一层转发（阻塞 2.9）**：`SettingsFormActions` 只有 `edit(field, text)` / `resetField` / `save` / `discard`，`plan()` 写死 `path: [field]`（单段）；但注册点手里的 `SettingsFormScope.mutate(ops, expectedRevision)` 收 `readonly SettingsFormPathOp[]`、`path` 是任意深度 `readonly string[]`（旧共享壳的 `commitPath` 就是靠它做 2 段写），且 `plugins-config-slot.ts:88` 已持有该 scope。差的一层是 `ConfigCardActions` 没把 `mutate` 投影成卡动作。2.9 保持事件可拨动的正确修法是**共享面补动作**（如 `editPath(path, value)`，内部 `scope.mutate([{op:'set',path,value}], revision)`），本包只把 `Switch.onChange` 接上；不要在本包自造写入通道（会破坏需求 2.2/2.3 的职责边界，并把深路径能力重新散回各包）。**本票未在任一侧实现深路径写入（不属 2.8 boundary），请控制器对「共享面补动作」另立项。**
2. **共享面没有按字段的草稿状态**：`ConfigCardProps` 只给整页 `state`（`value` 是已保存取值、`invalid` 是整表级），没有 `model.field(field)` 的 `text / overridden / invalid`。字段行（1.4）读 `value` 在受控输入下无法显示草稿，本票音量行用卡内本地草稿文本承接（已保存值变化时回填）。2.9 字段行化时会重复遇到同一问题，建议届时在共享面补按字段读取面或在卡内统一「本地草稿 + `actions.edit`」模式。
3. **`SettingsFieldRow` 的 6 个标签文案没有字典键**：复位「恢复默认」、非法、遮蔽显示/隐藏、已配置/未配置；`i18n/index.ts` 是 2.10 的 boundary，本票未加键，故只用宿主 `SettingsValueField`（非法态复用范围说明「0 – 100。」）。2.9 用字段行前需把复位文案等键补进本包字典（2.9 无 boundary 声明，或由 2.10 一并补）。另注：音量行 `overridden={false}` 为硬编码，真机字段只在 `overridden` 为真时渲染复位控件，所以**「恢复默认」这一项在 2.8 里是死的**（不可达），承接 2.9 / 4.3；`hint` 与 `invalidLabel` 同串也意味着越界时说明位文本零变化（判别力只剩 `aria-invalid` 与 CSS），2.9 若复用同一模式建议给 invalid 一句独立原因。
4. **`PACKAGE_NAME` 为硬编码字面量**：src 不能 import `package.json`（同 `version.ts` 的既有约束），故常量写在 `index.ts:90`，由用例读 `package.json` 反锁。
5. **遗留注释未就地改**：`packages/dsh-session-notification/src/client/i18n/index.ts:87` 的注释仍提「list 子槽 `heaven.plugins.settings.item`」；该文件是 2.10 的 boundary，未动。
6. **可见回归**：事件行 `enabled` 在 2.9 落地前不可拨动；若本提交单独发版，用户会失去「关闭某类事件声音」的入口。建议控制器在 2.9 前不单独发版。
7. 本票未改 `tasks.md`（勾选）、未提交；`pnpm check:all` 未在根级跑（按派发纪律由控制器统一跑）。
8. **共享面缺口（评审 §5(b) 登记）**：`ConfigCardState` 没有 `writable` 字段，卡内 4 处 `disabled` 只看 `state.saving`，因此只读部署下字段可编辑、试听/上传/清除可点——旧壳的「`writable=false` → 控件禁用」在本包**已可观察地丢失**。承接：共享面补 `writable`（小改）或由 4.3 在补快照/停用态用例时一并裁定。

## 整改（评审后）

评审判定 REJECTED：本体（切槽、去 `order`、保留 `configForms`、滑块→数字输入）合格，4 条必修全部落在测试与回执，本轮**未改 `src/**`、未碰共享包与其他包、未提交**。

### 1. 用例整改（`tests/client/components/settings/settings.spec.tsx`）

| 必修 | 改动 | 断言 |
| --- | --- | --- |
| 1. 上界零守护 | 边界用例从只跑 `'0'` 改为 `0` / `100` 各保存一次 | 两次保存分别断言 `mutateCalls[i] === [{op:'set', path:['volume'], value: 0\|100}]`，并核快照取值 |
| 2. 越界取样不足 | 越界循环由 `['150','-1','0x10','1e3']` 扩为 `['150','101','-1','abc','0x10','1e3']` | 每轮零写入、快照保持 80（`101` 补上界外、`abc` 补非十进制单词面量） |
| 2. trim 零覆盖 | 新增一条独立用例「草稿两端空白按 trim 口径解析 — `" 50 "` 保存写 `set 50`」 | `mutateCalls[0] === [{op:'set', path:['volume'], value: 50}]`、快照 50 |
| 附（非阻塞建议） | `tests/stubs/ui-primitives.ts` 头注释删去已卸载的 `SettingsCardShell`，改为「共享 `Select` 消费」 | — |

### 2. 变异自证（上界现在有守护）

评审的变异证据是「`max: 100` → `99` 仍 222 全绿」。整改后同法复验（`cp` 备份 → `sed` 变异 → 跑测 → `cp` 复原 → 核 md5，未用 `git checkout --`）：

- 变异 `max: 99`：**RC=1，`1 failed | 222 passed`（223）**，红的正是「边界值 0 / 100 可落草稿并保存」（`expected [...] to have a length of 2 but got 1`：100 被拒、第二次保存不发出）。
- 复原后 `md5 = f36cc68089653f7a762b5ecca6e3b5a6`，与变异前同值；`grep '^    max:'` 回到 `max: 100,`。

### 3. 回执口径整改

- **CONCERNS ①**：原句「库内没有嵌套写入口」不实，已就地改写为「宿主表单模型层无深路径入口；`SettingsFormScope.mutate(ops)` 收任意深度 `readonly string[]`，注册点已持有该 scope，缺的只是 `ConfigCardActions` 未转发一层」。承接方改为「共享面补 `editPath` 类动作 + 本包 2.9 接线」，本票两侧都不实现。
- **「13 条由宿主 `SettingsForm` 承接」**：已按评审 §5(b) 的逐条对照改写（旧 26 条 → 新 14 条，净 −12；整改后该文件 15 条）。评审给出 16 行对照，其中含 2 条改写/反向断言；下面按 16 行全列，关键结论是承接 ✓ 3、形态消失 2、随 2.9 功能态退场 2、无守护 9：

| 退场的旧用例（旧 `settings.spec.tsx` 行号） | 现在的守护者 | 结论 |
| --- | --- | --- |
| `:367` 行内「更新失败」 | 共享 `plugin-config-page.spec.tsx:293`（失败文案在保存键左侧） | 由宿主承接 ✓ |
| `:290` fail-open「不给 scope 整卡渲染空」 | 本包 G1c（无 `configForms` 零注册）+ 共享 `plugin-config-page.spec.tsx:342`（注册后 scope 缺席） | 由共享承接 ✓ |
| `:634` 经注册路径上传/清除 | 新 `:316` / `:327` 经 `applyAndCapture` → `renderRegistered` 走真实注册路径 | 承接 ✓（未点名但实质覆盖） |
| `:359` 行内「已更新」 | 宿主 `SettingsForm` 无此行内形态 | 形态消失，无对象可守 |
| `:304` 默认折叠 | 旧壳已卸载 | 形态消失，无对象可守 |
| `:657` 端到端「写回 `enabled=true` → 二次加载不再迁移」 | `client-inject.spec.ts` G9/G10 守迁移幂等；「卡写回」一侧随开关只读暂不存在 | 部分承接（写回侧 2.9 补） |
| `:329` 事件 `enabled` 2 段深路径写 | 新用例反向断言「只读、点击不写」 | 功能态退场（2.9） |
| `:407` loading → 渲占位、不 mount 卡体 | 宿主 `SettingsForm` 的 `available` 闸门在；共享包无用例 | 结构承接但**无守护** |
| `:380` 同值不发写 | 真机 `plan()` 同文本跳过；本包与共享包均无用例 | **无守护** |
| `:400` `writable=false` → 控件禁用 | **无承接者**：`ConfigCardState` 无 `writable` 字段（`plugin-config-page.tsx:44-52`），卡内 4 处 `disabled` 只看 `state.saving` | **行为已丢失**（登记为 CONCERNS ⑧，共享面缺口） |
| `:413` 写入进行中 disabled | 卡内确有 `disabled={state.saving}`，但替身 `saving` 恒 `false`，无用例 | **无守护** |
| `:428` 上传键 DOM 顺序在「试听」之后 | 新用例只断存在性 | **无守护** |
| `:461` 存量槽 → 挂载即「已上传」 | 新用例不造存量槽 | **无守护** |
| `:492` 清除失败 → 行内文案 | `clear()` 的 catch 在，无用例 | **无守护** |
| `:524` 试听按钮无内联 style | 无 | **无守护** |
| `:296` 末行 `data-last` | 卡仍传 `last={kind === EVENT_KINDS.at(-1)}`，无用例 | **无守护** |

  小计：承接 ✓ 3 条、形态消失 2 条、随 2.9 功能态退场 2 条、**无守护 9 条**（其中点名 6 项：同值不发写、`writable` 禁用、`saving` 禁用、上传键顺序、存量槽已上传、清除失败）。补守护的承接票：4.3（配置页断言）+ 共享面小改（`writable`）。
- **瞬时红归因**：已改为「收尾窗口内的中间态」，不再用「并发代理」解释（见「测试读数」）。

### 4. 读数

- `pnpm -C packages/dsh-session-notification test`：**RC=0，223 passed / 15 files**（`settings.spec.tsx` 15 条）。
- 变异 `max: 99`：**RC=1，1 failed / 222 passed**（RED 证据，复原后回绿）。
- `pnpm -C packages/dsh-session-notification typecheck`：**RC=0**。
- `pnpm exec oxfmt packages/dsh-session-notification`：RC=0。格式化只落在本轮改过的两个测试文件；`notifications-section.tsx` 保持评审时的字节（md5 `f36cc68089653f7a762b5ecca6e3b5a6`）——oxfmt 会把其中一处 JSX 折叠成单行（纯版式、非逻辑），但按「不动 `src/**`」保留原字节，避免评审基线漂移。

## 证据

- 改动面：`git -C <worktree> diff --name-only -- packages/dsh-session-notification` → 6 个文件（见上）；无本包以外的改动。
- 旧注册零残留：`grep -rn "registerPluginsSettingsCard\|PLUGINS_SETTINGS_CARD_ORDER\|heaven.plugins.settings.item" packages/dsh-session-notification/src` → 仅 `settings/notifications-section.module.css` 头注释（本票已改）与 `i18n/index.ts:87`（CONCERNS ⑤），代码零命中。
- 注册面证据：`client-inject.spec.ts` G1b（`injectCalls === ['plugins.bundle.config']`、`registrations.length === 1`、`key === '@heavenzhen999/dsh-session-notification'`、`order/id === undefined`、`inject === undefined`）；G1c（无 `configForms` → 零注册、不抛错）。
- 卡面证据：`settings.spec.tsx`「按包配置槽注册」「音量字段（默认 / 编辑只进草稿 / 越界六样 / 边界 0+100 / trim）」「事件行（group / 只读 / 试听 / 上传 / 超大与非法音频）」。
- 读数落盘：`/tmp/sn-baseline.log`（234 passed）、`/tmp/sn-red.log`（14 failed / 207 passed）、`/tmp/sn-fix-test.log`（223 passed，整改后最终）、`/tmp/sn-fix-tc.log`（RC=0）、`/tmp/sn-fix-fmt.log`（RC=0）；`logs/` 不入库，读数已在本正文留档。

## Status Report

```
STATUS: READY_FOR_REVIEW
TASK: 2.8
RC: 0
TEST: pnpm -C packages/dsh-session-notification test → RC=0, 223 passed / 15 files
TYPECHECK: pnpm -C packages/dsh-session-notification typecheck → RC=0
FMT: pnpm exec oxfmt packages/dsh-session-notification → RC=0（45 files）
MUTATION: max: 100 → 99 → RC=1, 1 failed / 222 passed（上界现在有守护；复原 md5 一致）
FILES: packages/dsh-session-notification 下 6 个（src 3 / tests 3），无本包外改动
CHANGES (整改轮): 仅 tests/client/components/settings/settings.spec.tsx 与 tests/stubs/ui-primitives.ts（注释）+ 本回执
UNCHANGED: src/**、共享包、其他包、docs/**、scripts/**、tasks.md；未提交
EVIDENCE: task-back/impl-2.8.md
```
