---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.log
---

## 变更摘要

- 删除独立图标路由 `src/host/routes/icons.ts`、其注册项与共享常量 `OPEN_IN_EDITOR_API.icons`；路由清单只剩 `editors → openEditor` 两条（均 `exact`），并更新 `route-error.ts` 路由守卫/缓存注释。
- 删除 `EditorCatalog` 的分组类型 `EditorGroup`、字段 `EditorSpec.group`、全部 `group:` 项、查询 `groupOf` 与终端族导出 `TERMINAL_FAMILY`；移除 `app-labels` 对终端族的重导出。
- 删除旧可见行/本地记忆模块 `src/client/menu/visible-editors.ts` 与其测试；`editors-api` 删除 `iconUrl` 并更新为两条路由的数据面。
- 清理测试中旧端点字面量、旧路由断言、旧本地记忆键、分组/终端族断言与旧可见行测试；新增“名册无分组元数据/仅导出名册读面”的新口径断言。
- 按 `R-PKG-33` 依赖清单门禁同步 `packages/dsh-plugin-shared/README.md` 中 `writeBytes` 使用方与 `writeEmpty` 源文件清单（移除已删除的 `icons.ts` 路径）；未改动包 README/README.en/包描述/docs/limits/内部契约与版本。

## 证据明细

- RED（实现前）：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/shared/protocol.spec.ts tests/shared/editor-catalog.spec.ts tests/client/menu/app-labels.spec.ts tests/client/menu/editors-api.spec.ts tests/host/routes/index.spec.ts --maxWorkers=1` → RC=1，4 failed / 96 passed（协议仍三键、路由仍三条、`EditorCatalog` 仍有分组/终端族导出）。日志：`task-back/impl-6.1-red.log`。
- 删除文件：`packages/dsh-open-in-editor/src/host/routes/icons.ts`、`packages/dsh-open-in-editor/tests/host/routes/icons.spec.ts`、`packages/dsh-open-in-editor/src/client/menu/visible-editors.ts`、`packages/dsh-open-in-editor/tests/client/menu/visible-editors.spec.ts`。
- 格式化：`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0；`pnpm exec oxfmt --check packages/dsh-plugin-shared/README.md` → RC=0（改动文件已先执行 `pnpm exec oxfmt`）。
- 包测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，Test Files 35 passed，Tests 620 passed（0 failed）。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 仓库检查：`node scripts/check-repo.mjs` → RC=0（扫描 22 段 / 9 包通过）。
- 残留扫描 1（旧图标端点/路由）：`! rg -n 'OPEN_IN_EDITOR_API\.icons|/api/dsh-open-in-editor/icon|makeIconsRoute|routes/icons|iconUrl' packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=0（0 命中）。
- 残留扫描 2（旧可见行/本地记忆）：`! rg -n 'visible-editors|REMEMBERED_APP_KEY|resolveVisibleEditors|writeRememberedApp|readRememberedApp|openInApp\.lastApp' packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=0（0 命中）。
- 残留扫描 3（分组元数据/终端族）：`! rg -n 'EditorGroup|groupOf|TERMINAL_FAMILY|group: '\''(editor|terminal)'\''|readonly group\?:' packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=0（0 命中）。
- 说明：仓库根无独立 `tests/` 目录（`test -d tests` 返回无），上述扫描覆盖包内源码与测试；README/docs 属 7.1 未扫描修订。
- 完整日志：`task-back/impl-6.1.log`（含各命令 RC 行）；关键测试路径：`packages/dsh-open-in-editor/tests/host/routes/index.spec.ts`、`tests/shared/editor-catalog.spec.ts`、`tests/shared/protocol.spec.ts`、`tests/client/menu/app-labels.spec.ts`、`tests/client/menu/editors-api.spec.ts`。
