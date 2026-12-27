---
STATUS: DONE
TASK: T61
RC: test 0 / typecheck 0 / oxlint 0 / oxfmt(src+tests+包 README) 0 / check:repo deps 段 0；旧版本 `0.4.3` grep：本票 6 文件 8 处 → 0 命中（残留仅未入库的 `lib/` 构建产物 2 件）；旧子槽名 `heaven.plugins.settings.item`：README/limits 各 0；check:repo 全量仍 31 处既有报错、本票 6 文件 0 处
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T6.1-grep-old-version.log、T6.1-version-points.log、T6.1-slot-grep.log、T6.1-test.log、T6.1-typecheck.log、T6.1-oxlint.log、T6.1-oxfmt.log、T6.1-checkrepo-deps.log、T6.1-checkrepo-full.log、T6.1-root-readme.log、T6.1-git-status.log
---

# T6.1 dsh-figma-mcp 版本 lockstep 与文档口径

## 结论

`dsh-figma-mcp` 由 **0.4.3 → 0.5.0**（与 open-in-editor 0.12.0→0.13.0、git-worktree 0.14.2→0.15.0 同走 minor）。本票 6 个文件 / **8 处**字面量全部落位：票面的五处门禁点位之外，另有票面另点名的 `src/behaviors/bridge-client.ts:72` 的 `CLIENT_INFO`、`src/version.ts:19` 的锁步注释与既有版本文案断言，一并归位（票面只写「五处版本取值逐字相同」、未写「5 文件 6 值」，8 值是本回执的实测计数）。包 `README.md` 与 `docs/limits/figma-mcp.md` 旧子槽名 `heaven.plugins.settings.item` 各 **0** 命中；`聚合` / `Tab` / `子槽` / `Heaven 插件` / `ConfigurablePluginsTab` / `settingsTab*` / `order = 80` / `卡壳` 在两份文档内亦各 0。

文档面就地改写四处（不追加补丁段）：包 `README.md` 的摘要句、安装节「卡的位置」、功能节「设置卡」小节标题与首条，以及 `docs/limits/figma-mcp.md:20` 的依赖面表整行、`:86` 的共存结论行。口径统一为：**宿主 `plugins.bundle.config` 按包整包槽，槽 key = 包名、一页一卡、卡渲染在包详情页描述与条目列表之间、卡序与落位由宿主决定；卡是草稿态，保存唯一入口是宿主表单底部操作行，每个字段带「恢复默认」文字按钮，没有「已覆盖」徽章**。

包测试 `RC=0`、**19 文件 / 475 例**，与改前基线逐字一致；typecheck、oxlint、包内源码 + 包 `README.md` 的 oxfmt 均 `RC=0`；`check:repo` 的 `deps` 段（版本 lockstep 判据 `R-2-CM-DEP-2`，覆盖 9 包）`RC=0`；全量 `check:repo` 仍 31 处既有报错、**本票 6 文件 0 处**。未 `git add` / commit / push，未改另两包、`dsh-plugin-shared`、根 `README.md`、`scripts/**`。

## 版本点位表（文件:行 → 旧值 → 新值 → 性质）

| 文件:行 | 旧值 | 新值 | 性质 |
| --- | --- | --- | --- |
| `packages/dsh-figma-mcp/package.json:3` | `"version": "0.4.3"` | `"version": "0.5.0"` | lockstep（唯一真源，`R-2-CM-DEP-2` 判据锚点） |
| `packages/dsh-figma-mcp/src/version.ts:20` | `definePluginVersion(PLUGIN_NAME, '0.4.3')` | `definePluginVersion(PLUGIN_NAME, '0.5.0')` | lockstep（版本常量，`src/**` 的版本唯一出口；`R-2-CM-DEP-2` 的 `VERSION_CONSTANT_CALL` 判据点） |
| `packages/dsh-figma-mcp/src/version.ts:19` | 注释「…（与 `package.json` 的 0.4.3 锁步）」 | 同句 `0.5.0` | lockstep（锁步注释，同文件版本陈述；不留旧值即无第二份版本真相） |
| `packages/dsh-figma-mcp/tests/version.spec.ts:30` | `expect(PLUGIN_VERSION.version).toBe('0.4.3')` | `... .toBe('0.5.0')` | lockstep（仍生效的版本字面量回归断言；同文件 `:22` 的 `toBe(pkg.version)` 非字面量、自动跟随） |
| `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` | `CLIENT_INFO = { name: 'dsh-figma-mcp', version: '0.4.3' }` | 同句 `'0.5.0'` | lockstep（`src/**` 里除 `version.ts` 外唯一的版本字面量；MCP 握手 `clientInfo.version`） |
| `packages/dsh-figma-mcp/README.md:3` | `> 当前版本：**v0.4.3**` | `> 当前版本：**v0.5.0**` | lockstep（版本抬头；`DOC_VERSION_BLOCKQUOTE` 判据点） |
| `packages/dsh-figma-mcp/README.md:167` | `# dsh-figma-mcp v0.4.3 · settings.yaml（…）` | 同句 `v0.5.0` | lockstep（配置片段首行注释；**改前不是 stale**，0.4.3 与改前包版本一致，属正常跟随） |
| `docs/limits/figma-mcp.md:3` | `> 对应当前版本：**v0.4.3**` | `> 对应当前版本：**v0.5.0**` | lockstep（limits 版本行；`DOC_VERSION_BLOCKQUOTE` 判据点） |

改后 8 值逐字一致：`package.json` 与三处 TS 为 `0.5.0`，README 与 limits 的三处展示位为 `v0.5.0`（`T6.1-version-points.log`）。README 行号由 165 → 167：本票在同一文件上方新增了两行（设置卡小节首条由 2 行改 3 行），行号位移属正常。

## 改版前 grep 逐处判定表

`grep -rn '0\.4\.3' packages/dsh-figma-mcp docs/limits/figma-mcp.md README.md` 改前在本票范围内共 **8 处**（`T6.1-grep-old-version.log`），逐处判定：

| # | 改前位置 | 判定 | 理由 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-figma-mcp/package.json:3` | lockstep 点位 | 版本真源 |
| 2 | `packages/dsh-figma-mcp/src/version.ts:20` | lockstep 点位 | 版本常量 |
| 3 | `packages/dsh-figma-mcp/src/version.ts:19` | lockstep 点位 | 同文件锁步注释，与常量同一事实 |
| 4 | `packages/dsh-figma-mcp/tests/version.spec.ts:30` | lockstep 点位 | 仍生效的字面量断言 |
| 5 | `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` | lockstep 点位 | 包内唯一额外版本字面量（`CLIENT_INFO`） |
| 6 | `packages/dsh-figma-mcp/README.md:3` | lockstep 点位 | 版本抬头 |
| 7 | `packages/dsh-figma-mcp/README.md:165` | lockstep 点位 | 配置片段首行注释 |
| 8 | `docs/limits/figma-mcp.md:3` | lockstep 点位 | limits 版本行 |

**本次范围内零沿革性命中**：`0.4.3` 在 6 文件里没有「v0.4.3 起」「v0.4.3 实测」这类历史标注。为防漏判，另核了同范围的**其它版本形态**（不是旧版本号，但可能被误当 lockstep）：

| 位置 | 字面量 | 判定 |
| --- | --- | --- |
| `packages/dsh-figma-mcp/tests/shared/protocol.spec.ts:87` | 用例名「类型负例：快照不接受 v0.1.0 的 PAT 档字段」 | 沿革，不改（记录 PAT 档已删除的历史语义；且 `tests/**` 中本票只允许动 `version.spec.ts`） |
| `packages/dsh-figma-mcp/tests/shared/protocol.spec.ts:128` | 用例名「负例：三个 v0.1.0 PAT 档报文类型不再从本模块导出」 | 沿革，不改（同上） |
| `packages/dsh-figma-mcp/README.md:12,27` | `22.19.0` / `24.0.0` / `0.1.7-rc.1` | 外部依赖版本（Node `engines`、dsh CLI 下限），不改 |
| `packages/dsh-figma-mcp/README.md:18` 与 `docs/limits/figma-mcp.md:11,24` | `v0.6.0` / `0.6.0` | 上游 Figwright 插件版本，与本包版本无关，不改 |
| `docs/limits/figma-mcp.md:19` | `0.1.0-rc.7` / `0.3.0` | `dsh-tools` peer 区间，不改 |
| `docs/limits/figma-mcp.md:11,80,84,86` 与 `README.md:7,31` | `127.0.0.1` | 回环地址，非版本，不改 |
| 根 `README.md` | **无 `0.4.3` 命中**（`T6.1-root-readme.log`） | 判定：**根 README 对本包无 lockstep 点位**，不改。本包在根 README 只有两处提及——`:15` 包清单表的「Figma 读写：… + 设置卡」（无版本号）、`:122`「适用对象」8 包清单（点名 `dsh-figma-mcp`，不带版本）；根 README 的跨包契约节（`:111` 起「迁移后本仓各消费包的设置卡渲染在本仓聚合 Tab 容器…」）整体过时属另一笔账，**不在本票边界，未动**，lead 已单独记账 |
| `packages/dsh-figma-mcp/lib/**` | `lib/index.js:76`、`lib/types/version.d.ts:3` 共 2 处 | 构建产物（`git ls-files packages/dsh-figma-mcp/lib` = 0，未入库）；由 `build` 从 `src` 重新生成，**不手改** |

## 文档就地改写前后对照

### 1. 包 `README.md:5-7`（摘要句，旧聚合 Tab 口径）

- 改前：「…不需要 Personal Access Token；**设置页本仓「Heaven 插件」Tab 里渲染一张 Figma 卡**（启用开关 + 使用前置指引 + 「测试连接」+ 状态四态）。」
- 改后：「…不需要 Personal Access Token；**本包详情页的按包配置槽里渲染一张 Figma 卡**（启用开关 + 使用前置指引 + 「测试连接」+ 状态四态）。」
- 依据：`src/client/components/settings/register.ts` 头注——注册落点为宿主按包配置槽，槽 key 逐字等于包名；聚合 Tab 形态已废弃。

### 2. 包 `README.md:33-34`（安装节「卡的位置」）

- 改前：「**卡的位置**：设置 → **Heaven 插件** → 「Figma MCP」（卡 `id` = `figma-mcp`、`order` = 80），排在 `dsh-cost-panel`（`order` = 70）之后。」
- 改后：「**卡的位置**：设置 → 插件 → 本包详情页，卡渲染在描述与条目列表之间（宿主按包配置槽 `plugins.bundle.config`，槽 key 逐字等于包名）。」
- 依据：注册项只含 `{ packageName, namespace, fields, card }`，无 `id` / `order` / Tab 归属；位置由宿主决定，包内不持卡序常量。

### 3. 包 `README.md:117-123`（功能节「设置卡」小节）

- 改前：标题「### 设置卡（**「Heaven 插件」Tab**）」；首条「注册在本仓自有 list 子槽 `heaven.plugins.settings.item`，卡 `id` = `figma-mcp`、`order` = 80（**聚合 Tab 条目由 shared 协商注册**）；卡壳与卡体按本仓设置卡视觉契约，见 [根 README]」；次条「**单键表单**（`enabled`）+ 使用前置指引 + 「测试连接」按钮 + 状态行」。
- 改后：标题「### 设置卡（**按包配置槽**）」；首条「经 shared 的按包配置槽注册器挂到宿主 `plugins.bundle.config`：槽 key 逐字取包名、取数用配置命名空间 `heavenzhen999-dsh-figma-mcp`，卡序与落位由宿主决定，包内不传卡片标识与排序字段；卡只渲染自有面（字段行、使用前置指引、测试与状态），**卡头 / 版本行 / 保存行由宿主承担**」；次条「**单键表单**（`enabled`；**每项右侧常驻「恢复默认」文字按钮，取值等于默认值时禁用**）+ 使用前置指引 + 「测试连接」按钮 + 状态行；**编辑只动草稿，保存的唯一入口是宿主表单底部操作行，卡不渲染「已覆盖」徽章**」。
- 依据：`src/client/components/settings/figma-mcp-settings-card.tsx` 头注「无卡头 / 版本行 / 保存行 / 覆盖徽章」「值读 `state.value`、草稿读 `state.field(...)`、写入只交 `actions.edit` / `actions.reset`」；共享 `settings-field-row.tsx:506` 的复位按钮 `disabled = (isDraftAtDefault(...)) || disabled`。
- 保留未改：该小节其余四条（测试连接、配置即时生效、状态四态、关闭即摘除工具），均不涉口径且与新形态不矛盾。

### 4. `docs/limits/figma-mcp.md:20`（依赖面表「宿主设置表单的派生面」整行）

- 改前：「| 宿主设置表单的派生面 | 唯一字段 `enabled` 标 `.volatile()`，表单由官方 `dsh-settings` 按 volatile 字段投影；**设置 scope 取 `ctx.configForms.get(<profile 条目 id>)`** | 投影规则变化 → 静默失效：单键表单消失或改不动；**`configForms` 缺席时本包 fail-open（不注册卡、不抛错，同样表现为卡不出现）** |」
- 改后：「| 宿主设置表单的派生面**与挂载位** | 唯一字段 `enabled` 标 `.volatile()`，表单由官方 `dsh-settings` 按 volatile 字段投影；**设置卡经 shared 注册器挂到宿主按包配置槽 `plugins.bundle.config`（槽 key 逐字等于包名 `@heavenzhen999/dsh-figma-mcp`，取数用配置命名空间 NS = profile 条目 id，两者不同名），整包配置成一页一张卡，渲染在包详情页描述与行列表之间，卡序与落位由宿主决定** | 宿主不声明该槽、或槽 key 与包名不一致 → 本卡**不出现**（静默失效，无报错可查）；投影规则变化 → 静默失效：单键表单消失或改不动；**命名空间与 profile 条目 id 不同值或 `configForms` 缺席 → 注册项仍落位，页面按字段默认值成页并给一句范围说明** |」
- 依据：`src/client/components/settings/register.ts` 头注「缺 `ctx.configForms` 服务时**仍注册**：页面按字段默认值成页并给范围说明（shared 包装组件的回退分支），不再因缺服务跳过」；`src/client/components/settings/register.spec.ts` 4 例覆盖该分支（含「缺 configForms 仍注册」）。**原行的「不注册卡」是迁移前的早退守卫，已不成立**，故与版本行同批就地更正（不是新增补丁句）。

### 5. `docs/limits/figma-mcp.md:86`（共存与冲突结论）：

- 改前：「…两条路由前缀 `/figma-mcp` 唯一；**设置卡占用本仓自有子槽 `heaven.plugins.settings.item`，`order` = 80 与 `dsh-cost-panel` 的 70 错开**；不注册斜杠命令…」
- 改后：「…两条路由前缀 `/figma-mcp` 唯一；**设置卡走宿主按包配置槽 `plugins.bundle.config`（槽 key 逐字取包名、一页一卡），卡序与落位由宿主决定、与 `dsh-cost-panel` 等兄弟包无卡序耦合**；不注册斜杠命令…」
- 依据：子槽与 `order` 在迁移后的注册点上不再存在；「与兄弟包无争用」的结论不变，只是争用面从「同容器卡序」换成「各占自己的整包槽」。

### 6. 未改但已核的相邻说法

- `docs/limits/figma-mcp.md:5`（引言）「…设置卡状态行与「测试连接」给出原因」：讲失败表现，不涉注册口径，保留。
- `docs/limits/figma-mcp.md:74`（功能缺口）「状态只在设置卡展开时读一次」：行为描述，保留。
- `README.md:157` 起「## 配置」节（命名空间 = profile 条目 id、`enabled` 表、yaml 片段）：与按包槽口径不冲突（命名空间本就 ≠ 槽 key），保留。

## 机械读数（正文即读数）

1. **基线（改前）**：`pnpm -C packages/dsh-figma-mcp test` → `Test Files 19 passed (19)`、`Tests 475 passed (475)`、`RC=0`（开工后第一次跑，用于对照）。
2. **包测试（改后）**（`T6.1-test.log`）：`TEST_RC=0`，`Test Files 19 passed (19)`、`Tests 475 passed (475)`，Duration 812ms —— 与基线逐字一致。
3. **typecheck**（`T6.1-typecheck.log`）：`TC_RC=0`（`tsc --noEmit` 无报错输出）。
4. **oxlint**（`T6.1-oxlint.log`）：`LINT_RC=0`，`Found 0 warnings and 0 errors.`（55 files / 119 rules）。
5. **oxfmt**（`T6.1-oxfmt.log`）：`FMT_RC=0`，`All matched files use the correct format.`（54 files；范围为 `packages/dsh-figma-mcp/src`、`packages/dsh-figma-mcp/tests`、`packages/dsh-figma-mcp/README.md`）。
6. **版本一致性**（`T6.1-version-points.log`，改后逐条）：
   - `packages/dsh-figma-mcp/package.json:3` → `"version": "0.5.0",`
   - `packages/dsh-figma-mcp/src/version.ts:20` → `'0.5.0'`；`:19` → 注释内 `0.5.0`
   - `packages/dsh-figma-mcp/tests/version.spec.ts:30` → `toBe('0.5.0')`
   - `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` → `version: '0.5.0'`
   - `packages/dsh-figma-mcp/README.md:3` → `v0.5.0`；`:167` → `v0.5.0`
   - `docs/limits/figma-mcp.md:3` → `v0.5.0`
   - 复核：`grep -rn '0\.4\.3' --exclude-dir=lib ...` → **0 命中（RC=1）**；改前同范围 8 命中已全数转换。
7. **旧子槽名归零**（`T6.1-slot-grep.log`）：改前 `README.md:119` 与 `docs/limits/figma-mcp.md:86` 各 1 命中；改后 `grep -c 'heaven\.plugins\.settings\.item'` → `README.md:0`、`docs/limits/figma-mcp.md:0`（grep RC=1 属无命中语义）；扩到 `README.md` + `src/**` + `tests/**` + limits 的 `grep -rn` 亦 0 命中。
8. **聚合口径残留词**（`T6.1-slot-grep.log`，README / limits 各）：`聚合` 0/0、`Tab` 0/0、`子槽` 0/0、`Heaven 插件` 0/0、`settings.item` 0/0、`ConfigurablePluginsTab` 0/0、`settingsTab` 0/0、``order` = 80`` 0/0、`卡壳` 0/0。
9. **`check:repo deps` 段**（`T6.1-checkrepo-deps.log`）：`RC=0`，`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`——版本 lockstep 判据 `R-2-CM-DEP-2` 对全 9 包通过。
10. **`check:repo` 全量**（`T6.1-checkrepo-full.log`）：`RC=1`，`check:repo失败（31 处）`；按本票 6 条路径过滤 → **0 处**。31 处与 lead 给的既有读数一致（含 `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` 的 3 处 `R-1-CM-DOC-6` 与 `dsh-open-in-editor` 的 2 处，均为其它票产物）。
11. **改动规模**（`T6.1-git-status.log`）：`git diff --numstat` 合计 **6 files changed, 20 insertions(+), 18 deletions(-)**（limits 3/3、README 12/10、package.json 1/1、bridge-client 1/1、version.ts 2/2、version.spec 1/1）；暂存区为空（`git diff --cached --name-only` = 0 行）。

## 边界（git status 实况 + 归属标注）

`git status --porcelain packages/dsh-figma-mcp docs/limits/figma-mcp.md` 共 16 项（`T6.1-git-status.log`）：

```
 M docs/limits/figma-mcp.md                                          ← 本票
 M packages/dsh-figma-mcp/README.md                                  ← 本票
 M packages/dsh-figma-mcp/package.json                               ← 本票
 M packages/dsh-figma-mcp/src/behaviors/bridge-client.ts             ← 本票
 M packages/dsh-figma-mcp/src/version.ts                             ← 本票
 M packages/dsh-figma-mcp/tests/version.spec.ts                      ← 本票
 D packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts      ← 既存非本票（5.x 迁移票删文件）
 M packages/dsh-figma-mcp/src/client/i18n/index.ts                   ← 既存非本票
 M packages/dsh-figma-mcp/src/client/index.ts                        ← 既存非本票
 M packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css    ← 既存非本票
 M packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx          ← 既存非本票
 M packages/dsh-figma-mcp/src/client/components/settings/register.ts            ← 既存非本票
 M packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts          ← 既存非本票
 M packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx    ← 既存非本票
 M packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts     ← 既存非本票
 M packages/dsh-figma-mcp/tests/stubs/ui-primitives.ts               ← 既存非本票
```

归属的两道独立证据：① 本票只 `edit`/`write` 了上表前 6 个路径，其余 10 项在开工第一条命令（`pnpm install`）之后、本票任何写操作之前就已处于 M/D 状态；② mtime 分界清楚——本票 6 文件为 `Dec 5 10:48–10:52`，其余为 `Dec 5 00:43–10:20`（`T6.1-git-status.log`）。

未触碰：`packages/dsh-open-in-editor/**`、`packages/dsh-git-worktree/**`、`packages/dsh-plugin-shared/**`、根 `README.md`、`scripts/**`、`.kiro/specs/**` 里除本回执与本票 `logs/T6.1-*` 以外的任何文件。未 `git add` / commit / push。

## 未解项

1. **构建产物 `lib/` 内仍是 0.4.3**：`lib/index.js:76`（`version: "0.4.3"`）与 `lib/types/version.d.ts:3`（注释）。`lib/` 未入库（`git ls-files` = 0），由 `pnpm -C packages/dsh-figma-mcp build` 从 `src` 重新生成；本票不手改产物，7.1 重建后自然归位。若评审要求「仓库内 grep 全 0」，需先跑 build（属 7.1 边界）。
2. **`src/**` 内仍可能有聚合口径注释**：本票只改了 `src/version.ts` 与 `src/behaviors/bridge-client.ts`（版本字面量），其余 `src/**` 属 5.x 迁移票的边界。我顺手核过本包 `src/**` 的旧子槽名字面量：已 0 命中；`grep -rn '聚合' packages/dsh-figma-mcp/src` 亦只剩 1 处 `src/client/index.ts:82`「disposer 归本 `ctx.effect` 聚合（fiber 卸载时注销注册项）」——**动词用法，非聚合 Tab 口径**，无需处置。故本项实为「已核、无待办」，登记以免评审重复检索。
3. **根 `README.md` 跨包契约节仍整体过时**（本票未改、不属本票边界，与 T6.2 / T6.3 回执同项）：`:111` 起仍写聚合 Tab 容器、`PluginCard` 卡壳镜像与「卡头必须展示 名称 v版本」。lead 已单独记账。

## 最不确定的一处

**把 `docs/limits/figma-mcp.md:20` 的失效后果从句末「`configForms` 缺席时本包 fail-open（不注册卡、不抛错）」改为「注册项仍落位、按字段默认值成页」。** 理由链是清楚的：`src/client/components/settings/register.ts` 的头注与 `register.ts` 实现都写明「缺 `configForms` 时**仍注册**」，而原句的「不注册卡」是迁移前的早退守卫。但这一处**不是「聚合口径 → 按包槽口径」的机械替换**，而是顺带更正一处既有失真，严格说超出了票面「按聚合口径描述的配置页段落」的字面范围。我判断它属于同一批（同一行的口径与注册行为必须同时成立，否则留下的行自相矛盾），故与版本行同批就地改；若评审认为该行只应改挂载位、失效后果留待 5.x 承接票处理，可最小回退后半句而不影响其余读数（旧版本 grep、子槽名归零、测试读数都不依赖它）。

次不确定的是 **`src/version.ts:19` 的锁步注释与 `bridge-client.ts:72` 的 `CLIENT_INFO` 算不算「五处」之内**：票面只写「五处版本取值逐字相同」，另点名 `CLIENT_INFO` 属 lockstep 点位、并要求「包内其他版本字面量」同步（票面并无「5 文件 6 值」写法）。我按「6 文件 8 值」处理（把注释与 CLIENT_INFO 都归位），因为留旧值即第二份版本真相；票面的「五处」是门禁点位计数，不是总字面量数，两者不必对齐。

可核范围分开记：`README.md:121` 的「卡头 / 版本行 / 保存行由宿主承担」里，「包内不自渲染」与「保存行 = shared `SettingsForm`」已静态核；「卡头 / 版本行的宿主呈现」属宿主实机面，**7.2 才核**，本票不据此判通过。`README.md:33` 的「设置 → 插件」导航标签同理，7.2 实机时顺手核一次。
