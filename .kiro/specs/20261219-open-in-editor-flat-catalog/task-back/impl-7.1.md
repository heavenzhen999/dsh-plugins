---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/impl-7.1.log
---

## 变更摘要

- 版本按特性发版从 `0.17.0` 抬升为 `0.18.0`，并同步全部 lockstep 点位（`package.json`、`src/version.ts`、`tests/version.spec.ts`、中英文 README 各两处、`docs/limits/open-in-editor.md`）；验收条目标注的五处点位读回同值。
- 重写 `docs/limits/open-in-editor.md`：35 项名册（官方 34 项 + 末位 Qoder）、无分组去重、默认项服务端 `storageDomain` 持久化与存储缺席降级、旧本地记忆不迁移、图标随列表内联 data URI 且无独立图标路由、两配置项与工作区整块开关、保留 Windows/Linux 真机未验证等既有平台限制。
- 成对更新包中英文 README：功能、35 项名册、默认态服务端持久化、内联图标、两行配置表与 YAML 片段、版本行与已知限制链接；两文件标题层级与围栏数结构一致。
- 重写 `docs/projects/内部契约-open-in-editor.md`：两条路由与错误面、35 项名册与 `fixed` 定位器、图标内联与 `contextMenu.icon.src`、`open_in_editor` 持久化领域、两键配置、默认态/工作区整块贡献/跨插件服务面、两行设置卡、源码与测试布局。
- 更新 `package.json` 描述、`locale/zh.json` 与 `locale/en.json` 完整 `meta.description` 及 `tests/locale-meta.spec.ts` 逐字断言；同步根 `README.md` 与 `README.en.md` 包清单表本包一行描述。
- 未改产品运行时代码与测试行为，未改 `tasks.md`，未提交。

## 证据明细

- 版本号与 lockstep 点位（全部读回 `0.18.0`，无 `0.17.0` 残留）：
  - `packages/dsh-open-in-editor/package.json:3`（`version`）
  - `packages/dsh-open-in-editor/src/version.ts:12`（`definePluginVersion(...,'0.18.0')`）
  - `packages/dsh-open-in-editor/tests/version.spec.ts:22`（`toBe('0.18.0')`）
  - `packages/dsh-open-in-editor/README.md:5` 与 `:77`；`packages/dsh-open-in-editor/README.en.md:5` 与 `:76`
  - `docs/limits/open-in-editor.md:3`
  - 版本抬升依据：roadmap 的阶段 11 目标 `0.17.0` 已随既有实现落地且本 spec 未设独立目标版本，按特性发版规则抬升一档次版本到 `0.18.0`。
- 文档同步：
  - `docs/limits/open-in-editor.md`：三种固定节完整保留（`依赖的非公开契约` / `已知功能缺口（不修的理由）` / `共存与冲突结论`）；更新占位表「两条 host 路由」与可选 `storageDomain` 领域行，移除分组、可见行、本地记忆、独立图标路由与第三配置项的有效表述，保留 Windows/Linux 真机未验证、探测缓存不自愈、启动/失败提示等既有口径。
  - `packages/dsh-open-in-editor/README.md` 与 `README.en.md`：同为 17 个标题、8 个围栏，配置表两行（`showMenuItems` / `showWorkspaceMenu`），YAML 两键；中英版本号一致。
  - `docs/projects/内部契约-open-in-editor.md`：路由表两行、无 `icon/<id>` 端点；`GET /editors` 载荷 `{ id, name, resolved, default, icon }`；`open_in_editor` 领域 `version: 1` / `state` / `current` / `{ lastEditorId }`；配置 schema 两键并列出已下线旧键（含 `showWorkspaceEditorRows`）；设置卡两行；源码/测试布局按当前文件树列出（含 `last-opened-store.ts`、`editor-menu-icon.tsx`、`host-integration.spec.ts` 等，无 `visible-editors.ts` / `routes/icons.ts`）。
  - 包展示描述：`locale/zh.json` 与 `locale/en.json` 的 `meta.description` 改为 35 项名册 + 内联图标口径，`package.json.description` 与 `locale/en.json` 逐字一致，`tests/locale-meta.spec.ts` 同步期望值。
  - 根 `README.md` / `README.en.md`：本包表行改为 35 项编辑器名册 + 内联图标的口径；英文表经 oxfmt 统一重排对齐。
- 验证命令（完整输出与各 RC 行见 `task-back/impl-7.1.log`）：
  - `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，Test Files 35 passed，Tests 620 passed（失败 0）。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `node scripts/check-repo.mjs` → RC=0（扫描 22 段 / 9 包通过）。
  - `node scripts/check-standards.mjs` → RC=0（10 个族登记、176 条条款、54 条规则登记 / 54 条启用）。
  - `pnpm exec oxfmt --check packages/dsh-open-in-editor docs/limits/open-in-editor.md docs/projects/内部契约-open-in-editor.md README.md README.en.md` → RC=0（94 文件全部合规；改动文件先经 `pnpm exec oxfmt` 格式化）。
  - `rg` 残留扫描：`注入编辑器行|Inject editor rows|图标端点|icon endpoint|三个开关|three switches|三条路由|三条 host|visible-editors` → HITS=0；旧图标路由仅出现在「已退役」说明 2 处，旧第三配置键仅出现在「已从 schema 删除/旧键残留」说明 1 处，本地记忆仅出现在「已移除/不迁移」说明 5 处，`34 项` 仅出现在「前 34 项官方 + 末位 Qoder = 35 项」口径 4 处，无有效旧表述保留。
- 改动文件：`README.md`、`README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/内部契约-open-in-editor.md`、`packages/dsh-open-in-editor/README.md`、`packages/dsh-open-in-editor/README.en.md`、`packages/dsh-open-in-editor/locale/zh.json`、`packages/dsh-open-in-editor/locale/en.json`、`packages/dsh-open-in-editor/package.json`、`packages/dsh-open-in-editor/src/version.ts`、`packages/dsh-open-in-editor/tests/locale-meta.spec.ts`、`packages/dsh-open-in-editor/tests/version.spec.ts`、`.kiro/specs/20261219-open-in-editor-flat-catalog/task-back/impl-7.1.md`（`impl-7.1.log` 为排障日志，不纳入提交）。
- 完整日志路径：`task-back/impl-7.1.log`（123 行）。
