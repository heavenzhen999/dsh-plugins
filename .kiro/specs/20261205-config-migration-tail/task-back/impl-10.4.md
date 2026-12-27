---
STATUS: DONE
TASK: 10.4
RC: 0
EVIDENCE: task-back/logs/impl-10.4-baseline.log; task-back/logs/impl-10.4-verify.log; task-back/logs/impl-10.4-test-version-specs.log; task-back/logs/impl-10.4-test.log; task-back/logs/impl-10.4-typecheck.log; task-back/logs/impl-10.4-check-repo.log; task-back/logs/impl-10.4-fmt-lint.log
---

# 回执：10.4 四个取值包版本 lockstep

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| 四包 `package.json` | session-notification 0.8.0 → **0.9.0**；git-worktree 0.15.0 → **0.15.1**；open-in-editor 0.13.0 → **0.13.1**；open-design-mcp 0.2.0 → **0.2.1** |
| 四包 `src/version.ts` | 常量字面量同步；open-design-mcp 另含注释「与 `package.json` 的 0.2.0 锁步」同步为 0.2.1 |
| 四包 `tests/version.spec.ts` | 版本回归断言同步；open-design-mcp 的 README / limits 第 3 行 blockquote 断言（测试名 + `toContain`）同步 |
| `dsh-session-notification/tests/package-assets.spec.ts` | 用例名 `package.json.version = 0.8.0` 与硬断言 `toBe('0.8.0')` 同步为 0.9.0 |
| 四包 `README.md` | 第 3 行版本行同步；session / git-worktree / open-in-editor 的配置片段首行注释版本同步；session 第 141 行卡壳描述句按按包槽口径就地改写 |
| `docs/limits/session-notification.md` | 第 3 行版本同步；第 24 行聚合子槽行改写为按包槽口径；第 29 行「官方设置卡样式模块」依赖行删除（本包已不镜像 `PluginCard` 卡壳、不依赖 `SettingsCardShell`） |
| `docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md`、`docs/limits/open-design-mcp.md` | 第 3 行版本同步 |
| 四份 `docs/limits/<包>.md` | `oxfmt` 规整表列对齐（三份在开工 HEAD 即未格式化，见「疑点」第 3 条） |

只动上述 21 个仓库文件与 `task-back/**` 回执/日志；未改 `tasks.md`，未 `git add` / `git commit`，未碰其它包源码逻辑。

## 旧版本号命中判定表（改版前 `grep -rn`，原始输出见 `impl-10.4-baseline.log`）

判定口径：**lockstep 位** = 表达「当前版本」、必须与 `package.json.version` 逐字相同；**沿革位** = 「vX.Y.Z 起 / 已下线」等历史陈述；**展示位** = 文档里举例用的其它包版本。

### dsh-session-notification（旧 0.8.0）

| 命中 | 内容摘要 | 判定 | 处置 |
| --- | --- | --- | --- |
| `package.json:3` | `"version": "0.8.0"` | lockstep 位（唯一真源） | 改 0.9.0 |
| `src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.8.0')` | lockstep 位 | 改 0.9.0 |
| `tests/version.spec.ts:27` | `toBe('0.8.0')` | lockstep 断言位 | 改 0.9.0 |
| `tests/package-assets.spec.ts:25-26` | 用例名 + `toBe('0.8.0')` | lockstep 硬断言位（票面点名） | 改 0.9.0 |
| `README.md:3` | `当前版本：**v0.8.0**` | lockstep 位 | 改 v0.9.0 |
| `README.md:124` | 配置片段首行注释 `dsh-session-notification v0.8.0` | lockstep 位（当前版本配置示例） | 改 v0.9.0 |
| `docs/limits/session-notification.md:3` | `对应当前版本：**v0.8.0**` | lockstep 位 | 改 v0.9.0 |

同文件中的 `v0.4.0 起`、`v0.2.0` 等属沿革位，未命中 0.8.0，保持原样。

### dsh-git-worktree（旧 0.15.0）

| 命中 | 内容摘要 | 判定 | 处置 |
| --- | --- | --- | --- |
| `package.json:3` | `"version": "0.15.0"` | lockstep 位 | 改 0.15.1 |
| `src/version.ts:13` | 常量字面量 | lockstep 位 | 改 0.15.1 |
| `tests/version.spec.ts:27` | `toBe('0.15.0')` | lockstep 断言位 | 改 0.15.1 |
| `README.md:3` | 当前版本行 | lockstep 位 | 改 v0.15.1 |
| `README.md:200` | profile patch 配置片段首行注释 `dsh-git-worktree v0.15.0` | lockstep 位（当前版本配置示例，与 open-in-editor 同类点位） | 改 v0.15.1 |
| `docs/limits/git-worktree.md:3` | 当前版本行 | lockstep 位 | 改 v0.15.1 |

### dsh-open-in-editor（旧 0.13.0）

| 命中 | 内容摘要 | 判定 | 处置 |
| --- | --- | --- | --- |
| `package.json:3` | `"version": "0.13.0"` | lockstep 位 | 改 0.13.1 |
| `src/version.ts:13` | 常量字面量 | lockstep 位 | 改 0.13.1 |
| `tests/version.spec.ts:27` | `toBe('0.13.0')` | lockstep 断言位 | 改 0.13.1 |
| `README.md:3` | 当前版本行 | lockstep 位 | 改 v0.13.1 |
| `README.md:122` | 配置片段首行注释 `dsh-open-in-editor v0.13.0` | lockstep 位（当前版本配置示例） | 改 v0.13.1 |
| `docs/limits/open-in-editor.md:3` | 当前版本行 | lockstep 位 | 改 v0.13.1 |
| `README.md:134`（仓根） | 卡头命名举例 `费用面板（CostPanel）v0.13.0` | **展示位**：例子用的是 `dsh-cost-panel` 的版本，不是本包版本 | 不改（期间并发任务已把举例改为 `v0.14.0`，非本票改动） |

### dsh-open-design-mcp（旧 0.2.0）

| 命中 | 内容摘要 | 判定 | 处置 |
| --- | --- | --- | --- |
| `package.json:3` | `"version": "0.2.0"` | lockstep 位 | 改 0.2.1 |
| `src/version.ts:19` | 注释「与 `package.json` 的 0.2.0 锁步」 | lockstep 位（注释随值） | 改 0.2.1 |
| `src/version.ts:20` | 常量字面量 | lockstep 位 | 改 0.2.1 |
| `tests/version.spec.ts:35` | 版本回归断言 | lockstep 断言位 | 改 0.2.1 |
| `tests/version.spec.ts:38,41` | README 第 3 行 blockquote 断言（测试名 + `toContain`） | lockstep 断言位（同一点位加强断言） | 改 v0.2.1 |
| `tests/version.spec.ts:44,47` | limits 第 3 行 blockquote 断言（测试名 + `toContain`） | lockstep 断言位（同一点位加强断言） | 改 v0.2.1 |
| `README.md:3` | 当前版本行 | lockstep 位 | 改 v0.2.1 |
| `docs/limits/open-design-mcp.md:3` | 当前版本行 | lockstep 位 | 改 v0.2.1 |

## 五处版本读数（最终，`impl-10.4-verify.log`）

| 包 | `package.json` | `src/version.ts` | `tests/version.spec.ts` | `README.md` | `docs/limits/<包>.md` |
| --- | --- | --- | --- | --- | --- |
| dsh-session-notification | `0.9.0`（:3） | `0.9.0`（:13） | `0.9.0`（:27） | `v0.9.0`（:3；另有 :124 配置注释） | `v0.9.0`（:3） |
| dsh-git-worktree | `0.15.1`（:3） | `0.15.1`（:13） | `0.15.1`（:27） | `v0.15.1`（:3；另有 :200 配置注释） | `v0.15.1`（:3） |
| dsh-open-in-editor | `0.13.1`（:3） | `0.13.1`（:13） | `0.13.1`（:27） | `v0.13.1`（:3；另有 :122 配置注释） | `v0.13.1`（:3） |
| dsh-open-design-mcp | `0.2.1`（:3） | `0.2.1`（:20，注释 :19 同步） | `0.2.1`（:35；README / limits 断言 :38-47） | `v0.2.1`（:3） | `v0.2.1`（:3） |

旧版本号残留复查：四包目录 + 对应 limits 文档（排除 `lib/`、`dist/`）对旧值 **0 命中**；仓根 `README.md` 的 `0.13.0` 为展示位，见上表，且已由并发任务改为 `0.14.0`。

## `package-assets.spec.ts` 改动

- `it('package.json.version = 0.8.0')` → `it('package.json.version = 0.9.0')`
- `expect(pkg.version).toBe('0.8.0')` → `expect(pkg.version).toBe('0.9.0')`
- 单跑 `vitest run tests/package-assets.spec.ts`：4 tests passed，RC=0（`impl-10.4-test-version-specs.log`）。

## 文档改写摘要

- `packages/dsh-session-notification/README.md:141`：原「跨包设置卡契约」句（卡头由共享 `SettingsCardShell` 与 `pluginDisplayName` 给出、指向根 README 契约）改为「配置页契约」句：配置页经宿主按包配置槽 `plugins.bundle.config` 注册（槽 key 逐字取包名），卡头（展示名 + 版本号）与底部保存行由宿主配置页承担，包内不自渲染。删去了已不存在的共享聚合符号引用。
- `docs/limits/session-notification.md:24`：原「自有 list 子槽 `heaven.plugins.settings.item` 聚合 Tab 容器」整段改为宿主按包配置槽口径：槽 key 逐字取包名、与 settings 命名空间不同名、映射只在 shared `registerBundleConfigPage` 内；失效后果改为「宿主无该槽或槽被裁剪 → 卡不出现；namespace 写错 → 卡静默不渲染」。
- `docs/limits/session-notification.md:29`：删除「官方设置卡样式模块（`PluginCard.module.css` + 共享 chrome 类 + `SettingsCardShell`）」整行——迁移后本包不再镜像官方卡壳、不再依赖该共享符号，该行不再是「依赖的非公开契约」。
- git-worktree / open-in-editor / open-design-mcp 的 README 与 limits 在开工时已是按包槽口径，仅同步版本；四份 limits 另做 `oxfmt` 表列对齐。

## 命令读数

| 命令 | RC | 读数 / 日志 |
| --- | --- | --- |
| 四包 `vitest run tests/version.spec.ts` | **0** | session 3、git 3、editor 3、design 5 tests；`impl-10.4-test-version-specs.log` |
| `vitest run tests/package-assets.spec.ts`（session） | **0** | 4 tests passed；同上日志 |
| `pnpm -C packages/<pkg> test` ×4 | **0** | 18/261、40/913、32/645、25/323 —— 与票面基线逐项一致；`impl-10.4-test.log` |
| `pnpm -C packages/<pkg> typecheck` ×4 | **0** | 四包均 `tsc --noEmit` 通过；`impl-10.4-typecheck.log` |
| `pnpm check:repo` | **1（外部）** | 3 处命中全部落在其它任务文件：`packages/dsh-figma-mcp/src/shared/config.ts`（R-1-CM-RT-14）、`packages/dsh-plugin-shared/README.md`（R-2-CM-SHARE-4 ×2）。本票四包与文档无命中；`impl-10.4-check-repo.log` |
| `oxfmt --check <21 个改动文件>` | **0** | `impl-10.4-fmt-lint.log` |
| `oxlint --config .oxlintrc.json --deny-warnings <21 个改动文件>` | **0** | 同上日志 |
| 旧子槽名 / 已删符号 `grep -c` ×8 | **全 0** | 四包 README 与四份 limits 均为 0；`impl-10.4-verify.log` |

## 边界与疑点

1. **工作树是多任务共享的，HEAD 在本票执行期间前移**：期间出现过 `b84ecfff Merge worktree/auto-ac14e97b: 三包配置页迁到宿主按包槽`，并伴随其它任务（10.3、11.1 等）未提交改动。四包全量 test / typecheck 的读数反映的是「当前合并树 + 本票改动」的组合状态，计数与票面基线逐项相同。
2. **`check:repo` 现为 RC=1，但不在本票改动面**：3 处命中均为其它任务的在途文件（figma-mcp 的版本常量出口、shared README 的导出使用方清单）。本票重复运行仍是这 3 处，无新增命中；因边界禁止改其它包，未处理。若评审要求本次必须 `check:repo` RC=0，需先等 10.3 / 11.1 收口后重跑。
3. **四份 limits 文档做了 `oxfmt` 规整（表列对齐，非文案改动）**：开工时 `oxfmt --check` 报 session / git-worktree / open-in-editor / open-design-mcp 四份未格式化；提取当前 HEAD 副本复核，其中 git-worktree / open-in-editor / open-design-mcp 三份在 HEAD 上即 `RC=1`（属既有状态），session 一份是本票改写表格行后列宽变化。为满足「改动文件 `oxfmt --check` RC=0」，对四份统一 `oxfmt`；差异为表格补空格对齐，不影响任何措辞与事实。
4. **仓根 `README.md:134` 未改**：该处的 `v0.13.0` 是卡头命名举例（`费用面板（CostPanel）`），判定为展示位而非本包 lockstep；期间并发任务已把它改成 `v0.14.0`，与本票无关。根 README 的按包槽口径改由 10.5 承接。
5. **open-design-mcp 的 `tests/version.spec.ts` 比其它三包多两条咬合断言**（README / limits 第 3 行 blockquote），本票同步更新为 0.2.1，未改断言结构。

## 追加（2026-12-05，裁定三）：limits 文本口径修补记在本票名下

- 位置：`docs/limits/open-design-mcp.md` 的「已知功能缺口 → 设置页列宽与卡体高度未实测」与「共存与冲突结论 → 与本仓其余插件无争用」两段。
- 动作：两处的聚合口径（「宿主『Heaven 插件』Tab」决定列宽、「本仓自有子槽 + shared ORDER 表」占席位）就地改写为宿主按包配置槽 `plugins.bundle.config` 口径——槽 key 逐字取包名、卡渲染在包描述与行列表之间、包内不占本仓其它席位；不追加补丁段、不留新旧两版。
- 归属：按 lead 裁定记录在本票（本票文档面本就含本包 limits），不另立规则面票；上表「变更摘要」未列这两段，以此节为准。
- 证据：同一次提交内 `docs/limits/open-design-mcp.md` 的 diff。
