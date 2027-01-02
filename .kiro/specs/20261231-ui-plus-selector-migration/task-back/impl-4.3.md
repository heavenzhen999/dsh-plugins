---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/verify-cross-doc.md
---

## 变更摘要

- 交叉核对三方：样式表 `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css`（规则 3 条 / 声明 7 条）↔ 失效登记面 `docs/limits/ui-plus.md`（C3）↔ 选择器现状描述 `docs/projects/internal-contracts/ui-plus.md` §1（C4）。结论落 `task-back/verify-cross-doc.md`：核对项 11 项，一致 10、不一致已修 1，**悬空差异项 0**。
- 唯一真实差异在登记面「标签限定」条：原文写「logo 行 = `div`、New Session = `button`」，而样式表 logo 规则（`ui-plus.module.css:7`）无元素选择器、全文无 `div[class*` 形态，§1（逐字抄自样式表）同样不含 `div` —— 登记面对同一项多报了样式表里不存在的依赖。已在 `docs/limits/ui-plus.md:21-23` 就地改写为「标签限定：New Session = `button`（logo 行规则不带标签限定）」，失效后果收敛到 New Session 一项并补明 logo 行不受换标签影响，识别方式只留 New Session 的 tagName 判据。
- 其余 10 项核对为一致：脚部槽锚点（已迁移，两处选择器串等值）、旧局部类名 `footArea` / `footerActions` 已不在任何现行依赖位（§1 全文 0 次；登记面仅 1 次且语境为「不再依赖」）、New Session 与 logo 行两处均「未迁移」、折叠态类名依赖与样式表 3 处 `:not()` 段对齐、折叠态基线 36px / 12px 三处同值同归属、三行选择器文本与样式表逐字一致、迁移状态与失效说法无相反表述。
- 改动面：`docs/limits/ui-plus.md`（1 条 3 行改写）+ 新增 `task-back/verify-cross-doc.md`、`task-back/impl-4.3.md`。未改样式表、测试、`docs/projects/internal-contracts/ui-plus.md`、`tasks.md`；未 git commit。

## 证据明细

| 项 | 值 |
| --- | --- |
| 核对项数 / 一致 / 不一致已修 / 悬空 | 11 / 10 / 1 / 0 |
| 逐字比对 | 脚本抽取 §1 三个选择器单元格，判据「全文 + ` {`」在样式表出现：`True / True / True`；`limits:9` 反引号内脚部选择器串 == `css:23`：`True` |
| 折叠态排除段 | 样式表 `:not([class*='collapsed'] *)` 计数 = 3，与规则条数 3、登记面「三条规则都靠该段排除」一致 |
| 旧类名残留 | `footArea` / `footerActions`：§1 = 0 / 0；登记面 = 1 / 1（`limits:58`「本包不再依赖……」）；两文档 `(0,4,0)` = 0 |
| 状态词 | §1：已迁移 1（`:19` 脚部）、未迁移 2（`:17` logo、`:18` New Session）；登记面：未迁移 2（`:12`、`:15`）、已迁移 0（脚部以「定位依据＝槽锚点」表达）；无一处把静默失效项写成已迁移/已修复 |
| 失效说分离 | §1 区间「静默」0 次、「无任何报错」0 次（`:25` 只给指向登记面的链接）；登记面样式定位 7 条的后果栏 7/7 含「静默失效」或「无任何报错或提示」；登记面全文「已修复」0 次、「已迁移」0 次 |
| 修正后复验 | 同脚本复跑：`logo 行 = div` 残留 `False`、`logo 行需为` 残留 `False`、`New Session = button` 在 `True`、三条逐字一致仍 `True` |
| 文档门禁 | `pnpm check:docs` → `DOCS_RC=0`（「check:docs通过（扫描 12 项）」） |
| 格式门禁 | `pnpm fmt:check` → `FMT_RC=0`（1111 文件，`All matched files use the correct format.`） |
| 绝对路径 | 两个文档与本回执内本机主目录前缀计数 = 0 |
| 日志 | `/tmp/v43-docs.log`、`/tmp/v43-fmt.log`（系统临时目录，不入仓） |
| 测试 | 未跑包级测试 / 类型检查：本票零代码改动，包级回归归 4.1，证据 `task-back/verify-4.1.md`；本票证据为文档交叉核对 |

## 需求与设计对照

- Requirements 4.3（已迁移项不得把旧类名列为现行依赖）：逐条核对登记面与 §1 的依赖位，`footArea` / `footerActions` 已退出全部现行依赖表述，唯一出现处 `limits:58` 明写「不再依赖」——判为满足；`(0,4,0)` 旧特异度两文档归零。
- Requirements 4.4（两份文档对同一项状态与失效说法一致）：按脚部、New Session、logo 行、折叠态类名、标签限定、折叠态基线六项逐一比对状态词与失效说法，唯一冲突项（标签限定）修掉后无悬空差异；未把「一处静默失效、一处已迁移」留在任何一处。
- Requirements 4.1 / 4.2（背景）：三行选择器与样式表逐字一致（脚本验证）、未迁移项两处均有显式标注，作为本票「一致」判定的前提一并复核。
- Design · C3「失效登记面」：核对范围覆盖整份 `docs/limits/ui-plus.md`（样式定位 7 条 + 配置与表单面 4 条），本次只改命中差异的一条，其余条目只读复核、未改口径。
- Design · C4「选择器现状描述」：`§1` 表格四字段未动、选择器列复验逐字一致、未迁移标注仍在，本票不改该文件。
- Design · Testing Strategy 手工复核③：结论落 `task-back/verify-cross-doc.md`，逐项给「一致 / 不一致已修」，无三值结论词。
- Design · Requirements Traceability `4.3`（「全文检索 `footArea` 只出现在历史/背景语境」）与 `4.4`（逐项交叉核对）：两条判据均按原文执行并留读数。

## 边界与偏差

- 文件面：`docs/limits/ui-plus.md`（唯一修改）+ `task-back/verify-cross-doc.md`、`task-back/impl-4.3.md`（新增）。未改 `tasks.md`、未 `git commit`、未越界改代码/测试。
- 规格面已知勘误（`design.md` 声明条数写 5、C1 契约表 S2 记 (0,3,0)）按派发边界**不私改**，只在 `verify-cross-doc.md` 第二节记为「不作差异、由 3.2 / 4.2 的勘误登记承接」，避免出现「本票改规格面」的越界。
- `limits:28` 的次选选择器 `div[class*='logoRow']` 保留原样：那是人工手动替换建议（加元素限定把特异度抬到 (0,1,1)），不是现行依赖声明，已在核对表第 11 项注明口径，未按第 6 项一并改写。
- 修正后的「标签限定」条只写 New Session 一项既存依赖，未引入新依赖、未合并多项，符合需求 3.5 的分条口径；改后条目数仍为 11 条（登记面结构未变）。
