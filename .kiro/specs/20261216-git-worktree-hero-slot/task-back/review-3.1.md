---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md, task-back/impl-3.1.log, task-back/impl-3.1-red.log, /tmp/r31-type.log, /tmp/r31-test.log, /tmp/r31-lint.log
---

## 变更事实（独立核实）

`git status --porcelain`：4 个已跟踪文件被修改（`src/client/index.ts`、`src/client/components/panels/manager-modal-holder.tsx`、`tests/client/client-index.spec.ts`、`tests/client/components/panels/manager-modal.spec.tsx`），另 1 个未跟踪回执 `task-back/impl-3.1.md`；HEAD `295e6036`，无暂存、无提交；`tasks.md` 未改动（3.1 仍为 `- [ ]`）。

实现与已批准设计逐条对齐：`design.md:400` 要求的注册项在 `src/client/index.ts:331-346` 逐字落地（`name: SHELL_OVERLAY_SLOT`、`id: 'worktree-manager-modal'`、`order: 100`、`locale: NS`、`inject: () => ({ state, resolveOpenInAppMenu })`，disposer 由 `ctx.effect` 持有）；`ManagerModalHolderProps` 与 `design.md:390-394` 同形（`state` / `resolveOpenInAppMenu` / `t`），`design.md:383` 的 `cwd = path`、`onClose = state.close`、`OpenInAppMenu` 每渲染现取全部落地。旧常驻 body root（`createRoot` / `appendChild` / `data-dsh-git-worktree-modal` / unmount）与 `openFor`、`closeManager`、`renderHolder` 已整体删除，源码面无新旧 API 并存。

宿主契约核实（未采信实现者陈述，读宿主声明）：`shell.overlay` 是 list 槽且「additive, click-through until your entry opts into pointer events」(`node_modules/.pnpm/@deepseek-ai+dsh-client-runtime@0.1.1-rc.2.../lib/types/client/slots.d.ts:22-32`)，list 槽选项要求 `id`/`order`(`ui-slots/lib/types/index.d.ts:381-392`)；`locale:` 会把 `t` 标准座位并进组件 props(`index.d.ts:346-354, 425-428`)；根作用域槽的 `inject` 工厂零实参(`index.d.ts:369`)。因此条目组件实际收到 `{state, resolveOpenInAppMenu, t}`，与 holder 的 props 形状一致——类型面上 `SlotsService.register` 是 `meta: Record<string, unknown>` 的宽松面(`src/client/index.ts:35-40`)，这一点由测试 meta 断言与上述宿主声明共同兜住，不是空口。

需求承载：3.1 内容/字段/文案/关闭语义不变（`WorktreeManagerModal` 零改动，关闭走 `state.close`）；3.3 + 3.4 由「关闭态返回 `null`、无覆盖节点」实现（`manager-modal-holder.tsx:23-24`）；3.5 由 `open()` 重建目标 + 关闭后条目卸载重置（设计不变量 `design.md:501`）；3.6 由 `ctx.effect` 持有的 `slots.inject` disposer；4.3 由「holder 零 Toast 节点」保持；8.3 由 `openManagerFor` 仍被工作区贡献调用（`index.ts:365`）钉住；8.4 由 disposer 重复调用与 `close()` 幂等共同覆盖。

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑受影响单文件 `pnpm -C packages/dsh-git-worktree exec vitest run tests/client/client-index.spec.ts tests/client/components/panels/manager-modal.spec.tsx --maxWorkers=1` → RC=0，2 files / 131 tests；包级全量证据 `task-back/impl-3.1.log:110-115`：46 files / 916 tests、`TEST_RC=0`，产生于最后一次源码改动之后，未重跑全量）
  - TBD/TODO grep: CLEAN（`packages/dsh-git-worktree` 全域 `TBD|TODO|FIXME|HACK|XXX` 0 matches）
  - Secrets grep: CLEAN（4 个改动文件无密钥/凭据形态）
  - Static checks: PASS（`pnpm -C packages/dsh-git-worktree typecheck` 独立复跑 RC=0；`oxlint --config .oxlintrc.json --deny-warnings` 对两个改动源码文件 RC=0，0 warnings / 0 errors）
  - Boundary: WITHIN（仅 `ManagerModalState` 接线、`ManagerModalHolder`、`PluginWiring` 与两处对应测试）
  - Boundary audit: CLEAN（无跨边界隐藏依赖：状态源不触 DOM/宿主服务，条目不自建 root、不改写宿主 Modal 语义、不新增第二套提示通道；未把下游行为上推）
  - RED phase: VERIFIED（`task-back/impl-3.1-red.log:362-522`：`Failed Tests 14`、`Test Files 2 failed`、`Tests 14 failed | 117 passed`，失败项均为新行为缺口——缺 overlay effect 标签、槽注册 meta、holder 状态源渲染，非无关红）
- FINDINGS:
  1. FYI：需求 3.2（显示在所有列之上、不被滚动容器裁切）与 3.4（关闭态不拦截点击）本轮只到结构层——无覆盖节点 + 宿主 `shell.overlay` 的 click-through 语义；宿主 `Modal` portal 与浮层条目的 z-index 相对层级、以及 list 槽是否给条目加包装节点，均无单测可及的机械证据。设计已把这两点登记为风险并交由实机确认（`design.md:402`、`design.md:540-542`、需求 7.5），实现者亦如实标注未宣称通过，不构成驳回；但 6.x 收口时必须以实机结果回填 `docs/limits/git-worktree.md`，不得以本任务单测替代。
  2. Suggestion（非阻塞）：`manager-modal-holder.tsx:23` 把 `props.state.subscribe` / `getSnapshot`、`:28` 的 `state.close` 以未绑定方法引用传入。当前状态源是闭包实现（`manager-modal-state.ts:29-48`，方法体不读 `this`），安全；但 `design.md:365-373` 只规定接口形状，未禁止将来改成 class 或依赖 `this` 的实现——那样会在运行时失败且类型检查不拦。可在 `ManagerModalState` 接口注释写明「方法不得依赖 `this`」，或由状态源导出三绑定函数把契约钉死。
  3. FYI：`client-index.spec.ts` 的「卸载清理幂等」用例依赖替身 ctx 的 `inject` disposer 自身幂等；插件侧只是把宿主 disposer 原样交回 `ctx.effect`。该用例守的是「不把宿主 disposer 包成非幂等的自定义 disposer」，不证明宿主重复回收安全——宿主侧幂等不在本任务边界内。
  4. FYI：`packages/dsh-git-worktree/README.md:103` 仍描述「`document.body` 上常驻 holder」，属任务 4.1/4.2 的文档收口面（`tasks.md:68-69`），不在 3.1 边界；`src/client/components/legacy/hero-arming-injection.ts:8,99` 的 `createRoot` 属任务 3.2 删除面，两者均不计入本任务违规。
  5. FYI：`// degrade: git-worktree-open-in-editor-menu` 标记用例保留（`manager-modal.spec.tsx:487`），前置「服务缺席 fail-open」断言改在惰性解析面继续覆盖（`client-index.spec.ts` 三态用例 + holder 缺席用例），覆盖强度未降。
- REMEDIATION: 无需整改。
- SUMMARY: `openManagerFor` 只写状态源、holder 改为 `shell.overlay` 条目并按快照条件渲染（关闭态无节点、无 Toast、无 body root、不派发 Escape），注册 meta 与设计逐字一致，边界内无越界，独立复跑类型检查、两个受影响测试文件与 lint 均 RC=0，RED 证据 14 条为真实行为缺口。
