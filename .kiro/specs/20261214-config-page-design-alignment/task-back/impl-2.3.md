# impl-2.3 回执 · 动作行：按钮在行首、说明在右、无标题

- 任务：2.3（行为类：动作行形态变化；RED → GREEN；含评审整改轮）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：改共享层动作行组件、其样式表与单测；评审授权整改轮内只改 `dsh-cost-panel` 的刷新行调用点与其断言、及同包因调用点迁移而降到 94 条的文案字典分母读数。未改 `tasks.md`、未建提交；figma / open-design 留给 3.1 / 3.2。

## 改动

- `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`
  - `title` 保留为可选 prop 以兼容既有调用方（类型检查不破），但不再进入渲染树。
  - DOM 顺序改为：动作按钮（行根首个子节点）→ 固定说明 `description`（同级右侧，`[data-action-row-description]`）→ 结果句 `result`（行下独立一行，`[data-action-row-result]`，`role="status"`，可按 `statusTier` 带状态点）。
  - 动作按钮继续用宿主 `Button` 的 `outline` 变体；禁用只传 `disabled`，不改外观类。
- `packages/dsh-plugin-shared/src/client/components/settings/action-row.module.css`
  - 行根改为 `display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px`；去掉按钮的 `margin-left: auto`，新增 `.row .action { color: var(--dsw-alias-label-secondary); }` 补次要色文字，不覆写宿主背景与描边。
  - 固定说明取 `flex: 1` 占同行右侧；结果句取 `flex-basis: 100%` 落下一行。
- `packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx`
  - 八条用例：无标题节点（5.3）、按钮为首个行内子节点（3.2）、宿主 outline 变体 + 次要色文字且不覆写背景/描边（3.1）、禁用只改可用性（3.3）、固定说明为按钮右侧同级（3.2）、结果句行下独立一行并带状态点（5.4）、无结果句不渲染结果节点、缺省状态档不渲染状态点。
- `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx`（评审整改轮）
  - 刷新行 `ActionRow` 调用迁到新契约：`result={refreshNote ?? undefined}`、`statusTier={refreshTier ?? undefined}`，去掉 `title` 与 `description`；只动该调用点，注释同步到新形态。
- `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`（评审整改轮）
  - F1 / F2 改断言结果句节点 `[data-action-row-result]` 的 `role="status"`。
  - W1 改为断言无标题节点与标题文字、无 `description` / `result` 节点、按钮是行首唯一按钮。
  - W2 / W3 改为断言结果行 `[data-action-row-result]`：`role="status"`、结果句文字、状态点 `data-state`（成功 `done` / 失败 `error`）、按钮文案不随状态变；转换前一刻断言既无 `description` 也无 `result` 节点。
  - W4 / W5 不涉及动作行形态，原样保留。
- `packages/dsh-cost-panel/tests/client/i18n/copy-audit.spec.ts`（评审整改轮）
  - 刷新行不再引用 `settingsRefreshTitle` 取词键后，字典扫描分母由 95 降为 94；标题断言与读数同步改为 94，命中率仍为 94/94。

### 供下游任务（3.1 / 3.2）使用的新契约

- `description`：固定说明，渲染在按钮同行右侧。
- `result` + `statusTier`：结果句，渲染在动作行下方独立一行；`statusTier` 缺省不渲染状态点。旧调用把状态句放在 `description` 时不再显示状态点，需迁到 `result`。

## TDD 过程

### 首次 RED

写入共享层用例后执行：

```bash
pnpm -C packages/dsh-plugin-shared exec vitest run tests/client/components/settings/action-row.spec.tsx --maxWorkers=1
```

结果：`RC=1`，`Test Files 1 failed (1)`，`Tests 6 failed | 2 passed (8)`。失败均为功能缺失：仍渲染 `[data-action-row-title]`、按钮不在行首、无 `[data-action-row-result]` 节点、按钮仍带 `margin-left: auto`。全文：`task-back/red-2.3.log`。

### 整改轮 RED

评审反馈的原始失败先复跑取证（整改前，旧断言对旧调用）：

```bash
pnpm -C packages/dsh-cost-panel test
```

结果：`RC=1`，`Tests 5 failed | 1844 passed (1849)`（F1 / F2 / W1 / W2 / W3）。全文：`task-back/red-2.3-r2-before.log`。

随后只改测试到新契约、生产调用点尚未迁移时执行定向用例：

```bash
pnpm -C packages/dsh-cost-panel exec vitest run tests/client/components/settings/settings.spec.tsx --maxWorkers=1
```

结果：`RC=1`，`Tests 4 failed | 57 passed (61)`（F1 / F2 / W2 / W3，均为找不到 `[data-action-row-result]` 结果行）。全文：`task-back/red-2.3-r2.log`。

### GREEN

共享层首次实现后定向用例：

```bash
pnpm -C packages/dsh-plugin-shared exec vitest run tests/client/components/settings/action-row.spec.tsx --maxWorkers=1
```

结果：`RC=0`，`Test Files 1 passed (1)`，`Tests 8 passed (8)`。全文：`task-back/green-2.3-targeted.log`。

整改轮迁移生产调用点后，先跑成本面板全量：

```bash
pnpm -C packages/dsh-cost-panel test
```

首跑 `RC=1`：`Tests 1 failed | 1848 passed (1849)`，仅剩 `copy-audit` 分母 95→94；同步读数后重跑 `RC=0`，`Test Files 83 passed (83)`，`Tests 1849 passed (1849)`。全文：`task-back/test-2.3-r2-cost-panel.log`。

当前共享包全量单测：

```bash
pnpm -C packages/dsh-plugin-shared test
```

结果：`RC=0`，`Test Files 23 passed (23)`，`Tests 305 passed (305)`。全文：`task-back/test-2.3-r2-shared.log`（首次 GREEN 记录：`task-back/test-2.3.log`）。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `Test Files 83 passed (83)` / `Tests 1849 passed (1849)` | `task-back/test-2.3-r2-cost-panel.log` |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared test` | 0 | `Test Files 23 passed (23)` / `Tests 305 passed (305)` | `task-back/test-2.3-r2-shared.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-2.3-r2.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（729 文件） | `task-back/oxfmt-check-2.3-r2.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-2.3-r2.log` |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` | 0 | `tsc --noEmit` 通过（首次实现轮） | `task-back/typecheck-2.3-shared.log` |
| `pnpm -r --workspace-concurrency=1 typecheck` | 0 | 9 个 workspace 项目全部通过（首次实现轮） | `task-back/typecheck-2.3.log` |

## 需求与设计核对

- 需求 3.1：动作按钮走宿主 `Button` 的 `outline` 变体（透明底 + 宿主 hairline 描边），共享动作行补 `--dsw-alias-label-secondary` 文字色，不覆写宿主背景/描边（共享用例 2；成本面板刷新按钮仍走共享动作行）。
- 需求 3.2：按钮是行根首个子节点，固定说明紧跟按钮位于同行右侧；行根非纵排、按钮无 `margin-left: auto`（共享用例 1、4；W1 断言按钮为行首唯一元素）。
- 需求 3.3：禁用只传 `disabled`，按钮外观类不变、模块无 `:disabled` 规则（共享用例 3；F1 / W2 断言刷新进行中 disabled 且按钮文案不变）。
- 需求 5.1：动作行形态满足「按钮在行首、说明同行右侧」（共享用例 1、4），供 figma 卡按新契约接入。
- 需求 5.3：`title` 不进入渲染树，行内无标题节点与标题文字（共享用例 1；W1 断言刷新行无标题节点且不含标题文字）。
- 需求 5.4：结果句渲染为动作行下方独立一行（`flex-basis: 100%`），可带状态档状态点，状态点与结果句在结果节点内、不进入按钮（共享用例 5–7；F1 / F2 / W2 / W3 断言 `[data-action-row-result]` 的 `role="status"`、状态点档位与结果句）。
- 设计 `Components and Interfaces → 共享层 → 动作行`：按钮与固定说明同行、结果句独立一行、`outline` + 次要色文字、状态档由结果句承载。

## CONCERNS

- 剩余旧 DOM 用例在 `dsh-figma-mcp`、`dsh-open-design-mcp`，按边界由任务 3.1 / 3.2 承接；本轮未改动。
