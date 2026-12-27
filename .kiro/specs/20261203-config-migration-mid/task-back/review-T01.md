---
STATUS: APPROVED
TASK: T01
RC: 0
EVIDENCE: task-back/baseline-T01.log
---

## 核实明细

### 1. 改动面与边界（Critical 判据）
- `git status --porcelain` 全程仅一行 `?? .kiro/specs/20261203-config-migration-mid/`：无 `src/**` / `tests/**` / `README.md` / `docs/**` 改动，无共享包改动，`tasks.md` 1 号票仍为 `- [ ]`（`tasks.md:15`）。
- `git log --oneline -2` 仍为 `09bf4468 / 62c33365`，无新提交。边界：WITHIN。
- `task-back/` 结构齐备（`impl-T01.md`、`baseline-T01.log`、`logs/` 四个 `.log`）。

### 2. 证据真实性（自跑对表）
- `pnpm install --frozen-lockfile` 自跑：`RC=0`，`Scope: all 10 workspace projects / Already up to date`，与 `baseline-T01.log:11-15` 同形。
- `pnpm check:repo` 自跑：`RC=0`，输出逐字同 `baseline-T01.log:112`（扫描 23 段 / 9 包），与 `logs/check-repo-T01.log` 一致。
- 三包测试**未重跑**（按派发约束），改核对日志：`test-dsh-figma-mcp-T01.log:59-64` 18 files/457 tests/RC=0；`test-dsh-open-in-editor-T01.log:44-49` 31/638/RC=0；`test-dsh-git-worktree-T01.log:234-239` 39/905/RC=0 —— 与声明 457/638/905、失败 0 全部对上。
- 「每路径一行」成立：`baseline-T01.log:70-97` 三张表每路径一行，含 0 命中行（`dsh-open-in-editor` README、`dsh-git-worktree` tests）。

### 3. 旧子槽名命中重算（未信任报告）
自跑 `grep -rnE 'heaven\.plugins\.settings\.item|registerPluginsSettingsCard|ensurePluginsSettingsTab|PluginsSettingsTab'`：
- figma 9 命中（src 3 路径 1/1/5、tests 1、README 1）、open-in-editor 10（6/2/2、README 0）、git-worktree 9（1/7、tests 0、README 1）→ **28**，与 `baseline-T01.log:99` 一致；行号逐条对上（如 figma `register.ts` 2,6,18,57,63）。
- `docs/limits`：figma-mcp.md:86、open-in-editor.md:11、git-worktree.md:14 各 1 → **3**，一致。

### 4. 共享契约核对复核（逐项落源码）
- `BundleConfigPageOptions` 四字段 `packageName/namespace/fields/card`：`plugins-config-slot.ts:62-69`；函数 `:81` → 一致。
- `ConfigCardProps` = `{ state, actions, t }`：`plugin-config-page.tsx:80-84`（`state:81`、`actions:82`、`t:83`）→ 一致。
- `ConfigFieldKind` 七值含 `'boolean'`：`config-field-specs.ts:39`，判别联合 `:71-86`（`boolean` 于 `:71`）→ 一致。
- `SettingsFieldRowProps`：`settings-field-row.tsx:62-91`，九 props `spec/value/text/invalid/disabled/labels/t/onEdit/onReset` 全在 → 一致。
- `isDraftAtDefault(spec, text)`：`config-field-specs.ts:250` → 存在且形如声明 → 一致。
- 结论「签名无变化、未触发 design `Revalidation Triggers` 第 1、2 条」为真（`design.md:52` 触发条件即这三处签名）。

### 5. M1 先例（`dsh-cost-panel`）
- 注册点 `register.ts:29`（`ConfigCardProps` 导入）/`:75`（`CostPanelSettingsCardSeat(props: ConfigCardProps)`）/`:79`（`registerBundleConfigPage(ctx, {...})`）→ 一致。
- 行标签 `cost-panel-settings-card.tsx:104-105` = `t(KEY.settingsResetDefault)` / `t(KEY.settingsInvalidValue)`；字典 `i18n/index.ts:275` 逐字「恢复默认」、`:416` `Restore default`、键名 `:109-110` → 一致。
- 三包 `settingsResetDefault|settingsInvalidValue` 命中数 0/0/0（`grep -c` 于各自 `src/client/i18n/index.ts`）→ 报告属实。
- M1 已迁三包确实改走 `registerBundleConfigPage`（cost-panel / session-notification / open-design-mcp）→ 聚合 Tab 结论属实。

### 6. 三包配置键 / 默认值 / 出处
- figma：`CONFIG_DEFAULTS{enabled:false}` `src/shared/config.ts:54-56`、`ENTRY_ID:33`、`PACKAGE_NAME:36`、`ConfigValues:49-51` → 与票面括注一致。
- open-in-editor：`CONFIG_DEFAULTS` 三键全 `true` `src/shared/config.ts:56-60`；NS `i18n/index.ts:244`；包名 `package.json:2` → 一致。
- git-worktree：四键全 `true`（`worktree-switches.ts:33-36`）、NS `i18n/index.ts:25`、包名一致 → 内容一致；**行号漂移**见发现 1。
- 字段表模块 `figma-mcp-fields.ts` / `open-in-editor-fields.ts` / `worktree-fields.ts` 确不存在（`settings/` 目录实测）→ 报告属实。

### 7. 聚合 Tab 现状
- `PLUGINS_SETTINGS_CARD_ORDER` `plugins-settings-seat.ts:64-73` 八卡、与列出的 order 值逐项一致。
- 仍调 `registerPluginsSettingsCard` 的包实测 5 个：figma-mcp / open-in-editor / git-worktree / prompt-hub / ui-plus → 一致。

### 8. 需求 3.4 承接位置（可复核性）
- `plugin-config-page.tsx:307-308` 在 `status === 'unavailable'` 前截住并 `createElement(DefaultValuesPage, …)`；`:338` 函数入口；`:378` 出 `role='status'` 的范围说明（键 `CONFIG_PAGE_KEY.unavailableScope`）；文案 `plugin-config-page-text.ts:49-50`、键声明 `:30`。
- 既有测试标题逐字对上：`plugin-config-page.spec.tsx:347`「快照不可用时不早退…」、`:370`「注册期就没有 configForms 时…」、`:384` 起不可用分支草稿仍可编辑。承接位置写到文件/函数/断言三级，非「共享层已有」一句。
- 需求原文（`requirements.md:46,49`）＝键名/类型/默认值不变、无法解析回退默认值并可修提示，与本票判据对应。

### 发现（均不阻断）
1. **Suggestion** — `baseline-T01.log:58` 的行号漂移：`WORKTREE_SWITCH_KEYS` 实际在 `worktree-switches.ts:13-18`（记 `:18-23`，`:18` 只是 `] as const`），`WORKTREE_SWITCH_DEFAULTS` 实际 `:32-37`（记 `:33-38`，该文件共 37 行）。路径、常量名、键序与默认值本身都正确，仅行区间偏差；建议改为 `:13-18` / `:32-37`。
2. **Suggestion** — 判定读数口径与 `tasks.md:7` 不同：该行要求「旧子槽名的判定读数一律用 `grep -rn 'heaven\.plugins\.settings\.item'`」，而日志（`:66,:99`）用四 token 并集计得 28。单用规定 token 实测为 figma 5 / open-in-editor 4 / git-worktree 4（src+tests+README 合计 13）+ `docs/limits` 3，与 28 不可直接对表。日志已显式声明 token 集合、改写用途上并集是正确超集，故不阻断；建议补一列「仅 `heaven.plugins.settings.item`」计数，供后续 4.x/7.1 对表。
3. **FYI** — `task-back/impl-T01.md:2` 写 `STATUS: DONE`，与派发口收到的 `READY_FOR_REVIEW` 不一致（内容与证据无误）。

### 机械检查
- Tests：PASS（`pnpm check:repo` RC=0 自跑；三包 test 以落盘日志核对，未重跑）
- TBD/TODO grep：CLEAN（`task-back/*.md`）
- Secrets grep：CLEAN
- Static checks：N/A（本任务无代码改动）
- Boundary：WITHIN（仅 `{spec}/task-back/`）
- Boundary audit：CLEAN（无共享包改动、无新隐藏依赖、无提交）
- RED phase：N/A（基线读数票，非行为类）
