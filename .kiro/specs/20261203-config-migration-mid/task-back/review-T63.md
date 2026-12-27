---
STATUS: APPROVED
TASK: T63
RC: test 0（40 files / 913 passed）/ typecheck 0 / oxlint 0（102 files，0 warn 0 err）/ oxfmt(包内 4 文件) 0 / oxfmt(docs/limits) 1（HEAD 同 1，既有、不在 fmt:check 扫描面）/ check:repo 1（31 处，0 条 `R-2-CM-DEP-2`、0 条落本票 5 文件）/ 版本 `0.15.0` 恰 6 处逐字同值、`0.14.2` 0 命中（RC=1）/ 旧子槽名 README·limits 各 0（grep RC=1）/ 本票 diff 恰 5 文件 9 插 9 删
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/review-T63b-{diff,grep-new,grep-old,repogrep,version-literals,history,history-untouched,grep-residual,grep-terms,grep-sweep,boundary,test,typecheck,oxlint,oxfmt,checkrepo}.log
---

# T63 评审 · dsh-git-worktree 版本 lockstep 与文档口径

评审对象：`.kiro/specs/20261203-config-migration-mid/tasks.md` 的 6.3 段全文、实现回执 `impl-T63.md`、同票先例 `impl-T62.md` / `review-T62.md`，以及实改的 5 个文件（`packages/dsh-git-worktree/{package.json,src/version.ts,tests/version.spec.ts,README.md}`、`docs/limits/git-worktree.md`）。

基线 HEAD `75241d6d`（`feat(open-in-editor): 配置页字段表与字典键`），工作树未提交、无 staged 行。**回执读数一律不采信**：下列读数全部由本评审在评审当日重跑，命令与日志见 `EVIDENCE`。

> 过程说明（与本票内容无关）：评审中途一条清理命令误把 `docs/limits/git-worktree.md` 回退到 HEAD，已用评审开头抓取的 `git diff` 原样回填；回填后文件 blob = `86cd029d…`、与改动后镜像哈希逐字相同，`git diff --numstat` 仍为 3 插 3 删，被评审状态未受影响。

## 机械读数表

### 1. 新版本 `0.15.0` 全量命中（`review-T63b-grep-new.log`，恰 6 行）

| 文件:行 | 逐字读数 | 判定 |
| --- | --- | --- |
| `packages/dsh-git-worktree/package.json:3` | `"version": "0.15.0",` | lockstep（唯一真源） |
| `packages/dsh-git-worktree/src/version.ts:13` | `export const PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.15.0')` | lockstep |
| `packages/dsh-git-worktree/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.15.0')` | lockstep（仍生效的字面量回归断言；同文件 `:19` 的 `toBe(pkg.version)` 非字面量，自动跟随） |
| `packages/dsh-git-worktree/README.md:3` | `> 当前版本：**v0.15.0**` | lockstep（blockquote，`R-2-CM-DEP-2` 判点位） |
| `packages/dsh-git-worktree/README.md:200` | `# dsh-git-worktree v0.15.0 — profile patch 层（~/.dsh/profiles/web/cordis.patch.yml）` | lockstep（配置片段注释；裁决见「判定 2」） |
| `docs/limits/git-worktree.md:3` | `> 对应当前版本：**v0.15.0**` | lockstep（blockquote） |

5 文件 / 6 值，六值逐字相同，**无第 7 处**：`grep -rn '0\.15\.0' packages/dsh-git-worktree docs/limits/git-worktree.md --exclude-dir=lib` 就是上表 6 行，无多余命中。

### 2. 旧版本归零与全仓复扫

| 命令 | 读数 |
| --- | --- |
| `grep -rn '0\.14\.2' packages/dsh-git-worktree docs/limits/git-worktree.md README.md --exclude-dir=lib` | **0 命中**（RC=1） |
| `grep -rn '0\.14\.2' . --exclude-dir={node_modules,lib,plans,.git,.kiro}` | **0 命中**（含 `pnpm-lock.yaml`、`docs/**` 全量） |
| `grep -rn '0\.14\.' packages/dsh-git-worktree docs/limits/git-worktree.md` | 3 处，全部为沿革：`README.md:33`（升级注意）、`limits:22`、`limits:23`（`v0.14.1 起`） |

### 3. 两份文档内全部版本形态字面量（`review-T63b-version-literals.log`）

| 位置 | 字面量 | 改后状态 | 判定 |
| --- | --- | --- | --- |
| `README.md:3` | `v0.15.0` | 已改 | lockstep |
| `README.md:33` | `v0.14.0 → v0.14.1 升级注意` | **未动**（diff 内 0 行） | 沿革（升级注意段），正确 |
| `README.md:158` | `v0.9.0 起` | 未动 | 沿革（服务引入标注） |
| `README.md:186` | `v0.9.0 新增` | 未动 | 沿革 |
| `README.md:197` | `v0.1.0 起未改名` | 未动 | 沿革 |
| `README.md:200` | `v0.14.0` → `v0.15.0` | 已改 | lockstep（见判定 2） |
| `limits:3` | `v0.15.0` | 已改 | lockstep |
| `limits:15` | `v0.12.0 之前` | **逐字未动**（见下） | 沿革（既有迁移后果，原文已标「非本次引入」） |
| `limits:22` / `:23` | `v0.14.1 起双世代` | 未动 | 沿革（`vX 起` 型，票面豁免） |
| `limits:24` | `activate（v0.11.0）` | 未动 | 沿革（端点引入标注） |

`limits:15` 整行被改写，但其沿革尾句经逐字比对与 HEAD 相同：`既有后果（非本次引入）：v0.12.0 之前落在自定命名空间 dsh-git-worktree 下的配置已不再被读取，回落 schema 默认值`（`review-T63b-history-untouched.log`）。diff 只有两个 hunk（`@@ -1,6`、`@@ -11,8`），`limits:22/23/24` 不在改写面内。

### 4. 旧子槽名与聚合口径残留（`review-T63b-grep-residual.log` / `-grep-terms.log` / `-grep-sweep.log`）

| 检索词 | README | limits | 判读 |
| --- | --- | --- | --- |
| `heaven.plugins.settings.item` | 0 | 0 | 归零成立 |
| `聚合 Tab` / `ConfigurablePluginsTab` / `dsh-plugin-shared-settings-tab` / `settingsTabLabel` / `PLUGINS_SETTINGS_CARD_ORDER` | 0 / 0 / 0 / 0 / 0 | 同 0 | 归零成立 |
| `实时写入` / `无保存按钮` / `PluginCard` / `卡壳` / `chrome` | 0 / 0 / 0 / 0 / 0 | 同 0 | 归零成立 |
| `已覆盖` | 1（`:191`） | 0 | **否定句**：「不渲染「已覆盖」类徽章」 |
| `卡头` / `版本行` / `保存行` | 各 1（均 `:191`） | 0 | 归属句：「卡头 / 版本行 / 保存行由宿主承担」 |
| `聚合`（单字） | 0 | 1（`:36`） | 与配置面无关：「弹窗按路径聚合后…」 |
| `子槽` / `先到者` / `children` / `tab` / `tab-list` / `tab-empty` / `SETTINGS_PLUGINS_TAB` / `HEAVEN_PLUGINS_TAB` / `settingsScope` / `settings.item` / `heaven.plugins` | 全 0 | 全 0 | 无聚合口径残留 |

`grep -c 'heaven\.plugins\.settings\.item' packages/dsh-git-worktree/README.md docs/limits/git-worktree.md` → `README.md:0`、`docs/limits/git-worktree.md:0`（RC=1 为无命中）。

### 5. 工具读数

| 项 | 命令 | RC | 读数 |
| --- | --- | --- | --- |
| 测试 | `pnpm -C packages/dsh-git-worktree test` | 0 | `Test Files 40 passed (40)`、`Tests 913 passed (913)`，28.33s（与 5.3 基线 40/913 逐字一致） |
| typecheck | `pnpm -C packages/dsh-git-worktree typecheck` | 0 | `tsc --noEmit` 无输出 |
| oxlint | `npx oxlint --deny-warnings packages/dsh-git-worktree` | 0 | `Found 0 warnings and 0 errors.`（102 files / 119 rules） |
| oxfmt（包内） | `npx oxfmt --check package.json src/version.ts tests/version.spec.ts README.md` | 0 | `All matched files use the correct format.`（4 files） |
| oxfmt（docs） | `npx oxfmt --check docs/limits/git-worktree.md` | 1 | 既有失败：`git show HEAD:` 同名副本同样 RC=1（独立复现）；`fmt:check` = `oxfmt --check packages scripts`，`docs/**` 不在门禁面；本票 diff 仅 3 行、无整表重排 |
| 仓库门禁（附加） | `pnpm check:repo` | 1 | 31 处：**0 条 `R-2-CM-DEP-2`**（版本门禁通过）、**0 条命中本票 5 文件**；全部为 7.1 的 `packages/dsh-plugin-shared/README.md` 使用方清单（`R-2-CM-SHARE-4`）与其他在途票的注释路径（`R-1-CM-DOC-6`） |

### 6. 边界实况（`review-T63b-boundary.log`）

`git status --porcelain packages/dsh-git-worktree docs/limits/git-worktree.md` = 13 个 `M`，其中本票自有 5 个（见下），其余 8 个由先票回执逐文件认领：

```
 M docs/limits/git-worktree.md          ← T63
 M packages/dsh-git-worktree/README.md  ← T63
 M packages/dsh-git-worktree/package.json ← T63
 M packages/dsh-git-worktree/src/version.ts ← T63
 M packages/dsh-git-worktree/tests/version.spec.ts ← T63
 M packages/dsh-git-worktree/src/client/index.ts                    ← T43
 M packages/dsh-git-worktree/src/client/components/settings/register-settings-card.ts ← T43
 M packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx ← T34
 M packages/dsh-git-worktree/tests/client/{behaviors/session-lookup,client-index,legacy-menu,settings/settings-register,settings/switches}* ← T53
 M packages/dsh-git-worktree/tests/stubs/ui-primitives.ts           ← T53
```

- 本票 5 文件 `git diff --numstat` = `3/3`（limits）、`3/3`（README）、`1/1`（package.json）、`1/1`（version.ts）、`1/1`（version.spec.ts），合计 **9 插 9 删**，与回执一致。
- 全包 diff 内 `^[+-].*0\.15\.0` 只 6 行（= 上表 6 值），**没有任何其他文件被塞进版本改动**。
- `git status --porcelain packages/dsh-plugin-shared` = 空（shared 零改动）；figma / open-in-editor 的改动由各自回执（T32/T33/T35、T62）认领，与本票 5 文件无交集；包内无未跟踪文件。
- `git log --oneline -1` = `75241d6d feat(open-in-editor): 配置页字段表与字典键`。

## 六条判定逐条结论

### 判定 1 · 版本 lockstep 是否齐且准 —— **成立**

- 6 值逐字同值、无第 7 处（读数 1、2）；`0.14.2` 在票面范围与全仓（排除 plans/.kiro/lib）都 0 命中。
- 沿革项未误改：`README.md:33`、`limits:22/23/24` 未动；`limits:15` 的 `v0.12.0` 尾句逐字保留（读数 3）。
- 口径注记：「五处」在 `R-2-CM-DEP-2` 里指 5 个**点位**（两个 blockquote 只判该行），本票按「5 文件 / 6 值」记账（README 含 blockquote + 片段注释）。两种读法不冲突，回执 §版本点位表把 6 值逐行列了来源，可复核。

### 判定 2 · `README.md:200` 配置片段注释的裁决 —— **属 lockstep 点位：示例注释随包版本走；本票改成 `v0.15.0` 正确**

理由（按证据强弱）：
1. **它是「当前版本」的展示位，不是沿革位**。该行原文 `# dsh-git-worktree vX — profile patch 层（…）` 标注的是「这份片段属于哪个版本的本包」，无 `起 / 实测 / 升级注意 / 之前` 之类时间限定词；同文档里真正的沿革位（`:33` `v0.14.0 → v0.14.1 升级注意`、`:158` `v0.9.0 起`）写法与此明显不同档，本票也正确地只动了前者。
2. **本仓历史按 lockstep 维护它**（`review-T63b-history.log`）：本包侧 `6ce98f97`(0.12.0)→`e5abf0ea`(0.13.0)→`44745e1a`(0.14.0) 每次升版都同步改这一行；姊妹包同位置在 `e5abf0ea`(0.9.1)→`164fc84c`(0.10.0)→`ccfde736`(0.12.0) 同样逐版跟随。维护意图是「跟随包版本」，不是「冻结的历史取样」。
3. **同票先例已判**：`review-T62` 把 `packages/dsh-open-in-editor/README.md:122` 的同型注释列为 lockstep 并 APPROVED；同一 spec 内两包同位置不应异判。
4. **不改就留两份版本真相**：同文件 `:3` 已写 `v0.15.0`，`:200` 若留 `v0.14.0`，读者拿片段对版本会得到相反结论；这与 6.3「版本口径」目标直接冲突。
5. **改前的 stale 是真实缺陷，修补在边界内**：`44745e1a` 把该行改为 `v0.14.0` 后，`5758cac1`（0.14.1）与 `ff323360`（0.14.2）**两次升版都未跟随**（这两次提交的 README diff 里没有该行）。本票包 `README.md` 就在 6.3 边界内，顺手归位不是越界改写。

**必须同时说明的限制（不改变结论，但改变依据）**：
- 门禁 `R-2-CM-DEP-2` 只判两个 blockquote 行，明确规定「判的是 blockquote 那一行的取值，不是全文是否出现该版本串」（`docs/standards/2-common-包间依赖矩阵.md:47`，条款见 `:33`），`check:repo` 该条 0 命中**不覆盖** `README:200`。所以它是「按惯例/先例跟随的人工 lockstep 点位」，不是「门禁保证的 lockstep 点位」。回执把 6 值并列称「六值逐字相同」在语义上没错，但不能被读成「门禁会守住这一处」。
- 反向观点（如实登记）：若把它判为「示例性表述、不随包谷版本」，则正确动作应是**从注释里去掉版本号**（让示例与版本解耦），而不是留一个两年旧的版本号；该动作超出 6.3（票面只要求升版与文档口径收口），留作可选建议（S4）。两种读法都不支持「保留 0.14.0」。

### 判定 3 · `README.md:191` 整段重写是否属实 —— **属实**（七条子事实逐条对表通过）

| 子事实 | 实现证据 | 结论 |
| --- | --- | --- |
| (a) 槽 key 逐字等于包名 `@heavenzhen999/dsh-git-worktree` | `src/client/components/settings/register-settings-card.ts:36` 的 `PLUGIN_PACKAGE_NAME` 逐字同值；`:55` 以 `packageName` 传入；shared `behaviors/plugins-config-slot.ts:98-104` 以 `key: options.packageName` 注入 `PLUGINS_BUNDLE_CONFIG_SLOT`（`contracts/slot-names.ts:21` = `plugins.bundle.config`）；`package.json:2` 的 `name` 同值 | 通过 |
| (b) 整包配置成一页一张卡、卡序与落位由宿主决定、包内不传卡片标识/排序字段 | 注册项只有 `{ packageName, namespace, fields, card }` 四个键（`:54-59`）；shared 注册器 options 面同四键、无 `id`/`order`/tab 归属（`plugins-config-slot.ts:62-69`），并按 `packageName` 去重「同一 ctx 同包只落一条」（`:72`、`:86-88`）；`grep PLUGINS_SETTINGS_CARD_ORDER` 在两文档 0 命中 | 通过 |
| (c) 卡只渲染自有字段面 | `worktree-settings-card.tsx:66-92`：返回 `<div data-worktree-settings-card>` + `WORKTREE_FIELDS` 四行 `SettingsFieldRow`，无其他 chrome | 通过 |
| (d) 卡头 / 版本行 / 保存行由宿主承担 | 卡内无卡头/版本/保存节点（同上）；保存行在 shared `plugin-config-page.tsx:320-324` 的 `SettingsForm`（底部唯一操作键 `settings.save`，`:37-38`）；卡头/版本行属宿主插件详情页（`design.md:257`、`docs/standards/2-client-配置页形态.md:60`） | 前半（包内不自渲染）**可核通过**；后半「由宿主承担」为宿主侧事实，本票无实机，见 S3 |
| (e) 草稿 + 宿主底部唯一保存键 | 卡只调 `actions.edit` / `actions.reset`（`worktree-settings-card.tsx:81-87`），全文无 `actions.save`；保存由 shared 页 `onSave → actions.save`（`plugin-config-page.tsx:320-324`） | 通过（不可用命名空间回退分支不出现保存行，见判定 4，与本句不矛盾） |
| (f) 每项常驻「恢复默认」、取值等于默认值时禁用 | shared `settings-field-row.tsx:502-508` **无条件**渲染 `SettingsResetButton`；`disabled = isDraftAtDefault(spec, text) || disabled`；卡恒传 `text={draft.text}`（`:76`） | 通过（判据是**草稿**而非已保存值，措辞精度见 S2） |
| (g) 不渲染「已覆盖」类徽章 | 卡的 `SettingsFieldRow` 不传任何覆盖位；shared 行把徽章分支**恒关**（`settings-field-row.tsx:465` `overridden: false`，注释「徽章分支恒关」）；`tests/.../settings-register.spec.tsx` 有无徽章断言 | 通过 |

另核：四开关键序与 `WORKTREE_FIELDS` 声明序逐位一致（`worktree-fields.ts:32-60` ↔ `shared/worktree-switches.ts:13-18`），默认全开（`worktree-switches.ts:32-37` 四键 `true`），与「默认全开」一致；`dirName` 不在字段表（`worktree-fields.ts:15`），与「不进设置卡」一致。

### 判定 4 · `docs/limits/git-worktree.md:14` / `:15` 改写 —— **两条均与实现一致**

**`:14`（注册位置与宿主依赖）**：槽名 `plugins.bundle.config` ✓；槽 key = 包名 ✓；取数用 NS 且两者不同名 ✓（`plugins-config-slot.ts:90` 用 `namespace` 取 `configForms`，`:102` 用 `packageName` 作 key、`:104` 用 `namespace` 作 `locale`）；一页一张卡 ✓；「渲染在包详情页描述与行列表之间」为宿主位置，仓内已有立项读数支持（`docs/standards/2-client-配置页形态.md:60` 条款 + `:92` 的 2026-12-04 实机核查「配置区落在插件描述之后、行列表之前」）；「包内不传卡片标识 / 排序字段」✓。失效后果「宿主不声明该槽、或槽 key 与包名不一致 → 本卡不出现、无报错」：前半由 keyed 槽注入语义决定（`ctx.slots.inject` 无宿主声明即不落位），后半是包内常量与 `package.json` 的 `name` 脱钩的后果，均无报错通道——与「静默失效」的文档主旨一致。

**`:15`（命名空间与 profile 条目 id）** 的两处更正都有代码依据：
1. **路径**：`src/client/locales.ts` **已不存在**（`src/client/` 下只有 `i18n/`），`NS` 从 `src/client/i18n/index.ts:25` 导出（`export const NS = 'heavenzhen999-dsh-git-worktree'`），`register-settings-card.ts:26` 也从该路径导入。更正成立。
2. **失效后果**：「注册项仍落位」= `src/client/index.ts:221-224` 设置卡**无条件注册**（`ctx.effect(() => registerSettingsCard(ctx), …)`，不判 `configForms`），回执所称「4.3 的无条件注册」属实；shared 侧 `configForms.get(namespace)` 为 `undefined` 时仍 `slots.inject` 并以无 `config` 的页面注册（`plugins-config-slot.ts:90-98`）。
3. **「配置页按字段默认值成页并给一句范围说明」**：`plugin-config-page.tsx:284-288` 在 `config === undefined` 时走 `DefaultValuesPage`（`:334` 注释「按字段默认值成页，并在卡上方给一句范围说明」）；该分支渲染 `role="status"` 的范围说明（`:375-381`，文案键 `settings.namespaceUnavailable` 的默认句见 `i18n/plugin-config-page-text.ts:49-50`），并按默认值给字段可编辑态（`writable: true`，`:362`）。与设计 `design.md:305` 同口径。
4. **「四开关的行为侧按 fail-open 全开」**：行为侧四处门控都用 `readWorktreeSwitches(scope)`（`index.ts:394`/`:521`/`:552`/`:596`），`switches.ts:42-43` 在 `scope === undefined` 时 `return { ...WORKTREE_SWITCH_DEFAULTS }`，四默认值全 `true`；`project()` 只把**显式 `false`** 判关（`:28-35`）。测试侧 `switches.spec.ts:15-16` 直接断言「scope 缺席 → 全开」。代码依据充分。

无悬空引用：改后 `:14/:15` 不再出现 `id`/`order`/`先到者包`/`ConfigurablePluginsTab`/`settingsScope` 等已不存在的概念（读数 4 全 0）。

### 判定 5 · 不留新旧两版 —— **成立**

两文档内聚合口径词表全 0（读数 4），无「以前是…现在改为…」式对照段；`README:191` 与 `limits:14/:15` 各只有一份现行口径。两处含旧名的位置都是**否定/归属句**：`README:191` 的「不渲染「已覆盖」类徽章」「卡头 / 版本行 / 保存行由宿主承担」，`limits:15` 的「不再整卡消失」。前者是现状陈述，后者是对旧失效后果的**对照修正**（读者手上有旧版 limits，明确否定才不误读）。若要求零对照词，可把「不再整卡消失」收为「注册项仍落位、卡按默认值成页」（S4）。

### 判定 6 · 边界 —— **未越界**

- 本票自有改动恰 5 文件、9 插 9 删（读数 6）；`src/**` 仅 `version.ts`、`tests/**` 仅 `version.spec.ts` 在本票改动面内；同包另 8 个改动文件与 T34 / T43 / T53 回执的 `FILES_CHANGED` 逐文件对得上（裁决依据见下方「非 finding 备注 4」）。
- shared 零改动；figma / open-in-editor 的改动属并行票，与本票无文件交集；根 `README.md`、`历史计划归档`、票面、其他 `docs/limits/**` 未动；无 `git add` / `commit` / `push`。

## FINDINGS

### Important

（无。判定的三条事实面——版本 6 值、`README:191` 七子事实、`limits:14/:15` 四条后果——全部与实现一致，无口径矛盾、无越界。）

### Suggestion

**S1（回执依据误述，须更正；不改代码与文档）**：`impl-T63.md:113` 写「理由：**票面点名**「含配置片段注释里的版本，若有」」——`tasks.md` 6.3 段（HEAD `75241d6d` 与工作树两版同文）**没有这句话**，全文亦无「配置片段」字样（`:108` 只说「按 T6.2 先例」，没有这句引述）。同票 `:22` 的「上一轮升 0.14.2 时漏改」也不准：该注释最后一次被改是 `44745e1a`（0.14.0），`5758cac1`（0.14.1）与 `ff323360`（0.14.2）**两次**都未跟随。建议把理由改写为「按 T6.2 先例 + 本仓逐版维护惯例判定为 lockstep，并顺带修正 0.14.1 起的 drifted 值」。判定结论不依赖这条错误引述（证据见判定 2 的 1–5 条）。

**S2（一词精度，与 T62 S1 同款）**：`README.md:191` 的「取值等于默认值时禁用」实现判据是**草稿**（`isDraftAtDefault(spec, text)`，`settings-field-row.tsx:506`），不是已保存取值。因控件渲染的正是草稿，读者可见语义不构成错误；若要逐字对齐实现可改为「草稿取值等于默认值时禁用」。

**S3（宿主侧归属句标注建议）**：`README.md:191` 的「卡头 / 版本行 / 保存行由宿主承担」中，只有「包内不自渲染」与「保存行 = shared `SettingsForm`」可静态核；卡头 / 版本行的宿主呈现属 7.2 的面。建议回执把该句登记为「包内不自渲染（已核）+ 宿主承担（7.2 实机核）」，避免下游把不可核项当已核。

**S4（可选，口径洁癖）**：`limits:15` 的「（注册项仍落位，**不再整卡消失**）」是对旧口径的对照词、`README:200` 的版本注释若想与版本彻底解耦可去掉版本号（见判定 2 的反向观点）。两者都不改事实，按「不留新旧两版」的严格读法可各再收一刀；不属阻塞项。

### 非 finding 的备注

1. **docs 的 oxfmt RC=1 属既有**：独立复现 `git show HEAD:docs/limits/git-worktree.md` 同样 RC=1；`fmt:check` 扫描面为 `packages scripts`，`docs/**` 不在门禁。本票只改 3 行、未整表重排，与 T3.2 / T6.2 先例一致。
2. **`check:repo` RC=1 / 31 处**：全部落在 7.1（shared README 使用方清单 `R-2-CM-SHARE-4`）与在途票的注释路径（`R-1-CM-DOC-6`），`R-2-CM-DEP-2` **0 条**、命中本票 5 文件 **0 条**。仅作附加证据，不据此判本票。
3. **构建产物仍 stale**：`lib/**`（gitignored）保留旧版本号与旧槽名快照，7.1 的 `pnpm -r build` 重建后消失；回执已登记，本票不手改产物。
4. **同包其余 8 个改动文件的归属**：`impl-T34` 认领 `worktree-settings-card.tsx`；`impl-T43` 认领 `src/client/index.ts`、`register-settings-card.ts`；`impl-T53` 逐条认领 6 个 `tests/**` 文件与 `tests/stubs/ui-primitives.ts`（其记录的全包例数 921→913 与本评审实测 913 一致）。故本票「`src/**` 除 version.ts、`tests/**` 除 version.spec.ts 零改动」成立。
5. **`src/client/i18n/index.ts:44` 注释仍写聚合 Tab 口径**（`settingsTabLabel/Desc/Empty` 三键归 shared 共享 NS）——`src/**`，不在本票边界；`tasks.md:212` 已把它点名给 7.1 收口，与本票无冲突。

## REMEDIATION

无阻塞整改项。可选、按价值排序（均不改变 APPROVED）：

1. **S1**：更正 `impl-T63.md` 的两处理由表述（票面无该句；drift 自 0.14.1 起两次漏改）。这是本票唯一「应当改」的文本，改的是回执、不是实现或文档。
2. **S3**：在回执里把宿主侧归属句标为「7.2 待实机核」。
3. **S2 / S4**：一词精度与对照词，若顺手可改，不改不判。

## SUMMARY

**APPROVED。** `dsh-git-worktree` 由 0.14.2 升到 0.15.0，5 文件 / 6 处版本字面量逐字同值、票面范围 `0.14.2` 零命中（全仓排除 plans/.kiro/lib 亦零命中），无漏掉的第 7 处；沿革项（`README:33`、`limits:22/23/24`、`limits:15` 的 `v0.12.0` 尾句）逐字未动。**`README:200` 裁决为 lockstep 点位**：它是「当前版本」展示位而非沿革位，本包与姊妹包历史都逐版跟随该行，`review-T62` 已对同位置作同判；改前 `v0.14.0` 是自 0.14.1 起两次升版漏改的 drift，本票归位正确——但须注意该点**不受 `R-2-CM-DEP-2` 门禁覆盖**（门禁只判 blockquote），属人工惯例点位。`README:191` 七条子事实与 `limits:14/:15` 四条失效后果均经源码逐条对上（槽 key = 包名、一页一卡、卡只渲染字段面、草稿 + 宿主单保存、复位按钮常驻且按默认禁用、无覆盖徽章；无条件注册、默认值成页 + 范围说明、四门控 fail-open 全开），无事实错误。工具面：`test` 40 文件 / 913 例、`typecheck`、`oxlint`、包内 `oxfmt` 全 RC=0；docs 的 `oxfmt` RC=1 为 HEAD 既有且不在门禁面。**无 Important**；四条 Suggestion 中唯一应当改的是 S1（回执引用了票面并不存在的句子），属回执文本、不影响实现与文档的验收结论。
