---
STATUS: APPROVED
TASK: 2.1
RC: 1
EVIDENCE: task-back/review-2.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.1
- MECHANICAL_RESULTS:
  - Tests: FAIL (RC=1) — 读实现者落盘证据 `/tmp/impl21-test.log`：`Test Files 1 failed | 8 passed (9)`、`Tests 1 failed | 104 passed (105)`；唯一失败为 `tests/client/behaviors/styles.spec.ts:175` 的旧脚部选择器文本断言（`expect(SHEET_TEXT).toContain(FOOTER_ACTIONS_SELECTOR)`，常量见该文件第 12 行 `[class*='footArea']:not([class*='collapsed'] *) > [class*='footerActions']`），按 tasks.md 任务 2.2「文本断言把脚部选择器换为新形态」由后继任务承接，属任务顺序下的预期中间态；我逐项复核失败集合严格仅此一条，无其它失败、无其它失败文件，故按票面分工不据此拒绝。未重跑全量套件（diff 为 CSS-only，证据 posterior 无代码改动）。
  - TBD/TODO grep: CLEAN（改动文件 0 匹配，含 `TBD|TODO|FIXME|HACK|XXX`）
  - Secrets grep: CLEAN（0 匹配，含 `sk-|api[_-]?key|token|password|Bearer`）
  - Static checks: PASS（`pnpm -C packages/dsh-ui-plus typecheck` 落盘证据 `/tmp/impl21-typecheck.log` 仅 `$ tsc --noEmit` 回显、无任何诊断，与 RC=0 一致；本次 diff 为 CSS-only，对 tsc 面为零，故按落盘证据采信、不重跑）
  - Boundary: WITHIN（`git status --porcelain` 仅 ` M packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css` 与 `?? .kiro/specs/…/task-back/impl-2.1.md`；测试、文档、`styles.ts`、`tasks.md` 零改动，未 commit）
  - Boundary audit: CLEAN（未预改 2.2 的测试同步，也未预改 C3/C4 两份文档；注释改写只描述本规则的新定位依据，未夹带下游结论）
  - RED phase: N/A（选择器文本迁移，无独立可测行为变更；测试同步按 spec 归 2.2，`impl-2.1.md` 第 36 行已如实披露「无 RED／GREEN，读数仅作中间态取证」，未把中间态包装成绿）
- FINDINGS:
  1. 选择器与设计契约逐字一致（机械比对，非目测）：脚本取 `design.md` 第 210 行 S1 单元格文本与 `ui-plus.module.css:23` 去壳后字符串，`EXACT MATCH: True`，即 `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)`——前导 `.armed `、单引号、`:has(>` 与既有 `:not()` 段与契约同形，无自创变体、无简化。
  2. 改动面即为票面要求的两处，未溢出：`git diff` = 4 insertions / 4 deletions，逐行核对为「注释块 3 行 → 3 行」+「脚部规则选择器 1 行 → 1 行」；`diff <(git show HEAD:… | tail -n 4) <(tail -n 4 …)` 仅第 1 行（选择器）不同 → `flex-direction: column;` / `gap: 4px;` 逐字未动（需求 1.1 的「排间行距与排布结果与迁移前一致」在选择器/声明层面成立，视觉终判归 4.2 实机目视）。规则条数 3（`^\.armed ` 计数 3）、文件头注释（第 1–5 行，讲 `!important`）与 logo 行/New Session 两条规则（第 7–16 行）经 `git show HEAD` 对照 `IDENTICAL`，满足「逐字不动」（需求 3.1、2.3、2.6 的规则面不动即由该对照证实）。
  3. 注释是就地改写而非并列保留：第 18–22 行现文为槽锚点理由「\`sidebar.footer.action\` 槽锚点是按钮排容器的直接子元素，故用 \`:has(>\` 从容器侧命中它」，并保留「提问框横向按钮排不含该锚点，不受影响」「宿主未渲染该锚点时规则静默不生效」「折叠态由 \`:not()\` 段排除」三点；旧理由（`footArea` 是全仓唯一合法祖先锚点）连同旧选择器一并消失——`grep -E 'footArea|footerActions'` 全文件 = 0（含注释），与tasks.md「不并列保留旧选择器与旧理由」「文件中脚部区域与按钮排两个局部类名不再出现」逐字对应。
  4. 相邻期望全部保住：`!important` = 0、硬编码 hash（`#xxxx` / `_xxxxx` 形态）= 0、`.armed ` 前缀 = 3（关闭态整表失效的载体未变，C2/`styles.ts` 零改动）。
  5. 需求逐条落点（我只用原章节号）：1.1 声明逐字未动（见第 2 条）；1.2 选择器不再以局部类名为前提（见第 3 条）；1.3 无运行期探测、无 `throw`，宿主不渲染锚点时 `:has(>` 不命中即静默不生效；1.4 折叠态排除段 `:not([class*='collapsed'] *)` 逐字沿用；1.5 提问框容器内不存在 `data-slot='sidebar.footer.action'` 直接子元素（`research.md:33` 的页脚 JSX 与第 52 行槽占用者扫描为据），故不被命中；1.6 命中对象仍是 `footerActions` 容器、`settingsArea` 是兄弟节点（`research.md:33`），选择器不触及其位置与间距；1.7 作用域与开关接线未改；2.3/2.6 S2 逐字在文件（脚本核对 `True`）；3.1 S3 逐字在文件（`True`）。
  6. 边界 C1 遵守：本任务票面 `_Boundary: C1_` 即「样式规则集」，实际改动文件仅该 CSS，测试同步（C1/C2 的文本断言面）留给 2.2，文档面（C3/C4）留给 3.1/3.2，无「为了让本票变绿而越界改测试」的痕迹（`git status` 可证），也未把集成任务行为塞进本票。
  7. 契约不变量核对：design C1 要求「三条规则各一个选择器、全部带 `.armed` 前缀；规则条数恒为 3」，现状 3/3 成立；特异度按契约由 (0,4,0) 降为 (0,3,0)（`:has()` 取参数最大者 (0,1,0)），仍高于上游 `.footerActions` (0,1,0) 与 `.collapsed .footerActions` (0,2,0)，与 design 第 221 行的风险接受一致，不构成静默偏离。
  8. Suggestion（非阻塞）：`design.md:126` 把待改写的注释写作「文件头注释（祖先锚点理由）」，而祖先锚点理由实际位于规则级 JSDoc（CSS 第 18–22 行），文件头（第 1–5 行）讲的是 `!important`；实现按 tasks.md「该规则上的字段注释」处理并保留文件头，取舍正确（任务文本优先），但 design 该处措辞可在 5.1 收尾时顺手收紧，免得复查者按字面去找文件头。
  9. FYI：失败用例 `styles.spec.ts:174` 内另有两条断言（`flex-direction: column` / `gap: 4px`）在第 175 行失败后不会执行，故脚部声明文本此刻暂处无断言状态；我以 `git show HEAD` 逐字对照确认这两条声明内容未变，风险为零，2.2 恢复文本断言后自动补齐。
  10. FYI：`/tmp/impl21-typecheck.log` 未显式记录 `RC=`（只有 `$ tsc --noEmit` 回显），与 house 形态（命令 + `RC`）有差距；本次因 diff 为 CSS-only 不影响判定，但后续票的日志仍应带退出码，便于评审直接采信而不必推断「无诊断即 0」。
- REMEDIATION: 无（APPROVED；第 8–10 条为非阻塞，分别归 5.1 措辞收尾、2.2 恢复断言、后续票日志形态）
- SUMMARY: 改动严格限定在脚部一条规则的选择器与规则级注释，选择器与设计 S1 逐字一致、声明/条数/`.armed` 前缀/折叠态 `:not()` 段全部保持、旧类名与旧理由零残留、S2/S3 逐字未动，唯一失败经逐项核对仅为旧脚部选择器文本断言（2.2 承接）且 typecheck 为 0，边界与证据纪律干净，准予通过。
