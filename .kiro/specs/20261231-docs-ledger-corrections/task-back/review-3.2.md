---
VERDICT: APPROVED
TASK: 3.2
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.2
- MECHANICAL_RESULTS:
  - Tests/回归: PASS — `node scripts/check/r-docs/index.mjs` RC=0（扫描 12 项）；旁证 `pnpm check:repo` RC=0、`pnpm check:gov` RC=0
  - TBD/TODO grep: CLEAN（`docs/limits/figma-mcp.md` 0 匹配）
  - Secrets grep: CLEAN（仅 `token`/`token_map` 等术语命中，无凭据）
  - Static checks: PASS（同上三项）
  - Boundary: WITHIN — `git status --porcelain` 仅 `M docs/limits/figma-mcp.md` + 未跟踪 `task-back/impl-3.2.md`；diff 仅此一文件 `+1/-1`（`git diff --numstat`）
  - Boundary audit: CLEAN — 未新建条目（全文件行首 `- **` 37→37，第 112–126 行节内 7→7）、未重排、未新增跨包链接、未改其它文档
  - RED phase: VERIFIED — 基线 `git show HEAD:docs/limits/figma-mcp.md | grep -c '主动取舍'` = 0
- FINDINGS:
  1. 契约逐字符合：新增句 `这是主动取舍：tools/pre-execute 只保留委托、不拦截本包工具，写操作一律放行` 与 design.md:168 的 C5 逐字一致（仅句末加「。」），`grep -c` = 1 且落在第 115 条段落内（115–116 行），满足 tasks.md:55 与 design.md:209 判据、requirements.md 需求 4 验收标准 3。
  2. 后果句保留：`撤销手段只有 Figma 自身的 undo` 仍在第 115 行（`栈。` 跨行至 116 行），原 `不设审批` / 不可逆删除等句未改动。
  3. 事实非编造：第 27 行「依赖的非公开契约」已写明 `tools/pre-execute` 钩子只做委托、不返回 `ask`/`deny`，`docs/projects/internal-contracts/figma-mcp.md:33` 同口径；新句与该既有事实一致，无自相矛盾。
  4. FYI（不阻断）：第 115 行 `tools/pre-execute` 未加反引号，而第 27 行与 internal-contracts 同标识符用反引号包裹；C5 授权「逐字采用」故判合规，仅为排版惯例漂移。
  5. FYI（不阻断）：实现者未提交（`impl-3.2.md` 仍 untracked），与 3.1 的收口形态一致——按 kiro-heaven-custom「task-back 随任务提交」，由控制器在评审通过后把该文档改动与 `impl-3.2.md` / 本评审件 / `tasks.md` 翻勾一并提交。
- REMEDIATION: 无（APPROVED）。可选清理：若后续统一反引号惯例，把第 115 行 `tools/pre-execute` 加反引号，需在 C5「逐字采用」与本文件排版惯例间二选一，属独立取舍，不在本任务范围。
- SUMMARY: 第 115 条就地补入的 C5 定性与 design 契约逐字一致、条目数与节序未变、后果句保留，三项回归检查全绿，边界未溢出。
