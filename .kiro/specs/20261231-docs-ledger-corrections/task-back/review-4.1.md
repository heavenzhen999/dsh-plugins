---
VERDICT: APPROVED
TASK: 4.1
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（`node scripts/check/r-docs/index.mjs` RC=0「扫描 12 项」；`pnpm check:all` RC=0「15 项」）
  - TBD/TODO grep: CLEAN（diff 内无 TBD/TODO/FIXME/HACK/XXX）
  - Secrets grep: CLEAN（单行文档改动，无凭据模式）
  - Static checks: PASS（全量门禁含 check:repo/docs/gov/typecheck/test/build，RC=0）
  - Boundary: WITHIN（仅 `docs/limits/figma-mcp.md`，1 hunk +1/−2；另 `task-back/impl-4.1.md` 为本层规定的回执物）
  - Boundary audit: CLEAN（未触及同节其它条目、未改 tasks.md / spec 正文 / 标准与规则面）
  - RED phase: VERIFIED（以 `git show HEAD:docs/limits/figma-mcp.md` 独立复算：s13=1、e04=1、d1208=0、绿档=0、节内条目 7、`不修的理由` 7、132 行）
- FINDINGS:
  1. FYI｜契约与需求逐条命中：`figma-mcp.md:120` 逐字含 C7「「桥已起但插件未连」黄档已于 2026-12-08 实测取到；「已连接」绿档待 E-01 一次真机读数」，满足 6.1；`未实测，待 S13`、`E-04 黄档读数`、`未实测`、`S13`、`E-04` 全文归零，满足 6.2。
  2. FYI｜保留项核对通过：四态枚举（「状态未知」/ 依赖未安装 / 桥已起但插件未连 / 已连接）、`不逐个核对上游工具清单`（1 处）、`不修的理由`（7=7）、「静默失效」后果句均在原句内，满足 6.4；节内条目 7=7，行数 132→131。
  3. Suggestion｜`docs/todo/20261231-todo项状态汇总.md:45`（N-13 行）仍写 `figma-mcp.md:121` 与「待 E-04 黄档读数」，且该行号已随本改动前移（现为 120）；该台账行按 design 归 5.1/5.2 回填，不属本票边界，此处仅登记衔接依赖，不要求本票修改。
  4. FYI｜`E-01` 在 doc 内无定义，但台账 `20261231-todo项状态汇总.md:54` 有同名条目（绿档缺一次真机读数、黄档 2026-12-08 已取），指代可解析；design 的 `承载 :120-121` 为改动前坐标，改动后收敛为 `:120`，属 spec 取证记录、无需回改。
- REMEDIATION: N/A（APPROVED）
- SUMMARY: 单行就地改写逐字落在契约 C7、三项可观察判据（旧表述归零、新表述命中、节内条目数与不修理由计数不变）经独立复算与全量门禁确认，改动严格待在 U8 边界内。
