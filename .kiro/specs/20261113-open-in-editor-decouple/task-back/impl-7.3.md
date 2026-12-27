---
STATUS: DONE
TASK: 7.3
RC: 0（workspace-menu.spec 50/50 绿；lint / fmt 0；rows.tsx 与 mount.ts typecheck 0）
EVIDENCE: task-back/impl-7.3.md
---

## 变更摘要

- `src/client/components/workspace-menu/rows.tsx`：行来源改为**名册直出**——`visibleWorkspaceItems(editors, remembered)` 按 `EDITOR_ORDER` × 已装 × 位置替代产出，终端族在渲染期剔除；删除 `normalizeItems` / `parseItem` / `cmd:` 分支。图标改走本地 `EditorIcon`（删掉官方 `<img>` 与 `onError` 隐藏）。点击统一走 `editors-api.openEditor`。默认态：与会话头菜单同一记忆键 `dsh.open-in-editor.openInApp.lastApp`，命中且在可见列表内则 `data-default` + `aria-current` + title 补「默认」，否则取首个；`aria-label` 仍逐字等于行文案。删除已无用的 `messageOf`。
- `src/client/components/workspace-menu/mount.ts`：行装配改 `visibleWorkspaceItems(builtinEditors, readRememberedEditor())`，行 id 用 `ed:<id>` / `copy-path:`，透传 `isDefault`；探测面从已删的 `loadBuiltinEditors` 换成 `editors-api.listInstalledEditors`。
- `src/client/i18n/index.ts`：新增 `open.workspaceDefault`（zh「默认」/ en「Default」）；修正两处下线后失实的卡片描述（zh 不再提「自定义命令」，en 原描述同样改写）。
- `tests/client/components/menu/workspace-menu.spec.tsx`：整文件迁移——删悬空 import（`apps-api` / `run-api` / `resetBuiltinEditorsCache`）与已失效用例（`normalizeItems`、`cmd:` 行、官方 `<img>` 图标），行 id 改 `ed:`，行数按「已装且非终端族 + 1」独立计算，点击断言统一到 `openEditor`；补 7.2 的四种布尔组合注入门断言与默认态断言。

## 证据明细

- `tests/client/components/menu/workspace-menu.spec.tsx` 50/50 绿（迁移前整文件 0 test，因三处悬空 import 无法加载）。
- `pnpm -C packages/dsh-open-in-editor typecheck`：`rows.tsx` / `mount.ts` / `workspace-menu.spec.tsx` 零错误（全包 20 条余者全在 `open-in-app-menu.tsx` / `run-api.ts` / `open-in-app-menu.spec.tsx` / `service-face.spec.tsx` / `behaviors/index.spec.ts` / `smoke.spec.ts`）。
- `pnpm lint` RC=0、`pnpm fmt:check` RC=0。

## 遗留与承接

- `open-in-app-menu.tsx` 仍 import 已删的 `apps-api.ts` / `run-api.ts`，其 spec 与 `service-face.spec.tsx` 整文件 0 test → 任务 8。
- `tests/smoke.spec.ts`、`tests/behaviors/index.spec.ts` 的旧四键与旧命令族引用 → 10.1。
- `client-index.spec.ts` / `service.spec.ts` / `session-path.spec.ts` 因 `open-in-app-menu.tsx` 的悬空 import 连带 0 test → 任务 8 收口后自动恢复。
