# impl-3.6 回执 · 包级测试对齐（四包）

- 任务：3.6（测试对齐：逐包核对方形读数与文案键断言，缺哪补哪）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只读四包测试与源码、未改生产代码、未改测试文件、未改 `tasks.md`、未建提交；产出只有本回执与验证日志。
- 结论：四包断言已覆盖本票需求面（4.1–4.3、5.1–5.4、6.1–6.3、7.1–7.3、8.1–8.2），**未发现缺口，没有新增或修改断言**（3.1–3.4 已各自补过并带 RED 证据，重复编写属重复造）；locale 断言按 design.md Out of Boundary 随需求 12 延后，本票未做。

## 逐包逐项核对

### figma（`packages/dsh-figma-mcp`）

| 需求 | 断言位置 | 覆盖点 | 结论 |
| --- | --- | --- | --- |
| 4.1 启用说明 | `tests/client/components/settings/figma-mcp-settings-card.spec.tsx:482` / `:495` / `:503` | 说明恒随启用字段出现且已在开关下方；真 / 假 / 草稿差异三态各恰好一句 | 已覆盖 |
| 4.2 使用前置提示块 | 同文件 `:409` / `:432` | 独立 `.guide` 容器，标题与正文分属 `.guideTitle` / `.guideBody` 两档，正文含三行前置、Release 链接与端口提示；样式源断言成块与分档 | 已覆盖 |
| 4.3 状态徽章与说明句同行 | 同文件 `:630` | 徽章与 `[data-status-summary]` 同属 `[data-status-row]`，说明档取 12px/18px/tertiary | 已覆盖 |
| 5.1 动作按钮行首、说明同行 | 同文件 `:531` | 恰一行一按钮，按钮为 `row.firstElementChild`，无标题节点，固定说明取 `testHint`；按钮与说明同属 flex 行由共享契约用例 `packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx:124` 锁定 | 已覆盖 |
| 5.3 动作行上方无段落标题 | 同文件 `:399` / `:537` | 卡内零 `h1–h6`、零 `[data-section-title]`、零 `[data-action-row-title]`，`verifyTitle` 文案不渲染 | 已覆盖 |
| 5.4 结果句在动作行下方且用说明档 | 同文件 `:547` / `:581` | `[data-action-row-result]` 的父节点为动作行、前一同级为固定说明、`role="status"`、与固定说明同档，进行中灰 / 成功绿 / 失败红；未测试不渲染结果行 | 已覆盖 |

### open-design（`packages/dsh-open-design-mcp`）

| 需求 | 断言位置 | 覆盖点 | 结论 |
| --- | --- | --- | --- |
| 5.2 同步 / 测试同排布 | `tests/client/components/settings/settings-card.spec.tsx:159` / `:172` | 两处动作行各一按钮，按钮为行首子节点，说明在按钮之后同级（`compareDocumentPosition`） | 已覆盖 |
| 5.3 动作行无标题 | 同文件 `:188` | 动作行内零标题节点，`syncTitle` / `verifyTitle` 零渲染 | 已覆盖 |
| 5.4 结果句独立一行 | 同文件 `:205` / `:222` | 结果行在动作行内、位于固定说明之后、`role="status"`、带状态点；未点测试不渲染 | 已覆盖 |
| 6.1 无外层描边容器 | 同文件 `:231` | 根节点类名不含 card，样式表无 `.card` / `.head` / `.title` 规则 | 已覆盖 |
| 6.2 无插件名标题 | 同文件 `:241` | 页面零 heading 节点，`KEY.title` 零渲染 | 已覆盖 |
| 6.3 配置项左缘一致 | 同文件 `:248` | `.sections` 无 padding / border / background，根下第一子节点即参数段 | 已覆盖 |

### 声音提醒（`packages/dsh-session-notification`）

| 需求 | 断言位置 | 覆盖点 | 结论 |
| --- | --- | --- | --- |
| 7.1 音量行试听按草稿发声 | `tests/client/components/settings/settings.spec.tsx:315` | 改音量未保存时点音量行「试听」→ `previewKindSound('completed', { volume: 45 })` 一次，零写配置 | 已覆盖 |
| 7.2 三条事件行试听不读已保存值 | 同文件 `:384` | 草稿 45、已保存 30 时三条事件行试听都按 45 发声 | 已覆盖 |
| 7.3 事件行动作同行行首、文字按钮 | 同文件 `:396` / `:408` | 试听与上传共用父节点、试听为首个子节点且上传紧随；`.subactions` 非靠右、`.subaction` 无边框无底色无内衬 | 已覆盖 |

### 界面增强（`packages/dsh-ui-plus`）

| 需求 | 断言位置 | 覆盖点 | 结论 |
| --- | --- | --- | --- |
| 8.1 启用在前、徽章在后 | `tests/client/components/settings/ui-plus-fields.spec.ts:40`；`ui-plus-settings-card.spec.tsx:153`；`register-render.spec.ts:156` / `:163` | 字段声明序、配置卡首行开关次行下拉、整页标签序三处一致 | 已覆盖 |
| 8.2 关闭保留徽章、重开按原值 | `tests/client/components/settings/register.spec.ts:311` | 关闭保存后 `modelBadge` 仍为 `mainOnly`，重开保存后仍为 `mainOnly` | 已覆盖 |

## 形态读数与文案键（每包各一例）

| 包 | 形态读数 | 文案键 |
| --- | --- | --- |
| figma | `figma-mcp-settings-card.spec.tsx:542` 动作按钮是 `row.firstElementChild` | `figma-mcp-settings-card.spec.tsx:485` 说明文本逐字等于 `DICT_ZH[KEY.hintEnabled]`；`tests/client/i18n/locales.spec.ts:83` 锁 zh 字面量 |
| open-design | `settings-card.spec.tsx:180` 动作按钮是行首子节点 | `settings-card.spec.tsx:213` 结果句逐字取 `zh[KEY.testSuccessTitle]`；`tests/client/i18n/copy-audit.spec.ts:442` 取词键 45/45 全覆盖 |
| 声音提醒 | `settings.spec.tsx:403` 试听为首个子节点、上传为下一同级 | `settings.spec.tsx:340` 按钮名逐字取 `zh[KEY.preview]`；`:606` 字典键集覆盖 `Object.values(KEY)` |
| 界面增强 | `ui-plus-settings-card.spec.tsx:153` 首行开关、次行下拉 | `ui-plus-settings-card.spec.tsx:188` 说明位逐字等于字典值；`register-render.spec.ts:163` 标签序取 `zh[...Label]` |

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp test` | 0 | `Test Files 19 passed (19)` / `Tests 476 passed (476)` | `task-back/test-3.6-dsh-figma-mcp.log` |
| `pnpm -C packages/dsh-open-design-mcp test` | 0 | `Test Files 24 passed (24)` / `Tests 308 passed (308)` | `task-back/test-3.6-dsh-open-design-mcp.log` |
| `pnpm -C packages/dsh-session-notification test` | 0 | `Test Files 18 passed (18)` / `Tests 267 passed (267)` | `task-back/test-3.6-dsh-session-notification.log` |
| `pnpm -C packages/dsh-ui-plus test` | 0 | `Test Files 13 passed (13)` / `Tests 204 passed (204)` | `task-back/test-3.6-dsh-ui-plus.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（730 文件） | `task-back/oxfmt-check-3.6.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-3.6.log` |

## 需求与设计核对

- 需求 4.1–4.3：figma 卡说明位、提示块分档、状态行同行与说明档均有包级断言（见上表）。
- 需求 5.1–5.4：figma 与 open-design 的动作行形态、无标题、结果句落位与状态档均有包级断言；共享层 `action-row` / `settings-field-row` 的通用形态由 `dsh-plugin-shared` 用例锁定，包级只验接线。
- 需求 6.1–6.3：open-design 卡壳删除、无标题、段容器无内衬均有 DOM 与样式源两路断言。
- 需求 7.1–7.3：音量行与三条事件行的试听都断言取草稿音量，事件行动作同业行首与文字按钮样式均有断言。
- 需求 8.1–8.2：字段声明序、卡内行序、整页标签序三处一致；关闭保留与重开按原值生效有回归用例。
- 设计 `Testing Strategy`（包级单测与形态读数断言）、`Components and Interfaces → 包内` 四包条目、`Requirements Traceability` 4.1–8.2。
- locale 断言未做：design.md `Out of Boundary` 明确需求 12 延后，本票不做。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.6
- TASK_BRIEF: 复核 figma / open-design / 声音提醒 / 界面增强四包测试断言对需求 4.1–8.2 的覆盖（形态读数与文案键），缺则补、不重复造。
- FILES_CHANGED: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-3.6.md, .kiro/specs/20261214-config-page-design-alignment/task-back/test-3.6-dsh-figma-mcp.log, .kiro/specs/20261214-config-page-design-alignment/task-back/test-3.6-dsh-open-design-mcp.log, .kiro/specs/20261214-config-page-design-alignment/task-back/test-3.6-dsh-session-notification.log, .kiro/specs/20261214-config-page-design-alignment/task-back/test-3.6-dsh-ui-plus.log, .kiro/specs/20261214-config-page-design-alignment/task-back/oxfmt-check-3.6.log, .kiro/specs/20261214-config-page-design-alignment/task-back/gate-3.6.log
- REQUIREMENTS_CHECKED: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 8.1, 8.2
- DESIGN_CHECKED: Testing Strategy, Components and Interfaces → 包内（figma / open-design / 声音提醒配置段 / ui-plus）, Requirements Traceability 4.1–8.2, Out of Boundary（需求 12 延后）
- RED_PHASE_OUTPUT: not-applicable（复核未发现缺口，未新增/修改断言；四包断言由 3.1–3.4 交付且各带 RED 证据，本票不重复造）
- TESTS_RUN: figma RC=0 19 files / 476 tests；open-design RC=0 24 files / 308 tests；session-notification RC=0 18 files / 267 tests；ui-plus RC=0 13 files / 204 tests；oxfmt --check RC=0；check-repo RC=0
- CONCERNS:
- BLOCKER:
- BLOCKER_REMEDIATION:
- MISSING:
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-3.6.md, test-3.6-dsh-figma-mcp.log, test-3.6-dsh-open-design-mcp.log, test-3.6-dsh-session-notification.log, test-3.6-dsh-ui-plus.log, oxfmt-check-3.6.log, gate-3.6.log
