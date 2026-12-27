---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.log
---

## 变更摘要

- `tests/host/routes/open-editor.spec.ts`：伪造运行时 `detect` 夹具类型由 `BuiltinEditorStatus[]`（列表载荷五字段类型）改回宿主内部 `ResolvedEditor[]`，移除不再使用的 `BuiltinEditorStatus` 类型导入。
- `tests/host/routes/editors.spec.ts`：`dynamicEmpty()` 返回类型改为 `DetectedEditor[]`，与 `makeDeps` 探测夹具及新列表条目载荷口径一致。
- `tests/client/client-index.spec.ts`：服务出口面过时说明由「带文案/自定义条目」更新为「带 locale 文案坐席」。
- `tests/host/behaviors/config.spec.ts`：旧配置兼容用例标题去掉过时「旧两键」与错引「需求 5.4」，改为 `schemastery` 非 strict 解析语义说明；`src/host/behaviors/config.ts` schema 注释不再出现旧第三配置项字段名（该字段仅保留在验证忽略语义的反向测试中）。
- 未改产品行为、文档（README/locale/package.json 描述）、版本与 `tasks.md`；未提交；旧本地记忆/旧图标路由/分组元数据/旧可见行模块与 34 项整册口径扫描无残留。

## 证据明细

- 日志：`task-back/impl-6.2.log`（220 行，含各命令完整输出与所需命令 RC 行）。
- 格式化：`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0；改动文件先经 `pnpm exec oxfmt <5 个改动文件>` → RC=0。
- 包级测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 35 passed (35)`、`Tests 620 passed (620)`，失败 0。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 构建：`pnpm -C packages/dsh-open-in-editor build` → RC=0（ESM 宿主与 CJS client 均构建完成）。
- 仓库检查：`node scripts/check-repo.mjs` → RC=0，`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 残留扫描（完整命令与命中明细见日志 L112–L204；`rg` 无命中返回 RC=1，按 0 命中记录）：
  - 旧本地记忆键/旧可见行模块（`REMEMBERED_APP_KEY|readRememberedApp|writeRememberedApp|openInApp\.lastApp|dsh\.open-in-editor\.openInApp|lastApp|visible-editors|resolveVisibleEditors|visibleEditorIds`）→ HITS=0；旧文件 `src/client/menu/visible-editors.ts` 与 `tests/client/menu/visible-editors.spec.ts` 均 ABSENT。
  - 旧独立图标路由/地址拼装（`OPEN_IN_EDITOR_API\.icons|iconUrl|makeIconsRoute|routes/icons|/api/dsh-open-in-editor/icon/|/dsh-open-in-editor/icon|/icon/`）→ HITS=0；`src/host/routes/icons.ts` 与 `tests/host/routes/icons.spec.ts` 均 ABSENT。
  - 旧分组元数据/分组查询/终端族（`EditorGroup|groupOf|TERMINAL_FAMILY|TERMINAL_GROUP|resolveVisibleEditors|readonly group\??:|\bgroup\s*:\s*['\"]`）→ HITS=0。
  - 旧配置字段 `showWorkspaceEditorRows`：`src` → HITS=0；`src` + `tests` → HITS=19，全部为验证「已移除/残留旧键被忽略/旧文案键已删」的反向断言与旧键夹具（`tests/client/i18n/locales.spec.ts`、`tests/client/menu/register.spec.ts`、`tests/client/menu/service-face.spec.tsx`、`tests/client/client-index.spec.ts`、`tests/client/settings/open-in-editor-fields.spec.ts`、`tests/host/behaviors/config.spec.ts`），符合需求 4.1 / 4.2，无旧 schema/逻辑使用。
  - 旧本地存储键读写：`localStorage\.(getItem|setItem)` → HITS=0；`localStorage` 全部 5 处均为测试 `beforeEach` 的 `clear()` 隔离调用（非旧键读取）。
  - 旧 34 项整册断言（`toHaveLength\(34\)|toBe\(34\)|34 项名册|名册.*34 项|roster.*34`）→ HITS=7，均为「官方 34 项前缀 + 末位 qoder」（35 项）口径的顺序/长度说明与断言（`tests/client/menu/app-labels.spec.ts`、`tests/shared/editor-catalog.spec.ts`、`src/shared/editor-catalog.ts` 注释），无旧 34 项整册预期。
  - 旧探测夹具列表类型（`detect` / `dynamicEmpty` 使用 `BuiltinEditorStatus[]`）→ HITS=0。
  - 旧图标端点/locale 描述（`图标端点|icon endpoint|注入编辑器行|editor rows|Inject editor rows`）→ HITS=5，仅 `package.json` 展示描述、`locale/{zh,en}.json` 元数据描述与 `tests/locale-meta.spec.ts` 的逐字断言，属任务 7.1 文档/展示描述收口范围，本任务保留未动。
  - 真实用户配置目录访问扫描（`DSH_HOME|\.dsh/|Application Support|~/\.config|\.config/`）→ HITS=0；测试夹具仅使用 `os.tmpdir()` + `mkdtemp(Sync)`（HITS=10 处）与内存存储领域夹具，未读取真实 profile/配置目录。
- 改动文件：`packages/dsh-open-in-editor/src/host/behaviors/config.ts`、`packages/dsh-open-in-editor/tests/client/client-index.spec.ts`、`packages/dsh-open-in-editor/tests/host/behaviors/config.spec.ts`、`packages/dsh-open-in-editor/tests/host/routes/editors.spec.ts`、`packages/dsh-open-in-editor/tests/host/routes/open-editor.spec.ts`。
