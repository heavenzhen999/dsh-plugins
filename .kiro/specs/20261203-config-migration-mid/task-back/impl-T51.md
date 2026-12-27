---
STATUS: DONE
TASK: T51
RC: test 0（19 files / 475 passed；基线 2 failed / 21 failed・448 passed・469）/ typecheck 0（基线 RC=2 / 22 条全在 tests/**）/ oxlint 0 / oxfmt 0 / 旧子槽名与旧契约符号 grep 0 / check:repo 1（31 处，本票四文件 0 处）
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T5.1-{baseline-test,baseline-typecheck,test,test-verbose,typecheck,oxlint,oxfmt,check-repo,oxfmt-fix}.log（logs/ 不入库，读数已抄进本文件正文）
---

## 变更摘要

只动 `packages/dsh-figma-mcp/tests/**`（4 文件），`src/**` 零改动。

- `tests/stubs/ui-primitives.ts`（+300 行）：
  - 补 `SettingsFormModel`（注册期装配草稿模型；共享注册器 `registerBundleConfigPage` 在 `configForms` 在场时 `new SettingsFormModel(...)`，缺它整条注册链抛 `is not a constructor`）。语义与 `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts:748` 的同名类逐字同源（编辑只入草稿、`save` 才 `mutate`、空草稿按 `clear`、任一草稿不可接受则整次保存不发写、`resetField` 取组合层 `base` 的格式化文本）；类型面按本包「布尔字段 + 草稿 + 单保存」收敛成非泛型（`packages/dsh-git-worktree/tests/stubs/ui-primitives.ts:770` 的写法），因此**替身内不新增 `as`**。
  - 补卡体用到的三枚宿主组件 `Button` / `Tag` / `StateDot`（测试行按钮、状态段徽章与状态点；此前替身缺这三个导出，卡一渲染就 `Tag is not a function`）。
  - 头注改为「四片：图标 / Switch / Menu + 设置卡的三枚宿主组件与 settings form 段」，并写明 settings form 片的来源与取舍。
- `tests/client/components/settings/register.spec.ts`（重写）：fake ctx 改「真 cordis `Context` 实例 + `Object.assign` 挂服务面」（`ClientContext = Context`，手写对象补不齐数十项）；`configForms` 单实例 + `SettingsFormScope<never>` + `Object.assign` 盖运行期值；断言从「旧聚合子槽 / id / order / scope 缺席不注册」反转为「按包槽恰一条 / key = 包名 / locale = 命名空间 / 无 id・order・tab / 缺 `configForms` 仍注册 / 旧子槽零注册零探测 / 注销回调 inject disposer」。
- `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`（重写，22 例）：删掉旧卡面（`{t, scope}` 注入、折叠卡头、`scope.set` 实时写入、壳的 loading 占位、行内「已更新 / 更新失败」）；改为直接喂共享卡面 `{ state, actions, t }` 桩 + 注册点注入的 `api` 桩，覆盖三段结构、草稿动作、四档同档取色与双键逐字文案、状态段只认重拉读数、两支红可分辨、在飞灰档；保留 `card-api` 的三条既有真实取数面用例（空体 POST / 错误信封 / 网络层抛错同形），未新增卡片层 fail-open 用例。
- `tests/client/i18n/locales.spec.ts`（+2/-1 例）：期望键集从手写清单改为 `Object.values(KEY)`（KEY 新增键漏进任一侧即红），并新增状态段九支「徽章键 ↔ 说明键」成对断言（徽章非空、不含 `：，,:（(`、说明句与徽章不同文）。
- `tests/client/components/settings/figma-mcp-fields.spec.ts` 未改：票面「键与默认值与包内 schema 同源、`kind` 只有 `boolean`」已由该文件 + `tests/behaviors/config.spec.ts` 覆盖（见下文断言位置）。

## 22 条 typecheck 红逐条闭合（基线 `T5.1-baseline-typecheck.log`，`src/**` 0 条）

| # | 基线错误 | 归属改动 | 闭合方式 |
| --- | --- | --- | --- |
| 1–17 | 卡 spec `TS2322`：`{ t, scope }` 不可赋给 `FigmaMcpSettingsCardProps` | 卡 spec 整体重写 | 用例改传 `state` / `actions` / `t` / `api` 四键；`scope` 形参与 `ScopeStub` / `makeScope` / `push` 全删（`grep -rn 'scope=' tests/client/settings` → 0） |
| 18 | 卡 spec `TS2739`：`{ t }` 缺 `api, state, actions` | 同上 | 「scope 缺席不渲染」旧用例删除（卡不再早退，`state` 由共享包装组件恒给） |
| 19 | register spec `TS2724`：`FigmaMcpSettingsScope` 无导出（4.1 已随卡删除该类型） | register spec 重写 | 该 import 整行删除，文件不再引用旧类型 |
| 20–22 | register spec `TS2345` ×3：手写对象不是 `Context` | register spec 重写 | `Object.assign(new Context(), { configForms, slots })`，返回类型按 `ClientContext`（= cordis `Context`）收口；服务面形状仍由本文件具名面（`InjectRecord` / `Entry`）把守 |

现读数：`pnpm -C packages/dsh-figma-mcp typecheck` → **RC=0，0 条错误**。

## 21 条 test 红逐条闭合（基线 `T5.1-baseline-test.log`）

### 卡 spec 18 条

| 旧用例 | 处置 | 新用例（断言位置） |
| --- | --- | --- |
| `scope 缺席：不渲染任何节点（fail-open）` | 删（卡无早退；`state` 恒给） | — |
| `默认折叠：卡头可见、卡体不可见` | 删（卡头 / 折叠归宿主 `PluginConfigPage`） | — |
| `展开后：恰 1 个 SettingRow + 开关 + 指引段 + 状态行` | 重写为卡体本体断言 | 「三段齐全且无段标题」`:309`、「标签数 = 复位按钮数 = 字段表登记项数」`:321`、「使用前置指引含唯一 Release 链接」`:418` |
| `实时写入：拨动开关即发一条 set…` | 重写（实时写入契约作废，改草稿面） | 「编辑只动草稿：点开关只调 actions.edit」`:340` |
| `零交互零写入` | 并入编辑用例（写盘 0 由 `actions.save` 0 次 + `state.value` 不变判） | `:340` 的三条 `not.toHaveBeenCalled()` 与 `expect(value).toEqual(DEFAULT_VALUE)` |
| `快照推入与当前相同的值 → 仍零写入` | 删（同值不写归宿主 `SettingsFormModel`，卡无写入通道） | — |
| `写入被接受 → 行内「已更新」` | 删（行内写入反馈由宿主表单 / 共享字段行承担，卡不渲染） | — |
| `写入被拒绝 → 行内「更新失败」` | 删（同上） | — |
| `仅改 value 不动状态行文案` | 重写（卡不再订阅 scope；状态只认 `state.status` + 读数） | 「快照未就绪 → 灰档」`:485`、「无状态面 → 灰档」`:499` |
| `status 离开 ready → 壳换成加载占位` | 重写（卡不再卸载；loading 占位归共享包装页） | 同上 `:485` |
| `不带请求体 POST，成功结果显示文件数与耗时` | **保留**（真实 `createFigmaMcpCardApi`） | `:603`（`init.method === 'POST'`、`body === {}`、成功文案插值） |
| `失败信封回落 fail 文案` | **保留** | `:619` |
| `网络层失败（fetch 抛错）→ 与错误信封同形` | **保留** | `:633` |
| `已连接 → status.ready` | 重写为四档 green 支 | 四档 green 支（`BRANCHES` `:432–456`；循环 `:459–460`） |
| `未启用 → status.unmounted` | 重写为灰档支 + `unmounted+已启用` 红支 | 四档 gray 支（`BRANCHES` `:432–456`）+ 两支红 `:508` |
| `依赖未安装 → status.dependencyMissing` | 重写为红档支 | 四档 red 支（`BRANCHES` `:432–456`）+ 两支红 `:508` |
| `桥已起但插件未连接 → status.pluginDisconnected` | 重写为黄档支 | 四档 yellow 支（`BRANCHES` `:432–456`） |
| `状态拉取失败 → status.unknown` | 重写（3.5 起 `null` 读数映射 `statusNoSurface`，不再是「状态未知」） | 「无状态面（读数回 null）→ 灰档「读数缺失」」`:499` |

### register spec 3 条（基线，均由 4.1 契约反转新增）

| 旧用例 | 处置 | 新用例（断言位置） |
| --- | --- | --- |
| `id = figma-mcp，order = 80，locale = ENTRY_ID` | 反转 | 「按包槽恰一条：key = 包名、locale = 命名空间，无 id / order / tab」`:168`（`Object.keys(meta).sort()` 恰 `['key','locale','name']`、整体 `toEqual({name:'plugins.bundle.config', key:'@heavenzhen999/dsh-figma-mcp', locale:'heavenzhen999-dsh-figma-mcp'})`、`id/order/priority/tab/tabKey` 逐个 `hasOwn === false`） |
| `scope 缺席时不注册、不抛（fail-open）` | 反转 | 「缺 configForms 时仍注册（不早退、不抛错）」`:197`（`not.toThrow()` + 恰一条 inject + 注册项三键） |
| `并存校验：聚合子槽恰一条、按包配置槽零注册` | 反转 | 「并存校验：旧聚合子槽零注册、零声明探测」`:221` |
| — | 新增 | 「注销时回调 inject 返回的 disposer」`:211`（`injectDisposeCalls.count` 0 → 1） |

现读数：`pnpm -C packages/dsh-figma-mcp test` → **RC=0，`Test Files 19 passed (19)`、`Tests 475 passed (475)`**；旧 18+3 红全部消失，新增 6 例（卡 18→22、register 3→4、locales 5→6）。

## 票面用例逐条的断言位置

### 注册四项 + 缺 configForms

- 按包槽恰一条：`register.spec.ts:168` 首两组（`injected.map(slot)` 恰 `['plugins.bundle.config']`；`entries` 长度 1）。
- `key` = 包名：`:168` 的 `toEqual({ key: PACKAGE_LITERAL, … })` + `expect(PLUGIN_PACKAGE_NAME).toBe(PACKAGE_LITERAL)` + `expect(PACKAGE_NAME).toBe(PACKAGE_LITERAL)`（两处常量与字面量互锁，防常量漂移）。
- `locale` = 命名空间：`:168` 的 `locale: NAMESPACE_LITERAL` + `expect(NS).toBe(NAMESPACE_LITERAL)`。
- 无 `order` / `id` / `tab`：`:168` 的 `Object.keys(meta).sort()` 恰三键 + 五个 `Object.hasOwn(meta, absent)` 全假。
- 缺 `configForms` 仍注册：`:197`。

### 字段表单测

- 键与默认值与包内 schema 同源：`figma-mcp-fields.spec.ts:37`（字段名 = `Object.keys(CONFIG_DEFAULTS)`）、`:47`（默认值表 `toEqual(CONFIG_DEFAULTS)`）、`tests/behaviors/config.spec.ts:57`（schema `default` = `CONFIG_DEFAULTS.enabled`）。
- `kind` 只有 `boolean`：`figma-mcp-fields.spec.ts:41`、`:56`。
- 新增字典键 zh / en 两侧命中：`locales.spec.ts:36`（期望集 `Object.values(KEY)`，两侧 `hasOwn`）、`:46`（状态段九支九对键，两侧取值非空、徽章无分隔符、说明句 ≠ 徽章）。

### 卡测试（`state` / `actions` 桩）

- 编辑不写盘：`figma-mcp-settings-card.spec.tsx:340`（`edit` 恰 1 次且实参 `('enabled', true)`；`reset` / `save` 0 次；`value` 前后相等）。
- 复位只改草稿（只调 `actions.reset`）：`:357`（偏离态 `reset('enabled')`；`edit` / `save` 0 次）+ `:377`（默认态复位禁用）。
- 标签数 = 复位按钮数：`:321`（`fieldLabels()` / `resetButtons()` / `rows()` 三处计数 = `EDITABLE_FIELDS.length`，并逐行恰一枚复位；开关可访问名逐位等于字段表 `labelKey` 取值）。
- 无覆盖徽章与空徽章节点：`:382`（字段行内 `[data-tone]` 0、`[data-tone]:empty` 0、全文无「已覆盖 / 已更新」）。
- 三段齐全且无段标题：`:309`（`data-config-section` 逐位 `parameters → verify → status`；`h1–h6/[role=heading]` 0；每段首元素不是标题）。
- 测试行与状态行分两行：`:404`（verify 段恰 1 `button` / 0 `[data-status-row]`；status 段 0 `button` / 恰 1 `[data-status-row]`；全文 `[data-status-row]` 恰 1）。
- 点测试不改 `state.value`：`:561`（`save` / `edit` / `reset` 全 0；`value` 前后 `toEqual`）。
- 四档徽章与状态点同档：`:460` 循环（每档断言 `data-status-row` / `data-status-dot` / `data-status-badge` 三处 tier 同值；`[data-state]` = `DOT_STATE_OF_TIER[tier]`；`[data-tone]` = `TAG_TONE_OF_TIER[tier]`）。
- 徽章逐字等于徽章键值、说明句逐字等于说明键值：同一循环内 `expect(badgeText).toBe(dict[branch.badgeKey])`、`expect(summaryText).toBe(dict[branch.summaryKey])`，zh / en 各渲染一次（`LANGUAGES`），另断言徽章非空、无分隔符、`data-status-badge` 恰含 1 个元素（无空徽章节点）。
- 未点测试前无结果节点：`:396`（`[data-test-result]` null；提示行存在）。
- 测试在飞灰档：`:579`（灰档 +「测试中」双键；按钮禁用；二次点击不再发探测）。

### 状态段只认读数

- 点测试后取重拉的桥档读数：`:539`（首读 ready → 点测试 → `calls.status === 2`、`calls.probe === 1`；状态段 = 第二次读数 `plugin-disconnected` 黄档与双键文案；结果行 = 成功文案；探测结果没有桥档字段，且不参与状态段）。
- `dependency-missing` 与 `unmounted` + 已启用两支红各渲染一次且文案可分辨：`:508`（两支 tier 皆 red；徽章 / 说明句分别等于各自键值且互不相等）。
- 灰档另两支：`:485`（快照非 ready）、`:499`（读数 null）。

### card-api fail-open（既有三条，未新增）

- `:603`（空体 POST + 成功结果行）、`:619`（错误信封 → fail 文案）、`:633`（fetch 抛错 → 与信封同形 `unknown` / 异常文本），三条都经真实 `createFigmaMcpCardApi()`。
- 「卡内不出现 `fetch`」以源码读数留证（不是测试）：`grep -c 'fetch(' src/client/components/settings/figma-mcp-settings-card.tsx` → 0；全文件 `fetch` 仅 2 处注释引述。

### 删旧断言 / 不悬空

- `tests/**` 旧子槽名字面量 `heaven.plugins.settings.item`：0（RC=1）。
- 旧契约符号 `PLUGINS_SETTINGS_CARD_ORDER` / `FigmaMcpSettingsScope` / `PLUGINS_SETTINGS_TAB` / `registerPluginsSettingsCard` / `slot-contract`：0（RC=1）。
- `scope=` / `SettingsScopeFace` / `setCalls` / `initialDraft` / `aria-expanded` / `skip` / `todo`：0（各自 RC=1）。
- 新增行 `as` / `@ts-expect-error` / `any`：0（`git diff -U0 -- packages/dsh-figma-mcp/tests | grep -E '^\+.*(as |@ts-expect-error|\bany\b)'` 无输出；卡 spec 里的 `(globalThis as unknown as ActEnv)` 是改造前既有行、非新增）。

## 机械读数（本票自跑，日志见 EVIDENCE）

| 项 | 命令 | 读数 |
| --- | --- | --- |
| test | `pnpm -C packages/dsh-figma-mcp test` | **RC=0**；`Test Files 19 passed (19)`、`Tests 475 passed (475)`（基线 RC=1 / 2 failed / 21 failed・448 passed・469） |
| 分文件 | `npx vitest run --reporter=verbose`（包目录） | 卡 spec 22、register 4、locales 6、fields 12；其余 14 文件不变；无 `Warning` / stderr / not-wrapped-in-act 行 |
| typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0**，0 条错误（基线 RC=2 / 22 条全在 `tests/**`） |
| oxlint | `npx oxlint --deny-warnings packages/dsh-figma-mcp` | **RC=0**；`Found 0 warnings and 0 errors`（55 files / 119 rules） |
| oxfmt | `npx oxfmt --check packages/dsh-figma-mcp/tests` | **RC=0**；`All matched files use the correct format`（22 files） |
| 旧子槽名 | `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-figma-mcp/tests` | **0**（RC=1） |
| 旧契约符号 | 见上「删旧断言」 | 全 0（RC=1） |
| check:repo | `pnpm check:repo` | **RC=1，31 处**；**本票四文件 0 处**。31 = review-T41 的 29 + 2：新增两行是 `shared/README.md` 的 `SHELL_KEY` / `SHELL_TEXT_ZH` 使用方清单差异，由 5.3 的 git-worktree 测试新导入触发（非本票；本票 tests 零命中，`grep 'dsh-figma-mcp/tests' check-repo.log` rc=1） |

## 边界（git status 实况）

`git status --porcelain packages/dsh-figma-mcp` 10 项：

- 本票（4）：`M tests/client/i18n/locales.spec.ts`、`M tests/client/components/settings/figma-mcp-settings-card.spec.tsx`、`M tests/client/components/settings/register.spec.ts`、`M tests/stubs/ui-primitives.ts`；`git diff --stat` = 1035 insertions / 428 deletions，全部落在 `tests/**`。
- 既存（6，非本票）：`D src/client/contracts/slot-contract.ts`、`M src/client/i18n/index.ts`、`M src/client/index.ts`、`M src/client/components/settings/figma-mcp-settings-card.module.css`、`M src/client/components/settings/figma-mcp-settings-card.tsx`、`M src/client/components/settings/register.ts`（3.1 / 3.2 / 3.5 / 4.1 的产物，本票一行未动）。
- 未 commit / 未 push：`HEAD` 仍 `75241d6d`，staged 空；`.kiro/**` 票面未改（只新增本回执与 `task-back/logs/T5.1-*.log`，logs 被 `.git/info/exclude` 排除）。

## 未解项

1. **`card-api.ts` 仍无独立 spec**：本票按票面「只保留既有用例、不新增用例」执行。其中 `runProbe` 的收窄 / catch 经卡的三条真实取数面用例间接覆盖（`:603/:619/:633`）；`readBridgeStatus` 则一条断言也没有——status 请求 URL、错误信封 → `null`、抛错 → `null` 三处全无守卫（基线原由五条真实状态用例承担其中两条，本票按票面重写成 api 桩用例），不得记为「已覆盖」。若评审要求直测 `card-api`，需另开小票（票面已限 3 小时）。
2. **`statusUnknown`（闭集外读数）无用例**：构造该读数需要对 `BridgeStatusSnapshot.state` 做类型强转（新增 `as` 违反本票纪律），故该灰支的「分支 → 键」映射仍只由 3.5 的一次性 spec 与源码 `default` 分支承担；其余八支已逐支锁死（`locales.spec.ts:46` + 卡 spec 四档 / 两灰 / 两红 / 在飞）。
3. **运行实例产物未刷新**：包内 `lib/client.js` 仍是旧构建，本票只证 `src/**` + 测试读数；界面复验须在 6.1 升版后 `build` + 重装 + 重启（既有教训同款）。
4. **灰档三支文案近义**（3.5 的 S3）：本票已锁死「快照未就绪 / 无状态面」两支的键，第三支（闭集外）见第 2 条；文案本身的近义属 3.5 边界，本票不改字典。
5. **check:repo 读数不是「本票新增」而是工作区当前值**：31 处里 29→31 的 +2 由本票删掉 `SHELL_KEY` / `SHELL_TEXT_ZH` 导入后两个常量失去引用造成（不是 5.2 / 5.3 的增长）。评审时请按「本票四文件 0」判，勿复用 29 或 31 作跨票基线。
