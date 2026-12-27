---
STATUS: DONE
TASK: T62
RC: test 0 / typecheck 0 / oxlint 0 / oxfmt(README) 0 / oxfmt-docs 1（HEAD 同 1，既有状态）；grep 旧版本 6→0 命中、旧子槽名 README/limits 各 0（grep 无命中时 RC=1 属语义）；limits 内卡壳样式依赖残留 grep：`PluginCard` 0 / `卡壳` 0 / `样式模块` 0
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T6.2-grep-old-version.log、T6.2-version-points.log、T6.2-slot-grep.log、T6.2-residual-chrome-grep.log、T6.2-test.log、T6.2-typecheck.log、T6.2-oxlint.log、T6.2-oxfmt.log、T6.2-oxfmt-docs.log
---

# T6.2 dsh-open-in-editor 版本 lockstep 与文档口径

## 结论

`dsh-open-in-editor` 由 **0.12.0 → 0.13.0**，5 个文件 / 6 处字面量全部落位；包 `README.md` 与 `docs/limits/open-in-editor.md` 旧子槽名 `heaven.plugins.settings.item` 各 0 命中。文档面三处：`docs/limits/open-in-editor.md` 内 3 行聚合口径表述就地改写为按包槽口径、删除 1 行随卡头/卡壳移除而失效的「官方设置卡样式模块」依赖行、文末「设置卡卡头元信息」条改写为按包配置页口径并把尾句里指向根 README 跨包契约的指针换成按包归属；包 `README.md` 按票面第 5 条 bullet 把「设置卡」与「跨包设置卡契约」两条就地改写（草稿 + 宿主底部单保存 + 逐项「恢复默认」，卡不自渲染卡头/版本行/保存行；配置页形态落 `plugins.bundle.config`）。包测试 `RC=0`、32 文件 / 645 例，typecheck、oxlint、README 的 oxfmt 均 `RC=0`；未提交、未推送。

## 版本点位表（文件:行 → 旧值 → 新值）

| 文件:行 | 旧值 | 新值 | 判定 |
| --- | --- | --- | --- |
| `packages/dsh-open-in-editor/package.json:3` | `"version": "0.12.0"` | `"version": "0.13.0"` | lockstep |
| `packages/dsh-open-in-editor/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.12.0')` | `definePluginVersion(PLUGIN_NAME, '0.13.0')` | lockstep |
| `packages/dsh-open-in-editor/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.12.0')` | `... .toBe('0.13.0')` | lockstep（仍生效的版本字面量回归断言；改后测试绿） |
| `packages/dsh-open-in-editor/README.md:3` | `> 当前版本：**v0.12.0**` | `> 当前版本：**v0.13.0**` | lockstep（版本抬头） |
| `packages/dsh-open-in-editor/README.md:122` | `# dsh-open-in-editor v0.12.0 配置片段（$DSH_HOME/settings.yaml）` | `# dsh-open-in-editor v0.13.0 配置片段（$DSH_HOME/settings.yaml）` | lockstep（配置片段首行注释） |
| `docs/limits/open-in-editor.md:3` | `> 对应当前版本：**v0.12.0**` | `> 对应当前版本：**v0.13.0**` | lockstep |

「五处」= 5 个文件；`README.md` 有 2 处字面量（抬头 + 配置片段注释），故共 6 值。改后六值逐字为 `0.13.0`（`README`/`limits` 带 `v` 前缀的三处为 `v0.13.0`）。

## 沿革性表述判定清单（逐处给理由）

改前命中（`git grep -n '0\.12\.0' -- packages/dsh-open-in-editor docs/limits/open-in-editor.md README.md`）恰 6 处，全部是上表 lockstep 点位，**无沿革命中**。为证明没有漏掉的「仍生效版本断言」，把目标文件里其余版本形态字面量逐处判定如下（均未改）：

| 位置 | 字面量 | 判定与理由 |
| --- | --- | --- |
| `docs/limits/open-in-editor.md:21`（改写后行号） | `v0.9.1 起` | 沿革：记录「注入行样式两级策略」的引入版本，不是当前版本展示位，按票面豁免不改 |
| `packages/dsh-open-in-editor/tests/shared/protocol.spec.ts:55,59` | `（v0.10.0）` | 沿革：探测/打开路由**精确字面量**固定于 v0.10.0 的历史标注，守护的是 wire 契约而非包版本；改后测试仍绿 |
| `packages/dsh-open-in-editor/tests/shared/protocol.spec.ts:136` | `protocol v0.6.0` | 协议契约版本，不随包版本升，不改（本票禁改 `tests/**` 中 `version.spec.ts` 以外的文件） |
| `packages/dsh-open-in-editor/tests/stubs/ui-primitives.ts:66` | `官方 0.1.5-rc.1 起` | 宿主 UI 原语依赖版本，与包版本无关，不改 |
| `packages/dsh-open-in-editor/README.md:11,19`；多处 `src/**` 注释 | `dsh CLI >=0.1.7-rc.1` / `dsh 0.1.7` | 宿主版本，不是本包版本，不改 |
| 根 `README.md:134` | `费用面板（CostPanel）v0.13.0` | **不是本包展示位**：卡头契约示例，取值来自 `packages/dsh-cost-panel`（其 `package.json:3` 现为 `0.13.0`）；与本次升版同值属巧合，不改 |
| 根 `README.md` 全量 | — | `git grep -n 'open-in-editor' -- README.md` 仅索引行（:9）与两处泛称（:122 画卡包清单、:140 历史说明），**本包无版本字面量展示位**；判定：无 lockstep 点位，无需改 |
| `历史计划归档` | — | 票面明确豁免的历史记录，不在本票 grep 目标内，未检索、未改 |

## 包 `README.md` 两处段落就地改写（票面第 5 条 bullet）

两条都是整句替换，不留旧说法、不加「以前是……」对照：

1. **「设置卡」条（`README.md:61`）**
   - 改前要点：三个开关；第三行从属于第二行（上层关闭时禁用）；**各自实时写入、无保存按钮**。
   - 改后要点：三个开关 → 三行字段走共享字段行（标签在控件上方、行内是控件、右侧常驻「恢复默认」文字按钮，**取值等于默认值时该按钮禁用**）；**编辑只改草稿，保存的唯一入口是宿主配置页底部操作行**；**卡不自渲染卡头、版本行与保存行**；第三行从属于第二行改为按第二行的**草稿**判定，上层关闭时禁用并给出原因文案。
   - 事实来源：`src/client/components/settings/open-in-editor-settings-card.tsx` 头注（卡只消费共享卡面 `{ state, actions, t }`，不渲染保存行、不调 `actions.save`；联动禁用判据按草稿文本）。
2. **「跨包设置卡契约」条（`README.md:135`）**
   - 改前要点：卡壳几何与共享 `dsh-plugin-shared-*` chrome 类必须镜像官方 `PluginCard`；契约正文（含**卡头必须展示 `名称（PluginName）v版本`**、折叠态即可见）只存于根 README，本包不复述。
   - 改后要点（标题一并改为「**配置页形态**」）：经 shared 的按包配置槽注册器挂到宿主 `plugins.bundle.config`（槽 key 逐字取包名、卡序由宿主决定、包内不写 order、配置按 profile 条目 id 取数）；整包配置成一页一张卡，**卡只渲染自有字段面，卡头/版本行/保存行由宿主承担**，包内不自渲染，也不依赖官方 `PluginCard` 的卡壳几何与共享 chrome 类。「卡头必须展示版本」这句已删除，指向根 README 的链接一并去掉（该节对本包已不适用）。
   - 事实佐证：`src/**` 内 `dsh-plugin-shared-` 类名 0 命中、`PluginCard` 0 命中、`SettingsCardShell` / `pluginDisplayName` 0 命中（见 `T6.2-residual-chrome-grep.log`）；共享包只经 API 导入（`registerBundleConfigPage` / `fmt` / 字段规格）。

## 文档就地改写（docs/limits/open-in-editor.md）

只改原有句子/行，不追加补丁段，不留新旧两版并存：

1. **表第 11 行「槽位名」**：旧文为「本仓自有聚合 Tab + 类型座位镜像」，字面量含 `settings.plugins.tab`、`heaven.plugins.settings.item`、`ConfigurablePluginsTab`、共享 NS `dsh-plugin-shared-settings-tab` 与三个 `settingsTab*` 键。改为宿主按包配置槽：`plugins.bundle.config` 是 **keyed** 槽、槽 key 逐字等于包名 `@heavenzhen999/dsh-open-in-editor`，取数走配置命名空间（profile 条目 id）、两者不同名；菜单落点 `conversation.session.header.utilities`；官方 keyed 槽 `settings.plugin.item` 只作类型座位（4.2 边界内保留的 `contracts/slot-contract.ts`，无注册调用）。失效后果同步改为「配置卡 / 菜单不注册」。
2. **表第 12 行「聚合 Tab 的宿主条目」**：旧文为「先到场的消费包注册（`heaven-plugins`，order 20）、注册前做子槽只读探测」。改为「宿主按包配置页的挂载位」：包详情页在描述与行列表之间渲染 `plugins.bundle.config`，整包配置成一页一张卡，卡序与归属由宿主决定；失效后果改为旧宿主不声明该槽 → 配置卡不出现。
3. **表第 13 行「设置命名空间」**：路径由已不存在的 `src/client/locales.ts` 更正为 `src/client/i18n/index.ts`；失效后果按 4.2 后的真实行为改写——`configForms.get(NS)` 返回 `undefined` 时已保存取值读不到（配置页按字段默认值成页并给范围说明），但有 `scope === undefined` 仍让**菜单注入整段不执行**；配置卡在早退之前注册，**不再随之消失**（旧文「卡注册与菜单门控整段不执行」已不成立）。
4. **删除表「官方设置卡样式模块」行**：本包卡已改由共享卡面渲染字段行、不再渲染卡头/卡壳，`src/**` 内 `PluginCard` / `SettingsCardShell` / `pluginDisplayName` / 卡专用 CSS 模块全部 0 命中（仅剩菜单与工作区注入行两份 CSS），该依赖已不存在；保留会与同批「卡不渲染卡头 / 版本行 / 保存行 / 覆盖徽章」自相矛盾。删除后表格余 11 行，文末「上表末六行为工作区行菜单注入依赖的 DOM 契约」仍逐行对应（菜单根 → 注入行样式恰 6 行），无需改该句。
5. **文末「设置卡卡头元信息」条**：旧文称卡头（展示名 + 版本号）由共享 `SettingsCardShell` / `pluginDisplayName` 给出。改为按包配置页口径：整包配置成一张卡，渲染在包详情页描述与行列表之间；编辑只动草稿，保存的唯一入口是宿主表单底部操作行（单个保存键，失败文案在其左侧）；每项字段右侧常驻「恢复默认」文字按钮（等于默认值时禁用）；卡不渲染卡头 / 版本行 / 保存行与覆盖徽章。
6. **同条尾句的指针**：旧句末「…由宿主与共享卡面给出，须遵守[根 README 的跨包契约](../../README.md)，本文不复述其正文」。根 README 该节仍写聚合 Tab + `PluginCard` 镜像 + 卡头必展示版本，对本包已不成立，留着会与本条前半句「卡不渲染卡头 / 版本行」自相矛盾（属 lead 点名的「避免删了一半」）。改为「…由宿主与共享卡面给出，包内只渲染字段面，本文不复述其正文」——不再引用该节，只陈述按包归属。根 `README.md` 本身未动（不在本票边界，已另行记账）。

**删行后的成本判断（lead 点名）**：`T6.2-residual-chrome-grep.log` 读数——改后 `docs/limits/open-in-editor.md` 内 `PluginCard` 0、`卡壳` 0、`样式模块` 0、`卡头` 1、`chrome` 1、`dsh-plugin-shared` 1。两处残留都不是卡壳样式依赖：`chrome`/`卡头` 全落在文末第 46 行那句「卡不渲染卡头 / 版本行 / 保存行……页面 chrome……由宿主与共享卡面给出」的**否定句与归属句**里；`dsh-plugin-shared` 落在表内第 21 行「注入行样式需自备」的 `menu-cell.ts` 借用（菜单行，与卡壳无关）。故删行后没有「删一半」的悬空引用；同时文末那句里的根契约指针已一并收口（见上条第 6 项）。

包 `README.md`：旧子槽名本来已是 0；本票改两处版本字面量 + 上述两条功能段整句替换，其余功能段未动。

## 机械读数（正文即读数）

1. **版本一致性**（`T6.2-version-points.log`）：
   - `packages/dsh-open-in-editor/package.json:3` → `"version": "0.13.0",`
   - `packages/dsh-open-in-editor/src/version.ts:13` → `'0.13.0'`
   - `packages/dsh-open-in-editor/tests/version.spec.ts:27` → `toBe('0.13.0')`
   - `packages/dsh-open-in-editor/README.md:3` → `v0.13.0`；`:122` → `v0.13.0`
   - `docs/limits/open-in-editor.md:3` → `v0.13.0`
   - 复核：`git grep -n '0\.12\.0' -- packages/dsh-open-in-editor docs/limits/open-in-editor.md README.md` → 0 命中（RC=1）；旧读数 6 命中已全数转换。
2. **旧子槽名归零**（`T6.2-slot-grep.log`）：`grep -c 'heaven\.plugins\.settings\.item' packages/dsh-open-in-editor/README.md docs/limits/open-in-editor.md` → `packages/dsh-open-in-editor/README.md:0`、`docs/limits/open-in-editor.md:0`（RC=1 为无命中）。`docs/limits` 内 `聚合` / `settings.plugins.tab` / `ConfigurablePluginsTab` / `dsh-plugin-shared-settings-tab` 亦 0 命中。
3. **包测试**（`T6.2-test.log`，README 改写后重跑）：`RC=0`，`Test Files 32 passed (32)`、`Tests 645 passed (645)`，Duration 2.38s；与 5.2 基线（32 / 645）逐字一致。
4. **typecheck**（`T6.2-typecheck.log`）：`RC=0`（`tsc --noEmit` 无输出）。
5. **oxlint --deny-warnings**（`T6.2-oxlint.log`）：`RC=0`，无 warning / error 输出（`--format=unix --deny-warnings`，目标 `packages/dsh-open-in-editor`）。
6. **oxfmt 对 README**（`T6.2-oxfmt.log`）：`packages/dsh-open-in-editor/README.md`（在 `fmt:check` 面内）`RC=0`，`All matched files use the correct format.`
7. **oxfmt 对 docs**（`T6.2-oxfmt-docs.log`）：`docs/limits/open-in-editor.md` `RC=1`；`git show HEAD:docs/limits/open-in-editor.md` 的同文件副本亦 `RC=1`（既有状态，非本票引入），且根 `fmt:check` 脚本为 `oxfmt --check packages scripts`（`docs/**` 不在门禁扫描面）。按本仓先例（T3.2 / 14.3 评审）未对 docs 表格做整表重排，以免产生几十行纯 padding diff 并与并行票冲突。
8. **改动规模**：`git diff --numstat` 合计 = 5 files changed, 12 insertions(+), 13 deletions(-)（`docs/limits` 5/6、`README` 4/4、`package.json` 1/1、`src/version.ts` 1/1、`tests/version.spec.ts` 1/1）。

## 边界（git status 实况）

本票自有改动恰 5 个文件：

```
 M docs/limits/open-in-editor.md
 M packages/dsh-open-in-editor/README.md
 M packages/dsh-open-in-editor/package.json
 M packages/dsh-open-in-editor/src/version.ts
 M packages/dsh-open-in-editor/tests/version.spec.ts
```

同包内另有开工前已存在的改动（3.3 / 4.2 / 5.2 及并行票产物），本票未触碰：`src/client/index.ts`、`src/client/components/settings/open-in-editor-settings-card.tsx`、`tests/client/{client-index,i18n/locales,menu/service,settings/settings-card,stubs}*`、`?? src/client/components/settings/register.ts`；以及 figma / git-worktree / `.kiro/**` 的并行改动。本票未改 `src/**` 业务代码（仅版本常量）、未改 `tests/**` 中 `version.spec.ts` 以外文件、未改另两包 / shared / 根 `README.md`；未 `git add` / `commit` / `push`。

## 未解项

1. **根 `README.md` 的跨包契约节已整体过时**（本票未改）：`:111` 仍写「迁移后本仓各消费包的设置卡渲染在本仓聚合 Tab 容器（「Heaven 插件」页）内」，同节下列的卡壳几何、`dsh-plugin-shared-*` chrome 一致性与「卡头必须展示 `名称（PluginName）v版本`」对已迁移三包均不成立，且「适用对象」仍把 `dsh-open-in-editor` 列在 8 个画卡包中。属跨包契约/规则面（与 T3.2 回执登记的同类项），lead 已另行记账。
2. **docs 的 oxfmt 既有失败**：`docs/limits/**` 不在 `fmt:check` 扫描面，HEAD 版本同样不合 oxfmt；本票未整表重排（理由见读数 7）。
3. **`settings.plugin.item` 类型座位的表述**：limits 表第 11 行仍保留「官方 keyed 槽只作类型座位保留，无注册调用」，与 4.2「`slot-contract.ts` 不在删除面」一致；若评审要求该文档不再出现任何旧槽名，可再收口（它不是本票要归零的 `heaven.plugins.settings.item`）。

## 最不确定的一处

**limits 文末那条尾句里删掉根 README 跨包契约指针**（本票第 6 项）。理由是不删就与本条前半句「卡不渲染卡头 / 版本行」自相矛盾、也正好落在 lead 点名的「避免删了一半」；但严格说这是「引用关系」的改动，而根 README 该节仍在仓库里、对未迁移包仍生效。若不接受，最小回退是把尾句末恢复为「…，须遵守[根 README 的跨包契约](../../README.md)，本文不复述其正文」，代价是本条文档重新指向一份说「卡头必须展示版本」的契约。次不确定的是包 `README.md:135` 的标题从「跨包设置卡契约」改为「配置页形态」——去掉了「本包不复述契约正文」这层提示，若评审希望保留该提示，可改为「配置页形态（契约正文见根 README，本包不复述）」。
