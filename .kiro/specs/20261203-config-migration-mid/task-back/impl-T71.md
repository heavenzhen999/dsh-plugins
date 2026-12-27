---
STATUS: DONE
TASK: T71
RC: build 0 / smoke 0 / check:repo 0 / shared test 0、typecheck 0 / figma-mcp test 0、typecheck 0 / open-in-editor test 0、typecheck 0 / git-worktree test 0、typecheck 0 / oxlint 0 / oxfmt 0
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/T7.1-checkrepo-baseline.log、T7.1-scan.log、T7.1-build.log、T7.1-smoke.log、T7.1-checkrepo-final.log、T7.1-oxlint.log、T7.1-oxfmt.log、T7.1.log（前六项与逐路径检索的合并读数）
---

# T7.1 旧子槽字面量归零与自动门禁

## 结论

三包 `src/**`、`tests/**`、`README.md`、`docs/limits/<短名>.md` 的旧子槽名与旧版本号全部 0 命中；旧口径词在 lib 之外仅余 **4 处位置 / 7 处命中**（oie `src` 1、oie `tests` 1、oie `README.md` 2、git `src` 3），全是否定式或票面明确正确的表述（下表逐行标注）。`pnpm check:repo` 由基线 **31 处** 降到 **0 处**：5 处 `R-1-CM-DOC-6` 注释路径写全、2 处 `R-2-CM-SHARE-1` 收进 shared 新工厂 `booleanOnlyFieldRowLabels` 并由三包导入、24 处 `R-2-CM-SHARE-4` 登记行按实际 import 重写（并新增该工厂一行）。清理三包 `lib/` 后重建，旧版本号在产物中归零。

**偏离已批准设计的声明**：本票改了 shared `src/**` 3 文件（`client/index.ts`、`client/settings/settings-field-row.tsx`）与 `tests/**` 1 文件，而实现前的 `design.md` 五处（`:21` / `:37` / `:75` / `:143` / `:147`）与 `tasks.md:3` 均写「本批不改 shared」。原因是 `R-2-CM-SHARE-1` 判出三包字段行文案常量集逐字相同、并要求收进 shared，除抽取外没有合规解（包内改写仍是复制实现，改文案制造差异是造假）。lead 已把授权面落进 `design.md` 五处与 `tasks.md`（总述 + 7.1 边界 + 追加授权面），本回执据此声明偏离。

`lib/**` 的旧子槽名残留分**两类成因**，且本表的检索范围只到三包：① 三包各 1 处，在 `lib/client.js.map` 的 `sourcesContent` 里内联的 shared `src/client/contracts/slot-names.ts`——该常量是聚合面自身契约，本批保留，不改 shared 导出就清不掉；② 全仓另有 8 处，属**未迁移的聚合面消费方**（`dsh-prompt-hub` / `dsh-ui-plus` 的 `lib/client.js`，`dsh-session-notification` 的 `lib/types/client/index.d.ts`，以及 `dsh-cost-panel` / `dsh-open-design-mcp` / `dsh-session-notification` 的 `.map`），按 1.3 聚合 Tab 必须继续存在，本 feature 不清。三包自身的 `lib/client.js` 与 `lib/types/**` 旧值 0。不清理直接 `pnpm -r build` 会留下已删源文件的 `lib/types/client/contracts/slot-contract.d.ts`，属假归零。`build` / `smoke` / `check:repo` 三者 `RC=0`，`smoke` 判据「零未激活条目」成立。未提交、未推送、未改 `scripts/**`。

## 逐路径检索表

检索式（旧版本号按包取各自旧值）：旧子槽名 `heaven\.plugins\.settings\.item`；旧版本号 `0.4.3`（figma）/ `0.12.0`（oie）/ `0.14.2`（git-worktree）；旧口径词 `聚合 Tab|ConfigurablePluginsTab|settingsTabLabel|settingsTabDesc|settingsTabEmpty|PLUGINS_SETTINGS_CARD_ORDER|dsh-plugin-shared-settings-tab|PluginCard|卡壳|样式模块|无保存按钮`。行数 = 命中行/处数（`grep -rIoE` 计数），检索读数见 `logs/T7.1-scan.log`。

| 路径 | 旧子槽名 | 旧版本号 | 旧口径词 | 例外 / 说明 |
| --- | --- | --- | --- | --- |
| `packages/dsh-figma-mcp/src/**` | 0 | 0 | 0 | — |
| `packages/dsh-figma-mcp/tests/**` | 0 | 0 | 0 | — |
| `packages/dsh-figma-mcp/README.md` | 0 | 0 | 0 | — |
| `docs/limits/figma-mcp.md` | 0 | 0 | 0 | — |
| `packages/dsh-figma-mcp/lib/**`（构建前 → 构建后） | 3 → 1 | 1 → 0 | 28 → 16 | 构建前为旧源码产物（含已删 `slot-contract` 快照）；构建后 1 处旧槽名在 `lib/client.js.map` 的 `sourcesContent`，是内联进来的 shared `src/client/contracts/slot-names.ts`（聚合面自身契约，本批保留）；16 处旧口径词同理来自 shared 聚合面文件（`plugins-settings-tab.tsx` / `shell-text.ts` / `settings-card-shell.tsx` / `classes.ts` / `select.tsx`）的注释随 bundle 带入 |
| `packages/dsh-open-in-editor/src/**` | 0 | 0 | 1 | `src/client/components/settings/register.ts:8`「也不再参与聚合 Tab 的席位协商」——票面明确属正确表述，不改 |
| `packages/dsh-open-in-editor/tests/**` | 0 | 0 | 1 | `tests/client/client-index.spec.ts:311`「聚合 Tab / 子槽都随迁移卸载」——迁移断言的事实陈述，非旧口径残留 |
| `packages/dsh-open-in-editor/README.md` | 0 | 0 | 2 | `README.md:135` 同一句内的 `PluginCard` 与 `卡壳` 是否定式（「不依赖官方 `PluginCard` 的卡壳几何」），非旧口径 |
| `docs/limits/open-in-editor.md` | 0 | 0 | 0 | — |
| `packages/dsh-open-in-editor/lib/**`（构建前 → 构建后） | 1 → 1 | 0 → 0 | 29 → 18 | 1 处旧槽名同上（shared 契约文件经 `.map`）；18 处旧口径词 = shared 聚合面 17 + 本包正确表述 1（`lib/types/client/settings/register.d.ts` 为 `register.ts:8` 注释的声明产物） |
| `packages/dsh-git-worktree/src/**` | 0 | 0 | 3 | `src/client/i18n/index.ts:44` 已就地改写；余下 3 处是同一注释里列出的三个键名（`settingsTabLabel` / `settingsTabDesc` / `settingsTabEmpty`），属否定式说明「三键不在本包字典」，非聚合席位口径 |
| `packages/dsh-git-worktree/tests/**` | 0 | 0 | 0 | 陈旧表述 `tests/client/behaviors/session-lookup.spec.ts:200`（「需注册聚合 Tab 条目」）已就地改写为「迁移后本包不再做席位协商」 |
| `packages/dsh-git-worktree/README.md` | 0 | 0 | 0 | — |
| `docs/limits/git-worktree.md` | 0 | 0 | 0 | — |
| `packages/dsh-git-worktree/lib/**`（构建前 → 构建后） | 1 → 1 | 0 → 0 | 28 → 19 | 1 处旧槽名同上；19 处旧口径词 = shared 聚合面 16 + 本包 `i18n/index.ts` 注释的声明产物 3 |

说明：构建前列的旧口径词为清理前实测（口径同上，lib 内「实时写入」未命中）；构建后为同一口径的复测。共享包自身 `src/**` 不在本表行内——它是聚合面，按票面「聚合面自身的契约文件是唯一例外」，其 `slot-names.ts` 保留 `PLUGINS_SETTINGS_ITEM_SLOT = 'heaven.plugins.settings.item'` 导出是判据闭环所需（本票不删 shared 导出）。

## `pnpm check:repo` 31 处逐条处置

基线读数：`R-1-CM-DOC-6` 5 处 + `R-2-CM-SHARE-1` 2 处 + `R-2-CM-SHARE-4` 24 处 = **31 处**（`logs/T7.1-checkrepo-baseline.log`）。lead 口述的「SHARE-4 ×26」按基线日志实为 24 行（明细在下方逐行可数），本票按实际 31 处收口。

### `R-1-CM-DOC-6` ×5

| 报错位置 | 类别 | 改了什么 | 复跑 |
| --- | --- | --- | --- |
| `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx:114` | 注释路径未基于仓根 | `card-api.ts` → `packages/dsh-figma-mcp/src/client/components/settings/card-api.ts` | 0 |
| 同文件 `:151` | 同上 | 同上 | 0 |
| 同文件 `:228` | 同上 | 同上 | 0 |
| `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-fields.ts:5` | 同上 | `src/shared/config.ts` → `packages/dsh-open-in-editor/src/shared/config.ts` | 0 |
| 同文件 `:9` | 同上 | 同上 | 0 |

### `R-2-CM-SHARE-1` ×2

一条根因（`SettingsFieldRowLabels` 常量集逐字相同），落点两个文件：`figma-mcp-settings-card.tsx:192` 与 `open-in-editor-settings-card.tsx:111`。两处常量集删除，改用 shared 工厂；`worktree-settings-card.tsx` 的同形 `labelsOf(t)` 一并删除（不留第四份）。处置见下一节。复跑后 0 处。

### `R-2-CM-SHARE-4` ×24（消费包列：登记 → 实际；消费文件列按实际 import 重写）

| 导出 | 登记（旧） | 实际（新，即本票登记值） |
| --- | --- | --- |
| `pluginDisplayName` | figma、git、oie、prompt-hub、ui-plus | prompt-hub、ui-plus |
| `SettingRow` | 同上五包 | prompt-hub、ui-plus |
| `SettingsCardShell` | 同上五包 | prompt-hub、ui-plus |
| `rowStatusTextOf` | cost-panel、figma、git、oie、prompt-hub、ui-plus | cost-panel、prompt-hub、ui-plus |
| `SettingsFieldRow` | cost-panel、open-design、session | cost-panel、figma、git、open-design、oie、session |
| `DOT_STATE_OF_TIER` | cost-panel、open-design | cost-panel、figma、open-design |
| `TAG_TONE_OF_TIER` | cost-panel、open-design | cost-panel、figma、open-design |
| `classes` | figma、oie、prompt-hub、ui-plus | prompt-hub、ui-plus |
| `registerBundleConfigPage` | cost-panel、open-design、session | cost-panel、figma、git、open-design、oie、session |
| `CONFIG_PAGE_KEY` | cost-panel、open-design、session | cost-panel、git、open-design、session |
| `CONFIG_PAGE_TEXT_ZH` | cost-panel、open-design、session | cost-panel、git、open-design、session |
| `PLUGINS_SETTINGS_ITEM_SLOT` | cost-panel、figma、git、open-design、oie、prompt-hub、ui-plus | cost-panel、figma、git、open-design、prompt-hub、ui-plus |
| `SETTINGS_PLUGINS_TAB_SLOT` | git、oie、ui-plus | ui-plus |
| `HEAVEN_PLUGINS_TAB_ID` | git、oie、ui-plus | ui-plus |
| `HEAVEN_PLUGINS_TAB_ORDER` | git、oie、ui-plus | ui-plus |
| `PLUGINS_SETTINGS_CARD_ORDER` | figma、git、oie、prompt-hub、ui-plus | prompt-hub、ui-plus |
| `PLUGINS_SETTINGS_TAB_NS` | git、oie、ui-plus | ui-plus |
| `PLUGINS_SETTINGS_TAB_TITLE_KEY` | git、oie | 无 |
| `PLUGINS_SETTINGS_TAB_EMPTY_KEY` | git | 无 |
| `PLUGINS_SETTINGS_TAB_TEXT` | git、oie、ui-plus | ui-plus |
| `registerPluginsSettingsCard` | figma、git、oie、prompt-hub、ui-plus | prompt-hub、ui-plus |
| `PluginsSettingsTab` | figma、git、oie、prompt-hub、ui-plus | prompt-hub、ui-plus |
| `SHELL_KEY` | cost-panel、figma、git、session、ui-plus | cost-panel、git、session、ui-plus |
| `SHELL_TEXT_ZH` | cost-panel、figma、git、open-design、oie、session、ui-plus | cost-panel、git、open-design、oie、session、ui-plus |

（figma = `dsh-figma-mcp`，git = `dsh-git-worktree`，oie = `dsh-open-in-editor`，其余逐字同包名。）

实际消费文件来自 `scripts/lib/share-scan.mjs` 的 `sharedImportMap` 同源算法导出的全量映射（覆盖 `src/**` 与 `tests/**`），按现有体例取前 3 条 + `等 N 处`。新增导出 `booleanOnlyFieldRowLabels` 同批补登，消费包为 figma、git、oie。没有删除任何 shared 导出；`PLUGINS_SETTINGS_TAB_TITLE_KEY` / `EMPTY_KEY` 等零导入项按「无」登记。每批改完复跑 `check:repo`：代码面改完 25 处（24 行不一致 + 新导出未登记）→ 登记表改完 0 处。

## `R-2-CM-SHARE-1` 的新增共享导出

- **签名**：`export function booleanOnlyFieldRowLabels(reset: string, invalid: string): SettingsFieldRowLabels`，落点 `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`，由 `packages/dsh-plugin-shared/src/client/index.ts` 与 `SettingsFieldRow` 同批转出。无 `any` / `as`；语义化注释写明「布尔形态下凭据的已配置 / 未配置两项与显示 / 隐藏两项文案位都不可达，故给空串，不为不可达分支新造取词键」。
- **测试**：`packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx` 新增 2 例（复位/非法值逐字透传；凭据四项空串）。
- **三包改动点**：
  - `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`：删常量集，改 `const labels = booleanOnlyFieldRowLabels(t(KEY.settingsResetDefault), t(KEY.settingsInvalidValue))`。
  - `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx`：同上。
  - `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx`：删 `labelsOf(t)` 函数与局部类型导入，改为同一行工厂调用。
- **为什么这样收**：三处是同一语义（布尔形态只可达两键），工厂把「哪四项为空、为什么为空」收进一处深接口；签名只收两个已取好的文案，不把 `t` 或字典键再包一层，包侧仍按本包字典取词（需求 11.1 的唯一出处不破）。shared 版本号不动：本仓实践是共享包只在发版修复时 bump（最近一次 `7b3dcba8`），spec `config-migration-foundation` 连续五次改 shared `src/**` 均未 bump，本票照此办理，`README.md` 版本抬头仍为 `v0.3.1`。

## 构建 / smoke / check:repo 读数

1. `pnpm -r build`（先 `rm -rf` 三包 `lib/` 清掉已删源文件的陈旧声明，再全量构建）
   - 首行：`Scope: 9 of 10 workspace projects`
   - 末行：`packages/dsh-session-notification build: Done`
   - `RC=0`；`logs/T7.1-build.log`，226 行。
   - 反差证据：未清理直接构建时 `packages/dsh-figma-mcp/lib/types/client/contracts/slot-contract.d.ts` 仍带旧槽名（源文件已在 4.x 删除，build 不清理陈旧文件），清后该文件消失。
2. `pnpm smoke`（dsh CLI 由登录 shell 提供：`~/.nvm/versions/host/v22.20.0/bin/dsh`，`dsh 0.2.2-rc.2`；首跑因 PATH 内 node v24 无 dsh 报 ENOENT，属环境而非代码）
   - 首行：`$ node scripts/smoke.mjs`
   - 末行：`验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无`
   - 判据行：`[5/6] 服务已启动：http://127.0.0.1:54643/?token=***，零未激活条目`
   - `RC=0`；`logs/T7.1-smoke.log`。
3. `pnpm check:repo`
   - 首行：`$ node scripts/check-repo.mjs`
   - 末行：`check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`
   - `RC=0`；`logs/T7.1-checkrepo-final.log`。

收尾读数：shared 23 文件 / 325 例、figma-mcp 19 / 475、open-in-editor 32 / 645、git-worktree 40 / 913，四包 `test` 与 `typecheck` 均 `RC=0`；`npx oxlint --deny-warnings packages` 0 warning / 0 error；`npx oxfmt --check packages` 全通过（表格重排后以 `npx oxfmt packages/dsh-plugin-shared/README.md` 就地归档，仅列宽变化）。

## 边界证明（`git status --porcelain`）

本票实际改动的 12 个文件，另加本回执（`git status` 共 77 项中，其余 65 项为前序任务既存改动，`D`/`??` 亦非本票产生）：

- `packages/dsh-figma-mcp/README.md`（`:171` 失效路径 `src/host/config.ts` → `packages/dsh-figma-mcp/src/behaviors/config.ts`）
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`（3 处注释路径 + 工厂调用）
- `packages/dsh-git-worktree/src/client/i18n/index.ts`（`:44` 聚合口径注释就地改写）
- `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx`（工厂调用）
- `packages/dsh-git-worktree/tests/client/behaviors/session-lookup.spec.ts`（陈旧席位协商注释）
- `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-fields.ts`（2 处注释路径）
- `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx`（工厂调用）
- `packages/dsh-open-in-editor/tests/client/i18n/locales.spec.ts`（失效的「由共享 NS 提供」理由）
- `packages/dsh-plugin-shared/README.md`（登记表）
- `packages/dsh-plugin-shared/src/client/index.ts`（新增导出）
- `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`（工厂）
- `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`（2 例）

既存不属本票：三包 `package.json` / `src/version.ts` / `tests/version.spec.ts` / 注册点与卡组件等前序任务改动；`D packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts`、`?? packages/dsh-open-in-editor/src/client/components/settings/register.ts` 均为 4.x 产物。`lib/**` 为 gitignored 构建产物，未进 `git status`。

## 未解项

- **`lib/client.js.map` 的旧槽名无法归零**：三包 sourcemap 的 `sourcesContent` 内联了 shared `src/client/contracts/slot-names.ts`，该文件按本票要求保留 `PLUGINS_SETTINGS_ITEM_SLOT = 'heaven.plugins.settings.item'` 导出。要让它归零只能改 shared 导出或改 build 的 sourcemap 内容，属规则面 / 契约面变更，本票不动。已按「聚合面自身契约文件唯一例外」在表中标注；若 7.2 的安装判据要求产物字节级零命中，需另立项。

## 最不确定的一处

- 两处测试注释（oie `locales.spec.ts:175`、git `session-lookup.spec.ts:200`）是我在票面「三包 `src/**` 注释」范围之外顺手收掉的陈旧表述：前者原写「聚合 Tab 三键由 shared 共享 NS 提供」，迁移后已不成立；后者写「需注册聚合 Tab 条目」，而本包已不再做席位协商（`SlotsService.spec` 成员仍在类型面，但源码零调用）。改动仅为注释、不影响断言。口径上不算越界：7.1 的判据面是全仓门禁，`R-1-CM-DOC-6` 命中的陈旧注释无论落在 `src` 还是 `tests` 都要清；`tasks.md` 的「`tests/**` 归 5.x」说的是**断言改写**归属，不含注释路径/表述修正。另：`packages/dsh-git-worktree/src/client/index.ts:53` 的 `spec()` 注释仍写「undefined = 本包是先到者」，因不在本票旧口径词检索式内未动，若评审认为属同一失效面，需下一票一并收口。
