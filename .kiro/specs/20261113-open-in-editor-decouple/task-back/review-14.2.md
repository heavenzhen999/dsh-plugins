---
STATUS: APPROVED
TASK: 14.2
RC: 0
EVIDENCE: task-back/review-14.2.md（本文件）｜命令输出 /tmp/r142-test.log、/tmp/r142-tsc.log
---

## 变更摘要

- 边界：`git status` 只有三份 spec（`open-in-app-menu` / `service-face` / `workspace-menu`）改动，生产代码零改动；`OpenInAppMenu` / `WorkspaceMenuRows` / `service.ts` 未触发 BLOCKED 条件。
- 需求 1.8 反转成立：`it.each(TERMINAL_FAMILY)` 由「逐个 `queryByText` 为空」改为「逐个 `getByText` 命中 + 泛化行 `queryByText` 为空」，期望行按 `EDITOR_ORDER` 名册序推出，不是数量弱断言。
- 需求 1.9 新增覆盖：`open-in-app-menu.spec.tsx:343-349`「已装 terminal 且终端族无成员 → 该行保留」，DOM 级硬编码期望 `[cursor, terminal]`。
- 判据去复刻：`open-in-app-menu`、`service-face` 的 `rosterTexts` 改读共用结算 `visibleEditorIds`；`service-face` 删掉 `EDITOR_ORDER` / `TERMINAL_FAMILY` 导入与整族过滤。
- 无「整族剔除」残留：全包 `rg '!TERMINAL_FAMILY.includes'` 零命中；`TERMINAL_FAMILY` 仅剩 `it.each` 遍历、`visibleEditorIds` 判据本体、`workspace-menu:147` 的新条件剔除计数。
- 全包 RC=0（28 files / 504 passed）、typecheck RC=0，与实现者自报一致；RED 证据经日志核实（baseline `15 failed | 107 passed (122)`）。
- 非阻塞项三条（见证据明细 §S）：`workspace-menu` 的 `rowsFor` 条件剔除分支在现有夹具下从不执行；其数字分支已成死代码；`rosterTexts` 改直读后该两处断言对判据本身不再有守护力。

## 证据明细

### M 机械检查

| 项 | 结果 |
|---|---|
| 全包测试 | `pnpm -C packages/dsh-open-in-editor test` RC=0，`Test Files 28 passed (28)` / `Tests 504 passed (504)`（14.1 收口为 15 failed / 488 passed，回绿） |
| typecheck | `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（`tsc --noEmit` 无输出） |
| 占位标记 | 三份 spec `rg 'TBD\|TODO\|FIXME\|HACK\|XXX'` 零命中 |
| 密钥 | 三份 spec `rg 'sk-\|api[_-]?key'` 零命中 |
| 边界 | `WITHIN`：diff 仅 `open-in-app-menu.spec.tsx`(+50/-13)、`service-face.spec.tsx`(+25/-13)、`workspace-menu.spec.tsx`(+12/-7)；未跟踪项只有 `task-back/impl-14.2.md` 回执 |
| RED | `VERIFIED`：`task-back/impl-14.2.log:1692` = `Tests 15 failed \| 107 passed (122)`，与「旧期望 vs 14.1 实现」的 RED 语义一致（不是为凑绿反推） |

### R 需求 / 设计一致性

- 需求 1.8（`requirements.md:28`）：三处 DOM 级断言均按「终端族成员单独成行、不显示通用「终端」行」重算：`open-in-app-menu.spec.tsx:317-329`（`[cursor, ghostty, iterm]`）、`:331-342`（逐成员）、`service-face.spec.tsx:596-600`（`EXPECTED` 补 `ghostty`）、`workspace-menu.spec.tsx:1454`（`shared.visible` 补 `ghostty`）。
- 需求 1.9（`requirements.md:29`）：`open-in-app-menu.spec.tsx:343-349` 覆盖「终端族无成员 → 泛化行保留」。
- 需求 7.1 / 7.2（`requirements.md:96-97`）：三处「同形」用例的期望集合一致为 `cursor / qoder / zed / ghostty`（`service-face:598`、`workspace-menu:1454`），默认态仍取 `zed` / `qoder`，同源断言未被破坏。
- 设计 `AppRoster`（`design.md:565-570`）：判据唯一持有者为 `visibleEditorIds`，且「不得复制到渲染层或各菜单」——测试面复制判据不在该禁令范围，且任务 14.2 `tasks.md:300` 明文允许「改为新的条件剔除口径或直接读共用结算」。设计 `OpenInAppMenu` / `WorkspaceMenuRows`（`design.md:636-665`）仍只读共用结算，与 diff 无生产改动一致。
- 边界审计：无跨边界隐藏依赖；本票未被做成集成任务（真实探测类工作留给 14.4/14.5）。

### S 非阻塞发现

1. `workspace-menu.spec.tsx:145-150` 的 `rowsFor` 条件剔除分支在现有夹具下**从不执行**：该文件唯一的终端族成员 `ghostty`（`:1447` `INSTALLED`）没有进入任何 `rowsFor` 参数，且全文件没有任何夹具含泛化 `terminal` 行，故 `terminalClaimed && editor.id === TERMINAL_ROW_ID` 恒为假，`rowsFor` 退化为 `editors.length + 1`。影响有限：让位行为本身由 `visible-editors.spec.ts`（逐成员硬编码）与 `open-in-app-menu.spec.tsx:343` 守护，工作区面的 ghostty 行由 `:1454` + `:1461` 硬编码锚定。建议后续把该副本改为 `shared.visible.length + 1`（去掉第二份判据），或补一条同时含 `terminal` 与终端族成员的夹具。
2. `rowsFor` 的数字分支（`workspace-menu.spec.tsx:145`）在新口径下语义已偏（无条件 `editors + 1`，会把泛化行计入），且 `rg 'rowsFor\([0-9]'` 零调用——既死又与口径不符，注释「调用方已确认这些项都不是终端族」也已过期。属既有代码，本票未引入。
3. `rosterTexts` 改直读共用结算后，`open-in-app-menu.spec.tsx:186`、`:195` 与 `service-face.spec.tsx:424` 变成「DOM ↔ 同一结算函数」的自我比对，若判据本身错这两处不会红。任务口径允许，且判据级、需求级硬编码断言仍在（`open-in-app-menu.spec.tsx:317-349`、`service-face.spec.tsx:423`、`workspace-menu.spec.tsx:1454`），故不构成覆盖缺口，仅记录守护力下降。
4. `open-in-app-menu.spec.tsx:119` 的 `installedOf(id) as BuiltinEditorStatus`：`installedOf` 入参是 `string`，而 `BuiltinEditorStatus.id` 是联合类型 `EditorId`（`src/shared/protocol.ts:41-43`），强转把「名册外 id」这一非法值也放行。建议把入参收窄为 `BuiltinEditorStatus['id']` 并删掉 cast。
