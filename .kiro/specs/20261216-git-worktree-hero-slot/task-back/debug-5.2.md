# 调试报告 · 任务 5.2（真实宿主实机确认）

调查日期：2026-12-18 ｜ 调查对象：`impl-5.2.md` 的 BLOCKED 陈述 ｜ 未修改源码、测试、`tasks.md`

## Debug Report

- ROOT_CAUSE: 宿主 `select()`（`@deepseek-ai/dsh-client-ui-context-menu` 0.2.2-rc.5）先 `dispose()` 再 `Promise.resolve(run?.())`，而 `dispose()` 内部 `lifetime.abort()`；传给 `resolve` 的 preparation signal 是 `AbortSignal.any([lifetime.signal, provider.lifetime.signal, deadline.signal])`，因此在真实宿主里 `run` 执行时该 signal **必然已 abort**。插件 `run` 首行以 `if (disposed || signal.aborted) return` 作执行期判据，恒真命中 → 菜单动作静默 no-op（工作区「Worktree 管理」行、会话头两行分叉入口全部受此影响）。实现者陈述的机制成立，作为根因采纳。
- CATEGORY: LOGIC_ERROR
- FIX_PLAN:
  1. 三处 `run` 守卫去掉 resolve 期的 `AbortSignal` 判据，只保留插件自身 `disposed`：`packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts:60`、`packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts:87`、`:97`。`resolve` 内的 `signal.throwIfAborted()`（工作区贡献 :53、分叉贡献 :77）与 `disposed` 早退保留 —— 宿主的取消语义只覆盖「准备」，不覆盖「已派发的执行」。
  2. 改写把错误语义钉死的两个用例：`tests/client/components/menu/workspace-menu-contribution.spec.ts:221-234`（「信号取消后同样阻止动作执行」）与 `tests/client/components/menu/fork-entry-contribution.spec.ts:383-400`（「信号取消后旧动作不再执行」）。改为按宿主 select 顺序：先拿动作 → abort signal（等价宿主 `dispose()`）→ 调 `run` → 仍须执行 `onManage`／`forkNewSession`；「注销（`dispose()`）后不执行」两半保留。
  3. 在测试假体旁边补一条宿主语义注释级用例（fake registry 必须模拟 `dispose()` 先于 `run`、preparation signal 已 abort 仍执行），否则同类缺陷在纯 fake 下永远绿。
  4. 同型缺陷另票处理、不在本 feature 内改：`packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts:64`、`:82`（`signal.aborted || disposed` 守卫）在真实宿主同样恒真，属于 open-in-editor 的 spec 面，不由本 feature 承担。
- VERIFICATION: 先 `pnpm -C packages/dsh-git-worktree test > /tmp/t.log 2>&1; echo RC=$?; tail -n 30 /tmp/t.log`（含新用例，期望 RC=0），再 `pnpm -C packages/dsh-git-worktree typecheck`；随后在隔离 profile 重跑任务 5.2 的 3.1–3.5、8.3 逐项，日志落 `task-back/impl-5.2.log`。修复后 3.1 的最小可判定观测：点击「Worktree 管理」→ `props.state.getSnapshot() !== null` 且 `role="dialog"` 计数 ≥1。
- NEXT_ACTION: STOP_FOR_HUMAN
- CONFIDENCE: HIGH
- NOTES:
  - 根因归属是本次调查的关键结论：**缺陷代码在仓库内、契约不在仓库内**。宿主侧无 bug —— README 只声明 `resolve` 收到「捕获的目标与它的取消信号」，官方贡献（`@deepseek-ai/dsh-client-ui-file-actions/src/client/context-menus.tsx`）的 `run` 从不读该 signal；共享窄契约 `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts:42`（`run?: () => void | Promise<void>`）与 `:57-61`（signal 只属 `resolve` 形参）也没有执行期信号概念。因此不是 `20261216-prompt-hub-overlay` 的输入区浮层契约问题，也不是宿主契约缺口。
  - 但**文件归属是上游 spec**：`workspace-menu-contribution.ts` 由 `20261216-ui-context-menus` 生成（`7367b800`、`673ce512`），`fork-entry-contribution.ts` 同源（`d91dc76d`）后被本 spec 3.3 触及（`8683ab77`）；本 spec `requirements.md` 的边界上下文明确写「范围外：不改前置规格 `20261216-ui-context-menus` 已负责的菜单贡献接入」。前置规格没有把错误守卫写进条款 —— `design.md:277`、`:494` 只要求 preparation 阶段 `signal.throwIfAborted()`，`requirements.md:65` 的措辞是「尚未完成的菜单**准备**应当被取消」，所以修法不与任何已批准条款冲突，属实现期对宿主语义的误读。
  - 为什么直到实机才暴露：前置规格的真实宿主任务 `20261216-ui-context-menus/task-back/impl-6.5.md:11`、`:29-30` 已把「点击打开菜单动作」登记为 `MANUAL_VERIFY_REQUIRED`（未做交互核对）；本 feature 的两个 fake registry 又从不模拟宿主 select 顺序（`workspace-menu-contribution.spec.ts:49-62`、`:103-108`），所以单测恒绿。
  - 需要人裁决的具体问题（这就是 `STOP_FOR_HUMAN` 的理由）：修法是 3 行守卫 + 2 个用例改写，**技术上完全在仓库内可修**，但被修文件属前置规格 `20261216-ui-context-menus` 的交付面，且本 spec 明文把它列为范围外、`tasks.md` 里没有任何任务的 `_Boundary:_` 覆盖该文件。三条路只能由人拍：①把该文件纳入本 feature 的整改（须改 `tasks.md` 边界，那就不再是 5.2 的「实机确认」）；②回到前置规格/另开缺陷票修；③把 3.1–3.5、8.3 记作被上游缺陷阻塞。协议不允许用蛮力代码修补替代计划修订，故不自行选路。
  - 与本次根因无关的缺件（重跑 5.2 仍需面对，如实保留）：4.1–4.4、1.2 的非 hero 阶段、8.1 的 `showSessionBadge`/`showForkEntries`/`forkInherit` 需要**配好模型凭据**的隔离 profile 才能进入会话头阶段；2.6 需要可构造的失败分支。这三项属实机环境缺件（外部依赖，人工提供凭据），修复根因后仍应按缺件登记，不得以单测替代。
  - 证据留档：宿主源码与编译产物提取于 `/Applications/DeepSeek Harness.app/Contents/Resources/app.asar`，落在 worktree `tmp/dbg-5.2/host/`（`registry.ts` 的 `select` 在 145–153 行、`dispose` 在 67–73 行；编译体 `lib/client.js` 内为 `...const run=selected.action.run;dispose();try{Promise.resolve(run?.())...`）。
