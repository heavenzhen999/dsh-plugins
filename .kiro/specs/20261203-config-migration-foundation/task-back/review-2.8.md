---
STATUS: REJECTED
TASK: 2.8
RC: 0
EVIDENCE: task-back/review-2.8.md
---

## 变更摘要

- 判定 **REJECTED**：切槽本体、去 `order`、保留 `configForms`、滑块→数字输入四件事都是真的，注册与输入走的是真实 `apply()` + 真实共享注册器 + 真实输入事件；但「0–100 越界不落草稿」这条验收的**上界零守护**——我把 `CONFIG_FIELDS.volume.max` 从 `100` 改成 `99`（比规格更窄、会拒掉规格允许的 100），本包 222 条用例**全绿 RC=0**，说明上界可以写错并静默发版。
- 必修余量 4 条（3 条改测试 + 1 条改回执口径），全部落在本包 `tests` 与回执，不要求动 `src`。
- 三条关键读数（我自己跑）：本包 test 连跑 3 次 `222 passed / 15 files / RC=0`；typecheck `RC=0`；共享包 test `282 passed / 22 files / RC=0`。
- 两条性质判断：**(a) 事件 `enabled` 不可拨动不是「漏用 API」，但也不是「库里没有入口」——`SettingsFormScope.mutate(ops)` 本就收任意深度 `path`，注册点手里就有这个 scope，缺的只是 `ConfigCardActions` 的一层转发。结论：该补共享面（小改），本包只接线，不要改本包自造通道。** (b) 13 条旧用例的「由宿主 `SettingsForm` 承接」只对其中的保存行/失败文案/未就绪闸门成立，至少 6 条行为现在**无任何守护**，其中「`writable=false` → 控件禁用」在本包已实际丢失。

## 证据明细

### 机械读数（均为本人本轮跑出）

| 项 | 读数 |
| --- | --- |
| 开工前置 | `pnpm install --frozen-lockfile` → `Already up to date`（260ms） |
| 本包 test ×3 | RUN1/2/3 全 `RC=0`，每次 `Test Files 15 passed / Tests 222 passed`（`/tmp/rev-sn-r1..3.log`） |
| 本包 test（变异复原后） | `RC=0`，`222 passed`（`/tmp/rev-sn-final.log`） |
| 本包 typecheck | `RC=0`（`tsc --noEmit`，`/tmp/rev-sn-tc.log`） |
| 共享包 test | `RC=0`，`22 files / 282 tests`（`/tmp/rev-shared.log`；未改共享面，仅确认依赖面绿） |
| 残留标记 | CLEAN：6 个改动文件对 `\.only\|\.skip\|it\.todo\|describe\.todo` **0 命中**；对 `TBD\|TODO\|FIXME\|HACK\|XXX` **0 命中** |
| 密钥 | CLEAN：改动文件无 `sk-` / `ghp_` / 私钥块 |
| 行数 | `git diff --stat -- packages/dsh-session-notification` → **6 files changed, 685 insertions(+), 824 deletions(-)** |
| 边界 | WITHIN：6 个改动文件全在本包（`src/client/index.ts`、`settings/notifications-section.{tsx,module.css}`、2 个 spec、`tests/stubs/ui-primitives.ts`） |
| 变异自证① | `max: 100` → `1000`：**1 failed / 221 passed，RC=1**，红的正是 `settings.spec.tsx:247` 越界用例（`expected [...] to have a length of +0 but got 1`） |
| 变异自证② | `max: 100` → `99`：**222 passed，RC=0**（上界收紧到低于规格值也不红 —— 必修项 1 的根据） |
| 复原 | `md5` 前后同为 `f36cc68089653f7a762b5ecca6e3b5a6`，`git diff --stat` 回到 `+110/−163`（273 行） |

**复原方式与派发指令的偏离（须知）**：派发要求用 `git checkout -- <tsx>` 复原。该文件是**未提交**的实现，`git checkout --` 会把它退回到 HEAD 的旧卡（等于抹掉本任务实现）。我改为「先 `cp` 到 `/tmp` → `sed` 变异 → 跑测 → `cp` 回 → 核 md5」，效果等价且不破坏工作区；两次变异均按此法复原并核过 md5。

### 1. 验收面：判据 → 实现位 → 用例

| 判据 | 实现位 | 用例 | 断言性质 |
| --- | --- | --- | --- |
| 注册点切槽（旧 list 子槽 + 宿主聚合 Tab 席位整段删除） | `src/client/index.ts:288-297`（`ctx.effect(() => registerBundleConfigPage(ctx, {...}))`）、`:90` `PACKAGE_NAME`；共享 `behaviors/plugins-config-slot.ts:80-110` | `client-inject.spec.ts:451` G1b；`settings.spec.tsx:217` | **真实行为**：真实 cordis `Context` 上跑真实 `apply()`，slots 替身记录 `inject`/`register`；断言 `injectCalls === ['plugins.bundle.config']`、`specCalls.length === 0`、`registrations.length === 1`、`page.key === pkg.name`（从 `package.json` 读真值） |
| 注册项去 `order` | 注册器 meta 只给 `{name, key, locale}`（`plugins-config-slot.ts:96-104`），`PLUGINS_SETTINGS_CARD_ORDER` 的 import 已随旧段删除 | G1b 断言 `page.order`/`page.id` 皆 `undefined`；`settings.spec.tsx:217` 同 | **真实注册项字段**，不是常量字符串 |
| `inject` 保留 `configForms` | `src/client/index.ts:83` 未动 | G1a（`:448`）逐字钉数组；G1c（`:474`）缺服务 → `specCalls/injectCalls/registrations` 全 0 且不抛 | **真实数组 + 真实早退** |
| 音量由滑块改数字输入（0–100） | 卡 `settings/notifications-section.tsx:228-248`（宿主 `SettingsValueField` + `numeric`）、`:78-87` `CONFIG_FIELDS`（`min: 0`/`max: 100`）；解析在共享 `config-field-specs.ts:112-129` | `settings.spec.tsx:227`（`inputMode='numeric'`、值 `80`、零写）、`:235`（编辑只进草稿、保存后恰一条 `set ['volume'] 40`） | **真实输入**：真实 `fireEvent.change` 打到宿主字段，经真实 `SettingsFormModel`→真实 `scope.mutate` 记账；滑块死类 `.volumeControl/.volumeSlider/.volumeValue` 已删 |
| 越界不落草稿 | 同上 | `settings.spec.tsx:247` | **真实零写入**，但覆盖不全（见 §3） |

结论：没有「常量字符串自证」的用例。最弱的一条是越界用例（见 §3/必修 1、2），最实的一条是 G1b（在真 fiber 链上验注册与卸旧）。

### 2. 旧路径卸干净

- `packages/dsh-session-notification/src`：`registerPluginsSettingsCard` / `heaven.plugins.settings.item` / `isTranslate` / `PLUGINS_SETTINGS_CARD_ORDER` / `PluginsSettingsTab` 的**运行期**引用 **0**。仅剩两处注释：`src/client/index.ts:10`（陈述「不再注册旧子槽」的新口径，属正当）与 `src/client/i18n/index.ts:87`（仍写「本仓自有 list 子槽 heaven.plugins.settings.item」；该文件是 2.10 的 boundary，实现者已登记 CONCERNS ⑤）。
- `packages/dsh-session-notification/tests`：`client-inject.spec.ts:60` 的文档注释仍提「`registerPluginsSettingsCard → spec(子槽)`」，是历史说明；断言侧已反向（`specCalls` 零调用）。
- 全仓 `packages/*/src`：`registerPluginsSettingsCard` 仍被 figma-mcp / git-worktree / open-in-editor / prompt-hub / ui-plus 与 **shared 自身**（`plugins-settings-seat.ts:218`，export 于 `index.ts:101`）使用——这些是末批范围，不属本任务。
- 滑块死类：`grep -rn "volumeSlider\|volumeControl\|volumeValue" .（排除 node_modules）` → **0 命中**。
- `isTranslate`：本包 **0 命中**；全仓剩余命中全在 `dsh-open-in-editor`（该包自己的菜单座位谓词，与设置卡无关，不属本边界）。

### 3. 音量数字输入的越界语义

**「不落草稿」的具体表现**（从代码与真机实现读出，本包无一条用例断言这些细节）：

1. **配置零写入** ✓：真机 `SettingsFormModel.plan()` 对不可接受草稿只产出 `{field}`（无 `op`），`save()` 见 `plan.some(item => item.run === void 0 && item.op === void 0)` 直接 `return`——整次保存被拒，不是「丢掉这一项、写其它项」。
2. **保存键禁用** ✓：真机 `SettingsForm` 的 `blocked = !state.dirty || state.invalid || state.saving`；卡把 `invalid={state.invalid}`（`state` ← `shell.invalid`，`notifications-section.tsx:237`），本卡只有一个可编辑字段，整表 invalid 与单字段 invalid 等价。
3. **草稿不回退到上一个合法值**：卡内 `volumeDraft` 只在**已保存取值变化**时回填（`:138-144`，比对 `savedVolume`），用户输入的 `150` / `-1` 原样留在输入框；宿主 model 的 staged 文本也原样保留（真机 `stage()` 只存文本）。
4. **字段呈 `invalid` 但说明位文案不变**：真机 `SettingsValueField` 在 `invalid` 时给输入框加 `aria-invalid`、把说明位换成 `invalidLabel`；本包 `hint` 与 `invalidLabel` **同为** `VOLUME_HINT = '0 – 100。'`（`:93`、`:234-238`），所以文本上零差别，判别力只剩 aria 与 CSS 类（design:478 的「在说明位给原因」在这份实现里退化成「范围说明已在常驻位」）。
5. 越界被拒**不置 `failed`**（真机 save 在 plan 里有不可接受项时直接 return），所以用户看不到任何「保存失败」文案，只能看到保存键灰掉。

**六种输入逐条（期望 / 共享面实际 / 本包用例）**——实际值是我用 `node --experimental-strip-types` 直调 `parseDraft` 跑出来的，不是读注释：

| 输入 | 期望（design:442、478 + `config-field-specs.ts:112-129`） | 共享面实际 | 本包用例 |
| --- | --- | --- | --- |
| `-1` | 越界 → 阻塞保存、零写 | `undefined` | 有（`:247` 循环） |
| `101` | 越界 → 阻塞保存、零写 | `undefined` | **无** |
| `100` | 边界可接受 → `set 100` | `{set, 100}` | **无**（`:261` 只跑 `0`，见必修 1） |
| `0` | 边界可接受 → `set 0` | `{set, 0}` | 有（`:261`） |
| `" 50 "` | trim 后 `50` 可接受 → `set 50` | `{set, 50}` | **无** |
| `abc` | 非十进制 → 阻塞 | `undefined` | **无**（用 `0x10`/`1e3` 代，语义不同类） |

共享面口径本身是对的（trim 判空、只收十进制、双向 min/max、边界值本身可接受），**问题全在本包用例的取样**。

### 4. 替身是否铺假路（逐条比对 `tests/stubs/ui-primitives.ts` vs `packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts` vs 真机 `lib/**`）

先说一个必要背景：本包 vitest 只把 `@deepseek-ai/dsh-client-ui-primitives` 整个模块替掉（`scripts/lib/vitest.base.ts:38`），共享包走源码，因此**宿主表单模型确实是替身**，替身保真度是承重的；又因为 `dsh-plugin-shared/src/client/index.ts` 会把 `settings-field-row.tsx`（import `Button`/`Tag`/`SettingsSecretField`）一并拉进模块图，6 个替身缺一个就会解析失败——补 6 个是对的，不是铺张。

| 替身 | 与共享同名替身的差异 | 与真机比 | 影响 |
| --- | --- | --- | --- |
| `SettingsFormModel` | 本包的 `shell()`/`plan()`/`save()` 与真机 `lib/index.js:6990-7160` **逐行同口径**（`dirty = plan.length > 0`、`invalid = plan.some(op undefined)`、save 见不可接受项直接 return、与已存值同文本不发写）；共享替身反而更**松**（`dirty = staged.size > 0`、save 把不可接受项丢掉照写其余） | 忠于真机，唯一偏差是 `saving` 恒 `false` | 越界用例的「整次保存被拒」是真机口径，不是替身放宽造出的绿；但「保存中禁用」在本包不可测 |
| `SettingsForm` | 与共享替身逐字一致（`available` 闸门、只读提示在控件上、失败文案在保存键左、`disabled = !dirty \|\| invalid \|\| saving`） | 三处形态同真机；未镜像真机的卸载丢弃草稿 effect | 无（无用例依赖卸载语义） |
| `SettingsValueField` | 比共享替身**少** `data-label/data-text/data-overridden/data-invalid/...` 与 `aria-invalid` | 真机在 invalid 时加 `aria-invalid`；替身不加 | 「字段呈 invalid」在本包不可断言（§3 第 4 点因此无守护） |
| `SettingsSecretField` | 共享/真机**恒**渲 `stateLabel`（真机 `tone` 随 `configured` 变），本包替身在未配置时渲空串 | 比真机更严（会致假红，不会致假绿） | 本包未用 secret 字段，无影响 |
| `Button` / `Tag` | 与共享替身同形 | 只落 `data-host-button` / `data-host-tag`，未镜像 `disabled`/`tone` 之外的视觉 | 本包无断言依赖 |

判定：**没有替身比真机宽松到让本该失败的用例变绿**。反证是变异自证①：把 `max` 改成 `1000` 时越界用例真的红了——如果替身把「整次保存拒绝」放宽成「丢掉非法项照写」，这条永远不会红。

### 5. 中间态红点核对

**(a) 事件行 `enabled` 只读：不是漏用 API，但也不是「库里没有入口」。**

- 实现者的原话（CONCERNS ①、「宿主表单模型只写单段 `path: [field]`，库内没有嵌套写入口」）**前半句真、后半句不实**：
  - 前半句真：`SettingsFormActions` 只有 `edit(field, text)` / `resetField` / `save` / `discard`（真机 `lib/types/settings-form/form-model.d.ts:120-133`），`plan()` 里写死的三段路径全是 `[field]`（`lib/index.js:7121`、`7133`、`7140`），`SettingsFieldSpec.field` 同时是 map 键与路径首段——模型层确实没有深路径写法。
  - 后半句不实：**`SettingsFormScope.mutate(ops, expectedRevision)` 收的是 `readonly SettingsFormPathOp[]`，`path` 是 `readonly string[]`（任意深度）**（同文件 `form-model.d.ts:63-90`）；旧共享壳的 `commitPath` 就是靠它做 2 段写（`settings-card-shell.tsx:92-97`）。而**注册点手里就有这个 scope**：`plugins-config-slot.ts:88` `const scope = ctx.configForms?.get(...)`。缺的只是「把 scope 的 `mutate` 投影成卡的 action」这一层转发。
- 因此下一步正确定位是**补共享面**：`ConfigCardActions` 增 `editPath(field/path, value)`（内部 `scope.mutate([{op:'set', path, value}], revision)`），本包 2.9 只把 `Switch.onChange` 接上。若真去「改本包」绕过共享面（模块级单例、第二套写入通道），会破坏需求 2.2/2.3 的职责边界，且把深路径能力重新散回各包。
- 顺带核对：卡面其余只读/禁用改用 `state.saving`（`:241`、`:272`、`:295`、`:306`）是对的（旧 `disabled` 是壳的复合态），但**丢了 `writable`**，见 (b)。

**(b) 13 条旧用例退场：只有一部分由宿主 `SettingsForm` 承接，至少 6 条现在无人守护。**

我按用例名逐一比对（旧 26 条 / 新 14 条，26 − 13 + 1 = 14 与总读数 234 → 222 吻合）。改写/保留的不算退场；**语义退场 16 条**，其中「宿主是否承接」逐条点：

| 退场的旧用例（旧 `settings.spec.tsx` 行号） | 现在的守护者 | 判定 |
| --- | --- | --- |
| `:359` 行内「已更新」 | 宿主 `SettingsForm` 只有保存行/失败文案，**没有**行内「已更新」这一形态；共享 `plugin-config-page.spec.tsx:293` 只守「保存失败文案」 | 形态消失，无对象可守（可接受） |
| `:367` 行内「更新失败」 | 共享 `plugin-config-page.spec.tsx:293`「保存失败时失败文案出现在保存键左侧」 | 由宿主承接 ✓ |
| `:407` loading → 渲占位、不 mount 卡体 | 宿主 `SettingsForm` 的 `available` 闸门（真机 `lib/index.js:6725`）；共享包**无用例** | 结构上承接，但无守护 |
| `:380` 同值不发写 | 真机 `plan()` 的同文本跳过；**本包与共享包都无用例** | **无守护** |
| `:400` `writable=false` → 控件禁用（含下段上传） | **没有承接者**：`ConfigCardState` 根本没有 `writable` 字段（`plugin-config-page.tsx:44-52`），卡内 4 处 `disabled` 只看 `state.saving` | **行为已丢失**（只读部署下字段可编辑、试听/上传/清除可点，只有保存行上方多一句只读提示） |
| `:413` 写入进行中 disabled | 卡内确有 `disabled={state.saving}`，但替身 `shell().saving` 恒 `false`，且无用例 | **无守护** |
| `:428` F14b 上传键 DOM 顺序在「试听」之后 | 新 `:278` 只断言存在性，不判顺序 | **无守护** |
| `:461` F15b 存量槽 → 挂载即「已上传」 | 新用例不造存量槽 | **无守护** |
| `:492` F16b 清除失败 → 行内文案 | 卡内 `clear()` 的 catch 仍在，**无用例** | **无守护** |
| `:524` 试听按钮无内联 style | 无 | **无守护** |
| `:657` 端到端「卡写回 `enabled=true` → 二次加载不再迁移」 | `client-inject.spec.ts:827` G9 / `:848` G10 守迁移幂等（同一 `mutate` 通道），但 G10 自己注明「node 环境渲染不了卡」；且「卡写回」一侧已因开关只读而暂时不存在 | 部分承接（写回侧空洞，2.9 补） |
| `:329` 事件行 `enabled` 2 段深路径写 | 新 `:295` 反向断言「只读、点击不写」；可拨动语义随功能一起暂时关闭 | 功能态退场（2.9） |
| `:296` F1b 末行 `data-last` | 卡仍传 `last={kind === EVENT_KINDS.at(-1)}`（`:265`），无用例 | **无守护** |
| `:290` fail-open「不给 scope 整卡渲染空」 | 改为 `apply()` 无 `configForms` 时零注册（G1c `:474`）；「注册了但 scope 缺席」分支由共享 `plugin-config-page.spec.tsx:342` 守 | 由共享承接 ✓ |
| `:304` 默认折叠 | 壳不存在，无对象可守 | 形态消失（可接受） |
| `:634` 经注册路径上传/清除 | 新 `:316`/`:327` 经 `applyAndCapture`→`renderRegistered` 走真实注册路径 | 承接 ✓（未点名但实质覆盖） |

结论：实现者「13 条由宿主 `SettingsForm` 承接」的话把**保存行/失败文案/未就绪闸门**的承接扩大到了全部 13 条。真正无人守护的至少 6 条（同值不发写、`writable` 禁用、`saving` 禁用、上传键顺序、存量槽已上传、清除失败），其中 `writable` 这一条在本包**已可观察地丢失**。

**(c) `en` 下 5 个框架键落中文兜底：成立。**

- 兜底实现：`plugin-config-page-text.ts:84-87` 的 `configPageText`——`t(key)` 回键名时落 `CONFIG_PAGE_TEXT_ZH`；`summary`/`loading` 复用 `SHELL_KEY.description`/`SHELL_KEY.loading`，而这两个键由 `registerPluginLocale` 垫的通用层覆盖了 zh 与 en（`shell-text.ts:96-99` 把 `{...SHELL_TEXT_EN, ...text.en}` 注进 en）。
- 本包字典 `i18n/index.ts` 里**没有** `settings.readOnly` / `settings.saveFailed` / `settings.save` / `settings.saving` / `settings.namespaceUnavailable` 这 5 个键 → en 语境下这 5 句显示中文。与实现者自述**逐字一致**，且他点名 2.10 承接（`i18n/index.ts` 是 2.10 的 boundary）。属中间态，不算 2.8 的越界。

### 6. 一处瞬时红

- 我连跑：`rev-sn-r1/r2/r3` 三次全 `RC=0 / 222 passed`，加变异前后的两次也全绿，**复现不出**。
- 归因判断：**「并发代理改别的包」这个解释不成立**。本包 vitest 的输入集只有本包 `src`/`tests` + `node_modules` 里被 alias 的替身 + 共享包源码（`vitest.base.ts` 的 alias 表只映射平台包）；别的包在同一个 worktree 里改 `src`/跑 test 不进入本包的模块图。能造成「4 failed（保存键缺失、unavailable 行）」这个**具体形态**的最合理解释是**他自己收尾时文件尚未写完/写到一半**（新 spec 已经落地、而 `notifications-section.tsx` 仍/又是旧卡——旧卡没有宿主 `SettingsForm`，故「找不到保存键」），也就是他 RED 首轮的同一个窗口，不是并发。
- 处理建议：改写为「收尾窗口内的中间态（无并发机制支撑）」，或给一次 `rm -rf node_modules/.vite` 后的可复现读数；不必重跑 3 次（该做的已做，读数我这边也复现为全绿）。

### 7. 边界

- 6 个改动文件全在 `packages/dsh-session-notification`（含 `tests/stubs/ui-primitives.ts`，属测试面）。
- 未碰共享面（`git status` 里 `packages/dsh-plugin-shared` 零改动）、未碰其他包（工作区里 cost-panel / open-design-mcp 的改动是别的代理的）、未碰 `docs/todo/**` 与规则面。
- `tasks.md` 有改动但**不含 2.8**（改的是 2.6 / 3.2 / 4.2 / 4.5 的条目），2.8 的勾选仍是 `- [ ]`，与实现者「未改 tasks.md」自述一致。

### 8. 机械项

`.only`/`.skip`/`it.todo` 零命中；`TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 零命中；本包 `+685/−824`（6 文件）；test 连跑 3 次均 `222 passed / RC=0`；typecheck `RC=0`。

## 必修项（REJECTED）

1. **`packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx:261` — 用例名声称「边界值 0 / 100」，实际只跑 `0`。** 可观察现象：把 `notifications-section.tsx:85` 的 `max: 100` 改成 `max: 99` 后，`pnpm -C packages/dsh-session-notification test` 仍 `RC=0 / 222 passed`（我跑过）。**改法**：补一条 `100`（或与 `0` 同循环）并断言 `mutateCalls[0] === [{op:'set', path:['volume'], value:100}]`。
2. **同上文件 `:247` — 六种验收输入只覆盖 2 种。** 缺 `101`、`100`、`" 50 "`、`abc`；其中 `" 50 "` 是 trim 口径的唯一验收点（`config-field-specs.ts:113` 的 `trim()`），现在零覆盖。**改法**：越界循环补 `101`/`abc`，另加一条「`' 50 '` → 保存写 `set 50`」，与 `0`/`100` 同一条边界用例即可。
3. **`task-back/impl-2.8.md` 的 CONCERNS ① — 「库内没有嵌套写入口」口径不实**（真机 `SettingsFormScope.mutate` 收任意深度 `path`，注册点已持有该 scope；缺的是 `ConfigCardActions` 的转发）。可观察后果：控制器若照这句派工，会误判为「改本包」而不是「补共享面」。**改法**：改成「宿主表单模型层无深路径入口；scope.mutate 有，需共享面投影一层 `editPath`」，并据此把承接方写成「共享面补动作 + 本包 2.9 接线」。
4. **同上回执「13 条旧用例由宿主 `SettingsForm` 承接」— 需按 §5(b) 的表逐条改写**，至少登记：同值不发写、`writable=false` 控件禁用、`saving` 禁用、上传键 DOM 顺序、存量槽已上传、清除失败 六项无守护；其中 `writable` 一项须作为**共享面缺口**（`ConfigCardState` 缺 `writable`）登记，并点名承接票（4.3 或共享面小改）。

非阻塞（Suggestion，可同批处理）：
- `notifications-section.tsx:236` `overridden={false}` 硬编码，使 volume 的「恢复默认」（`:246` 的 `onReset`）在 2.8 内**不可达**；真机字段只在 `overridden` 为真时渲染复位控件。由 2.9/4.3 承接即可，但请在回执里点明「复位按钮这一项在 2.8 是死的」。
- `:234`/`:238` 的 `hint` 与 `invalidLabel` 同串 `'0 – 100。'`，越界时说明位文本零变化（只剩 `aria-invalid`/CSS 判别力）；若 2.9 复用同一模式，建议给 invalid 一句独立原因。
- `tests/stubs/ui-primitives.ts:11` 头注仍提「共享 `SettingsCardShell` 消费」，该壳在本包已卸载，注释可一并就地改。
