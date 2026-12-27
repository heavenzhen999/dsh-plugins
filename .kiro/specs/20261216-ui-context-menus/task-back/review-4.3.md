---
STATUS: APPROVED
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.md
---

## 变更摘要

- 评审对象：未提交新增文件 `packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts`（109 行）与 `packages/dsh-git-worktree/tests/client/components/menu/fork-entry-contribution.spec.ts`（15 条）；其余未跟踪 spec 目录与 `.kiro/steering/roadmap.md` 属上游上下文，非本任务改动。
- 实现注册 `sessionHeader` 目标贡献：id `dsh-git-worktree.fork-entry`、order 600；`resolve` 以 `target.sessionId` 与 `signal` 查 worktree 归属，命中按 `fork-new`（`menuForkNew`）在前、`fork-current`（`menuForkCurrent`）在后返回两行动作，图标 key `dsh-git-worktree.fork`，`failureLabel` 为 `errorForkFailed`；未命中/查询失败/取消返回 `[]`，取消且有路径时 `throwIfAborted` 拒绝且不产出。
- 两行动作闭包捕获 `sessionId` 与路径末段候选名（与旧 `fork-entry-menu.ts:170` 同式），复用 `createForkEntryActions` 既有流程；`showError`/`showNotice` 改接 `contextMenus.notify(message)` / `notify(message, true)`，复用既有文案键，无 holder Toast；`run` 在注销或信号取消后早退；注销函数幂等。
- 新增测试覆盖 id/target/order、注销幂等、zh/en 文案与图标 key/兜底文案、`sessionId` 与信号透传、命中/未命中/查询拒绝/取消输出、两行动作执行及成功/失败经 `notify` 的文案与第二参数、注销/取消后不执行。
- 未改 `client/index.ts` 组合根接线（4.4）、图标注册、分叉动作业务逻辑、`tasks.md`；未提交。
- 结论：实现与 design `GitWorktreeForkContribution`、SharedContextMenuContract 及「会话头分叉入口解析」一致，需求 4.1–4.4、5.1–5.5、6.4 由具体行为与测试覆盖，批准。

## 证据明细

- 机械验证（worktree 内）：
  - 包级 `typecheck` / `test`：读 `task-back/impl-4.3.log`（生成于两改动文件最后修改之后：源码 12:32:00、测试 12:32:16、日志 12:33:06）终验段：`typecheck` RC=0；`test` RC=0，46 文件 / 930 条通过，含 `fork-entry-contribution.spec.ts (15 tests)`。
  - 评审者实跑：`node scripts/check-repo.mjs shared` → RC=0；`node scripts/check-repo.mjs slots` → RC=1，仅 `context-menu-register.ts:56 R-1-CL-SLOT-2` 一条（4.4 组合根接线承接，与预期一致）；两改动文件 `oxfmt --check` → RC=0；`oxlint --config .oxlintrc.json` → RC=0（0 warnings / 0 errors）。
- 占位标记：两改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；无 `any` / `as never`。
- 密钥检查：两改动文件无密钥、token、凭据字面量。
- 边界：改动仅新增 `GitWorktreeForkContribution` 贡献模块与其测试 + task-back 回执，无越界修改；`.log` 未跟踪。
- 边界审计：贡献只依赖共享窄契约类型、既有图标 key 常量、既有 `fetchLookupPath` 与 `createForkEntryActions`，`lookupPath` 为带默认值的可选测试缝，不引入跨边界隐藏耦合或 DOM 依赖。
- RED 证据：`task-back/impl-4.3.log` 记录初始 RED（模块缺失，test RC=1，新 spec 0 test，915 条通过，第 1–216 行）与临时开关 OFF RED（RC=1，15 条失败 / 915 条通过，第 217–687 行），开关 ON GREEN（46 文件 / 930 条通过，第 888–893 行），开关随后移除且终验复绿，与验收标准相关。
- requirements 对应：4.1 由两行顺序/文案（zh 分叉新会话、分叉会话；en Fork to new session、Fork session）/图标 key 断言证明；4.2 由 null 与拒绝返回 `[]` 证明；4.3 由 `fork-new` 经 `openWorkspace` 开新会话、`/activate` 绑定复用态、store 三态与 `notify(..., true)` 成功文案（zh/en）、activate 失败 `notify(errorActivateFailed)` 证明；4.4 由 `fork-current` 调 `sessions.fork({ sessionId, increaseTitle: true })` + `openSession(child-1)` 与失败 `notify(errorForkFailed)` 证明；5.1 由固定 id 与独立注册证明；5.2/5.3 由信号透传、等待后 `throwIfAborted`、取消返回空/拒绝证明；5.4 由注销/取消后旧动作不执行证明；5.5 由重复注销只调用一次宿主 disposer 证明；6.4 由仅依赖 target 与窄契约、无 DOM 判别证明；开关显隐与接线由 4.4 承接。
- 非阻塞备注：resolve 先判 `path === null` 再 `throwIfAborted()`，与 design 书面顺序相反，取消且查询返回 null 时返回 `[]` 而非 AbortError，不产生陈旧结果，符合需求 4.2/5.2；英文失败通知路径未单测（实现复用既有 zh/en 键，`errorForkFailed` 英文由 `failureLabel` 断言覆盖）。
- 测试质量：断言均为可观察行为（顺序、文案、图标、查询入参、HTTP 激活请求体、store 状态、notify 调用与参数、不打开子会话、注销/取消后零调用），破坏实现即失败；未做搭架子式断言。
- 本次评审 model：deepseek-v4.1-flash；reasoning_effort：未随派发提供。
