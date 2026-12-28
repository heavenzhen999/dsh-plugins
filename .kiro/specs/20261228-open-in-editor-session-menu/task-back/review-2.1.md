---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.md
---

## 评审摘要

任务 2.1 的实现与 design 的 `SessionMenuContribution` 契约一致：新增 `session-menu-contribution.ts` 向 `session` / `sessionHeader` 注册同一 `id='dsh-open-in-editor.openWith'`、`order=500` 的贡献，动作树（父动作、按已装顺序的 `editor:<id>` 子项、末尾 `copy-path` 子项）、路径解析（委托 `resolveWorkspacePath`，worktree 优先于会话 cwd）、默认态/图标/本地化名、失败通知与复制抛错、inFlight 去重、observe 观察源、abort/dispose 守卫与幂等双目标注销均与设计一致；新增 24 条单测覆盖任务清单全部观测点，独立复跑测试与 typecheck 均绿。改动仅限边界内两个新增文件，无越界、无占位/密钥、无既有行为改动。无阻塞发现，批准。

## 证据明细

- 改动面（工作区未跟踪、已跟踪 diff 为空）：
  - `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts`（新增，152 行）。
  - `packages/dsh-open-in-editor/tests/client/components/menu/session-menu-contribution.spec.ts`（新增，709 行，24 个 `it`）。
  - 其余未跟踪项均为 spec 产物与本任务回执，无既有源码/配置/测试被修改。
- 注册契约核验（对照 design §SessionMenuContribution）：
  - 两个贡献 `target` 分别为 `session` / `sessionHeader`，同 `SESSION_MENU_CONTRIBUTION_ID='dsh-open-in-editor.openWith'`、同 `SESSION_MENU_CONTRIBUTION_ORDER=500`（与官方 `open-in-app.openWith` 同级不同 id，可共存，见 research.md:7、50）。
  - `observe` 返回 locale 源（若提供）后接 sessions 源（若提供）的去空数组；两目标共用同一实现。
  - 注销函数用 `disposed` 守卫幂等，并依次调用两个 `register` 返回的 disposer；注销后 `resolve` 返回 `[]`，旧动作 `run` 直接返回。
- 解析与动作树核验：
  - `resolveActions` 先判 `disposed`、`signal.throwIfAborted()`，再 `resolveWorkspacePath({ sessionId })`，等待后再判 disposed/abort；`null` 返回 `[]` 且不探测编辑器；`listInstalledEditors(signal)` 后再判 disposed/abort。
  - 无已装项：仅返回顶层 `copy-path`（`sessionHeader` 带 `separatorBefore: true`，`session` 不带），不返回空父动作；探测失败时 `listInstalledEditors` 返回 `[]` 同样走该分支。
  - 有已装项：唯一父动作 `openWith`，`label=t('menu.toggle')`、`icon={ key: OPEN_WITH_MENU_ICON_KEY }`、`sessionHeader` 带 `separatorBefore: true`、无 `run`；`children` 依次为 `editor:<id>`（`appLabelKeyOf` 命中用 `t('app.*')`，否则回退 `editorId`；图标 key 用 `editorMenuIconKey(id, default?'default':'regular')`，`icon` 非空附 `src`；`run` 调用 `openEditor(editorId, directory)`）与末尾 `copy-path`（`COPY_PATH_MENU_ICON_KEY`、`failureLabel=t('copyPath.failed')`、`separatorBefore: true`）。
  - 打开动作：`inFlight: Set<string>` 按编辑器和并发去重，`finally` 清理；捕获 `openEditor` 异常后（未注销时）`contextMenus.notify(openEditorFailureText(cause, t))` 且不抛出；成功由既有 `openEditor` 同步默认项缓存。
  - 复制动作：`writeClipboard` 返回 `false` 时抛 `Error(t('copyPath.failed'))`，动作带同一 `failureLabel`；`disposed` 在等待前后均守卫。
  - 错误处理与 design §Error Handling 一致：不写 `console.error`，注销后不产生通知副作用（略严于最低要求，符合「注销后无动作副作用」约束）。
- 依赖与边界审计：模块只导入允许的依赖面（`@deepseek-ai/dsh-client-ui-primitives`、共享 contract 类型、`session-path`、`app-labels`、`context-menu-register`、`editor-failure`、`editors-api`），未反向依赖 `client/index`、`open-in-app-menu` 或旧 Seat；未触及 worktree/开关/文案/停用补丁等其它任务边界，无隐藏耦合。
- 独立机械验证（评审者复跑，日志 `/tmp/review-2.1-*.log`）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1`：RC=0，Test Files 35 passed (35)，Tests 642 passed (642)。
  - `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`tsc --noEmit` 无输出错误）。
  - `pnpm exec oxlint <两文件>`：RC=0（0 warnings / 0 errors）；`pnpm exec oxfmt --check <两文件>`：RC=0。
- 占位与密钥检查：两文件 grep `TBD|TODO|FIXME|HACK|XXX` 与 `sk-|api_key|secret|password|token` 均无命中。
- RED 阶段证据：`task-back/impl-2.1.log` 第 45–72 行记录实现前新测试因无法解析尚未创建的 `session-menu-contribution.ts` 导致 1 failed / 34 passed、RC=1，失败原因与任务验收直接相关，成立。
- 测试覆盖核对（24 条）：双目标注册/id/order、幂等注销与双目标回收、observe 观察源去空、路径缺失返回空且不探测、cwd 晚到按最新快照解析、worktree 优先（打开与复制同用）、无编辑器回退与探测失败回退、会话头顶层复制分隔、动作树顺序/唯一 id/父动作无 `run`、`sessionHeader` 父动作分隔、默认态变体/内联图标 `src`/本地化应用名、语言切换重解析、打开成功默认项同步、打开失败中英文通知且默认项不变、失败后可重试、同编辑器并发去重与释放后重试、复制成功/失败中英文、已中止信号、路径等待中中止、探测等待中中止、重开仅最新结果、注销后不返回动作且旧动作不执行、注销在飞解析返回 `[]`。任务清单各项均有对应断言；移除实现会令对应断言失败。
- 发现：无 Critical / Important / Suggestion。仅 FYI（不阻塞）：
  1. 测试夹具 `clipboard.mode='throw'` 分支未被任何用例使用；实现按 design 只处理 `writeClipboard` 返回 `false`，宿主对 `run` 抛错统一展示 `failureLabel`，不构成缺陷。
  2. 注销后在飞打开失败抑制 `notify` 的行为已实现但无用例直接断言；属设计边界外的加固，任务验收点已由现有取消/注销用例覆盖。
