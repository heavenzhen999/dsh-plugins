---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- 只改 `docs/projects/internal-contracts/ui-plus.md`（`13 insertions(+), 24 deletions(-)`）与本回执；未动 CSS、测试、`docs/limits/ui-plus.md`、`tasks.md`，未 commit。
- §1 原「1–5 编号列表（五条声明拆成五条）」就地改写为**一张四列表**，字段按设计 C4 固定为「目标 / 选择器 / 迁移状态 / 声明」，并按项合并为三行：logo 行（`height: auto` + `margin-bottom: 0`）、New Session 按钮（`height: 30px` + `margin: 0 2px 0px` + `padding: 4px 16px`（30−8=22=行盒高））、脚部动作槽排布（`flex-direction: column` + `gap: 4px`）。
- 三行迁移状态逐项显式：脚部「已迁移（以宿主槽锚点定位）」、New Session「未迁移（槽内占用者形态未证实，仍依赖上游局部类名 `newSession`）」、logo 行「未迁移（无可替代的槽锚点，仍依赖上游局部类名 `logoRow`）」。选择器文本逐字取自样式表，含字面 `.armed ` 前缀、单引号属性选择器、`:not([class*='collapsed'] *)`；脚部一行取新的 `:has(> [data-slot='sidebar.footer.action'])` 形态。
- 保留的现行事实按现状重写：脚部改纵向的理由（槽自身横向 flex、occupant 自带 `width:100%`、`gap: 4px` 行距、单 occupant 时 `gap` 无效、间距挂被命中容器而不推 Settings 区），脚部从容器侧命中的理由（槽锚点是容器**直接子元素**、提问框按钮排不含该锚点、折叠态由 `:not()` 段排除）。旧依赖说明（以 `footArea` 作祖先锚点、另处同名按钮排的取舍）整段删除，表下不再保留任何旧类名。
- 特异度句逐条改写为准确数字：logo 行 **（0,3,0）**（`.armed` + 属性选择器 `[class*='logoRow']` + `:not()` 段内的属性选择器）、New Session **（0,3,1）**（同一构成再加命中段的 `button` 元素选择器，第三位 +1）、脚部槽排布 **（0,3,0）**（`.armed` + `:has()` 取其括号内 `[data-slot='sidebar.footer.action']` 参数的特异度 + `:not()` 段内的属性选择器）；「靠特异度取胜」的结论与零 `!important` 保留，(0,4,0) 全文消失。原「折叠态下不匹配即核心变体原样生效」「零硬编码 hash」两条原意保留。
- 失效后果不在 §1 抄录，改为单句引用失效登记面（相对链接 `../../limits/ui-plus.md`：「每一项依赖失效后的后果与人工识别方式见失效登记面……本文不重复抄录」）。
- 取值来源文件核查：「总控」行已是 `ui-plus.module.css`（无需改动）；全文 `styles.ts` 只剩 §3 源码布局的一处源码路径描述（合法，非取值来源表述），未误删。

## 证据明细

| 项 | 值 |
| --- | --- |
| 改动文件 | `docs/projects/internal-contracts/ui-plus.md`（`git status --porcelain` 仅此一项 `M`）、本回执 |
| 选择器逐字对照 | 脚本抽取表格选择器列与样式表行比对：三条均 `CSS-EXACT`（即以「选择器 + ` {`」形式在 `ui-plus.module.css` 中逐字存在）。① `.armed [class*='logoRow']:not([class*='collapsed'] *)` ② `.armed button[class*='newSession']:not([class*='collapsed'] *)` ③ `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)` |
| 声明覆盖 | 样式表五条声明 `height: auto` / `margin-bottom: 0` / `height: 30px` / `margin: 0 2px 0px` / `padding: 4px 16px` 与两条排布声明 `flex-direction: column` / `gap: 4px` 共 7 条，样式表与文档内均命中 |
| 旧选择器残留 | `footArea` = 0、`footerActions` = 0、`(0,4,0)` = 0（全文计数，非仅新增行） |
| 特异度逐条核对 | 按样式表实际选择器重算：`.armed`(0,1,0) + `[class*='logoRow']`(0,1,0) + `:not([class*='collapsed'] *)`(0,1,0) = logo 行 (0,3,0)；同类构成再加 `button`(0,0,1) = New Session (0,3,1)；`.armed`(0,1,0) + `:has(> [data-slot='sidebar.footer.action'])`(0,1,0，取括号内参数) + `:not(…)`(0,1,0) = 脚部 (0,3,0)。文档内三条规则各写自己的数字，不再写成同一数字 |
| 迁移状态计数 | `未迁移` = 2（logo 行、New Session）、`已迁移` = 1（脚部） |
| 失效后果未抄录 | §1 区间内 `静默` = 0、`无任何报错` = 0、`回到上游` = 0；`失效后` = 1 且唯一出现于引用失效登记面的那一句 |
| 链接可用 | 相对路径 `../../limits/ui-plus.md` 解析到 `docs/limits/ui-plus.md`，文件存在 |
| 与 3.1 产物一致 | `docs/limits/ui-plus.md` 脚部条＝槽锚点（其选择器串与本表第三行同源）、New Session 条与 logo 行条均写「未迁移」，两处无「一处已迁移、一处未迁移」的冲突 |
| 取值来源表述 | 全文 `取值` 命中 3 行：本文件 §1 总控行（`ui-plus.module.css`）、§2 读值口径（与取值来源无关）、§3 源码路径；`styles.ts` 命中 1 行（§3 源码布局，合法） |
| 文档门禁 | `pnpm check:docs` → `DOCS_RC=0`，回显 `check:docs通过（扫描 12 项）` |
| 格式门禁 | `pnpm fmt:check` → `FMT_RC=0`，`All matched files use the correct format.`（1111 文件） |
| 绝对路径核查 | 文档与回执全文均无本机绝对路径（主目录前缀计数 = 0） |
| 日志 | `/tmp/i32-docs.log`、`/tmp/i32-fmt.log`（首轮）与 `/tmp/i32-docs4.log`、`/tmp/i32-fmt4.log`（整改后复跑），系统临时目录不入仓 |
| 测试 | 未跑包级测试：本任务零代码改动，`tasks.md` 把包级回归归 4.1 |

## 边界与偏差

- 文件面：仅 `docs/projects/internal-contracts/ui-plus.md` + 本回执；未改 `tasks.md`、CSS、测试、`docs/limits/ui-plus.md`；未 `git commit`。
- 表述取舍（提请评审确认）：旧「1–5」五条按声明拆分的列表合并为按项三行，是本票「三行逐一给迁移状态」的直接要求；特异度按票面「可写在表后说明」落在表下 `零 !important` 条内，表格仍保持 C4 固定的四个字段，未增删列。
- New Session 的「未迁移」理由写作「槽内占用者形态未证实」，与设计 C5 的结论口径一致（未证实 → 不触发迁移支），未写回「已证实/已迁移」。
- 未迁移项只写「仍依赖上游局部类名」，不写失效后果；失效后果一律由失效登记面承担（需求 4.4 的两处一致性靠状态词 + 依赖点两处对齐）。
- **规格勘误（待上报 / 人工裁决，不在本任务改 spec 面）**：spec 面把 S2 记为 (0,3,0)，按 CSS 特异度规则重算应为 (0,3,1)——命中段的 `button` 元素选择器计入第三位。涉及两处：`design.md` C1 契约表 S2 行（记 (0,3,0)）、`research.md` 的「既有特异度：三条几何规则 (0,3,0)、脚部规则 (0,4,0)」把带 `button` 的 New Session 选择器并进 (0,3,0)。与之相对，`design.md` 的 S1 / S3 两行 (0,3,0)、C1 Implementation Notes 里「S1 比旧规则低一级（(0,4,0) → (0,3,0)）」以及 `research.md` 的脚部 (0,4,0)（迁移前旧选择器）与重算一致，不属勘误。本任务按重算事实写作 S2 (0,3,1) 并在此登记该 spec 面偏差，未改 `design.md` / `research.md` / `tasks.md`。
