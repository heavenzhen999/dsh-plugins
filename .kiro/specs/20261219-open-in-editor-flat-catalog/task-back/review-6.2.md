---
VERDICT: APPROVED
TASK: 6.2
---

## 机械检查

- 实际 `git diff` 变动 5 文件 13+/13-，全部位于 `packages/dsh-open-in-editor/`：`src/host/behaviors/config.ts`、`tests/client/client-index.spec.ts`、`tests/host/behaviors/config.spec.ts`、`tests/host/routes/editors.spec.ts`、`tests/host/routes/open-editor.spec.ts`；另有未跟踪的 `task-back/impl-6.2.md`。
- 包级测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，Test Files 35 passed (35)、Tests 620 passed (620)。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 构建：`pnpm -C packages/dsh-open-in-editor build` → RC=0（host ESM 与 client CJS 均完成）。
- 格式：`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（90 文件）。
- 仓库门禁：`node scripts/check-repo.mjs` → RC=0。
- 占位符扫描（TBD/TODO/FIXME/HACK/XXX，新增行）CLEAN；密钥模式扫描（新增行）CLEAN。
- 边界：WITHIN。未改 README/package.json/locale/docs/limits/shared，未改 `tasks.md`，未提交；`impl-6.2.log` 命中 `.gitignore` 未被跟踪。
- RED 阶段：N/A（非行为改动的清理/回归任务，RED 不适用）。

## 判断检查

- `src/host/behaviors/config.ts` 仅改注释（两键 schema 说明改为概括性的「非 strict 解析自动忽略未知旧配置键残留」）；`Config` 的两键、默认值与 `.volatile()` 未变，`config.spec` 仍在断言两键契约及旧键被忽略，无行为漂移，符合 6.2 非行为清理边界。
- 夹具/类型与现口径一致：`open-editor.spec` 的 `detect` 夹具改为宿主内部 `ResolvedEditor[]` 并移除误用的 `BuiltinEditorStatus`；`editors.spec` 的 `dynamicEmpty`/`makeDeps` 使用三字段 `DetectedEditor[]`（`Pick<ResolvedEditor,'id'|'name'|'resolved'>`），与 `EditorRuntime.detect()` 返回形状一致；响应夹具保留五字段（`id/name/resolved/default/icon`）。测试改动均为标题/注释/类型，未删减有效断言。
- 独立残留扫描（src+tests，`packages/dsh-open-in-editor` 内）：
  - `showWorkspaceEditorRows`：src 0 处；tests 19 处，全部为「已删除/残留被忽略/文案键已移除」的反向断言与旧键夹具（locales/config/register/service-face/client-index/fields），无旧字段产品引用，符合 reviewers 允许项。
  - 旧本地记忆：`REMEMBERED_APP_KEY`/`readRememberedApp`/`writeRememberedApp`/`lastApp`/`visibleEditorIds`/`resolveVisibleEditors`/`visible-editors` 0 处；`localStorage` 仅 5 处测试 setup 的 `clear()`；旧模块 `src/client/menu/visible-editors.ts` 与其测试不存在。
  - 独立图标路由：`makeIconsRoute`/`iconUrl`/`OPEN_IN_EDITOR_API.icons`/`/icon/` 0 处；`src/host/routes/icons.ts` 与测试不存在；`OPEN_IN_EDITOR_API` 仅 editors/openEditor 两路由，路由清单顺序 editors → openEditor。
  - 分组/可见行：`EditorGroup`/`groupOf`/`TERMINAL_FAMILY`/`TERMINAL_GROUP` 0 处；剩余 "group"/"分组" 命中均为 `SettingsFieldRow` 的 `kind==='group'`、`不分组/不去重` 的否定说明或回归断言；34 项命中均为「官方 34 项前缀 + 末位 qoder = 35」口径，无旧 34 项整册预期。
  - 用户配置目录：未发现 `DSH_HOME`/profile 配置目录路径访问；测试使用 `os.tmpdir()`+`mkdtemp` 与内存存储夹具；`editors-core.spec` 仅比较默认 `home()` 与 `os.homedir()` 路径值，未读写用户配置目录。
- 过时说明：`client-index.spec` 的服务面描述改为 locale 文案坐席，与 `src/client/index.ts`/`service.ts` 实际（仅传 locale、无 settings/自定义条目）一致；`config.spec` 用例标题去掉不准确的「旧两键」与错引「需求 5.4」，改为 schemastery 非 strict 语义。
- FYI（非阻塞）：`tests/locale-meta.spec.ts` 中旧展示描述断言，以及 `package.json`/`locale/{zh,en}.json` 描述与 `README*.md` 中的旧配置表/图标端点口径仍保留；这些属任务 7.1 的文档与包展示描述边界，本任务按边界未动，须在 7.1 同步更新这些文案及 `locale-meta.spec.ts` 期望值。
