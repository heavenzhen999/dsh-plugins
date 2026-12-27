---
STATUS: DONE
TASK: 10.3
RC: 0
EVIDENCE: task-back/logs/impl-10.3-baseline-grep.log; task-back/logs/impl-10.3-version-spec.log; task-back/logs/impl-10.3-test.log; task-back/logs/impl-10.3-typecheck.log; task-back/logs/impl-10.3-verify.log; task-back/logs/impl-10.3-doc-diff.log; task-back/logs/impl-10.3-fmt-lint.log; task-back/logs/impl-10.3-check-repo.log
NOTE: 票面命令（两包 test / version.spec / typecheck / fmt / lint）全部 RC=0；`pnpm check:repo` 为 **RC=1（1 处）**，命中 `R-1-CM-RT-14` 于 `packages/dsh-figma-mcp/src/shared/config.ts`。根因与处置见「边界与疑点」第 1 条——该命中是本票升版的连带误报，清绿需跨票（规则面）裁决，票面文件面内无法消除。
---

# 回执：10.3 dsh-cost-panel 与 dsh-figma-mcp 版本 lockstep

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-cost-panel/package.json` | 版本 `0.13.0` → `0.14.0` |
| `packages/dsh-cost-panel/src/version.ts` | `definePluginVersion(PLUGIN_NAME, '0.14.0')` |
| `packages/dsh-cost-panel/tests/version.spec.ts` | 版本字面量回归断言 → `0.14.0` |
| `packages/dsh-cost-panel/README.md` | 版本 blockquote → `v0.14.0`（其余按包槽口径早已是目标形态，未改） |
| `docs/limits/cost-panel.md` | 版本 blockquote → `v0.14.0`；依赖表「设置卡的自有子槽」行改写为宿主按包配置槽；「前往设置」条目第二段改写为按包槽口径（详见「文档改写摘要」） |
| `packages/dsh-figma-mcp/package.json` | 版本 `0.5.0` → `0.6.0` |
| `packages/dsh-figma-mcp/src/version.ts` | 字面量 → `0.6.0`；同文件锁步行注释「与 `package.json` 的 0.5.0 锁步」→ `0.6.0` |
| `packages/dsh-figma-mcp/tests/version.spec.ts` | 版本字面量回归断言 → `0.6.0` |
| `packages/dsh-figma-mcp/README.md` | 版本 blockquote → `v0.6.0`；settings.yaml 示例首行注释 → `v0.6.0` |
| `docs/limits/figma-mcp.md` | 版本 blockquote → `v0.6.0` |
| `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts` | 运行期上报 `CLIENT_INFO.version` → `'0.6.0'` |
| `README.md`（根） | 费用面板卡头举例（展示位）`v0.13.0` → `v0.14.0` |
| `task-back/logs/impl-10.3-*.log` | 本票命令原始输出（只在 `logs/` 下，不入库） |

只动上表 12 个仓库文件与 `task-back/**`；未改两包其它源码逻辑，未改 `tasks.md`，未 `git add` / `git commit`，未碰其它包。

## 旧版本号命中判定表（改版前）

命令：`grep -rn '<旧版本号>' packages/<包> docs/limits/<包>.md README.md --exclude-dir=node_modules --exclude-dir=lib --exclude-dir=dist`（全量原始输出见 `impl-10.3-baseline-grep.log`）。

### dsh-cost-panel · `0.13.0`（6 处）

| # | 位置 | 内容 | 判定 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-cost-panel/package.json:3` | `"version": "0.13.0"` | lockstep 位 → 改 `0.14.0` |
| 2 | `packages/dsh-cost-panel/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.13.0')` | lockstep 位 → 改 `0.14.0` |
| 3 | `packages/dsh-cost-panel/tests/version.spec.ts:27` | `expect(...).toBe('0.13.0')` | lockstep 位（断言）→ 改 `0.14.0` |
| 4 | `packages/dsh-cost-panel/README.md:3` | `> 当前版本：**v0.13.0**` | lockstep 位 → 改 `v0.14.0` |
| 5 | `docs/limits/cost-panel.md:3` | `> 对应当前版本：**v0.13.0**` | lockstep 位 → 改 `v0.14.0` |
| 6 | `README.md:134` | 卡头举例 `费用面板（CostPanel）v0.13.0` | 展示位（票面点名同步）→ 改 `v0.14.0`；本条不属「vX.Y.Z 起 / 实测」沿革位 |

本包 `0.13.0` 无沿革位命中。

### dsh-figma-mcp · `0.5.0`（8 处）

| # | 位置 | 内容 | 判定 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-figma-mcp/package.json:3` | `"version": "0.5.0"` | lockstep 位 → 改 `0.6.0` |
| 2 | `packages/dsh-figma-mcp/src/version.ts:19` | 注释「与 `package.json` 的 0.5.0 锁步」 | lockstep 位（锁步注释，留着即旧字面量残留）→ 改 `0.6.0` |
| 3 | `packages/dsh-figma-mcp/src/version.ts:20` | `definePluginVersion(PLUGIN_NAME, '0.5.0')` | lockstep 位 → 改 `0.6.0` |
| 4 | `packages/dsh-figma-mcp/tests/version.spec.ts:30` | `expect(...).toBe('0.5.0')` | lockstep 位（断言）→ 改 `0.6.0` |
| 5 | `packages/dsh-figma-mcp/README.md:3` | `> 当前版本：**v0.5.0**` | lockstep 位 → 改 `v0.6.0` |
| 6 | `packages/dsh-figma-mcp/README.md:167` | `# dsh-figma-mcp v0.5.0 · settings.yaml（手改等效于在卡上保存）` | 展示位（示例首行注释写的是本包当前版本）→ 改 `v0.6.0`；不属沿革位 |
| 7 | `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` | `CLIENT_INFO = { name: 'dsh-figma-mcp', version: '0.5.0' }` | 运行期上报位（票面第 3 条）→ 改 `0.6.0` |
| 8 | `docs/limits/figma-mcp.md:3` | `> 对应当前版本：**v0.5.0**` | lockstep 位 → 改 `v0.6.0` |

本包 `0.5.0` 无沿革位命中。**注意**：`docs/limits/figma-mcp.md:11,24`、`packages/dsh-figma-mcp/README.md:18`、`src/shared/config.ts:69` 的 `0.6.0` 指上游 `@figwright/mcp@0.6.0` / Figma 端 dev 插件版本，不是本包版本，改版前后均未改动（见 `impl-10.3-verify.log` §5）。

## 五处版本读数（改版后）

| 包 | package.json | src/version.ts | tests/version.spec.ts | 包 README | docs/limits |
| --- | --- | --- | --- | --- | --- |
| dsh-cost-panel | `0.14.0` ×1 | `0.14.0` ×1 | `0.14.0` ×1 | `v0.14.0` ×1 | `v0.14.0` ×1 |
| dsh-figma-mcp | `0.6.0` ×1 | `0.6.0` ×1 | `0.6.0` ×1 | `v0.6.0` ×2（blockquote + settings.yaml 示例注释） | `v0.6.0` ×1 |

旧字面量残留：`0.13.0` 在 cost-panel 面 0 命中、`0.5.0` 在 figma 面 0 命中（`impl-10.3-verify.log` §3）。

## `CLIENT_INFO.version` 读数

`packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72`：

```ts
const CLIENT_INFO = { name: 'dsh-figma-mcp', version: '0.6.0' }
```

与 `package.json` 的 `version` 一致。该常量只在握手 `clientInfo` 里使用（同文件 `:328`），全仓 `tests/**` 无 `CLIENT_INFO` 断言，故无测试需同步。

## 文档改写摘要

`docs/limits/cost-panel.md`（其余三份只改版本行，未发现聚合口径残留）：

1. 依赖表行「设置卡的自有子槽」→「宿主按包配置槽」：新行为「卡经 shared `registerBundleConfigPage` 注册到官方 keyed 槽 `plugins.bundle.config`；槽 key 逐字等于包名 `@heavenzhen999/dsh-cost-panel`，取数用配置命名空间 NS（profile 条目 id `heavenzhen999-dsh-cost-panel`，同时作注册项 `locale`）；注册项不带 `order`，卡序与落位由宿主决定」。失效后果同步改写为：宿主不声明该槽或槽 key 不符 → 静默不出现；同 key 二次注册 → 宿主抛错（shared 注册器按 `ctx` 去重）；`configForms` 缺席 → 按字段默认值成页并给范围说明。原「聚合 Tab 条目 / 子槽 / `order` = 70 / shared 共享 NS」叙述整体删除。
2. 「前往设置」条目第二段改写：删除「该详情页不含实例列表」「宿主席位 Settings →「内置插件」→「Heaven 插件」页签」「还需再走一遍」等旧聚合席位叙述，按实现口径改为——按钮经 `pluginNavigation.openBundle(packageName)` 导航到本包详情页，配置卡由宿主渲染在该页简介与行列表之间，故从该入口进来即能看到实例列表；仍保留的缺口是「只导航、不打开设置面板本身」。条目标题、`pluginNavigation` 服务缺席时的 no-op 行为、`openSettingsSurface` 单点、D5/D6/D7/D10 用例引用均保持原文。
3. 改写后四份文档内 `heaven.plugins.settings.item` / `settings.plugins.tab` / `SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` / `dsh-plugin-shared-settings-tab` **各 0**；`聚合` / `Heaven 插件` 也各 0（`impl-10.3-verify.log` §4）。原文见 `impl-10.3-doc-diff.log`。

## 命令读数（原始输出见 `logs/impl-10.3-*.log`）

| 命令 | 读数 |
| --- | --- |
| `vitest run tests/version.spec.ts`（cost-panel） | RC=0；Test Files 1 passed，Tests 3 passed |
| `vitest run tests/version.spec.ts`（figma） | RC=0；Test Files 1 passed，Tests 3 passed |
| `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` | RC=0；Test Files 83 passed (83)，Tests 2069 passed (2069)（= 票面基线） |
| `pnpm -C packages/dsh-figma-mcp exec vitest run --maxWorkers=1` | RC=0；Test Files 20 passed (20)，Tests 487 passed (487)（= 票面基线） |
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| `pnpm -C packages/dsh-figma-mcp typecheck` | RC=0 |
| `pnpm check:repo` | **RC=1，1 处**：`packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出`（见下节） |
| `oxfmt --check <7 个改动 ts/json>` | RC=0（Markdown 不在 oxfmt 面） |
| `oxlint --deny-warnings <5 个改动 ts>` | RC=0；0 warnings / 0 errors |

## 边界与疑点

### 1. `check:repo` 的唯一命中：RT-14 误报（需跨票裁决）

- **命中**：`packages/dsh-figma-mcp/src/shared/config.ts:69` 的 `export const BRIDGE_VERSION = '0.6.0'`。这是**上游桥 `@figwright/mcp` 的版本**（注释与 `BRIDGE_PLUGIN_RELEASE_URL` 都指向 figwright 的 0.6.0，`tests/behaviors/bridge-client.spec.ts:210` 也断言该上游版本），不是本包插件版本常量。
- **根因**：`scripts/check-repo.mjs` 的 `checkVersionConstantHome()`（`RT-14`）判据是「`src/version.ts` 之外任意文件导出了与 `package.json.version` **字面量相同**的常量」。本票把包版本升到 `0.6.0` 后与上游版本常量数值相同，于是被该字面量判据命中；改版前包版本 `0.5.0` ≠ `0.6.0`，不命中，10.2 收口时 `check:repo` 是 RC=0。
- **为什么票面文件面内消不掉**：
  - `BRIDGE_VERSION` 必须留在 `src/shared/config.ts`——`tests/behaviors/config.spec.ts:132` 明确断言「`BRIDGE_VERSION` 必须留在 shared/config.ts」，把它移入 `src/version.ts` 会与该设计断言冲突，且要连带改卡面/文档注释，超出本票「不改其它源码逻辑」的边界。
  - 改成非字面量形态（模板串、字符串拼接、从 URL 切片派生等）都能绕过该正则，但那属于糊过判据，不采纳。
  - 收窄 `check-repo.mjs` 的判据属**规则面**改动；`AGENTS.md` 规定规则面改动单独立项（一次 spec、一次提交），不能混进本版本发布票。
- **建议处置（按推荐排序）**：
  1. **规则面单独 spec**：把 RT-14 判据收窄为「插件版本常量」（以 `definePluginVersion` 产出、或常量名即插件版本常量为判据），显式排除依赖/上游版本常量；本票保持 `RC=1` 记录并在该规则票清绿后复跑。
  2. 由主控授权把 `BRIDGE_VERSION` 的声明改为从 `BRIDGE_PLUGIN_RELEASE_URL` 派生（同一字面量只留 URL），并同步 `config.spec.ts` 的导出面断言——能立即清绿，但本质是迎合判据，且把「版本真源」改成 URL 派生，不推荐。
  3. 由主控授权把 `BRIDGE_VERSION` 移入 `src/version.ts`——与上面的设计断言冲突，需同步改测试与模块注释，改动面比本票大。
- 截至本回执，工作树内该命中未修，`impl-10.3-check-repo.log` 保留原始 RC=1 输出；**评审请勿把它当作本票实现缺陷，它是版本号数值撞车引出的判据误报**。

### 2. 并行任务共用同一 worktree

本会话观察到同一 worktree 内有其它票（10.4 及其它包）的未提交改动在并行写入；本票只统计/改动了上表 12 个文件，未与并行改动交叉，但集成时请以文件面而非工作树整体 diff 判定归属。

### 3. 数值撞车的文档可读性

本包升到 `0.6.0` 后，`docs/limits/figma-mcp.md` 与 README 内同时存在「本包 v0.6.0」与「上游 `@figwright/mcp@0.6.0` / Figma 端插件 v0.6.0」，二者数值相同但语义不同；本票未改动上游相关表述，后续升级核对时勿把两者当同一版本。

### 4. README.md:167 的判定口径

该项写的是 settings.yaml 示例首行注释里的本包版本，按「展示位」同步。若评审认为它属沿革位（示例保留旧版本以示意历史格式），可单行回退，不影响其它点位。

## 未做的事

- 未 `git add` / `git commit`；未改 `tasks.md`；未碰 `scripts/**`、`docs/standards/**` 与其它包文件。
- 未运行全量 `pnpm check:all`（票面只要求 `check:repo` 单项；该单项当前 1 处误报，见上）。
