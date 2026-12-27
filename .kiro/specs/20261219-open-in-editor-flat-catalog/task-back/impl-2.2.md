---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

- `src/shared/config.ts`、`src/host/behaviors/config.ts`：值面/默认值/schema 收缩为 `showMenuItems`、`showWorkspaceMenu` 两键（默认均 `true`），删除 `showWorkspaceEditorRows`；非 strict 解析忽略旧键残留。
- `src/client/settings/open-in-editor-fields.ts`、`open-in-editor-settings-card.tsx`、`settings/register.ts`：字段表减为两项，移除第三行、联动禁用/草稿判定/原因翻译与 `fmt` 依赖，保留只读/保存中禁用与恢复默认/非法值行为。
- `src/client/menu/register.ts`：`WorkspaceMenuSettingsView` 仅 `showWorkspaceMenu`，`WorkspaceMenuConfig` 仅 `{ enabled }`，`readWorkspaceMenuConfig` 只读工作区开关；旧第三键不影响返回面。
- `src/client/index.ts`：工作区贡献挂载仅按 `config.enabled`；`open-in-app-menu.tsx` 仅作最小同步（移除对 `editorRows` 读取面的依赖，编辑器行恒显示；内部开关与设置订阅清理留待 5.1）。
- `src/client/i18n/index.ts`：删除 `showWorkspaceEditorRows*` 三键及中英文案，更新 `description` / `showWorkspaceMenuDescription` 为新语义，zh/en 键集对称。
- 测试同步：字段表/设置卡/配置 schema 与旧键忽略/读取面/中英文对称性；并同步受删除键影响的 `client-index`、`service-face` 过时第三键断言与 `host/behaviors/index` 配置夹具。
- 未改 `tasks.md`、包展示描述（`locale/*.json`、README、package description）、外部文档或 5.x/6.x 菜单改造内容；未提交。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`Test Files 7 failed | 27 passed (34)`，`Tests 23 failed | 576 passed (599)`；关键失败：`readWorkspaceMenuConfig` 返回多余 `editorRows`（`{ enabled: true, editorRows: true }` 对 `{ enabled: true }`）、配置 schema/CONFIG_DEFAULTS 仍 3 键、字段表仍 3 项、设置卡仍 3 行、`KEY`/zh/en 仍含 `settings.showWorkspaceEditorRows.*` 与旧描述、`JSON` 旧第三键仍隐藏编辑器行（服务面仅剩 `Copy directory`）。
- GREEN-1：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1（1 failed / 598 passed），仅新用例对 schemastery 非 strict 透传旧键对象的 `hasOwn` 断言过严；改为断言旧键不进 `Config.dict` 且非 Volatile 引用（保留不抛错断言）。
- GREEN-2（日志 `task-back/impl-2.2.log`）：全包测试 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 34 passed (34)`，`Tests 599 passed (599)`；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0；`node scripts/check-repo.mjs` → RC=0。
- 格式收口（日志 `### FMT`）：`pnpm exec oxfmt <17 个改动文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0；随后复跑全包测试 RC=0（34 文件 / 599 用例）、typecheck RC=0、check-repo RC=0（日志 `### FMT-FINAL`）。
- 测试路径：`tests/host/behaviors/config.spec.ts`、`tests/host/behaviors/index.spec.ts`、`tests/client/settings/open-in-editor-fields.spec.ts`、`tests/client/settings/settings-card.spec.tsx`、`tests/client/menu/register.spec.ts`、`tests/client/i18n/locales.spec.ts`、`tests/client/client-index.spec.ts`、`tests/client/menu/service-face.spec.tsx`。
