---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: N/A（本票零代码改动；包级回归按 tasks.md 归 4.1，未重跑，依据见下方证据清单）
  - TBD/TODO grep: CLEAN（`docs/limits/ui-plus.md` 无 TBD/TODO/FIXME/HACK/XXX）
  - Secrets grep: CLEAN（无密钥、无 `/Users/` 绝对路径）
  - Static checks: PASS（独立复跑 `pnpm check:docs` → RC=0「check:docs通过（扫描 12 项）」；`check:docs` 为本文件唯一的文本门禁，`.oxfmtrc.json` 忽略 `docs/**`，故 `fmt:check` 不覆盖该文件）
  - Boundary: WITHIN（工作区仅 `docs/limits/ui-plus.md` 变更 + 未跟踪回执 `task-back/impl-3.1.md`；未动 CSS、测试、`internal-contracts` 文档、`tasks.md`）
  - Boundary audit: CLEAN（无跨边界协作、无新依赖、无落位子句）
  - RED phase: N/A（文档任务，无行为契约变更）
- FINDINGS:
  1. [Suggestion] `ui-plus.md:19`「折叠态类名」条的失效后果未出现「静默失效」字样（写「无任何报错或提示」）。方向修正正确——该条失效是排除段失配、本包规则反被应用到折叠 rail，几何**不再**回到上游值，若强写「回到上游值」即成臆造事实；建议补一句「（属静默失效）」让「依赖的非公开契约」节的扫描口径统一，非阻断。
  2. [Suggestion] `ui-plus.md:20` 用「rail 内元素是否仍挂 `_collapsed` 类」，与 `:14`/`:17` 的「含 `_xxx` 后缀」措辞不一致；`:not([class*='collapsed'] *)` 的语义是折叠标记挂在**祖先容器**上，建议写成「rail 的祖先容器是否仍带 `_collapsed` 类」，避免维护者在叶子节点上白找。
  3. [Suggestion] `ui-plus.md:29`「首选 `:not()`」条的识别方式把「返回空集」也归到该项；空集同样可能由 `logoRow` 改名（第 3 条）造成，建议只把 `SyntaxError` 判给该项，空集指向 logo 行条。
  4. [FYI] `ui-plus.md:10`「两个 occupant 各挤半宽」非本次新造：与 `docs/projects/internal-contracts/ui-plus.md:34`（该槽是横向 flex、每个 occupant 自带 `width:100%`，两个 occupant 挤成半宽）既有事实一致；但该数字依赖已装 occupant 数为 2、单 occupant 时 `gap` 无效，可加「多 occupant 时」限定。
  5. [FYI] intro 段「`<style>` 标签仍在」→「`.armed` 激活类名仍在」经证据核实成立：`styles.ts` 只做 `document.documentElement.classList.toggle(ARMED_CLASS)`，`tests/client/behaviors/styles.spec.ts:94-98` 断言「不创建任何运行期 `<style>` 标签」。旧句与实现相反，属「同文件过时表述」就地改正，落在 C3「范围是整份 `docs/limits/ui-plus.md`」内，且未与旧句并存。
  6. [FYI] `ui-plus.md:58` 新增「本包不再依赖 `footArea` / `footerActions` 两个局部类名」，为票面「旧类名只出现在已替换语境」提供唯一出现处，并承接删掉的「类名撞车」条结论信息（同名按钮排不含该锚点故不被命中，与需求 1.5 及 `styles.spec.ts` 反例探针一致）。未新增落位子句：全文件 `落位` 1 处为既有「卡序与落位由宿主决定」，`git diff -U0` 的 `+` 行内无 `落位`。
  7. [FYI] `ui-plus.md:21`「标签限定」把 logo 行 `div` 与 New Session `button` 写成一条：两处失效互不联动（只换一侧标签只影响一侧），但属票面把「标签限定」列为单项的写法，不构成需求 3.5 所禁的「一条概括同时覆盖多项」；原「四个局部类名」合并条已拆净，登记面 11 条、失效后果 11 处、识别方式 11 处一一对应。
  8. [FYI] 需求 3.2（logo 行单独成条，含非公开契约 / 静默失效·几何回到上游值·无报错或提示 / 人工识别）、需求 3.3（改名不抛错、仅该项静默失效）、需求 3.5（按项分条）、需求 4.3（已迁移的脚部项不再把被替换类名列为现行依赖：登记面脚部条只写槽锚点，`footArea`/`footerActions` 仅以「不再依赖」出现）逐条命中；`styles.ts` 旧文件名全文 0 处、「已知功能缺口」节已改为 `src/client/behaviors/ui-plus.module.css`；`未迁移` 显式标注 2 处（New Session、logo 行）。
- REMEDIATION: 无（APPROVED）。上述 Suggestion 项可随 3.2 或文档收口一并处理，不阻断本票。
- SUMMARY: 失效登记面已按票面六项逐条重写、三要素齐备且无合并概括，边界仅限 `docs/limits/ui-plus.md` 与回执，文档门禁独立复跑退出码 0；两处超出字面的改动（intro 过时表述、配置面拆三条）经核实有事实依据且在 C3 范围内。

## 证据明细

| 项 | 核验方式 | 结果 |
| --- | --- | --- |
| 改动面 | `git status --porcelain`、`git diff --stat -- docs/limits/ui-plus.md` | 仅 1 个已跟踪文件（40+/17−）+ 未跟踪回执 |
| 三要素 | `grep -c '^  - 失效后果：' / '^  - 人工识别方式：'` | 11 / 11，与 11 条 `^- **` 依赖条目一一对应 |
| 旧脚部类名 | `grep -n 'footArea\|footerActions'` | 1 处（`:58`），「不再依赖」语境 |
| 未迁移标注 | `grep -o '未迁移'` | 2 |
| 旧文件名 | `grep -o 'styles.ts'` | 0 |
| 落位子句 | `grep -o '落位'` + `git diff -U0 \| grep '^+.*落位'` | 全文 1（既有）、新增行 0 |
| 样式表事实 | 读 `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css` | `height:auto`/`margin-bottom:0`、`height:30px`/`margin:0 2px 0px`/`padding:4px 16px`、`flex-direction:column`/`gap:4px`；S1 选择器与 `ui-plus.md:9` 逐字一致 |
| 无运行期 style 标签 | 读 `styles.ts` 与 `tests/client/behaviors/styles.spec.ts:91-98` | 成立，支撑 intro 改写 |
| occupant 计数事实 | `grep` 命中 `docs/projects/internal-contracts/ui-plus.md:34`、`packages/dsh-ui-plus/README.md:62` | 既有表述，非本次新造 |
| 文档门禁 | `pnpm check:docs` | RC=0，扫描 12 项 |
| 绝对路径 | `grep -n '/Users/'` | 0（回执内 `/Users/` 仅为核查项名称本身） |
