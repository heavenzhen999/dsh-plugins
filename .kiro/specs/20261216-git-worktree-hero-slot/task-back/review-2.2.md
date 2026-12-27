---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md, task-back/impl-2.2.log, task-back/impl-2.2-red.log, task-back/baseline.log
---

## 变更事实（独立核实）

`git status --porcelain`：3 个未跟踪新增文件（`src/client/components/panels/hero-arming-slot.tsx`、`src/client/components/panels/hero-arming-slot.module.css`、`tests/client/components/panels/hero-arming-slot.spec.tsx`）+ 未跟踪 `task-back/impl-2.2.md`；无已修改文件、无暂存、无提交（HEAD `1cd17776`）。`git diff -- tasks.md` 为空（任务 2.2 复选框仍为 `- [ ]`）。改动面与 `_Boundary:_ HeroArmingSlot, WorktreePanel` 一致：`WorktreePanel` 控件与文案零改动，`src/client/index.ts` 零改动（注册归 3.2）。

## 逐项复核

| 校验项 | 独立证据 | 结论 |
|---|---|---|
| 契约与 design 逐字一致 | `hero-arming-slot.tsx:13-21,24` 导出 `HeroArmingSlotInjected`、`HeroArmingSlotProps`、`HeroArmingSlot(props): ReactNode`，与 `design.md:332-343` 逐字同形（仅 `panelPropsOf(sessionId, t)` 与 `sessionId`/`t` 字段） | 通过 |
| 槽标准 props 接通注入面 | `:28` `<WorktreePanel {...props.panelPropsOf(props.sessionId, props.t)} />`；测试 1 断言 `panelPropsOf` 恰调用 1 次且实参为 `('sess-a', t)` | 通过 |
| 渲染既有面板、不改控件 | 复用 `WorktreePanel` 与 `WorktreePanelProps`，文件内无任何控件/文案/`data-testid` 定义；测试经既有 `workflow-panel`、`create-input`、`getByLabelText('Worktree 模式')` 命中面板 | 通过 |
| 根布局外观保留 | `.module.css:3-10` 为 `display:flex; align-items:center; gap:0; flex:none; min-width:0; margin-left:6px`，与 `legacy/hero-arming-injection.module.css:3-10` 的属性逐项相同（`gap:0` 属原布局，`design.md:325` 未列举但不构成替换） | 通过 |
| `aria-hidden` 真实竖线 | `:27` `<span className={css.divider} aria-hidden="true" />`；`.module.css:12-17` 承载描边 `border-left:1px solid var(--dsw-alias-border-l1, …)`、`height:20px`、`align-self:center`、`margin-right:8px`，与 `legacy/hero-arming-injection.ts:55-66` 的内联 longhand 取值一致；无行内静态样式（合 `design.md:325`） | 通过 |
| 零 DOM 查询 / 零 observer / 零 body 节点 | 组件文件除样式与 `WorktreePanel` 外无 `document`、`MutationObserver`、`createRoot`、`createElement` 宿主操作（源码全文 31 行）；测试 3 以 `document.querySelector/querySelectorAll` spy 计 0、`MutationObserver` stub 零构造、body 仅 +1 个测试容器、无旧 marker | 通过 |
| 按会话隔离（需求 2.7） | 测试 2 同一 store 下 `declare('sess-a','feature-alpha')` / `declare('sess-b','feature-beta')`，先后渲染两 `sessionId`，`create-input` 值分别为两值，`panelPropsOf` 实参序 `['sess-a','sess-b']`；若实现写死会话则第二条断言必红 | 通过 |
| `sessionId`/`t` 不同而 panel props 按传入会话构造 | 同上测试 2（store 分片随 `sessionIdOf()` 变化）+ 测试 1（`t` 原样透传，控件按传入 `t` 出中文文案） | 通过 |
| 样式类不泄漏进面板 | 竖线为槽根首个子元素、与面板同级且 `panel.contains(divider) === false`（测试 2）；槽类来自 `hero-arming-slot.module.css` 独立模块，面板类来自 `worktree-panel.module.css` | 通过 |
| 卸载无残留 | 测试 5 `unmount()` 后容器 `firstElementChild` 为 `null`、body 内 `[aria-hidden]` 0 个 | 通过 |
| 单组件文件 | `src/client/components/panels/` 新增两个文件（组件 + 同名样式），未拆 util、未建目录、无 barrel 改动（该目录既有组件同样直连导入） | 通过 |
| 未预支 3.2 接线 | `src/client/index.ts` 仍 import `mountHeroArming`（旧注入未摘），与任务 2.2「注册归 3.2」一致 | 符合分工 |

机械检查（本评审独立执行，单 CPU、只跑受影响单文件）：

- `pnpm -C packages/dsh-git-worktree typecheck` → **RC=0**（`$ tsc --noEmit` 后无诊断）。
- 独立单文件复核 `pnpm exec vitest run tests/client/components/panels/hero-arming-slot.spec.tsx --maxWorkers=1` → **RC=0**，1 文件 / 6 用例通过。
- 全量证据取落盘日志，不重跑：`task-back/impl-2.2.log`（`TYPECHECK_RC=0`、`TEST_RC=0`，45 文件 / 907 用例）；与 `task-back/baseline.log:859-860`（44 文件 / 901 用例）差值恰为 +1 文件 / +6 用例，与新测试文件规模逐项吻合，无删测痕迹。
- 静态检查：仓库 `oxlint --config .oxlintrc.json --deny-warnings`（两 `.tsx`）**RC=0 / 0 warning**；`oxfmt --check`（三文件）**RC=0**；`node scripts/check-repo.mjs styles tests coordinates barrel todo` → **RC=0**（9 包 / 5 段）。注：包目录无 `.oxlintrc.json`，`pnpm exec oxlint --config .oxlintrc.json` 须在仓库根执行（实现者回执未写工作目录，按根执行可复现）。
- 占位标记 grep（`TBD|TODO|FIXME|HACK|XXX`）：**0 命中**；密钥模式 grep（`password|secret|api_key|Bearer` 等）：**0 命中**。
- 样式未走内联：组件与测试均无 `style={{`；`.divider` 全部属性落在模块样式。

## 需求与边界

- 需求 1.1：本任务交付「组件把槽 `sessionId`/`t` 渲染成既有面板」这一半，槽注册与门控由 3.2 交付（`design.md:292,346` 的分工一致），未预支。
- 需求 1.3：面板控件与顺序来自未改动的 `WorktreePanel`，本任务只做外层包裹与分隔线；完整可见/禁用条件按 `design.md:523` 括号口径由既有 `panel.spec.tsx` 与 3.2 覆盖。
- 需求 1.4 / 1.5 / 1.6：无 `document` 读取、无宿主节点增删改写、无 observer/root 创建与残留，均有上文测试与源码双向证据。
- 需求 2.3 / 2.4：武装/复用闭包由注入面 `panelPropsOf(sessionId, t)` 供给并经 spread 原样下传（测试 2 证明返回 props 而非旁路值生效）；动作成功/失败路径按 `design.md:347` 迁至 3.2 的注入面用例，本任务不重复。
- 需求 2.7：按会话分片由测试 2 钉住。
- 边界审计：改动全部落在 `panels/` 与 `tests/client/components/panels/`，未碰 `WorktreePanel`、`index.ts`、`panelPropsOf` 生产端（3.2 才有），无新增跨边界依赖、无共享所有权、无隐藏耦合；组件不持有状态，仅转接。

## Findings

1. `FYI` — RED 证据是模块解析失败（`impl-2.2-red.log`：`Test Files 1 failed (1)` / `Tests no tests`，`Failed to resolve import …hero-arming-slot.tsx`），属「先写测试、被测模块尚不存在」的合法首红，但不含行为级断言失败。行为强度已由本评审独立复核 6/6 通过，并核对关键用例的反向杀伤力（测试 2 对写死 `sessionId` 的实现必红），RED 实质成立。
2. `FYI` — `impl-2.2.md` 首段 `STATUS: DONE` 与派发回执 `READY_FOR_REVIEW` 字面不一致，对结论无影响。
3. `Suggestion` — 样式契约用例（`hero-arming-slot.spec.tsx:124-141`）以源码正则钉住 `.root`/`.divider` 的逐条声明，任何布局微调都要改测试；因 `design.md:325` 已把这些取值定为外观保留项，当前形态可接受，后续若要降脆性可只钉描边 token 与 `height`。
4. `Suggestion` — `createRoot` 缺席由源码阅读与 body 子节点计数间接覆盖（测试 3 只 stub 了 `MutationObserver`）；设计 `design.md:532` 把「无 `createRoot`」的机械断言安排在 3.2 的组合根用例，本任务不必补。
5. `FYI` — 竖线由内联 longhand 迁到模块样式后，jsdom 无法按计算样式校验 `var()` 简写，故测试改断样式源码；这是 `design.md:325`「不写行内静态样式」的必然结果，非弱化。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.2
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复核 `typecheck` RC=0、受影响单文件 6 用例 RC=0；全量证据 `task-back/impl-2.2.log` RC=0，45 文件 / 907 用例，较基线 44/901 恰 +1 文件 / +6 用例）
  - TBD/TODO grep: CLEAN（3 文件 0 命中）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（仓库 `oxlint --deny-warnings` RC=0、`oxfmt --check` RC=0、`check-repo styles tests coordinates barrel todo` RC=0）
  - Boundary: WITHIN（仅 `src/client/components/panels/` 与 `tests/client/components/panels/` 三个新文件；`WorktreePanel`、`src/client/index.ts`、`tasks.md` 零改动，无暂存无提交）
  - Boundary audit: CLEAN（契约与 `design.md:332-343` 逐字一致；未预支 3.2 的注册与 `panelPropsOf` 生产端；无新跨边界依赖）
  - RED phase: VERIFIED（模块解析首红 + 本评审独立复核用例强度，见 Findings 1）
- FINDINGS:
  1. `FYI`：RED 为模块解析失败而非行为失败，属合法首红，行为强度经独立复核成立。
  2. `FYI`：`impl-2.2.md` 的 `STATUS: DONE` 与派发回执 `READY_FOR_REVIEW` 字面不一致。
  3. `Suggestion`：样式契约断言钉源码逐条声明，后续可收窄到描边 token 与高度。
  4. `Suggestion`：无 `createRoot` 的机械断言按设计归 3.2，本任务未补属合理。
  5. `FYI`：竖线走模块样式后测试只能断源码，是设计口径的必然结果。
- SUMMARY: Hero 适配组件按 design 契约完成槽标准 props 到 `WorktreePanel` 的转接，保留原布局与 aria-hidden 竖线，无 DOM 查询/observer/根挂载副作用，边界干净、证据可复现。
