---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- `src/client/menu/editor-icon.tsx`：`EditorIconProps` 新增可选 `icon?: string | null`，移除 `iconUrl` import；非空 `icon` 渲染 `<img src={icon}>`，缺失/空串或加载失败回落 `iconOf(id)` 随包线稿（未知名回通用兜底）；失败态按 `id + icon` 记忆，二者变化即重试图像；保留 16×16 viewBox、`size`/`className` 与 img 属性。
- `src/client/menu/editor-menu-icon.tsx`：`EditorMenuIconProps` 新增 `icon?: string | null` 并透传 `EditorIcon`；默认变体继续叠加宿主对勾图标，普通/默认均不再拼装独立图标地址。
- `src/client/menu/context-menu-register.ts`：槽组件接收宿主注入的 `icon?: ContextMenuIcon`，把 `icon?.src` 传给 `EditorMenuIcon`；普通/默认 key 仍由 `editorMenuIconKey` 生成并覆盖全名册（含 `terminal`），`CopyPathMenuIcon` 不变。
- 测试同步：`icon.spec.tsx`、`context-menu-icons.spec.tsx`、`context-menu-register.spec.ts` 覆盖 data URI 优先、缺失/失败线稿兜底（含 `terminal`/未知 id）、默认对勾、槽组件 `src` 传递、全名册 key 与无独立图标请求。
- 边界：未改 `tasks.md`、未提交；未改 `editors-api.ts`（`iconUrl` 保留）、菜单消费方、配置、路由或文档。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/icon.spec.tsx tests/client/menu/context-menu-icons.spec.tsx tests/client/menu/context-menu-register.spec.ts --maxWorkers=1` → RC=1，`Test Files 3 failed (3)`，`Tests 18 failed | 16 passed (34)`；关键失败行含「名册每项传入 data URI 时渲染 img，src 即传入值」「icon 缺失（未传 / null / 空串）直接渲染随包线稿」「槽组件把宿主注入的 icon.src 传给菜单图标组件」「未注入 icon 或 src 缺失/空串时回落随包线稿」（日志 L1–L371）。
- GREEN（同一最小集，实现后）：RC=0，`Test Files 3 passed (3)`，`Tests 34 passed (34)`（日志 `### GREEN`，L373–L391）。
- FORMAT：`pnpm exec oxfmt <6 个改动文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（日志 L393–L402）。
- FULL-TEST：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`Test Files 2 failed | 34 passed (36)`，`Tests 3 failed | 664 passed (667)`；3 项失败均为消费方旧 `iconUrl` 地址断言（`open-in-app-menu.spec.tsx` 2 例、`service-face.spec.tsx` 1 例），按边界留待 5.1 消费方改造时更新（日志 `### FULL-TEST`，L404–L603）。
- TYPECHECK：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（日志 L605–L607）。
- CHECK-REPO：`node scripts/check-repo.mjs` → RC=0，`check:repo通过`（日志 L609–L611）。
- 测试路径：`packages/dsh-open-in-editor/tests/client/menu/icon.spec.tsx`、`tests/client/menu/context-menu-icons.spec.tsx`、`tests/client/menu/context-menu-register.spec.ts`；完整日志 `task-back/impl-4.1.log`。
