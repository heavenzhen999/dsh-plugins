---
STATUS: DONE
TASK: 12.7
RC: 0
EVIDENCE: task-back/impl-12.7.md
---

## 变更摘要
- `tests/client/components/menu/open-in-app-menu.spec.tsx`：新增「与另两处菜单同形」用例——行 id 序列 == `resolveVisibleEditors` 输出、图像地址 == `shared.visible.map(iconUrl)`、默认态 == `shared.current`、全部 `<img>` 同本包图标前缀且 `alt=""`。
- `tests/client/components/menu/workspace-menu.spec.tsx`：新增同形用例——注入行 id / `aria-label` / 默认标记（`data-default` 恰好一行）逐项 == 共用计算点输出。
- `tests/client/components/menu/service-face.spec.tsx`：就地强化 9.1 的跨面用例——行集合与默认态改由 `shared` 派生，新增「图像地址 == `shared.visible.map(iconUrl)` + 同前缀」断言（会话头 vs 服务面逐项相等）。
- 新增 `task-back/icons-manual.md`：五代表行真图标抽验表（3 行真图标、2 行缺项及原因）。

## 证据明细
- 三处同源核实：`menu/open-in-app-menu.tsx:370`、`workspace-menu/rows.tsx:186`、`client/index.ts` 服务面均调 `resolveVisibleEditors`；图标三处均走 `EditorIcon`（`icon.tsx:53`）→ `iconUrl`。无「各自算一份」，本票无 BLOCKED 缺口。
- 测试：`pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`Test Files 27 passed (27)`，`Tests 488 passed (488)`，失败 0 条；日志 `/tmp/t-12.7.log`。
- 类型与格式：包内 `tsc --noEmit` `RC=0`（0 条 error TS）；`oxfmt --check` 三文件 `RC=0`。
- 真图标 PNG（`/tmp/icons-check/`）：`vscode.png` 7910 B、`finder.png` 12418 B、`terminal.png` 6460 B，均 128×128 RGBA；`read_image` 看到应用自身图标。Xcode（`Xcode.app` 已装但 `xcode-select -p` = CommandLineTools）、Qoder（未装）两行不出现，`load` 回 `null`，如实记缺项。
