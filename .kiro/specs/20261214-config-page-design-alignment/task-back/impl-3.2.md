# impl-3.2 回执 · open-design 配置卡：去卡壳、去卡级标题、动作行

- 任务：3.2（行为类：UI 结构变化；无 feature flag，按 RED → GREEN 走 TDD）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-open-design-mcp`；未改共享层、其它包、`tasks.md`；未建提交。

## 改动

- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx`
  - 删除外层 `.card` 容器、卡头 `.head` 与卡级 `h3`（插件名标题），根节点改为 `[data-open-design-settings-card]` 直接承载三段配置，配置项直接坐在页面底上。
  - 两处 `ActionRow` 去掉 `title`：同步行 `description=hintSync`、测试行 `description=testHint`，按钮交由共享 `ActionRow` 排到行首、说明同行。
  - 同步结果句（网络层失败 / `detect` 四类失败）改由同步行 `ActionRow` 的 `result` + `statusTier='red'` 承载，删除原 `<p role="alert">` 就地提示节点。
  - 测试结果句与状态档改由 `probeResultOf` 计算并交给测试行 `ActionRow` 的 `result` / `statusTier`（进行中灰 / 成功绿 / 失败与草稿被拒红），删除旧的整块结果卡标题；`ProbeResult` 只渲染动作行下方的补充行（成功工具清单 + 端点、进行中等待说明）。
- `packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx`
  - 新增 `probeResultOf`：三态结果句 + 状态档（进行中 `testRunningTitle` / 成功 `testSuccessTitle` / 失败 `testFailedTitle`+超时标记+`testFailedBody` / 草稿被拒 `testDraftInvalid`；未点过测试返回空对象）。
  - `ProbeResult` 只承载补充行：进行中给 `testRunningHint`，成功给工具 chips（前五折叠）与端点行，失败与拒绝不再另起结果块。
- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css`
  - 删除 `.card` / `.head` / `.title` / `.error` 与结果卡样式（`.result` 的描边、圆角、底色、`data-state` 边框色、`.resultHead`、`.spinner`、`.timedOut`）。
  - `.sections` 去掉内衬 padding，三段直接平铺；`.result` 改为无描边/底色的详情容器；`.resultText` 取说明档（12px / 18px / tertiary，`margin: 0`）。
- 测试（迁移而非删除断言）
  - `tests/client/components/settings/settings-card.spec.tsx`：两条旧 `ActionRow` DOM 断言迁到新契约（无标题、按钮行首、说明同行）；新增 5.4 结果行断言、6.1 无外层卡壳 / 无标题壳 CSS 源断言、6.2 无插件名标题与全卡无标题节点、6.3 `.sections` 无 padding/描边/底色且首段即参数段；草稿被拒与 413 用例改查 `[data-action-row-result]`。
  - `tests/client/components/settings/parameters-section.spec.tsx`：`syncTitle` 断言由“必须渲染”改为“不渲染标题且无标题节点”；同步失败两支改断同步动作行 `[data-action-row-result]`（红点、文本含已尝试路径 / detail、不在按钮内）。
  - `tests/client/components/settings/probe-result.spec.tsx`：改为 `probeResultOf` 结果句/状态档用例 + `ProbeResult` 补充行用例 + 卡片集成（结果行 `role="status"`、状态点档位、按钮禁用、状态段不被回填、t 换词）。
  - `tests/client/components/settings/probe-result-css.spec.ts`：结果详情无描边/底色、无 `.resultHead` 规则、说明档取值。
  - `tests/client/components/settings/register.spec.tsx`：失败结果等待点迁到验证行 `[data-action-row-result]`。
  - `tests/client/i18n/copy-audit.spec.ts`：卡内不再引用 `KEY.title` / `KEY.syncTitle` / `KEY.verifyTitle`，取词键分母读数 48 → 45，断言标题同步为 45 / 45。

## TDD 过程

### RED

改完测试、生产代码尚未改动时执行：

```bash
pnpm -C packages/dsh-open-design-mcp exec vitest run tests/client/components/settings/settings-card.spec.tsx tests/client/components/settings/parameters-section.spec.tsx tests/client/components/settings/probe-result.spec.tsx tests/client/components/settings/probe-result-css.spec.ts --maxWorkers=1
```

结果：`RC=1`，`Test Files 4 failed (4)`，`Tests 18 failed | 19 passed (37)`。失败均为功能缺失：仍渲染卡壳与 `h3`、`ActionRow` 仍带标题、结果未走 `[data-action-row-result]`、`probeResultOf` 尚不存在、旧结果区仍包描边容器。全文：`task-back/red-3.2.log`。

### GREEN

实现后先跑定向用例：

```bash
pnpm -C packages/dsh-open-design-mcp exec vitest run tests/client/components/settings/settings-card.spec.tsx tests/client/components/settings/parameters-section.spec.tsx tests/client/components/settings/probe-result.spec.tsx tests/client/components/settings/probe-result-css.spec.ts --maxWorkers=1
```

结果：`RC=0`，`Test Files 4 passed (4)`，`Tests 82 passed (82)`。全文：`task-back/green-3.2-targeted.log`。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | 0 | `Test Files 24 passed (24)` / `Tests 308 passed (308)` | `task-back/test-3.2.log` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-3.2.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（730 文件） | `task-back/oxfmt-check-3.2.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-3.2.log` |

## 需求与设计核对

- 需求 5.2：同步与测试两处动作仍复用共享 `ActionRow`，按钮在行首、固定说明在同行右侧（`settings-card.spec` 断言按钮为行首子节点、说明为按钮之后同级；`ActionRow` 共享用例兜底）。
- 需求 5.3：动作行不渲染 `[data-action-row-title]`，`syncTitle` / `verifyTitle` 文案零渲染，动作行内无任何标题节点。
- 需求 5.4：同步失败与测试各态的结果句均走 `ActionRow` 的 `result` / `statusTier`（`[data-action-row-result]`，`role="status"`，在动作行下方独立一行）；未点测试不渲染结果行；同步成功按稿面无结果句；结果补充行不包描边容器。
- 需求 6.1：删除 `.card` 外层描边/底色/圆角壳与 `.head`；根节点无卡片类，样式表无 `.card` / `.head` / `.title` 规则，配置项直接坐在页面底上。
- 需求 6.2：删除卡级 `h3` 插件名标题；全卡无 `h1–h6` 标题节点、不渲染 `KEY.title`。
- 需求 6.3：`.sections` 去掉内衬 padding（无 padding / border / background），配置项左缘与其它页一致；首段即参数段。
- 设计 `Design Rationale → 设计决策`（不推广卡壳，open-design 直接删除）、`Components and Interfaces → 共享层 → 动作行` 与 `包内 → open-design 配置卡`、`File Structure Plan` 的 open-design 行、`Requirements Traceability` 5.1–5.4 / 6.1–6.3。

## CONCERNS

- 结果句迁入共享 `ActionRow` 后，结果节点为共享的 `role="status"`（无旧结果区的 `aria-live="polite"` 与内容标题）；失败原因已完整并入结果句，工具清单与端点仍作为动作行下方补充行保留。
- 同步结果句仅失败分支渲染（沿用既有文案键；稿面同步成功态只更新端点摘要，无结果句键可渲染），未新增文案键。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.2
- TASK_BRIEF: open-design 配置卡去卡壳与卡级标题，动作行迁到新 ActionRow 并将结果句落到动作行下方独立一行。
- FILES_CHANGED: packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css, packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx, packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx, packages/dsh-open-design-mcp/tests/client/i18n/copy-audit.spec.ts, packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx, packages/dsh-open-design-mcp/tests/client/components/settings/probe-result-css.spec.ts, packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx, packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx, packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx
- REQUIREMENTS_CHECKED: 5.2, 5.3, 5.4, 6.1, 6.2, 6.3
- DESIGN_CHECKED: Components and Interfaces → 共享层 → 动作行 / 包内 → open-design 配置卡；File Structure Plan 的 open-design 行；Requirements Traceability 5.1–5.4 / 6.1–6.3
- RED_PHASE_OUTPUT: `pnpm -C packages/dsh-open-design-mcp exec vitest run ... --maxWorkers=1` → RC=1，Test Files 4 failed (4)，Tests 18 failed | 19 passed (37)（日志 task-back/red-3.2.log）
- TESTS_RUN: `pnpm -C packages/dsh-open-design-mcp test` → RC=0，Test Files 24 passed (24)，Tests 308 passed (308)；typecheck / oxfmt --check / check-repo 均 RC=0
- CONCERNS: 结果行改用共享 ActionRow 的 role=status（旧 aria-live 与结果标题不再渲染）；copy-audit 取词键分母因卡内移除 title/syncTitle/verifyTitle 引用由 48 降为 45 并同步读数
- EVIDENCE: task-back/impl-3.2.md, task-back/red-3.2.log, task-back/green-3.2-targeted.log, task-back/test-3.2.log, task-back/typecheck-3.2.log, task-back/oxfmt-check-3.2.log, task-back/gate-3.2.log
