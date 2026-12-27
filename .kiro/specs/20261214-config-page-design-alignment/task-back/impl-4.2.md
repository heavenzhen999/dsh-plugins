# impl-4.2 回执 · 工作树测试

- 任务：4.2（工作树测试）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-git-worktree` 测试文件（`tests/client/components/settings/settings-register.spec.tsx`）；未改生产代码、未改 `tasks.md`、未建提交。

## 逐项核对表

| 任务要求 | 现有/新增断言 | 位置 | 结论 |
| --- | --- | --- | --- |
| `forkInherit` 默认 `true` | 缺省输入五开关全 `true`（含 `forkInherit` 单独断言）；schema default 与 `WORKTREE_SWITCH_DEFAULTS` 同源；`WORKTREE_SWITCH_DEFAULTS.forkInherit === true` | `tests/behaviors/config.spec.ts`（`缺省输入 → 五开关全 true`、`schema default 与 WORKTREE_SWITCH_DEFAULTS 同源`） | 已有，齐备 |
| 默认卡片渲染该开关为开 | `缺 configForms 时仍注册` 断言 `getByRole('switch', { name: zh[KEY.forkInheritLabel] }).aria-checked === 'true'` | `tests/client/components/settings/settings-register.spec.tsx` | 已有，齐备 |
| 关闭时不注册继承 | `forkInherit=false → 不注册 api-session/added 继承链`；运行期翻转 `true→false` 摘除、初始 `false` 不挂 | `tests/behaviors/index.spec.ts`（`forkInherit 开关门控`） | 已有，齐备 |
| 恢复默认可点 | **新增**：关闭态（已保存 `forkInherit=false`、默认层 `true`）下该行「恢复默认」按钮存在且 `disabled` 不存在（可点） | `tests/client/components/settings/settings-register.spec.tsx` 新增用例 | 本票补齐 |
| 执行恢复默认后开关值回到 `true` | **新增**：点该行「恢复默认」后同一 switch 的 `aria-checked` 由 `false` 回到 `true`，且只改草稿、不写盘（`fake.writes` 为空） | 同上 | 本票补齐 |

## RED → GREEN

- RED：not-applicable。本票为测试任务，所核对的默认值 / 门控 / 复位行为已由 4.1 的既有实现与共享卡机制提供；边界禁止改生产代码，无法先制造缺失行为。新增断言针对既有实现补齐核对（直接 GREEN）。
- GREEN：新增断言首跑通过；全包 `Test Files 41 passed (41)` / `Tests 890 passed (890)`。

## 改动

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx` | `makeScope` 增可选 `base` 参数（默认等于 `initial`），用于模拟「默认层为 true、已保存值为 false」；新增全页集成断言：`forkInherit=false` 时「恢复默认」可点，点击后开关回 `true` 且不写盘 |

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-git-worktree exec vitest run tests/client/components/settings/settings-register.spec.tsx --maxWorkers=1` | 0 | 1 file / 12 tests passed | `/tmp/focused-4.2.log` |
| `pnpm -C packages/dsh-git-worktree test -- --maxWorkers=1` | 0 | 41 files / 890 tests passed | `task-back/test-4.2.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | All matched files use the correct format（730 文件） | `task-back/oxfmt-check-4.2.log` |
| `node scripts/check-repo.mjs` | 0 | check:repo通过（扫描 25 段 / 9 包） | `task-back/gate-4.2.log` |

## 需求与设计核对

- 需求 9.1：开关默认开启（默认值断言 + 卡片缺省态 `aria-checked=true`），并带说明（4.1 已覆盖文案断言）。
- 需求 9.2：开启期间注册继承（`forkInherit` 门控测试与运行期翻转断言）。
- 需求 9.3：关闭时不注册继承（`forkInherit=false` 直接 apply 断言处理器未注册）。
- 需求 9.4：该字段「恢复默认」在偏离态可点，点击后开关值回到 `true`（新增全页集成断言）。
- 设计核对：`design.md` 的 `Modified Files`（`dsh-git-worktree/src/shared/worktree-switches.ts`）、`Components and Interfaces → 工作树`、`Data Models → Config`、`Data Contracts & Integration`（字段表投影与共享卡草稿/复位语义）、`Testing Strategy → 包级单测`、`Requirements Traceability 9.1–9.4`。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4.2
- TASK_BRIEF: 核对并补齐工作树 `forkInherit` 开关的默认值、关闭门控与恢复默认断言
- FILES_CHANGED: packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx
- REQUIREMENTS_CHECKED: 9.1, 9.2, 9.3, 9.4
- DESIGN_CHECKED: Modified Files, Components and Interfaces → 工作树, Data Models → Config, Testing Strategy → 包级单测, Requirements Traceability 9.1–9.4
- RED_PHASE_OUTPUT: not-applicable（既有行为已由 4.1 实现，本票仅补核对断言，未改生产代码）
- TESTS_RUN: focused 1 file/12 passed；pnpm -C packages/dsh-git-worktree test 41 files/890 passed；oxfmt --check RC=0；check-repo RC=0
- CONCERNS: 无
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-4.2.md
