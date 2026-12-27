---
STATUS: APPROVED
TASK: T41
RC: typecheck 2（22 条，`src/**` 0 条；src-only RC=0）/ test 1（21 failed・448 passed・2 文件）/ oxlint 0 / oxfmt 0 / check:repo 1（29 处，本票改动文件 0 处）/ 旧子槽名与旧注册面 `src/**` 0 / `slot-contract` 0
EVIDENCE: task-back/logs/review-T41-{typecheck,typecheck-count,typecheck-src,test,oxlint,oxfmt,greps,residue,diff-greps,shared-symbols,check-repo,probe}.log（logs/ 不入库，读数已抄进本文件正文）
---

## 变更摘要

`dsh-figma-mcp` 注册点由「共享聚合 Tab 自有子槽 `heaven.plugins.settings.item`」改接宿主整包槽 `plugins.bundle.config`：`register.ts` 重写为 `registerBundleConfigPage(ctx, { packageName, namespace: NS, fields: FIGMA_MCP_FIELDS, card: 座位 })`，`index.ts` 删顶层 `scope` 取值与 `?? (() => {})`、无条件在 `ctx.effect` 内注册并出 `getApi` 单例，`contracts/slot-contract.ts` 整文件删除。判 **APPROVED**，本票无整改项；21 红 / 22 条 TS 全部可逐条归到 `tests/**` → **5.1**。

**边界排除声明**：`src/client/i18n/index.ts`、`src/client/components/settings/figma-mcp-settings-card.tsx`、`…module.css` 三个 `M` 项属同波兄弟票 **3.5**（`impl-T35.md`，mtime `01:00:15`；卡文件 mtime `00:54:26`），**不在本票边界**。本评审对其内容不作判定，只在下文「check:repo 归属」里按其产物记归属；本票实际改动仅 `index.ts` / `register.ts` / `D slot-contract.ts` 三项。

## 机械读数（评审者自跑，不采信回执）

对照基线：`task-back/logs/baseline-t32-*.log`（mtime `2026-12-04T23:59:47`，早于 4.1 的 `00:43–00:45` 与 3.5 的 `00:54`，即「3.5 改动前」的真基线）。

| 项 | 读数 | 归属 / 判定 |
|---|---|---|
| `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=2，22 条** | 18 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`（17×TS2322 + 1×TS2739）+ 4 `tests/client/components/settings/register.spec.ts`（1×TS2724 + 3×TS2345）；**`src/**` 0 条** → 5.1 |
| `npx tsc -p tsconfig.build.json --noEmit`（include 仅 `src/**`） | **RC=0** | 基线那 3 条 `src` 错（`index.ts` TS2724 / `register.ts` TS2724 + TS2769）本票已消 |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=1；`Test Files 2 failed | 17 passed (19)`、`Tests 21 failed | 448 passed (469)`** | 21 = 基线 18（同名，同文件）+ 本票契约反转新增 3（`register.spec.ts`）→ 5.1 |
| `npx oxlint --deny-warnings packages/dsh-figma-mcp` | **RC=0**（0 warnings / 0 errors，55 files） | PASS |
| `npx oxfmt --check`（两改动文件） | **RC=0**（2 files） | PASS |
| `grep -rn 'heaven\.plugins\.settings\.item' src` | **0（RC=1）** | PASS（含注释） |
| 同 grep | `tests`：1 行（`register.spec.ts:56`） | 5.1 |
| 旧注册面符号（`registerPluginsSettingsCard` / `PLUGINS_SETTINGS_CARD_ORDER` / `PLUGINS_SETTINGS_TAB` / `PluginsSettingsTab` / `SETTINGS_CARD_` / `settings.plugin.item` / `slot-contract`） | `src/**` **0（RC=1）**；`tests/**` **3 行**（`register.spec.ts:13,51,91`，全是 `PLUGINS_SETTINGS_CARD_ORDER`） | src PASS；tests → 5.1 |
| `grep -rn 'slot-contract' packages/dsh-figma-mcp --exclude-dir=lib --exclude-dir=node_modules` | **0（RC=1）** | 文件真删（`git` 记 `D`，16 行全删，非掏空） |
| 键面 `\b(id|order|tab|tabKey|scope|localeNs)\s*:`（两改动文件） | **0（RC=1）** | PASS |
| `git diff` 新增行的 ` as ` / `@ts-expect-error` / `any` | **1 / 0 / 0** | 唯一 `as` 是 `import { createElement as h }`（改造前同写法，非类型断言）；无强转 |
| `@heavenzhen999/dsh-figma-mcp` 在 `src/**` 的字面量 | **1 处**（`src/shared/config.ts:36` 的 `PACKAGE_NAME`） | 无第二个包名出处 |
| `git status --porcelain packages/dsh-figma-mcp` | 6 项：本票 `D slot-contract.ts` / `M index.ts` / `M register.ts`；3.5 `M i18n/index.ts` / `M card.tsx` / `M module.css` | 边界 WITHIN |
| `git log --oneline -1` / `git diff --stat` | HEAD 仍 `75241d6d`；无 staged、无 commit；`git diff --stat` 内含 4.2 / 4.3 / 3.x 的既有改动 | PASS |
| `pnpm check:repo` | **RC=1，29 处**（回执写 17，已过时） | `R-1-CL-SLOT-*` **0 处**；本票两改动文件 **0 处**；逐行归属见下 |
| 一次性探针（评审者自写，跑完即删） | **RC=0，3 passed** | 见「判定二 / 判定三」的运行时证据 |

### `check:repo` 29 处逐行归属

- **本包 `src/**` 4 行（无一行在本票文件里）**：`figma-mcp-settings-card.tsx:192` `R-2-CM-SHARE-1`（与 `open-in-editor-settings-card.tsx:111` 成对）；同文件 `:114` / `:151` / `:228` `R-1-CM-DOC-6`（注释里 `card-api.ts` 未写仓根全路径）→ 全部是 3.1/3.2/3.5 的卡产物（票面已裁决 figma 卡的 `R-1-CM-DOC-6` 归 3.x，见 4.1 段以外的既有裁决），**不归本票**。
- **`dsh-open-in-editor/src/**` 3 行**：`open-in-editor-fields.ts:5,9` `R-1-CM-DOC-6` ×2 + `open-in-editor-settings-card.tsx:111` `R-2-CM-SHARE-1` → 4.2 / 3.3 面。
- **`packages/dsh-plugin-shared/README.md` 22 行，全为 `R-2-CM-SHARE-4`「使用方登记行」**（导出名逐行）：`pluginDisplayName`、`SettingRow`、`SettingsCardShell`、`rowStatusTextOf`、`SettingsFieldRow`、`DOT_STATE_OF_TIER`、`TAG_TONE_OF_TIER`、`classes`、`registerBundleConfigPage`、`CONFIG_PAGE_KEY`、`CONFIG_PAGE_TEXT_ZH`、`PLUGINS_SETTINGS_ITEM_SLOT`、`SETTINGS_PLUGINS_TAB_SLOT`、`HEAVEN_PLUGINS_TAB_ID`、`HEAVEN_PLUGINS_TAB_ORDER`、`PLUGINS_SETTINGS_CARD_ORDER`、`PLUGINS_SETTINGS_TAB_NS`、`PLUGINS_SETTINGS_TAB_TITLE_KEY`、`PLUGINS_SETTINGS_TAB_EMPTY_KEY`、`PLUGINS_SETTINGS_TAB_TEXT`、`registerPluginsSettingsCard`、`PluginsSettingsTab`。其中**确由 4.1 触发的只有 3 行**（`registerBundleConfigPage` 新增导入方；`registerPluginsSettingsCard` / `PluginsSettingsTab` 移出方），另 8 行的 figma 侧由卡改写（3.1/3.2/3.5）触发，其余由 4.2/4.3 触发。**整组已由控制器裁决授权 7.1 收口**（`tasks.md` 7.1 段与 review-T43 重点判定二），本票不改、不判 Important。
- 票面 4.1 的可观察完成只要求「槽名常量与汇合点判据在本包绿」：`R-1-CL-SLOT-1/2/5/6` 全 0，**该条成立**。回执「17 处」与现读数差 12 行，是回执读数时点（`00:48`）早于 3.5 卡改写（`00:54`）所致，属读数时效问题，见 Suggestion-1。

## 七条判定

### 判定一：注册形状同形 —— ✅ 成立

- 入参恰四键：`register.ts:85-90` `{ packageName: PLUGIN_PACKAGE_NAME, namespace: NS, fields: FIGMA_MCP_FIELDS, card: FigmaMcpSettingsCardSeat }`，无 `id` / `order` / `tab` / `tabKey` / `scope` / `localeNs`（键面 grep 0）。
- 落库 meta 由共享注册器唯一构造，恰三键：`plugins-config-slot.ts:100-105` = `{ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: options.packageName, locale: options.namespace }`。探针断言 `Object.keys(meta).sort()` 逐字等于 `['key','locale','name']` 且三值分别为 `'plugins.bundle.config'` / `PLUGIN_PACKAGE_NAME` / `NS`（3 passed）。
- 与先例逐字同形：4.2 `register.ts:54-59`、4.3 `register-settings-card.ts:51-57` 的 options 同为这四键；唯一形态差异是 figma 的 `card` 传**座位包装**而非卡本体 —— 那正是 `design.md:246-252` 为 `api` 注入规定的形态（`FigmaMcpSettingsCardProps extends ConfigCardProps { api }`），不是自创键。
- 去重与「恰一条」：探针在同一 `ctx` 上两次调用 → `slots.inject` 1 次、meta 1 条；共享侧按 `packageName` 复用（`plugins-config-slot.ts:86-88`）。

### 判定二：包名常量的做法 —— ✅ **可接受，不必改回字面量**

裁决理由（三条，均可复核）：

1. **票面三项要件都满足**：值逐字等于 `package.json` 的 `name`（探针读 `package.json` 断言 `PLUGIN_PACKAGE_NAME === pkg.name` → 通过）；由注册点导出（`register.ts:56` `export const PLUGIN_PACKAGE_NAME = PACKAGE_NAME`）；`index.ts` 转出（`index.ts:33` `export { PLUGIN_PACKAGE_NAME }`，探针断言 `FromIndex === PLUGIN_PACKAGE_NAME`）。
2. **没有引入第二个包名出处，反而少一个**：本包 `src/**` 里 `@heavenzhen999/dsh-figma-mcp` 字面量只有 `src/shared/config.ts:36` 一处（`grep -rc` 逐文件：config.ts 1、register.ts 0、index.ts 0）。改成注册点写新字面量会**新增**第二处同值字面量，且它与 `cordis.patch.yml` 的锁步测试（`tests/bundle-entry-id.spec.ts:24-27` 已判 `PACKAGE_NAME` 与 patch 行逐字相同）脱钩。
3. **先例的字面量是「该包本来没有包名常量」造成的**，与本包上下文不同：4.2 / 4.3 / cost-panel 的 `src/**` 里包名字面量都只有注册点这 1 处（实测各 1），figma 则有既有的 `PACKAGE_NAME`；因此「同形」应落在**注册项的四个键与导出/转出契约**上，而不是「常量必须以字面量初始化」。别名的值面没有新的运行期依赖：`src/shared/config.ts` 本来就是 client 图的一部分（`figma-mcp-fields.ts:19`、`card.tsx:60`、`i18n/index.ts:24` 已在导入），不新增 bundle 边。
4. 代价仅一条（Suggestion-3）：`PACKAGE_NAME` 的文档注释写的是「= bundle patch 行的 name」，没有一句话把它与 `package.json` 的 `name` 绑定，且全仓没有测试钉住这一点（字面量写法同样没有）。本票不要求补。

### 判定三：`getApi()` 惰性 —— ✅ 成立

- **页面未打开不建实例**：`index.ts:55-61` 是模块级 `let cardApi` + `cardApi ??= createFigmaMcpCardApi()`，唯一消费点是座位渲染体（`register.ts:82` 的 `deps.getApi()`）；注册期不触达（探针 `getApi` spy 在 `registerSettingsCard` 之后 0 次调用）。
- **单例，不是每次渲染新建**：`createFigmaMcpCardApi` 在 `src/**` 只有 `index.ts:59` 一处调用（grep 实证），座位只做 `deps.getApi()`，因此卡的 `useEffect([api])` 依赖恒为同一引用，不会反复重拉。
- 说明一点（不构成问题）：`deps.getApi()` 在**每次座位渲染**都会执行，但返回同一实例，代价是一次空值判断；这也正是「注册期拼一次、`api` 渲染期懒取」的既定形态（`design.md:261-268`）。

### 判定四：座位拼装 —— ✅ 成立

- 座位只做一次拼装：`register.ts:81-83` `h(FigmaMcpSettingsCard, { ...props, api: deps.getApi() })`；`props` 是共享派生的 `ConfigCardProps` = `{ state, actions, t }`（`plugin-config-page.tsx:80-84`），座位只补 `api` 一个自有字段，不 forward 宿主键。
- 卡不解构宿主注入对象：卡文件 `figma-mcp-settings-card.tsx:183` 解构的是 `{ state, actions, t, api }`（卡自有面 + 自有注入），全文 `view` 0 命中，`t` 由共享合成，卡内不出现 `scope` / `scope.set`。
- 组件身份稳定：座位函数在注册期创建一次（`registerSettingsCard` 体内部），不是渲染期新建；同一 `ctx` 的重复注册走共享去重，不会换掉已注册组件。

### 判定五：`slot-contract.ts` 删除与旧子槽名归零 —— ✅ 成立

- 文件真删：`git` 记 `D packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts`（16 行整删，`diff --numstat` = `0 / 16`），`src/client/contracts/` 现仅剩 `css-modules.d.ts`；包内（排除 `lib`/`node_modules`）`slot-contract` 0 命中。
- `src/**` 旧子槽名 0（含注释，RC=1）；旧注册面符号 `src/**` 0。
- `tests/**` 残留读数列出并归属 **5.1**：`tests/client/components/settings/register.spec.ts:56`（`heaven.plugins.settings.item` 字面量）、`:13` / `:51` / `:91`（`PLUGINS_SETTINGS_CARD_ORDER`）、`:18` / `:45`（`FigmaMcpSettingsScope` 已随 3.1 从卡文件移除）。
- 边界外残留（均已有归属票，本票不动）：`lib/client.js` / `lib/client.js.map` 旧名字面量（陈旧构建产物 → 6.1）；包 `README.md:119`（「注册在本仓自有 list 子槽…`order` = 80」→ **6.1** 明文要求「包 `README.md` 与 `docs/limits/figma-mcp.md` 内旧子槽名归零」）。

### 判定六：早退与无条件注册 —— ✅ 成立

- `register.ts` 全文 `if (` **0 处**，无形参 `scope`，无 `scope === undefined` 守卫；返回类型 `() => void`（`:71`），不再可能返回 `undefined`。
- `index.ts` 无 `?? (() => {})`（`??` 只剩 `:59` 的 `??=` 单例与注释引文），注册在 `ctx.effect` 内且把 disposer 直接交回（`:83`），前面没有守卫、没有条件分支。
- 缺 `configForms` 仍注册，**运行时佐证**（不只读代码）：探针在不给 `configForms` 的 fake ctx 上得到 `slots === ['plugins.bundle.config']`、meta 1 条、返回函数、`getApi` 0 调；既有用例反转的两条红同样指向该行为（`register.spec.ts` `[2/21]` 旧断言期望 `undefined` 实收函数、`[4/21]` 实收 `['plugins.bundle.config']`）。

### 判定七：红点归属 —— ✅ 逐条在 `tests/**`，且与 3.5 前基线同名

- **typecheck 22 = 基线 22**，构成变化：基线 `src` 3 条（`index.ts` TS2724、`register.ts` TS2724 + TS2769）→ 本票 **0**；基线 `tests` 19 条（卡 18 + `register.spec` 1×TS2724）→ 现 22 条（卡 18 同名同码 + `register.spec` 1×TS2724 + **新增 3×TS2345**）。新增 3 条是 `register.spec` 的 fake ctx 缺 `Context` 的 33 个成员所致（`registerSettingsCard(ctx: ClientContext, …)` 按 `design.md:267` 的签名收口），属测试侧 → 5.1。
- **test 21 = 基线 18 + 3**：`comm` 比对失败用例全名，**新增恰好 3 条**（`register.spec.ts` 的「id/order/locale」「scope 缺席时不注册」「并存校验」），**消失 0 条**，**同名 18 条**（全是卡文件旧卡面用例，基线 `23:59` 即已红）。故：无一红是 3.5 制造、也无一红被算到 3.5 头上；3.5 的卡改写（`00:54`）既不增加也不减少这 18 条。
- 反向排除：`src-only tsc` RC=0，oxlint 0，说明两改动文件没有类型/卫生缺陷；21 红全部可由「旧测试断言旧契约 + 替身缺口」解释（`SettingsFormModel` 尚未在 `tests/stubs/ui-primitives.ts` 导出，5.1 派发前置）。

## FINDINGS

- **Suggestion-1｜回执的 `check:repo` 读数已过时（17 → 29），勿作为下游证据复用**。证据：`logs/review-T41-check-repo.log` 末行「check:repo失败（29 处）」；分解 = `R-2-CM-SHARE-4` 22 + `R-2-CM-SHARE-1` 2 + `R-1-CM-DOC-6` 5。差值 12 行全在 `shared/README.md` 的使用方登记行，且回执写于 `00:48`、3.5 的卡改写落盘于 `00:54`。影响面：7.1 收口时须重新计数，不得沿用「17 处」；对本票判定无影响（`R-1-CL-SLOT-*` 0、本票文件 0）。
- **Important（边界外，交控制器裁决，不计本票整改）｜共享注册器的去重分支返回的不是同一个 disposer，与其自身文档相反**。证据：`plugins-config-slot.ts:86-88` 命中去重后 `return existing`，但首次调用写入 `registered` 的是 `:109` 的**原始** inject disposer，而返回给调用方的是 `:110-115` 的**包装**闭包（负责 `registered.delete` + `model.dispose()`）。评审者探针实测：同一 `ctx` 两次调用 `registerBundleConfigPage` → `a === b` 为 **false**（`logs/review-T41-probe.log` 首轮原生复现，非本票代码）。后果：同一 `ctx` 上重复注册（fiber 重放）时，第二个调用方拿到的是「不 dispose 模型、不清 map」的裸 disposer，`model.dispose()` 与去重表清理可能落到错误的一方；若首个 effect 先卸载则后者变双重 dispose。**不是 4.1 引入**（shared 本批零改动，`design.md:143` 明令共享包无文件改动），4.2/4.3 评审亦未覆盖此路径。建议交 shared 归属方或 7.1 之后的独立小票修：去重分支改成 `return registered.get(packageName) ?? disposeWrapper`，并把包装闭包本身存进 map。
- **Suggestion-2｜5.1 派发前置要写全三项**（只写 `SettingsFormModel` 替身会二次返工）：① `tests/stubs/ui-primitives.ts` 补 `SettingsFormModel`（照 `dsh-cost-panel/tests/stubs/ui-primitives.ts:749`）；② `register.spec.ts` 的 fake ctx 需按 `ClientContext` 断言或补齐（现 3 条 TS2345），并删 `FigmaMcpSettingsScope` 导入（TS2724）；③ 新契约断言按「meta 恰 `{name,key,locale}`、key = `PLUGIN_PACKAGE_NAME`、locale = `NS`、无 `id/order/tab`」改写三条旧用例。
- **Suggestion-3｜别名与 `package.json` 的绑定目前只靠值，没有守卫**。`src/shared/config.ts:36` 的注释只说「= bundle patch 行的 name」；`PACKAGE_NAME` 与 `package.json` 的 `name` 之间无测试（字面量写法同样没有）。若要补，最省的一处是在 `tests/bundle-entry-id.spec.ts` 增一条读 `package.json` 的断言，归 5.1/6.1 顺手，不占本票。

## REMEDIATION

本票 **无需整改**。5.1 与 7.1 的承接项：

1. **5.1**：按 Suggestion-2 三项派发（替身类 + fake ctx 类型 + 三条注册断言改写），此后包级 `test` / `typecheck` 应回到 `RC=0`；同时清 `tests/**` 的旧符号残留（`register.spec.ts:13,18,45,51,56,91`）。
2. **7.1**：`shared/README.md` 22 行使用方登记行一次性收口，并重新跑 `check:repo` 取新基线（≥29 处为起点）；本票不复用「17 处」。
3. **控制器/ shared 归属方**：Important 那条（去重返回不同 disposer）不在 4.1/4.2/4.3 任何一票的边界内，需单独裁决是否开小票。

## SUMMARY

注册形状（恰四入参 / 落库恰 `{name,key,locale}`）、座位拼装、`getApi` 惰性单例、`slot-contract.ts` 真删、旧子槽名与旧注册面在 `src/**` 归零（含注释）、去早退与无条件注册、`ctx.effect` 持 disposer —— 七项全部在边界内做对，且都经评审者自跑读数或一次性探针独立印证。包名采用「既有 `PACKAGE_NAME` 的别名」判定为**可接受**：三项票面要件实测满足，包内包名字面量仍只 1 处，改成字面量反而制造第二出处并与既有锁步测试脱钩；先例的字面量是「该包本无包名常量」的上下文差异，不构成「必须字面量」。红点归属干净：22 条 TS 与 21 条 test 全在 `tests/**`，其中 18 条与 3.5 前基线同名（非 3.5 制造，非本票制造），本票只新增 3 条 `register.spec` 契约反转红与 3 条 test 侧 TS 签名红，全部 → 5.1；`src/**` typecheck 反而从基线 3 条降到 0。唯一需注意的读数偏差是回执的 `check:repo` 17 处已涨到 29 处（全在 `shared/README.md` 登记行与 3.x 卡产物，已裁决归 7.1 / 3.x）。判 **APPROVED**。
