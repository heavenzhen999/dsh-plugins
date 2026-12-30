---
STATUS: DONE
TASK: 3.1
RC: targeted=0 typecheck=0 lint=0 fmt=0 check:client=0 check:code=1(existing) full-package=1
EVIDENCE: task-back/impl-3.1.log, task-back/impl-3.1-red.log
---

# 任务 3.1 评审回执

评审对象：`_Boundary: EditorPreferencesTable_`、`_Requirements: 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_`、`_Depends: 1.1, 1.3, 1.5_`、`_UI: SC-1_`。改动集纯新增 3 个未跟踪文件（`git status --porcelain` 无非 `??` 条目、`git diff HEAD -- packages/dsh-open-in-editor` 为空，HEAD 仍为 `1a2c3bd`）：`src/client/components/settings/editor-preferences-table.tsx`（151 行）、`…/editor-preferences-table.module.css`（76 行）、`tests/client/components/settings/editor-preferences-table.spec.tsx`（267 行 / 13 例）。无暂存、无提交；`tasks.md` 的 3.1 行仍为 `- [ ]`（按流程由控制器置勾）。依赖 1.1/1.3/1.5 均已在基线：`resolveEditorPreferences`（`src/shared/editor-preferences.ts:19-45`）、`BuiltinEditorStatus`（`src/shared/protocol.ts:22-35`）、`EditorPreference`（`src/shared/types/config.ts`）、整块字典键（`src/client/i18n/index.ts:26-40`，本票零改动）。

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS（本票独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/settings/editor-preferences-table.spec.tsx --maxWorkers=1` → RC=0，`Test Files 1 passed (1)` / `Tests 13 passed (13)`；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0，仅 `$ tsc --noEmit`。全包 `test` 未由本次评审重跑，读落盘证据 `RC=1` / `Test Files 5 failed | 35 passed (40)` / `Tests 14 failed | 745 passed (759)`，14 条逐条核实为基线红点、构造上不可能由本票产生，见发现 5）
  - TBD/TODO grep: CLEAN（3 个文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 key / token / secret / 密码 / 私钥字面量；新增内容只有组件、样值与用例夹具）
  - Static checks: PASS（`pnpm exec oxfmt --check` 3 文件 RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 3 文件 RC=0、0 诊断；`pnpm check:client` RC=0（8 项通过）。`pnpm check:code` RC=1，唯一报错 `src/shared/types/config.ts: R-CODE-SHARED-TYPES-CONFIG-FILE`，该文件末次改动为 1.2 提交 `12dab5c`、本票零触碰，属既有红点。运行时敏感面抽查：`SettingsResetButton` / `KEY` / `appLabelKeyOf` / `resolveEditorPreferences` / `css` 均为值导入，`BuiltinEditorStatus` / `EditorId` / `EditorPreference` 走 `import type`，`ConfigPageTranslate` 用内联 `type` 修饰；无「type import 当值用」、无未解析全局、未新增运行时依赖）
  - Boundary: WITHIN（仅上述 3 个新文件；`settings-card.tsx`、`register.ts`、`fields.ts`、`editor-preferences-draft.ts`、`src/client/index.ts`、`src/shared/**`、`src/host/**`、`src/client/i18n/**`、`src/client/components/menu/**`、`packages/dsh-plugin-shared/**`、`docs/**`、`locale/**`、`README*`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（组件只读 `installed`/`value`/`status`/`disabled` 四个入参并产出 `EditorPreference[]` 交回调，无 scope / `mutate` / 写盘导入；探测状态来源、草稿分离、挂载期强制刷新都在 3.3 边界内，本票未越界替 3.3 决定；未把「菜单显隐/排序生效」这类下游语义塞进本组件，只在回调里交顺序与显隐）
  - RED phase: VERIFIED（`task-back/impl-3.1-red.log`：先落用例、实现文件未建时 `Error: Failed to resolve import "../../../../src/client/components/settings/editor-preferences-table.tsx"`，`Test Files 1 failed (1)` / `Tests no tests`，RC=1，`Start at 23:29:38` 早于源文件 mtime 23:30；随后目标用例 13/13 绿，RC=0）
- FINDINGS:
  1. （Suggestion，不阻断）恢复默认按钮在 `loading` / `error` 下被一并禁用：`resetDisabled = disabled || status !== 'ready' || value.length === 0`（`editor-preferences-table.tsx:53`）。design 的禁用口径只有「只读时所有控件禁用」（`design.md:496`），共享层既有口径是「草稿 == 默认 || disabled」（`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:437-442`）。后果：探测失败而 `value` 仍已知（例如旧偏好里存着已卸载的 id）时，用户无法在表格内清空偏好，只能等探测恢复。需求 3.8 / 3.9 的「其余配置项」指三个布尔开关，未要求表格复位可用，故不构成违约；建议 3.3 接线时确认该状态取舍（要么改成 `disabled || value.length === 0`，要么在 3.3 的 SC-1 实机核对里登记「错误态不复位」为有意行为）。
  2. （Suggestion，不阻断）组件级用例缺两个边界：① `installed` 不含某 id、而 `value` 含该 id（含名册外 id）时不渲染该行——现有首例只从 `installed` 侧裁剪（`editor-preferences-table.spec.tsx:96-102`），未安装项的过滤全压在 1.3 的解析器用例与 design 的「不变量：表格不显示未安装软件」上；② `installed = []` 且 `value` 非空时，「空态 + 复位仍可用」这一组合未被锁定（空态用例用的是空 `value`，:216-221）。两处都可加一例而不改实现。
  3. （FYI）`appLabelKeyOf` 是 settings 域首次引用 menu 域：`editor-preferences-table.tsx:13` 引 `../menu/app-labels.ts`，此前仅 `session-menu-contribution` / `workspace-menu-contribution` / `open-in-app-menu` 三个 menu 模块使用。design 的 `EditorPreferencesTable` Dependencies 未列此项（`design.md:499-502`），但 `design.md:51` 已把该助手列为包内既有能力；且它是纯函数、无环（menu 侧不 import settings 目录）、`BuiltinEditorStatus.name` 恒等于 `id`（`src/shared/protocol.ts:24-25`）故显示名只能走 locale 键——引用是正确解，不建议本票改动。若后续要收口层次，把它提到 client 公共层或回补 design 依赖表，走规格域而非本票。
  4. （FYI）两处无行为影响的冗余：`emit` 只是 `onChange` 的转发（`editor-preferences-table.tsx:60-62`），可直接调用；用例从同一模块 import 两次（`editor-preferences-table.spec.tsx:13-14` 的 `EditorId` 与 `BuiltinEditorStatus`），可合并为一行。oxlint / oxfmt 均通过，不阻断。
  5. （FYI）14 条全包红点的归属与计数核对：3.2 回执记载 746 用例 / 734 passed / 12 failed，本票新增 13 例全绿 → 759；4.2（`5eb5049`，晚于 3.2 的 `6c5e05d`）改了 `locale/zh.json` + `locale/en.json` 的描述串而 `tests/locale-meta.spec.ts:39,43` 的期望串未同步 → 恰增 2 条，得 745 passed / 14 failed，逐项吻合（`impl-3.1.log` 第 145-168 行的 diff 即描述串）。5 个红点文件 `client-index.spec.ts` ×1、`menu-service-integration.spec.tsx` ×7、`open-in-editor-fields.spec.ts` ×3、`settings-card.spec.tsx` ×1、`locale-meta.spec.ts` ×2 均不 import 本组件（`grep -rln 'editor-preferences-table' src tests` 只命中 3 个新文件），故本票在构造上不可能引入新红点。承接方：3.3（fields 3 + settings-card 1）、4.1（client-index 1 + menu 7）、4.3（locale-meta 2，任务边界为 `dsh-open-in-editor tests`）。
  6. （FYI）SC-1 与设计稿逐条对照：稿面度量表（`~/Workspaces/open-design-workspace/dsh-plugins/06-open-in-editor.html` 第 971-1000 行：字段标签 13/500、字段 12 0·内距 6、提示 12/行高 1.5、表格宽 100% + 单元格下 0.5px、13/表头 12、表头 6 8、单元格 8）与 `editor-preferences-table.module.css:7-76` 一一对应；稿面结构 `cfg-field.is-stack`（label + 恢复默认 + hint + table，第 180-230 行）与实现的 block / head / hint / table 同形，表头第三列 `cell-actions` 右对齐对应 `.actions`，行内按钮对应宿主 `Button` ghost+sm，未新增卡片壳层、页面级配置标题或保存按钮；文案全部取自包内 zh/en 字典（用例 13 严格取词，缺键即抛错）。
  7. （FYI）需求逐条落点：3.4 → 行集来自 `resolveEditorPreferences(installed.map(id), value)`（:48-51，用例 1）；3.5 → 行开关只改该行 `visible`（:64-66，用例 4）；3.6 → 上移/下移互换 + 首末行 `disabled` + `move()` 内 `target < 0 || target >= rows.length` 兜底（:68-78、:118-135，用例 3/5/6）；3.7 → 顺序取 `value`、`installed` 每次渲染重算（用例 2）；3.8 → `error` 只落一行 `colSpan=3` 文案、不渲染行控件（:39-43，用例 10）；3.9 → 空态文案（用例 11）；3.10 的表格侧只交付「复位只回调、不写盘」（:84、用例 7），落库由 3.2 桥与 3.3 接线承接。只读态另把块说明换成 `editorPreferencesReadOnly`（:86，用例 12），该键由 1.x 字典预置、ui-design 未明写此句，留给 3.3 / 4.3 的 SC-1 实机核对复核。
- REMEDIATION: 无（本票通过）。发现 1 的状态取舍、发现 2 的两条可选用例，建议写进 3.3 的派发说明一并处理；发现 3 的层次收口与 `design.md` 依赖表回补走规格域，不在本票代码边界。
- SUMMARY: 已安装软件表格按 design 契约原样实现（只渲染已安装行、偏好顺序、逐行显隐与上下移动、首末行边界、块级复位、四态与只读），变更只经 `onChange` / `onReset` 出向、无写盘，13 例行为用例可判别且 SC-1 结构/状态/文案齐备，边界未溢出、未引入新红点，可置勾。

## 证据明细

- 独立复跑命令与 RC：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/settings/editor-preferences-table.spec.tsx --maxWorkers=1` → RC=0（`Tests 13 passed (13)`，23:37:42）；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（仅 `$ tsc --noEmit`）；`pnpm exec oxfmt --check <3 文件>` → RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <3 文件>` → RC=0；`pnpm check:client` → RC=0（8 项）；`pnpm check:code` → RC=1（仅 `R-CODE-SHARED-TYPES-CONFIG-FILE`，文件属 1.2 的 `12dab5c`）。
- 证据新鲜度：3 个改动文件 mtime 23:30，`impl-3.1-red.log` / `impl-3.1.log` 23:33，本票复跑 23:37 之后 → 复跑证据产生于最后一次代码改动之后，有效；期间 `git status --porcelain` 非 `??` 条目为空，无人在证据后动过代码。
- 契约逐字核对：`EditorListStatus` 与 `EditorPreferencesTableProps`（:17-33）与 `design.md:507-518` 逐字一致（字段名、只读修饰、`t: ConfigPageTranslate`、两个回调、`installed: readonly BuiltinEditorStatus[]`）；design 的后置条件「行操作产出新的完整 `EditorPreference[]`，顺序即当前表格顺序」由 `toggle` / `move` 的 `rows.map(...)` 全量重建满足；不变量「不显示未安装软件」「不直接调用配置写入」分别由解析器过滤与文件内无写路径导入保证。
- 行为判别力核查：删掉首末行 `disabled` 条件 → 用例 3 红；把 `move` 的 `offset` 方向取反或漏互换 → 用例 5 或 6 红；`toggle` 改成只发单元素或用 `filter` 丢行 → 用例 4 的完整三元素断言红；`value` 顺序不参与排序 → 用例 2 红；状态文案与行控件并存 → 用例 9/10 的 `queryAllByRole('switch')` 长度 0 断言红。无「只搭架子」的断言。
- 与共享先例对照：块布局（`gap: 6px` / `padding: 12px 0`）与 `settings-field-row.module.css:28-29` 同值；复位按钮复用共享 `SettingsResetButton`（`settings-reset-button.tsx:21`，ghost+sm+`type=button`），组件不自绘按钮；宿主导入面只有 `Switch` / `Button`（`@deepseek-ai/dsh-client-ui-primitives`），与 design 的 P0 依赖一致。
- 未做/留待后续：未接 `SettingsCard`、未跑 `pnpm check:all`（5.1 的统一证据）、未做 4.4 运行时冒烟——均属任务图既定切分，非本票缺口。
