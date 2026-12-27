# 特性级校验报告 · 23.1–23.4（额度展示口径）

## Validation Report
- DECISION: MANUAL_VERIFY_REQUIRED
- MECHANICAL_RESULTS:
  - Tests: PASS — 提交 `5cbb2e1b` 的 pre-commit `pnpm check:all` 9/9 RC=0（含 lint / fmt / repo / standards / gate / git / typecheck / test / build；test 61 文件 1388 用例）
  - TBD/TODO grep: CLEAN（改动面零匹配）
  - Secrets grep: CLEAN
  - Smoke boot: MANUAL_REQUIRED — 本 worktree 无 dsh CLI，`pnpm smoke` 不可执行（RC=1），与批三、22.1 登记同一缺件
- INTEGRATION:
  - Cross-task contracts: PASS — `PROVIDER_WINDOWS` 被详情阈值行与设置卡阈值列共用同一真源；`monthlyRemaining` 沿 `BalanceView → InstanceQuotaView → normalizeQuota → StripQuotaReading` 单向透传，无反向依赖
  - Shared state consistency: PASS — 读数行窗口仍取 `percentByWindow` 实际键；阈值行取能力表，二者不互相污染
  - Boundary audit: PASS — 改动面限 `shared/`、`behaviors/`、`client/`、`design/tokens.css`、对应 tests 与 limits；无上游溢漏
- COVERAGE:
  - Requirements mapped: 需求 8.1–8.5 各有落点（阈值裁剪 / 金额类无阈值 / 月度金额档 / 成功色 / 整数化），既有 43/43 矩阵不变
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无 — 与 design 的「额度展示口径」小节一致
  - Dependency direction: 无违规
  - File Structure Plan vs actual: 一致（无新增文件；`design/cost-panel-sidebar/tokens.css` 的值改为标准 `success` 对）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无
- REMEDIATION: 无（非 NO-GO）。唯一缺件仍是运行时冒烟：需在有 dsh CLI 的宿主上确认 Open Design 阈值行无「月」、Command Code 读数行出现月度 credits、正常档为绿色、百分比为整数
