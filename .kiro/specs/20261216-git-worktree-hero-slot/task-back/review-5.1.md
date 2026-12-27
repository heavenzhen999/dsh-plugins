---
VERDICT: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 5.1
- MECHANICAL_RESULTS:
  - Tests: DEFERRED — `tasks.md:84-87` 明确本任务不含全量测试段，全量证据由 6.1 唯一产出；日志零 `vitest` 命中（`grep -c -i vitest` = 0），未产生第二份全量证据，符合 requirements 7.4 / design「门禁与证据复用」。
  - TBD/TODO grep: CLEAN（`impl-5.1.md`、`impl-5.1.log` 各 0 命中）
  - Secrets grep: CLEAN（本任务无代码改动，仅回执与命令日志）
  - Static checks: PASS — 独立复跑 `pnpm lint` RC=0、`pnpm fmt:check` RC=0（775 文件，与日志一致）、`node scripts/check-repo.mjs` RC=0、`pnpm typecheck` RC=0（9 包 `typecheck: Done`）；`check:standards` / `check:gate` / `check:git` / `build` 读日志 RC=0（日志末行 339 为 `RC[build]=0`，全段无 error/failed/ELIFECYCLE）。
  - Boundary: WITHIN — 工作区仅新增未跟踪的 `task-back/impl-5.1.md`（`git status --porcelain` 仅此一条），`git diff --stat` 为空；`.log` 按 `*.log` 忽略，符合覆盖层「只提交 .md」。未提交、未改 `tasks.md`。
  - Boundary audit: CLEAN — 验证类任务，未触碰 `_Boundary:_` 所列任一组件源码；`PluginWiring` / `HeroArmingSlot` / `WorktreePanel` / `ManagerModalState` / `ManagerModalHolder` / `ForkEntryActions` / `SharedSlotNames` / `DocsAndVersion` / `DegradeRegistry` 均无改动，无新增隐藏耦合。
  - RED phase: N/A（验证类任务，无行为实现）
- FINDINGS:
  1. Suggestion — 残留检索未落盘：`impl-5.1.log` 只含八项门禁（339 行，命令位于 2/5/12/16/20/24/28/49），检索命令与其输出均未记录，回执里只有一句「零命中」结论。结论本身经独立复跑成立（见下），但日志无法复现该段。建议后续把检索命令以 `=== rg … ===` 段落并入同一日志。
  2. Suggestion — `task-back/impl-5.1.md` 首段缺 `---` front-matter 围栏，与覆盖层「首段 YAML 四行」的形态不一致（四行字段内容本身正确）。
  3. FYI — 回执披露了范围外的 `createRoot`（dsh-prompt-hub 等）与 `data-composer-seat`，但未提及 `docs/plans/**` 历史计划文档中仍存在 `mountHeroArming` / `data-phase` / `list.current` / `reuseOrCreateBlank` / `data-dsh-git-worktree` 字样。这些属 v0.5.0–v0.12.0 历史计划与其它包的既有面，不在 requirements 5.4「dsh-git-worktree 源码与测试」与 design「旧分支清理」的边界内，不构成残留违规。
- SUMMARY: 八项门禁证据真实可复核（四项独立复跑一致）、残留检索在包内源码与测试上确为零命中、工作区无越界改动，任务 5.1 的验收判据全部满足。

## 证据明细

### 一、证据真实性（读日志 + 独立复跑）
- 日志结构：`=== pnpm lint ===`(1-3) / `fmt:check`(4-10) / `check:repo`(11-14) / `check:standards`(15-18) / `check:gate`(19-22) / `check:git`(23-26) / `typecheck`(27-47) / `build`(48-339)，RC 分别位于 3/10/14/18/22/26/47/339，全为 0，与回执所述一致。
- 独立复跑（本次评审）：`pnpm lint` RC=0；`pnpm fmt:check` RC=0（775 文件，与日志第 9 行同值）；`node scripts/check-repo.mjs` RC=0（25 段 / 9 包，与日志第 13 行同值）；`pnpm typecheck` RC=0（9 包 Done）。
- 新鲜度：证据产生后代码无改动（`git diff --stat` 为空，HEAD=`803f5d86` 即日志 `check:git` 段点名的提交），按覆盖层「新鲜」判据成立，无需重跑全量。

### 二、残留检索（独立执行）
- `packages/dsh-git-worktree/src`：`mountHeroArming`、`data-phase`、`data-composer-seat`、`data-dsh-git-worktree`、`createRoot`、`list.current`、`ISessions.open`、`sessions.create`、`reuseOrCreateBlank`、`git-worktree-ui-workspace` 全部 0 命中。
- `packages/dsh-git-worktree/tests`：仅 4 处 `data-dsh-git-worktree`，全为负向断言——`client-index.spec.ts:917`、`:948`、`:1722`（`body.innerHTML` 不含 `data-dsh-git-worktree-ws`）、`:1729`；`ISessions.open`、`sessions.create`、`list.current`、`reuseOrCreateBlank`、`git-worktree-ui-workspace` 0 命中。
- 旧夹具已删除：`src/client/components/legacy/` 不存在（目录列表无该项），`tests/client/legacy-hero-arming.spec.tsx` 不存在；`client-index.spec.ts:43` 保留 `LEGACY_DIR` 常量、`:1886` 断言 `existsSync(LEGACY_DIR) === false`，属负向守护而非残留。
- 包内文档面同样干净：`docs/limits/git-worktree.md` 与包源码均无 `createRoot` / `sessions.create` / `list.current` / `ISessions.open`。

### 三、静态覆盖核对（逐条落点）
- 槽注册 meta 与重挂清理：`client-index.spec.ts:1733`（describe「hero 武装槽（conversation.hero.options）」）、`:1757`（meta：槽名 / id `worktree-arming-panel` / order 100 / locale NS / inject 只暴露 `panelPropsOf`）、`:1786`（关→零注册，开→一条，再关→回收，disposer 幂等）、`:1813`（连续翻转不重复 id）、`:1645`（严格宿主下连续重挂不抛错）；管理弹窗侧 `:889`（`SHELL_OVERLAY_SLOT` + id `worktree-manager-modal` + order 100 + locale NS）、`:958`/`:961`（开→注册、关→回收）。
- 按槽 sessionId 武装 / 复用 / 解除：`:1773`（注入面用槽传入 sessionId 合成 props）、`:1837`（传入 sessionId 与快照 `retainedBy` 命中行不同时，武装/解除都发往传入会话，分片不串）、`:1890`（describe「disarmWorktreeMode（经 hero 槽注入面：解除武装 + 清空该会话分片）」）、`:433`（复用武装组）。
- 弹窗关闭态穿透 / 打开 / 重复打开：`manager-modal.spec.tsx:1251`（关闭态无 `role="dialog"`、无覆盖节点、底层点击仍命中、无 Toast）、`:1269`（打开态出现宿主动弹、可经 onClose 关闭、再次打开不残留）。
- 分叉成功失败提示：`fork-entry-actions.spec.ts:389`（成功 showNotice 恰 1 次）、`:401`（失败只 showError 不 showNotice）、`:125`（fork 抛错 → showError 恰 1 次、不重试、不 open）。
- 旧世代字段/方法零读取：`:276`（成功/静默放弃/失败三路径均不触达已移除的创建/打开方法）、`:1869`（零 DOM 注入残留：无 MutationObserver / 无 body 追加 / legacy 目录已删）。
- hero 组件渲染路径已就位：`src/client/components/panels/hero-arming-slot.tsx` 与 `tests/client/components/panels/hero-arming-slot.spec.tsx` 均存在。

### 四、requirements / design 对应
- 5.4：包内源码与测试无旧世代字段分支、已移除方法调用、退化创建路线与专用夹具残留——已核实（第二节）。
- 7.3：测试以槽注册 + 组件渲染驱动、旧夹具删除——已核实（第二、三节）。
- 7.4：类型检查与全仓构建通过（typecheck RC=0 / 9 包；build RC=0 见于日志 48-339），相关门禁段落通过；本任务不含全量测试段，与该任务的分工一致。
- 8.2：徽章 / `/worktree` 命令 / 工具 / 服务与端点无改动（本任务零代码改动，`git diff` 为空），无回归风险引入。
- 8.4：幂等由既有 `client-index.spec.ts:1786`（disposer 幂等）与 `:1645` 守护，本任务未削弱。
- design「门禁与证据复用」：八项（除 test）落盘、`test` 留给 6.1、日志内零 vitest 命令——三条均满足。
