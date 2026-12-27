# impl-T53 · 任务 5.3 dsh-git-worktree 测试改写

---
STATUS: DONE
TASK: T53
RC: test 0（40 files / 913 passed）/ typecheck 0（0 error）/ oxlint 0（0 warning 0 error, 102 files）/ oxfmt 0（113 files）/ 旧子槽名 src 0 · tests 0（均 grep RC=1）
EVIDENCE: task-back/logs/T5.3-rework-test.log、T5.3-rework-typecheck.log、T5.3-rework-oxlint.log、T5.3-rework-oxfmt.log（整改后）；基线 T5.3-test-baseline.log（RC=1，25 failed / 896 passed = 921）、T5.3-typecheck-baseline.log（RC=2，45 条）
---

## 变更摘要

本票只改 `packages/dsh-git-worktree/tests/**`，未触碰 `src/**`、shared、另两包与任何文档（`.kiro/**` 仅本回执与评审单属本票面）。

| 文件 | 改动 |
|---|---|
| `tests/stubs/ui-primitives.ts` | 补 settings 片：`SettingsFormModel` / `SettingsForm` / `SettingsValueField` / `SettingsSecretField` / `Tag` 与配套类型。语义照 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:749` 的同源实现，类型面收窄为「按包配置页注册期形态」（`base` / `user` 取对象层）后**不再需要任何类型断言**。整改：`field().overridden` 对齐官方 `stored()` 口径（见「整改-3④」） |
| `tests/client/components/settings/settings-register.spec.tsx` | 整体改写到迁移后契约：注册断言反向（按包槽恰一条 / key = 包名 / locale = NS / 无 id·order·tab / 缺 `configForms` 仍注册）+ 卡测试改为草稿面（4 字段数、复位只调 `actions.reset`、无覆盖徽章与空徽章容器、键序与 `WORKTREE_FIELDS` 逐位一致、只读部署全禁用）+ 注册路径整页渲染一条。整改：槽 key 期望值改为读盘交叉校验；「无徽章」用例改为真偏离态且模型报 `overridden`（见「整改-3②③」） |
| `tests/client/components/settings/switches.spec.ts` | 整改新增：补回 `switchesOf` 两条断言（三态 + 全默认），与 `readWorktreeSwitches` 同文件同判据（见「整改-1」） |
| `tests/client/client-index.spec.ts` | `configForms` 替身换成单实例、完整快照、带 `mutate` 的 `SettingsFormScope`；settings card effect 断言改到 `plugins.bundle.config`；**假绿那条改写**（见下）；三条门控用例改用同一替身的 `push()` |
| `tests/client/legacy-menu.spec.tsx` | `slots.inject` 由 `vi.fn()`（返回 `undefined`）改为返回 disposer（`dispose is not a function` 的真因）；门控 `configForms` 换成完整 `SettingsFormScope` 实例 |
| `tests/client/behaviors/session-lookup.spec.ts` | `fakeConfigForms` 改为完整 `SettingsFormScope`（快照六字段 + `mutate`，删掉旧 `set` / `unset`） |

逐文件条数：`settings-register.spec.tsx` 21→11、`switches.spec.ts` 5→7（整改 +2）、`client-index.spec.ts` 66（不变）、`legacy-menu.spec.tsx` 20（不变）、`session-lookup.spec.ts` 13（不变）。全包 921 → **913**（−10 来自 21→11，+2 来自 `switchesOf` 补回）。

## `settings-register.spec.tsx` 21 → 11 逐条表

处置口径五类：**失效**（随迁移无承接，允许删）/ **并入**（旧行信息量落进保留的新用例，含反向替换、合并、升级三种）/ **转移**（同断言移出本文件到既有用例）/ **补回**（旧断言真删后本轮新增补回）/ **编译期**（判据前移到类型层）。

| # | 旧用例（行号） | 处置 | 承接位置 / 理由 |
|---|---|---|---|
| 1 | 先到者：声明聚合 Tab 条目 + 注册自有子槽（161） | 失效 | 聚合 Tab 与自有子槽模型删除；该用例断言的就是已不存在的席位协议 |
| 2 | 卡组件经 Seat 渲染为 `WorktreeSettingsCard`（196） | 并入 | N4「注册后整页渲染」——旧只判 `listitem` 存在，新判 4 字段 / 4 复位 / 点击只改草稿 |
| 3 | 后来者：子槽已声明 → 只注册本包卡（211） | 失效 | 先到者/后来者的协商分支不存在（按包 keyed 槽无协商） |
| 4 | 缺 `scope` → 返回 `undefined`、不注册（222） | 并入（反向替换） | N2「缺 `configForms` 仍注册」——新契约是 fail-open 不早退，与旧断言方向相反 |
| 5 | 并存校验：聚合子槽恰一 + 按包槽零（230） | 并入（反向替换） | N3「旧聚合子槽零注册、零探测」+ N1「按包槽恰一条」 |
| 6 | 默认折叠 + 卡头文案 + 展开后 4 switch 默认全开（252） | 失效 | 折叠/卡头是旧卡 chrome（现归宿主 `SettingsForm`）；「默认全开」这半个断言的等价覆盖挪到 N2（`aria-checked=true`×4） |
| 7 | 四开关按 `WORKTREE_SWITCH_KEYS` 顺序，label 来自 locale（272） | 并入（升级） | N6「键序逐位」：DOM `aria-label` 序 × 字段表 × 开关表三向，比旧单向更强 |
| 8 | 快照显式 `false` → 对应 switch `aria-checked=false`（282） | 并入 | N4 点击后 `aria-checked=false`（草稿面）；初值 `false` 的值面投影另由 `switches.spec` 3 条值面用例钉住 |
| 9 | 零交互零写入（291） | 并入 | N4 点击后 `writes=[]`（草稿面下「无交互无写入」是它的子集） |
| 10 | 拨动 → 立即 `set`（299） | 并入（反向替换） | N7「只调 `actions.edit`，`reset` / `save` 零次」——实时写入改为草稿写入 |
| 11 | 行内 saved：`role=status` 显示「已更新」（315） | 失效 | 卡内已无行内写入与行内状态（保存行归宿主 `SettingsForm`） |
| 12 | 行内 error：`role=alert` 显示「更新失败」（327） | 失效 | 同上；失败面归宿主表单页脚 |
| 13 | `scope` 缺席 → 返回 `null`（339） | 失效 | 卡不再持 `scope`（改由注册器取），该场景不可表达；缺服务路径由 N2 覆盖 |
| 14 | `t` 缺失时恒等回退（345） | 失效 | `ConfigCardProps.t` 必填（`plugin-config-page.tsx:83`），场景不可表达 |
| 15 | `readWorktreeSwitches(undefined)` → 全开（357） | 转移 | `switches.spec.ts:15`（既有断言，文件未改仍绿） |
| 16 | `readWorktreeSwitches(非 ready)` → 全开（361） | 转移 | `switches.spec.ts:19` |
| 17 | `switchesOf` 三态：未写入→开 / 显式 true→开 / 仅 false→关（365） | 补回 | `switches.spec.ts:40`（本轮新增；旧版曾真删无常驻替代，见「整改-1」） |
| 18 | `switchesOf` 全默认 → 全开（379） | 补回 | `switches.spec.ts:60`（本轮新增） |
| 19 | 字典键集 = `Object.values(KEY)`，zh / en 双侧（385） | 编译期 | `i18n/index.ts:346,493` 的 `satisfies Record<WorktreeKey, string>` + `locales.spec.ts` zh/en 同键集 |
| 20 | 本包字典不持壳 chrome 键（391） | 并入 | N11（保留用例，与 #21 合并为一条） |
| 21 | 标题 / 描述用通用键名（399） | 并入 | N11（同上） |

按处置计数：**失效 7**（#1、#3、#6、#11、#12、#13、#14）+ **并入 9**（#2、#4、#5、#7、#8、#9、#10、#20、#21）+ **转移 2**（#15、#16）+ **补回 2**（#17、#18）+ **编译期 1**（#19）= **21**。

新增文件 11 条用例的来源：**6 条承接旧行**——N2←#4、N3←#5、N4←#2/#8/#9、N6←#7、N7←#10、N11←#20/#21；**5 条无旧对应**——N1（按包槽恰一条：槽 key / locale / 无 id·order·tab，新契约面）、N5（四项字段数）、N8（复位只改草稿）、N9（无覆盖徽章）、N10（只读全禁用）。

**算术闭合**：21 − 7（失效）− 2（转移）− 2（补回）− 1（编译期）= 9 行落回本文件 → 压缩进 6 条（−3，其中 #2/#8/#9 → N4、#20/#21 → N11 是两处多对一）= 6 → +5 条新增 = **11** ✓。文件净 −10 = 12 行离开本文件（7+2+2+1）+ 3 行被并压缩 − 5 条新增；全包净 −8 = −10 + 2（补回落在同包 `switches.spec.ts`）✓。

与评审核实口径的对应：评审点出的「4 条自然失效」= #11–#14；「2 条转移」= #15/#16；「1 条编译期」= #19；「1 条合并（壳 chrome 与标题描述并入保留用例）」= #20/#21；「2 条 `switchesOf` 被删」= #17/#18（本轮补回）。评审那段算式只覆盖 O11–O21 这 11 行；本表把 O1–O10 的 10 行按同一口径一并处置（3 失效 + 7 并入），才与 921→913 完全闭合。**订正旧回执的两处错账**：旧文的「删掉 7 条（4 读面 + 3 字典）」不成立——读面 4 条里 2 条是转移（#15/#16）、2 条是补回（#17/#18）；字典侧只有 1 条键集用例（#19），另 2 条（#20/#21）是并入保留用例；旧文对 #1–#6 与 #11–#14 完全没有交代。

## 25 条 test 红（基线 `T5.3-test-baseline.log`）

| 红点 | 条数 | 归属改动 |
|---|---|---|
| `settings-register.spec.tsx` 14 条（5 条旧注册断言反转 + 9 条「实时写入 + 壳卡头」旧卡断言）| 14 | 该文件整体改写：注册四项反转（按包槽 / key / locale / 无 order·id·tab / 缺 configForms 仍注册）；卡测试改草稿面（`state` / `actions` 替身）|
| `legacy-menu.spec.tsx` 8 条 `dispose is not a function` / 连带装配失败 | 8 | 替身 `slots.inject` 改返回 noop disposer（shared 注销闭包无条件调 `dispose()`，`plugins-config-slot.ts:113`）；只补 `SettingsFormModel` 不够，两条一起做 |
| `session-lookup.spec.ts` 2 条（apply 装配期 `expected undefined to be defined`）| 2 | `fakeConfigForms` 补齐快照字段与 `mutate`（原返回对象缺 `value/writable/revision/mutate`）|
| `client-index.spec.ts` 1 条（settings card effect 仍断言旧聚合子槽两次 inject）| 1 | 该用例改为断言 `plugins.bundle.config` 恰一次 inject、旧聚合子槽零注册 |

## 45 条 typecheck 错（基线 `T5.3-typecheck-baseline.log`）

| 文件 | 条数 | 归属改动 |
|---|---|---|
| `client-index.spec.ts` | 29 | 1 条直接错在 `configForms.get` 返回对象（缺快照字段、非泛型）；25 条经 `WorktreeClientContext` 字面量传播；3 条错在三处门控内联 `get` 替身（缺 `mutate`）。三处全部由新 `fakeConfigForms`（`SettingsFormScope<never>` 单实例 + 完整快照 + `mutate`）消掉 |
| `settings-register.spec.tsx` | 14 | 旧签名 `registerSettingsCard(ctx, scope)`（`Expected 1 arguments`）+ 旧卡 `scope` prop + 旧 shared 导出；文件改写后归零 |
| `legacy-menu.spec.tsx` | 1 | 门控 `configForms` 返回对象缺 `mutate` → 换完整 scope 实例 |
| `session-lookup.spec.ts` | 1 | `value: {}` 不能赋给 `T` → 换完整 scope 实例 |

`src/**` 的 TS 错在基线即为 0 条，本票后仍为 0。

## 假绿那条（评审 Suggestion-2）的处理

`client-index.spec.ts` 旧用例「顶层取值恰一次」改为「**顶层取值恰一次 + 注册器自取一次**」：

- 旧用例的假绿机制是「只数了顶层那 1 次取数」。本文件的 `effect` 替身只记录不执行，旧断言即便注册器内部再取一次也数不到——在**本文件的替身**下，`apply` 不会抛（卡 effect 根本没执行），所以「1 次」是结构上必然成立的空断言；评审所说的「apply 抛错导致没跑到」出现在**会执行 effect** 的其它装配路径（如 `session-lookup` / `legacy-menu` 的立即执行 effect 替身）。两种口径下结论一致：卡 effect 必须真执行，取数次数才有意义。
- 改写后先取 `settings card` effect 并显式执行 `card!.cb()`（把注册器那次取数纳入观测量），再断言 `ctx._configForms.calls` 严格等于 `[NS, NS]`；并按「取到同一实例」判：`instances` 两条且 `instances[0] === instances[1]`（宿主 0.1.7 的同一实例契约）。
- 该用例同时钉住「NS 逐字 = `heavenzhen999-dsh-git-worktree`，两次都按 NS 取数」。**没有当成已绿跳过**。

## 整改（review-T53 CHANGES_REQUESTED 后）

### 1. 补回 `switchesOf` 两条断言（Important-1）

`switches.spec.ts` 新增 `describe('switchesOf（卡内值投影：与读面同一判据，不判 status）')` 两条，与 `readWorktreeSwitches` 同文件、同判据（两者共用 `src/client/components/settings/switches.ts` 的 `project`）：

- `switchesOf：字段未写入（undefined）→ 开；显式 true → 开；仅显式 false → 关` —— 「未写入」用 `Reflect.deleteProperty` 删键表达（运行期缺键与 `undefined` 同判据），避免为造 `Partial` 引入类型断言；显式 `true`（`showForkEntries`）与显式 `false`（`showArmingPanel`）同例覆盖三态。
- `switchesOf：全默认值 → 全开（卡内与读面同口径）`。

文件头 JSDoc 同步改成「两个出口同一判据」，不再只写读面。`switchesOf` 当前确实无消费者（3.4 起卡改走宿主 `SettingsFormModel`，卡内不再自行投影），但它是导出面的一部分：**保留函数 + 钉住判据**，不擅自删 `src/**`（删函数属 src 面，另票）。

### 2. 21→11 逐条表（Important-2）

见上「`settings-register.spec.tsx` 21 → 11 逐条表」，21 行全部有处置与承接位置，五类计数与算术闭合写在表后。

### 3. 四项建议

- **① `<never>` 注释口径统一**：四个替身（`settings-register.spec.tsx`、`client-index.spec.ts`、`legacy-menu.spec.tsx`、`session-lookup.spec.ts`）现用**逐字同一段**说明：`never` 可赋给任何 `T | undefined`，同一实例才能服务 `get<Record<string, unknown>>` 与 `get` 未给实参两处实例化；**写成 `Record<string, unknown>` 会撞 TS2322**（该类型不可赋给任意 `T`，评审已做最小复现）；运行期快照值经 `Object.assign` 盖上。`session-lookup.spec.ts:225` 原来缺这半句，已补。
- **② 槽 key 读盘交叉校验**：`settings-register.spec.tsx` 的期望包名改为 `import pkg from '../../../package.json'` 后取 `pkg.name`，不再手抄字面量；两处 `meta.key` 断言都用它。**为什么不照 `version.spec.ts` 用 `readFileSync(new URL(...))`**：本文件跑在 jsdom 里，`import.meta.url` 不是 `file:` 方案，实测 `new URL('../../../package.json', import.meta.url)` 抛 `TypeError: The URL must be of scheme file`；JSON 导入在 jsdom / node 两环境都成立（`resolveJsonModule` 已开），该理由也写在代码注释里供后人复用。
- **③ 「无徽章」用例改成真偏离态 + 模型报 `overridden`**：`value` 不再覆盖成 `showSessionBadge: false`（回到默认全开），只让草稿侧是 `'false'`（= 已保存 true / 草稿 false 的真偏离态）；并让状态替身按官方口径报 `overridden: () => true`，断言仍有零 `[data-tone]`、无「已覆盖 / 已更新」、行容器恰 4。这条现在**不是恒真**：徽章唯一出口是宿主 `Tag`（`span[data-tone]`），共享字段行对布尔行恒传 `overridden: false`（`settings-field-row.tsx:465`）、卡也不另行渲染——任一侧恢复徽章渲染即红。替身同时新增 `overriddenOf` 钩子（默认仍恒假），只在需要模拟「模型说覆盖」的用例里打开。
- **④ stub 的 `overridden` 与官方对齐**：`SettingsFormModel.field()` 无草稿时改判 `stored(field)`——官方口径是「user 层**存在该键**即覆盖」（`settings-form/form-model.d.ts:24,97`「presence, not a value comparison」「saving would leave a user-layer entry」，实现 `lib/index.js` 的 `stored()` 即 `user !== undefined && Object.hasOwn(user, field)`），不再恒 `false`；有草稿时维持官方分支语义（`set` → 真、`clear` → 假、解析失败 → `invalid` 且 `overridden` 假）。本包四处替身的用户层分别是 `{}` / `undefined`，故现有用例读数不变。

## 票面可观察完成读数

- 注册断言四项反转：`<按包槽恰一条 / key = 包名（读盘）/ locale = 命名空间 / 无 order·id·tab>` 见 `settings-register.spec.tsx` 第一条用例；缺 `configForms` 仍注册见第二条（并渲染出 4 个默认开、4 枚默认态禁用复位按钮、无保存行、有范围说明）。
- 卡测试覆盖：四项字段数（标签 / 复位 / switch 各 4）、复位只调 `actions.reset`（`edit` / `save` 0 次）、编辑只调 `actions.edit`（`reset` / `save` 0 次）、无覆盖徽章与空徽章容器（偏离态 + 模型报 `overridden` 下 `[data-tone]` 0、无「已覆盖 / 已更新」、行容器恰 4）、键序与字段表逐位一致、只读部署全禁用。
- 保留的有效部分：fail-open —— 注册侧（缺服务仍注册 + 默认值成页）在本票文件；读面三态在 `switches.spec.ts`（**两出口**共 7 条，含本轮补回的 `switchesOf` 2 条）；并存校验 —— 旧聚合子槽零注册、零声明探测（`spec` 0 次）。
- 旧子槽名：`grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-git-worktree/src` → 0 命中；`.../tests` → 0 命中（均 grep RC=1）。
- `skip` / `todo` / `only`：`grep -rnE '\.(skip|todo|only)\(|xit\(|xdescribe\(' packages/dsh-git-worktree/tests` → 0 命中（RC=1）。

## 机械读数（正文，日志在 task-back/logs/）

| 项 | 命令 | RC | 读数 |
|---|---|---|---|
| test | `pnpm -C packages/dsh-git-worktree test` | **0** | Test Files **40 passed (40)** / **Tests 913 passed (913)**（基线 25 failed / 896 passed = 921；上一版 911，本轮 +2） |
| typecheck | `pnpm -C packages/dsh-git-worktree typecheck` | **0** | `tsc --noEmit` 无输出（0 error；基线 45 条） |
| oxlint | `npx oxlint --deny-warnings packages/dsh-git-worktree` | **0** | Found 0 warnings and 0 errors（102 files / 119 rules）|
| oxfmt | `npx oxfmt --check packages/dsh-git-worktree` | **0** | All matched files use the correct format（113 files）|
| 旧子槽名 | `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-git-worktree/{src,tests}` | 1（=0 命中）| 0 / 0 |
| 新增 `as` / `any` / `@ts-expect-error` | `git diff -U0 -- packages/dsh-git-worktree/tests` 过滤 `+` 行 | 1（=0 命中）| 0 处（含本轮新增行）|
| skip / todo / only | 见上 | 1（=0 命中）| 0 |

## 边界（git status 实况）

本票改动 6 个文件，全在 `packages/dsh-git-worktree/tests/**`：

- `tests/stubs/ui-primitives.ts`
- `tests/client/components/settings/settings-register.spec.tsx`
- `tests/client/components/settings/switches.spec.ts`
- `tests/client/client-index.spec.ts`
- `tests/client/legacy-menu.spec.tsx`
- `tests/client/behaviors/session-lookup.spec.ts`

同包 `git status` 另有 3 个 `src/**` 文件为 **3.4 / 4.3 的既有未提交改动**（`client/index.ts`、`settings/register-settings-card.ts`、`settings/worktree-settings-card.tsx`），本票未写它们。未 commit、未 push、未改票面（`tasks.md` / `design.md` 的改动属并行票）。

## 未解项

1. **替身的泛型桥（本票最不确定的一处，已按评审裁决保留现写法）**：`configForms.get` 是泛型（`<T>(ns) => SettingsFormScope<T> | undefined`），一个可变快照替身要在类型上同时满足「注册器按 `Record<string, unknown>` 取」与「行为侧不给实参取」两处实例化。现写法把替身类型面收在 `SettingsFormScope<never>`（`never` 可赋给任何 `T | undefined`），运行期快照值用 `Object.assign(snapshot, { value })` 盖上。这**不是** `as` 断言，但依赖交叉类型行为；`Object.assign` 是 load-bearing（缺它则 N4 的「默认全开」与 `client-index` 三条门控的 `false` 读数即红），不是类型层蒙混。四个替身现已带同一段说明，防止后人「修正」成 `Record<string, unknown>` 再撞 TS2322。评审已裁决不收改成 `as unknown as`。
2. **`switchesOf` 已无消费者**：3.4 起卡改走宿主 `SettingsFormModel`，卡内不再自行投影，函数仍导出、现由 `switches.spec.ts` 两条断言钉住判据。若后续判为死代码要删函数，属 `src/**`，须另开票（本票边界不含）。
3. `SettingsFormModel` 替身只服务 `SettingsFormScope<Record<string, unknown>>`（非泛型类）：本包注册路径只以该形态调用它。若后续有测试直接以别的 `T` 实例化替身类，需要再把它泛型化。
