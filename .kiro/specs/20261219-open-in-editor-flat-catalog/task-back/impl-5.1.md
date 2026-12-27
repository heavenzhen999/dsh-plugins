---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要

- `src/client/menu/open-in-app-menu.tsx`：直接消费最终列表全部条目（服务端顺序与 `default` 标记原样），默认项取 `default:true` 条目，缺省默认时主按钮禁用且下拉可用；菜单行与主按钮传条目内联 `icon`；打开成功用 `openEditor` 返回列表刷新 `installed` 并关菜单，失败保持菜单/错误且不改状态；删除本地记忆读写、分组/去重结算、`editorRows` props 与设置 scope 订阅，`createOpenInEditorMenuFace(locale)` 只持 locale。
- `src/client/index.ts`：服务出口改传 `ctx.locale`；头部槽仅由 `readShowMenuItems` 控制、工作区整块贡献仅由 `readWorkspaceMenuConfig(scope).enabled` 控制，且各自只在对应开关值变化时摘挂（不再因无关设置变化重挂）；设置卡仍在早退前注册。
- `tests/client/menu/open-in-app-menu.spec.tsx`：改写为服务端列表原样呈现、默认标记选择/缺省禁用、内联图标与失败回落、成功刷新默认/失败不改、无本地存储访问、无分组去重等用例。
- `tests/client/menu/service-face.spec.tsx`：同步全量条目/默认/内联图标/成功与失败/无本地记忆/无编辑器行开关/四 props 结构兼容/工厂单参数；移除旧可见行与记忆夹具。
- `tests/client/client-index.spec.ts`：同步两开关独立（互不摘除对方菜单、不重挂对方贡献）、整块工作区贡献随开关出现/消失、设置卡在双开关关闭时仍注册且可恢复。
- 边界：未改 `workspace-menu-contribution.ts`、`visible-editors.ts`、旧分组元数据、旧图标路由/`iconUrl`、服务端路由/存储/配置 schema/文档/`tasks.md`；未提交。

## 证据明细

- RED（实现前）：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/open-in-app-menu.spec.tsx tests/client/menu/service-face.spec.tsx tests/client/client-index.spec.ts --maxWorkers=1` → RC=1，`Test Files 3 failed (3)`，`Tests 26 failed | 53 passed (79)`；关键失败含按名册重排/组去重导致行集合不符、忽略 `default` 标记、仍用 `iconUrl`、仍读写 `localStorage`、`createOpenInEditorMenuFace.length` 非 1、无关设置变化重挂工作区贡献、两开关未独立（日志 `task-back/impl-5.1.log` 第 1–95 行起）。
- GREEN（实现后最小集）：同命令 → RC=0，`Test Files 3 passed (3)`，`Tests 79 passed (79)`。
- FORMAT：`pnpm exec oxfmt <改动 5 文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（日志 `FMT_RC=0` / `CHECK_RC=0`）。
- FULL-TEST：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 36 passed (36)`，`Tests 666 passed (666)`（日志 `TEST_RC=0`）。
- TYPECHECK：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（日志 `TYPECHECK_RC=0`）。
- CHECK-REPO：`node scripts/check-repo.mjs` → RC=0（日志 `CHECK_REPO_RC=0`）。
- 测试路径：`packages/dsh-open-in-editor/tests/client/menu/open-in-app-menu.spec.tsx`、`packages/dsh-open-in-editor/tests/client/menu/service-face.spec.tsx`、`packages/dsh-open-in-editor/tests/client/client-index.spec.ts`；完整日志 `task-back/impl-5.1.log`。
