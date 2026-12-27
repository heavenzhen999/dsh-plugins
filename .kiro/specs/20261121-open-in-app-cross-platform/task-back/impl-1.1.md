---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要（第 2 轮整改，仅本条在边界内）

- **`tests/shared/editor-catalog.spec.ts:14`**：`具体到 35 项的分平台链属 1.2 / 1.3 / 1.4` → `具体到 34 项的分平台链…`。`grep -c '35 项'` 该文件 = **0**。
- **顺带自查 `:5` 的「其余 33 项保持原序」**：删掉 `terminal` 后该计数已不成立（原序里 `terminal` 在 33 项之内）。改为准确表述并说明算法来源：
  > 除这两项与末位的 `qoder` 之外，其余 **31** 项保持原序（名册 34 项 = 33 项官方在册项 + `qoder`；泛化「终端」行已退役，故不再沿用退役前的「其余 33 项」计数）。
  与 `:155` 的断言标题「其余 31 项保持原序」逐字一致，注释与断言不再两套计数。
- 本轮只改注释，**零行为改动**：`EDITOR_ORDER` / `EDITOR_SPECS` / 断言 / 其他文件均未触碰。
- 格式门：`oxfmt --check` 该文件 RC=0。

## 证据明细

- **GREEN（名册）**：`impl-1.1.log` —— `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1`，`Test Files 1 passed (1)` / `Tests 25 passed (25)`，RC=0。
- **全包**：`impl-1.1.full.log` —— `Test Files 14 failed | 14 passed (28)` / `Tests 67 failed | 444 passed (511)`，RC=1。与上一轮**完全一致**（未新增红、未减少红），证明本轮注释改动无副作用。
- **`tests/shared/**` 面**：仅 `protocol.spec.ts` 1 例红（`EditorId 值域 = 名册全量 id（35 项…）`），其 `_Boundary_` 归 1.5 / 6.1 承接；`editor-catalog.spec.ts` 全绿。
- **口径一致性复核**：该文件现存基数表述为 `:6` 31 项、`:16` 34 项、`:32` 官方副本 34 项（含已退役行，仅用于保序）、`:72` 预期顺序 34 项、`:137` 名册 34 项、`:155` 断言 31 项 —— 六处互不矛盾。

## 需上报的事项

- 上一轮 CONCERNS 第 3 条（`locales.spec.ts` / `protocol.spec.ts` / `editors-api.spec.ts` 是否落在 6.1 / 6.3 边界内）仍待控制器确认，本轮未动这些文件。
- 源码 7 处「35 项」注释与 `app-labels.ts` 的 `TERMINAL_ROW_ID` 再导出按控制器指示**保持原样**，归 6.1。
