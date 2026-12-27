---
STATUS: DONE
VERDICT: REJECTED
TASK: 3.1 新旧入口并存校验
RC: 0
EVIDENCE: task-back/review-3.1.md
---

## 结论

六条新用例都跑在**真实注册函数**上（各包自己的 `registerSettingsCard` / `registerUiPlusSettingsCard` / `apply`），不是常量互比：本次独立复跑的两个变异都红（M1 摘掉 prompt-hub 的聚合注册 → 5 failed；M2 给 cost-panel 加回一条 `registerPluginsSettingsCard` → G4 红，`injectCalls` 收到 `['settings.plugins.tab','heaven.plugins.settings.item','plugins.bundle.config']`）。CONCERN ①（五包仍走聚合面、三包无残留注册）逐包复核成立，CONCERN ②（`PLUGINS_SETTINGS_CARD_ORDER` 死条目）按 design.md:37 原文成立。

驳回只有一条实质原因：**判据 C4（注册项 `locale` 与包内既有 `NS` 常量同一，作为需求 1.4「同一份已保存配置」的载体）在六条新用例里一律写成 `locale: NS`**，即引用同一常量自证。其中 ui-plus 全仓没有第二处钉值，把 `NS` 改成错值后 **192/192 全绿**（M3）——需求 1.4 在该包上零守护。修复面很小：把断言值写成字面量。

## 1. 机械读数

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | RC=0，**319 passed** |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，**2040 passed**（变异复原后复跑同值） |
| `pnpm -C packages/dsh-open-design-mcp test` | RC=0，**296 passed**（同上） |
| `pnpm -C packages/dsh-session-notification test` | RC=0，**239 passed**（同上） |
| `pnpm -C packages/dsh-git-worktree test` | RC=0，**905 passed** |
| `pnpm -C packages/dsh-prompt-hub test` | RC=0，**535 passed**（变异复原后复跑同值） |
| `pnpm -C packages/dsh-figma-mcp test` | RC=0，**457 passed**（任务未要求，追加跑） |
| `pnpm -C packages/dsh-ui-plus test` | RC=0，**192 passed**（变异复原后复跑） |
| typecheck（shared / CP / ODM / SN / gw / PH） | 各 **RC=0**（`$ tsc --noEmit` 无输出） |
| 六条新用例单跑（`vitest run -t '并存校验'`） | 各 **1 passed \| 其余 skipped**，用例确实被收集 |
| `.only` / `.skip` / `it.todo` / `xit` / `xdescribe`（6 个改动文件） | **0 命中** |
| `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`（同上） | **0 命中** |
| 密钥形态（`sk-*` / `ghp_` / `AKIA` / `BEGIN PRIVATE`） | **0 命中** |
| `pnpm exec oxfmt --check` 六文件 | **All matched files use the correct format**（9ms / 6 files） |
| 边界 | **WITHIN**：足迹 6 文件全在 `packages/*/tests/**` |
| 整体工作树 | `git status --porcelain` 开工 127 条、收工 127 条，与变异前一致 |

## 2. 判据 → 实现位 → 用例

| 判据 | 实现位（真实注册路径，读码确认） | 用例 | 本次复核 |
| --- | --- | --- | --- |
| C1 三包在聚合子槽零注册、零读声明 | CP `registerSettingsCard`（`settings/register.ts:79` → `registerBundleConfigPage`）；ODM `registerConfigPage`（`register.ts:48`）；SN `apply`（`client/index.ts:286`） | CP **新 G4**（`settings.spec.tsx:1248`）：`specCalls===[]`、`injectCalls===[bundle]`、`registered` 名不含旧槽；ODM 既有「同一提交内卸旧」：`specReads===[]` + 零旧槽条目；SN 既有 G1b（真 cordis 树）：`specCalls.length===0`、`injectCalls===[bundle]`、`registrations.length===1` | **成立**；M2 证明 CP 侧可红 |
| C2 五包仍注册进聚合子槽 | figma `register.ts:57`、gw `register-settings-card.ts:86`、OIE `client/index.ts:249`、PH `settings/register.ts:88`、ui-plus `settings/register.ts:75` | figma `register.spec.ts:65`、gw `settings-register.spec.tsx:230`、OIE `client-index.spec.ts:381`、PH `index.spec.ts:758`、ui-plus `register.spec.ts:131` | **成立**；M1 证明 PH 侧可红 |
| C3 同一配置项只渲染一处 | 同上 | 六条用例均以「inject 集合全等 + 注册名全等」做**总划分**断言 | **对需求 1.3 成立**；M4 证明零侧不是恒真。但它守的是「不再出现第二条路径」，不是需求 1.4 的正向证据 |
| C4 注册项命名空间 = 包内既有常量 | 三包 `registerBundleConfigPage({ namespace: NS })`；五包 `registerPluginsSettingsCard({ localeNs: NS })` | 六条用例一律 `locale: NS` | **不成立**（见 §5 B1） |

## 3. 变异自证（本次评审独立复跑）

变异一律 `cp → 改 → 跑 → cp 回 → md5 比对`；未用 `git checkout --`；只碰测试或注册调用点，未改业务逻辑。

| 编号 | 变异 | 目标 | 期望 | 实测 |
| --- | --- | --- | --- | --- |
| M1 | 摘掉 `registerPromptHubSettingsCard` 末尾的 `return registerPluginsSettingsCard(...)`（改 `return undefined`） | prompt-hub（未迁，复跑实现者 ui-plus 同类变异） | 红 | **5 failed \| 530 passed**；首条 FAIL 即新用例：`expected [] to deeply equal [ { id:'prompt-hub', locale:'heavenzhen999-dsh-prompt-hub', name:'heaven.plugins.settings.item', order:100 } ]` |
| M2 | 在 CP `registerSettingsCard` 里加回一条 `registerPluginsSettingsCard(ctx,{id:'cost-panel',order:70,localeNs:NS,scope:{},card:…,tab:undefined})` | cost-panel（已迁） | 红 | **48 failed \| 1992 passed**；G4 FAIL：`expected [ 'settings.plugins.tab', …(2) ] to deeply equal [ 'plugins.bundle.config' ]`，实收三条含旧子槽 |
| M3 | `ui-plus/src/client/i18n/index.ts` 的 `NS` 改 `'heavenzhen999-dsh-ui-plus-WRONG'` | ui-plus | 应红（守 1.4） | **192 passed 全绿** ← 缺口 |
| M4 | 给 ui-plus 加一条 `registerBundleConfigPage({packageName,namespace:NS,fields:[],card})` | ui-plus | 红（零侧灵敏度） | **1 failed \| 191 skipped**（`-t 并存校验`）→ 红 |
| M5 | `open-design-mcp` 的 `NS` 改 `'…-WRONG'` | ODM | 应红 | **1 failed \| 295 passed**：`tests/client/i18n/locales.spec.ts > NS 与 cordis.patch.yml 的条目 id 逐字一致` → 已被他处守护 |
| M6 | `session-notification` 的 `NS` 改 `'…-WRONG'` | SN | 应红 | **1 failed \| 238 passed**：`client-inject.spec.ts > G3b`（断言 registered 含 `LOCAL_NS` 字面量）→ 已被他处守护 |

复原核对（md5 前后逐字相同）：

- `dsh-prompt-hub/src/client/components/settings/register.ts` = `25c8613e7f30abffa1b5b73cfc8fbb45`
- `dsh-cost-panel/src/client/components/settings/register.ts` = `7d24df2452fd3703910f56d8406a6b1a`
- `dsh-open-design-mcp/src/client/i18n/index.ts` = `d4a3125a332bd06b23c188fcd78c2828`
- `dsh-ui-plus/src/client/i18n/index.ts` = `b54db0dfeee253f5c2cd3a86eb4918e0`
- `dsh-ui-plus/src/client/components/settings/register.ts` = `ea1e57a76cdb28caa552e41becfde72f`
- `dsh-session-notification/src/client/i18n/index.ts` = `5b823a564100d1cb9390ebe764b42476`

复原后五包 `src` 目录 `git status --porcelain` 为空；复跑基线回到量产绿（CP 2040 / PH 535 / ODM 296 / SN 239 / ui-plus 192）。

## 4. 逐包引用归属（CONCERN ① 复核）

代码面引用（注释提及不计）：

| 包 | 迁移状态 | `registerPluginsSettingsCard` | `registerBundleConfigPage` | 旧槽常量 | 结论 |
| --- | --- | --- | --- | --- | --- |
| dsh-figma-mcp | 未迁 | `client/settings/register.ts:57` | 无 | `contracts/slot-contract.ts:16`（仅常量转出） | 聚合面 |
| dsh-open-in-editor | 未迁 | `client/index.ts:249` | 无 | 无（走 shared） | 聚合面 |
| dsh-git-worktree | 未迁 | `client/settings/register-settings-card.ts:86` | 无 | 无 | 聚合面 |
| dsh-ui-plus | 未迁 | `client/settings/register.ts:75` | 无 | 无 | 聚合面 |
| dsh-prompt-hub | 未迁 | `client/settings/register.ts:88` | 无 | 无 | 聚合面 |
| dsh-cost-panel | 已迁 | 无（仅头注提及） | `client/settings/register.ts:79` | 无 | 按包槽 |
| dsh-open-design-mcp | 已迁 | 无 | `client/settings/register.ts:48` | 无 | 按包槽 |
| dsh-session-notification | 已迁 | 无 | `client/index.ts:286` | 无 | 按包槽 |

没有任何包同时出现两条注册路径，也没有「其实已迁但仍在聚合面」的包 → **CONCERN ① 成立**。

## 5. 判断项裁决

### B1（阻断）C4 命名空间断言是自证

六条新用例的对应断言逐条为：CP `toMatchObject({ key: PACKAGE_NAME, locale: NS })`（`settings.spec.tsx:1277`）、figma `toMatchObject({ …, locale: NS })`、gw `toMatchObject({ …, locale: NS })`、OIE `toMatchObject({ …, locale: NS })`、PH `toEqual([{ …, locale: NS }])`、ui-plus `toMatchObject({ …, locale: NS })`。`NS` 均从包内 `src/client/i18n/index.ts` 导入。

- 它只能证明「注册项用了 NS」，不能证明「NS 是 profile 条目 id」。需求 1.4 的可执行载体恰是这个字面量。
- 其余七包靠**他处钉值**传递成立：CP `client-inject.spec.ts:318` 字面量、ODM `i18n/locales.spec.ts:136` 对 `cordis.patch.yml`、SN `client-inject.spec.ts` G3b 对 `LOCAL_NS` 字面量、figma `bundle-entry-id.spec.ts:18` 对 `cordis.patch.yml`、gw `client-index.spec.ts:1446`、OIE `client-index.spec.ts:410` + `i18n/locales.spec.ts:140`、PH `smoke.spec.ts:69` 字面量。
- **ui-plus 没有任何他处钉值**：`tests/smoke.spec.ts` 只有 `toBe(NS)`，`tests/behaviors/config.spec.ts` 头注明写「本文件不断言它」。M3 实测：`NS` 改错值后 192/192 全绿。
- 后果：ui-plus 的 NS 一旦漂移，配置页读的是不存在的命名空间 → 走需求 3.4 的 `unavailable` 回退（字段默认值），并存期两处会各读一份配置。任务书对这一条的要求是「断言值写死在用例里（不引用同一常量自证）」，未满足。

### S1（承接，非阻断）PH 用例的零侧形状弱于其余五包

PH 的 harness 不记录 `inject` 槽名，用例只做「`items` 里旧子槽恰一条 + `items` 里无 bundle 一条」。若将来给 PH 加 `plugins.row.config` 注册而忘了摘聚合卡，该用例仍绿；其余五包的「`inject` 集合全等」可以咬住（M4 已证）。建议 PH 的 harness 记录 inject 槽名，或断言「配置类槽（旧子槽 / `plugins.bundle.config` / `plugins.row.config`）条目合计 = 1」。

### S2（FYI）CONCERN ③ 的裁决

未迁包「按包槽零注册」半边**不是恒真**：M4 给 ui-plus 加一条 bundle 注册即红。它守的是「第二路径不出现」，对需求 1.3（只在一处）够用；但需求 1.4（两处同源）今天没有并存样本，正向证据只能来自「命名空间字面量钉死」（B1）加上末批并存期的实测。回执里应把「只渲染一处」与「两处读同一份」分列，不要用前者当后者的证据。

### S3（FYI）CONCERN ② 成立

design.md:37 原文把「聚合 Tab 组件、席位模块、`PLUGINS_SETTINGS_CARD_ORDER` 的去留」列入 Out of Boundary，并写明「它们必须活到最后一个包迁完，本 spec 只停止在新路径上引用它们」。表内 9 条（含 `session-notification:30` / `cost-panel:70` / `open-design-mcp:90`）保留正确，且 §4 证明无包再读它。

## 6. 边界

- **WITHIN**：足迹 6 文件全在 `packages/*/tests/**`（CP `settings.spec.tsx`、figma `register.spec.ts`、gw `settings-register.spec.tsx`、OIE `client-index.spec.ts`、PH `index.spec.ts`、ui-plus `register.spec.ts`），与 impl 回执所列一致。
- 五个未迁包 `src/**`：`git status --porcelain` 为空（变异后复核同）。
- 三个已迁包 `src/**`：有未提交改动，但均为 1.x/2.x 前序任务产物（`config-fields.ts` / `fields.ts` 等新增面、卡壳与注册点切槽），本任务零 edit；3.1 无业务逻辑，不存在 3.1 形状的 src 改动。
- 未碰 `docs/**`、`scripts/**`、`tasks.md`（3.1 仍为 `[ ]`，符合「评审通过后才勾」）。
- 测试替身未放宽：新用例复用各包既有 fake slots harness，或就地造只实现被调 `spec`/`inject`/`register` 的最小 ctx（CP G4）。

## 7. 必修项

### 阻断（B1）

REMEDIATION（改完重跑即可放行）：

1. 六条新用例把 `locale: NS` 改成字面量：CP `'heavenzhen999-dsh-cost-panel'`、figma `'heavenzhen999-dsh-figma-mcp'`、gw `'heavenzhen999-dsh-git-worktree'`、OIE `'heavenzhen999-dsh-open-in-editor'`、PH `'heavenzhen999-dsh-prompt-hub'`、ui-plus `'heavenzhen999-dsh-ui-plus'`。
2. ui-plus 在同文件补一条钉值断言 `expect(NS).toBe('heavenzhen999-dsh-ui-plus')`（改成字面量后已覆盖，二者留一即可，但该包必须有这一条）。
3. 同口径把 CP G4 与 ODM / SN 既有 C1 用例里的 `locale: NS` 一并改字面量（三包虽已在他处钉值，改后自洽、不依赖跨文件传递）。
4. 复跑：六包 `test`（CP / ODM / SN / figma / gw / OIE / PH / ui-plus 中改到的）+ ui-plus `typecheck`；再复跑 M3（ui-plus `NS` 改错值）**必须变红**，作为该修复的自证。

### 承接（非阻断）

- S1：PH 用例零侧改成「配置类槽条目合计 = 1」（或让 harness 记录 inject 槽名）。
- S2：回执/用例注释里把需求 1.3 与 1.4 的判据分列，避免用「只在一处」代替「两处同源」。
