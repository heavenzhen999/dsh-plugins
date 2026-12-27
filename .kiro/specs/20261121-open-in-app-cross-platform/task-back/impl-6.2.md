---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.md
---

## 变更摘要

- `src/client/components/menu/editors-api.ts`：`editorsCache` 写入条件 `result !== null` → `result !== null && result.length > 0`——**空表不写缓存，下次打开菜单重新探测**；并发 `editorsInFlight`（同一时刻只发一个请求）与 `signal` 语义未动；`resetEditorsApiCache` 仍清空 cache + in-flight。
- 同文件模块注释与 `listInstalledEditors` JSDoc 就地改口径（非空才缓存 / 空表不缓存），无新旧说法并存。
- `tests/client/components/menu/editors-api.spec.ts`：原「成功（含空表）才写缓存」用例拆为四条——全败空表重发、成功空表不缓存重发（RED 点）、非空结果不重发、卸载后刷新该行消失；文件头注释同步。
- 改动面仅此两文件（`git status` 确认），未碰 tasks.md / design.md / 名册 / 三处菜单断言。

## 证据明细

### RED（仅改测试，旧实现）

`CI=true npx vitest run tests/client/components/menu/editors-api.spec.ts --maxWorkers=1` = **1 failed / 21 passed**，失败点 =
「成功但空表 → 同样不写缓存，下一次调用重新发请求」：第二次调用直接命中被缓存的空表
（`expected [] to deeply equal [{id:'qoder',…}]`），`calls` 未增长。其余三条（全败重发、非空不重发、卸载后消失）
在旧实现下已绿，属守护断言，故本票唯一 RED 点即「空表被缓存」。

### GREEN（实现改动后）

同命令 = **22 passed（RC=0）**。

### 三条可观察完成逐条核实

1. **全败返回空表 → 下一次调用重新发请求（需求 4.2）**：`stubFetch([nonOk(500), 网络错])`，两次调用均得 `[]`，
   断言 `calls` 长度 = 2 ✓
2. **非空结果第二次调用不再发请求**：`okEditors([qoder])` 二次调用断言 `calls` 长度 = 1 ✓
   （并列：成功但空表 `okEditors([])` 后第二次取到 `[qoder]` 且 `calls` 长度 = 2，锁死「空表不写缓存」）
3. **卸载某编辑器后刷新 → 该行不再出现（需求 1.4）**：首探 `[qoder, cursor]` → `resetEditorsApiCache()`
   （模拟页面刷新清空模块级缓存）→ 再探 `[qoder]`，断言 id 列表 **不含 `cursor`**、`calls` 长度 = 2 ✓

### 包级回归与失败归属

`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` = **24 failed / 610 passed / 634 tests**。
基线（6.1 后）= 24 failed / 607 passed / 631 tests；差值 = 本票新增 3 条用例（19 → 22）全绿。
失败分布：`open-in-app-menu.spec.tsx` 8 / `service-face.spec.tsx` 7 / `workspace-menu.spec.tsx` 9
——与 `tasks.md:194` 记载的 6.1 后基线 8/7/9 完全一致，**无菜单面以外新红点**，全部归 6.3。

### typecheck / 格式门禁

- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=0**（保持）。
- `pnpm fmt:check` → **RC=0**（569 files）。

### 自审

无 TBD/TODO/FIXME、无桩；`resetEditorsApiCache` 仍清空 `editorsCache` 与 `editorsInFlight`（:103-106）；
并发单飞用例绿；未创建 git 提交；未越出 EditorsApi 边界。原始输出见 `task-back/impl-6.2.log`。
