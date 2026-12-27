# 任务 3.2 实现回执 · 三包版本号收口（含机制表述同步）

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 3.2 节（_Requirements: 13.1, 13.2_）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-2f21200b`
- 开工前置：`pnpm install --frozen-lockfile` → `Already up to date`（253ms，退出码 0）
- 状态：完成（未提交、未推送）

## 1. 结论

三包版本按控制器定档升位（cost-panel `0.12.0 → 0.13.0`、open-design-mcp `0.1.0 → 0.2.0`、
session-notification `0.7.2 → 0.8.0`），五处取值逐字相同；三包包说明与根 README 卡头举例的机制表述
就地改为按包槽口径（不新增解释段）；三包测试与 typecheck 全绿。本票是**收口**不是修缺陷：改前版本
断言即绿（见 §7 RED 面）。

## 2. 三包 × 五处 取值对照（`grep -n` 逐字读数）

| 包 | `package.json:3` | `src/version.ts` | `tests/version.spec.ts` | 包 `README.md:3` | `docs/limits/<短名>.md:3` |
| --- | --- | --- | --- | --- | --- |
| dsh-cost-panel | `"version": "0.13.0"` | `definePluginVersion(PLUGIN_NAME, '0.13.0')`（:13） | `toBe('0.13.0')`（:27） | `> 当前版本：**v0.13.0**` | `> 对应当前版本：**v0.13.0**`（`docs/limits/cost-panel.md`） |
| dsh-open-design-mcp | `"version": "0.2.0"` | `definePluginVersion(PLUGIN_NAME, '0.2.0')`（:20） | `toBe('0.2.0')`（:35）+ README/limits 行断言 `toContain('v0.2.0')`（:41,:47，用例名同改） | `> 当前版本：**v0.2.0**` | `> 对应当前版本：**v0.2.0**`（`docs/limits/open-design-mcp.md`） |
| dsh-session-notification | `"version": "0.8.0"` | `definePluginVersion(PLUGIN_NAME, '0.8.0')`（:13） | `toBe('0.8.0')`（:27） | `> 当前版本：**v0.8.0**` | `> 对应当前版本：**v0.8.0**`（`docs/limits/session-notification.md`） |

第六位（根 `README.md` 卡头举例，仅 cost-panel 一位）：

- 改前 `README.md:134`：`` `名称（PluginName）v版本`（例：`费用面板（CostPanel）v0.11.0`），**折叠态即可见**。``
- 改后 `README.md:134`：`` `名称（PluginName）v版本`（例：`费用面板（CostPanel）v0.13.0`），**折叠态即可见**。``

附加同文件版本位（不在五处清单内，理由见 §8 CONCERNS 1/2）：

- `packages/dsh-session-notification/tests/package-assets.spec.ts:25-26`：`0.7.2` → `0.8.0`（该文件另有一处 `pkg.version` 断言，不改必红）
- `packages/dsh-session-notification/README.md:124`：配置片段首行注释 `— dsh-session-notification v0.8.0`（当前态示例，非沿革；与 open-in-editor README:134 同点位惯例）
- `packages/dsh-open-design-mcp/src/version.ts:19`：注释「与 `package.json` 的 0.2.0 锁步」（同文件内的当前态字面量）

旧值残留复核：三包五处及上述附加位**零旧值残留**；`docs/limits/cost-panel.md:62` 的「v0.8.1 起 / v0.11.0 起」、
`packages/dsh-session-notification/README.md:33,35` 的「v0.1.0 升级注意 / v0.2.0 → v0.3.0」属沿革，按任务要求未改写。
`grep -rn "0\.12\.0|0\.7\.2|v0\.11\.0"` 在 `README.md` 上零命中。

## 3. 机制表述 改前 / 改后逐句对照

### 3.1 `packages/dsh-cost-panel/README.md:8`（开头段落）

- 改前：`一条实例额度条，设置页本仓「Heaven 插件」Tab 里渲染实例列表，并向模型暴露两个只读工具：`
- 改后：`一条实例额度条，本包配置页（宿主按包配置槽 `plugins.bundle.config`）里渲染实例列表，并向模型暴露两个只读工具：`

### 3.2 `packages/dsh-cost-panel/README.md:77-80`（设置卡小节）

- 改前：
  - 标题：`### 设置卡（本仓「Heaven 插件」Tab）`
  - 首条：`- 注册在本仓自有 list 子槽 `heaven.plugins.settings.item`（聚合 Tab 条目由 shared 协商注册；\n  卡条目 `id` = `cost-panel`、`order` = 70）`
- 改后：
  - 标题：`### 设置卡（宿主按包配置槽）`
  - 首条：`- 经 shared 的按包配置槽注册器挂到宿主 `plugins.bundle.config`（槽 key 逐字取包名，卡序由宿主\n  决定，包内不写 order；配置按本包 profile 条目 id 取数）`

### 3.3 `packages/dsh-session-notification/README.md:6`（开头段落）

- 改前：`**只做声音**：…唯一宿主可见面是本仓聚合「Heaven 插件」页里的「声音提醒」卡（注册在本仓自有 list 子槽 `heaven.plugins.settings.item` 聚合 Tab 容器与官方 `ConfigurablePluginsTab` 同规格（无页头，类名只剩 `-tab-list` / `-tab-empty`）；Tab 标题与空态文案由 shared 经共享 NS `dsh-plugin-shared-settings-tab` 自持，消费包不再持有本地 `settingsTabLabel` / `settingsTabDesc` / `settingsTabEmpty` 三键。，由先到场的本仓插件注册的聚合 Tab 条目声明）。`（原文为两段旧叙述并置留下的病句）
- 改后：`**只做声音**：…唯一宿主可见面是本包配置页里的「声音提醒」卡（经 shared 的按包配置槽注册器挂到宿主 `plugins.bundle.config`，槽 key 逐字取包名，卡序由宿主决定，包内不写 order；配置按本包 profile 条目 id 取数）。`（病句随之消除：不存在第二段旧解释）

### 3.4 `packages/dsh-open-design-mcp/README.md`

- 本票**不再改**机制表述：该文件在任务 2.5 已改为按包槽口径（`:26-29` 已写「经 shared 的按包配置槽注册器挂到宿主 `plugins.bundle.config`（槽 key 逐字取包名，卡序由宿主决定，包内不写 order；配置仍按本包 profile 条目 id 取数）」，`:68` 已写「配置页」三段）。
  本票在该文件只改第 3 行版本位（diffstat 16 行中其余为 2.5 的既有未提交改动）。

### 3.5 根 `README.md` 卡头举例所在机制句

- 该句（`:133-134`）只规定「卡头元信息 = 展示名 + 版本号」与取词来源，**不含**「自有 list 子槽 / 聚合 Tab / order」
  任何叙述，因此按「同改」只落版本举例一位（v0.11.0 → v0.13.0），无机制文字可改。
- 同节的跨包机制句（`:111` 「迁移后本仓各消费包的设置卡渲染在**本仓聚合 Tab 容器**（「Heaven 插件」页）内」）
  对已迁移三包已不成立，但该段是覆盖 8 个包的跨包契约（5 包未迁移），整体重写属规则面，未在本票扩大（见 CONCERNS 4）。

### 3.6 `docs/limits/<短名>.md` 的「注册点」段落

- 只改第 3 行版本 blockquote（每文件 1 行 diff）；三处注册点叙述保持原样，理由与残余点位见 CONCERNS 3。

## 4. 验证读数

### 4.1 包级测试（恒跑全包）

| 包 | 命令 | Test Files | Tests | 与基线 |
| --- | --- | --- | --- | --- |
| dsh-cost-panel | `pnpm -C packages/dsh-cost-panel test` | 81 passed | **2040 passed** | 基线 81/2040，一致 |
| dsh-open-design-mcp | `pnpm -C packages/dsh-open-design-mcp test` | 24 passed | **296 passed** | 基线 24/296，一致 |
| dsh-session-notification | `pnpm -C packages/dsh-session-notification test` | 16 passed | **239 passed** | 基线 16/239，一致 |

其中版本断言用例：cost-panel `tests/version.spec.ts`（3 tests）、open-design-mcp `tests/version.spec.ts`（5 tests，
含 README 与 docs/limits 第 3 行 blockquote 两条）、session-notification `tests/version.spec.ts`（3 tests）+
`tests/package-assets.spec.ts`（4 tests，含 `package.json.version` 一条）均通过。
末次整包读数取自 2026-12-03 19:53（成本面板 19:53:05、open-design 19:53:12、session 19:53:15）。

### 4.2 typecheck

- `pnpm -C packages/dsh-cost-panel typecheck` → `tsc --noEmit` 退出码 0
- `pnpm -C packages/dsh-open-design-mcp typecheck` → 退出码 0
- `pnpm -C packages/dsh-session-notification typecheck` → 退出码 0

### 4.3 格式

- `pnpm exec oxfmt --check packages/dsh-cost-panel packages/dsh-open-design-mcp packages/dsh-session-notification`
  → `All matched files use the correct format.`（280 files）
- 根 `README.md` 与 `docs/limits/*.md` 不在根 `fmt`/`fmt:check` 的范围（脚本为 `oxfmt packages scripts`），
  故未对它们做格式化重排（过程见 CONCERNS 5）。

### 4.4 五处逐字复核命令与读数

```
grep -n '"version"' packages/<pkg>/package.json | head -1        → :3  0.13.0 / 0.2.0 / 0.8.0
grep -n "definePluginVersion(PLUGIN_NAME" packages/<pkg>/src/version.ts → :13 / :20 / :13  同上
grep -n "toBe('" packages/<pkg>/tests/version.spec.ts             → :27 / :35 / :27  同上
grep -n "当前版本" packages/<pkg>/README.md | head -1              → :3  > 当前版本：**v0.13.0 / v0.2.0 / v0.8.0**
grep -n "对应当前版本" docs/limits/{cost-panel,open-design-mcp,session-notification}.md → :3  同上
```

## 5. 改动文件与 diffstat

```
 README.md                                                          |  2 +-   （卡头举例 v0.11.0 → v0.13.0）
 docs/limits/cost-panel.md                                          |  2 +-   （:3 版本 blockquote）
 docs/limits/open-design-mcp.md                                     |  2 +-   （:3 版本 blockquote）
 docs/limits/session-notification.md                                |  2 +-   （:3 版本 blockquote）
 packages/dsh-cost-panel/README.md                                  | 10 ++++-----（:3 版本；:8/:77/:79-80 机制表述）
 packages/dsh-cost-panel/package.json                               |  2 +-   （:3 version）
 packages/dsh-cost-panel/src/version.ts                             |  2 +-   （:13 字面量）
 packages/dsh-cost-panel/tests/version.spec.ts                      |  2 +-   （:27 断言）
 packages/dsh-open-design-mcp/README.md                             | 16 +++++++++-------（本票只动 :3；其余为 2.5 既有改动）
 packages/dsh-open-design-mcp/package.json                          |  2 +-   （:3 version）
 packages/dsh-open-design-mcp/src/version.ts                        |  4 ++--（:19 注释 + :20 字面量）
 packages/dsh-open-design-mcp/tests/version.spec.ts                 | 10 +++++-----（字面量 1 处 + README/limits 断言各 2 处）
 packages/dsh-session-notification/README.md                        |  6 +++---（:3 版本；:6 机制表述；:124 配置片段注释）
 packages/dsh-session-notification/package.json                     |  2 +-   （:3 version）
 packages/dsh-session-notification/src/version.ts                   |  2 +-   （:13 字面量）
 packages/dsh-session-notification/tests/package-assets.spec.ts     |  4 ++--（:25-26 断言）
 packages/dsh-session-notification/tests/version.spec.ts            |  2 +-   （:27 断言）
 17 files changed, 37 insertions(+), 35 deletions(-)
```

另新增本回执：`.kiro/specs/20261203-config-migration-foundation/task-back/impl-3.2.md`。

## 6. 边界核对

| 禁改面 | 核对结论 |
| --- | --- |
| 三包业务代码（`src/client/**`、`src/routes/**` 等） | 未改；`git diff` 的这些文件均为并行代理的既有改动，本票无新增行 |
| 其他包（含 `packages/dsh-plugin-shared/README.md` 的既有未提交改动） | 未触碰；该文件保持原样（仍在 `git status` 的 M 列表） |
| `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`scripts/**` | 未改 |
| `tasks.md`、`.kiro/**`（除本回执） | 未改 |
| 提交 / 推送 | 未提交、未推送 |
| 未完成占位标记注释、测试的聚焦 / 跳过 / 待办标记 | 本票改动未引入（新增文本仅版本值与机制句） |
| 沿革性表述 | 未改写（README「vX.Y.Z 起 / vX.Y.Z 实测」、limits 的「v0.8.1 起 / v0.11.0 起」等原样） |
| 根级 `pnpm test` / `check:all` | 未跑（按要求避开并行代理改测试的窗口） |

## 7. RED 面（如实）

本票是**收口不是修缺陷**：改前版本断言与真值同值，用例本就是绿的。静态证据（HEAD 快照）：

- `git show HEAD:packages/dsh-cost-panel/package.json` → `0.12.0`；`git show HEAD:.../tests/version.spec.ts` → `toBe('0.12.0')`
- `git show HEAD:packages/dsh-open-design-mcp/package.json` → `0.1.0`；`…/tests/version.spec.ts` → `toBe('0.1.0')`（README/limits 断言同为 `v0.1.0`，与 HEAD 的第 3 行同值）
- `git show HEAD:packages/dsh-session-notification/package.json` → `0.7.2`；`…/tests/version.spec.ts` → `toBe('0.7.2')`；`…/tests/package-assets.spec.ts:26` → `toBe('0.7.2')`

即改前「断言字面量 = package.json 版本」，故必然绿；本票只把这一组同值整体抬到新档。没有为变绿而改判据。

## 8. CONCERNS

1. **第六个版本断言点**：`packages/dsh-session-notification/tests/package-assets.spec.ts:25-26` 硬编码 `0.7.2`
   并断言 `pkg.version`。它不在任务列的「五处」内，但 package.json 升位后不改必红，故一并同步为 `0.8.0`。
   该文件属测试，未触及业务逻辑；请评审确认这一处是否接受（或另行要求把该断言改为读 `PLUGIN_VERSION`）。
2. **配置片段首行注释**：`packages/dsh-session-notification/README.md:124` 的 `v0.7.2` 同步为 `v0.8.0`。它不是
   「起 / 实测」类沿革，是当前态示例（仓库既有惯例把 open-in-editor 的同类注释算作 lockstep 点位）。
   任务只列五处，这一位按「同文件不得留旧版本字面量」处理，请评审确认取舍。
3. **`docs/limits` 注册点段落未改**（范围决定，非遗漏）：AGENTS.md 规定 `docs/limits/**` 属规则面、须单独立项，
   且 `tasks.md` 4.5 已把「`docs/limits/<短名>.md` 的「注册点」段落仍写聚合 Tab 口径」登记为待裁定项
   （「改它属规则面…与 3.2 的版本点位同段编辑冲突，需用户裁定」）。本票因此只改三个文件的第 3 行版本
   blockquote。残余旧口径点位（供 4.5 接手）：
   - `docs/limits/cost-panel.md:11`（「设置卡的自有子槽」整行：`heaven.plugins.settings.item` / 聚合 Tab / `order` = 70，及右列「Tab 为空或整体消失」）
   - `docs/limits/cost-panel.md:53`（「前往设置」条目里的 `Settings →「内置插件」→「Heaven 插件」页签` 落点描述）
   - `docs/limits/open-design-mcp.md:25`（「设置卡占本仓自有子槽，席位 order 取自 shared 的 ORDER 表」）
   - `docs/limits/open-design-mcp.md:19`（「列宽由宿主聚合 Tab 决定」）
   - `docs/limits/session-notification.md:24`（「自有 list 子槽 `heaven.plugins.settings.item` 聚合 Tab 容器…」整行）
4. **根 `README.md:111` 跨包机制句**仍写「迁移后本仓各消费包的设置卡渲染在**本仓聚合 Tab 容器**（「Heaven 插件」页）内」，
   对已迁移三包已不成立。未改原因：该段是覆盖 8 个包的视觉契约（5 包未迁移，design 明确「其余五包的设置卡：不碰其文件」），
   需要按「三包按包槽 + 五包仍聚合」改写整段，属规则面且超出「卡头举例」一位，未在本票扩大。建议由 4.5 或后续
   规则项承接（否则该段对新装用户是错的落点描述）。
5. **oxfmt 范围**：根 `fmt` 只覆盖 `packages scripts`，不含根 `README.md` 与 `docs/limits/**`。我首次对这两类文件
   跑了 `oxfmt`，它重排了 `docs/limits/cost-panel.md`、`docs/limits/open-design-mcp.md` 的整张表与根 README 的
   表格对齐（各 14/5 行无关改动）。已 `git checkout --` 回退并只重贴版本行，最终这 4 个 md 各 1 行 diff。
   结论：这四个文件**不做**格式化，以免与并行代理及规则面改动冲突。
6. 并行代理在同 worktree 改测试：本票读数取自末次整包跑（19:53），三个包计数与基线逐字一致，未见串扰；
   若后续同包测试被并行改动，版本相关的三条 `tests/version.spec.ts` + `package-assets.spec.ts` 仍只咬版本字面量。

---

## Status Report

```
STATUS: COMPLETE
TASK: 3.2 三包版本号收口（含机制表述同步）
TASK_BRIEF: 三包版本号在五处（package.json / src/version.ts / tests/version.spec.ts / 包 README.md / docs/limits/<短名>.md）逐字相同；根 README 卡头举例跟 cost-panel 新版本；三包包说明与根 README 的「自有 list 子槽 / 聚合 Tab / order」旧叙述就地改到按包槽口径；docs/limits 只随版本点位同段改、注册点规则面留给 4.5；沿革表述不改写；未提交未推送。
FILES_CHANGED:
  M README.md
  M docs/limits/cost-panel.md
  M docs/limits/open-design-mcp.md
  M docs/limits/session-notification.md
  M packages/dsh-cost-panel/README.md
  M packages/dsh-cost-panel/package.json
  M packages/dsh-cost-panel/src/version.ts
  M packages/dsh-cost-panel/tests/version.spec.ts
  M packages/dsh-open-design-mcp/README.md
  M packages/dsh-open-design-mcp/package.json
  M packages/dsh-open-design-mcp/src/version.ts
  M packages/dsh-open-design-mcp/tests/version.spec.ts
  M packages/dsh-session-notification/README.md
  M packages/dsh-session-notification/package.json
  M packages/dsh-session-notification/src/version.ts
  M packages/dsh-session-notification/tests/package-assets.spec.ts
  M packages/dsh-session-notification/tests/version.spec.ts
  A .kiro/specs/20261203-config-migration-foundation/task-back/impl-3.2.md
REQUIREMENTS_CHECKED: 13.1（五处逐字相同 + 根 README 卡头举例一位与 cost-panel 新版本一致，另两包按不适用处理）, 13.2（版本与文档 lockstep 同步落地，沿革表述保留）
DESIGN_CHECKED: design「版本与文档（三包各一组）」的版本声明点位与五处/第六处口径；design:13「三包配置页落 plugins.bundle.config，key 取包名，页内不再出现卡序与聚合注册点」（机制表述改后与之一致）；design:38「其余五包的设置卡：不碰其文件，不改其注册点」
RED_PHASE_OUTPUT: 无（本票是收口不是修缺陷）。改前版本断言与真值同值故为绿：HEAD 三包 `tests/version.spec.ts` 字面量 0.12.0 / 0.1.0 / 0.7.2 与各包 HEAD `package.json` 版本逐字相同（session 另有 `package-assets.spec.ts:26` 的 0.7.2），open-design 的 README/limits blockquote 断言亦与 HEAD 第 3 行同值。
TESTS_RUN:
  pnpm -C packages/dsh-cost-panel test            → 81 files / 2040 tests passed
  pnpm -C packages/dsh-open-design-mcp test       → 24 files / 296 tests passed
  pnpm -C packages/dsh-session-notification test  → 16 files / 239 tests passed
  pnpm -C packages/dsh-cost-panel typecheck       → exit 0
  pnpm -C packages/dsh-open-design-mcp typecheck  → exit 0
  pnpm -C packages/dsh-session-notification typecheck → exit 0
  pnpm exec oxfmt --check packages/{三包}          → All matched files use the correct format (280 files)
  grep 复核五处 + 根 README 卡头举例              → 逐字相同（读数见 §2/§4.4）
CONCERNS: (1) session `tests/package-assets.spec.ts` 是第六个版本断言点，已同步 0.8.0； (2) session README:124 配置片段首行注释同步 v0.8.0（非沿革）； (3) docs/limits 三处「注册点」旧口径按 AGENTS.md 规则面 + tasks 4.5 待裁定保持原样（残余点位已列清单）； (4) 根 README:111 跨包机制句仍是聚合 Tab 口径，需规则项整体重写； (5) 根 README 与 docs/limits 不在 fmt 范围，首次误跑 oxfmt 的表格重排已回退，最终各 1 行 diff； (6) 并行代理同 worktree 改测试，读数与基线一致。
EVIDENCE: §2 五处逐字表；§4 测试/typecheck/格式读数；§5 diffstat（17 files, +37/−35）；§8 残余点位 file:line 清单；`git status` 确认未提交。
```
