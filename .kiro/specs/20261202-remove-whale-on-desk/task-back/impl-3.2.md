---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 基线（开工实测，与 HEAD 复算一致）：`.kiro/specs` **441 行 / 94 文件**、`docs/todo` **15 行 / 3 文件**，合计 **456 行 / 97 文件**；收口读数 **0 行 / 0 文件**。
- 处理粒度：整条/整份删除 **122 行**（表格行、列表项、小标题小节、整任务块），行内片段删除 **302 行**（保留该行其余事实，只抠掉含该包名的句子/枚举项/路径前缀），另 **3 份整份文件** 删除（随文件消失的命中 32 行）。122 + 302 + 32 = 456，与基线逐数对齐，无遗漏、无新增命中。
- 涉及 **17 个 spec 目录（94 文件）+ `docs/todo`（3 文件）**；删 3 份文件（2 份鲸任务专属回执 + 1 份全条目只属该包的待办登记）。
- 命中原值→现值举例：`.kiro/specs` 441 行/94 文件 → 0/0；`docs/todo` 15 行/3 文件 → 0/0；`grep -rIl -i whale`（排除本 spec 目录）文件数 97 → 0。
- 未改任何**计数**（保留删前取值）：`.kiro/specs` 内的「65 条」「**4** 条」「6 包 / 7 包 / 9 个包」「合计 314」「**203** 条共享规则块」「3599/197」「19 屏」「8 个包」「128 条 / 9 条」「三包 / 两包 / 两文件 4 处」等一律按改前取值留在原句。
- 未改任何在飞 spec 的复选框、任务编号、`_Depends_`、审批/结论字段；只抠掉提及。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.2
- TASK_BRIEF: 规格档与待办登记的历史清零——对既有规格与待办做行级删除，只删含该包名的句子，不改结论、计数与审批状态；在飞规格只清理提及；本 spec 自身目录一行不改；完成判据 = 除本 spec 目录外，规格档与待办登记内该包名零命中。
- FILES_CHANGED: 97 条（M 94 / D 3）。逐目录计数：`.kiro/specs/20261026-spec-standard-comments` 4、`20261026-spec-standard-config-base` 3、`20261026-spec-standard-shared-surface` 3、`20261026-spec-standard-structure` 3、`20261026-spec-standard-types` 4、`20261101-spec-gate-faces` 3、`20261101-spec-src-faces` 4、`20261103-spec-config-face-split` 5、`20261104-spec-settings-card-migration` 16（含 D 2）、`20261104-spec-shell-path-write` 6、`20261110-session-notification-voice-only` 1、`20261111-figma-tools-context-slim` 3、`20261113-prompt-hub` 3、`20261114-cost-panel-config-providers` 1、`20261116-open-design-mcp` 6、`20261125-spec-plugin-config-unified` 10、`20261129-standards-enforcement` 19、`docs/todo` 3（含 D 1）。逐文件清单 = `git -c core.quotePath=false status --porcelain`（过滤 `历史计划归档`、本 spec 目录、`.kiro/steering`）。 **复评整改轮（round 1）在同一 97 条路径内就地改 12 个文件，未新增路径**（`git status --porcelain -- .kiro/specs docs/todo` 过滤本 spec 目录后仍为 `M 94 / D 3`）。
- REQUIREMENTS_CHECKED: 5.1, 5.4
- DESIGN_CHECKED: `design.md` §Requirements Traceability 的 5.1 / 5.4 两行与 §Components C7 的「只做删除与枚举项收缩，不改写历史句的语义、不重算历史计数」约束；`tasks.md` 任务 3.2（`_Boundary: C7_`、`_Requirements: 5.1, 5.4_`）。
- RED_PHASE_OUTPUT: 不适用——文档清零面无测试先行。改前基线 = `grep -rIl -i whale .kiro/specs --exclude-dir=20261202-remove-whale-on-desk` 94 文件 / `grep -rIn` 441 行；`docs/todo` 3 文件 / 15 行（逐文件：`20261026-规范落地差距.md` 7、`2026-11-03-行内样式残留.md` 4、`20261126-配置聚合待迁移.md` 4）。用 `git grep -I -i -n whale HEAD -- '.kiro/specs/*'` 复算同值（94 / 441），基线可复现。
- TESTS_RUN:
  1. `grep -rIl -i 'whale' .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` → **无输出（rc=1）**；改前同命令 97 文件（94 + 3）。
  2. `git -c core.quotePath=false status --porcelain | grep -v '^.. 历史计划归档' | grep -v '20261202-remove-whale-on-desk' | grep -v '^.. .kiro/steering'` → 剩 **97 条，全部落在 `.kiro/specs/<其他 spec>/` 与 `docs/todo/`**（M 94 / D 3），无越界路径。
  3. `pnpm check:all` → **RC=0**，9 项全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）。
  4. `git diff -U0 -- .kiro/specs/20261104-spec-settings-card-migration/research.md | grep '^-'` 逐行过滤 → 非 `whale`、非空的删除行只剩「已删鲸小节自身的背景/发现/影响句」与方案 B 行的 `1.8` 旧值；恢复块与 HEAD 逐字节比对 `block identical: True`（444 == 444）。
  5. `grep -rIln -i 'whale' .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` → **无输出（rc=1）**（整改后复跑）。
  6. `git -c core.quotePath=false status --porcelain -- .kiro/specs docs/todo | grep -v 20261202-remove-whale-on-desk | awk '{print $1}' | sort | uniq -c` → **`3 D` / `94 M`**；`git status --porcelain` 过滤 `历史计划归档`、`.kiro/specs`、`docs/todo`、`.kiro/steering` 后**空**（越界 0）。
  7. `pnpm check:all` → **RC=0**，9 项全 ok（整改完成后的最终态复跑，尾部同第 3 项）。
- CONCERNS:
  1. **简报给的基线数字与实测不符**：派发说明记「`.kiro/specs` 206 行 / 72 文件」，本机开工实测为 **441 行 / 94 文件**（`git grep` 对 HEAD 复算同值；排除 `task-back` 后为 258 行 / 43 文件，也只相近不等于 206/72）。本回执按实测取值，收口判据（零命中）不受影响。
  2. **整份删除 3 个文件**：`20261104-spec-settings-card-migration/task-back/impl-T03.1.md`、`…/review-T03.1.md`（该 spec 的 3.1 即鲸包的设置卡迁移任务，两份回执通篇是该包的实现/评审事实，无他包事实）；`docs/todo/20261103-行内样式残留.md`（§1 三行 + §2 一行四个登记项全为 `overlay.tsx` / `overlay.spec.tsx` 的残留项，删完只剩前言与两个空标题 → 判为「整条只为它存在」整份删除，避免空壳）。**连带**：`.kiro/specs/20261114-cost-panel-config-providers/task-back/review-7.2.md:37` 当时仍把该文件名当「同构样例」引用；该回执在 `.kiro/specs/**` 而非 `历史计划归档`（后者才是任务 3.1 的已完成面），按面划分它在本任务自己的边界内，遗留属本任务的疏漏，已在本轮收尾中改为只举存活样例。
  3. **保留「整条外壳」的删除**（判为整条只属该包）：`20261103-spec-config-face-split` 任务 2.6 整块（8 行）；`20261026-spec-standard-comments` 批 6（任务 6 / 6.1–6.4，33 行）与台账行 C-B5；`20261026-spec-standard-types` 任务 2.2 整块、T-B2 教训小节（8 行）、每包小节 `#### dsh-whale-on-desk`（8 行）与 A/C 两张台账的 T-B2 行；`20261026-spec-standard-structure` 任务 5.5 整块、`下沉到 tests/client/（1 个）` 小节；`20261104-spec-settings-card-migration` 任务 3.1 整块、`package-survey.md` 的 `## dsh-whale-on-desk` 整节（40 行）、`sanity-review.md` 矛盾 4 整节、`research.md` 两节（whale birthday 归属 / whale t 签名）、`design.md` 特殊点 3 整节（16 行）；`20261125-spec-plugin-config-unified` `ui-design.md` 的 SC-05 / SC-11 两屏整节 + 屏清单两行。删除后各表/各节均未留空壳（已脚本核过：无「表头+分隔行后无数据」的空表）。
  4. **保留计数、只删枚举项**（按要求不重算）：`gate-faces/tasks.md` 「现状仓上命中 **4** 条」只余 2 项、「**65** 条逐包分布」去掉 whale 一项；`standard-types` 两表删 T-B2 行后「合计 **314**」「3599/197」不动；`src-faces` 「9 包中」去掉 whale 后仍写 9、「合计要删 **203** 条共享规则块」不动；`settings-card-migration` 「6 包 / 三包 / 5 个字段」与「`6 包减去 figma-mcp / git-worktree 这三包`」原样保留；`plugin-config-unified` 「19 屏」「9 个包」「12 个文件 = 9 个注册点 + 3 处」原样；`docs/todo` 的「9 个包」「10 个目录」「6 包共 17 条」原样。**由此产生的可见副作用**：`要求 5.4 的「计数保持改动前取值」与「枚举缩水」并存，个别句子出现「两包/三包」只列一两个包名或算术对不上（已逐条列在本条；如需改数须另立票）。同类：`standard-types/tasks.md` 「其余三包…即 6 包减去 `figma-mcp` / `git-worktree` 这三包」、`config-face-split/brief.md` 「`dsh-figma-mcp` 两包」、`impl-4.5-r2.md` 「`scripts/` 两文件 **4 处**」只列 1 个文件。
  5. **判为「只删片段」的典型处**（理由）：① 表格中「证据/消息」列仅由该包提供的行 → 只清格内或只抠路径前缀，不整行删（`docs/todo/20261026-规范落地差距.md` 的「读数变化」「回归」两格清空；`plugin-config-unified/impl-2.6.md` 浮层行的「仓内消费方」格清空）；② `standards-enforcement` 的 65 处判定消息把 `packages/dsh-whale-on-desk/src/…: ` 前缀整体抠掉、**保留消息正文与 RC 读数**（`R-1-HS-CFG-2: …` 仍逐字在，如 `fix-6.md` 的 P 系列矩阵、`fix-7.md` 的 A2–G2 输出块）；③ 跨包枚举里只删该包一项（`cost-panel / figma-mcp / … / whale-on-desk` 类），其余包名与顺序不动。
  6. **在飞规格（有未勾选任务）处理口径**：`20261101-spec-gate-faces`(8)、`20261104-spec-shell-path-write`(3)、`20261110-session-notification-voice-only`(4)、`20261111-figma-tools-context-slim`(8) 四个在飞目录只做提及清理——复选框状态、任务编号、`_Depends_`、`_Boundary_`、`_Requirements_` 与审批/结论字段全未改；`20261125-spec-plugin-config-unified`（需求文档点名的在飞 spec，现复选框已全勾）同样只清提及，其「未覆盖（承接：…）」结论句随整行/整节删除而消失的 2 行属「整条只属该包」的屏记录，未改写任何结论措辞。
  7. **符号名同形命中**：按要求 6.3 的大小写不敏感口径，`WHALE_ROUTES`、`WhaleSettings*`、`WhaleTranslateKey`、`WhaleKey`、`.whale-on-desk-ring`、`whale-settings-card.tsx`、`scripts/whale-*.mjs` 等大写/复合形态一并按命中处理（`src-faces`、`config-face-split`、`settings-card-migration`、`standard-types` 中均有），未只删小写形态。
  8. **一处曾遗留的悬空引用（已改正）**：`.kiro/specs/20261114-cost-panel-config-providers/task-back/review-7.2.md:37` 曾把 `2026-11-03-行内样式残留.md` 当「同构样例」引用，该文件由本任务整份删除；该回执位于 `.kiro/specs/**`，按面划分属本任务边界（`历史计划归档` 才是任务 3.1 的已完成面），故已在本轮收尾中改写为只举存活样例、指称可解析。上轮自报的 4 处（`_Depends: 2.6`、`C-B6` 的前置 `C-B5`、`T-B2/T-B1…` 枚举、「00–09 连续」）已在 round 1 全部处理，明细见「本轮处理的悬空指针清单」。
  9. **本轮判为「时间性读数、未动」的清单**（按主控口径交用户裁决）：`standard-comments/tasks.md:432` 的「十批共 21 次评审 / 8 次驳回后整改」、`:340` 读数链中其余批次的数值、`standard-types/tasks.md:3` 的「共七次提交」与 `:743` 的「五批」、`structure/tasks.md` 的「留根 spec 共 18 个 / 10 条搬移记录 / 第 11 处搬移」、`review-2.7.md` 的「九页 / 其余 6 页 / 18 格 / 04=1、06=2…」、`settings-card/design.md:31` 的「六个本包特殊点」、`ui-design.md` 的「19 屏」、`config-face-split` 的「六包 / 三包」等；这些句子里被删的只是枚举项，数值按改前取值保留。
  10. **HEAD 既有空位（不是本轮造成，未动）**：`settings-card-migration` 的任务 2.1 / 3.3 在 HEAD 即无对应块（`_Depends: 2.1, 2.2, 2.3` 与 `_Depends: 3.2, 3.3` 的部分编号在改动前就指向空位）；`config-face-split` 的 2.4 / 2.5 同样在 HEAD 即无任务块（原 `_Depends: …2.6` 里已含）；`standard-comments` 台账在 HEAD 就缺 C-B3 / C-B7 两行（故 C-B4 的「前置 C-B3」、C-B8 的「前置 C-B7」仍指向缺行批号）；`standard-types` 台账在 HEAD 缺 T-B6。这些不属本轮删包因果，按「不重排编号、不回改历史」保留。
  11. **区间写法保留（判为历史区间/覆盖面陈述，不属「断言当前存在的枚举」）**：`standard-comments` 台账 C-B11 的「前置 C-B1–C-B10」、`standard-types/design.md` 的「T-B1–T-B3 覆盖 15 处」、mermaid 的「T-B5 到 T-B7 中批」。若收口票要统一按 D4 口径收窄成枚举，属改写而非本任务的删改。
  12. **历史评审记录里的任务枚举未动**：`settings-card-migration/task-back/review-T01.md:29` 的「任务 2.1/2.2/2.3/3.1/3.2/3.3/4.1/4.2」是该轮对当时 17 条任务的核验记录（断言「无实质矛盾」），不是当前存在性断言；`plugin-config-unified/task-back/impl-3.4.md:57` 的 `SC-05:1 … SC-11:1` 串属按屏命中计数串（历史证据读数），均按评审 FYI 口径保留。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 不适用

---

## 复评整改（round 1）

依 `review-3.2.md` 的 4 条缺陷整改；口径按主控统一的「**时间性读数保持原值；空间性指称必须可解析**」执行：删枚举项不重算计数、不重排任何全局编号，只删指称片段或把坐标改成仍能解析的形态。

### D1 `settings-card-migration/research.md` 连坐删除 → 原样恢复

- **位置**：`.kiro/specs/20261104-spec-settings-card-migration/research.md`，恢复块原在 `### whale 的 t 签名` 之后、`### 决策 1` 之前。
- **改前**：`## 调研日志`（第 14 行）之后直接接 `### 决策 1`（第 55 行），5 条决策挂在「调研日志」标题下；`## 架构模式评估` 标题、A/B/C 三方案表（三行均不含包名、含「失败 / 采纳」结论）、`## 设计决策` 标题随该鲸小节一并消失，文档结构断裂。
- **改后**：`## 调研日志`(14) → `## 架构模式评估`(55) + 5 行表（表头 / 分隔 / A / B / C）→ `## 设计决策`(63) → `### 决策 1`(65)。恢复方式为 `git show HEAD:` 取原文块按字节插回，脚本比对 `block identical: True`（444 bytes == 444 bytes），未手抄。
- **验证**：改后全文 `git diff -U0` 的删除行只剩 ① 含 `whale` 的句子、② 已删鲸小节的相邻空行与本节自身的背景/发现/影响句（该三行属被删小节整体）、③ 方案 B 行内 `1.8` 的旧值（见下「清单」第 21 条）——无第四条。

### D2 悬空指针 18 处（回执上轮自报 4 处）

- 逐处位置与改法见下「本轮处理的悬空指针清单」。除评审枚举外，另自查补 6 处（清单中标注「自查」）。
- 判定口径：**纯坐标** → 删该片段（连标点收干净，不留「前置：」半截）；**坐标 + 其它事实** → 只抠坐标、其余字不动；**表格整行/整节只属该对象** → 整行删；**区间/数量词**（`T-B1–T-B3 覆盖 15 处`、`C-B1–C-B10`、`十批`、`共七次提交`、`五批`、`九页`、`其余 6 页`、`18 格`）一律原样——按主控口径归 D2/D3 面的时间性读数，交用户裁决。

### D3 `plugin-config-unified/ui-design.md` 覆盖矩阵两行

- **位置**：`ui-design.md:205`（`SC-05`）、`:212`（`SC-11`，改后位于 `:204` / `:209` 之后）。
- **改前**：矩阵仍保留 `| SC-05 | 默认 | 1、2、3、4、5、6、7、8、9、13 |` 与 `| SC-11 | 默认 | 14 |`，而同文档「屏清单」「屏明细」已无这两屏。
- **改后**：两行整行删除。脚本对改后文档做三方集合比对：屏清单 17 屏 == 屏明细 17 个 `### SC-` == 矩阵 17 个屏号（`矩阵-清单 = 清单-矩阵 = ∅`）。需求 ID 列、屏号与其余行一字未动。

### D4 `plugin-config-unified/task-back/review-2.7.md` 自证不成立

- **位置**：`review-2.7.md:160`（改前 159）。
- **改前**：`…、04-ui-plus、06-open-in-editor、07-cost-panel、08-prompt-hub、09-git-worktree —— 00–09 连续`
- **改后**：`… —— 00–04、06–09 连续`。结论（编号连续这件事）不变，只把坐标改成仍能解析的形态；05 空位不复用，与 `brief.md:19` 的现行编号同向。

### 本轮处理的悬空指针清单

共 **30 处**悬空指称（评审枚举 24 处 + 自查 6 处），另 D4 单独 1 处陈述改写，合计 31 个处理点，分布在 12 个文件。

| # | 文件:行（改后） | 指向对象 | 处理方式 | 判定 |
| --- | --- | --- | --- | --- |
| 1 | `20261103-spec-config-face-split/tasks.md:72` | `_Depends` 里的任务 2.6 | 删该编号（存 `2.1…2.5`） | 纯坐标 |
| 2 | `…-face-split/tasks.md:182` | 「任务 2.6」标签（教训条） | 删标签，保留教训正文 | 坐标 + 事实 |
| 3 | `…-face-split/tasks.md:183` | 「任务 2.6」标签（教训条） | 删标签，保留教训正文 | 坐标 + 事实 |
| 4 | `…-face-split/tasks.md:189` | 「解法与 2.6 一致」半句 | 删半句（保留破折号后的结论） | 纯坐标 |
| 5 | `…-face-split/design.md:113` | 「2.5 与 2.6 不重叠」 | 改「各包之间不重叠」 | 坐标 + 事实 |
| 6 | `20261026-spec-standard-comments/design.md:539` | C-B6 行的「前置 C-B5」 | 改 `C-B4`（删 C-B5 后的真实前序） | 纯坐标 |
| 7 | `…-comments/design.md:551` | 「C-B4 与 C-B5 相差 1 块…」 | 删该半句，保留「批次顺序按候选块体量降序」 | 纯坐标 |
| 8 | `…-comments/tasks.md:340` | 读数链「C-B5 后 61 / 0」 | 删该段（读数属已删批次） | 纯坐标 |
| 9 | `…-comments/tasks.md:346` | 「后续批次（C-B5…C-B10）」 | 改 `（C-B6…C-B10）` | 纯坐标 |
| 10 | `…-comments/tasks.md:432` | 驳回统计「C-B5 ×3」 | 删该枚举项，**21 / 8 两总数原样** | 枚举项（计数不动） |
| 11 | `20261026-spec-standard-types/tasks.md:3` | 批号起点「T-B2 … T-B9」 | 改 `T-B3 … T-B9`，**「共七次提交」原样** | 坐标（起点） |
| 12 | `…-types/tasks.md:501` | 「与 T-B2 的反查同理」 | 删该短语，保留 `——` 后的判断 | 纯坐标 |
| 13 | `…-types/tasks.md:690` | 「T-B2 的三分法在这里指向加前缀一路」 | 删该括注片段 | 纯坐标 |
| 14 | `…-types/tasks.md:743` | 枚举「T-B1/T-B2/T-B3/T-B6/T-B7」 | 删 `/T-B2`，**「五批」原样** | 枚举项（计数不动） |
| 15 | `…-types/design.md:807` | mermaid 节点 `TB2["T-B2 与 T-B3 最小批"]` 及两条边 | 节点改 `TB3["T-B3 最小批"]`、边改 `TB1→TB3`、`TB3→TB4` | 纯坐标 |
| 16 | `20261026-spec-standard-structure/tasks.md:144` | 「与 5.2–5.5 可并行」 | 改 `5.2–5.4` | 纯坐标 |
| 17 | `…-structure/tasks.md:155` | 「与 5.1、5.3–5.5 可并行」 | 改 `5.1、5.3–5.4` | 纯坐标 |
| 18 | `…-structure/tasks.md:166` | 「与 5.1、5.2、5.4、5.5 可并行」 | 删 `、5.5` | 纯坐标 |
| 19 | `…-structure/tasks.md:177` | 「与 5.1–5.3、5.5 可并行」 | 删 `、5.5` | 纯坐标 |
| 20 | `…-structure/tasks.md:191` | `_Depends: 5.1, …, 5.5` | 删 5.5 | 纯坐标 |
| 21 | `20261104-spec-settings-card-migration/research.md:146` | 方案 B 行「需求 …/1.8 移出范围」 | 删 `/1.8` | 纯坐标 |
| 22 | `…-settings-card-migration/sanity-review.md:23` | 「列入下方矛盾 4、5」 | 改「列入下方矛盾清单」（4 已删、5 本就不存在） | 纯坐标 + 域 |
| 23 | `20261125-spec-plugin-config-unified/ui-design.md:205`（改前） | SC-05 覆盖矩阵行 | 整行删 | 整行只属该屏 |
| 24 | `…-plugin-config-unified/ui-design.md:212`（改前） | SC-11 覆盖矩阵行 | 整行删 | 整行只属该屏 |
| 25 | `…-plugin-config-unified/task-back/review-2.7.md:160` | 「00–09 连续」 | 改「00–04、06–09 连续」（D4） | 坐标 |
| 26 | `…-review-2.7.md:160` | 「运行期界面段…04–09 各一节」 | 改「04、06–09 各一节」 | 坐标（自查） |
| 27 | `…-review-2.7.md:160` | 「、05=1」示例块计数 | 删该枚举项，其余页读数原样 | 坐标（自查） |
| 28 | `…-review-2.7.md:153` | 「05:461」行锚点 | 删该锚点，**「其余 6 页」原样** | 坐标（自查） |
| 29 | `…-review-2.7.md:61` | 「05:367」行锚点 | 删该锚点，**「九页」「18 格」原样** | 坐标（自查） |
| 30 | `…-settings-card-migration/tasks.md:195` | `_Depends: 3.1, 3.2, 3.3` 里的 3.1 | 删 `3.1, ` | 纯坐标（自查；3.3 为 HEAD 既有空位，未动） |
| 31 | `…-settings-card-migration/sanity-review.md:19` | 「批 B(3.1–3.3)」 | 改「批 B(3.2)」 | 坐标（自查） |
