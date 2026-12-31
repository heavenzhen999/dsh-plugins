---
STATUS: APPROVED
TASK: 4.3
RC: 0
EVIDENCE: task-back/review-4.3.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.3
- MECHANICAL_RESULTS:
  - Tests: N/A（本票纯文档、代码零改动，不重跑；包级证据沿用 `task-back/verify-4.1.md` 的 `RC: test=0 typecheck=0`，产生于最后一次代码改动之后）
  - TBD/TODO grep: CLEAN（`docs/limits/ui-plus.md`、`impl-4.3.md`、`verify-cross-doc.md` 0 命中）
  - Secrets grep: CLEAN（模式命中全为 `task-back` 文件名假阳性 `sk-b`；无凭据、无 `/Users/...` 绝对路径）
  - Static checks: PASS（`pnpm check:docs` RC=0「扫描 12 项」；`pnpm fmt:check` RC=0「1111 文件格式正确」；与实现者读数一致）
  - Boundary: WITHIN（`git status --porcelain` 仅 `M docs/limits/ui-plus.md` + `?? task-back/impl-4.3.md`、`?? task-back/verify-cross-doc.md`；`tasks.md`、样式表、测试、`docs/projects/internal-contracts/ui-plus.md`、spec 面均未动）
  - Boundary audit: CLEAN（唯一实质改动落在 C3 文件 `docs/limits/ui-plus.md:21-23`；无跨边界协作、无新增选择器或依赖）
  - RED phase: N/A（文档交叉核对任务，无行为变更）
- FINDINGS:
  1. [Suggestion] `docs/limits/ui-plus.md:21` 标题括注「（logo 行规则不带标签限定）」与 `:22` 失效后果句「logo 行规则只按局部类名匹配，上游换标签不影响它」陈述同一事实两次；非错误、也不构成旧新并存（旧句已整体替换），但一行一项的观感更干净的做法是只留后果句、标题只写依赖点 `New Session = button`。
  2. [Suggestion] `docs/limits/ui-plus.md:28` 的人工次选 `div[class*='logoRow']` 含 `div` 元素限定，与第 21 行「logo 行规则不带标签限定」在读者层面易读成矛盾；实现者在核对表第 11 项已注明「次选加元素限定是为把特异度抬到 (0,1,1)」（裸 `[class*='logoRow']` 仅 (0,1,0)，与上游展开态 `.logoRow` 打平），该口径成立，故判为「非矛盾」；建议日后改写为「换成带元素限定的等价形态」以免误读。
  3. [FYI] 规格侧勘误（`design.md`「声明条数恒为 5」实物 7、C1 契约表 S2 记 (0,3,0) 实际 (0,3,1)）未私改 spec 面：`git diff` 无 `design.md` / `research.md` / `tasks.md` 改动，且 `impl-3.2.md:44`、`impl-4.2.md:37` 已有登记，处置正确。
  4. [FYI] `tasks.md:69-73` 的任务 4.3 无 `_Boundary:_` 行，边界按 design C3（`:240-251`）/ C4（`:253-264`）判定；本次改动落在 C3 的同一文件内，属任务原文「发现差异当场修掉并回填」的授权范围，不构成越界。
- REMEDIATION: N/A（以上均为可选建议，不构成接受前提）
- SUMMARY: 「标签限定」条把样式表里不存在的 `logo 行 = div` 依赖改成 `New Session = button` 属实且必要（`ui-plus.module.css:7` 的 logo 规则无元素限定、全文无 `div[class*`），改后三要素齐备、失效说法与样式表及现状描述一致；11 项核对逐项给出「一致 / 不一致已修」、无悬空项，门禁读数复现，边界干净，准予通过。

## 独立复核明细（不采信实现者自述）

| # | 核对项 | 我的复核方式与读数 | 结论 |
| --- | --- | --- | --- |
| A | 修正的属实性（任务关键点） | `ui-plus.module.css:7` = `.armed [class*='logoRow']:not([class*='collapsed'] *)`，无元素选择器；`:12` = `.armed button[class*='newSession']…`，确有 `button`；样式表 `div[class` 计数 **0** | 改前「logo 行 = div」是真失配，修改方向正确 |
| B | 三方选择器逐字一致（需求 4.1） | 脚本比对 §1 表格三个选择器单元格「全文 + ` {`」在样式表存在：`True / True / True`；`limits:9` 反引号内脚部串与 `:23` 等值 `True` | 一致 |
| C | 改后三要素（任务 3.1 口径） | `limits:21` 依赖点 = `button`；`:22` 后果 = 「静默失效」+「无任何报错或提示」+「几何回到上游值」三句齐；`:23` 识别 = 看展开态 New Session 的 tagName + Computed 判据，可操作 | 三要素齐备，无合并概括（后果只覆盖 New Session 一项） |
| D | 迁移状态两处一致（需求 4.2 / 4.4） | 登记面「已迁移 / 已修复」= 0 / 0、「未迁移」= 2（`:12`、`:15`）；C4 §1「已迁移」= 1（`:19` 脚部）、「未迁移」= 2（`:17`、`:18`）；脚部在登记面以「定位依据＝槽锚点 + 该锚点失效面」表达同一事实 | 无「一处静默失效、另一处已迁移/已修复」 |
| E | 失效说法不冲突 | C4 §1 内「静默」/「无任何报错」= 0（`:25` 只引用登记面）；登记面样式定位 7 条后果栏 7/7 含「静默失效」或「无任何报错或提示」 | 一致 |
| F | 已迁移项旧类名退场（需求 4.3） | `footArea` / `footerActions`：C4 §1 = 0 / 0；登记面各 1 次且唯一语境为 `limits:58`「本包不再依赖…」；`(0,4,0)` 两文档 = 0 | 一致（仅历史/背景语境） |
| G | 折叠态依赖与基线 | 样式表 `:not([class*='collapsed'] *)` = 3 处 = 规则 3 条；基线 36px / 12px 三处（`limits:24`、C4 `:27`、`css:2`）同值同归属 | 一致 |
| H | 悬空差异项 | `verify-cross-doc.md` 11 行结论均落在「一致 / 不一致已修」，无「待定」「待人工」，修正记录 1 处已回填 | 悬空 0 |
| I | 「为了凑一致而淡化矛盾」抽查 | 唯一存在张力处是 `limits:28` 次选含 `div` 限定；实现者未写成「完全一致」，而是单列第 11 项并给特异度理由（裸属性选择器 (0,1,0) 与上游 `.logoRow` 打平，需 +1） | 属口径说明，非淡化 |
| J | 3.1 其它约束 | 变更行「落位」0 命中（未引入宿主落位类子句）；无本机绝对路径；旧句整体替换、无新旧并存 | 满足 |
