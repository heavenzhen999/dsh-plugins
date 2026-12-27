# impl-2.4 回执 · 共享层单测（六项断言核对）

- 任务：2.4（测试任务：核对/补齐共享层单测，不重复造已有用例）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只核对共享层测试文件；未改生产代码、未改 `tasks.md`、未建提交、未动共享层之外的包。六项断言在 2.1–2.3 已全部落盘，本轮零测试文件改动。

## 六项断言逐项核对

| # | 断言 | 用例位置 | 断言对象（行为/形态） |
| --- | --- | --- | --- |
| 1 | 出标题 | `tests/client/components/settings/plugin-config-page.spec.tsx:862`（另 `:881` 回退分支、`:899` 只读项、`:909` 取词、`:919` 档位） | page 视图有可显示配置项时渲染输出首节点为 `<h4>配置</h4>` 且在 `data-host-form` 之前；不是断言内部变量 |
| 2 | 无配置项不出标题（需求 1.2） | `plugin-config-page.spec.tsx:887` | `fields: []` 与仅 `group` 两种无项输入下渲染输出无 `<h4>` |
| 3 | 布尔壳对齐属性 | `settings-field-row.spec.tsx:933`（另 `:949` 禁用态、`:866/:877/:902` 头行结构与末尾复位键） | 多行布尔字段的每个 `[data-host-switch]` 挂 `css.switchEnd`，样式规则给 `align-self: flex-end`；各行头行末项为复位键；禁用只改 `disabled`、位置不变（jsdom 无布局，按设计测试策略断言对齐属性） |
| 4 | 动作行无标题节点（需求 5.3） | `action-row.spec.tsx:73` | 即使传 `title`，DOM 无 `[data-action-row-title]` 且行内不含标题文字 |
| 5 | 按钮在行首（需求 3.2） | `action-row.spec.tsx:82`（另 `:101` outline 外观、`:113` 禁用只改可用性） | 行根首个子节点即唯一按钮、文案只取动作词、点击交回调用方；宿主 `outline` 变体 + 次要色文字且不覆写背景/描边 |
| 6 | 固定说明同行（需求 3.2） | `action-row.spec.tsx:125` | `[data-action-row-description]` 父节点为行根且紧邻按钮右侧；行根非纵排、按钮无 `margin-left: auto`、说明 `flex: 1` |
| 7 | 结果句独立一行（需求 5.4） | `action-row.spec.tsx:142`（另 `:160` 无结果不渲染、`:167` 无状态档不出状态点） | `[data-action-row-result]` 为行根子节点、在固定说明之后、`role="status"`、可带状态档状态点、`flex-basis: 100%`，不进入按钮/说明 |

结论：六项断言各有用例，均针对渲染输出、DOM 结构与对齐/排版属性（非实现细节），无需新增或修改测试。RED 阶段 not-applicable。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | 0 | `Test Files 23 passed (23)` / `Tests 305 passed (305)`（目标三文件：plugin-config-page 34、settings-field-row 79、action-row 8） | `task-back/test-2.4.log` |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-2.4.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（729 文件） | `task-back/oxfmt-check-2.4.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-2.4.log` |

## 需求与设计核对

- 需求 1.1 / 1.2：配置节标题在 `page` 视图有可显示配置项时出现、无项时不出现（`plugin-config-page.spec.tsx:852-897`）。
- 需求 2.1 / 2.2 / 2.3：布尔开关末缘对齐、多行一致、禁用保持位置只改可用性（`settings-field-row.spec.tsx:866-969`）。
- 需求 3.1 / 3.2 / 3.3：动作按钮 `outline` 次级外观、按钮在行首说明同行、禁用只改可用性（`action-row.spec.tsx:81-139`）。
- 需求 5.3 / 5.4：动作行无标题节点、结果句为动作行下方独立一行（`action-row.spec.tsx:72-79, 141-174`）。
- 设计 `Testing Strategy → 共享层单测` 与 `Components and Interfaces → 共享层`：三处契约（配置页包装、字段行布尔壳、动作行）均有对应单测。

## CONCERNS

- 无；实现侧行为齐备，未发现需在本票补测的缺口。
