---
VERDICT: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/review-1.2.md
---

## 评审摘要

任务 1.2 实现与 design 的 `SharedContextMenuContract` 契约逐字对齐，全部改动位于 `_Boundary: SharedContextMenuContract_` 指定的文件面内：仅在类型面新增 `SessionMenuTarget`、`ContextMenuTargetMapLike.session` 与 `ContextMenuAction.children`，并同步 `client/index.ts` 的 type-only 导出与共享入口测试的显式映射、递归子动作构造。既有 `WorkspaceMenuTarget` / `SessionHeaderMenuTarget` 形状、`ContextMenuAction` 既有字段及语义、运行时导出集合均未改变；仓内唯一显式构造 `ContextMenuTargetMapLike` 字面量的位置是已同步的共享测试，既有消费包（`dsh-git-worktree`）无改动即可通过 typecheck。无阻塞发现，批准。

## 证据明细

- 真实 diff（工作区未提交，3 个文件，均为任务允许面）：
  - `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`：新增 `SessionMenuTarget { sessionId, displayTitle }`；`ContextMenuTargetMapLike` 增加必填 `session`（`workspace` / `sessionHeader` 原样保留）；`ContextMenuAction` 增加可选 `children?: readonly ContextMenuAction[]`（其余字段不变）。与 design `SharedContextMenuContract` 契约代码块逐项一致（含 JSDoc「宿主会话行或标题菜单目标值。」）。
  - `packages/dsh-plugin-shared/src/client/index.ts`：`export type` 列表新增 `SessionMenuTarget`，仍只导出类型，未新增运行时值导出；13 条槽名常量测试保持通过。
  - `packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`：显式映射补 `session` 并断言 `map[kind]`（`kind='session'`）、`map.workspace`、`map.sessionHeader`；新增嵌套 `children` 构造用例（父动作含叶/嵌套子动作并断言 id 序列与二级 `children`）。
- 独立机械验证（评审者自跑，输出落盘于 `/tmp/review12-*.log`）：
  - `pnpm -C packages/dsh-plugin-shared test --maxWorkers=1`：RC=0，Test Files 22 passed (22)，Tests 323 passed (323)。
  - `pnpm -C packages/dsh-plugin-shared typecheck`：RC=0（0 个 TS 错误）。
  - `pnpm -C packages/dsh-git-worktree typecheck`：RC=0（既有消费包未改动可编译）。
- 静态检查：改动文件 TBD/TODO/FIXME/HACK/XXX grep 无命中；密钥/凭据模式 grep 无命中；改动仅为类型声明与类型面测试，无运行时敏感模式（无 type-only 当值用、无新增运行时依赖）。
- 边界与边界审计：改动文件与 `SharedContextMenuContract` 承载文件（`context-menu.ts`、`index.ts`）及 design `Modified Files` 列出的共享入口测试完全一致；未将下游会话贡献逻辑、宿主能力或其它包的职责推入共享契约；无跨边界隐藏依赖。
- 消费面核查：全仓 `packages/**` grep `ContextMenuTargetMapLike|sessionHeader:`，显式映射字面量仅存在于已同步的 `client-entry.spec.ts`；共享包其它使用方（含 `ContextMenuTargetKind` 派生）自动包含 `'session'`，无破坏性变更。
- RED 阶段证据：`task-back/impl-1.2.log` 记录实现前 `tsc` 8 个错误（TS2305 缺 `SessionMenuTarget` 导出、TS2353 映射无 `session`、TS2322 `'session'` 非目标种类、TS2353/TS2339 `ContextMenuAction` 无 `children`、TS7006 隐式 any），与验收标准直接相关，证据成立。
- 验收标准覆盖：新增会话目标形状与映射 ✅；可选子动作列表且既有字段语义不变 ✅；转出类型、同步显式映射测试、覆盖递归子动作构造 ✅；三项验证命令均通过 ✅。
- 发现：无 Critical / Important / Suggestion。仅 FYI：`children` 断言在运行时属结构构造验证，契约约束主要由 `typecheck` 把关，与既有入口测试风格一致，非缺陷。
