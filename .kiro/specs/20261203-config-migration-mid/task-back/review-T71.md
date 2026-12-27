---
STATUS: APPROVED
TASK: T71
RC: 二轮+终核 · check:repo 0（23 段 / 9 包；文本修正后复跑仍 0）/ build 0 / smoke 0（判据行「零未激活条目」在）/ shared test 0（23 files / 325）/ figma 0（19 / 475）/ oie 0（32 / 645）/ git-worktree 0（40 / 913）/ typecheck ×4 0 / oxlint 0（618 files）/ oxfmt 0（697 files）/ 三包 lib/client.js 旧子槽名 0、lib/** 旧版本号 0 / 全仓 lib 残留 11 文件（三包 3 `.map` + 未迁移消费方 8）/ scripts 0 / HEAD `75241d6d`、暂存空、无 commit·push / **I1 闭合（tasks.md:21·:332 已带例外）· I2 闭合 · S1–S4 全落实**
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/review-T71b-{checkrepo,build,smoke,oxlint,oxfmt,test-dsh-plugin-shared,test-dsh-figma-mcp,test-dsh-open-in-editor,test-dsh-git-worktree,typecheck-*}.log（一轮证据：review-T71-*.log）
---

# T71 评审 · 旧子槽字面量归零与自动门禁

评审对象：`tasks.md` 7.1 段全文、实现回执 `impl-T71.md`、实际改动的 12 个文件（按 mtime 11:10:09–11:17:02 与回执清单逐一对上），以及作为边界来源的 `design.md` 与 `docs/standards/2-common-跨包共享与复制.md`。

基线 HEAD `75241d6d`（`feat(open-in-editor): 配置页字段表与字典键`），工作树未提交、暂存区空。**回执读数一律不采信**：下表读数全部由本评审重跑。评审期只重生成 gitignored 的 `lib/**` 与被 `.git/info/exclude` 排除的 `logs/*.log`，追踪文件零改动（`git status --porcelain` 前后均 78 项）。

## 机械读数表

| 命令 | 我的读数 | 与回执 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | RC=0，`Already up to date`（240ms） | —（回执未报，不判） |
| `pnpm check:repo` | **RC=0**；末行逐字：`check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 一致（「23 段 / 9 包」行与回执逐字相同） |
| 基线日志复算 | `T7.1-checkrepo-baseline.log` 34 行、31 条：`R-1-CM-DOC-6` **5** + `R-2-CM-SHARE-1` **2** + `R-2-CM-SHARE-4` **24** | 一致（回执「31 = 5+2+24」成立；lead 口述的 SHARE-4 ×26 确为 24） |
| `pnpm -r build` | RC=0；首行 `Scope: 9 of 10 workspace projects`，末行 `packages/dsh-session-notification build: Done`，226 行 | 一致 |
| `pnpm smoke` | **RC=0**；判据行逐字：`[5/6] 服务已启动：http://127.0.0.1:57776/?token=***，零未激活条目`；证据行：`验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无` | 一致（回执抄了判据行，非只说 RC=0） |
| `pnpm -C packages/dsh-plugin-shared test` | RC=0，23 files / **325 passed** | 一致；且 `tests/client/components/settings/settings-field-row.spec.tsx` 的 `it(` 由 HEAD 的 41 → 43（+2），**数字变了，新导出确有新用例** |
| `pnpm -C packages/dsh-figma-mcp test` | RC=0，19 files / **475 passed** | 一致 |
| `pnpm -C packages/dsh-open-in-editor test` | RC=0，32 files / **645 passed** | 一致 |
| `pnpm -C packages/dsh-git-worktree test` | RC=0，40 files / **913 passed** | 一致 |
| 四包 `typecheck` | 全部 RC=0 | 一致 |
| `npx oxlint --deny-warnings packages` | RC=0，`Found 0 warnings and 0 errors`（618 files，119 rules） | 一致 |
| `npx oxfmt --check packages` | RC=0，`All matched files use the correct format`（697 files） | 一致 |
| `git rev-parse --short HEAD` / `git diff --cached --name-only` | `75241d6d` / 0 行 | 一致（无 commit/push、暂存空） |
| `git status --porcelain -- scripts/` | 0 行 | 一致（判据面零改动） |

## 逐路径检索复核表（自跑，`grep -rIo` 计处数）

| 路径 | 旧子槽名 | 旧版本号 | 与回执 |
| --- | --- | --- | --- |
| `packages/dsh-figma-mcp/src/**` | 0 | `0.4.3` 0 | 一致 |
| `packages/dsh-figma-mcp/tests/**` | 0 | 0 | 一致 |
| `packages/dsh-figma-mcp/README.md` | 0 | 0（抬头 `v0.5.0`） | 一致 |
| `docs/limits/figma-mcp.md` | 0 | 0 | 一致 |
| `packages/dsh-open-in-editor/src/**` | 0 | `0.12.0` 0 | 一致 |
| `packages/dsh-open-in-editor/tests/**` | 0 | 0 | 一致 |
| `packages/dsh-open-in-editor/README.md` | 0 | 0 | 一致 |
| `docs/limits/open-in-editor.md` | 0 | 0 | 一致 |
| `packages/dsh-git-worktree/src/**` | 0 | `0.14.2` 0 | 一致 |
| `packages/dsh-git-worktree/tests/**` | 0 | 0 | 一致 |
| `packages/dsh-git-worktree/README.md` | 0 | 0 | 一致 |
| `docs/limits/git-worktree.md` | 0 | 0 | 一致 |

票面点名的两处例外逐条核实：
- `packages/dsh-open-in-editor/src/client/components/settings/register.ts:8`「也不再参与聚合 Tab 的席位协商」——实测原文在、语义为迁移后事实，**不改正确**（票面明令）。
- `packages/dsh-git-worktree/src/client/i18n/index.ts:44`——已就地改写为「三键不在本包字典：本包配置页挂宿主按包配置槽 `plugins.bundle.config`，页头标题与描述由宿主取包清单」；余下三个命中的是键名 `settingsTabLabel/settingsTabDesc/settingsTabEmpty` 本身，属否定式说明，非聚合席位口径，**判定成立**。
- `packages/dsh-figma-mcp/README.md:171`：HEAD 该行写 `src/host/config.ts`（不存在），现为 `packages/dsh-figma-mcp/src/behaviors/config.ts`（`ls` 实存），**修正成立**。

## `lib/**` 残留分类判定表（`pnpm -r build` 后实测）

| 文件 | 命中处 | 成因分类 | 判定 |
| --- | --- | --- | --- |
| `dsh-figma-mcp/lib/client.js.map` | 1 | **(b) sourcemap 内联**：`sourcesContent` 内嵌 shared `src/client/contracts/slot-names.ts`，该常量仍被聚合面 `plugins-settings-seat.ts` / `plugins-settings-tab.tsx` 使用 | 本 feature 之外，**可接受** |
| `dsh-git-worktree/lib/client.js.map` | 1 | 同上 | 可接受 |
| `dsh-open-in-editor/lib/client.js.map` | 1 | 同上 | 可接受 |
| `dsh-prompt-hub/lib/client.js` / `.map` | 1 / 1 | **(a) 未迁移消费方的运行期真实引用**（聚合 Tab 消费方，1.3 要求继续存在） | 合法，本 feature **不得清** |
| `dsh-ui-plus/lib/client.js` / `.map` | 1 / 1 | 同上 | 合法 |
| `dsh-cost-panel/lib/client.js.map` | 1 | 同上（bundle 含 shared 常量） | 合法 |
| `dsh-open-design-mcp/lib/client.js.map` | 1 | 同上 | 合法 |
| `dsh-session-notification/lib/client.js.map`、`lib/types/client/index.d.ts` | 1 / 1 | 同上（`.d.ts` 为类型声明再导出） | 合法 |

补充读数：三包 `lib/client.js` 各 **0** 命中；三包 `lib/**` 旧版本号 **0**；`dsh-figma-mcp/lib/types/client/contracts/` 已不存在（清 lib 后陈旧 `slot-contract.d.ts` 消失，回执的「假归零」说明成立）。其余包 `src/client/contracts/slot-contract.ts` 仍在的（git-worktree / open-in-editor / cost-panel / session-notification）src 侧不出现旧子槽名，其 `lib/types/**/slot-contract.d.ts` 不是陈旧产物。

**明确结论（7.2 判据）**：三包**自身代码与产物里不存在本 feature 该归零的旧值**——`src/**`、`tests/**`、包文档、`lib/client.js`、`lib/types/**` 全 0；三包 `lib` 内唯一命中是 3 个 `client.js.map` 的 shared 源快照，属本 feature 之外。**7.2 可以拿这份产物去装宿主，不会把旧子槽值带成运行期行为。**

## 31 处处置抽查表（10 条，自跑）

| 报错位置/导出 | 回执处置 | 我的复核 | 判定 |
| --- | --- | --- | --- |
| `figma-mcp-settings-card.tsx:114` `R-1-CM-DOC-6` | 补全为 `packages/…/card-api.ts` | :114 现为全路径 | 成立 |
| `open-in-editor-fields.ts:5` / `:9` `R-1-CM-DOC-6` | 补全为 `packages/dsh-open-in-editor/src/shared/config.ts` | 两行现为全路径，文件实存 | 成立 |
| `figma…-card.tsx:192` + `oie…-card.tsx:111` `R-2-CM-SHARE-1` | 两处常量集删除，改用 shared 工厂 | 全仓 `secretConfigured` 已只剩 shared 与其它有凭据字段的包；`labelsOf` 0 命中；三包均调 `booleanOnlyFieldRowLabels` | 成立 |
| `SettingsFieldRow` 登记 | 6 包 | 实际导入 6 包（cost/figma/git/open-design/oie/session） | 成立 |
| `registerBundleConfigPage` 登记 | 6 包 | 实际导入 6 包（同上） | 成立 |
| `PLUGINS_SETTINGS_ITEM_SLOT` 登记 | 6 包（去 oie） | 实际导入 6 包（cost/figma/git/open-design/prompt-hub/ui-plus） | 成立 |
| `PLUGINS_SETTINGS_TAB_TITLE_KEY` 登记 | 无 | 全仓 `grep` 0 命中 | 成立 |
| `SHELL_KEY` 登记 | 4 包 | 实际导入 4 包（cost/git/session/ui-plus；figma/open-design/oie 仅注释提及） | 成立 |
| `SHELL_TEXT_ZH` 登记 | 6 包（去 figma） | 与表一致（check:repo 0 复核） | 成立 |
| `booleanOnlyFieldRowLabels` 新行 | 三包 | 实际导入正是 figma/git/oie 三处 | 成立 |

## 24 行登记抽查表（6 行，逐行对照实际 import）

| 导出 | 登记消费包 | 实际导入 | 消费文件列首项核对 |
| --- | --- | --- | --- |
| `SettingsFieldRow` | cost、figma、git、open-design、oie、session | 同，6 包 | `cost-panel/src/client/components/settings/config-provider-card.tsx` 实导入 |
| `registerBundleConfigPage` | cost、figma、git、open-design、oie、session | 同，6 包 | 三包注册点实导入 |
| `PLUGINS_SETTINGS_ITEM_SLOT` | cost、figma、git、open-design、prompt-hub、ui-plus | 同，6 包 | 三包与 prompt-hub/ui-plus 实导入 |
| `PLUGINS_SETTINGS_TAB_TITLE_KEY` | 无 | 0 | — |
| `SHELL_KEY` | cost、git、session、ui-plus | 同，4 包 | 四包测试文件实导入 |
| `booleanOnlyFieldRowLabels` | figma、git、oie | 同，3 包 | 三处调用文件即所列三文件 |

登记的是**真导入方**：`R-2-CM-SHARE-4` 的机械判据就是「清单消费包列 == 实际 import 集」，check:repo 0 已闭环；我按 `SHELL_KEY` 的注释噪声做了反向排除（figma / open-design / oie 只在不改变 import 集的注释里出现），未发现为了消错而写的「凑数方」。

## 新增共享导出 `booleanOnlyFieldRowLabels` 评审

- **签名与实现**（`settings-field-row.tsx:61-79`）：`booleanOnlyFieldRowLabels(reset: string, invalid: string): SettingsFieldRowLabels`；只收两个**已取好**的文案，不在 shared 里再包 `t`/字典键，包侧仍按本包字典取词（需求 11.1 的唯一出处不破）。无 `any`、无 `as`、无 `@ts-expect-error`。
- **注释**：写明「布尔形态下凭据三态（已配置 / 未配置）与『显示 / 隐藏』切换不可达……故给空串」，语义到位；措辞有一处自相矛盾（见 S3，不阻塞）。
- **三包全覆盖、无第四份**：figma / oie / git-worktree 三处均改为同一行工厂调用；`worktree-settings-card.tsx` 原 `labelsOf(t)` 与局部类型导入已删，全仓 `labelsOf` 0 命中；另三个消费 shared `SettingsFieldRow` 的包（cost-panel / open-design / session-notification）确有凭据字段，自持完整 labels 属合法，不构成第四份同形。
- **测试**：`tests/client/components/settings/settings-field-row.spec.tsx` 新增 2 例（复位/非法值逐字透传；四项空串）。条款 `R-2-CM-SHARE-4` 明令「新增导出必须同批提供对应 spec」，**已满足**；shared 用例数 41→43，325 与基线 323 的差正是这 2 例。
- **版本**：`package.json` 仍 `0.3.1`、README 抬头仍 `v0.3.1`。`docs/limits/plugin-shared.md` 无版本纪律条款；先例成立——`git log -- packages/dsh-plugin-shared/package.json` 最近一次 bump 是 `7b3dcba8`（2026-11-12），其后 spec `config-migration-foundation` 的 6 次 `src/**` 改动（`e4b21937`/`ce291b9f`/`1849503f`/`286d9481`/`493d7570`/`aed525a0`）均未 bump。**判「符合先例」。**

## 判定

### I1（Important，阻塞；spec 面，不改实现）｜shared `src/**` 被改，与已批准 design 的五处「不改」直接冲突

- **依据**：`design.md:21`「不改共享包 `dsh-plugin-shared` 的任何文件」；`:37`「共享包的注册器、字段规格、字段行与页面组件：本批只消费，不改」；`:75` 架构图 `Shared[dsh-plugin-shared（本批不改）]`；`:143`「共享包无文件改动」；`:147` Modified Files 首条「`packages/dsh-plugin-shared/src/**` — **不改**（列此仅为显式声明边界）」。`tasks.md:3` 与 `:218` 同口径（唯一例外只到 shared `README.md` 登记行）。实际改动：`shared/src/client/index.ts`、`shared/src/client/components/settings/settings-field-row.tsx`、`shared/tests/client/components/settings/settings-field-row.spec.tsx` 三文件（回执把它当既定改动面，未声明「偏离已批准设计」）。
- **为什么不是实现者的错**：`R-2-CM-SHARE-1` 的整改文本就是「须收进 `dsh-plugin-shared` 并由各包导入」；重复的 labels 常量集是 4.1–4.3 改写卡时引入的（基线 11:08 才报出），要让 check:repo 归零，除进 shared 外没有合规解（包内改写在形态上仍是复制实现；改动文案制造差异是造假）。**票面/设计与仓门禁互相矛盾，规划期没有把这条 shared 增量列进 7.1。**
- **后果**：按 design 读，本批 shared 应零改动；提交面却含 shared 公共 API 变更（8 包共用契约），后续 8.1 校验、发版与另一个正在改 shared 的 spec 都会以「本批未动 shared」为前提做判断；回执也未留「已获授权」的痕迹，审计链断在这里。
- **最小整改（二选一，都不动实现）**：① 修订 `design.md` 的 Non-Goals / Out of Boundary / 架构图 / Modified Files 与 `tasks.md:3`、`:218`，把「新增 `booleanOnlyFieldRowLabels` + client 入口转出 + 2 例 spec」写进 7.1 授权面，并在回执补一句「偏离已批准设计，已获控制器授权」；② 若控制器坚持 shared 零改动，则 7.1 的「check:repo 归零」不可达，须退回重排（先由独立票落 shared 工厂，再回 7.1 收口）。

### I2（Important，回执文本）｜`lib/**` 的「唯一例外」只覆盖两类成因中的一类，且未声明检索范围

- **依据**：回执结论写「旧子槽名只剩 shared 契约文件经 sourcemap `sourcesContent` 带进的三包各 1 处（聚合面自身契约文件，唯一例外）」。我在三包域内复核**成立**；但全仓实测是 **11 个文件**，另 8 个的成因是**未迁移消费方的运行期真实引用**（`dsh-prompt-hub` / `dsh-ui-plus` 的 `lib/client.js`，`dsh-session-notification` 的 `lib/types/client/index.d.ts`，以及 cost-panel / open-design / session 的 `.map`），与本条说的 sourcemap 内联是**两类不同成因**。
- **后果**：7.2 或后续清扫票若把「唯一例外」读成全仓结论，会把 1.3 要求保留的聚合 Tab 消费方当残留误清；反过来也可能把「三包产物干净」误读成「整个发布面干净」。
- **最小整改**：回执补一行，把两类分开并声明范围——「本表只扫三包；三包 `lib` 内唯一命中是 `.map` 的 shared 源快照（不改 shared 契约清不掉）；其余五包的 8 处命中属未迁移聚合面消费方，1.3 要求继续存在，本 feature 不清」。

## Suggestion

- **S1**：「旧口径词仅余 3 处否定式 / 明确正确」与自表不符：表内非 lib 行共 **4 行 / 7 处命中**（oie src 1、oie tests 1、oie README 2、git src 3）。建议改为「4 处位置 / 7 处命中」。不影响验收（表本身逐行有标注）。
- **S2**：两处 `tests/**` 注释改动（oie `locales.spec.ts`、git `session-lookup.spec.ts`）超出票面「三包 `src/**` 注释」范围；`tasks.md:7` 明定 `tests/**` 归 5.x。改动仅注释、断言零变化、回执已自披露——建议并入 I1 的票面补记，不回退。
- **S3**：工厂注释「凭据三态（已配置 / 未配置）」自相矛盾：括号只列两项，接口实为 4 个凭据文案（`secretConfigured` / `secretUnconfigured` / `secretShow` / `secretHide`，`settings-field-row.tsx:475` 只按 configured 二选一）。建议改为「凭据的已配置 / 未配置两项与显示 / 隐藏两项」。
- **S4**：shared README 的「能力概览」表（`:41`）未列 `SettingsFieldRow`，也未列本轮新增的 `booleanOnlyFieldRowLabels`；`R-2-CM-SHARE-4` 只判使用方清单，故不违规，属既有欠账，建议下一轮共享包文档票顺手补。

## 回执与我的读数不一致处

| 回执 | 我的读数 | 判定 |
| --- | --- | --- |
| 「check:repo 由 31 处降到 0」 | 31（基线日志 5+2+24）→ 0（RC=0） | 一致 |
| 「smoke 判据『零未激活条目』成立」 | 判据行在且逐字可核 | 一致 |
| 「三包 lib 旧槽名只剩 sourcemap 三包各 1 处（唯一例外）」 | 三包域内成立；全仓 11 文件、两类成因 | **表述不完整 → I2** |
| 「旧口径词仅余 3 处」 | 4 行 / 7 处 | **数字不符 → S1** |
| 「shared 版本不动，符合先例」 | 先例为 6 次改 src 未 bump，最近 bump `7b3dcba8` | 一致 |
| 「本票实际改动 12 个文件」 | mtime 11:10:09–11:17:02 恰为回执所列 12 个 | 一致 |
| 「未改 `scripts/**`、无 commit/push」 | `git status -- scripts/` 0 行、HEAD `75241d6d`、暂存空 | 一致 |
| 「改 shared 新工厂」 | 改动属实，但 design 五处禁改 | **越界 → I1**（回执未声明偏离） |

## 最不确定的一处

**I1 是否该按「已授权变更」放行。** 我在文档面找不到授权痕迹：`design.md` 五处明令 shared 零改动、`tasks.md:3/:218` 同口径，工作树的 `design.md` diff 只改 figma 状态档（14 插 10 删），未提 `booleanOnlyFieldRowLabels`；`tasks.md` diff 也没给 7.1 补边界。若控制器在派发 7.1 时已口头授权「可动 shared」，请把这一句落进 `design.md` / `tasks.md` 并在回执声明，本票即可转 APPROVED——实现与证据面本身没有问题（唯一瑕疵是 I2 的措辞与 S1 的数字）。

## SUMMARY

**CHANGES_REQUESTED。** 机械面全绿且读数与回执一致：`check:repo` 真 0（`check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`）、`build`/`smoke` RC=0 且 smoke 判据行「零未激活条目」在、四包 test 325/475/645/913 全过（shared 41→43 的 +2 正是新导出用例）、typecheck / oxlint / oxfmt 全 0；三包 `src/**`、`tests/**`、README、limits 的旧子槽名与旧版本号全 0，31 处基线 5+2+24 与处置抽查 10 条全部对上，24 行登记抽查 6 行全是真导入方；三包 `lib/client.js` 与 `lib/types/**` 旧值 0，残留仅 3 个 `.map` 的 shared 源快照，**7.2 可安全装这份产物**。拦住的两条都在实现之外：**I1 越界**——shared `src/**` 3 文件 + `tests/**` 1 文件被改，与 design.md 五处「不改」与 `tasks.md:3/:218` 冲突，回执未声明偏离（根因是 `R-2-CM-SHARE-1` 与 design 自相矛盾，规划期漏了这条 shared 增量），最小整改 = 改票面边界或退回重排，不动实现；**I2 回执表述**——`lib` 的「唯一例外」只说了 sourcemap 一类，全仓实为 11 文件、含未迁移消费方运行期引用这一类，须分开写并声明检索范围。另有 4 条 Suggestion（数字 3 vs 4 行/7 处、两处 tests 注释越出 `src/**` 面、注释「凭据三态」措辞、README 概览表欠账）。

---

## 第二轮复核（整改后）

**基线**：HEAD 仍 `75241d6d`（`feat(open-in-editor): 配置页字段表与字典键`），暂存区空、无 commit/push；`git status --porcelain` 79 项（49 改 / 1 删 / 29 未跟踪），比上轮多的 1 项正是上轮新写的 `review-T71.md`，**没有新出现的改动面**。本轮只写 `task-back/logs/*.log` 与重建 `lib/**`（两者均被 git 忽略），追踪文件零改动。

### I1（越界 → 授权面）逐处闭合核对

| 位置 | 应然（控制器所述整改） | 实测 | 判定 |
| --- | --- | --- | --- |
| `design.md:21` Non-Goals | 「不改业务文件；唯一例外是 7.1 被 `R-2-CM-SHARE-1` 强制的那一处抽取（工厂 + 入口转出 + 2 例 spec）」 | 逐字如此，且指向 Out of Boundary 末条 | 相符 |
| `design.md:37` Out of Boundary | 末条扩写，写清「强制 / 除抽取无合规解」 | 末条现含：三包常量集逐字相同 → `R-2-CM-SHARE-1` 判违规 → 包内改写仍是复制、改文案造假 → 除抽取无合规解；并收尾「除该工厂与其导出转出、用例，共享包仍零改动」 | 相符 |
| `design.md:75` 架构图 | subgraph 标签体现「本批只加一处抽取」 | `subgraph Shared[dsh-plugin-shared（本批只加一处抽取，见 7.1）]` | 相符 |
| `design.md:143` | 「共享包无文件改动」改为「唯一改动 = 该抽取」 | 「共享包唯一改动是 7.1 的 `booleanOnlyFieldRowLabels` 抽取（导出 + client 入口转出 + 2 例 spec），其余零改动」 | 相符 |
| `design.md:147` Modified Files | 首条改为「除该工厂与其导出/用例外不改」 | 「除 7.1 的 `booleanOnlyFieldRowLabels`（`settings-field-row.tsx` 新增导出、`client/index.ts` 转出）与 `settings-field-row.spec.tsx` 的 2 例用例外**不改**」 | 相符 |
| `tasks.md:3` 总述 | 例外改成两处、都归 7.1 | 「不触碰 `dsh-plugin-shared/**`（例外仅两处、都归 7.1：README 使用方登记行 + 该抽取——导出、入口转出、2 例 spec）」 | 相符 |
| `tasks.md:218` 7.1 段 | 追加授权面 + 版本不 bump + 三包改用 | 逐项在（`src/client/components/settings/settings-field-row.tsx` / `client/index.ts` / `settings-field-row.spec.tsx` 2 例 / 三包改用 / 其余零改动 / 不 bump，附 `config-migration-foundation` 先例） | 相符 |
| `tasks.md:219` `_Boundary` | 含 shared 增量 | `全仓门禁, 构建产物, shared README 使用方登记行, shared 新增导出与用例` | 相符 |
| `impl-T71.md` | 声明偏离已批准设计 | 第 14 行「偏离已批准设计的声明」段：点名 design 五处 + tasks 旧文本、给出强制理由与 lead 已落授权 | 相符 |

**授权面可读性**：从 spec 单独读可得「允许做什么（一个工厂 + 一次入口转出 + 2 例 spec + 三包改用）、范围多大（**只这三处**，其余零改动、不加版本）、为什么允许（`R-2-CM-SHARE-1` 强制、无合规替代）」。这一条本身**成立**。

**残留扫描（全文 `shared|共享包` × `不改|零改动|不触碰`，共 7 条命中，5 条为已修订的授权表述）——未改到的 2 条**：

| 位置 | 现文本 | 问题 |
| --- | --- | --- |
| `tasks.md:21`（任务 1 基线票） | 「需求 3.4…属共享层既有行为，本批不改共享包：读共享实现与既有测试各一次…」 | 本 spec 的「本批」此前一直指整个 feature；与本 feature 已动 shared 的事实字面冲突。本意应是「本票不改 / 不新增共享实现」，须加限定 |
| `tasks.md:331`（尾注：边界外已知缺陷） | 「边界外已知缺陷（2026-12-05 review-T41 实测，**shared 本批零改动**、不属任何票边界）」 | 事实已不成立（本批确实改了 shared 一处）；同一文件内与 `:218` 的授权面自相矛盾 |

已评估、**不判**：`design.md:65`「接缝只有一处：包的注册点与卡。共享壳、宿主席位与聚合面都不动」——「共享壳」指 shell / 席位 / 聚合面，不含字段行工厂，且三包本就已 import 该模块，不构成新接缝；`design.md:37` 的「本批只消费，不改」紧跟「唯一例外」自我限定，可读通。

**判定：I1 未完全闭合（Important，纯文本）**。授权面已成立、实现与证据无需再动，但上述 2 处旧表述留在同一份 tasks.md 里，会让 8.1 的「同一契约在实现/测试/文档三处表述无矛盾」复核与后续审计再次读到「shared 本批零改动」。最小修法各一行（`:21` 加「（7.1 的授权抽取除外）」；`:331` 改为「shared 本票仅有一处授权改动」），改完只需一条 grep 复验，不必重跑门禁。

### I2（回执 `lib/**` 例外表述）闭合核对

自跑 `grep -rl 'heaven\.plugins\.settings\.item' packages/*/lib` → **11 文件**，与回执分类逐项吻合：

| 类别 | 文件 | 数 |
| --- | --- | --- |
| 三包 `.map` 内联 shared 源快照 | `dsh-figma-mcp` / `dsh-open-in-editor` / `dsh-git-worktree` 各 `lib/client.js.map` | 3 |
| 未迁移聚合面消费方（1.3 要求保留） | `dsh-prompt-hub/lib/client.js` + `.map`、`dsh-ui-plus/lib/client.js` + `.map`、`dsh-session-notification/lib/client.js.map` + `lib/types/client/index.d.ts`、`dsh-cost-panel/lib/client.js.map`、`dsh-open-design-mcp/lib/client.js.map` | 8 |

回执已分开写两类成因，并明确「本表的检索范围只到三包」→ **闭合**。

### S1 / S2 / S3 / S4

- **S1 落实**：回执第 12 行已改「4 处位置 / 7 处命中」；我按同口径自跑：oie `src/client/components/settings/register.ts` 1、oie `tests/client/client-index.spec.ts` 1、oie `README.md` 2、git `src/client/i18n/index.ts` 3 = **7 处**，对上。
- **S2 落实**：回执第 147 行有口径说明——7.1 判据面是全仓门禁，`R-1-CM-DOC-6` 命中的注释无论 src/tests 都要清；`tasks.md` 的「`tests/**` 归 5.x」指**断言改写**归属，不含注释修正。
- **S3 落实**：`settings-field-row.tsx` 的工厂注释现为「凭据的**已配置 / 未配置两项与显示 / 隐藏两项文案位都不可达**」，四项齐全、无自相矛盾。
- **S4 未登记**：在 spec 全目录搜「能力概览 / 文档票 / 共享包文档」只有上轮评审单自身命中，`tasks.md` 尾注与 `impl-T71.md` 均无该欠账的后续票登记。「登记为后续文档票」目前只是控制器口述，没有落成可追踪的一行。建议并入上节同一次文本修正（在 `tasks.md` 尾注加一行「shared README 能力概览表未列 `SettingsFieldRow` / `booleanOnlyFieldRowLabels`，另行文档票补」）。

### 本轮机械读数（全部自跑，日志 `review-T71b-*`）

| 命令 | 本轮读数 |
| --- | --- |
| `pnpm install --frozen-lockfile` | RC=0，`Already up to date`（240ms） |
| `pnpm check:repo` | **RC=0**；末行逐字 `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `pnpm -r build` | RC=0，末行 `packages/dsh-open-in-editor build: Done`，226 行 |
| `pnpm smoke` | **RC=0**；判据行 `[5/6] 服务已启动：http://127.0.0.1:62341/?token=***，零未激活条目`；证据行 `启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无`。**注意**：本机 `dsh` 只装在 `~/.nvm/versions/host/v22.20.0/bin`（不在默认 PATH 的 v24 bin 下），须先 `export PATH="~/.nvm/versions/host/v22.20.0/bin:$PATH"` 再跑，否则脚本以 `未找到 dsh CLI（ENOENT）` 退出 1（本轮首次复现） |
| shared `test` | RC=0，23 files / **325 passed** |
| figma `test` | RC=0，19 files / **475 passed** |
| oie `test` | RC=0，32 files / **645 passed** |
| git-worktree `test` | RC=0，40 files / **913 passed** |
| 四包 `typecheck` | 全 RC=0 |
| `npx oxlint --deny-warnings packages` | RC=0，`Found 0 warnings and 0 errors`（618 files / 119 rules） |
| `npx oxfmt --check packages` | RC=0，`All matched files use the correct format`（697 files） |

### 新破坏检查（无）

- 三包 `lib/client.js` 旧子槽名各 **0**；三包 `lib/**` 旧版本号（`0.4.3` / `0.12.0` / `0.14.2`）各 **0**；三包 `lib/types/**` 旧子槽名 **0**。
- 三包 `src/**` + `tests/**` + `README.md` + `docs/limits/<短名>.md` 旧子槽名 **0**（本轮重跑）。
- `src/**` / `tests/**` 旧口径词仍是「4 处位置 / 7 处命中」，与上轮一致，没有新增残留。
- shared 版本仍 `0.3.1`（`package.json` 与 README 抬头一致），`R-2-CM-SHARE-4` 的 `booleanOnlyFieldRowLabels` 新行在位（README:89 表内 1 行，登记消费包 figma/git/oie 与三处实际 import 相符）。
- `git status --porcelain -- scripts/` 0 行；HEAD `75241d6d`、暂存 0 行、无 commit/push。
- 24 行登记抽核（本轮选上轮没抽的两行）：`classes` → 登记 `dsh-prompt-hub`、`dsh-ui-plus`，实测 import 恰为这两包（精确到 `[{,] classes [,}]` 形式的导入）；`rowStatusTextOf` → 登记 `dsh-cost-panel`、`dsh-prompt-hub`、`dsh-ui-plus`，实测 import 恰为这三包（shared 自身除外）。**均为真导入方。**

### 最终判定

**CHANGES_REQUESTED（仅剩文本面，1 Important + 1 条 Suggestion 未落地）**：I2 已闭合，S1 / S2 / S3 已落实；机械面全绿且读数与上一轮同值（`check:repo` 0 处 RC=0、smoke 判据行在、325 / 475 / 645 / 913、typecheck / oxlint / oxfmt 全 0），三包产物无旧值、`scripts/**` 无改动、无 commit/push，**没有新破坏**。拦住复评的只有 I1 的 2 行文本残留（`tasks.md:21`、`:331` 仍写「本批不改共享包 / shared 本批零改动」），以及 S4 的欠账尚未登记成可追踪的一行；两处都只需就地改文字，不动实现、不重跑门禁，改完即可转 APPROVED。

**终核（2026-12-05，复评后）**：三处文本均已落实并逐字复核——`tasks.md:21` 改为「本批不新增包内实现，也不改共享层业务文件（7.1 那处 `booleanOnlyFieldRowLabels` 抽取是唯一例外，与本条无关）」；`tasks.md:332` 改为「shared 业务面本批不改——7.1 的 `booleanOnlyFieldRowLabels` 抽取除外——且不属任何票边界」；S4 已登记为 `tasks.md:330` 的「边界外待办」（写明概览表 `:41` 未列 `SettingsFieldRow` 与新工厂、`R-2-CM-SHARE-4` 不判概览表、交后续共享包文档票）。复扫交叉命中只剩 `design.md:21/:37/:143` 与 `tasks.md:332` 这些已带例外的表述；`requirements.md:15`「本批不改共享壳」经核指 `SettingsCardShell` 卡壳（本批三张卡不改壳，shared `settings-card-shell.tsx` 零改动），事实成立、不须点例外。文本修正后复跑 `pnpm check:repo` 仍 RC=0（`review-T71b-checkrepo-final.log`），实现与产物零改动、门禁面读数不受影响。**I1 / I2 / S1–S4 全部闭合，转 APPROVED。**
