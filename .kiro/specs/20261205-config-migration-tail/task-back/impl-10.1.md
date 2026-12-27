---
STATUS: DONE
TASK: 10.1
RC: 0
EVIDENCE: task-back/logs/impl-10.1-baseline-grep.log, task-back/logs/impl-10.1-baseline-test.log, task-back/logs/impl-10.1-verify.log, task-back/logs/impl-10.1-test.log, task-back/logs/impl-10.1-typecheck.log, task-back/logs/impl-10.1-fmt-lint.log, task-back/logs/impl-10.1-check-repo.log, task-back/logs/impl-10.1-rework-rerun.log
---

## 变更摘要

两包按票面升版并把文档聚合口径就地改写为按包槽口径；未改任何源码逻辑。

**版本点位（两包各五处）**

- `dsh-ui-plus` 0.5.0 → 0.6.0：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`（版本 blockquote）、`docs/limits/ui-plus.md`（版本 blockquote）。
- `dsh-prompt-hub` 0.1.0 → 0.2.0：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`（版本 blockquote）、`docs/limits/prompt-hub.md`（版本 blockquote）。
- 根 `README.md` 无两包版本展示位，未改。

**文档改写（就地改写，不追加补丁段）**

- `packages/dsh-ui-plus/README.md`
  - 顶部能力段：聚合 Tab 子槽描述（旧子槽名、`ConfigurablePluginsTab`、共享 NS 三键）整段替换为按包配置槽口径——`plugins.bundle.config`，槽 key = 包名 `@heavenzhen999/dsh-ui-plus`，取数用配置命名空间 `heavenzhen999-dsh-ui-plus`（= profile 条目 id），渲染在包详情页描述与行列表之间，卡序与落位由宿主决定；卡体走 shared 卡面与字段行，缺 `configForms` 时按字段默认值成页。
  - 配置节入口句：`设置 → 插件 →「Heaven 插件」Tab →「UI Plus」卡` 改为 `设置 → 插件 → dsh-ui-plus 包详情页 → 配置卡`，并写明槽 key 与命名空间的对应关系；命名空间句的「卡条目 `locale`」改为「注册项 `locale`」（与 `registerBundleConfigPage` 的实际注册项一致）。
- `docs/limits/ui-plus.md`
  - 依赖表有一行整行替换：原「官方设置卡样式模块 / 共享 chrome 类（`SettingsCardShell` + 聚合 Tab 容器类）」改为「宿主整包配置槽与表单面」（`plugins.bundle.config` + `SettingsForm` / `SettingsFormModel` / `SettingsFormShell` + 共享字段行 `SettingsFieldRow`），失效后果按新形态重写。
  - 共存结论：`同一个聚合 Tab「Heaven 插件」内共存 / 先到者得` 改为各包在**包详情页**出配置卡、互不共享容器、卡序由宿主决定。
  - 样式契约消费面：`SettingsCardShell` 与已不存在的 `ui-plus-settings-card.module.css` 登记句删除，改为「零自绘卡壳与自持配置页样式，字段行沿用共享 `SettingsFieldRow`，卡面包装由 `PluginConfigPage` 提供」。
- `packages/dsh-prompt-hub/README.md`
  - 版本 blockquote 更新为 v0.2.0（去掉不再成立的「（骨架期）」状态标注；功能节内的「骨架期（v0.1.0）」属沿革，保持原样）。
  - 功能节的设置卡条目改为「注册进宿主按包配置槽（`plugins.bundle.config`，槽 key = 包名；配置命名空间 = profile 条目 id），保存走宿主表单底部操作行」。
- `docs/limits/prompt-hub.md`
  - 依赖表「设置区席位」行：`registerPluginsSettingsCard` + 聚合 Tab 改为 `plugins.bundle.config`（槽 key = 包名，经 shared `registerBundleConfigPage` 注册；配置命名空间 = profile 条目 id），失效后果按新席位口径重写。

改写后四份文档内旧子槽名（`heaven.plugins.settings.item` / `settings.plugins.tab`）与已删聚合符号（`SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab`）合计 `grep -c` 各 0；「聚合 / Heaven 插件 / settingsTab / ConfigurablePluginsTab / dsh-plugin-shared-tab」在四份文档同样 0 命中（见 `impl-10.1-verify.log` §4/§5）。

## 旧版本号命中判定表（改版前，含根 README）

命令：`grep -rn '<旧版本号>' packages/<包> docs/limits/<包>.md README.md`（限源码/文档面，排除 `node_modules` / `lib` / `dist`；全量原始输出见 `impl-10.1-baseline-grep.log`）。

### ui-plus · `0.5.0`（6 处）

| # | 位置 | 内容 | 判定 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-ui-plus/package.json:3` | `"version": "0.5.0"` | lockstep 位 → 改 0.6.0 |
| 2 | `packages/dsh-ui-plus/src/version.ts:14` | `definePluginVersion(PLUGIN_NAME, '0.5.0')` | lockstep 位 → 改 0.6.0 |
| 3 | `packages/dsh-ui-plus/tests/version.spec.ts:27` | `expect(...).toBe('0.5.0')` | lockstep 位 → 改 0.6.0 |
| 4 | `packages/dsh-ui-plus/README.md:3` | `> 当前版本：**v0.5.0**` | lockstep 位 → 改 v0.6.0 |
| 5 | `packages/dsh-ui-plus/README.md:98` | `「v0.4.0 的两个布尔徽章开关已于 v0.5.0 下线」` | 沿革位（「vX.Y.Z 起/于」类）→ 保持原样 |
| 6 | `docs/limits/ui-plus.md:3` | `> 对应当前版本：**v0.5.0**` | lockstep 位 → 改 v0.6.0 |

### prompt-hub · `0.1.0`（6 处）

| # | 位置 | 内容 | 判定 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-prompt-hub/package.json:3` | `"version": "0.1.0"` | lockstep 位 → 改 0.2.0 |
| 2 | `packages/dsh-prompt-hub/src/version.ts:18` | `definePluginVersion(PLUGIN_NAME, '0.1.0')` | lockstep 位 → 改 0.2.0 |
| 3 | `packages/dsh-prompt-hub/tests/version.spec.ts:22` | `expect(...).toBe('0.1.0')` | lockstep 位 → 改 0.2.0 |
| 4 | `packages/dsh-prompt-hub/README.md:3` | `> 当前版本：**v0.1.0**（骨架期）` | lockstep 位 → 改 v0.2.0（版本后的「骨架期」状态标注一并去掉） |
| 5 | `packages/dsh-prompt-hub/README.md:36` | `**骨架期（v0.1.0）**：包骨架、…随实现票落地` | 沿革位（历史阶段标注）→ 保持原样 |
| 6 | `docs/limits/prompt-hub.md:3` | `> 对应当前版本：**v0.1.0**` | lockstep 位 → 改 v0.2.0 |

### 根 `README.md`

`grep -rn '0.5.0|0.1.0' README.md` 对两包 0 命中；根 README 的两包行只有描述文字、无版本号，故本票无根 README 改动（根 README 的聚合口径句归 10.5，不在本票边界）。

## 五处版本读数（改版后）

`impl-10.1-verify.log` §1/§2：两包五处 `grep -c` 均为 1，取值逐字相同。

| 包 | package.json | src/version.ts | tests/version.spec.ts | README.md | docs/limits |
| --- | --- | --- | --- | --- | --- |
| dsh-ui-plus | `0.6.0` ×1 | `0.6.0` ×1 | `0.6.0` ×1 | `v0.6.0` ×1 | `v0.6.0` ×1 |
| dsh-prompt-hub | `0.2.0` ×1 | `0.2.0` ×1 | `0.2.0` ×1 | `v0.2.0` ×1 | `v0.2.0` ×1 |

旧字面量残留仅剩判定表中的两处沿革位（`README.md:98` 的 v0.5.0、`README.md:36` 的 v0.1.0），符合需求 12.4/12.5「沿革位不动、lockstep 点位零残留」。

## 命令读数（原始输出见 `logs/impl-10.1-*.log`）

| 命令 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-ui-plus test` | RC=0；Test Files 14 passed (14)，Tests 214 passed (214)（与基线一致） |
| `pnpm -C packages/dsh-prompt-hub test` | RC=0；Test Files 21 passed (21)，Tests 553 passed (553)（与基线一致） |
| `pnpm -C packages/dsh-ui-plus typecheck` | RC=0 |
| `pnpm -C packages/dsh-prompt-hub typecheck` | RC=0 |
| `pnpm exec oxfmt --check <6 个改动的 ts/json>` | RC=0（Markdown 不在 oxfmt 面，按票面跳过） |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <4 个改动的 ts>` | RC=0，0 warnings / 0 errors |
| 四份文档旧子槽名 + 已删聚合符号 `grep -c` | 各 0 |
| `node scripts/check-repo.mjs` | RC=0（23 段 / 9 包） |

## 边界与疑点

- 仅改两包版本点位文件、两份包 `README.md`、两份 `docs/limits/*.md`；未改源码逻辑、未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。根 `README.md` 未动（无版本展示位）。
- worktree 内 `packages/dsh-ui-plus/tests/**` 等前序任务（6.1 等）的未提交改动保持原样，本票未触碰；最终 diff 中这些文件不属于本次改动。
- 疑点 1：`packages/dsh-prompt-hub/README.md:36` 的「骨架期（v0.1.0）：…以下功能面随实现票落地」属票面判定的沿革位（历史阶段标注），按「沿革位保持原样」未改；该句后的功能条目在 0.1.0 之后已全部落地，若要按当前形态重写功能节，属 10.1 之外的新增文档任务。
- 疑点 2：`docs/limits/ui-plus.md` 原第 16 行引用的 `ui-plus-settings-card.module.css` 在本包已不存在（配置卡无自有样式模块），本票在改写该行时按实况删去该引用，未另建该文件。

## 11.2 静态复核回填（2026-12-05，未归零）

11.2 的九包旧版本字面量复算在 10.1 面上发现 **2 处未归零**。本票只补记、不改文件（`11.2` 边界）：

| # | 位置 | 内容 | 判定 |
|---|------|------|------|
| 1 | `packages/dsh-ui-plus/src/client/components/badge/badge.module.css:1` | `/* dsh-ui-plus v0.5.0 —— 会话头模型徽章的局部样式表。` | 样式表头注释；v0.5.0 提交说明（`a20e03b4`）自述「五处 lockstep 点位与样式表头注释同步」→ 应随 0.6.0 同步 |
| 2 | `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:1` | `/* dsh-ui-plus v0.5.0 —— 仅展开态生效；…` | 同上 |

10.1 明定的五处 lockstep 点位（`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 `README.md` / `docs/limits/<包>.md`）本身均 0 残留。这两处属样式表头注释，不在五处点位定义内，但按仓惯例应同步；证据见 `task-back/logs/static-after.log`「组 3」段。承接方式：控制器裁决由 10.1 返修（读数见下节「整改」）。

## 整改（2026-12-05 20:10，控制器返修）

只改两处样式表头注释的版本字面量，注释其余文字原样：

- `packages/dsh-ui-plus/src/client/components/badge/badge.module.css:1`：`/* dsh-ui-plus v0.5.0 —— 会话头模型徽章的局部样式表。` → `v0.6.0`
- `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:1`：`/* dsh-ui-plus v0.5.0 —— 仅展开态生效；折叠态由选择器不匹配自然回退核心规则。` → `v0.6.0`

未动这两个文件的其它行（其中 badge 文件里「共享 chrome」措辞、字号与圆角等改动为前序任务的工作树改动，不属于本次返修）。

复跑读数（原始输出见 `task-back/logs/impl-10.1-rework-rerun.log`）：

| 命令 | 读数 |
| --- | --- |
| `grep -rn 'v0\.5\.0' packages/dsh-ui-plus/src packages/dsh-prompt-hub/src` | 0 行（grep RC=1；prompt-hub 本就无命中） |
| `pnpm -C packages/dsh-ui-plus test` | RC=0；Test Files 15 passed (15)，Tests 222 passed (222)（与 11.2 校准后的基线一致） |
| `pnpm -C packages/dsh-ui-plus typecheck` | RC=0 |
| `pnpm exec oxfmt --check <两个 CSS>` | RC=0（2 files） |

至此两包 `src/**` 内旧版本字面量 `v0.5.0` / `v0.1.0` 均为 0。
