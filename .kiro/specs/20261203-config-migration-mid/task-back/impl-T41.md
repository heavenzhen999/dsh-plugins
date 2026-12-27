---
STATUS: DONE
TASK: T41
RC: test 1（21 红，全在 tests/** → 5.1）/ typecheck 2（src 0 错、tests 22 条 → 5.1；src-only build-config 0）/ oxlint 0 / oxfmt 0 / check:repo 1（17 处既有，无本票新增）/ 旧子槽名与旧注册面 grep 0 / slot-contract grep 0
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T4.1-{typecheck-before,typecheck,typecheck-src,test,oxlint,oxfmt,check-repo}.log（logs/ 不入库，读数已抄进正文）
---

## 变更摘要

`dsh-figma-mcp` 的配置页注册点从「共享聚合 Tab 自有子槽 `heaven.plugins.settings.item`」改接宿主整包配置槽 `plugins.bundle.config`，同批先例为 T4.2（open-in-editor）/ T4.3（git-worktree）。

- `packages/dsh-figma-mcp/src/client/components/settings/register.ts`（重写）：
  - 注册调用改 `registerBundleConfigPage`，options 恰四键 `{ packageName, namespace: NS, fields: FIGMA_MCP_FIELDS, card }`；不传 `id` / `order` / `tab` / `tabKey` / `scope`。
  - 座位只做「卡自有面 `{ state, actions, t }` + `api`」一次拼装（`FigmaMcpSettingsCardSeat`，注册期建一次），`api` 经 `deps.getApi()` 在渲染期懒取。
  - 去 `scope` 形参、去 `scope === undefined` 守卫、去 `CardSeatProps` / `SettingsCardContextLike` 旧注入面类型与 `as` 强转。
  - 包名常量 `PLUGIN_PACKAGE_NAME` 由本模块导出，值等于 `package.json` 的 `name`。
- `packages/dsh-figma-mcp/src/client/index.ts`（重写）：删本地 `ConfigFormsLike` / `FigmaClientServices` / 顶层 `scope` 取值；删 `?? (() => {})` 兜底，改为无条件 `ctx.effect(() => registerSettingsCard(ctx, { getApi: getCardApi }), …)` 并在 effect 内持有 disposer；`getCardApi()` 为模块级惰性单例（设置页未打开不建实例，卡的 `useEffect([api])` 只拿同一个实例）；`export { PLUGIN_PACKAGE_NAME }`。
- 删除 `packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts`（`SETTINGS_CARD_ID` / `SETTINGS_CARD_ORDER` / `SETTINGS_CARD_SLOT` 三个旧导出随迁移作废）。
- 注释里对该子槽的表述一并改写（两文件头注 + 步骤注释；本包 `src/**` 的「聚合 Tab 子槽」表述 0 命中，仅剩「`ctx.effect` 聚合」这种无关词）。

## 逐项证据（票面四项可观察完成）

### 1. 按包槽恰一条以包名为 key 的注册

- 本包 `src/**` 只有一处注册入口：`packages/dsh-figma-mcp/src/client/components/settings/register.ts:85` 的 `registerBundleConfigPage(ctx, …)`；`index.ts:83` 只在 `ctx.effect` 内调一次 `registerSettingsCard`（`grep -rn 'registerSettingsCard|registerBundleConfigPage' packages/dsh-figma-mcp/src` → register.ts 定义 1 + 调用 1、index.ts 调用 1）。
- 落库 meta 由共享注册器唯一构造：`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:98-107` = `{ name: PLUGINS_BUNDLE_CONFIG_SLOT, key: options.packageName, locale: options.namespace }`；同包去重按 `packageName`（`:82-88` 的 `registrations` WeakMap，`:87` `existing` 直接复用）。本包 `src/**` 无第二条同 key 注册。
- 包名逐字：`node -e "require('./packages/dsh-figma-mcp/package.json').name"` → `@heavenzhen999/dsh-figma-mcp`；`packages/dsh-figma-mcp/src/shared/config.ts:36` 的 `PACKAGE_NAME` 逐字相同；`register.ts:56` `export const PLUGIN_PACKAGE_NAME = PACKAGE_NAME`，`index.ts:30` 导入、`:33` 转出。
- 禁止键读数：对两个改动文件跑 `grep -nE '\b(id|order|tab|tabKey|scope|localeNs)\s*:'` → 0 命中（RC=1）。
- 运行期交叉证据（旧断言反转的失败读数）：`tests/client/components/settings/register.spec.ts` 的「并存校验」旧断言期望 `['heaven.plugins.settings.item']`，实收 `['plugins.bundle.config']`（test 日志 `[3/21]`）——用无 `configForms` 的 fake ctx 拿到**恰一条**按包槽注册项。

### 2. 本包 `src/**` 旧子槽名 0 命中（含注释）

- `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-figma-mcp/src` → 0（RC=1）。
- 旧注册面符号 `registerPluginsSettingsCard` / `PLUGINS_SETTINGS_TAB` / `PLUGINS_SETTINGS_CARD_ORDER` / `SETTINGS_CARD_ID` / `SETTINGS_CARD_ORDER` / `SETTINGS_CARD_SLOT` / `settings.plugin.item` → 本包 `src/**` 0（RC=1）。旧符号只剩 `tests/**` 与 `lib/**`（陈旧构建产物，非本票边界），归 5.1/构建刷新。
- `grep -rn 'slot-contract' packages/dsh-figma-mcp --exclude-dir=lib --exclude-dir=node_modules` → 0（RC=1，含注释）；文件已删，`src/client/contracts/` 仅剩 `css-modules.d.ts`。

### 3. 缺 `configForms` 时仍有注册调用

- 代码面：`register.ts` 无 `scope` 形参、无 `scope === undefined` 早退；`index.ts` 无 `?? (() => {})`，注册无条件执行。共享注册器在 `ctx.configForms` 缺席时 `raw === undefined` → 不建模型 → 仍走 `ctx.slots.inject(PLUGINS_BUNDLE_CONFIG_SLOT, register)`（`plugins-config-slot.ts:90-107`），页面走默认值回退分支。
- 运行期证据（旧 fail-open 用例反转为红）：`registerSettingsCard(ctx, undefined)` 现在返回 `[Function anonymous]` 而非 `undefined`（test 日志 `[2/21]`，`expect(...).toBeUndefined()` 失败）；同一 fake ctx（无 `configForms`）下 `registered` 恰一条 `plugins.bundle.config`（`[3/21]`）。即：缺服务时既注册、也不抛。

### 4. `pnpm check:repo` 的槽名常量与汇合点判据在本包绿

- `pnpm check:repo` → RC=1，全仓 17 处（与票面「17 处既有命中」一致），`R-1-CL-SLOT-1` / `R-1-CL-SLOT-2` / `R-1-CL-SLOT-5` / `R-1-CL-SLOT-6` 均 0 命中——槽名字面量与「汇合于 `src/client/index.ts`」在本包绿。
- 本包 `src/**` 命中仅 4 行，全部**非本票引入**且不在两个改动文件：
  - `figma-mcp-settings-card.tsx:218` `R-2-CM-SHARE-1`（与 `open-in-editor-settings-card.tsx:111` 成对，3.2 已批准产物）；
  - `figma-mcp-settings-card.tsx:150/175/254` `R-1-CM-DOC-6`（3.2 产物）。
- 票面说「figma 卡 `R-1-CM-DOC-6` 5 处」：实际读数 3 处在 figma 卡、另 2 处在 `open-in-editor-fields.ts:5,9`，合计 5 处同规则；与票面的差异是分布位置，不是数量。
- 自引入的 1 处已就地修掉：初版 `register.ts:53` 注释写 `tests/bundle-entry-id.spec.ts` 被判 `R-1-CM-DOC-6`，改成仓根全路径 `packages/dsh-figma-mcp/tests/bundle-entry-id.spec.ts` 后复跑回到 17 处基线，本票改动文件 0 命中。

## 机械读数

命令形态均为 `<cmd> > …/logs/T4.1-<项>.log 2>&1; echo RC=$?`。

- **包内 typecheck（全量）**：`pnpm -C packages/dsh-figma-mcp typecheck` → **RC=2**；共 22 条，按文件：`tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 18、`tests/client/components/settings/register.spec.ts` 4；**`src/**` 0 条**（改前 3 条：`index.ts` 1 + `register.ts` 2）。
- **src-only typecheck**：`npx tsc -p tsconfig.build.json --outDir /tmp/t41-figma-types`（`include` 只含 `src/**`）→ **RC=0**（`T4.1-typecheck-src.log`）。
- **包内 test**：`pnpm -C packages/dsh-figma-mcp test` → **RC=1**；`Test Files 2 failed | 17 passed (19)`、`Tests 21 failed | 448 passed (469)`；失败全在两个旧测试文件（卡 18、注册 3）。
- **oxlint**：`npx oxlint --deny-warnings packages/dsh-figma-mcp` → **RC=0**（0 warnings / 0 errors，55 files）。
- **oxfmt**：`npx oxfmt --check` 两个改动文件 → **RC=0**。
- **旧子槽名**：`grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-figma-mcp/src` → **0**。
- **旧注册面符号**：`registerPluginsSettingsCard|PLUGINS_SETTINGS_TAB|PLUGINS_SETTINGS_CARD_ORDER|SETTINGS_CARD_ID|SETTINGS_CARD_ORDER|SETTINGS_CARD_SLOT|settings\.plugin\.item` → 本包 `src/**` **0**。
- **slot-contract**：包内（排除 `lib`/`node_modules`）→ **0**。
- **check:repo**：**RC=1，17 处**，`R-1-CL-SLOT-*` 0 处；本票改动文件 0 处。

## 边界（git status 实况 + 未提交说明）

本票实际改动（仅此三项）：

```
 D packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts
 M packages/dsh-figma-mcp/src/client/index.ts
 M packages/dsh-figma-mcp/src/client/components/settings/register.ts
```

工作树里另有**非本票**改动，均未触碰、未回退：

- `.kiro/specs/20261203-config-migration-mid/{design,tasks}.md`（spec 主控方的既有修改）；
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.{tsx,module.css}`（3.2 已批准、3.5 将改）；
- `packages/dsh-open-in-editor/**`、`packages/dsh-git-worktree/**`（4.2 / 4.3 产物）；
- `.kiro/…/task-back/*.md`（他人回执，未跟踪）。

未改 `tests/**`、`i18n/**`、`figma-mcp-settings-card.tsx`、`packages/dsh-plugin-shared/**`、另两包、`.kiro/**` 票面；无 `git add` / commit / push；HEAD 未动。

## 红点归属（全部 → 5.1，本票不修）

- **typecheck 22 条**（全 `tests/**`）：
  - `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 18 条：仍按旧卡面传 `{ t, scope }`（缺 `state`/`actions`/`api`，报 `TS2739/TS2322`，运行期表现为 React `Cannot read properties of undefined (reading 'writable')`）。
  - `tests/client/components/settings/register.spec.ts` 4 条：旧 `registerSettingsCard(ctx, scope)` 双参签名（新签名第二参是 `{ getApi() }`）、`FigmaMcpSettingsScope` 已随 3.1 从卡文件移除（`TS2724`）。
- **test 21 条**（2 文件）：
  - `register.spec.ts` 3 条：① 旧断言要求 `id=figma-mcp / order=80 / name=heaven.plugins.settings.item`；② 旧「scope 缺席即不注册」期望 `undefined` 与零注册；③ 旧「并存校验」要求聚合子槽一条、按包槽零注册。三条都是旧契约，反转后即新契约。
  - `figma-mcp-settings-card.spec.tsx` 18 条：旧卡头/折叠/实时写入（`scope.set`）/「已更新」/状态句切分/`fetch` 断言等 3.1 前的卡面语义。
- **`SettingsFormModel is not a constructor` 未在本轮出现**：旧 fake ctx 不提供 `configForms`，共享注册器跳过建模型分支。5.1 按新契约传 `configForms` 后会撞到替身缺口——`packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts` 未导出 `SettingsFormModel`（该文件 102 行，无该类），照 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:749` 的忠实替身补上即可；属 `tests/**`，归 5.1。这是 5.1 的派发前置。

## 未解项 / 自认不确定

1. **包名常量的形态**：本包 `src/shared/config.ts` 已有 `PACKAGE_NAME`（且 `tests/bundle-entry-id.spec.ts` 已判它与 bundle patch 行逐字相同），故 `PLUGIN_PACKAGE_NAME` 写成 `= PACKAGE_NAME` 的别名，避免同一个字面量出现两份；T4.2/T4.3 先例是注册点写新字面量（那两个包没有第二处出处）。若评审要求与先例逐字同形，可改成字面量，但会在包内多一处包名字面量。
2. **`getApi` 单例落在 `index.ts`**：与 `dsh-cost-panel` 先例一致（`index.ts` 模块级 `ensureApi` + `registerSettingsCard(ctx, { getApi })`），register.ts 只做座位拼装；design 的 `registerSettingsCard(ctx, deps)` 签名得到满足。若评审希望 `getApi` 也归注册点，可把单例移进 `register.ts` 并让 `index.ts` 不再 import `card-api.ts`。
3. **`check:repo` 剩余 17 处**：与本票有因果关系的只有 `packages/dsh-plugin-shared/README.md` 中 `registerBundleConfigPage` 使用方登记行（新增了 `dsh-figma-mcp`），属 shared README 收口，按票面不归本票；未越界修改。
4. **`lib/types` 陈旧**：包内 `lib/types/client/contracts/slot-contract.d.ts` 等旧声明仍在（构建产物，未跟踪、不参与 typecheck/test），由 6.1 构建刷新，本票不动。
