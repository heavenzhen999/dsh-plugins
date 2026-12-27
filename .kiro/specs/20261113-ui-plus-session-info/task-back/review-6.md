---
STATUS: DONE
TASK: 6
RC: 0
EVIDENCE: task-back/review-6.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 6 跑一次门禁并产出验证证据（证据票；父控追加判据：build 前清 `lib` + 产物零命中 + 证据晚于最后一次代码改动）
- MECHANICAL_RESULTS:
  - Tests: PASS（我独立复跑票面原命令 `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → `TEST_RC=0`，`Test Files 13 passed (13)` / `Tests 191 passed (191)`，与 `gate.log:51-54` 逐字一致）
  - TBD/TODO grep: CLEAN（改动面仅两份 `task-back/*.md`，零命中）
  - Secrets grep: CLEAN
  - Static checks: PASS（我自跑 `typecheck` → `TSC_RC=0`、`lint` → `LINT_RC=0`、`fmt:check` → `RC=0` 580 文件、`node scripts/check-repo.mjs` → `RC=0`；build 以产物取证而非重跑）
  - Boundary: WITHIN（`git diff --name-only` = `task-back/impl-6.md` + `task-back/verify-full.md`，零源码/零文档改动）
  - Boundary audit: CLEAN（本票零代码，无跨边界协作、无新增耦合）
  - RED phase: N/A（证据票，无行为条款）
- FINDINGS:
  1. **（完整性 · 核过）六条不是只贴 RC，每条都有命令回显与真实输出**：`gate.log:2` 测试（`13 passed` / `191 passed`）、`:56` `tsc --noEmit`、`:58-92` 两段 `Build complete`（`lib/index.js 3.69 kB`、`lib/client.js 86.86 kB`）、`:93` `oxlint --deny-warnings packages scripts`、`:94-98` `All matched files … 580 files`、`:99` `check:repo通过（扫描 18 段 / 9 包）`。六项 `RC=0` 我独立复跑 5 项逐条命中（test/typecheck/lint/fmt/check-repo），build 以产物与零残留反证。
  2. **（新鲜度 · 核过）证据晚于最后一条代码提交**：`gate.log:1` 起 19:24:07、`:100` 止 19:24:18，晚于 `b9c92a7e`（19:23:49）；其后 `git status --porcelain -uall` 仅 2 行且均为本票回执/证据文件，无代码改动 → 证据出自最终状态；`verify-full.md:7` 的区间与 `gate.log` 逐字吻合，未见「门禁红→改码→重跑」痕迹。
  3. **（lib 零残留 · 核过，且结构性可反证）** 我自跑 `grep -rn -i 'session-id-badge\|showSessionIdBadge' packages/dsh-ui-plus/lib` → 无输出、退出码 1；`lib/types/client/badge/` 只有 `contracts.d.ts` / `model-badge.d.ts` / `provider-display.d.ts`；`lib` 全部条目 mtime = 19:24（build 时刻），12 个 `.d.ts` 与 `verify-full.md:27` 的计数一致。因 `scripts/lib/tsdown.base.ts:163` 为 `clean: false`，若未清 `lib` 则 `session-id-badge.d.ts` 必残留——它的缺席本身就是「清后重建」的反证。
  4. **（Suggestion · 非阻塞）`gate.log` 无任何 `RC=` 行，与 `tasks.md:107` 的票面形态不一致**：票面要求 `>> "$LOG" 2>&1; echo RC=$?`（「照抄，不现场发明」），实际日志是自造的 `=== RUN START ===` / `$ 命令` 形态。后果：六项 RC 在日志内不可机械核验，只能由输出文本推断——`typecheck`、`lint` 两项连正向成功行都没有（成功即无输出），是最弱的两个点。本轮我以独立复跑补齐（5/6），故不阻断；后续证据票应照抄票面形态，并把 `rm -rf lib` 前后的 `test -d lib` 输出一并落进日志。
  5. **（FYI）`verify-full.md:9` 的「清前 `lib existed`、清后 `AFTER_RM=gone`」在日志里没有对应输出**（`gate.log:57` 只有 marker 回显 `=== PRE-BUILD: rm -rf … ===`）。结论经我独立反证成立（见 F3），但该断言本身缺日志出处，与 F4 同源。
  6. **（FYI）`test -- --maxWorkers=1` 是否真限单 CPU 无法从日志取证**（vitest 对 `--` 后参数与文件过滤语义重叠）。实测 13/13 文件、191 例全跑，无覆盖损失，不构成本票问题。
  7. **（FYI · 证据内已自行登记）** vitest stderr 有 React `act(...)` 警告，栈指 `src/client/components/badge/model-badge.tsx:104`；191 例全通过，属警告非失败，且不在本票边界（`verify-full.md:38-40` 已按「另开票」处置，判断正确）。
- REMEDIATION: 无（APPROVED）。F4/F5 为形态问题，按「同一验证命令一 feature 只跑一次全量」不复跑；转入后续票的写法约定。
- SUMMARY: 六项命令在日志里各有命令与真实输出，RC=0 经我独立复跑五条与产物取证核对成立，证据晚于最后一次代码提交、工作区无残留、lib 清后重建且零命中，本票证据可信。

## 证据明细

### 1. 覆盖面核对（逐项对改动面）

| 项 | 覆盖的改动面 | 证据 |
|---|---|---|
| test（13 文件 / 191 例） | tsx 行为、i18n 键、`ui-plus.module.css`（`tests/client/behaviors/styles.spec.ts:41` 直读该 CSS 并断言静态规则，19 例） | `gate.log:10-54` |
| typecheck | 类型出口与 tsx 签名 | `gate.log:56` |
| build | 产物：两半区入口 + 12 个 `.d.ts` | `gate.log:58-92` |
| lint（packages + scripts） | 代码面；oxlint 不解析 CSS，CSS 面由 styles.spec 承担（仓既定口径） | `gate.log:93` |
| fmt:check（580 文件） | packages + scripts 格式 | `gate.log:94-98` |
| check-repo（18 段 / 9 包） | 仓级结构 + 版本口径：`scripts/check-repo.mjs:915-921` 校验包 README 与 `docs/limits/<pkg>.md` 的版本 blockquote（R-2-CM-DEP-2）→ 文档口径面被机械覆盖 | `gate.log:99` |

结论：无缺项，未见「缺 build / 缺 fmt」这类会漏真实风险的空洞。

### 2. 我的独立复跑读数（证据之外的第二把尺）

```
$ pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1   → TEST_RC=0   13 passed / 191 passed
$ pnpm -C packages/dsh-ui-plus typecheck                → TSC_RC=0    （无诊断）
$ pnpm lint                                             → LINT_RC=0   （无诊断）
$ pnpm fmt:check                                        → RC=0        All matched files … 580 files
$ node scripts/check-repo.mjs                           → RC=0        check:repo通过（扫描 18 段 / 9 包）
$ grep -rn -i 'session-id-badge\|showSessionIdBadge' packages/dsh-ui-plus/lib → 无输出，RC=1
$ ls packages/dsh-ui-plus/lib/types/client/badge/       → contracts.d.ts model-badge.d.ts provider-display.d.ts
```

未复跑 `build`：以产物结构 + 零残留取证替代（见 F3），避免无谓的产物覆盖。

### 3. 工作区状态（评审时点）

`git status --porcelain -uall` = 2 行，均为本票交付文件（`impl-6.md`、`verify-full.md`）；`gate.log` 命中 `.gitignore` 的 `*.log` 属层级规则预期，不提交。
