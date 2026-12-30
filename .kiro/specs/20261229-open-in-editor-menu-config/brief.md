# Brief: 20261229-open-in-editor-menu-config

## Problem

`dsh-open-in-editor` 的打开入口分散在三个菜单目标里，形态与配置都不统一：

- 会话菜单（`session` / `sessionHeader`）的父项叫「打开方式」，与官方 `open-in-app` 的「在应用中打开」命名和图标都不一致。
- 工作区菜单（`workspace`）把编辑器行和「复制目录」平铺在宿主菜单里，条目多且没有折叠入口；该块与宿主条目之间没有分隔线。
- 「复制目录」被绑在打开入口的开关里：关掉「打开方式」或「工作区菜单打开行」就连「复制目录」一起消失，无法单独保留。
- 编辑器行固定按 35 项名册顺序显示，用户无法隐藏不常用的软件，也无法调整顺序。
- 设置卡只有两个布尔开关，没有承载「已装软件列表 + 每行显隐 + 上下排序」的配置形态。

## Current State

- 配置只有 `showMenuItems`、`showWorkspaceMenu` 两个布尔键（默认均 `true`），见 `packages/dsh-open-in-editor/src/shared/config.ts`。
- 会话菜单贡献（`session-menu-contribution.ts`，order 500）返回父动作「打开方式」+ `children`（全部已装编辑器，末尾「复制目录」）；`sessionHeader` 父动作带 `separatorBefore`，复制行在 `children` 内带 `separatorBefore`。
- 工作区菜单贡献（`workspace-menu-contribution.ts`，order 400）返回平铺的编辑器行与末尾「复制目录」，无 `separatorBefore`。
- 父动作图标使用 `OPEN_WITH_MENU_ICON_KEY`（通用兜底图形），不是官方 `open-in-app.application` 的箭头图标。
- 设置卡（`client/components/settings/settings-card.tsx`）用共享 `SettingsFieldRow` 渲染两行布尔字段。

## Desired Outcome

- 菜单父项只做小范围更名：文案改为与官方 `open-in-app` 相同的「在应用中打开」（en 为 `Open in`），图标改为官方同款箭头图标（`IconRightUpOutlineRegular`）；插件包名、包展示名（locale meta title）、包图标 `icon.svg` 均不改。
- 工作区菜单里的编辑器行与「复制目录」不再平铺，折叠进同一个「在应用中打开」父项子菜单，形态与会话菜单一致；工作区菜单中该父项（或父项关闭时仍显示的复制行）是 open-in-editor 的第一项，前面带分隔线。
- 「复制目录」从打开入口子菜单中抽离为顶层菜单行，出现在 `session`、`sessionHeader`、`workspace` 三个目标中，并各自带 `separatorBefore: true`；由独立配置项 `showCopyDirectory`（boolean，默认 `true`）控制，关闭时只隐藏复制行，不影响打开入口。
- 编辑器可见性与顺序由新配置项 `editorPreferences`（`Array<{ id: string; visible: boolean }>`，默认 `[]`）控制：数组顺序即显示顺序，`visible: false` 的条目隐藏；未写入数组的已装编辑器按名册顺序追加且默认显示。设置卡只列出**本机已安装**的软件，渲染成表格：每行一个「显示」开关，并允许用上下按钮调整顺序；未安装软件不出现。
- 分隔线为固定展示规则，不新增配置项。
- 现有 `showMenuItems`（会话菜单打开入口）与 `showWorkspaceMenu`（工作区菜单打开入口）语义收窄为只管打开入口，不再包含「复制目录」；两开关与 `showCopyDirectory` 互相独立。
- 菜单打开路径仍按当前会话/工作区解析；复制目录仍写入对应工作区路径；默认编辑器、图标内联、打开失败提示、跨插件 `OpenInAppMenu` 服务面与官方 `open-in-app` 共存方式保持不变。

## Approach

采用「新开一份单一范围 spec + 共享菜单构造器 + 自定义设置卡表格」的方案：

- 新 spec 目录 `20261229-open-in-editor-menu-config`，不改写已收口的 `20261228-open-in-editor-session-menu` 与 `20261219-open-in-editor-flat-catalog` 产物。
- 配置 schema 增加 `showCopyDirectory`（boolean，默认 `true`）与 `editorPreferences`（数组，默认 `[]`）；配置读取按 fail-open 处理：缺省/非 ready 时复制行显示、全部编辑器按名册顺序显示。
- 菜单侧抽出共用的「编辑器子项构建」与「顶层复制动作」逻辑，三个目标的贡献统一返回：父项「在应用中打开」（带子项）与按 `showCopyDirectory` 决定的顶层复制行；父项/复制行按目标规则带 `separatorBefore`。
- 设置卡改成自定义表格组件：进入时调用已装编辑器探测，按 `editorPreferences` 解析顺序后渲染「显示」开关与上下移动按钮；每次变更把当前已装编辑器及其顺序写回 `editorPreferences`。
- 同步 i18n（zh/en）、locale meta、README/README.en、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md` 与测试。

被否掉的替代方案：

- **每软件一个布尔配置键**：会新增 35+ 个配置键，设置页与 schema 都膨胀，且新名册项默认值难以维护。
- **只改 `hiddenEditors` 文本字段**：实现最小，但用户要自己记编辑器 id，也无法表达顺序，不符合「表格 + 上下排序」的诉求。
- **只改工作区菜单、不改会话菜单**：三个菜单目标行为继续分叉，用户需要记两套规则，且「复制目录」抽离后仍会出现位置不一致。

## Scope

- **In**：`showCopyDirectory` 与 `editorPreferences` 两个新配置项及默认值/schema/读取；会话双目标与工作区目标的菜单贡献改造（父项更名+图标、工作区折叠、复制行顶层化、分隔线）；设置卡已装软件表格（显隐 + 上下排序）；zh/en 文案；README、limits、内部契约与测试同步。
- **Out**：不改插件包名、locale meta 展示名与包图标；不改官方 `open-in-app`；不新增编辑器名册项；不做分组、搜索、批量显隐；不改默认编辑器持久化、打开/复制路径解析、图标内联与失败提示语义；不改跨插件 `OpenInAppMenu` 的 props/服务面；不新增分隔线配置项；不改版本号、不写 CHANGELOG、不发版、不推送。

## Boundary Candidates

- 配置面：`showCopyDirectory`、`editorPreferences` 的值面、schema、默认值与 fail-open 读取。
- 菜单面：三个目标共用父项/子项/复制行构造与分隔线规则。
- 设置卡面：已装软件探测、表格排序与显隐编辑、草稿/保存/恢复默认交互。
- 文档与测试面：i18n、locale meta、README、limits、内部契约、单元测试。

## Out of Boundary

- 不拥有宿主 `ctx.contextMenus` 的注册、排序与渲染实现，不拥有宿主的设置表单模型。
- 不拥有编辑器定位、启动、图标提取与默认编辑器持久化链路。
- 不拥有官方 `open-in-app` 的菜单文案、图标与行为。
- 不拥有设置页卡壳、保存操作行与字段行组件。

## Upstream / Downstream

- **Upstream**：宿主 `ctx.contextMenus`（支持 `workspace` / `session` / `sessionHeader` 目标与 `children`）、`ctx.configForms` 设置表单、`listInstalledEditors` / `openEditor` 客户端 API、共享 `ConfigFieldSpec` / `SettingsFieldRow`。
- **Downstream**：`dsh-git-worktree` 复用 `OpenInAppMenu` 组件与 `openInEditorMenu` 服务；本 spec 不改变其 props/服务面，后续若需同步表格配置再另开 spec。

## Existing Spec Touchpoints

- **Extends**：无（不改写既有 spec 产物）。
- **Adjacent**：`20261228-open-in-editor-session-menu`（会话菜单双目标贡献与 `showMenuItems` 文案）、`20261219-open-in-editor-flat-catalog`（取消分组去重与设置卡字段）、`20261216-ui-context-menus`（工作区菜单贡献迁宿主上下文菜单）。本 spec 承接并改写这些 spec 中与菜单形态、配置项相关的现行行为，旧 spec 文档保持原样。

## Constraints

- 规格产物只由 `/kiro-spec-*` 生成；spec 目录名 `<YYYYMMDD>-<feature-name>`。
- 设置卡表格只列已安装软件；未安装软件不显示；`editorPreferences` 未覆盖的已装软件默认显示并按名册顺序追加。
- 配置键名沿用既有 camelCase；默认值唯一真源放在 `src/shared/config.ts`；不新增第三方依赖。
- 菜单贡献沿用既有 order（工作区 400，会话/会话头 500）与幂等注销、开关变化重挂逻辑；分隔线用宿主 `separatorBefore` 标记，不新增自定义样式。
- 不改版本号、不写 CHANGELOG、不发版、不推送；首次在 worktree 开工先跑 `pnpm install --frozen-lockfile`；验收命令输出 ≤40 行且带退出码；单包测试不能用 `-- <name>` 过滤，恒跑全包；提交前 `pnpm check:all`；PR 一律 merge commit。
