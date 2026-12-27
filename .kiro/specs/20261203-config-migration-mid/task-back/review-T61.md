---
STATUS: APPROVED
TASK: T61
RC: test 0（19 files / 475 passed）/ typecheck 0 / oxlint 0（55 files，0 warn 0 err）/ oxfmt(src+tests+包 README) 0（54 files）/ check:repo deps 段 0、全量 1（31 处，本票 6 文件 0 处）/ 版本 `0.5.0` 恰 8 处逐字同值、`0.4.3` 票面范围 0 命中（grep RC=1）/ 旧子槽名 README·limits 各 0（grep RC=1）/ 本票 diff 恰 6 文件 20 插 18 删
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/review-T61-{grep-new,grep-old,head-grep,versions,slot-terms,diff,root-readme,defaultpage,boundary,extra,checkrepo,sweep2,test,tc-lint-fmt}.log
---

# T61 评审 · dsh-figma-mcp 版本 lockstep 与文档口径

评审对象：`tasks.md` 6.1 段全文（`:179`–`:187`）、实现回执 `impl-T61.md`、同票先例 `impl-T62.md` / `review-T62.md` / `review-T63.md`，以及实改的 6 个文件（`packages/dsh-figma-mcp/{package.json,src/version.ts,src/behaviors/bridge-client.ts,tests/version.spec.ts,README.md}`、`docs/limits/figma-mcp.md`）。

基线 HEAD `75241d6d`（`feat(open-in-editor): 配置页字段表与字典键`），暂存区 0 行，工作树未提交。**回执读数一律不采信**：下列读数全部由本评审在评审当日重跑，命令与日志见 `EVIDENCE`。

> 过程披露（如实记一行）：评审首条命令按派发要求执行 `pnpm install --frozen-lockfile`，其 `prepare` 脚本**重建了 gitignored 的 `lib/**`**——`packages/dsh-figma-mcp/lib/index.js` 由 `0.4.3` 变为 `0.5.0`（mtime `Dec 5 10:56`）。这使回执「`lib/` 残留 2 件」在我这里读成 1 件（只剩 `lib/types/version.d.ts:3`，该文件不随 `prepare` 生成，mtime 仍是 `Dec 4 23:04`）。**未改动任何 tracked 文件**：评审结束时 `git status --porcelain` 与评审开始时逐项相同（70 项，无 `review-T61` 命中；新写的日志落在被本地 exclude 的 `logs/`）。

## 机械读数表

### 1. 新版本 `0.5.0` 全量命中（`review-T61-grep-new.log`，恰 8 行）

命令：`grep -rn '0\.5\.0' packages/dsh-figma-mcp docs/limits/figma-mcp.md --exclude-dir=lib`

| 文件:行 | 逐字读数 | 判定 |
| --- | --- | --- |
| `packages/dsh-figma-mcp/package.json:3` | `"version": "0.5.0",` | lockstep（唯一真源，`R-2-CM-DEP-2` 点位 1） |
| `packages/dsh-figma-mcp/src/version.ts:20` | `export const PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.5.0')` | lockstep（点位 2，`deps` 段的 `VERSION_CONSTANT_CALL` 锚点） |
| `packages/dsh-figma-mcp/src/version.ts:19` | `/** 版本常量：…（与 \`package.json\` 的 0.5.0 锁步）。 */` | 惯例点位（同文件同事实注释；非门禁点位，见判定 1） |
| `packages/dsh-figma-mcp/tests/version.spec.ts:30` | `expect(PLUGIN_VERSION.version).toBe('0.5.0')` | lockstep（点位 3；同文件 `:21` 的 `assertVersionMatchesPackageJson` 与 `:22` 的 `toBe(pkg.version)` 非字面量、自动跟随） |
| `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` | `const CLIENT_INFO = { name: 'dsh-figma-mcp', version: '0.5.0' }` | lockstep（票面点名的包内额外字面量；MCP 握手 `clientInfo.version`） |
| `packages/dsh-figma-mcp/README.md:3` | `> 当前版本：**v0.5.0**` | lockstep（点位 4，`DOC_VERSION_BLOCKQUOTE`） |
| `packages/dsh-figma-mcp/README.md:167` | `# dsh-figma-mcp v0.5.0 · settings.yaml（手改等效于在卡上保存）` | 惯例点位（配置片段首行注释，裁决见判定 1） |
| `docs/limits/figma-mcp.md:3` | `> 对应当前版本：**v0.5.0**` | lockstep（点位 5，`DOC_VERSION_BLOCKQUOTE`） |

8 值 = 门禁五处（点位 1–5）+ 三处惯例点位（`version.ts:19`、`bridge-client.ts:72`、`README.md:167`），版本号逐字同值 `0.5.0`（README / limits 的展示位按 blockquote 体例带 `v` 前缀）。除这 8 行外，票面范围内 `0.5.0` **无第 9 处**（`review-T61-sweep2.log` 第 2 段：过滤掉 8 行后 `<无第9处>`）。

### 2. 旧版本 `0.4.3` 归零（`review-T61-grep-old.log` / `-head-grep.log` / `-sweep2.log`）

| 命令 | 读数 |
| --- | --- |
| `grep -rn '0\.4\.3' packages/dsh-figma-mcp docs/limits/figma-mcp.md README.md --exclude-dir=lib` | **0 命中**（RC=1） |
| `git grep -n '0\.4\.3' HEAD -- packages/dsh-figma-mcp docs/limits/figma-mcp.md README.md` | **恰 8 命中**，位置与上表旧侧逐行同位（README 为 `:3`/`:165`，`version.ts:19`/`:20`，`package.json:3`，`bridge-client.ts:72`，`version.spec.ts:30`，`limits:3`）——即「8 处 → 8 处」一一对应，**无漏改、无多改** |
| `grep -rn '0\.4\.3' . --exclude-dir=node_modules --exclude-dir=lib --exclude-dir=.git` | 只剩 `.kiro/specs/**` 的历史 spec（`20261111-figma-tools-context-slim` 的需求/设计/回执与 `20261203-…/notes/research-01-codebase.md:69`）——spec 历史快照，非发布面 |
| 根 `README.md` | `0.4.3` / `0.5.0` 均 0 命中（RC=1）；本包在根 README 只有 `:15` 包清单与 `:122`「适用对象」两处**无版本号**提及 → **判定：根 README 对本包无 lockstep 点位，不在本票边界**（`review-T61-root-readme.log`） |
| `packages/dsh-figma-mcp/lib/**`（gitignored） | 我来之前 2 件（回执日志 `T6.1-grep-old-version.log:16-17`：`lib/index.js:76`、`lib/types/version.d.ts:3`）；评审首命令 install 重建后 **1 件**（`lib/types/version.d.ts:3`）。属**已知**、由 7.1 的 `pnpm -r build` 承接，不据此驳回 |

### 3. 沿革性表述与外部版本逐行裁决（`review-T61-versions.log`）

**本票范围内零沿革性命中**：6 文件里没有「`v0.4.3` 起 / 实测 / 升级注意 / 之前」这类以旧版本号为刻度的句子（`grep -n "起|实测|升级注意|之前"` 只命中「起一个临时桥实例」「实测平均 32.6k 字符」这类与版本无关的词）。因此不存在「误改沿革」；下表裁决的是**同范围内全部版本形态行**：

| 位置 | 字面量 | 本票是否动 | 判定 |
| --- | --- | --- | --- |
| `README.md:3` | `v0.5.0` | 动（旧 `v0.4.3`） | lockstep 点位 4 |
| `README.md:167` | `v0.5.0` | 动（旧 `v0.4.3`） | 惯例 lockstep（示例注释随包版本走；同 T62/T63 同位置判例） |
| `limits:3` | `v0.5.0` | 动（旧 `v0.4.3`） | lockstep 点位 5 |
| `README.md:12` | `^22.19.0 \|\| >=24.0.0` | 未动 | 外部版本（Node `engines`），正确 |
| `README.md:18` | Figwright `v0.6.0` | 未动 | 外部版本（上游 Figma 端插件），正确 |
| `README.md:27` / `:12` | dsh CLI `≥0.1.7-rc.1` | 未动 | 外部版本（宿主下限），正确 |
| `README.md:114` | 「`@deepseek-ai/dsh-skill` 版本锚点」 | 未动 | 无数字，外部契约描述，正确 |
| `limits:11` / `:24` | `@figwright/mcp@0.6.0`、`v0.6.0` | 未动 | 外部版本，正确 |
| `limits:19` | `>=0.1.0-rc.7 <0.3.0` | 未动 | 外部 peer 区间，正确 |
| `tests/**`：`mount.spec.ts:177`、`probe.spec.ts:93`、`bridge-client.spec.ts:124,210` | `0.6.0` | 未动 | 上游版本断言（`BRIDGE_VERSION` / `pluginVersion`），不是本包版本，正确 |
| `README.md:7` / `:31`、`limits:11,80,84,86` | `127.0.0.1` | 未动 | 回环地址（被版本正则误捕），正确 |

### 4. 旧子槽名与聚合口径残留（`review-T61-slot-terms.log`）

| 检索词 | README | limits | 判读 |
| --- | --- | --- | --- |
| `heaven.plugins.settings.item` | 0（`grep -c`） | 0 | 归零成立（`grep -c` 整体 RC=1） |
| `聚合` / `聚合 Tab` / `Heaven 插件` / `子槽` / `settings.item` / `settings.plugins.tab` | 0 / 0 / 0 / 0 / 0 / 0 | 全 0 | 归零成立 |
| `ConfigurablePluginsTab` / `settingsTab` / `PluginCard` / `卡壳` / `SETTINGS_PLUGINS_CARD_ORDER` | 全 0 | 全 0 | 归零成立 |
| `实时写入` / `无保存按钮` | 0 / 0 | 0 / 0 | 归零成立（旧实时写入契约已删） |
| `已覆盖` | 1（`:123`） | 0 | **否定句**：「卡不渲染「已覆盖」徽章」——符合「只应剩否定句」 |
| `order` | 0 | 1（`:29`） | 非卡序：`reorder_nodes` 工具名内的子串 |
| `Tab`（单字，无 `settings`） | 0 | 0 | 无聚合 Tab 残留 |

改前基线（`git show HEAD:`）两份文档各 1 命中：`README.md:119`、`limits:86`（`review-T61-head-grep.log` 同源）——位置与回执一致。

### 5. 工具读数（`review-T61-test.log` / `-tc-lint-fmt.log` / `-checkrepo.log` / `-extra.log`）

| 项 | 命令 | RC | 读数 |
| --- | --- | --- | --- |
| 测试 | `pnpm -C packages/dsh-figma-mcp test` | **0** | `Test Files 19 passed (19)`、`Tests 475 passed (475)`，699ms——**与回执所称基线 19/475 逐字一致，用例数零增**（本票只改 `version.spec.ts` 一个字面量，不新增用例，故无需解释增量） |
| typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | **0** | `tsc --noEmit` 无输出 |
| oxlint | `npx oxlint --deny-warnings packages/dsh-figma-mcp` | **0** | `Found 0 warnings and 0 errors.`（55 files / 119 rules） |
| oxfmt（票面面） | `npx oxfmt --check packages/dsh-figma-mcp/src packages/dsh-figma-mcp/tests packages/dsh-figma-mcp/README.md` | **0** | `All matched files use the correct format.`（54 files） |
| 仓库门禁 deps 段 | `pnpm check:repo deps` | **0** | `check:repo通过（扫描 1 段 / 9 包）`——`R-2-CM-DEP-2` 对本包四点位（常量 / 断言存在 / 两个 blockquote）通过 |
| 仓库门禁全量 | `pnpm check:repo` | **1** | **31 处**：`packages/dsh-plugin-shared/README.md` 24 处 `R-2-CM-SHARE-4`（7.1 承接）、figma 卡 `figma-mcp-settings-card.tsx` 3 处 `R-1-CM-DOC-6`（`:114/:151/:228`，3.x 产物）+ 1 处 `R-2-CM-SHARE-1`（与 open-in-editor 卡同款常量，3.x 产物）、open-in-editor `open-in-editor-fields.ts` 2 处 `R-1-CM-DOC-6` + `open-in-editor-settings-card.tsx` 1 处 `R-2-CM-SHARE-1`。**本票 6 文件 0 处**；`R-2-CM-DEP-2` 0 条 |
| docs 的 oxfmt | `npx oxfmt --check docs/limits/figma-mcp.md` | 1 | **既有失败**：`git show HEAD:` 同名副本独立复现同样 RC=1；`fmt:check` = `oxfmt --check packages scripts`，`docs/**` 不在门禁面（与 `package.json:10` 一致）；本票只改 3 行、无整表重排 |

### 6. 边界实况（`review-T61-boundary.log`）

`git status --porcelain packages/dsh-figma-mcp docs/limits/figma-mcp.md` = **16 项**，其中本票自有 6 项：

```
 M docs/limits/figma-mcp.md                                   ← T61
 M packages/dsh-figma-mcp/README.md                           ← T61
 M packages/dsh-figma-mcp/package.json                        ← T61
 M packages/dsh-figma-mcp/src/version.ts                      ← T61
 M packages/dsh-figma-mcp/src/behaviors/bridge-client.ts      ← T61
 M packages/dsh-figma-mcp/tests/version.spec.ts               ← T61
 D packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts                     ← T41（迁移删文件）
 M packages/dsh-figma-mcp/src/client/index.ts                                       ← T41
 M packages/dsh-figma-mcp/src/client/components/settings/register.ts                           ← T41
 M packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx           ← T31/T32/T35
 M packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css    ← T31/T32/T35
 M packages/dsh-figma-mcp/src/client/i18n/index.ts                                  ← T32/T35
 M packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts                    ← T51
 M packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx    ← T51
 M packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts                         ← T51
 M packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts                              ← T51
```

| 证据 | 读数 |
| --- | --- |
| 本票写入窗口（mtime） | `10:49:22`（package.json / version.ts / bridge-client / version.spec）→ `10:52:23`（limits）→ `10:53:25`（README） |
| 其余 10 项 mtime | `00:43:57`–`10:27:34`（最晚两项：`locales.spec.ts 10:24:06`、卡 spec `10:27:34`），**全部早于本票首个写点 `10:49:22`** |
| 归属 | 与 `impl-T41`（`register.ts` / `src/client/index.ts` / 删 `slot-contract.ts`）、`impl-T51`（4 个 `tests/**` 文件，回执自述「只动 tests/** 4 文件」）的文件面逐一对上；卡三件（tsx / css / i18n）为 3.x 产物 |
| 另两包 / 根 / scripts / 两条 limits | `packages/dsh-plugin-shared`、`README.md`、`scripts` 的 `git status` 各 **0** 行；`docs/limits/open-in-editor.md`（mtime `10:23:14`）、`docs/limits/git-worktree.md`（`10:43:47`）各有 1 项改动，**均早于 `10:49:22`**，分别属 T62 / T63；工作区里另有 mtime `10:15–10:43` 的另两包改动，无一落在本票窗口 |
| HEAD / 暂存 / 提交 | `git rev-parse --short HEAD` = `75241d6d`；`git diff --cached --name-only` = 0 行；`git log --oneline -1` = 基线提交 → 无 commit、无 push |
| 本票 diff 规模 | `git diff --numstat` 6 文件 **20 插 18 删**（limits 3/3、README 12/10、package.json 1/1、bridge-client 1/1、version.ts 2/2、version.spec 1/1） |

## 六条判据逐条结论

### 判定 1 · 版本 lockstep —— **成立（8 处全落位，无第 7/9 处）**

- 门禁五处（`R-2-CM-DEP-2`）逐字同值 `0.5.0`，`deps` 段 RC=0 是机械证据（不依赖回执）。
- 票面点名的两处额外面都在：`bridge-client.ts:72` 的 `CLIENT_INFO`（MCP 握手，对外上报版本，属「展示与上报位」）、`tests/version.spec.ts:30` 的字面量回归断言（仍生效，不能删也不能留旧值）。
- **计数口径裁决（回执自己列作「次不确定」）**：票面「五处」= `R-2-CM-DEP-2` 的五处门禁点位（`docs/standards/2-common-包间依赖矩阵.md:33-41`），票面又另点名 `CLIENT_INFO` 与「仍生效的既有版本文案断言」——故本包实际 lockstep 集合 = 五处 + `CLIENT_INFO` + `README:167` 片段注释 + `version.ts:19` 锁步注释 = 8 处。这不是本票新造的读法：本包上一个升版 spec（`20261111-figma-tools-context-slim`）的 `validate-full.md:75` 就记「`package.json:3`、`version.ts:20`、`bridge-client.ts:69` + `version.spec.ts` + `README.md:3/:165` + `limits:3` = **8 个落点**」。**结论：8 值正确，不是多改；按「五处」点数只数门禁五处亦可，两种读法不冲突。**
- `README:167` 判为 lockstep 而非沿革：它是「当前版本」展示位（`# dsh-figma-mcp vX · settings.yaml`），无 `起/实测/之前` 时间限定词；本仓按逐版跟随维护（改前 `0.4.3` 与当时的包版本一致，**不是 stale**），T62/T63 已对同位置作同判——同一 spec 内三包不应异判。
- `version.ts:19` 判为惯例点位：注释直接陈述「与 `package.json` 的 X 锁步」，留旧值即第二份版本真相；它与常量同一事实、同一文件，改动成本为零且无副作用。门禁**不**覆盖它（`R-2-CM-DEP-2` 只判常量实参与两个 blockquote），故不能把它读成「门禁守住的地方」。

### 判定 2 · 沿革性表述豁免 —— **成立（零沿革性命中，外部版本零误改）**

- 本票范围内没有任何以 `0.4.3` 为刻度的历史表述，故不存在「误改沿革」；上表逐行核了全部版本形态，外部版本（Node engines / dsh CLI 下限 / 上游 Figwright `0.6.0` / peer 区间）**一处未动**，5 处 `0.6.0` 测试断言也未动——这是本票最容易误改的一类（上游版本与本包版本同为 `0.x.y`），实现者没踩。
- 反向缺失检查：`0.4.3` 在票面范围 0 命中，且 `git grep @HEAD` 恰 8 行、与改后 8 行逐位对应——**没有「漏在第 7 处」的情况**。

### 判定 3 · 文档口径就地改写 —— **成立**（README 14 条断言 + limits 2 行 11 条断言逐句对表通过）

两文档内聚合口径词表全 0，无「以前是…现在改为…」式对照段，改写是替换不是追加；README 净 +2 行、limits 3 插 3 删。

**A. 包 `README.md`（摘句 `:6-7`、卡位置 `:33-34`、设置卡节 `:117`–`:123`）**

| # | 文档断言 | 代码 / 条款依据 | 结论 |
| --- | --- | --- | --- |
| a | 本包详情页的按包配置槽里渲染一张卡 | `src/client/components/settings/register.ts:85-90` 调 shared `registerBundleConfigPage`；shared `behaviors/plugins-config-slot.ts:98-107` 注入 `PLUGINS_BUNDLE_CONFIG_SLOT`（`contracts/slot-names.ts:21` = `plugins.bundle.config`） | 通过 |
| b | 卡的位置「设置 → 插件 → 本包详情页」，渲染在描述与条目列表之间 | `docs/standards/2-client-配置页形态.md:18`「整包配置注册到 `plugins.bundle.config`，key 取包名」、`:60`「整包配置渲染在包描述之后、行列表之前…位置由宿主决定」、`:92` 2026-12-04 实机核查「插件列表 → 该包详情页，配置区落在插件描述之后、「包含的组件」行列表之前」（cost-panel 同槽样本）；仓内同措辞先例 `packages/dsh-session-notification/README.md:21`「设置 → 插件 →…」 | 条款面通过；「设置 → 插件」的宿主导航标签属宿主 UI 事实，本票无实机（7.2 面），见 S4 |
| c | 槽 key 逐字取包名 | `register.ts:86` 传 `PLUGIN_PACKAGE_NAME`；`shared/config.ts:36` `PACKAGE_NAME = '@heavenzhen999/dsh-figma-mcp'`；shared `plugins-config-slot.ts:102` `key: options.packageName` | 通过 |
| d | 取数用配置命名空间 `heavenzhen999-dsh-figma-mcp` | `client/i18n/index.ts:29` `NS = ENTRY_ID`；`shared/config.ts:33` `ENTRY_ID = 'heavenzhen999-dsh-figma-mcp'`；shared `plugins-config-slot.ts:90` `configForms.get(options.namespace)`；`tests/bundle-entry-id.spec.ts:19-27` 钉 ENTRY_ID = `cordis.patch.yml` 的 `id`（= profile 条目 id） | 通过 |
| e | 卡序与落位由宿主决定，包内不传卡片标识与排序字段 | `register.ts:85-90` 注册 options 恰四键 `{ packageName, namespace, fields, card }`；shared options 面 `plugins-config-slot.ts:62-69` 无 `id` / `order` / tab；落成 meta 仅 `{ name, key, locale }`（`:99-105`）；`tests/.../register.spec.ts:190-195` 断言 `id`/`order`/`priority`/`tab`/`tabKey` 一律不存在 | 通过 |
| f | 卡只渲染自有面（字段行、使用前置指引、测试与状态） | `figma-mcp-settings-card.tsx:250-334`：参数段（`FIGMA_MCP_FIELDS` 行 + 指引块）→ 验证段（测试按钮 + 结果行）→ 状态段（状态点 + 徽章 + 说明句），无其他 chrome | 通过 |
| g | 卡头 / 版本行 / 保存行由宿主承担 | 卡内无卡头/版本/保存节点（同上，`grep actions.save` 0 处）；保存行 = shared `plugin-config-page.tsx:320-324` 的宿主 `SettingsForm`（导入自 `@deepseek-ai/dsh-client-ui-primitives`，`:26-36`），其底部唯一操作键 `settings.save`；宿主页头归宿主（`docs/standards/2-client-配置页形态.md:292`「宿主画在详情页上的页头、徽章、区块不算配置页」） | 前半（包内不自渲染）**静态可核通过**；「由宿主承担」中卡头 / 版本行为宿主侧呈现，见 S3 |
| h | 每项常驻「恢复默认」文字按钮 | shared `settings-field-row.tsx:502-508` **无条件**渲染 `SettingsResetButton`（文案由卡传入 `labels.reset = t(KEY.settingsResetDefault)`，字典 `i18n/index.ts:146` 逐字「恢复默认」）；`settings-reset-button.tsx:36-41` 常驻、不随偏离出现/消失 | 通过 |
| i | 取值等于默认值时禁用 | shared `settings-field-row.tsx:506` `disabled = (text === undefined ? isAtDefault(...) : isDraftAtDefault(spec, text)) \|\| disabled`，卡恒传 `text={draft.text}`（`figma-mcp-settings-card.tsx:265`）→ 判据是**草稿**而非已保存取值；`ui-design.md:31`「默认态（`false`）时该按钮禁用」、`tasks.md:80/91`「等于默认值时禁用」同口径 | 通过（一词精度见 S2） |
| j | 编辑只动草稿 | 卡只调 `actions.edit`（`:272`）/ `actions.reset`（`:276`），全文无 `actions.save`；写入由 shared 模型 `save` 独占 | 通过 |
| k | 保存的唯一入口是宿主表单底部操作行 | shared `plugin-config-page.tsx:19,320-324`：整页就绪时挂 `SettingsForm`、`onSave → actions.save`，卡内无第二枚保存键；卡头注 `figma-mcp-settings-card.tsx:11-12` 同述 | 通过 |
| l | 卡不渲染「已覆盖」徽章 | 卡的 `SettingsFieldRow` 不传覆盖位；shared 行把徽章分支**恒关**（`settings-field-row.tsx:464-465` `overridden: false`，注释「徽章分支恒关」）；卡内唯一 `Tag` 是状态段的连接状态徽章（`:326-327`），按 `R-2-CL-CFG-20` 不属覆盖徽章（标准 `:120` 明文豁免） | 通过 |
| m | 摘要句「启用开关 + 使用前置指引 + 「测试连接」+ 状态四态」 | 字段表唯一条目 `enabled`（`figma-mcp-fields.ts:23-31`）、指引块（`:282-289`）、测试按钮（`:295-305`）、四档映射（`:121-175`，绿/黄/红/灰 + 闭集外落灰） | 通过 |
| n | 「按包配置槽」小节标题 | `register.ts:2` 头注与 `index.ts:78-83` 注释同措辞 | 通过 |

**B. `docs/limits/figma-mcp.md`（`:20` 依赖面整行、`:86` 共存结论）**

| # | 文档断言 | 代码 / 条款依据 | 结论 |
| --- | --- | --- | --- |
| a | 唯一字段 `enabled` 标 `.volatile()`，表单由官方 `dsh-settings` 按 volatile 字段投影 | `src/behaviors/config.ts:35-37` `enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile()`；客户端经 `ctx.configForms`（官方 ui-settings 服务）取 scope（`index.ts:37-46`） | 通过（该句为保留文本，本票未改） |
| b | 设置卡经 shared 注册器挂到 `plugins.bundle.config` | 同 A-a | 通过 |
| c | 槽 key 逐字等于包名 `@heavenzhen999/dsh-figma-mcp` | 同 A-c（`shared/config.ts:36` + `plugins-config-slot.ts:102`） | 通过 |
| d | 取数用配置命名空间 NS = profile 条目 id，两者不同名 | 同 A-d（`NS` = `ENTRY_ID` = patch `id`；`PACKAGE_NAME` 是包名；映射只在 shared `plugins-config-slot.ts:90/102` 各一次） | 通过 |
| e | 整包配置成一页一张卡 | 每包恰一条注册（options 一个 card）；shared 按 `packageName` 去重「同一 ctx 同包只落一条」（`plugins-config-slot.ts:82-88`）；槽为 keyed（`slot-names.ts:20`） | 通过 |
| f | 渲染在包详情页描述与行列表之间，卡序与落位由宿主决定 | 同 A-b / A-e（标准 `:18`/`:60`/`:92`） | 通过 |
| g | 宿主不声明该槽、或槽 key 与包名不一致 → 本卡不出现（静默失效，无报错可查） | `slots.inject` 等待宿主声明、未声明即不落注册项（`plugins-config-slot.ts:98`）；keyed 槽按 key 取条目，key 与包名脱钩即无条目可渲染，两侧都无抛错通道 | 通过（宿主侧语义推定，与 T63 同判） |
| h | 投影规则变化 → 单键表单消失或改不动 | 保留文本；表单字段来自 volatile 投影，投影变更即字段面变化 | 通过（保留文本，本票未改） |
| i | **命名空间与 profile 条目 id 不同值或 `configForms` 缺席 → 注册项仍落位，页面按字段默认值成页并给一句范围说明** | 见下「最不确定的一处」，三重证据（`register.ts:10-11` 头注 / shared `plugins-config-slot.ts:90-98` 无条件 inject / shared `plugin-config-page.tsx:287` → `DefaultValuesPage:338-381` 的 `role="status"` 范围说明 + 默认值可编辑 + 无保存行），另有 `design.md:305` 已批准设计与 `register.spec.ts:197-210` 用例 | **成立**（并修正了原「不注册卡」的迁移前失真） |
| j | 设置卡走 `plugins.bundle.config`（`:86`），与兄弟包无卡序耦合 | 同 A-c/A-e；`dsh-cost-panel` 各自占自己的整包 key，无共享卡序表（`PLUGINS_SETTINGS_CARD_ORDER` 在本包 0 引用） | 通过 |

### 判定 4 · 旧子槽名归零 —— **成立**

`grep -c 'heaven\.plugins\.settings\.item'` → `README.md:0`、`docs/limits/figma-mcp.md:0`（整体 RC=1）；扩到 README + `src/**` + `tests/**` + limits 的 `grep -rn` 亦 0（回执读数复现）。顺带的聚合口径词表逐项 0（读数 4），`已覆盖` 只剩否定句、`order` 单命中是工具名子串。

### 判定 5 · 是否越界 —— **未越界**

- 本票自有改动恰 6 文件 20 插 18 删；`src/**` 仅 `version.ts` + `bridge-client.ts`，`tests/**` 仅 `version.spec.ts`。
- 同包其余 10 项由 mtime（`00:43:57`–`10:27:34`，全部早于本票首写 `10:49:22`）+ `impl-T41`/`impl-T51` 的文件面认领；另两包、shared、根 `README.md`、`scripts/**`、两条兄弟 limits 的改动 mtime 均在 `10:15–10:43`，无一落在本票窗口 `10:49:22–10:53:25`。
- HEAD 仍 `75241d6d`、暂存区 0 行、无 commit / push；未 `git add`。

### 判定 6 · 可观察完成 —— **成立**

票面三条：五处版本逐字相同（`deps` RC=0 + 读数 1）、两份文档旧子槽名各 0（读数 4）、包测试 RC=0（19/475）。附加面 typecheck / oxlint / 票面 oxfmt 全 RC=0；`check:repo` 31 处全为 7.1 与在途票产物、本票 6 文件 0 处。

## 最不确定的一处（`limits:20` 失效后果改写）—— **成立，且是本票最有价值的一处修正**

回执担心「把『`configForms` 缺席 → 不注册卡』改成『仍落位、按默认值成页』」超出票面字面范围。逐层核过，这条更正是**对的**：

1. **注册侧无条件**：`src/client/components/settings/register.ts:71-90` 无 `configForms` 判据，直接把四键交给 shared `registerBundleConfigPage`；头注 `:10-11` 明写「缺 `ctx.configForms` 服务时**仍注册**…不再因缺服务跳过」。调用点 `src/client/index.ts:83` 同样无条件 `ctx.effect(() => registerSettingsCard(...))`，并与 `:78-81` 注释一致（旧 `?? (() => {})` 兜底与 scope 早退已删）。
2. **shared 侧仍落位**：`plugins-config-slot.ts:90-98`——`raw` / `scope` / `model` / `config` 全可为 `undefined`，但 `page = makePageComponent(...)` 与 `ctx.slots.inject(PLUGINS_BUNDLE_CONFIG_SLOT, …)` **不在任何条件分支内**，照样 `register`。
3. **页面侧按默认值成页 + 范围说明**：`plugin-config-page.tsx:287` `config === undefined → DefaultValuesPage`；`:338-381` 该分支渲染 `role="status"` 的范围说明（文案键 `settings.namespaceUnavailable`）、按 `defaultValuesOf(fields)` 给值、`writable: true`（字段可编辑）、**不挂 `SettingsForm`（故无保存行）**；`FormConfigPage:308` 在快照 `unavailable` 时也回落同一分支。`register.spec.ts:197-210` 有「缺 configForms 时仍注册（不早退、不抛错）」用例。
4. **设计同口径**：`design.md:305` 已批准设计逐字写「注册器仍注册，页面走共享的默认值分支——按字段默认值成页、卡上方给一句范围说明、不挂宿主表单（故不出现保存行）」。
5. **原句确实是迁移前失真**：旧早退守卫在 4.1 的注册点改写中已删（`impl-T41` 回执自述「去 `scope === undefined` 守卫」），若只改挂载位而留「不注册卡」，同一行会自相矛盾（前半说挂到新槽、后半说缺服务不注册）。

结论：这是同一行内「挂载位 + 失效后果」的不可分割更正，属票面「就地改写」而非新增补丁段，**APPROVED 的判定依赖它成立**。

## 回执与我的读数不一致处（逐个点名）

1. **「票面点名的『五处 5 文件 6 值』」（`impl-T61.md:12`、`:158`）——票面无此语**。`tasks.md:179-187` 只写「五处版本取值逐字相同」并另点名 `CLIENT_INFO` 与「仍生效的既有版本文案断言」，全文无「6 值」「5 文件」字样。判定结论不依赖这条引述（见判定 1），但引号里的「票面原文」是回执自造，应更正（与 T63 的 S1 同款）。
2. **mtime 区间两处偏窄**：回执称本票 6 文件「`Dec 5 10:48–10:52`」，实测 `10:49:22`–`10:53:25`（README `10:53:25`、limits `10:52:23`）；称其余 10 项「`00:43–10:20`」，实测上界为 `10:27:34`（另有 `locales.spec.ts 10:24:06`）。不影响归属结论（其余项仍全部早于 `10:49:22`）。
3. **`lib/` 残留件数 2 → 1**：回执时点可复现 2 件（其日志 `T6.1-grep-old-version.log:16-17`），但评审首命令 `pnpm install --frozen-lockfile` 的 `prepare` 重建了 `lib/index.js`，现只剩 `lib/types/version.d.ts:3`（不随 `prepare` 生成）。属环境差异，不是回执错误；已在过程披露里记一行。
4. **测试 Duration**：回执 812ms，我 699ms——环境噪声，计数 19/475 逐字一致。
5. 其余读数**逐条一致**：改前 8 命中（`README:165` 亦是 165）、改后 8 值、`0.4.3` 票面 0、旧子槽名改前 `README:119`/`limits:86` 各 1 与改后各 0、聚合词表 0、`check:repo` 31 处（figma 卡 3 处 `R-1-CM-DOC-6` 与 open-in-editor 2 处均在列）、`deps` 段 0、diff 20/18、oxlint 55 files、oxfmt 54 files、README 行号 165→167。

## FINDINGS

### Important

（无。三条事实面——版本 8 值、README 14 条断言、limits 2 行 11 条断言——全部与代码/条款对上；`limits:20` 的顺带更正经三重证据成立；边界与工具面全通过。）

### Suggestion

**S1（回执文本，须改；`impl-T61.md:12,/ :158`）**：把「票面点名的『五处 5 文件 6 值』」改为「票面的五处门禁点位 + 票面另点名的 `CLIENT_INFO` 与既有断言」。依据 → 后果 → 整改：票面 `tasks.md:179-187` 无该引述 → 下游若照抄会在 spec 里留下一条不存在的「票面原文」→ 最小整改 = 改回执那两句的引述，不动实现与文档。

**S2（一词精度，与 T62 / T63 同款）**：`README.md:122` 「取值等于默认值时禁用」实现判据是**草稿**（`isDraftAtDefault(spec, text)`，`settings-field-row.tsx:506`），不是已保存取值。依据 → 后果 → 整改：读者在默认态保存值下改草稿至偏离时会看到按钮可点，与「取值」字面略差 → 三包 README 同措辞，改动面大且不构成事实错误 → 建议统一改为「草稿取值等于默认值时禁用」（可不改，不判）。

**S3（宿主侧归属句标注）**：`README.md:121` 「卡头 / 版本行 / 保存行由宿主承担」中，只有「包内不自渲染」与「保存行 = shared `SettingsForm`」可静态核；卡头 / 版本行的宿主呈现属 7.2 实机面。依据 → 后果 → 整改：与 T63 S3 同 → 避免下游把不可核项当已核 → 建议回执把该句登记为「包内不自渲染（已核）+ 宿主承担（7.2 实机核）」。

**S4（导航路径证据间接）**：`README.md:33` 「设置 → 插件 → 本包详情页」中「设置 → 插件」是宿主 UI 标签，本票无实机读数；仓内证据是标准 `:92`「插件列表 → 该包详情页」与 `dsh-session-notification/README.md:21` 的「设置 → 插件 →…」先例。依据 → 后果 → 整改：标签若与宿主实际不符会让读者多走一步 → 可在 7.2 实机时顺手核一次标签并回改一词（不阻塞）。

**S5（既有失真登记，不属本票）**：`README.md:171` 仍写「`src/host/config.ts` 的 schema 默认值…」，该路径在 HEAD 即不存在（实际 `src/behaviors/config.ts`；`git show HEAD:` 同为 `:170`）。依据 → 后果 → 整改：本票未改该段、也不是本票段落 → 读者会找不到文件 → 建议另记一笔（可并入 7.1 或后续文档票），本票不判。

### 非 finding 的备注

1. **docs 的 oxfmt RC=1 属既有**：`git show HEAD:docs/limits/figma-mcp.md` 独立复现同样 RC=1；`fmt:check` 扫描面为 `packages scripts`，`docs/**` 不在门禁（`package.json:10`）。本票只改 3 行、无整表重排。
2. **`check:repo` RC=1 / 31 处**：24 处 `R-2-CM-SHARE-4` 落 `packages/dsh-plugin-shared/README.md`（7.1 承接）、5 处落 figma 卡（3 处 DOC-6 + 1 处 SHARE-1，3.x 产物）、3 处落 open-in-editor（2 处 DOC-6 + 1 处 SHARE-1，T62 面）；`R-2-CM-DEP-2` **0 条**、本票 6 文件 **0 条**。仅作附加证据。
3. **构建产物仍 stale（承接 7.1）**：`lib/types/version.d.ts:3` 仍是 `0.4.3`（gitignored、`git ls-files` = 0），`lib/index.js` 已由评审期 `install` 重建为 `0.5.0`；7.1 的 `pnpm -r build` 后须复跑本票的归零检索。
4. **根 `README.md` 跨包契约节仍整体过时**（`:111` 起仍写聚合 Tab 容器 / `PluginCard` 卡壳镜像 / 卡头「名称 v版本」）：本票边界外、未动，lead 已单独记账；本票对根 README 的判定只是「本包无 lockstep 点位」。
5. **同包其余 10 项归属**：`impl-T41`（`register.ts` / `src/client/index.ts` / 删 `slot-contract.ts`）、`impl-T51`（4 个 `tests/**`）、3.x（卡 tsx / css / i18n）。`impl-T51` 记录全包例数与现测 475 一致，交叉吻合。

## REMEDIATION

无阻塞整改项（不改变 APPROVED）。可选、按价值排序：

1. **S1**：更正回执 `:12` / `:158` 的「票面原文」引述（唯一「应当改」的文本，改的是回执、不是实现或文档）。
2. **S3**：回执里把宿主侧归属句标为「7.2 待实机核」。
3. **S2 / S4**：一词精度与宿主导航标签，若顺手可改，不改不判。
4. **S5**：`src/host/config.ts` 的既有失真另记账（不属本票）。

## SUMMARY

**APPROVED。** `dsh-figma-mcp` 由 `0.4.3` 升到 `0.5.0`：门禁五处 + `CLIENT_INFO` + `README:167` 片段注释 + `version.ts:19` 锁步注释共 **8 处**逐字同值，`git grep @HEAD` 恰 8 行与改后 8 行逐位对应，票面范围 `0.4.3` 零命中（全仓仅 `.kiro/specs/**` 历史快照残留），**无漏改的第 7 处、无多余的第 9 处**；外部版本（Node engines / dsh CLI / 上游 Figwright `0.6.0` / peer 区间）与全部测试断言一处未误改。文档面就地改写、无新旧两版：README 摘句 / 卡位置 / 设置卡节共 14 条事实、limits `:20`/`:86` 共 11 条事实全部对上代码或标准条款（槽 key = 包名、取数 NS = profile 条目 id、一页一卡、位置在描述与行列表之间由宿主决定、卡只渲染三段自有面、草稿 + 宿主单保存、复位常驻且默认态禁用、零覆盖徽章）；旧子槽名两份文档各 `grep -c` = 0，聚合口径词表全 0。**回执最不确定的一处（`limits:20` 的「`configForms` 缺席仍落位、按默认值成页」）经注册点、shared 注册器、默认值分支三重证据 + 已批准设计 + 用例核实成立**，它修正的是迁移前早退守卫留下的失真，属同一行的不可分割更正。边界：本票恰 6 文件 20 插 18 删，同包其余 10 项与另两包/兄弟 limits 的改动 mtime 全部早于本票首写 `10:49:22`，shared / 根 README / `scripts/**` 零改动，HEAD 仍 `75241d6d`、暂存区空、无 commit/push。工具面：`test` 19 文件 / 475 例（与基线逐字一致）、`typecheck`、`oxlint`、票面 `oxfmt` 全 RC=0；`check:repo deps` RC=0、全量 31 处全为其它票产物（本票 6 文件 0 处）；docs 的 `oxfmt` RC=1 为 HEAD 既有且不在门禁面。**无 Important**；五条 Suggestion 中唯一应当改的是 S1（回执引用了票面并不存在的「五处 5 文件 6 值」），属回执文本，不影响实现与文档的验收结论。
