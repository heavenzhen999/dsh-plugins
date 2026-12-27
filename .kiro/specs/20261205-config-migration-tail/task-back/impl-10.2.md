---
STATUS: DONE
TASK: 10.2
RC: 0
EVIDENCE: task-back/logs/impl-10.2-check-repo-baseline.log; task-back/logs/impl-10.2-check-repo.log; task-back/logs/impl-10.2-test.log; task-back/logs/impl-10.2-typecheck.log; task-back/logs/impl-10.2-verify.log; task-back/logs/impl-10.2-fmt-lint.log; task-back/logs/impl-10.2-check-standards.log; task-back/logs/impl-10.2-import-map.log; task-back/logs/impl-10.2-import-map.mjs; task-back/logs/impl-10.2-table-body.md
---

# 回执：10.2 dsh-plugin-shared 版本 lockstep

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-plugin-shared/package.json` | 版本 `0.3.1` → `0.4.0`（本包无 `src/version.ts`，这是三处 lockstep 字面量之一） |
| `packages/dsh-plugin-shared/README.md` | 版本行 → v0.4.0；能力表由「三份共享组件 + 聚合 Tab」改写为实际七组能力；「导出 → 使用方」清单按实际导入重算（55 行）；「三份共享组件」句改为一份 `setting-row.module.css`；消费方式示例与消费包计数同步 |
| `docs/limits/plugin-shared.md` | 版本行 → v0.4.0；删除聚合 Tab / 席位协商 / 子槽字面量的限制行；槽名行改为「本仓自持 `settings.plugin.item`（类型座位）+ 上游九条」；守卫入口由已删的 `settings-card-shell.spec.tsx` 改为 `plugins-config-slot.spec.ts` / `plugin-config-page.spec.tsx`；样式份数改为一份 |
| `packages/dsh-plugin-shared/tests/version.spec.ts` | `assertVersionMatchesPackageJson` 的包版本字面量 `0.3.1` → `0.4.0`（票面点名的 lockstep 断言位） |
| `task-back/logs/impl-10.2-*.log`、`impl-10.2-import-map.mjs`、`impl-10.2-table-body.md` | 本票命令原始输出与清单重算脚本（只在 `logs/` 下，不入库） |

只动上述 4 个仓库文件与 `task-back/**`；未改任何 `src/**` 源码（工作树里 shared 的 `src` 改动早于本票开工，属并行任务），未改 `tasks.md`，未 `git add` / `git commit`，未碰其它包。

## 版本 lockstep（三处字面量 + 一处断言）

| 点位 | 值 | 读数 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/package.json:3` | `0.4.0` | `grep -n '0\.4\.0'` 命中（`impl-10.2-verify.log`） |
| `packages/dsh-plugin-shared/README.md:3` | `v0.4.0` | 同上 |
| `docs/limits/plugin-shared.md:3` | `v0.4.0` | 同上 |
| `packages/dsh-plugin-shared/tests/version.spec.ts:62` | `0.4.0` | 该 spec 以 cwd（包根）的 `package.json` 断言版本一致；`test` RC=0 |

`grep -rn '0\.3\.1' packages/dsh-plugin-shared docs/limits/plugin-shared.md` → 无命中（本包 README / limits 无「vX.Y.Z 起 / 实测」类沿革句）。

## `check:repo` 前后读数

| 时点 | 命令 | `R-2-CM-SHARE-4` | 总违规 | RC | 日志 |
| --- | --- | --- | --- | --- | --- |
| 开工前 | `pnpm check:repo` | **18 处** | 18 处（全部是 SHARE-4） | 1 | `logs/impl-10.2-check-repo-baseline.log` |
| 收口 | `pnpm check:repo` | **0 处** | 0 处 | **0** | `logs/impl-10.2-check-repo.log` |

基线 18 处的构成（`impl-10.2-check-repo-baseline.log` 逐行分类）：13 处「使用方清单登记的「X」不在共享包导出面内」+ 5 处「登记集合 ≠ 实际导入」——`classes`、`pluginDisplayName`、`SettingRow`（声明 dsh-prompt-hub / dsh-ui-plus，实际无）、`rowStatusTextOf`（声明三包，实际只有 `dsh-cost-panel`）、`registerBundleConfigPage`（声明 6 包，实际 8 包）。收口后两种形态均为 0；基线与收口都没有其它判据的违规（`check:standards` 亦 RC=0）。

## 导出使用方清单重算依据

判据取自 `scripts/lib/share-scan.mjs` 的 `valueExportNames`（两个入口的值导出名）与 `sharedImportMap`（除共享包外各包 `src/`、`tests/` 可入库文件里对两条 specifier 的实际 import），与 `check-repo.mjs` 的 SHARE-4 实现同源；重算脚本 `logs/impl-10.2-import-map.mjs`，原始输出 `logs/impl-10.2-import-map.log`。当前导出面共 **55 个值导出**，表体由脚本生成（`logs/impl-10.2-table-body.md`），未手写消费包列。

连行删除的注册行（13 个符号，均已不在导出面内）：`SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` / `HEAVEN_PLUGINS_TAB_ID` / `HEAVEN_PLUGINS_TAB_ORDER` / `PLUGINS_SETTINGS_CARD_ORDER` / `PLUGINS_SETTINGS_TAB_NS` / `PLUGINS_SETTINGS_TAB_TITLE_KEY` / `PLUGINS_SETTINGS_TAB_EMPTY_KEY` / `PLUGINS_SETTINGS_TAB_TEXT` / `SETTINGS_PLUGINS_TAB_SLOT`。

`SettingRow` 与 `classes` 的处理：**保留行、消费包列登记为「无」、消费文件列为 `—`**。理由：SHARE-4 对每个值导出都要求「登记在清单里」，删行本身会被判成「导出未登记」；「无」是判据认可的表达，且与实况（两包源码与测试均不再导入它们）一致。

每行重算后的实际导入方（= 写入 README 的消费包列）：

| 导出 | 实际导入方 |
| --- | --- |
| `CONFIG_PAGE_KEY` | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-session-notification` |
| `CONFIG_PAGE_TEXT_ZH` | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-session-notification` |
| `CONVERSATION_CHAT_NODE_SLOT` | 无 |
| `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` | 无 |
| `CONVERSATION_INPUT_LEFT_SLOT` | `dsh-prompt-hub` |
| `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` | `dsh-git-worktree`、`dsh-ui-plus` |
| `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` | `dsh-git-worktree`、`dsh-open-in-editor` |
| `CONVERSATION_VIEW_SLOT` | 无 |
| `DOT_STATE_OF_TIER` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp` |
| `DSH_HOME_DIR_NAME` | `dsh-cost-panel`、`dsh-prompt-hub` |
| `DSH_HOME_ENV` | `dsh-cost-panel`、`dsh-prompt-hub` |
| `JSON_BODY_MAX_BYTES` | `dsh-figma-mcp`、`dsh-open-design-mcp` |
| `JSON_HEADERS` | 无 |
| `PLUGINS_BUNDLE_CONFIG_SLOT` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `PluginConfigPage` | 无 |
| `SETTINGS_PLUGIN_ITEM_SLOT` | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-session-notification` |
| `SHELL_KEY` | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-session-notification`、`dsh-ui-plus` |
| `SHELL_TEXT` | 无 |
| `SHELL_TEXT_EN` | `dsh-cost-panel`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-ui-plus` |
| `SHELL_TEXT_ZH` | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification`、`dsh-ui-plus` |
| `SIDEBAR_FOOTER_ACTION_SLOT` | `dsh-cost-panel` |
| `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` | `dsh-open-in-editor` |
| `Select` | `dsh-cost-panel` |
| `SettingRow` | 无 |
| `SettingsFieldRow` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification`、`dsh-ui-plus` |
| `SettingsResetButton` | 无 |
| `TAG_TONE_OF_TIER` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp` |
| `assertVersionMatchesPackageJson` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `booleanOnlyFieldRowLabels` | `dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-ui-plus` |
| `borrowCellClasses` | `dsh-git-worktree`、`dsh-open-in-editor` |
| `classToken` | 无 |
| `classes` | 无 |
| `configPageText` | `dsh-cost-panel`、`dsh-open-design-mcp`、`dsh-session-notification` |
| `createBooleanOnlySettingsCard` | `dsh-git-worktree`、`dsh-prompt-hub` |
| `definePluginVersion` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `errorHttp` | 无 |
| `expandTildePath` | `dsh-cost-panel` |
| `fmt` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification` |
| `isIPv4Loopback` | 无 |
| `isLoopbackAddress` | 无 |
| `isLoopbackHostname` | 无 |
| `isTrustedRequest` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub` |
| `messageOf` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor` |
| `openErrorMessage` | `dsh-open-in-editor` |
| `pluginDisplayName` | 无 |
| `readJsonBody` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub` |
| `registerBundleConfigPage` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `registerPluginLocale` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `resolveDshHome` | `dsh-cost-panel`、`dsh-prompt-hub` |
| `rowStatusTextOf` | `dsh-cost-panel` |
| `trimmedText` | `dsh-open-in-editor`、`dsh-ui-plus` |
| `worktreeErrorMessage` | `dsh-git-worktree` |
| `writeBytes` | `dsh-open-in-editor`、`dsh-session-notification` |
| `writeEmpty` | `dsh-open-in-editor`、`dsh-session-notification` |
| `writeJson` | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub` |

## 文档改写摘要

`packages/dsh-plugin-shared/README.md`：

1. 版本行 → `v0.4.0`；开头定位句补「harness home 解析 / 版本常量校验」与「client 配置页控件」，删去「client 设置卡控件」旧口径。
2. 「功能」表整表重写为七组：host 通用工具、版本常量工具、client 配置页控件（`SettingRow` / `classes` / `SettingsFieldRow` / `SettingsResetButton` / `createBooleanOnlySettingsCard` / `Select` / 四个作用域类型）、按包配置页注册（`registerBundleConfigPage` / `PluginConfigPage` / `CONFIG_PAGE_KEY` / `CONFIG_PAGE_TEXT_ZH` / `configPageText`）、通用文案层（`SHELL_*` / `registerPluginLocale`）、槽名常量表（`SETTINGS_PLUGIN_ITEM_SLOT` + 九条上游槽名）、宿主菜单 cell 规格桥接（`borrowCellClasses` / `classToken`）。聚合 Tab 容器、子槽名、卡序表、席位注册出口不再出现在任何能力行。
3. 「导出 → 使用方」清单按上节重算；`R-2-CM-SHARE-4` 的判据说明保留（单向核对消费包列、`export type` 面不登记）。
4. 「三份共享组件（`SettingsCardShell` / `SettingRow` / `PluginsSettingsTab`）的 chrome 由三份 module 承载」改为「共享视觉只有一份 `src/client/components/base/setting-row.module.css`，由 `SettingRow` 承载；`classes.ts` 导出该 module 的 8 个哈希类名」。对应的「设计约束 · 三份 module 自持视觉」条同口径改为「一份 module 自持视觉」。
5. 「消费方式」的 client 导入示例删掉 `SettingsCardShell` / `registerPluginsSettingsCard` / `PluginsSettingsTab`，换成当前配置页的实际入口；「目前 6 个消费包」改为 8 个并列出包名（全部经 `registerBundleConfigPage` 注册）。
6. 「其他」的限制摘要改为实际四条故障面（共享视觉与哈希类名 / 官方槽位与 token 字面量 / 按包槽重复注册 / `exports` 与 `Switch` 缺口）。

`docs/limits/plugin-shared.md`：

1. 版本行 → `v0.4.0`；开头「三份共享组件」改为「唯一一份共享组件」，故障面改为「共享侧样式与哈希类名 / 官方 token 与槽位字面量 / 宿主配置表单服务的调用契约」，「设置卡静默消失」改为「配置卡静默不渲染」。
2. 依赖面表：① 子槽行改为「本仓自持 `SETTINGS_PLUGIN_ITEM_SLOT` 类型座位」；② 上游槽名由 6 条补到 9 条（含 `PLUGINS_BUNDLE_CONFIG_SLOT` 与两条 `CONVERSATION_*` 输入面），零消费方三条如实点名；③ token 行改为只列 `setting-row.module.css` 实际引用的 `--dsw-alias-*`；④ 复制块行由三份 module 改为一份；⑤ 新增「宿主 keyed 槽的重复注册语义」（`plugins.bundle.config` 同 key 二次注册抛错、注册器入口去重，引两条现有 spec）；⑥ 「方法接收者」行删去已随 5.x 删除的 `settings-card-shell.spec.tsx` 守卫，改为如实说明现有替身无法复现该形状、改动发写通道须人工复核；⑦ 守卫测试行改为「唯一一份 module + 与 `classes.ts` 键集双向比对」。
3. 删除三条聚合期限制：宿主 list 槽席位判据时序、聚合 Tab 条目 dispose 级联、聚合 Tab 容器与席位文案归属；删除「持席者离场后席位不转移」缺口条目。
4. `Switch` 缺口条不再枚举已删组件，只保留「不导出 `Switch`」的事实与后果；共存结论删去「席位先到者得（8 包共用一条 Tab）」，消费方一节改为「共享视觉统一由本库一份 module 自持」。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm check:repo` | 开工前 RC=1 / 18 处 SHARE-4；收口 **RC=0** / **0 处 SHARE-4** | `impl-10.2-check-repo-baseline.log`、`impl-10.2-check-repo.log` |
| `pnpm check:standards` | **RC=0**（19 个族登记、143 条条款、31 条规则登记 / 31 条启用） | `impl-10.2-check-standards.log` |
| `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，`Test Files 20 passed (20)`、`Tests 249 passed (249)`（与基线 20 / 249 一致） | `impl-10.2-test.log` |
| `pnpm -C packages/dsh-plugin-shared typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `impl-10.2-typecheck.log` |
| `pnpm exec oxfmt --check packages/dsh-plugin-shared packages/dsh-plugin-shared/README.md` | **RC=0**，`All matched files use the correct format.` | `impl-10.2-fmt-lint.log` |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-plugin-shared` | **RC=0**，0 warning / 0 error | `impl-10.2-fmt-lint.log` |
| 版本 / 已删符号 / 样式份数 grep | 三处 `0.4.0` 逐字一致；两份文档内 13 个已删符号 `grep -c` 全 0；`src` 下 `.module.css` 恰好一份 | `impl-10.2-verify.log` |

## 边界与疑点

1. **改动面**：仓库内只改 `packages/dsh-plugin-shared/` 的 `package.json`、`README.md`、`tests/version.spec.ts` 与 `docs/limits/plugin-shared.md`，其余落在 `task-back/**`。工作树里 shared 的 `src/**` 改动（删卡壳 / Tab、加 `boolean-only-settings-card.ts`、`config-scope.ts` 等）早于本票开工，属并行任务产物，本票未触碰；`git status` 里 shared 的其余条目同此说明。
2. **`SettingRow` / `classes` 保留而非删行**：SHARE-4 对每个值导出都要求清单登记，删行会立刻变成「导出未登记」违规；登记「无 / —」是唯一能表达「零消费」且判据通过的形式，故未按票面括号里的「或删除该行」执行。
3. **10.5 的「实际两份」与本票实测不符**：10.5 票面写「`docs/limits/plugin-shared.md` 的共享样式份数表述与实际两份一致」，但工作树里 `packages/dsh-plugin-shared/src` 只有一份 `.module.css`（`components/setting-row.module.css`），且 `tests/client/shell-css-consistency.spec.ts` 钉住「`src` 下 `.css` 清单恰好这一份」。本票按**一份**改写；10.5 执行时该句须按一份复核，否则与本票读数冲突。
4. **「方法接收者」条目的守卫被删后无等价用例**：原引用 `tests/client/components/settings/settings-card-shell.spec.tsx`（随 5.x 删除）。现有 `plugin-config-page.spec.tsx` / `plugins-config-slot.spec.ts` 的 scope 替身是对象字面量，解构方法不会复现 `this` 丢失，故不能声称有守卫；回执与文档都按「无等价守卫、须人工复核」写，未编造守卫出处。
5. **清单第三列（消费文件）为派生值**：按「前 3 个文件 + 共 N 处」生成，N 是实际导入该名字的文件总数（含测试）；SHARE-4 只核对第二列，第三列作可追溯参考，后续任务改导入面时需与本表同批重算。
6. **`docs/limits/**` 属 AGENTS.md 的「规则面」**：按仓规规则面应单独立项，但本 spec 的 10.1–10.5 票面均把 limits / README 的版本与口径收口作为任务本身下发，本票按票执行；提交时若按「规则面单独提交」拆 commit，需连同 10.1–10.5 的文档面一并考虑。
7. **文档措辞**：全部为平实陈述句（判据 + 事实 + 后果），未使用口号式或比喻式表达；未保留「已移除」式沿革句。
8. **未提交**：未 `git add` / `git commit`；未跑 `check:all`（本票验收面为 `check:repo` / 包级 `test` / `typecheck`；工作树含其它并行任务改动，全量门禁读数不归本票）。
