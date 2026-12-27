---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- `src/shared/editor-catalog.ts`：名册恢复官方 34 项顺序（`cursor` 在 `vscode` 前、含 `terminal`）并末位追加 `qoder`（35 项）；新增 `fixed` 定位器形态与仅 darwin 声明的 `terminal` 规格（`/System/Applications/Utilities/Terminal.app`）；分组元数据与旧可见行逻辑保留，`terminal` 沿用 `terminal` 分组标记。
- `src/host/behaviors/locator.ts`：`attempt` 增加 `fixed` 分支直接产出 `bundle` 命中（不查文件系统），`labelOf` 返回固定包路径；复用既有 macOS `open -a <bundle> {args}` 启动形态与 `app-bundle` 图标来源。
- `src/client/menu/icon-paths.ts`：新增 `terminal` 专属线稿（`TERMINAL_BOX` + 提示符路径，与通用兜底不同形）；`src/client/i18n/index.ts` 新增 `app.terminal`（zh `终端` / en `Terminal`）；`app-labels` 由名册派生 35 项标签键。
- 测试同步 35 项名册/顺序、`terminal` 线稿与标签、固定定位器/启动形态、非 darwin 排除；并修正受官方顺序影响（`cursor` 在 `vscode` 前、`terminal` 回归）的旧分组去重用例预期，旧去重行为本身保留。
- 未改 `tasks.md`，未提交；未提前实施 2.2/3.x/4.x/5.x/6.1。遗留：`src/shared/protocol.ts` 注释仍写“名册全量 34 项”，不在本任务边界，留给 3.1。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`Test Files 10 failed | 24 passed (34)`，`Tests 37 failed | 560 passed (597)`；关键失败行含「名册恒为 35 项且冻结」「cursor 位于 vscode 之前，且包含泛化 terminal」「名册顺序 ≡ 官方 34 项顺序 + 末位 qoder」「darwin：不查文件系统直接命中固定应用包」「名册 35 项每项都能取到兜底线稿」「L1f: app.* 共 35 项」等（日志 L1–L1892）。
- GREEN 中间验证：实现后首轮 RC=1（5 文件 12 失败，全部为旧分组去重对 `cursor`/`vscode` 胜者的硬编码预期及 `EDITOR_SPECS` 规格表顺序未随名册重排）；修正规格表顺序与旧测试预期后转绿（日志 `### GREEN-2`，RC=0）。
- 最终验证（日志 L2993–L3048，`### FINAL-2`）：
  - `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 34 passed (34)`，`Tests 597 passed (597)`，失败 0。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `node scripts/check-repo.mjs` → RC=0，`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 日志 `task-back/impl-2.1.log` 保留全部命令 RC 行；早期 `### FINAL` 段 typecheck RC=2 为测试行 `EDITOR_ORDER.indexOf(string)` 的 TS 类型错误（日志 L2985–L2989），已改用 `readonly string[]` 宽度变量并重跑 FINAL-2 全绿。
- 格式收口（日志 `### FMT-FIX` 段，L3049 起）：`pnpm exec oxfmt packages/dsh-open-in-editor/tests/client/menu/open-in-app-menu.spec.tsx` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor/tests/client/menu/open-in-app-menu.spec.tsx` → RC=0；随后 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0（34 文件 / 597 用例全过）；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。仅格式化，无语义改动。
- 测试路径：`tests/shared/editor-catalog.spec.ts`、`tests/host/behaviors/locator.spec.ts`、`tests/host/behaviors/editors-core.spec.ts`、`tests/client/menu/icon.spec.tsx`、`tests/client/menu/app-labels.spec.ts`、`tests/client/i18n/locales.spec.ts`、`tests/shared/protocol.spec.ts`、`tests/client/menu/editors-api.spec.ts`、`tests/host/routes/editors.spec.ts`、`tests/client/menu/visible-editors.spec.ts`、`tests/client/menu/open-in-app-menu.spec.tsx`、`tests/client/menu/service-face.spec.tsx`、`tests/client/menu/workspace-menu-contribution.spec.ts`。
