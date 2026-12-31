---
VERDICT: APPROVED
TASK: 3.1
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS（`node scripts/check/r-docs/index.mjs` RC=0，「check:docs通过（扫描 12 项）」）
  - TBD/TODO grep: CLEAN（两份文件 0 命中）
  - Secrets grep: CLEAN（仅 limit 文案中的 `token` 一词指宿主观投影 token 网格与 `token_map`，非凭据）
  - Static checks: N/A（纯 Markdown 交付，无 lint/typecheck 面；`R-DOCS-LINK-TARGET` 由 r-docs 门禁覆盖，新增行无链接）
  - Boundary: WITHIN（`git status --porcelain` 仅两份 limits 修改 + 本任务 `task-back/impl-3.1.md` 未跟踪）
  - Boundary audit: CLEAN（纯插入 +2/-0，无删除行、无跨包链接、未写 `plugins.bundle.settings`、未动 `docs/standards/**`/`scripts/**`/`packages/**`/`tasks.md`）
  - RED phase: VERIFIED（基线自取：`git show HEAD:docs/limits/figma-mcp.md` 的 `dsh-mcp-manager/server`=0；`git show HEAD:docs/limits/open-design-mcp.md` 的 `mcpManager.register`=2、`都由该基线提供`=1；diff 为纯插入故改前 `plugins.bundle.settings` 亦为 0）
- FINDINGS:
  1. 契约落地正确：两份文件各新增 1 条 C4，位置均在各自的 `## 共存与冲突结论` 节内（figma `:126` 节起、新增 `:132`；open-design `:39` 节起、新增 `:45`），与 design.md File Structure Plan 的 U4 两行（`:126 起的` / `:39 起的`）逐条对应。
  2. 判据全绿：figma `dsh-mcp-manager/server`=1 / `mcpManager.register`=1 / `plugins.bundle.settings`=0；open-design 1 / 3 / 0；`都由该基线提供` 仍为 1（与 design U4 判据「改前实测 1」一致），`:20` 的版本归属段未被触碰（需求 4.5 满足）。
  3. 句式一致（需求 4.1/4.2/7.1）：两行归一服务名后完全同构，均写明「只列 profile 中 `@deepseek-ai/dsh-mcp-manager/server` 配置行」「不列运行时 `mcpManager.register()` 注册的服务器」「不提供工具白名单过滤」；全仓这两份文件内 `Connectors` 仅此各 1 处，无新旧口径并存。
  4. 约束遵守：新增条目沿用本文件既有「粗体事实 + 后果」条目形态，未复述 figma 已有的审批面结论，未新增跨包链接（design U4「约束」两条均满足）；`plugins.bundle.settings` 未被新增（需求 4.4 满足）。
  5. FYI（不阻断）：C4 正文对 `@deepseek-ai/dsh-mcp-manager/server` 与 `mcpManager.register()` 加 Markdown 行内代码标记，design 表格中的 C4 字面未带反引号——属渲染格式而非措辞改动，且与本文件既有代码标识写法一致，不构成「逐字采用」的偏离。
  6. 未越界：需求 4.3（figma「主动取舍」）与需求 6 的 `docs/limits` 回填不在 3.1 票面，确未一并改动，由 3.2/4.1 承接。
- REMEDIATION: 无（APPROVED，无需整改）
- SUMMARY: 两份 MCP limits 各在共存节末尾纯插入一条同构 C4，全部机械判据（server=1/1、register≥1、`plugins.bundle.settings`=0、`都由该基线提供`=1）与 r-docs 回归均实测通过，边界内无溢出，可接受。
