# impl-3.4 回执 · 界面增强：字段顺序对调

- 任务：3.4（行为类：字段顺序变化；按 RED → GREEN 走 TDD）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-ui-plus` 与 task-back 回执；未改共享层、其它包、`tasks.md`、README 等文档；未建提交。

## 改动

- `src/client/components/settings/ui-plus-fields.ts`
  - `UIPLUS_FIELDS` 两项声明对调：`enabled`（boolean）在前、`modelBadge`（select）在后；模块内注释同步改写为当前顺序。
- `tests/client/components/settings/ui-plus-fields.spec.ts`
  - 字段顺序、形态顺序、labelKey 顺序断言改为启用在前、徽章在后。
- `tests/client/components/settings/ui-plus-settings-card.spec.tsx`
  - 首行开关 / 次行下拉、hintKey 行序、复位按钮行序与假态说明行序断言随声明序更新。
- `tests/client/components/settings/register-render.spec.ts`
  - 整页标签顺序断言改为启用标签在前、徽章标签在后。
- `tests/client/components/settings/register.spec.ts`
  - 新增需求 8.2 回归用例：关闭总开关保存后 `modelBadge` 仍为 `mainOnly`，重新开启保存后仍为 `mainOnly`。

## TDD 过程

### RED

先改测试、生产代码未改时执行 `pnpm -C packages/dsh-ui-plus test`：
`RC=1`，`Test Files 3 failed | 10 passed (13)`，`Tests 8 failed | 196 passed (204)`。失败均为顺序断言不符：字段表仍为 `['modelBadge','enabled']`、形态仍为 `['select','boolean']`，整页与配置卡首行仍渲染下拉而非开关，说明位/复位按钮行序错位。全文：`task-back/red-3.4.log`。

### GREEN

对调字段声明并修正测试内剩余行序断言后执行同一命令：
`RC=0`，`Test Files 13 passed (13)`，`Tests 204 passed (204)`。全文：`task-back/test-3.4.log`。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-ui-plus test` | 0 | `Test Files 13 passed (13)` / `Tests 204 passed (204)` | `task-back/test-3.4.log` |
| `pnpm -C packages/dsh-ui-plus typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-3.4.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（730 文件） | `task-back/oxfmt-check-3.4.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-3.4.log` |

## 需求与设计核对

- 需求 8.1：配置卡渲染顺序由 `UIPLUS_FIELDS` 声明序驱动，现先「启用侧栏样式修正」后「显示模型徽章」，配置卡与整页测试均校验标签与控件行序。
- 需求 8.2：两项字段各自持有独立配置键；新增用例验证关闭启用保存后 `modelBadge` 保留原值，重新开启保存后仍按原值保留并回显。
- 设计 `Components and Interfaces → 包内 → ui-plus`、`File Structure Plan` 的 `ui-plus-fields.ts` 行、`Requirements Traceability` 8.1–8.2。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.4
- TASK_BRIEF: 对调 ui-plus 字段表两项声明（启用在前、徽章在后），并验证关闭启用保留徽章取值、重开按原值生效。
- FILES_CHANGED: packages/dsh-ui-plus/src/client/components/settings/ui-plus-fields.ts, packages/dsh-ui-plus/tests/client/components/settings/ui-plus-fields.spec.ts, packages/dsh-ui-plus/tests/client/components/settings/ui-plus-settings-card.spec.tsx, packages/dsh-ui-plus/tests/client/components/settings/register-render.spec.ts, packages/dsh-ui-plus/tests/client/components/settings/register.spec.ts, .kiro/specs/20261214-config-page-design-alignment/task-back/impl-3.4.md, .kiro/specs/20261214-config-page-design-alignment/task-back/red-3.4.log, .kiro/specs/20261214-config-page-design-alignment/task-back/test-3.4.log, .kiro/specs/20261214-config-page-design-alignment/task-back/typecheck-3.4.log, .kiro/specs/20261214-config-page-design-alignment/task-back/oxfmt-check-3.4.log, .kiro/specs/20261214-config-page-design-alignment/task-back/gate-3.4.log
- REQUIREMENTS_CHECKED: 8.1, 8.2
- DESIGN_CHECKED: Components and Interfaces → 包内 → ui-plus, File Structure Plan（ui-plus-fields.ts 行）, Requirements Traceability 8.1–8.2
- RED_PHASE_OUTPUT: pnpm -C packages/dsh-ui-plus test → RC=1，Test Files 3 failed / Tests 8 failed | 196 passed（字段表仍为徽章→启用，行序/标签/说明位断言失败）
- TESTS_RUN: pnpm -C packages/dsh-ui-plus test → RC=0，13 files / 204 tests passed；typecheck RC=0；oxfmt --check RC=0；check-repo RC=0
- CONCERNS:
- BLOCKER:
- BLOCKER_REMEDIATION:
- MISSING:
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-3.4.md, red-3.4.log, test-3.4.log, typecheck-3.4.log, oxfmt-check-3.4.log, gate-3.4.log
