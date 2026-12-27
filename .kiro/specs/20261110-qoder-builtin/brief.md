# Brief: 20261110-qoder-builtin

## Problem

用户日常在 Qoder 里工作（VS Code 系 AI IDE，本机 `/usr/local/bin/qoder` 实测存在，`qoder <dir>` 新窗口打开）。但 `dsh-open-in-editor` 的「打开方式」菜单只列官方 open-in-app 名册的 34 项，Qoder 不在其中——用户要么在自定义命令里手工配置，要么根本找不到入口。同时，工作区行「…」菜单没有「复制工作区绝对路径」，外部工具链拿不到工作区路径。

## Current State

- 官方 `@deepseek-ai/dsh-host-open-in-app` 的 `OPEN_IN_APP_CATALOG` 是编译期常量（34 项、9 种 locator、无第三方注入 API）；`GET /open-in-app/apps` 只返回 catalog 内已解析条目，`POST /open-in-app/open` 对未注册 app 返回 400。
- 本包 `client/menu/app-labels.ts` 镜像官方 34 项「可命名集」，`open-in-app-menu.tsx` 据此过滤渲染；会话头菜单已含「复制工作区绝对路径」行。
- 本包 `client/workspace-menu/` 往工作区行「…」菜单注入 `app:<id>` / `cmd:<name>` 行，`normalizeItems` 只认这两个前缀，**没有复制行**。
- 本包 host 只有 `POST /api/dsh-open-in-editor/run`（自定义命令），没有编辑器探测面；`ctx.subprocess.resolveExecutable` 已用于命令解析。
- 两个菜单共用 `apps-api.ts`（探测 / 图标 / 打开）与 `run-api.ts`；`dsh-git-worktree` 的工作区管理弹窗经 `openInEditorMenu` 服务复用同一菜单组件。

## Desired Outcome

- 本机装了 Qoder 时：会话头「打开方式」菜单与工作区行「…」菜单都出现 Qoder 行，位于原 `vscode` 行位，`vscode` 行隐藏；未装 Qoder 时保持现状（vscode 行不隐藏）。
- Qoder 行点击用当前会话工作区（会话头）或被点工作区（工作区行）的路径在 Qoder 中打开；失败给出稳定错误码与本地化文案。
- 两个菜单都提供「复制工作区绝对路径」：会话头沿用现状，工作区行新增一行，复制被点工作区的路径。
- `dsh-git-worktree` 弹窗经服务自动获得同样的合并结果，无需单独改动。

## Approach

**方案 A：host 探测 + 独立 open-editor 路由**（已选定）。

- host 新增 `GET /api/dsh-open-in-editor/editors`（loopback 围栏），用 `ctx.subprocess.resolveExecutable('qoder')` 判定，返回 `{ editors: [{ id, name, resolved }] }`。
- host 新增 `POST /api/dsh-open-in-editor/open-editor`（`{ editorId, cwd }`），复用现有 `exec.ts` 启动层与 9 错误码；SSH 会话下按 `launchedThroughSsh` 拒绝（`launch-failed`）。
- client 新增 `menu/builtin-editors.ts`：探测 + 纯函数合并 `mergeBuiltinEditors(apps, editors)`——`qoder` 插到 `vscode` 的下标位并移除 `vscode`；`vscode` 不在列表时插在 `cursor` 之后；两者都不在则插首位。
- `app-labels.ts` 名册加入 `qoder`（配套 i18n `app.qoder`）；`open-in-app-menu.tsx` 与 `workspace-menu/rows.tsx` 的点击分流：`qoder` → open-editor 路由，其余 → 官方 `POST /open-in-app/open`。
- 工作区行菜单新增复制行（id `copy-path`）：点击 `writeClipboard(workspace.path)`，成功关菜单、失败行内文案（复用 `copyPath.failed`）。

## Scope

- **In**：host 探测与启动两条路由；内置编辑器表（本期仅 `qoder`）；名册合并与 vscode 隐藏规则；两个菜单的 Qoder 行与点击分流；工作区行复制行；i18n 键（`app.qoder`、复制行文案复用、错误码复用）；版本号与 limits 文档收口。
- **Out**：不改官方 `open-in-app` 包（catalog / 字典 / 图标）；不新增设置开关（是否隐藏 vscode 不提供配置）；不打包 Qoder 品牌图标（沿用现有兜底图标）；不做「探测失败自动重试」之外的健康检查；不动 `历史计划归档`。

## Boundary Candidates

- host 探测层：`behaviors/core/builtin-editors.ts`（内置编辑器表 + 探测）与 `routes/editors.ts`。
- host 启动层：`routes/open-editor.ts`（复用 `exec.ts` 与 `command.ts` 的错误码映射）。
- client 合并层：`menu/builtin-editors.ts`（探测缓存 + `mergeBuiltinEditors` 纯函数），两个菜单共用。
- client 分流层：`open-in-app-menu.tsx` 与 `workspace-menu/rows.tsx` 的行点击分流，以及工作区行复制行。

## Out of Boundary

- 不向上游 DSH 提 catalog / 图标 PR；不 vendored 官方包。
- 不把 Qoder 实现为自定义命令（`cmd:`）——语义上是内置 app 行，与自定义命令不可混。
- 不改工作区行菜单的注入机制与判别式（`dom.ts` 不动）。
- 不新增「编辑器管理」设置界面。

## Upstream / Downstream

- **Upstream**：官方 `open-in-app` 三路由（apps / icon / open）；本包既有 `run` 路由与 `exec.ts`；`@deepseek-ai/dsh-subprocess` 的 `resolveExecutable`；`dsh-launch-environment` 的 SSH 判定。
- **Downstream**：`dsh-git-worktree` 工作区管理弹窗（经 `openInEditorMenu` 服务继承）；后续若增加第二个内置编辑器，复用同一探测与合并通道。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`.kiro/specs/` 现有 10 份均为仓级规范治理（结构 / 注释 / 类型 / 门禁 / 共享面），与本功能无重叠。

## Constraints

- 版本 `v0.9.1` → `v0.10.0`，lockstep 点位 6 文件 / 8 值（`package.json`、`src/client/plugin-meta.ts`、`tests/client/version.spec.ts`、`README.md:3`、`README.md:134`、`docs/limits/open-in-editor.md:3`、`tests/client/components/settings/settings-card.spec.tsx:279,281`）。
- 提交前 `pnpm check:all` 全绿；单包测试恒跑全包（`-- <name>` 过滤不生效）。
- 新增路由须遵守一动作一文件（`R-2-CM-PKG-7`）与 faces 布局（`src/routes/`、`src/behaviors/`、`src/shared/`）。
- 探测判据固定为 PATH 上的 `qoder` CLI（`resolveExecutable`）；不探测 `.app` bundle。
- PR 一律 merge commit。
