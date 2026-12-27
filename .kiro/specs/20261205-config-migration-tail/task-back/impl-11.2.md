---
STATUS: DONE
TASK: 11.2
RC: 0
EVIDENCE: task-back/logs/static-after.log; task-back/logs/impl-11.2-build.log; task-back/logs/impl-11.2-test-dsh-plugin-shared.log; task-back/logs/impl-11.2-test-dsh-cost-panel.log; task-back/logs/impl-11.2-test-dsh-figma-mcp.log; task-back/logs/impl-11.2-check-repo.log
NOTE: `pnpm check:repo` 为 RC=1（1 处），唯一红点是已知假阳性 `R-1-CM-RT-14`（`packages/dsh-figma-mcp/src/shared/config.ts` 的 `BRIDGE_VERSION`，已在 `task-back/review-10.3.md` 裁定）；其余规则全绿。四组静态读数本身的 RC 见正文。
---

# 回执：11.2 静态零命中与构建产物核对

## 结论

- **组 1（旧子槽名 + 聚合面标识）判面内 0 命中**：`packages/**`、`docs/limits/**`、根 `README.md` 三个面全零；`docs/standards/**` 与 `历史计划归档` 有命中，按票面属**判面外**，单列不计数。
- **组 2（档位外字号 / 圆角）0 处**：`scan-tiers.mjs --all` 九包 `violations=0`，`档位外声明：0 处`，RC=0。
- **组 3（九包旧版本字面量）lockstep 面 0 残留**；沿革位 2 条（允许保留，逐条列）；另有 **2 处样式表头注释旧版本 → 未归零 + 票号 10.1**（已在 `impl-10.1.md` 末尾回填补记，未改包文件）。
- **组 4（构建产物）0**：`pnpm -r build` RC=0（8 包有构建面，shared 无 lib）；8 包 `lib/**` 旧槽名 / 旧聚合导出 / 各自旧版本均 0；正对照证明 lib 是本次重建产物。
- 关键包 `test`：`dsh-plugin-shared` 249 例、`dsh-cost-panel` 2069 例、`dsh-figma-mcp` 487 例，全 RC=0，构建未打断测试。
- `pnpm check:repo`：RC=1，唯一 `R-1-CM-RT-14` 假阳性；其余（含 `R-2-CM-SHARE-1` / `R-2-CM-SHARE-4`）无报错。

## 四组计数与命令

| 组 | 判面 | 计数 | 命令 | 证据 |
|---|---|---|---|---|
| 1a 旧子槽名 | `packages/**`、`docs/limits/**`、根 `README.md` | 0（`rg` RC=1） | `rg -n -F 'heaven.plugins.settings.item' packages docs/limits README.md`；同形 `settings.plugins.tab` | `static-after.log`「组 1a」 |
| 1b 聚合面标识 | 同上 | 0（`rg` RC=1） | `rg -n -e registerPluginsSettingsCard -e ensurePluginsSettingsTab -e SettingsCardShell -e PluginsSettingsTab -e PLUGINS_SETTINGS_CARD_ORDER -e HEAVEN_PLUGINS_TAB_ID -e HEAVEN_PLUGINS_TAB_ORDER -e PLUGINS_SETTINGS_TAB_ packages docs/limits README.md` | `static-after.log`「组 1b」 |
| 2 档位外字号 / 圆角 | 九包 client 样式表 | 0 | `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs --all` | `static-after.log`「组 2」 |
| 3 九包旧版本 | 10.1 明定五处 lockstep + 根 `README.md` | lockstep 0；沿革位 2；附加 2（票号 10.1） | 逐包 `rg -n -F '<旧版本>' packages/<pkg>/package.json packages/<pkg>/src packages/<pkg>/tests packages/<pkg>/README.md docs/limits/<pkg>.md README.md` | `static-after.log`「组 3」及「组 3 判定」 |
| 4 构建产物 | 8 包 `lib/**` | 0 | 见「构建产物复核」段 | `static-after.log`「组 4」；`impl-11.2-build.log` |

九包旧版本取值：ui-plus 0.5.0 / prompt-hub 0.1.0 / cost-panel 0.13.0 / figma-mcp 0.5.0 / session-notification 0.8.0 / git-worktree 0.15.0 / open-in-editor 0.13.0 / open-design-mcp 0.2.0 / plugin-shared 0.3.1。

### 组 3 逐条判定

**沿革位（允许保留）**

1. `packages/dsh-ui-plus/README.md:98`：「v0.4.0 的两个布尔徽章开关已于 **v0.5.0** 下线」——历史下线说明。
2. `packages/dsh-prompt-hub/README.md:36`：「**骨架期（v0.1.0）**：…」——历史阶段标注。
3. `packages/dsh-plugin-shared/src/version.ts:9`：「共享包的 package.json（**0.1.0**）」——2026-09-11 起既有的说明性示例，非九包 lockstep 面（会随类型打包复制进消费包 `lib`，见组 4 交叉扫说明）。

**未归零（附加，票号 10.1）**

1. `packages/dsh-ui-plus/src/client/components/badge/badge.module.css:1`：`/* dsh-ui-plus v0.5.0 —— 会话头模型徽章的局部样式表。`
2. `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:1`：`/* dsh-ui-plus v0.5.0 —— 仅展开态生效；…`

判据：这两处是样式表头注释，不在 10.1 明定的五处 lockstep 点位内；但 v0.5.0 提交 `a20e03b4` 自述「五处 lockstep 点位与样式表头注释同步」，说明仓惯例要求随版本同步。按票面「命中非零一律回填」处理：**未归零 + 票号 10.1**，已在 `impl-10.1.md` 末尾追加「11.2 静态复核回填」节，本票未改包文件。

## 判面外命中（单列，不参与组 1 计数）

| 模式 | 命中 | 文件数 | 落点 |
|---|---|---|---|
| `heaven.plugins.settings.item` | 33 行 | 16 | `docs/standards/1-client-注册与槽位.md`、`2-client-配置页形态.md`（条款举例 / 修订括注与负例复验）；`历史计划归档` 历史计划 |
| `settings.plugins.tab` | 22 行 | 8 | 同上 |
| 聚合面标识（8 个） | 218 行 | 54 | 同上 |

逐行清单在 `static-after.log`「判面外」段。判定依据：11.2 票面明确 `docs/standards/**` 的修订括注与 `历史计划归档` 的沿革表述不在判面内。

## 构建产物复核（`lib/**`）

- `pnpm -r build`：**RC=0**，构建日志 228 行，8 个包报 `Done`（open-design-mcp / figma-mcp / git-worktree / cost-panel / prompt-hub / session-notification / open-in-editor / ui-plus）。`dsh-plugin-shared` 无 `build` 脚本、无 `lib`（`package.json` 的 exports 直出 `src/**`），无构建产物面。
- 4a 旧子槽名 + 旧聚合导出：8 包 `lib/**` 逐包 0 命中（文件数 75 / 32 / 59 / 28 / 39 / 33 / 20 / 16）。
- 4c 各自旧版本快照：8 包 `lib/**` 逐包 0 命中。
- 正对照（证明是本次重建、不是旧产物）：`lib/client.js` mtime 均为 2026-12-05 20:04:10–11；`lib` 内含新口径标记 `plugins.bundle.config`（cost-panel 6 处 / ui-plus 5 处）。
- 交叉扫说明：对全仓 `lib/**` 一次扫九版本时，唯一额外命中是 `dsh-session-notification/lib/client.js` 内联的 shared `src/version.ts` 注释「package.json（0.1.0）」——即上面沿革位第 3 条，非本包版本、非九包 lockstep 面，判面外。

## `pnpm check:repo` 读数

- RC=1，输出仅 1 行：`packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出`。
- 假阳性说明：该行是 `BRIDGE_VERSION = '0.6.0'`（上游 `@figwright/mcp` 的 bridge 版本、与包版本 0.6.0 撞数）。`review-10.3.md` 已裁定为判据未区分「本包版本 / 上游依赖版本」，并登记规则面待办（判据收窄）。除该条外脚本无其它违规输出，即含 `R-2-CM-SHARE-1` / `R-2-CM-SHARE-4` 在内全部通过。

## 回填结论

- 组 1 / 组 2 / 组 4：0 命中，**无回填**。
- 组 3：lockstep 面 0；附加 2 处样式表头注释 → **回填票号 10.1**（补记落在 `impl-10.1.md` 末尾，未改包文件、未跨票改代码）。
- 5.3 / 9.x：组 1 判面内无新增命中，无需回填。
- 未改 `tasks.md`，未 `git add` / `git commit`。

## 边界与疑点

1. **边界**：本票只写 `task-back/**`；未改任何包文件、未改 `tasks.md`、未 `git add` / `git commit`。`pnpm -r build` 重写了 8 包 `lib/**`（gitignored），属票面要求的动作。
2. **口径提示**：若控制器认为「样式表头注释」应纳入 lockstep 判据，则组 3 读数应记为 2（未归零）而非 0；两种口径的原始命中都在 `static-after.log`「组 3」，本回执按 10.1 明定五处点位口径计 lockstep 0、附加 2 单列。
3. `docs/standards/1-client-locales与样式.md:66` 仍以「共享组件（`SettingsCardShell` / `SettingRow` / `PluginsSettingsTab`）」叙述视觉契约，而这些聚合组件已删除。该文件属判面外、本票未改；建议规则面另立项核对条款是否滞后（不是 11.2 的判据）。
4. 构建输出含 tsdown 的 `external` / `noExternal` 弃用警告（`MODULE_TYPELESS_PACKAGE_JSON` 等），均非红；RC=0。
5. `dsh-plugin-shared` 无 `lib`，其源码会被消费包打包内联（见组 4 交叉扫说明）；「shared 的旧版本快照」实际判面是其 `src/**` 与消费包 `lib` 内联副本，均 0。
