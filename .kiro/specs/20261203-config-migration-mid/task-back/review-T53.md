---
STATUS: APPROVED
TASK: T53
RC: test 0（40 files / 913 passed，第二轮；基线 921、首轮 911）/ typecheck 0（0 error）/ oxlint 0（0 warning 0 error, 102 files）/ oxfmt 0（44 files, tests 面）/ 旧子槽名 src 0 · tests 0（均 grep RC=1）/ skip·todo·only·xit·xdescribe 0 / 新增行 `as` 0 · `@ts-expect-error` 0 · `any` 0 / 边界 WITHIN（6 个 `tests/**` 本票 + 3 个 `src/**` 属 3.4/4.3 既有未提交；HEAD 仍 75241d6d，无 commit）
EVIDENCE: task-back/logs/review-T53-r2-test.log、-r2-typecheck.log、-r2-oxlint.log、-r2-oxfmt.log（第二轮）；首轮 review-T53-test.log、-typecheck.log、-oxlint.log、-oxfmt.log；基线 T5.3-test-baseline.log、T5.3-typecheck-baseline.log
---

## 机械读数（评审者自跑，不采信回执）

| 项 | 命令 | RC | 读数 |
|---|---|---|---|
| test | `pnpm -C packages/dsh-git-worktree test` | 0 | Test Files 40 passed (40) / Tests 911 passed (911)；基线 25 failed / 896 passed (921) |
| typecheck | `pnpm -C packages/dsh-git-worktree typecheck` | 0 | `tsc --noEmit` 无输出，0 error；基线 45 条（client-index 29 / settings-register 14 / legacy-menu 1 / session-lookup 1） |
| oxlint | `npx oxlint --deny-warnings packages/dsh-git-worktree` | 0 | Found 0 warnings and 0 errors |
| oxfmt | `npx oxfmt --check packages/dsh-git-worktree/tests` | 0 | All matched files use the correct format（44 files） |
| 旧子槽名 src | `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-git-worktree/src` | 1 | 0 命中 |
| 旧子槽名 tests | 同上 `.../tests` | 1 | 0 命中（字面量；`PLUGINS_SETTINGS_ITEM_SLOT` 常量仍被 import 作反向断言，见 Suggestion-3） |
| skip/todo/only | `grep -rnE '\.(skip\|todo\|only)\(\|xit\(\|xdescribe\('` · tests | 1 | 0 命中 |
| 新增 `as` / `@ts-expect-error` / `any` | `git diff -U0 -- tests` 只取 `+` 行 | — | 0 / 0 / 0 |
| TODO·TBD·FIXME·HACK·XXX | 5 个改动文件 | 1 | 0 命中 |
| Secrets | 同上（api_key/secret/password/bearer/sk-/ghp_） | — | 无凭据；唯一 `password` 命中是 stub 的 `type:'password'`/`autoComplete:'new-password'` DOM 属性 |
| 边界 | `git status --porcelain packages/dsh-git-worktree` | — | 8 个 M：5 个 `tests/**`（本票）+ 3 个 `src/**`（3.4/4.3 既有）；本评审唯一写入 = 本文件，`.kiro/tasks.md`·`design.md` 的改动属并行票（mtime 01:11 / 00:38），非本评审 |
| HEAD | `git log --oneline -1` | — | `75241d6d feat(open-in-editor): 配置页字段表与字典键`（未 commit，未 push） |

diffstat 实况：5 tests 文件 `+801 / −392`；`settings-register.spec.tsx` 21→11 条，其余三文件 66→66 / 20→20 / 13→13。全包 −10 恰好全部来自 `settings-register.spec.tsx`，与回执说法一致。

## 七条判定

### 1. 921→911 的 10 条：4 失效 + 2 转移 + 1 编译期 + 1 合并 + **2 条不等价**

`git show HEAD:` 取旧文件逐条比对，旧 21 条的处置：

| 旧用例（行号） | 新承接 | 判定 |
|---|---|---|
| 先到者：声明聚合 Tab + 注册自有子槽（161） | N1 按包槽四项 | 随迁移失效（聚合 Tab/子槽删除），允许删 |
| 卡组件经 Seat 渲染（196） | N4 注册后整页渲染 | 合并，新断言更强（旧仅 `listitem` 存在） |
| 后来者：子槽已声明（211） | 无（协商分支消失） | 随迁移失效，允许删 |
| 缺 scope→undefined 不注册（222） | N2 缺 `configForms` 仍注册 | 反向替换，符合新契约 |
| 并存校验：聚合子槽恰一 + 按包槽零（230） | N3 旧子槽零 / spec 零 + N1 按包槽恰一 | 反向替换 |
| 折叠+卡头+展开 4 switch（252） | N5 计数 + N2 默认全开 | 折叠/卡头失效；「默认全开」由 N2 的 `aria-checked=true`×4 承接 |
| 四开关顺序 + label 来自 locale（272） | N6 键序逐位 | 等价且更强（DOM 序 × 字段表 × 开关表三向） |
| 快照显式 false→switch 关（282） | N4 点击后 `aria-checked=false` | 只覆盖「文本 false→关」（映射），未覆盖「初值 false→关」；冗余度低，接受 |
| 零交互零写入（291） | N4 点击后 `writes=[]` | 部分覆盖；无交互无写入口，接受 |
| 拨动→立即 set（299） | N7 只调 `actions.edit` | 反向替换 |
| 行内 saved「已更新」（315） | 无 | 卡内已无行内写入/状态（保存行归宿主 `SettingsForm`），允许删 |
| 行内 error「更新失败」（327） | 无 | 同上，允许删 |
| scope 缺席→返回 null（339） | N2 + shared 回退分支（`unavailableScope` 文案） | 卡不再持 scope，允许删 |
| t 缺失恒等回退（345） | 无 | `ConfigCardProps.t` 必填（`plugin-config-page.tsx:83`），场景不可表达，允许删 |
| `readWorktreeSwitches(undefined)`（357） | `switches.spec.ts:14` | 等价（文件未改，仍绿） |
| `readWorktreeSwitches(非 ready)`（361） | `switches.spec.ts:18` | 等价（`loading` 同判据） |
| `switchesOf` 三态（365） | **无** | **不等价**：`switches.spec.ts` 只测 `readWorktreeSwitches`，全包 0 处引用 `switchesOf` |
| `switchesOf` 全默认（379） | **无** | **不等价**，同上 |
| 字典键集 = `Object.values(KEY)` zh/en（385） | 编译期 `satisfies Record<WorktreeKey,string>`（`i18n/index.ts:346,493`）+ `locales.spec.ts` zh/en 同键集 | 实质等价（编译期锁更早、更强） |
| 字典不持壳 chrome 键（391） | N11 | 合并且保留 |
| 标题/描述用通用键名（399） | N11 | 合并且保留 |

算术闭合：21 −（4 失效 O11–O14）−（2 转移 O15/O16）−（1 编译期 O19）−（2 删除 O17/O18）−（1 合并 O20+O21）= 11。**回执的归属表对不上这个分解**：它称「删掉 7 条（4 读面 + 3 字典）」，实际读面 4 条（O15–O18）+ 字典 1 条（O19）= 5 条；「3 条字典键集」实为 1 条（O20/O21 已并入保留的 N11）；O11–O14 四条在回执里完全没出现。**O17/O18 是真删且无等价替代**（见 Important-1）。

### 2. 假绿那条：改写成立

`client-index.spec.ts:1500-1514`：`apply(ctx)` → 显式 `card!.cb()` 执行卡 effect → `expect(calls).toEqual([NS, NS])` + `instances` 长度 2 且 `[0]===[1]`。核实：
- 本文件 `ctx.effect` 只记录不执行，但用例**显式执行**了 `card!.cb()`，旧假绿「apply 抛错导致没跑到」的机制被消除（若 `cb()` 抛错，本用例直接红）。
- `registerBundleConfigPage` 在 `plugins-config-slot.ts:90` 对 `get<Record<string, unknown>>(namespace)` 取一次；行为侧 `index.ts:231` 顶层取一次。少任一次 → `[NS]` 红；多取 → 长度 3 红。断言能抓住「注册器自取 1 + 行为侧 1」。
- `instances[0]===instances[1]` 钉住宿主「取同一实例」契约。**结论：不再是假绿，不要求整改。**

### 3. `SettingsFormScope<never>`：**接受**（不是驳回项）

我做了最小复现（`/tmp/t53probe/probe.ts`，跑完即弃）：`SettingsFormScope<Record<string, unknown>>` 赋给 `<T>(ns)=>SettingsFormScope<T>|undefined` 会报 **TS2322**（`Record<string,unknown>` 不能赋给任意 `T`），所以 `<never>` 不是图省事，而是「无 `as`」约束下唯一能同时满足两处泛型实例化的写法；`value: never|undefined = undefined` 可赋给任何 `T | undefined`。
运行期**不是蒙混**：`Object.assign(snapshot,{value})` 盖上的值是 load-bearing——N4 用它渲染 4 个默认开、`client-index.spec.ts:1516-1580` 三条门控用它读 `false` 驱动摘挂；若 `Object.assign` 不盖值，这两组用例即红。
但判据要落地：`never` 让类型面宣称「value 恒为 undefined」，与运行期相反，属类型层虚构；仓内既有同题先例是 `as unknown as`（`packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts:420-421`），本包 stub 则用「模型非泛型」避开断言。三套口径并存。**裁决：不收改成 `as unknown as`**（那只是把谎话换成显式断言，还多出 4 处 `as`），保留现写法；但要求四个替身使用同一句注释说明「类型面 never + 运行期 Object.assign，被签名逼出来的」，与回执「未解项 1」一致。现状 3 个文件有注释、`session-lookup.spec.ts:229` 无（Suggestion-2）。

### 4. 注册断言四项：精确，无空转

`settings-register.spec.tsx:221-241`：`injected` 槽序列严格等于 `[PLUGINS_BUNDLE_CONFIG_SLOT]`；`entries` 恰 1；`meta.name` = 槽名；`meta.key` = 字面量 `@heavenzhen999/dsh-git-worktree`；`meta.locale` = 字面量 `heavenzhen999-dsh-git-worktree` 且 `NS` 再判一次同值；`id/order/priority/tab` 用 `Object.hasOwn` 判无（比 `toBeUndefined` 严）。缺 `configForms`（`:243-267`）除断言槽/注册项本身，还断言渲染出 4 个默认开、4 枚禁用复位、无保存行、`unavailableScope` 状态句——**注册调用本身被断言了**。唯一缺口：`package.json:2` 的 name 没有在测试里被读盘交叉校验，字面量是人工抄的（Suggestion-4）。

### 5. 卡测试覆盖：四项齐、以真实 DOM 为主

| 票面要求 | 断言位置 | 判定 |
|---|---|---|
| 四项字段数 | `:298-304` `[data-settings-field-label]`=4 / `[data-settings-reset]`=4 / `role=switch`=4；另有 `:288` 整页渲染 4 复位 | 真实 DOM（属性源 `settings-field-row.tsx:329,499`、`settings-reset-button.tsx:28`） |
| 复位只改草稿 | `:327-340` 偏离态点复位 → `reset(field)` 1 次、`edit`/`save` 0 次 | 回调面是唯一可观察面，接受 |
| 无覆盖徽章与空徽章容器 | `:342-356` `[data-tone]`=0、文本不含「已覆盖/已更新」、行容器 4 | 能抓「卡自加徽章」；但状态是非偏离态（见 Suggestion-5） |
| 键序与字段表逐位一致 | `:306-314` DOM `aria-label` 序列 = `WORKTREE_FIELDS.map(t(labelKey))`，且字段表序 = `WORKTREE_SWITCH_KEYS` | 双向，可抓换序 |
| 编辑只动草稿/不写盘 | `:316-325` `edit('showSessionBadge',false)`；`:280-294` 整页点击后 `aria-checked=false` 且 `fake.writes=[]` | 写盘由 stub 模型 `save→mutate` 真实驱动（`ui-primitives.ts:837-846`），非空转 |
| 只读全禁用 | `:358-367` | 真实 DOM |

无「用 mock 计数替代渲染结果」的空转断言：计数类断言都落在 DOM 结构上，动作类断言对回调面（卡只有回调可观察）。

### 6. fail-open 与并存校验：有效部分保留

- fail-open（注册侧）：N2，缺 `configForms` 仍注册且默认值成页（对应 shared `plugins-config-slot.ts:90` 的可选链；若回归成强制 `.get` 本用例即抛）。
- fail-open（读面）：`switches.spec.ts` 5 条未改、仍绿（scope 缺席/非 ready/缺键/非布尔 → 全开）。
- 并存校验：N3 旧聚合子槽零注入、零注册、`spec` 零探测；`client-index.spec.ts:328-340` 另断言按包槽恰 1、旧子槽零。**未被一并删掉。**

### 7. 红点归属：25 红 / 45 TS 全在 `tests/**`

基线日志逐条核：test 25 红 = settings-register 14（新版卡不认旧 `scope` prop → `Cannot read properties of undefined (reading 'writable')`，堆栈穿过 src 只是调用点）+ legacy-menu 8（`dispose is not a function`，真因替身 `inject` 返回 undefined，`plugins-config-slot.ts:113`）+ session-lookup 2（替身快照缺字段）+ client-index 1（旧子槽两次 inject 的旧断言）。typecheck 45 条按文件聚合：`client-index.spec.ts` 29 / `settings-register.spec.tsx` 14 / `legacy-menu.spec.tsx` 1 / `session-lookup.spec.ts` 1，`src/**` **0 条**。无一条断言的是 `src/**` 的缺陷，全部是「旧测试 × 新契约」。归属给 5.3 成立。

## FINDINGS

- **Important-1｜−10 的承接链不成立，回执宣称的等价有假**（`impl-T53.md:22,58`；`switches.spec.ts:1-34`；`src/client/components/settings/switches.ts:55`）：被删的 O17/O18 测的是 `switchesOf`，而 `switches.spec.ts` 只测 `readWorktreeSwitches`——替代者测的是另一个函数。`switchesOf` 在 3.4 起已无消费者（旧卡 `HEAD:worktree-settings-card.tsx:47,87` 曾用），现仍导出且**全包零测试**；若有人把它改坏再被重新接回卡里，现有用例抓不到（卡测试的值面只跑 true/点击翻转）。回执把它归进「switches.spec 有逐条同断言」属不实。
- **Important-2｜回执的 10 条归属无法复算**（`impl-T53.md:22,25-43`）：称「删掉 4 读面 + 3 字典 = 7 条」，实际是 4 读面（O15–O18）+ 1 字典（O19）= 5 条；O11–O14 四条（行内 saved/error、scope 缺席、t 兜底）在回执里没有任何交代。四条本身可判「随迁移失效、允许删」，但 −10 的唯一解释必须逐条列出，否则控制器无法据回执复核。
- **Suggestion-1｜`switchesOf` 要么补测、要么删函数**：补测最便宜且落在本票边界内（在 `switches.spec.ts` 加 2 条，覆盖三态与全默认）；删函数属 src 面，应转票（4.x/6.3）并在本票记「被测对象已死」。
- **Suggestion-2｜`<never>` 注释口径不齐**：`settings-register.spec.tsx:83`、`client-index.spec.ts:115`、`legacy-menu.spec.tsx:229` 有说明，`session-lookup.spec.ts:229-246` 无。四处补同一句即可（含「TS2322：`Record<string,unknown>` 不可赋给任意 `T`」的理由，防止后人「修正」成 `Record` 再撞墙）。
- **Suggestion-3｜旧子槽常量仍被 import**：`settings-register.spec.tsx:27`、`client-index.spec.ts:14,337` 用 `PLUGINS_SETTINGS_ITEM_SLOT` 做反向断言。字面量 0 命中满足票面，7.1 门禁也只扫字面量；保留常量做「零注册」断言是合理的，但需在 7.1 的逐路径检索表里标注「常量反向断言不算命中」，免得读数对不上。
- **Suggestion-4｜「key = 包名」缺读盘交叉校验**：`:232-233` 的注释声称字面量等于 `package.json` name，但测试没读盘；`version.spec.ts` 已有读 `package.json` 的先例，3 行即可把注释变成判据。
- **Suggestion-5｜「无徽章」用例的状态不是偏离态**：`:344-347` 把 `value.showSessionBadge` 也设成 `false`、草稿也是 `'false'`，与「已保存 true / 草稿 false」的偏离态不符（`stateOf` 的 `field().overridden` 又恒 false）。真正的偏离态在 `:327-340`。徽章断言本身能抓「卡自加徽章」，但与用例名不符；把 `value` 保留默认 true 即可。
- **Suggestion-6｜stub 的 `overridden` 语义与官方文档不一致**（`ui-primitives.ts:801-809`）：官方是「user 层存在该键」即 overridden（`form-model.d.ts:10-15`），stub 写成「staged 且 parse 为 set」，即编辑后立刻 overridden。当前无用例依赖，但作为共享替身会误导后续断言。
- **FYI｜「默认全开」只在缺 `configForms` 路径断言**（N2），有 scope 的路径只断言计数；强度足够但归属要说清。

## REMEDIATION

1. （Important-1）二选一并写进回执：a) 在 `packages/dsh-git-worktree/tests/client/components/settings/switches.spec.ts` 补 2 条 `switchesOf` 断言（三态 + 全默认），使其与 `readWorktreeSwitches` 同文件同判据；b) 若判 `switchesOf` 为死代码，转票删函数，本票回执改记为「被测对象已死、随 3.4 弃用」，不得写成「同断言换文件」。
2. （Important-2）回执补一张 21→11 逐条表（按上表口径），订正「7 条→5 条」「3 条字典→1 条」，补列 O11–O14 为「随迁移失效」。
3. （Suggestion-2）四个替身统一同一句注释；`session-lookup.spec.ts` 补上。
4. （Suggestion-4/5）`key` 加 `package.json` 读盘交叉断言；「无徽章」用例改成真偏离态（`value` 保持默认 true）。
5. 不要求：`<never>` 强制改 `as unknown as`（裁决见第 3 条）。

## SUMMARY

实现与票面四条可观察完成全部达成（911 绿 / typecheck 0 / 旧子槽 0 / 注册四项与卡四项精确断言），但回执对 921→911 的「10 条去哪了」给了一张对不上的账：4 条读面被说成 3 条字典、4 条自然失效未列，且 `switchesOf` 的 2 条属真删无等价替代——按票面「替代断言不等价即驳回」的口径判 CHANGES_REQUESTED，整改量仅一个测试文件的两条断言加一段回执订正。

---

# 第二轮复审（2026-12-05，整改后）

## 机械读数（第二轮，评审者自跑）

| 项 | 命令 | RC | 读数 |
|---|---|---|---|
| test | `pnpm -C packages/dsh-git-worktree test` | 0 | Test Files 40 passed (40) / **Tests 913 passed (913)**（基线 921，首轮 911，本轮 +2） |
| typecheck | `pnpm -C packages/dsh-git-worktree typecheck` | 0 | 无输出，0 error |
| oxlint | `npx oxlint --deny-warnings packages/dsh-git-worktree` | 0 | 0 warnings / 0 errors（102 files） |
| oxfmt | `npx oxfmt --check packages/dsh-git-worktree/tests` | 0 | 44 files 格式正确（回执跑整包 113 files 亦 0） |
| 旧子槽名 | src / tests 两路径 | 1 / 1 | 0 / 0 命中 |
| skip·todo·only·xit·xdescribe | tests | 1 | 0 命中 |
| 新增 `as` / `@ts-expect-error` / `any` | `git diff -U0 -- tests` 的 `+` 行 | — | 0 / 0 / 0 |
| 条数 | 逐文件 | — | settings-register 21→11；switches 5→**7**；client-index 66；legacy-menu 20；session-lookup 13 |
| 边界 | `git status --porcelain` | — | 6 个 `tests/**`（本票）+ 3 个 `src/**`（3.4/4.3 既有）；未 commit、未改票面 |

## 判定一：补回的 2 条 `switchesOf` 用例——等价成立

- **真打到 `switchesOf`**：`switches.spec.ts:11` 同时 import 两出口，新 describe（`:39-63`）只调 `switchesOf`；不存在借 `readWorktreeSwitches` 冒充。
- **三态用例（`:40`）**：`Reflect.deleteProperty` 删 `showSessionBadge` / `showWorkspaceMenuRow` → 全开；`showForkEntries:true` → 开；`showArmingPanel:false` → 关。与 `src/client/components/settings/switches.ts:22-30` 的 `project`（`value?.x !== false`）逐点一致：缺键与 `undefined` 同结果。
- **与旧 #365 的差异**：旧版用 `as unknown as WorktreeSwitches` 造 `{showSessionBadge: undefined}`（own key 存在、值为 undefined），新版用删键。唯一维度损失是「own key 显式 undefined」，而运行期值来自 JSON 配置文档、不会出现 own-key-undefined，且该形态在 `!== false` 下与缺键同判据——**不构成弱化**。若要求逐字对齐，可加一行 `Reflect.set(value, 'showSessionBadge', undefined)`（仍零断言）。
- **全默认用例（`:60`）**与旧 #379 逐字等价。

结论：**等价，不是换口径凑数**；Important-1 销项。

## 判定二：21→11 表可复算

从旧文件（`git show HEAD:`，21 条）与现文件（11 条）独立核：

- 五类计数成立：失效 7（#1/3/6/11/12/13/14）+ 并入 9（#2/4/5/7/8/9/10/20/21）+ 转移 2（#15/16）+ 补回 2（#17/18）+ 编译期 1（#19）= 21。
- 「9 行 → 6 条」成立：并入的 9 行落在 N2←#4、N3←#5、N4←#2/#8/#9、N6←#7、N7←#10、N11←#20/#21，即 9 行压进 6 条（N4 吸 3、N11 吸 2，共 −3）。
- 「+5 新增」成立：N1/N5/N8/N9/N10 在旧文件无对应（N1 是新契约的注册面）。
- 两式自洽：`12 离开 + 3 压缩 − 5 新增 = −10`；`21 −10 = 11`；全包 `921 −10 +2 = 913`。表内 21 行旧行号与旧文件逐条对得上，承接位置（`:235/:257/:283/:294/:312/:320/:330/:341/:356/:376/:389`）全部存在。

两处措辞需收紧（不影响计数）：① #6 记为「失效」但同时注明「默认全开」半句由 N2 承接，审计上应按「半承接」读；② #8/#9 的「并入」是**判据等价/组合覆盖**（#8 的「初值 false 渲染为关」未单独造，靠 N4 的点击翻转 + N2 的默认全开组合证明；#9 是 N4 点击后断言的子集），不是逐断言点覆盖。Important-2 销项。

## 判定三：`overridden` 订正——**结论对，机制引用错**

- **官方口径已核**：`lib/index.js:7170-7173` 的 `stored()` = `user !== void 0 && Object.hasOwn(user, field)`；`form-model.d.ts:93-97`「Whether saving would leave a user-layer entry… A staged edit answers for itself」。stub 的 `field()`（`ui-primitives.ts:807-826`）无草稿→`stored(field)`、有草稿→`set` 真 / `clear` 假，与官方一致。**Suggestion-4 落地正确。**
- **「共享字段行对布尔行恒传 `overridden:false`（`settings-field-row.tsx:465`）」不成立**：`isNativeFieldSpec`（`:257-259`）把 `kind === 'boolean'` 归为原生，布尔行走 `nativeFieldOf`（`:456-457`、`:318-329`），**根本不进** `:458-476` 的 `SettingsValueField` 分支，也不消费 `overridden`；`:465` 的硬编码对布尔行不可达。
- 因此「无徽章」的真实证明力在两层：① **实现层**——shared 布尔原生分支只渲染 `Switch` + 可见标签，从不渲染 `Tag`（8.1 的记账应记在 `settings-field-row.tsx:318-329`，不是本包）；② **回归守卫层**——本包卡不自行渲染徽章。`overriddenOf: () => true` 对布尔行是**惰性钩子**：卡不传 `overridden`、原生分支不读它，所以「模型报覆盖 → 页面仍零徽章」这句没有被真正执行。
- 裁决：结论（零徽章由共享层关死）成立；`:465` 引用与「模型报覆盖」表述须就地改成布尔原生的说法。Suggestion 级，不驳回。

## 四项建议销项

| 建议 | 落地 | 证据 |
|---|---|---|
| ① `<never>` 注释统一 | 四文件同一段说明（含「写 `Record<string, unknown>` 会撞 TS2322」），session-lookup 补齐 | `settings-register.spec.tsx:91-94`、`client-index.spec.ts:115-118`、`legacy-menu.spec.tsx:229-232`、`session-lookup.spec.ts:227-230` |
| ② 槽 key 读盘 | `import pkg from '../../../package.json'`，两处 `meta.key` 断言用 `pkg.name` | `settings-register.spec.tsx:43,53,247,264` |
| ③ 无徽章用例改真偏离态 | `value` 回默认全开、只让草稿 `'false'`；断言零 `[data-tone]` / 无「已覆盖·已更新」/ 行容器 4 | `settings-register.spec.tsx:356-375`（机制引用见判定三） |
| ④ stub `overridden` 对齐官方 | 无草稿走 `stored()`（user 层存在性），有草稿按 set/clear 作答 | `ui-primitives.ts:807-826` |

## FINDINGS（第二轮，均为非阻塞）

- **Suggestion-7｜徽章机制的引用与加强是虚的**：`settings-register.spec.tsx:369-372` 的注释与回执「整改-3③」把布尔行的零徽章归因到 `settings-field-row.tsx:465`；实际归因是 `nativeFieldOf`（`:318-329`）无 `Tag`。`overriddenOf` 钩子保留可作「卡若开始透传 overridden」的回归探针，但不能当作本用例已加强的证据；8.1 记账改记 shared。
- **Suggestion-8｜21→11 表两处措辞**：#6「失效」实为半承接（默认全开→N2）；#8/#9「并入」是判据等价/组合覆盖，非逐断言点覆盖；#8 行内「另由 `switches.spec` 3 条值面用例钉住」把行为侧读面与卡渲染混为一层。
- **Suggestion-9｜（可选）**补回用例若要与旧 #365 逐字对齐，可加 `Reflect.set(value,'showSessionBadge',undefined)` 覆盖 own-key-undefined；当前形态已足够。
- **FYI｜**`switchesOf` 仍是无消费者的导出面，回执已记为未解项（删函数属 `src/**` 另票），可接受。

## 结论（第二轮）

**APPROVED**。首轮两条 Important（`switchesOf` 补测、−10 逐条表）均已销项，机械读数全绿且可复算；剩余为记账措辞与一处机制引用，不阻塞。上一轮 `CHANGES_REQUESTED` 记录保留在上文，作为追溯刻度。
