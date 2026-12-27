---
STATUS: DONE
TASK: T63
RC: test 0 / typecheck 0 / oxlint 0 / oxfmt(包内源码+README) 0 / oxfmt(docs/limits) 1（HEAD 同 1，既有状态，非本票引入）；旧版本 `0.14.2` grep 5→0 命中、旧子槽名 README/limits 各 0（grep 无命中时 RC=1 属语义）；聚合口径残留词 grep：`聚合 Tab` 0 / `ConfigurablePluginsTab` 0 / `PLUGINS_SETTINGS_CARD_ORDER` 0 / `dsh-plugin-shared-settings-tab` 0 / `settingsTabLabel` 0 / `PluginCard` 0 / `卡壳` 0 / `样式模块` 0 / `无保存按钮` 0 / `实时写入` 0
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T6.3-grep-old-version.log、T6.3-slot-grep-before.log、T6.3-version-points.log、T6.3-grep.log、T6.3-root-readme.log、T6.3-test.log、T6.3-typecheck.log、T6.3-oxlint.log、T6.3-oxfmt.log、T6.3-oxfmt-docs.log、T6.3-oxfmt-docs-head.log
---

# T6.3 dsh-git-worktree 版本 lockstep 与文档口径

## 结论

`dsh-git-worktree` 由 **0.14.2 → 0.15.0**，5 个文件 / 6 处字面量全部落位（`README.md` 有 2 处：版本抬头 + 配置片段首行注释）；包 `README.md` 与 `docs/limits/git-worktree.md` 旧子槽名 `heaven.plugins.settings.item` 各 0 命中。文档面就地改写三处：包 `README.md:191` 配置节整段换成按包槽口径（宿主 `plugins.bundle.config`、槽 key = 包名、一页一卡、卡只渲染自有字段面、草稿 + 宿主底部单保存 + 逐项「恢复默认」+ 无覆盖徽章）；`docs/limits/git-worktree.md:14` 注册位置行整行重写；同文件 `:15` 的命名空间行同时更正失效路径（`src/client/locales.ts` → `src/client/i18n/index.ts`）与已不成立的失效后果（不再「整卡消失」）。包测试 `RC=0`、**40 文件 / 913 例**，与基线逐字一致；typecheck、oxlint、包内源码 + README 的 oxfmt 均 `RC=0`。未提交、未推送、未改其他票文件。

## 版本点位表（文件:行 → 旧值 → 新值）

| 文件:行 | 旧值 | 新值 | 判定 |
| --- | --- | --- | --- |
| `packages/dsh-git-worktree/package.json:3` | `"version": "0.14.2"` | `"version": "0.15.0"` | lockstep |
| `packages/dsh-git-worktree/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.14.2')` | `definePluginVersion(PLUGIN_NAME, '0.15.0')` | lockstep（版本常量，`src/**` 的唯一例外） |
| `packages/dsh-git-worktree/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.14.2')` | `... .toBe('0.15.0')` | lockstep（仍生效的版本字面量回归断言；同文件 :19 另有一条 `toBe(pkg.version)` 非字面量断言，自动跟随） |
| `packages/dsh-git-worktree/README.md:3` | `> 当前版本：**v0.14.2**` | `> 当前版本：**v0.15.0**` | lockstep（版本抬头） |
| `packages/dsh-git-worktree/README.md:200` | `# dsh-git-worktree v0.14.0 — profile patch 层…` | `# dsh-git-worktree v0.15.0 — profile patch 层…` | lockstep（配置片段首行注释；**改前已 stale**：0.14.0 落后于改前的 0.14.2——`5758cac1`（0.14.1）与 `ff323360`（0.14.2）两次升版都没跟随，本票一并归位） |
| `docs/limits/git-worktree.md:3` | `> 对应当前版本：**v0.14.2**` | `> 对应当前版本：**v0.15.0**` | lockstep |

「五处」= 5 个文件；`README.md` 有 2 处字面量，故共 6 值。改后六值逐字为 `0.15.0`（`README.md` / `docs/limits` 带 `v` 前缀的三处为 `v0.15.0`）。

## 沿革性表述判定清单（逐处给理由）

改前 `grep -rn '0\.14\.2' packages/dsh-git-worktree docs/limits/git-worktree.md README.md` 恰 5 处（`T6.3-grep-old-version.log`），全部是上表 lockstep 点位，无沿革命中。改前另核包里其余版本形态字面量：

| 位置 | 字面量 | 判定与理由 |
| --- | --- | --- |
| `packages/dsh-git-worktree/README.md:33` | `v0.14.0 → v0.14.1 升级注意` | 沿革：升级注意段记录的是历史宿主面适配与「旧版宿主行为不变」，不是当前版本展示位，不改 |
| `docs/limits/git-worktree.md:15` | `v0.12.0 之前` | 沿革：说明既有历史配置迁移后果（「非本次引入」原文已标注），不是当前版本位，不改 |
| `docs/limits/git-worktree.md:22` | `「当前会话」的宿主判据（v0.14.1 起双世代）` | 沿革：`vX.Y.Z 起` 型引入标注，票面明确豁免，不改 |
| `docs/limits/git-worktree.md:23` | `「打开（选中）会话」的导航面（v0.14.1 起双世代）` | 沿革：同上，不改 |
| `docs/limits/git-worktree.md:24` | `新增写端点 activate（v0.11.0）` | 沿革：端点引入版本标注，不改 |
| 根 `README.md` | 无本包版本位 | `grep -n 'git-worktree' README.md` 仅索引行 `:11` 与「适用对象」清单 `:122`；全文版本字面量仅 `:134` 的 `费用面板（CostPanel）v0.13.0`，属 `dsh-cost-panel` 的卡头契约举例、与升版同值属巧合。判定：**根 README 对 `dsh-git-worktree` 无 lockstep 点位**，不改（且根 README 不在本票边界） |
| `历史计划归档` | — | 票面明确豁免的历史记录，不在本票 grep 目标内，未检索、未改 |

## 文档就地改写要点（逐段前后对照）

### 1. 包 `README.md:191`（「## 配置」首段，review-T43 点名的旧子槽名所在）

- **括号前半（命名空间 / 注册落点）**
  - 改前：命名空间 = profile 条目 id；本包在**聚合 Tab** 内注册所用 `locale` 仍为 `dsh-git-worktree`（卡条目 locale）；注册落点为**本仓自有 list 子槽 `heaven.plugins.settings.item`**，与官方 `ConfigurablePluginsTab` 同规格（无页头，类名只剩 `-tab-list` / `-tab-empty`）；Tab 标题与空态文案由 shared 经共享 NS `dsh-plugin-shared-settings-tab` 自持，包内不持 `settingsTabLabel` / `settingsTabDesc` / `settingsTabEmpty` 三键。
  - 改后：命名空间 = profile 条目 id，**也是本包配置页注册项的 `locale`**；注册落点为**宿主按包配置槽 `plugins.bundle.config`**——槽 key 逐字等于包名 `@heavenzhen999/dsh-git-worktree`、与命名空间不同名，映射只在 shared 的 `registerBundleConfigPage` 内出现一次；**整包配置成一页一张卡**，卡序与落位由宿主决定，包内不传卡片标识与排序字段。
  - 依据：`src/client/components/settings/register-settings-card.ts` 注册项只含 `{ packageName, namespace, fields, card }`（无 id / order / Tab 归属），`locale` = NS；shared `plugins-config-slot.ts:98-106` 以 `PLUGINS_BUNDLE_CONFIG_SLOT` + `key: options.packageName` 注册。
- **括号后半（卡面与交互）**
  - 改前：**设置卡承载四个开关**……默认全开、**改动先进草稿，点「保存」后生效**；`dirName` 不进设置卡。
  - 改后：**设置卡只渲染自有字段面，卡头 / 版本行 / 保存行由宿主承担**；卡内承载四个开关（键序不变）……默认全开、**改动先进草稿，由宿主配置页底部唯一的「保存」键统一写盘**；**每项右侧常驻「恢复默认」文字按钮，取值等于默认值时禁用**；**不渲染「已覆盖」类徽章**；`dirName` 不进设置卡。
  - 依据：`src/client/components/settings/worktree-settings-card.tsx` 头注「不渲染卡头、版本行、保存行、『已覆盖』『已更新』徽章」；`SettingsFieldRow` 常驻 reset 按钮、`isDraftAtDefault`（判的是**草稿**取值，不是已保存取值，`settings-field-row.tsx:506`）作禁用判据。
  - 可核范围分开记：「包内不自渲染卡头 / 版本行 / 保存行」与「保存行 = shared `SettingsForm`」已静态核；「卡头 / 版本行由宿主呈现」属宿主实机面，**7.2 才核**，本票不据此判通过。
- 本票后 `README.md` 内 `聚合 Tab` / `ConfigurablePluginsTab` / `settingsTab*` / `dsh-plugin-shared-settings-tab` / 旧子槽名均 0 命中；`卡头` 只剩新写的「卡头 / 版本行 / 保存行由宿主承担」归属句，`已覆盖` 只剩「不渲染『已覆盖』类徽章」否定句（`T6.3-grep.log`）。

### 2. `docs/limits/git-worktree.md:14`（依赖面表「设置卡注册位置与宿主依赖」整行）

- 改前：设置卡注册在本仓自有 list 子槽 `heaven.plugins.settings.item` 聚合 Tab 容器、与官方 `ConfigurablePluginsTab` 同规格……由聚合 Tab 条目（**先到者包**注册）在其 `children` 中声明；卡 `id` = `git-worktree`、`order` 取 `PLUGINS_SETTINGS_CARD_ORDER`、`locale` = NS；宿主裁剪 ui-settings（无 `ctx.settingsScope`）时注册直接短路。失效后果：宿主条目缺席 / 宿主包 HMR → 卡不出现、Tab 空；id/order 写错或无 settingsScope → 卡静默不渲染。
- 改后：设置卡经 shared 注册器挂到宿主按包配置槽 `plugins.bundle.config`——槽 key 逐字等于包名，取数用配置命名空间 NS（profile 条目 id），两者不同名；整包配置成一页一张卡、渲染在包详情页描述与行列表之间，卡序与落位由宿主决定，包内不传卡片标识 / 排序字段。失效后果：宿主不声明该槽、或槽 key 与包名不一致 → 本卡不出现，无报错可查。
- 理由：`id` / `order` / 先到者包 / `ConfigurablePluginsTab` 在迁移后的注册点上已不存在，留着与新实现矛盾；「缺 configForms 整段短路」也不再成立（见下一行）。

### 3. `docs/limits/git-worktree.md:15`（依赖面表「设置命名空间与 profile 条目 id 必须同值」）

- 改前：`src/client/locales.ts` 的 `NS`……；两值分离 → `configForms.get` 返回 `undefined` → **设置卡按 fail-open 早退、整段不注册：卡静默消失**。
- 改后：`src/client/i18n/index.ts` 的 `NS`……；两值分离 → `configForms.get` 返回 `undefined` → **配置页按字段默认值成页并给一句范围说明（注册项仍落位，不再整卡消失）；四开关的行为侧按 fail-open 全开**。后半「v0.12.0 之前落在自定命名空间……回落 schema 默认值」作为既有迁移后果原样保留（沿革，见判定清单）。
- 依据：`src/client/i18n/index.ts` 导出 `NS`（`src/client/locales.ts` 已不存在）；`src/client/index.ts:224` 设置卡**无条件注册**（注释「缺 configForms 时注册器仍落一条，页面走默认值回退分支」）；shared `plugin-config-page.tsx:334` 不可用态回退分支「按字段默认值成页，并在卡上方给一句范围说明」；`switches.ts:42-43` scope 缺席 → 全开。

### 4. 未改但已核的相邻说法

- `README.md:56`（功能节）「改动先进草稿，**点「保存」后生效**」：与「宿主底部单保存」不矛盾，保留。
- `docs/limits/git-worktree.md:31`（功能缺口）「先进草稿、点「保存」后才生效」：同上，保留。
- 两份文档内 `PluginCard` / 卡壳几何 / `无保存按钮` / `实时写入` / 卡头必展示版本一类说法：改动前即 0 命中（`T6.3-grep.log`），无需改写。

## 机械读数（正文即读数）

1. **版本一致性**（`T6.3-version-points.log`，改后逐条）：
   - `packages/dsh-git-worktree/package.json:3` → `"version": "0.15.0",`
   - `packages/dsh-git-worktree/src/version.ts:13` → `'0.15.0'`
   - `packages/dsh-git-worktree/tests/version.spec.ts:27` → `toBe('0.15.0')`
   - `packages/dsh-git-worktree/README.md:3` → `v0.15.0`；`:200` → `v0.15.0`
   - `docs/limits/git-worktree.md:3` → `v0.15.0`
   - 复核：`grep -rn '0\.14\.2' packages/dsh-git-worktree docs/limits/git-worktree.md README.md` → **0 命中（RC=1）**；改前读数 5 命中已全数转换。
2. **旧子槽名归零**（`T6.3-slot-grep-before.log` / `T6.3-grep.log`）：改前 `packages/dsh-git-worktree/README.md:191` 与 `docs/limits/git-worktree.md:14` 各 1 命中；改后 `grep -c 'heaven\.plugins\.settings\.item' packages/dsh-git-worktree/README.md docs/limits/git-worktree.md` → `README.md:0`、`docs/limits/git-worktree.md:0`（RC=1 为无命中）。根 `README.md` 该字面量 0 命中。
3. **包测试**（`T6.3-test.log`）：`RC=0`，`Test Files 40 passed (40)`、`Tests 913 passed (913)`，Duration 28.80s；与 5.3 基线（40 / 913）逐字一致。
4. **typecheck**（`T6.3-typecheck.log`）：`RC=0`（`tsc --noEmit` 无输出）。
5. **oxlint --deny-warnings**（`T6.3-oxlint.log`）：`RC=0`，`Found 0 warnings and 0 errors.`（102 files / 119 rules）。
6. **oxfmt 包内源码 + README**（`T6.3-oxfmt.log`）：`package.json` / `src/version.ts` / `tests/version.spec.ts` / `README.md` 共 4 文件 `RC=0`，`All matched files use the correct format.`
7. **oxfmt 对 docs**（`T6.3-oxfmt-docs.log`）：`docs/limits/git-worktree.md` `RC=1`；`git show HEAD:docs/limits/git-worktree.md` 的同文件副本亦 `RC=1`（`T6.3-oxfmt-docs-head.log`，既有状态，非本票引入），且根 `fmt:check` 脚本为 `oxfmt --check packages scripts`（`docs/**` 不在门禁扫描面）。按 T3.2 / T6.2 先例不对 docs 表格做整表重排。
8. **改动规模**：`git diff --numstat` 合计 = **5 files changed, 9 insertions(+), 9 deletions(-)**（docs/limits 3/3、README 3/3、package.json 1/1、src/version.ts 1/1、tests/version.spec.ts 1/1）。

## 边界（git status 实况）

本票自有改动恰 5 个文件：

```
 M docs/limits/git-worktree.md
 M packages/dsh-git-worktree/README.md
 M packages/dsh-git-worktree/package.json
 M packages/dsh-git-worktree/src/version.ts
 M packages/dsh-git-worktree/tests/version.spec.ts
```

同工作树另有开工前已存在的改动（4.3 / 5.3 及 figma / open-in-editor 并行票产物），本票未触碰：`packages/dsh-git-worktree/src/client/{index.ts,settings/register-settings-card.ts,settings/worktree-settings-card.tsx}`、`tests/client/{behaviors/session-lookup,client-index,legacy-menu,settings/settings-register,settings/switches}*`、`tests/stubs/ui-primitives.ts` 等；figma / open-in-editor / `.kiro/**` 改动亦未触碰。未改 `src/**` 业务代码（仅 `src/version.ts` 版本常量）、未改 `tests/**` 中 `version.spec.ts` 以外文件、未改另两包 / shared / 根 `README.md`；未 `git add` / `commit` / `push`。

## 未解项

1. **构建产物里的旧槽名快照**：`grep -rl 'heaven\.plugins\.settings\.item' packages/dsh-git-worktree` 仍命中 `lib/client.js.map`（构建产物、未入库），非本票文档/源码面；7.1 重建产物后自然消失，本票不手改产物。
2. **`src/client/i18n/index.ts:44` 的注释仍写聚合 Tab 口径**（「settingsTabLabel / settingsTabDesc / settingsTabEmpty 三键不在本包字典：聚合 Tab 席位与文案由 shared 的共享 NS（`dsh-plugin-shared-settings-tab`）持有」）。属 `src/**` 注释，本票边界禁止改；它不含 `heaven.plugins.settings.item` 字面量，7.1 的逐路径检索可能漏过，建议由承接该文件的票（4.3/7.1）顺手收口。
3. **配置片段注释改前已 stale**：`README.md:200` 原为 `v0.14.0`（改前包版本已是 0.14.2）。本票按 T6.2 先例把配置片段首行注释视为 lockstep 一并归位到 0.15.0；若评审认为该注释只是示例、不随包版本走，可最小回退为 `v0.14.2`——但那会让「五处版本逐字相同」不成立，故本票按 lockstep 处理。
4. **根 `README.md` 的跨包契约节仍整体过时**（本票未改、不属本 spec 任何票边界，与 T6.2 回执登记同项）：`:111` 起仍写聚合 Tab 容器、`PluginCard` 卡壳镜像与「卡头必须展示 `名称（PluginName）v版本`」，`适用对象`（`:122`）仍列 8 个画卡包。lead 已另行记账。

## 最不确定的一处

**把包 `README.md:200` 配置片段首行注释算作 lockstep 并把 `v0.14.0` 直接改成 `v0.15.0`**。理由：票面并未点名此位置，是按 T6.2 先例（同一位置作 lockstep 处理）与本仓逐版维护惯例判定为 lockstep，并顺带修正自 0.14.1 起 drifted 的值；留着即第二份版本真相。但它改前并非本票版本号（0.14.0 ≠ 0.14.2），严格说这是「顺带修正既有 stale」，而非 0.14.2→0.15.0 的机械替换。次不确定的是在 `docs/limits:15` 把既有失效后果从「整卡静默消失」改写为「默认值成页 + 行为侧 fail-open 全开」——该结论读自 `src/client/index.ts:221-231`、shared `plugin-config-page.tsx:334` 与 `switches.ts:42`，但未在宿主实机复核（7.2 才装宿主）。
