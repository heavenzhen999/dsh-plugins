# impl-4.1 回执 · 分叉会话继承开关

- 任务：4.1（工作树新配置键：forkInherit）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-git-worktree`（源码 + 配套单测）；未改共享层与其它包、未改 `tasks.md`、未建提交、未碰 README / limits 等文档面。

## 改动

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-git-worktree/src/shared/worktree-switches.ts` | `WORKTREE_SWITCH_FIELDS` 增 `forkInherit`（默认 `true`，位于 `showForkEntries` 之后，与稿面行序一致）；文案键 `settings.forkInherit.label` / `.description`；四开关注释更新为五开关 |
| `packages/dsh-git-worktree/src/behaviors/config.ts` | schema 补 `forkInherit: z.boolean().default(defaultOf('forkInherit')).volatile()` |
| `packages/dsh-git-worktree/src/behaviors/fork-inherit.ts` | `registerForkInherit` 返回 `ctx.on` 的 disposer（无 disposer 时退化为空函数） |
| `packages/dsh-git-worktree/src/index.ts` | 按 `config.forkInherit.get()` 挂/摘 `api-session/added` 继承链；订阅 `loader/volatile-update`，运行期翻转按新值同步注册态（门未变则幂等） |
| `packages/dsh-git-worktree/src/client/i18n/index.ts` | 增 `forkInheritLabel` / `forkInheritDescription` 键与 zh / en 词条；zh 逐字取稿面句 |
| `packages/dsh-git-worktree/src/client/components/settings/worktree-fields.ts` | 字段行随共享字段表投影自动增第五行（源码未改逻辑）；注释四→五 |
| `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` / `register-settings-card.ts` / `switches.ts` / `src/shared/config.ts` | 随字段数更新的注释（四→五） |
| `packages/dsh-git-worktree/tests/**`（6 个 spec） | 新增/更新断言：字段数 5、顺序、默认值全 true、zh 稿面句逐字、`forkInherit=false` 不注册继承、卡片渲染五行且该开关默认 `aria-checked=true`、i18n 新键入 set；整改轮补运行期 volatile 翻转断言 |

稿面句（zh，取自 `09-git-worktree.html`）：
- 标签：`分叉会话继承 worktree`
- 说明：`在 worktree 内的会话里分叉（含子智能体以外的普通分叉），子会话自动继承父会话的 worktree 归属；关闭后子会话按普通会话处理。`

## 评审整改轮（r2）

- 评审问题（Critical）：配置卡保存是 volatile 变更，不重跑 `apply`；原实现只在 `apply` 读一次 `config.forkInherit.get()`，运行期关闭后处理器仍注册、初始 false 时打开也不会注册（违反 9.2 / 9.3）。
- 修复：参照仓内 `packages/dsh-figma-mcp/src/index.ts`、`packages/dsh-open-in-editor/src/index.ts` 的既有写法，`registerForkInherit` 返回 disposer；`src/index.ts` 订阅 `loader/volatile-update`，用 `syncForkInherit` 按新值挂/摘 `api-session/added` 处理器。
- 新增测试：`tests/behaviors/index.spec.ts` 补「true→false 摘除处理器，false→true 重新挂载」与「初始 false → 运行期打开补挂」；保留初始 false 不注册断言。
- RED（r2）：`pnpm -C packages/dsh-git-worktree exec vitest run tests/behaviors/index.spec.ts --maxWorkers=1` RC=1，2 failed / 49 passed；失败为 `TypeError: captured.loader/volatile-update is not a function`（未订阅 volatile 事件，翻转不生效）。

## RED → GREEN

- 首轮 RED：先改测试再跑 `pnpm -C packages/dsh-git-worktree test`，13 条失败 / 5 个测试文件（字段数期望 5 实际 4、`forkInherit` 缺省值/门控、`KEY.forkInheritLabel` 与 zh 文案未见、i18n 新键缺失、卡片行数/开关数断言）。
- 首轮 GREEN：`Test Files 41 passed (41)` / `Tests 887 passed (887)`。
- 整改轮 GREEN：`Test Files 41 passed (41)` / `Tests 889 passed (889)`。
- 说明：布局「五行」与恢复默认（需求 9.4 的复位可点与回 `true`）由共享卡通用机制承接，本票补了字段默认值与卡片默认态断言；更细的复位交互断言归 4.2。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-git-worktree exec vitest run tests/behaviors/index.spec.ts --maxWorkers=1`（r2 RED） | 1 | 2 failed / 49 passed | `task-back/red-4.1-r2.log` |
| `pnpm -C packages/dsh-git-worktree test -- --maxWorkers=1` | 0 | 41 files / 889 tests passed | `task-back/test-4.1-r2.log` |
| `pnpm -C packages/dsh-git-worktree typecheck` | 0 | `tsc --noEmit` 无错误 | `task-back/typecheck-4.1-r2.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | All matched files use the correct format（730 文件） | `task-back/oxfmt-check-4.1-r2.log` |
| `node scripts/check-repo.mjs` | 0 | check:repo通过（扫描 25 段 / 9 包） | `task-back/gate-4.1-r2.log` |

首轮日志仍留在 `task-back/red-4.1.log`、`task-back/test-4.1.log`、`task-back/typecheck-4.1.log`、`task-back/oxfmt-check-4.1.log`、`task-back/gate-4.1.log`。

## 需求与设计核对

- 需求 9.1：配置卡出现第五行「分叉会话继承 worktree」开关，默认开（`WORKTREE_SWITCH_DEFAULTS.forkInherit=true`，schema 默认同源），并带说明句（zh 稿面句）。
- 需求 9.2：开关开启时保持既有 `registerForkInherit` 注册（默认配置下 `api-session/added` 处理器存在；关闭后重新开启经 `loader/volatile-update` 恢复注册）。
- 需求 9.3：开关关闭时 `registerForkInherit` 不注册/摘除处理器，分叉子会话按普通会话处理；运行期关闭立即生效。
- 需求 9.4：字段默认值 `true` 使复位回默认即回 `true`、复位按钮可点；字段表由共享字段表投影，复位机制不变（细交互断言归 4.2）。
- 设计核对：`design.md` 的 `Directory Structure` / `Modified Files → 新键（批 C）`、`Components and Interfaces → 包内 → 工作树`、`Data Models → Config`、`Data Contracts & Integration`（沿用 `worktree-switches.ts` 键表投影）、`Testing Strategy → 包级单测`（`forkInherit=false` 时不注册继承）、`Requirements Traceability 9.1–9.4`。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4.1
- TASK_BRIEF: forkInherit 运行期随 volatile-update 挂/摘继承处理器
- FILES_CHANGED: packages/dsh-git-worktree/src/shared/worktree-switches.ts, packages/dsh-git-worktree/src/behaviors/config.ts, packages/dsh-git-worktree/src/behaviors/fork-inherit.ts, packages/dsh-git-worktree/src/index.ts, packages/dsh-git-worktree/src/client/i18n/index.ts, packages/dsh-git-worktree/src/client/components/settings/worktree-fields.ts, packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx, packages/dsh-git-worktree/src/client/components/settings/register-settings-card.ts, packages/dsh-git-worktree/src/client/components/settings/switches.ts, packages/dsh-git-worktree/src/shared/config.ts, packages/dsh-git-worktree/tests/behaviors/config.spec.ts, packages/dsh-git-worktree/tests/behaviors/index.spec.ts, packages/dsh-git-worktree/tests/client/i18n/locales.spec.ts, packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx, packages/dsh-git-worktree/tests/client/components/settings/switches.spec.ts, packages/dsh-git-worktree/tests/client/components/settings/worktree-fields.spec.ts, .kiro/specs/20261214-config-page-design-alignment/task-back/impl-4.1.md, .kiro/specs/20261214-config-page-design-alignment/task-back/red-4.1.log, .kiro/specs/20261214-config-page-design-alignment/task-back/red-4.1-r2.log, .kiro/specs/20261214-config-page-design-alignment/task-back/test-4.1.log, .kiro/specs/20261214-config-page-design-alignment/task-back/test-4.1-r2.log, .kiro/specs/20261214-config-page-design-alignment/task-back/typecheck-4.1.log, .kiro/specs/20261214-config-page-design-alignment/task-back/typecheck-4.1-r2.log, .kiro/specs/20261214-config-page-design-alignment/task-back/oxfmt-check-4.1.log, .kiro/specs/20261214-config-page-design-alignment/task-back/oxfmt-check-4.1-r2.log, .kiro/specs/20261214-config-page-design-alignment/task-back/gate-4.1.log, .kiro/specs/20261214-config-page-design-alignment/task-back/gate-4.1-r2.log
- REQUIREMENTS_CHECKED: 9.1, 9.2, 9.3, 9.4
- DESIGN_CHECKED: Modified Files → 新键（批 C）, Components and Interfaces → 包内 → 工作树, Data Models → Config, Data Contracts & Integration, Testing Strategy → 包级单测, Requirements Traceability 9.1–9.4
- RED_PHASE_OUTPUT: `pnpm -C packages/dsh-git-worktree exec vitest run tests/behaviors/index.spec.ts --maxWorkers=1` RC=1：2 failed / 49 passed——新增运行期翻转断言因未订阅 `loader/volatile-update` 失败（`captured.loader/volatile-update is not a function`）。
- TESTS_RUN: `pnpm -C packages/dsh-git-worktree test -- --maxWorkers=1` RC=0（41 files / 889 tests passed）；`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`pnpm exec oxfmt --check packages scripts` RC=0；`node scripts/check-repo.mjs` RC=0
- CONCERNS:
- BLOCKER:
- BLOCKER_REMEDIATION:
- MISSING:
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-4.1.md, task-back/red-4.1-r2.log, task-back/test-4.1-r2.log, task-back/typecheck-4.1-r2.log, task-back/oxfmt-check-4.1-r2.log, task-back/gate-4.1-r2.log
