## Review Verdict
- VERDICT: APPROVED
- TASK: 6.1
- MECHANICAL_RESULTS:
  - Tests: PASS（评审者自跑 `pnpm -C packages/dsh-prompt-hub typecheck` + `pnpm -C packages/dsh-prompt-hub exec vitest run --maxWorkers=1`，RC=0，Test Files 30 passed / Tests 718 passed；`6929339` 新增的两条用例随回退移除，计数回到 `5e566f6` 基线口径）
  - TBD/TODO grep: CLEAN（`impl-6.1.md`、`host-verification-result.md` 零 `TBD|TODO|FIXME|HACK|XXX`）
  - Secrets grep: CLEAN
  - Static checks: PASS（typecheck RC=0）
  - Boundary: WITHIN（`bd5a358` 是 `6929339` 的完整回退，`git diff 5e566f6 bd5a358 -- packages/dsh-prompt-hub` 为空，代码/测试恢复 `5e566f6` 状态；`git status --porcelain` 仅未跟踪任务产物 `.md`，无代码改动）
  - Boundary audit: CLEAN（复评整改已撤回越界改动；未再触碰 `panel-state.ts` 行为）
  - RED phase: N/A
- FINDINGS:
  1. [Resolved] 上轮阻塞项（越界行为改动）：`bd5a358` 完整回退了 `6929339` 对 `packages/dsh-prompt-hub/src/client/behaviors/panel-state.ts`、`tests/client/behaviors/panel-state.spec.ts`、`tests/client/components/panels/prompt-hub-panel.spec.tsx`、`tests/host/behaviors/config.spec.ts` 的改动，代码与测试和 `5e566f6` 逐字节一致；关闭浮层不再清空 `ui.filter`，恢复既有「重开保留本会话搜索词与标签筛选」语义，符合需求 6.1（`requirements.md:74`）与旧规格 `20261216-prompt-hub-overlay/requirements.md:41`、旧实测 HV-8（`task-back/host-verification-result.md:66`）。
  2. [Resolved] 重开语义取证（`host-verification-result.md:22`，构建 `bd5a358`）：打开面板搜「HV临时条目」并点 `hv` 标签 → Esc 关确认保留面板与筛选、焦点回删除按钮 → Esc 关面板焦点回输入框 → 重开：搜索框仍为「HV临时条目」、12 个 `hv` 标签 `aria-pressed=true`、列表仍为 12 条筛选结果、焦点在搜索框、无残留删除确认（回到列表视图、清表单目标/临时确认），与既有语义一致。隔离环境 `/tmp/dsh-prompt-hub-gui-home/prompt-hub/prompts.json` 现为 28 条，标题含 `HV临时条目` 的 12 条且 12 条均带 `hv` 标签，与表中计数一致。
  3. [Resolved] 三值口径：结果表 6.1 各项结论均为「通过 / 未验证」（`:19` 输入卡片高度变化随动（多行草稿收展）= 未验证、`:20` 会话滚动随动 = 未验证，并在 `:27-28` 限制节重述）；`impl-6.1.md:10` 与 `:14-16` 同步记录未验证项与回退，未再出现「部分通过」或把未验证写成通过。
  4. [Resolved] 截图/数字自洽：`task-back/evidence/` 已删除，`host-verification-result.md`/`impl-6.1.md` 无 `evidence/`、`hv-panel`、`部分通过` 残留；现表读数内部自洽并与现场数据吻合：1200×900/1000×800/1200×450 的 card top 770/670/320 对应 maxHeight 750/650/300（card top−8−12）与 panel bottom 762/662/312；内容区 59–761/59–661/59–311 对应 clientHeight 702/602/252；scrollHeight 1390 − 702 = 688 = `scrollTop 0→688`；`:16` 的 28 条词库数据与 `/tmp` 隔离环境一致。
  5. [Resolved] 原 FINDINGS 4（读数无原始落盘）：`:30` 已明示证据为现场读数、无独立截图/原始日志；任务 6.1 的可观察完成条件只要求逐项结论与限制登记，不强制原始日志，非阻塞。
  6. [FYI] `host-verification-result.md:9`、`:56`、`:58-67` 对 6.2 原生桌面单列为「未验证」，并把 `window.dshDesktop` 注入结果明确标为「桌面分支模拟（辅助证据，不等同真实桌面）」，没有把网页模拟冒充原生桌面证据；6.1 自身不依赖桌面证据。6.2 内容不属本任务裁决范围。
  7. [FYI] `host-verification-result.md:8` 的「除 6.2 单独列出的禁用项外，`message-quotes` 启用」现已能在 6.2 节找到对应禁用项；`:29` 的「见 6.2 限制登记」也已有 6.2 限制节落点，悬空指向已消除。
  8. [FYI] `impl-6.1.md` 首段 `STATUS: DONE_WITH_LIMITATIONS`、`RC: 0`、`EVIDENCE: task-back/host-verification-result.md` 符合落盘约定；两处未验证项与限制在回执/结果表一致。
- REMEDIATION: 无（FINDINGS 6–8 为非阻塞说明）
- SUMMARY: 上轮阻塞的行为越界改动已完整回退并重建复测，6.1 结果表按三值口径逐项给出结论，未验证项（多行草稿收展、会话滚动随动）与原生桌面限制如实登记，筛选保留的既有语义取证与隔离环境数据一致，证据链不再含不自洽截图，任务 6.1 可观察完成条件满足。
