---
STATUS: DONE
VERDICT: APPROVED
TASK: 3.1 新旧入口并存校验（窄范围复审 b 轮）
RC: 0
EVIDENCE: task-back/review-3.1b.md
---

## 结论

上轮唯一阻断项 B1 已闭环：六条新用例 + CP G4 / ODM C1 / SN G1b 的 `locale` 期望全部改成字面量且逐字等于各包真实 NS 与 `cordis.patch.yml` 的条目 id；ui-plus 补上了钉值断言。上轮 M3（ui-plus `NS` 改错值）本轮复跑**变红**（1 failed | 191 passed）。承接项 S1 已闭环：PH 零侧改为「配置类槽合计 = 1」，独立变异（给 PH 加一条 `plugins.row.config` 注册）**变红**。无越界：本任务足迹仅 8 个 `packages/*/tests/**` 文件；三包与五包 `src/**` 无本任务形状的内容变化。抽验回退项（给已迁包加回 `registerPluginsSettingsCard`）**变红**。必修项 0 条。

## 1. 上轮驳回项逐条复核

| 原发现 | 现状 | 读数 / 证据 |
| --- | --- | --- |
| B1-a 六条新用例 `locale: NS` 自证 | 六处全部字面量，值与 `src/client/i18n/index.ts` 的 NS 及 `cordis.patch.yml` 的 `id:` 逐字相同 | CP `settings.spec.tsx:1277` `'heavenzhen999-dsh-cost-panel'`；figma `register.spec.ts:88` `'…-figma-mcp'`（NS = `ENTRY_ID`，值同为该串）；gw `settings-register.spec.tsx:240` `'…-git-worktree'`；OIE `client-index.spec.ts:393` `'…-open-in-editor'`；PH `index.spec.ts:777` `'…-prompt-hub'`；ui-plus `register.spec.ts:148` `'…-ui-plus'`。八包 `cordis.patch.yml` 的 `id:` 与上述字面量逐字一致 |
| B1-b CP G4 / ODM C1 / SN G1b 依赖他处钉值 | 三处均改为字面量 | CP G4 `toMatchObject({ key, locale: 'heavenzhen999-dsh-cost-panel' })`；ODM `register.spec.tsx:214` `expect(entry!.meta.locale).toBe('…-open-design-mcp')`；SN `client-inject.spec.ts:467` `expect(page.locale).toBe('…-session-notification')` |
| B1-c ui-plus 全仓无第二处钉值 | 用例内新增 `expect(NS).toBe('heavenzhen999-dsh-ui-plus')`，值与真值一致 | ui-plus `register.spec.ts:140`；变异 A 即在该行变红 |
| S1 PH 零侧形状偏弱，第三槽可逃逸 | 零侧改为「配置类槽（旧子槽 / `plugins.bundle.config` / `plugins.row.config`）条目合计 = 1」 | PH `index.spec.ts:763-782`；变异 B 红 |
| S2 需求 1.3 与 1.4 判据混用（承接） | 回执 §1 已把 C3（只在一处）与 C4（两处同源）分列，测试注释亦点明 1.4 的载体是字面量 | impl-3.1 §1 表；六条用例注释 |

### 变异 A（上轮 M3 复现，必红项）

`ui-plus/src/client/i18n/index.ts` 的 `NS` 改 `'heavenzhen999-dsh-ui-plus-WRONG'`：

```
$ pnpm -C packages/dsh-ui-plus test          # 变异态
 FAIL  tests/client/components/settings/register.spec.ts > … > 并存校验：聚合子槽恰一条、按包配置槽零注册
AssertionError: expected 'heavenzhen999-dsh-ui-plus-WRONG' to be 'heavenzhen999-dsh-ui-plus'
      Tests  1 failed | 191 passed (192)
RC=1
```

复原后 `md5 = b54db0dfeee253f5c2cd3a86eb4918e0`（与 review-3.1 记录同值），复跑 **192 passed**。上轮此处 192/192 全绿，本轮已变红。

## 2. 变异自证（独立复跑，均 `cp → 改 → 跑 → cp 回 → md5`）

| 编号 | 变异 | 目标 | 期望 | 实测 |
| --- | --- | --- | --- | --- |
| A | ui-plus `NS` → `'…-WRONG'` | ui-plus | 红（守 1.4） | **1 failed \| 191 passed**，红在 `expect(NS).toBe(...)`；复原 md5 同上 |
| B | PH `registerPromptHubSettingsCard` 内加一条 `plugins.row.config` 注入 + 同槽注册 | prompt-hub | 红（咬第三槽） | **1 failed \| 534 passed**：`expected [ {…}, {…} ] to have a length of 1 but got 2`；复原 md5 `25c8613e7f30abffa1b5b73cfc8fbb45`（与上轮记录同值） |
| C | CP `registerSettingsCard` 内加回 `registerPluginsSettingsCard(...)`（id/order/localeNs 齐） | cost-panel（已迁） | 红（回退抽验） | **48 failed \| 1992 passed**；G4 FAIL：`expected [ 'settings.plugins.tab', …(2) ] to deeply equal [ 'plugins.bundle.config' ]`；复原 md5 `7d24df2452fd3703910f56d8406a6b1a`（同值） |

复原后基线复跑：ui-plus **192 passed**、PH **535 passed**、CP **2040 passed**，均 RC=0（回到量产读数）。

## 3. 越界与回退核对

**足迹（只增测试面）**：本任务二次整改窗口（19:48:20–19:48:44）内被改的测试文件恰 8 个，与回执 FILES_CHANGED 逐条对上：CP `settings.spec.tsx`、figma `register.spec.ts`、gw `settings-register.spec.tsx`、OIE `client-index.spec.ts`、PH `index.spec.ts`、ui-plus `register.spec.ts`、ODM `register.spec.tsx`、SN `client-inject.spec.ts`。同窗 19:50:37 另有 CP/ODM/SN `version.spec.ts` 与 SN `package-assets.spec.ts`，及 `src/version.ts` 的 0.13.0 / 0.2.0 / 0.8.0 改动——属并行 3.2 版本收口代理，不计入本票。

**src 零改动（内容面）**：上轮 review-3.1 记录的六处变异触点 md5 本轮逐一复算，全部同值——ODM i18n `d4a3125a…`、ui-plus register `ea1e57a7…`、SN i18n `5b823a56…`、CP register `7d24df24…`、PH register `25c8613e…`、ui-plus i18n `b54db0df…`。这六处的 mtime 落在 19:40–19:57（本任务与本次评审的变异/复原所致），内容与整改前一致。五个未迁包 `src/**` 的 `git status --porcelain` 为空；`packages/*/src` 中无「并存校验」形状的标记（`grep 并存校验 packages/*/src` 零命中）。

**回退项仍在**：
- 三包零注册仍跑真实注册函数：CP G4 调 `src/client/components/settings/register.ts` 的 `registerSettingsCard`（`settings.spec.tsx:70` 导入）；ODM `registerConfigPage`、SN `apply` → 真实 cordis 树；三者用例全绿。
- 五包聚合注册仍在：figma `register.ts:57`、gw `register-settings-card.ts:86`、OIE `client/index.ts:249`、PH `settings/register.ts:88`、ui-plus `settings/register.ts:75`，五条新用例全绿。
- `design.md:37` Out of Boundary 首条原文仍在（聚合组件 / 席位 / `PLUGINS_SETTINGS_CARD_ORDER` 活到最后一个包迁完）；order 表 8 条含三包死条目（`session-notification:30` / `cost-panel:70` / `open-design-mcp:90`），`plugins-settings-seat.ts` 无未提交改动。
- 边界零溢出：五包 `src/**` 零改动；`tasks.md` 3.1 仍为 `[ ]`（评审通过前不勾）。

## 4. 机械读数

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | RC=0，319 passed |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，2040 passed |
| `pnpm -C packages/dsh-open-design-mcp test` | RC=0，296 passed |
| `pnpm -C packages/dsh-session-notification test` | RC=0，239 passed |
| `pnpm -C packages/dsh-ui-plus test` | RC=0，192 passed |
| `pnpm -C packages/dsh-prompt-hub test` | RC=0，535 passed |
| `pnpm -C packages/dsh-figma-mcp test` | RC=0，457 passed |
| `pnpm -C packages/dsh-git-worktree test` | RC=0，905 passed |
| `pnpm -C packages/dsh-open-in-editor test` | RC=0，638 passed |
| typecheck（上述 9 包） | 各 RC=0，无输出 |
| `.only` / `.skip` / `.todo` / `xit` / `xdescribe`（8 文件） | 0 命中 |
| `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`（8 文件） | 0 命中 |
| 密钥形态（`sk-*` / `ghp_` / `AKIA` / `BEGIN PRIVATE`） | 0 命中 |
| `pnpm exec oxfmt --check` 8 文件 | All matched files use the correct format（9ms / 8 files） |

## 5. 必修项

0 条。可进入任务勾选与下一任务（3.2 版本收口由并行代理承接）。
