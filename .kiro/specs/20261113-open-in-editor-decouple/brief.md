# Brief: 20261113-open-in-editor-decouple

## Problem

`dsh-open-in-editor` 仍在运行期依赖官方 `open-in-app` 的三条路由取名册、图标与启动实现；工作区菜单入口是一组勾选按钮，逐项选择哪些编辑器要注入；Qoder 行图标是空框、也不体现默认项状态；自定义命令区块要暂时下线。用户要求四件事：设置面收敛成一个 Switch、图标与默认态修对、与官方彻底解耦、移除自定义命令。

## Current State

- v0.10.0。`cordis.patch.yml` 已停用官方 `ui-open-in-app` **client** 行，官方 **host** 行保留，只供 `/open-in-app/apps|icon|open` 三条路由。
- 名册已镜像自持：`menu/app-labels.ts` 35 项（官方 34 + `qoder`）；`i18n/index.ts` 注释声明逐字镜像官方 `locales.ts`；菜单项与工作区行 DOM 均由本包自绘。`apps-api.ts` 只是把三条路由写成字面量，**没有 import 官方包**。
- 设置卡「工作区菜单打开行」= 一个 Switch + 官方应用勾选组（`settings-card.tsx` 三组 checkbox），数据面是 `workspaceMenuItems` 数组（默认 `[]`，Qoder 行默认不出现）。
- 图标 URL 恒由 `apps-api.ts` 拼 `/open-in-app/icon?app=<id>`；工作区行 `onError` 直接 `display:none`（空图标位、无兜底，limits 已登记）；默认项口径是 `记忆 ?? apps[0]`，工作区行不继承位置替代。
- 自定义命令面横跨：schema、`routes/run.ts`、`behaviors/core/command.ts`、`commands/open*.ts`、client 菜单行、设置卡 14 个文案键、README 两处、四组测试。

## Desired Outcome

- 不再调用官方任何一条路由：名册、图标、启动实现全部自持。
- 工作区菜单的编辑器行（含 Qoder）由**一个** Switch 控制是否注入，不再逐项勾选；默认开启。
- 自定义命令区块从设置卡与运行时链路上移除（暂时下线，不留半截入口）。
- Qoder 与其它编辑器行的图标取自本机已装应用，取不到时回落随包线稿而不是空框；默认项在菜单中有可见的默认态。
- 文案「复制工作区绝对路径」改为「复制目录」（zh；en 同步）。

## Approach

- **图标自持**：图标由 host 从本机已装应用的 `.app` bundle 现读（`plutil` 取 `Info.plist` 的 `CFBundleIconFile`，`sips` 转 128px PNG），经新增的 `GET /api/dsh-open-in-editor/icon/<id>` 提供给 client；client `<img>` 优先、失败回落随包线稿（落 `src/client/components/menu/icon-paths.ts`，不引入图片资源管线）。本期只覆盖 macOS，其余平台回落线稿，且不依赖官方图标路由。
- **启动自持**：不再 `POST /open-in-app/open`，改走本包 host 侧既有 spawn 路径（Qoder 已由 qoder-builtin 实现），把官方 app id 映射到本地可执行名。
- **名册自持**：保留并改写 `app-labels.ts` 为唯一真源（名称、图标 key、启动标识、是否受 Qoder 位置替代影响）。
- **设置面**：`workspaceMenuItems: string[]` 收敛为 `showWorkspaceEditorRows: boolean`（默认 true），设置卡删掉勾选组与 8 个文案键，只留一个 `ToggleRow`；头部菜单的 `showMenuItems` 保持不变。
- **自定义命令移除**：删 schema 段、`routes/run.ts` 与 protocol 条目、`behaviors/core/command.ts`、`commands/open*.ts` 与索引、client 菜单里的 `cmd:` 分支、设置卡相关区、14 个文案键、README 两处与测试。
- **文案**：`menu.item.copyPath` 的 zh 改为「复制目录」。
- **limits 重写**：现有的「Qoder 无设置开关」「工作区行不继承位置替代」「图标失败隐藏」三条按新口径改写，新增图标资源与解耦后的依赖面说明。

## Scope

- **In**：图标取用（host 提取 + 图标路由 + 线稿兜底）、启动实现替换、名册真源化、设置卡重构与 switch 化、自定义命令移除、文案、`docs/limits/open-in-editor.md`、包 README 与根 README 包表描述、版本 lockstep 六处、测试迁移（`apps-api.spec` 的路由断言、`menu/*` 与 `settings-card.spec` 的入口断言）。
- **Out**：不改官方名册语义、不新增 Qoder 之外的编辑器识别、不做编辑器管理界面、不解决品牌图标授权（视为已具备）、不保留自定义命令的兼容壳。

## Boundary Candidates

- 图标取用面（host 提取 + 图标路由 + 线稿兜底）。
- 启动实现面（host spawn 与 app→可执行名映射）。
- 设置与菜单面（布尔化 + 渲染链 + 默认态）。

## Out of Boundary

- 不改官方 `open-in-app` 的任何行（host 行保留但不再被调用，patch 注释说明）。
- 不做「编辑器图标由用户自定义」之类扩展。
- 不把跨插件服务面收窄当作本 spec 目标；若收窄，必须登记为破坏性变更并同步 `dsh-git-worktree` 的消费断言。

## Upstream / Downstream

- **Upstream**：`20261110-qoder-builtin`（名册镜像、位置替代、记忆回落、跨插件传播）；官方 `ui-open-in-app` 的名册与图标仅作参考，不再运行期依赖。
- **Downstream**：`dsh-git-worktree` 的工作区管理弹窗经本包菜单服务获得同一菜单（`service-face` 6.1 组测试）；解耦后该菜单仍须同形。

## Existing Spec Touchpoints

- **Extends**：`20261110-qoder-builtin` 的需求 2 / 5 / 6 在设置面与图标面被改写；其设计文档「不新增设置项」一条随之失效，需在本 spec 记明并覆盖。
- **Adjacent**：`docs/limits/git-worktree.md` 里依赖本包菜单的段落。

## Constraints

- `R-1-CM-RT-9`：平台包只进 peer/dev，不新增依赖。
- 图标资源必须进 client bundle（tsdown 对静态资源的处理形态要先确认）。
- `R-2-CM-PKG-6`：`docs/limits/<短名>.md` 固定三节。
- 版本 lockstep 六处同值（`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 README 两处 / limits / 根 README 包表描述）。
- 移除自定义命令会让 `docs/limits/open-in-editor.md` 里「自定义命令」整段失效，需改写而非追加。
