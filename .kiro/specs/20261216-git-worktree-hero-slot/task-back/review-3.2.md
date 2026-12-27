---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log、task-back/impl-3.2-red.log（本次独立复核输出：/tmp/rev32.log、/tmp/rev32-lint.log、/tmp/deg.log、/tmp/cr.log）
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.2
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-git-worktree exec vitest run tests/client/client-index.spec.ts tests/client/components/panels/hero-arming-slot.spec.tsx --maxWorkers=1` → RC=0，2 files / 86 tests passed；全量证据取 `task-back/impl-3.2.log` 45 files / 913 tests RC=0，按派发要求未重跑全量）
  - TBD/TODO grep: CLEAN（`src/client/index.ts`、两个受影响测试文件零命中）
  - Secrets grep: CLEAN（api_key/secret/password/token 赋值模式零命中）
  - Static checks: PASS（`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`oxlint --deny-warnings` 3 文件 0 warnings / 0 errors）
  - Boundary: WITHIN（改动仅 `src/client/index.ts`（PluginWiring）+ 两个测试文件 + 按 design 173 删除 legacy 注入器、样式与旧测试；HeroArmingSlot/WorktreePanel 源码未改）
  - Boundary audit: CLEAN（无跨边界协作、无新增隐藏依赖；槽名只经 `CONVERSATION_HERO_OPTIONS_SLOT` 共享常量，源码内无槽名字面量）
  - RED phase: VERIFIED（`task-back/impl-3.2-red.log`：实现前 34 failed / 46 passed，失败点集中在 hero 槽 meta、`panelPropsOf` 与 legacy 捕获面）
- FINDINGS:
  1. Suggestion — `packages/dsh-git-worktree/src/client/components/panels/worktree-panel.tsx:63` 注释仍写「hero 行存在 ⟺ hero 相位，由注入锚点保证」；注入锚点已随本任务删除，口径应改为槽注册契约（`conversation.hero.options` 只在存在 Session 的 hero 行渲染，见 design 204）。仅注释口径，不影响行为，不阻断。
  2. FYI — 独立执行 `node scripts/check-repo.mjs`：RC=1，仅 2 处 `R-2-CM-SHARE-4`（`SHELL_OVERLAY_SLOT`、`CONVERSATION_HERO_OPTIONS_SLOT` 未登记共享包 README 使用方清单）。实现侧需求 6.1 已满足（注册点只引用共享常量），清单与降级表行号收口按派发说明由 4.1 承接；`check-repo.mjs degrade` 独立复核 RC=0。
  3. FYI — 实机确认（hero 右侧选项区真实呈现、顺序与交互）不在本任务范围，按需求 7.5 留待后续收口，本评审不据此声称通过。
- SUMMARY: hero 武装入口已按 design 179–204/321–348/438–458 改为 `conversation.hero.options` 槽注册（id/order/locale/inject 与开关生命周期逐项对齐），读面与动作全部按槽传入 `sessionId` 绑定、legacy 注入器、样式与旧测试夹具彻底移除且无 DOM 注入残留，独立复核 typecheck/受影响测试/静态检查均绿。

## 独立复核记录
- 真实 diff（未提交工作区，非实现者口头报告）：`git diff` 覆盖 6 个文件（3 改 3 删），逐行比对 design 346 的注册 meta、design 445 的「先 dispose 再按新值注册 + disposer 停订阅」、design 447 的 `byId[sessionId]` 读面与 `binding(sessionId)?.session` 动作面，实现逐字一致（`src/client/index.ts:171-226`、`:276-288`、`:417-445`）。
- 旧注入清除：`src`/`tests` 中 `mountHeroArming`、`ARMING_ATTR`、`hero-arming-injection`、`data-dsh-git-worktree-arming` 零命中；`src/client/legacy` 目录不存在；无 `MutationObserver` / `createRoot` / body 追加（仅 `searchable-select.tsx` 既有 portal，非本任务引入）。
- 测试证据：`client-index.spec.ts:1771-1902` 断言 meta 五字段、按 sessionId 注入面、关→开→关重挂无重复、连续翻转、传入 sessionId 与快照 current 不同仍操作传入会话、零 DOM 残留 + legacy 目录消失；原 `mountHeroArming` 捕获面板 props 的武装/复用/失败提示/store 分片用例已迁至 `captureHeroPanel(sessionId, t)`（同文件 432-481、1905-1943），断言强度未降（命令整行、reject 文案键、store 分片三态）。删除的 313 行 legacy 测试全部是 DOM 锚点/生命周期/竖线用例，随注入器一并失效，无需求覆盖缺口。
- 保留项核实：`// degrade: git-worktree-context-menus`（client-index.spec.ts:1697）、`// degrade: git-worktree-open-in-editor-menu`（manager-modal.spec.tsx:487）仍在位；`// degrade: git-worktree-ui-workspace`（client-index.spec.ts:1292）按 3.3 承接保留。
- 证据新鲜度：`impl-3.2.log`（01:54:29）晚于最后一次源码改动（`index.ts` 01:53:52），满足「证据产生于当前代码状态之后」，故不重跑全量；本次只补跑受影响两文件（单 CPU）。
