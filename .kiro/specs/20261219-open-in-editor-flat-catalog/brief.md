# Brief: 20261219-open-in-editor-flat-catalog

## Problem

`dsh-open-in-editor` 的编辑器名册、可见行分组、默认项记忆、图标传输与配置项各自维护在前后端多处，带来三类维护与使用问题：

- 相同编辑器/终端族在客户端被合并成一行，用户看不到全部已装应用；名册又与官方 `open-in-app` 不一致（缺泛化 `terminal`、`vscode` 与 `cursor` 顺序被调换、仅额外追加 Qoder）。
- “上次成功打开”的默认项只存在浏览器 `localStorage`，前端依赖独立图标路由和本地分组计算，`/editors` 返回的只是原始探测清单，不是可直接渲染的最终数据。
- 设置卡保留三个相互牵连的开关（会话打开菜单 / 工作区菜单打开行 / 注入编辑器行），其中“注入编辑器行”与“工作区菜单打开行”共同控制工作区菜单贡献，增加了不必要的状态组合。

## Current State

- 名册 `src/shared/editor-catalog.ts` 共 34 项：官方 34 项去掉泛化 `terminal`，`vscode` 前置到 `cursor` 之前，末尾追加 `qoder`。
- `GET /api/dsh-open-in-editor/editors` 每次请求实时探测本机已装应用并返回 `{ editors: [{ id, name, resolved }] }`，不做组内去重；去重由客户端 `visibleEditorIds` 完成（编辑器组、终端族各只保留名册最靠前一行）。
- 图标通过独立 `GET /api/dsh-open-in-editor/icon/<id>` 返回，客户端用 `<img src>` 懒取并在失败时回落随包线稿；服务端 `IconStore` 按 id 缓存提取结果（成功与失败都缓存）。
- 默认项由浏览器 `localStorage` 键 `dsh.open-in-editor.openInApp.lastApp` 记录，仅打开成功后写入；记忆项不在可见列表时回退可见列表第一条。
- 配置 schema 有三个 volatile 布尔：`showMenuItems`（覆盖会话打开菜单）、`showWorkspaceMenu`（工作区菜单打开行）、`showWorkspaceEditorRows`（注入编辑器行）。工作区菜单贡献仅在 `showWorkspaceMenu && showWorkspaceEditorRows` 时注册；宿主三条路由仅在 `showMenuItems || showWorkspaceMenu` 时注册。
- 宿主未使用 `storageDomain`；`@deepseek-ai/dsh-storage-domain` 由基础组合（`packages/bundle/base/cordis.patch.yml` 的 `storage-domain` 行）挂载，本仓 `dsh-cost-panel` 已有惰性读取 `ctx.get('storageDomain')` 的接入先例。

## Desired Outcome

- 删除分组概念与组内去重：`GET /editors` 按名册顺序返回本机全部已装应用。
- 名册与官方 `dsh-open-in-app` 的 34 项及其顺序完全一致（恢复 `terminal`，`cursor` 回到 `vscode` 之前），并在末位追加 `qoder`，共 35 项。
- `GET /editors` 每条返回 `{ id, name, resolved, default, icon }`：
  - `default` 为条目级布尔，只有服务端保存的“上次成功打开”的 editor id 仍在本次返回列表中时该项为 `true`，否则所有项全为 `false`。
  - `icon` 为 data URI（PNG / SVG）；取不到真实图标时为 `null`，前端继续使用随包线稿兜底。
- 不再提供独立图标路由；`GET /editors` 服务端仍每请求实时探测，图标提取沿用按 id 缓存。
- 默认项改由宿主 `storageDomain` 持久化：`POST /open-editor` 成功时记录 editor id，`GET /editors` 读取并计算 `default`；`storageDomain` 缺席时 fail-open（路由/菜单/打开照常可用、`default` 全 `false`、不持久化、不写 `console.error`）。
- 不迁移旧浏览器 `localStorage` 记录；移除旧本地记忆读写。
- 配置只保留两项：`覆盖会话打开菜单`（`showMenuItems`）与 `工作区菜单打开行`（`showWorkspaceMenu`）。删除 `showWorkspaceEditorRows`（注入编辑器行）及其 schema、字段表、设置卡逻辑与文案。
- `工作区菜单打开行` 控制整块工作区菜单贡献：开 = 工作区内出现所有已装 App 行与末尾「复制目录」行；关 = 整块不出现。宿主路由 OR 门保持 `showMenuItems || showWorkspaceMenu`。
- 打开成功后前端同步更新默认标记，使下一次菜单立即反映新的默认项。

## Approach

在 `dsh-open-in-editor` 单包内就地收敛，不新增业务抽象层：

1. 宿主名册扩为“官方 34 项 + Qoder”并移除分组元数据；定位/启动实现按官方 `terminal` 形态补齐（macOS 固定 `/System/Applications/Utilities/Terminal.app` 语义）。
2. 宿主新增一个 `storageDomain` 领域（如 `open_in_editor` v1）保存单条上次成功打开的 editor id；组合根惰性读取 `ctx.get('storageDomain')`，缺失或打开失败按 fail-open 处理。
3. `makeEditorsRoute` 在实时探测后接入默认项读取，并调用既有 `IconStore` 提取图标转成 data URI 内联；同批删除 `makeIconsRoute` 与 `OPEN_IN_EDITOR_API.icons`。
4. 客户端删除可见行分组/去重与 `localStorage` 记忆读写，直接消费 `/editors` 的最终列表与 `default`/`icon` 字段；菜单渲染与打开成功后的默认标记更新围绕该响应收口。
5. 配置 schema、共享值面、字段表、设置卡、i18n 文案与宿主/客户端消费处删除 `showWorkspaceEditorRows`，工作区贡献只按 `showWorkspaceMenu` 判定。
6. 同步单测、`docs/limits/open-in-editor.md`、README 与版本 lockstep 点位。

## Scope

- **In**:
  - 名册恢复官方 34 项顺序与定位规格，恢复 `terminal`，末位保留 `qoder`。
  - `/editors` 响应新增 `default`、`icon`，删除分组语义与独立图标路由。
  - 宿主 `storageDomain` 持久化默认项、open 成功写入、缺失 fail-open、无旧 `localStorage` 迁移。
  - 客户端菜单按最终列表渲染、默认标记同步、图标 data URI / 线稿兜底，删除分组去重与本地默认记忆。
  - 配置项由三项减为两项，删除 `showWorkspaceEditorRows`，工作区开关控制整块贡献。
  - 相关测试、文档（limits / README / 内部契约）、依赖声明与版本 lockstep 收口。
- **Out**:
  - 不保留任何分组或组内去重行为，不回退 `default` 到第一条。
  - 不保留独立图标 HTTP 路由，不引入图标懒加载协议。
  - 不迁移旧 `localStorage` 记录，不保留旧键兼容读取。
  - 不新增或改动屏级界面结构（沿用既有会话头菜单、工作区菜单与设置卡形态）。
  - 不做跨进程默认项同步、历史记录、最近打开列表或编辑器进程守护。
  - 不改官方 `open-in-app` 包本身，不恢复自定义命令区块。

## Boundary Candidates

- **名册与定位层**：`src/shared/editor-catalog.ts` 的 35 项条目、顺序与平台定位链。
- **宿主数据面**：`makeEditorsRoute` 的探测 + default + icon 内联，`open-editor` 成功写入 `storageDomain`，以及 `storageDomain` 领域的 fail-open 生命周期。
- **客户端消费面**：`editors-api` / 菜单组件对最终列表、`default`、data URI 图标的消费，移除 `visible-editors` 分组去重与本地默认记忆。
- **配置面**：schema、共享默认值、字段表、设置卡与工作区贡献注册门的双开关注销。
- **测试与文档面**：单测断言、limits / README / 内部契约与版本 lockstep 同步。

## Out of Boundary

- 不属于本 spec 的职责：官方 `dsh-open-in-app` 本身的行为与名册；其他插件包；宿主 `storage-domain` 实现或后端路由；图标提取器新增平台能力（沿用现有 macOS / Windows / Linux 提取链）。
- 不引入新的 UI 布局、弹窗、浮层或设置卡分区。

## Upstream / Downstream

- **Upstream**: 宿主 `webServer` 路由注册、`subprocess` 可执行文件解析、`@deepseek-ai/dsh-storage-domain` 服务（基础组合挂载）、现有 `IconStore` 提取实现；官方名册 `deepseek-harness/packages/host/open-in-app/src/catalog.ts` 作为条目与顺序参照。
- **Downstream**: 消费本包 `openInEditorMenu` 服务的 `dsh-git-worktree`；本包 README / limits / 内部契约文档；依赖本包编辑器列表与默认态的现有测试。

## Existing Spec Touchpoints

- **Extends**: 无（本 spec 作为新边界新建；相关旧 spec 均已 `implementation-complete`）。
- **Adjacent / 需在后续 design 中声明 Overrides**:
  - `20261121-open-in-app-cross-platform`：本 spec 推翻其分组/组内去重口径与名册顺序差异（恢复官方 34 项 + 末位 Qoder）。
  - `20261113-open-in-editor-decouple`：本 spec 调整其遗留的默认项本地记忆、独立图标路由与配置项数量/口径。
  - `20261110-qoder-builtin`：保留 Qoder 条目，但位置改到官方 34 项之后。
- 不改写上述旧 spec 的 `requirements.md` / `design.md` / `tasks.md` 产物，只在新 spec 的 design 里显式记录 Overrides。

## Constraints

- 改动限定在 `packages/dsh-open-in-editor`（以及必要的根文档/依赖声明），不跨包扩散功能逻辑。
- 宿主侧持久化按 `dsh-cost-panel` 先例接入 `@deepseek-ai/dsh-storage-domain`（领域名为小写字母/数字/下划线），服务缺席必须 fail-open，不阻断插件装配与打开动作。
- 不新增第三方依赖（除 `storageDomain` 所需的仓库既有依赖与 `zod` 记录 schema 依赖）；图标仍复用现有提取链与缓存口径。
- 规格产物只由 `/kiro-spec-*` 生成；目录名与 `spec.json.feature_name`、`brief.md` 标题逐字一致。
- 收口时同步 `docs/limits/open-in-editor.md`、包 README、内部契约与版本 lockstep 点位；验收命令输出 ≤40 行且带退出码。
- 本 spec 不改屏级界面结构；UI 设计门按 `.kiro/settings/rules/ui-design-gate.md` 在 requirements 阶段显式判定并留理由。
- 提交与合并遵循 `AGENTS.md`（PR merge commit；非部署不推远端）；在 worktree 内首次开工先执行 `pnpm install --frozen-lockfile`。
