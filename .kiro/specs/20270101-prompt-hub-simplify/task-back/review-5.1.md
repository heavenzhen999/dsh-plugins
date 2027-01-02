## Review Verdict
- VERDICT: APPROVED
- TASK: 5.1 收窄剪藏建档引擎并删除自绘浮标模块
- MECHANICAL_RESULTS:
  - Tests: PASS — `pnpm exec vitest run tests/client/components/panels/clip-action.spec.tsx tests/client/components/panels/prompt-hub-clip-action.spec.tsx --maxWorkers=1` RC=0（28 passed）。整包 `pnpm -C packages/dsh-prompt-hub test` RC=1：664 passed，仅 `tests/index.spec.ts` 与 `tests/client/behaviors/smoke.spec.ts` 两个文件级失败，原因均为 `src/client/index.ts:20` 导入已删的 `clip-action.ts`，属任务 5.3 文件面（tasks.md 5.3 明列 smoke.spec.ts 归其边界）。
  - TBD/TODO grep: CLEAN（两个改动文件 0 命中）。
  - Secrets grep: CLEAN（0 命中）。
  - Static checks: PASS — `tsc --noEmit` 8 错，全部落在 `src/client/index.ts`（5）与 `tests/index.spec.ts`（3），5.1 文件面 0 错；oxlint `--deny-warnings` 0 warn / 0 error；`pnpm check:code`、`pnpm check:docs` RC=0。
  - Boundary: WITHIN — 改动仅 `clip-action-capture.ts`（收窄）与 `clip-action.ts` / `clip-action.spec.ts` / `clip-action-source.spec.ts`（删）、`clip-action.spec.tsx`（重写）；`client/index.ts` 与 `tests/index.spec.ts` 未被触碰。
  - Boundary audit: CLEAN — 无新增外部依赖；`ClipAnchorDirection` / `clip-action.ts` 入向依赖被切断，依赖方向单向收敛；`dismiss`/`clearSelection` 从 `ClipCaptureShares` 移除，收尾责任整体外移给动作组件，未在上游偷偷保留跨边界协作。
  - RED phase: VERIFIED — impl-5.1.log 记录收窄前新用例失败（`expected +0 to be 1`，旧实现自行清选区）与收窄后 28 例通过。
- FINDINGS:
  1. FYI 源码与测试仍存在 `mountClipAction` / `PLUGIN_SURFACE_ATTRIBUTE` / `clipAnchorDirection` 引用，位置仅 `src/client/index.ts`（20/21/141/276/280 行）与 `tests/index.spec.ts`（31 行等），正是 tasks.md 5.3 与任务卡「本任务至 5.2 期间 client/index.ts 尚未切换」所指的待切换面；5.1 未越界清理，符合 `_Boundary: ClipCaptureEngine_`。
  2. FYI 类型与行为口径与 design 一致：`ClipSourceRole`/`ClipTextSelection` 移入并导出，`ClipCaptureShares` 恰为 `create/notify/t/now?/onSaved?`，`run()` 只发提示 + `onSaved`，不触选区与入口；标题 40 码点、`CLIP_BODY_MAX_LENGTH = 8000`、三键载荷、在飞去重与失败文案均未变（需求 2.3/2.4/2.5/6.2 逐条有用例承载）。
  3. Suggestion `clip-action.spec.tsx` 未再保留旧用例「buildClipCapture 接受文本与角色入参（无矩形）」——该断言在收窄后已成类型层事实，可接受；若后续要防回退，可改为源码守卫而非空转断言。
  4. Suggestion `task-back/impl-5.1.md` 的 `EVIDENCE` 指向 `.log`（`task-back/impl-5.1.log`），而 `kiro-heaven-custom/references/task-back.md` 的命名表把 `EVIDENCE` 留给 `verify-<范围>.md`，`.log` 只承载原始输出；下次按表填 `.md` 路径。
- REMEDIATION: 无（无必须整改项）。
- SUMMARY: 建档引擎已按 design 收窄且不再自行清选区/关入口，自绘浮标模块与其测试彻底删除，剩余旧引用全部落在任务 5.3 文件面，5.1 边界内无越界。
