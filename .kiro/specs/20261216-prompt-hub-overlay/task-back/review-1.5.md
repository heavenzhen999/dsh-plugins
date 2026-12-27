---
STATUS: APPROVED
TASK: 1.5
RC: 1
EVIDENCE: task-back/review-1.5.md
---

## 变更摘要

1. 自跑 `git diff`：只改 `packages/dsh-prompt-hub/src/client/behaviors/panel-state.ts` 与其 spec（+275/−28），未越 `_Boundary: panel-state_`，未改 `tasks.md`，未提交。
2. 机械检查：`typecheck` RC=2（12 条 `error TS`）、`test` RC=1（3 failed / 582 passed）与 `review-1.4.md` 记录的中间态红面**逐条相同**（launcher 2 + panel 1 + panel.spec 9；launcher 316/355/366 三条 DOM 回焦用例），均不在本任务两文件内；`oxfmt --check`、`oxlint`（0 warnings / 0 errors）、`node scripts/check-repo.mjs`（25 段 / 9 包）均 RC=0。
3. 设计一致性：`createPanelLibrary` 三方法 `read/subscribe/write` 与 design:328 一致；`PanelLibrarySnapshot{entries,degraded}` 与 design:526–529 逐字一致；`createSessionPanelState(library)` 投影库值、`setEntries` 委托库写入、`open/filter/form` 会话私有（design:328、541）；`createPanelState()` 无参保留并内部私有库（design:169、328）。
4. 边界：模块仅依赖 `behaviors/api.ts` 与 `shared/prompt-entry.ts`，无 `panels/**` 引用；未定义 `PanelSession`（留 `client/index.ts`）；未接线装配面。
5. 语义回归：逐行对照旧实现，「关闭清表单」、引用相等去重、`clearFilter` 空态不通知、`setQuery` 仅比 query 均等价；spec diff 无删除，13 条既有用例断言未改。
6. 测试判别力：RED 段实测 9 条新用例 `TypeError: createPanelLibrary is not a function`（4 库 + 5 会话组）；3 条「独立状态」用例在旧实现下即绿，属任务要求的回归守护而非 RED 判别例。
7. 非阻塞发现：`createSessionPanelState` 丢弃库订阅的退订函数（CONCERNS 已声明）；库与会话同属 shares 生命周期、共同不可达，不构成泄漏，dispose 缺口留 3.x 装配确认。
8. 口径裁决：包级 RC=1 的 3 条与 typecheck 12 条属 1.4 遗留、2.1/2.3 承接；本任务两文件零 TS 错误、`panel-state.spec.ts` 25/25 全绿，按 1.4 同一裁决口径放行。
9. 计数偏差：实现者回执记 typecheck 11 条，实测 12 条（与 `review-1.4.md` 一致），不影响边界内结论。

## 证据明细

- 命令（本次自跑，输出落 /tmp/r15-*.log）：`pnpm -C packages/dsh-prompt-hub typecheck` → RC=2；`pnpm -C packages/dsh-prompt-hub test` → RC=1，`Test Files 1 failed | 24 passed`、`Tests 3 failed | 582 passed`；失败文件仅 `tests/client/components/panels/prompt-hub-launcher.spec.tsx`。
- TS 错误清单：`prompt-hub-launcher.tsx`(10,10 TS2305；168,56 TS2554)、`prompt-hub-panel.tsx`(157,29 TS2339)、`prompt-hub-panel.spec.tsx` 9 条 TS2353；无一条指向 `panel-state.ts` 或其 spec。
- 格式/静态：`oxfmt --check` RC=0（2 files）；`oxlint` RC=0（119 rules）；`node scripts/check-repo.mjs` RC=0，末行「check:repo通过（扫描 25 段 / 9 包）」。
- 占位与密钥：`git diff | grep -E '^\+.*(TBD|TODO|FIXME|HACK|XXX|api[_-]?key|secret|token)'` 零命中。
- 越界核对：`git status --porcelain` 仅两文件 `M` + 本任务回执 `?? task-back/impl-1.5.md`；`grep -rn 'behaviors/panel-state'` 显示消费方 `client/index.ts`、`panels/{filter,prompt-hub-launcher,prompt-hub-panel}.tsx` 只 import 既有类型/工厂，未被本改动触碰。
- RED 证据：`task-back/impl-1.5.log:265` 起 `### RED test`；`impl-1.5.log` 内 `panel-state.spec.ts (25 tests | 9 failed)` 与 9 条 `createPanelLibrary is not a function`；旧用例 16 条中 13 条既有 + 3 条独立状态转绿。
- 规格对照：requirements.md 3.1–3.4（会话为单位的 open/query/tags 隔离、切换不串、按钮与浮层同源、关闭同步回收起）由该工厂的可观察面承载，3.3/3.4 的按钮侧接线属 2.1；7.1 过滤/空态/表单语义未见改动；7.4 entries/degraded 读写与降级标记投影保留（测试断言 `degraded` 经库到两会话）。
- 测试结构：`tests/client/behaviors/panel-state.spec.ts` 新增 `共享库`(4)、`按会话状态`(5)、`独立状态`(3)，断言覆盖两会话 open/query/tags/form 隔离、库写入同读且各通知一次、`setEntries` 委托库写入、跨会话零外溢、`setOpen(false)` 清表单且不影响他会话。
- 回执记录：`task-back/impl-1.5.md`；实现者声明 model=deepseek-v4.1-flash / reasoning_effort=high。
