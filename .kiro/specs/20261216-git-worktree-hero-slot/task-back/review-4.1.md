---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md、task-back/impl-4.1.log（本次独立复核输出：/tmp/rv-checkrepo.log、/tmp/rv-deg.log、/tmp/rv-dls.log、/tmp/rv-standards.log、/tmp/rv-fmt.log）
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复核 `node scripts/check-repo.mjs` 全 25 段 → RC=0；`… degrade` → RC=0；`… docs limits shared` → RC=0；`pnpm check:standards` → RC=0。按派发口径未重跑全量 test）
  - TBD/TODO grep: CLEAN（变更的 5 个文档零命中；`grep -n 'TBD\|TODO\|FIXME\|HACK\|XXX'` 无匹配）
  - Secrets grep: CLEAN（纯文档改动，无凭据或密钥模式）
  - Static checks: PASS（门禁段如上一行；`pnpm fmt:check` RC=1，唯一红点为边界外既有文件 `packages/dsh-git-worktree/tests/client/behaviors/session-lookup.spec.ts:279`，5 个变更文件零命中）
  - Boundary: WITHIN（`docs/limits/git-worktree.md`、`docs/limits/plugin-shared.md`、`docs/standards/2-common-能力降级.md`、`packages/dsh-git-worktree/README.md`、`packages/dsh-plugin-shared/README.md`，加未跟踪回执 `task-back/impl-4.1.md`；`tasks.md` 未改、无提交、无 `git add`）
  - Boundary audit: CLEAN（DocsAndVersion 只动 limits/README 口径与版本说明；DegradeRegistry 只删 1 行登记数据、校正 2 处行号；未改条款正文，未把下游特有行为推入上游，无新增隐藏依赖）
  - RED phase: N/A（文档与降级登记数据收口，无行为代码改动）
- FINDINGS:
  1. Suggestion — `packages/dsh-git-worktree/README.md:82` 仍用旧挂载点措辞「行尾控件顺序：竖线 → …」，而同段上一句已改为「落位在工作区与预设选项之后、由宿主排行」。事实无错（槽条目仍位于该行右端，竖线由 `panels/hero-arming-slot.tsx:27` 的 `css.divider` 渲染），但与要求 7.1「不保留冲突口径」的净度有差距；建议改为「面板内控件顺序」。（非阻塞）
  2. FYI — design 476 字面要求限籍 `docs/limits/plugin-shared.md`「追加两个新常量与消费包 `dsh-git-worktree`」；实测该文件新增行只列两条常量与失效面，未点名消费包。判为满足需求 6.3：该文件自述「本文…不写消费方式（见包 README）」（第 5 行），全表 12 条上游槽名均无逐条消费包，消费包映射只存在于 README 且已登记 `dsh-git-worktree`；若严格执行 design 字面，可在失效后果后补一句「消费包：`dsh-git-worktree`」。
  3. FYI — `docs/limits/git-worktree.md` 独立核验：`retainedBy.mainView` 首命中判据对 `src/client/index.ts:65`、`uiWorkspace.openSession` 对 `:189-191`、hero 槽 `worktree-arming-panel`/order 100/locale NS 对 `:417-428`、浮层 `worktree-manager-modal`/order 100 对 `:337-350`、`uiWorkspace` 在 `inject`（`:132`）且 `contextMenus` 不进 `inject`，与文档逐条相符；`src/client/components/legacy/` 确已不存在，README「旧注入目录已随迁移删除」为真。
  4. FYI — 降级登记行号独立核验：`git-worktree-context-menus` → `src/client/index.ts:158`（`ctx.get?.('contextMenus')`）、`git-worktree-open-in-editor-menu` → `:331`（`ctx.get?.('openInEditorMenu')`），逐行real；`git-worktree-ui-workspace` 行与 `// degrade:` 标记均零命中，前置两条标记在位（`client-index.spec.ts:1683`、`manager-modal.spec.tsx:487`）。
  5. FYI — 共享槽名计数独立核验：`slot-names.ts` 13 条常量、钉值 spec `toBe(13)`、README「十三条/其余十二条」、limits「十二条/十三条钉值」四者一致；`CONVERSATION_INPUT_OVERLAY_SLOT` 等 11 条前置条目与使用方清单无损（README 两条新行各出现且仅出现一次）。
- SUMMARY: 4.1 的五篇文档就地改写与降级登记数据维护与 requirements 6.3 / 7.1 / 7.2、design SharedSlotNames / DegradeRegistry / DocsAndVersion 逐条对齐且经独立门禁与源码行号复核；仅遗留两处措辞净度建议，不阻塞。
