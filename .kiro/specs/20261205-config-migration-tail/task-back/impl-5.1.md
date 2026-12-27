---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/logs/impl-5.1-src-typecheck.log
---

## 变更摘要

- 删除聚合层源码 5 个文件：`behaviors/plugins-settings-seat.ts`、`settings/settings-card-shell.tsx` + `settings-card-shell.module.css`、`components/plugins-settings-tab.tsx` + `plugins-settings-tab.module.css`。
- 6 个仍被消费的符号先迁新家（消费包 import 路径不变，一行未改）：
  - `SettingsPathOp` / `SettingsPathTarget` / `SettingsScopeSnapshotFace` / `SettingsScopeFace` → 新建 `src/client/contracts/config-scope.ts`；与删除前逐字一致（`sed` 抽块 `diff` 输出 `IDENTICAL`）。消费方：cost-panel（`SettingsPathOp` / `SettingsScopeFace`）、open-design-mcp（同）、prompt-hub / session-notification（`SettingsScopeFace`，前者另用 `SettingsPathOp`）。
  - `FieldStatus` → `components/setting-row.tsx`，落成 `export type FieldStatus = SettingRowStatus`（同形联合，未留第二份字面量）；`rowStatusTextOf` 连注释搬入同文件，键改从 `../i18n/shell-text.ts` 的 `SHELL_KEY` / `ShellKey` 取。消费方：cost-panel。
- 桶 `src/client/index.ts`：删聚合注册入口、聚合 Tab 容器与其类型、聚合 Tab 字典常量、卡序表、旧子槽常量、卡壳组件与全部卡壳类型的转出；`SettingRow` 行改为转出 `rowStatusTextOf` / `type FieldStatus`，另加一条 type-only 块转出上述四类型。`registerBundleConfigPage` / `ConfigCardProps` / `SettingsFieldRow` / `PluginConfigPage` / `ConfigPageKey` 等面照旧存活。
- `contracts/slot-names.ts`：删 `PLUGINS_SETTINGS_ITEM_SLOT`（`'heaven.plugins.settings.item'`）与 `SETTINGS_PLUGINS_TAB_SLOT`（`'settings.plugins.tab'`），常量数 12 → 10；`SETTINGS_PLUGIN_ITEM_SLOT`、`PLUGINS_BUNDLE_CONFIG_SLOT` 与其余上游槽名保留。连带就地改写 `index.ts` / 该文件头注释里「自持 3 条」「12 条」的口径。
- `components/classes.ts`：删 `shell*`（12 个）与 `tab*`（2 个）两组哈希类导出及 `shellCss` / `tabCss` 两条 `import css`，`row*` 8 个保留；头注释由「三份 / 26 个键」改为「一份 / 8 个键」。
- `contracts/css-modules.d.ts`：注释由三份 `.module.css` 收敛为一份（只剩 `components/setting-row.module.css`），两条 `declare module` 未动。
- 就地清理残留文案引用：`setting-row.tsx` 头注释与 `i18n/shell-text.ts` 头注释里对已删卡壳的描述改写为不依赖已删符号的表述（`shell-text.ts` 本身及 `SHELL_KEY` 面保留，`plugin-config-page-text.ts` 仍依赖它）。
- 未改任何测试、未改其它包 src、未 `git add` / 未提交。`oxfmt --check packages/dsh-plugin-shared/src` 与 `oxlint … packages/dsh-plugin-shared/src` 均 RC=0。

## 证据明细

**1. 共享包 src-only typecheck**

- 票面命令 `pnpm -C packages/dsh-plugin-shared exec tsc -p tsconfig.build.json --noEmit` → `error TS5058: The specified path does not exist: 'tsconfig.build.json'.`（`RC=1`）。**该包没有 `tsconfig.build.json`**：它是 private 包、`package.json` 无 `build` 脚本；八个发布包才有此文件（`git ls-tree HEAD packages/dsh-plugin-shared` 也确认只有 `tsconfig.json`）。这与票面「src-only」的意图不符，属票面与工作树的读数差。
- 等价取证（未在包内新建文件、未越界）：用临时配置 `/tmp/tsconfig.shared-src.json` 扩展包内 `tsconfig.json`，`include` 覆盖为 `src/**/*.ts{,x}`、`typeRoots` 指回包内 `node_modules/@types`；`pnpm -C packages/dsh-plugin-shared exec tsc -p /tmp/tsconfig.shared-src.json --noEmit` → **`RC=0`，零诊断**。`tsc --listFiles` 实测纳入 24 个 `src` 内 `.ts/.tsx`、`tests` 0 个。原始输出：`task-back/logs/impl-5.1-src-typecheck.log`（含票面命令的 TS5058 与等价命令的 RC=0）。

**2. 迁移冒烟（两包 src-only 实证）**

- `pnpm -C packages/dsh-cost-panel typecheck` → `RC=2`，唯一错误：`tests/client/components/settings/settings.spec.tsx(31,3): error TS2305: Module '"@heavenzhen999/dsh-plugin-shared/client"' has no exported member 'PLUGINS_SETTINGS_ITEM_SLOT'.`
- `pnpm -C packages/dsh-open-design-mcp typecheck` → `RC=2`，唯一错误：`tests/client/components/settings/register.spec.tsx(25,3): error TS2305: … no exported member 'PLUGINS_SETTINGS_ITEM_SLOT'.`
- 两包的红都只落在 **tests**、且都是本票删掉的旧子槽常量（测试面清理归 5.3）；两包 `src` 的专属实证：`pnpm -C packages/<pkg> exec tsc -p tsconfig.build.json --outDir /tmp/t51-<pkg>-types`（include 仅 `src/**`）→ **两包均 `RC=0`**。这证明迁走 6 个类型没有弄坏消费方 src（cost-panel 的 `SettingsPathOp` / `SettingsScopeFace` / `FieldStatus` / `rowStatusTextOf`、open-design 的 `SettingsPathOp` / `SettingsScopeFace` 均解析通过）。原始输出：`task-back/logs/impl-5.1-cost-panel-typecheck.log`、`impl-5.1-open-design-typecheck.log`。

**3. 零命中**

`grep -rn "registerPluginsSettingsCard\|ensurePluginsSettingsTab\|PLUGINS_SETTINGS_CARD_ORDER\|PLUGINS_SETTINGS_ITEM_SLOT\|SettingsCardShell\|PluginsSettingsTab\|HEAVEN_PLUGINS_TAB\|PLUGINS_SETTINGS_TAB_" packages/dsh-plugin-shared/src` → 0 行（`RC=1`）。另核 `settings-card-shell` / `plugins-settings-tab` / `plugins-settings-seat` 三个已删模块的路径字符串在 `shared/src` 内同样 0 行。

**4. 桶面核对**

- 不再转出：上述 8 组禁词在 `src/client/index.ts` 0 行（`RC=1`）；`SETTINGS_PLUGINS_TAB_SLOT`、`PluginsLocaleFace` / `PluginsSettingsCtxFace` / `PluginsSlotsFace` / `PluginsSettingsTab*` 亦已随块删除。
- 仍存活：`registerBundleConfigPage`（index.ts:54）、`ConfigCardProps`（:58）、`PluginConfigPage`（:69）、`ConfigPageKey`（:75）、`SettingsFieldRow`（:20）；新家转出 `rowStatusTextOf` / `FieldStatus`（:10）与四类型（:12-18）。

**5. 共享包测试（必红，5.2 作业面）**

`pnpm -C packages/dsh-plugin-shared test` → `RC=1`，`Test Files 6 failed | 17 passed (23)`、`Tests 3 failed | 235 passed (238)`。失败文件清单与每个文件红的原因：

1. `tests/client/shell-css-consistency.spec.ts` — 样式守卫仍列三份模块，读 `src/client/components/settings/settings-card-shell.module.css` 报 `ENOENT`（5.2 收敛为一份）。
2. `tests/client/behaviors/plugins-settings-seat.spec.ts` — `Cannot find module '…/src/client/behaviors/plugins-settings-seat.ts'`（被测源码已删）。
3. `tests/client/components/plugins-settings-tab.spec.tsx` — 无法解析导入 `…/src/client/components/plugins-settings-tab.module.css`（Tab 组件与样式均已删）。
4. `tests/client/components/settings/settings-card-shell-path.spec.tsx` — 无法解析导入 `…/src/client/components/settings/settings-card-shell.tsx`（卡壳已删）。
5. `tests/client/components/settings/settings-card-shell.spec.tsx` — 无法解析导入 `…/src/client/components/settings/settings-card-shell.module.css`（卡壳样式已删）。
6. `tests/client/contracts/slot-names.spec.ts` — 3 条断言红：两个已删槽常量取值为 `undefined`（期望 `'heaven.plugins.settings.item'` / `'settings.plugins.tab'`），槽名去重计数 11 ≠ 12（常量表已由 12 条变 10 条）。

以上均为 5.2 的既定作业面，本票未修。原始输出：`task-back/logs/impl-5.1-test.log`。

## 边界与未决疑点

- **边界**：改动只落在 `packages/dsh-plugin-shared/src/**` 与 `task-back/`；未改任何 `tests/**`、未改其它包 src、未动 `tasks.md`、未 `git add` / 未 `git commit`。工作树里 prompt-hub / ui-plus 的既有改动属前序任务，保持原样。
- **疑点 1（票面命令失效）**：`packages/dsh-plugin-shared/tsconfig.build.json` 在 HEAD 与本树均不存在。已按「只含 src」的口径用临时配置取得 `RC=0`；若要求该文件本身落库，属新增构建配置的独立决定，本票未越界新建。
- **疑点 2（按票面「逐字含注释」的代价）**：四类型 JSDoc 原文引用了已删的 `normalizeTarget` / `pathKey` / `statusOf` / `PathWriterFace`，`rowStatusTextOf` 注释也保留「壳 chrome」措辞。按「逐字（含注释）搬过去 / 连注释搬过去」执行后，这些成为文档层悬空引用（不影响编译与验收）。是否就地改写请裁决。
- **疑点 3（正则覆盖）**：票面零命中的 `PLUGINS_SETTINGS_TAB_` 前缀并不覆盖 `SETTINGS_PLUGINS_TAB_SLOT`（顺序不同），该常量已按票面正文一并删除；`SETTINGS_PLUGIN_ITEM_SLOT` 保留。
