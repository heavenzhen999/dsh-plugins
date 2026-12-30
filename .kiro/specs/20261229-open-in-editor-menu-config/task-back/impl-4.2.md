---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: docs=0 repo=0 fmt=0 locale-meta=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.2.log
---

## 变更摘要

- `packages/dsh-open-in-editor/README.md` / `README.en.md`：就地改写概述段、功能条目、使用步骤与配置节。父项统一为「在应用中打开 / Open in」；工作区菜单改为折叠进父项子菜单（删除「按名册顺序提供全部已装编辑器行」的平铺描述）；「复制目录」改为三个菜单的顶层行，由 `showCopyDirectory` 单独控制（删除「子菜单末尾」「与打开入口同开关」的旧描述）；新增「已安装软件的显示与顺序」条目（`editorPreferences`、表格只列已安装软件、行内显示开关与上下移动、块级恢复默认、未列项按名册追加、未安装/重复 id 忽略）；配置表由两键扩为四键，并补写三个开关与偏好的独立性、挂载门、设置观察、表格草稿与保存合并口径以及四键 YAML 片段。中英结构（二级节、条目数、表格行列、代码块内容）保持一致，导航段未动。
- `docs/limits/open-in-editor.md`：工作区菜单注册契约改为「父动作 `openWith` + `children` 编辑器子项 + 顶层 `copy-path`」，补写两条分隔线与设置快照观察源、宿主不支持 `children` / `separatorBefore` 时的退化后果；结论节「两个开关彼此独立」改写为「三个开关与一份偏好彼此独立」，写明会话/工作区贡献的 OR 挂载门、`resolve` 现取快照、两条 host 路由随插件生命周期常驻（不再按开关摘挂、不再重判 volatile）；新增「偏好只对已安装项生效」结论（未安装/名册外/非法形状/重复 id 忽略、空数组语义、探测失败与恢复默认）；缓存条目里「对应开关」明确为 `showCopyDirectory`。
- `docs/projects/internal-contracts/open-in-editor.md`：§1 路由改为随插件生命周期常驻、卸载释放；§4 配置内部契约改为四键 schema（三个布尔 + `editorPreferences`，逐键 `.default(CONFIG_DEFAULTS.*)` 与 `.volatile()`）与读取面（`readShowMenuItems` / `readWorkspaceMenuConfig` / `readShowCopyDirectory` / `readEditorPreferences` / `settingsObservableSource`，fail-open 仅显式 `false` 关闭、偏好条目过滤与重复取首次）；§5 新增「共用动作构造器 `buildEditorMenuActions`」与「偏好解析 `resolveEditorPreferences`」，重写会话贡献（分隔线口径 `session` `{parent:false,copy:true}` / `sessionHeader` `{parent:true,copy:true}`、复制行顶层化）与工作区贡献（折叠、`{parent:true,copy:true}`），新增「贡献挂载与设置观察」条目；§6 字段面改为三个布尔 + 隐藏草稿标记字段 `SETTINGS_FIELDS`，补写设置卡表格（点名 `editor-preferences-table.tsx` 与同名 `.module.css`）与 `wrapSettingsScope` 单次合并写入；§7 布局补 `editor-actions.ts`、`editor-preferences.ts`、`editor-preferences-draft.ts`、`editor-preferences-table.tsx` / `editor-preferences-table.module.css` 与对应测试（含 `editor-preferences-table`），`CONFIG_DEFAULTS` 标为四键。
- `packages/dsh-open-in-editor/locale/zh.json`、`locale/en.json`：`meta.title`（展示名）不变，仅改写 `meta.description`，反映「在应用中打开」子菜单、三个菜单的顶层复制行、设置卡三开关与已安装软件显示/顺序；`packages/dsh-open-in-editor/package.json` 仅同步 `description` 为与 `locale/en.json` `meta.description` 逐字一致的同文镜像（既有测试锁定这两处相等），未改包名、展示名、包图标、版本号与 CHANGELOG。
- 边界：只改上述文档与 locale/描述元数据；未改 `.kiro/specs/**/tasks.md`、未改源码、未改官方插件或宿主源码、未创建提交、未引入 feature flag。文档按已批准设计描述四键与设置卡表格（3.1、3.3 的表格实现与 4.1 的组合根接线在本次之后落地），未保留旧两键/平铺/复制行绑定打开入口的表述。

## 证据明细

- 文档门禁：`pnpm check:docs` → RC=0（扫描 12 项）；`pnpm check:repo` → RC=0（扫描 6 项）。命令与输出见 `task-back/impl-4.2.log`。
- 格式：`pnpm exec oxfmt --check`（本次改动的 7 个文件）→ RC=0。
- 过时描述扫描：在四个文档与两个 locale 文件中检索「打开方式 / 平铺 / 打开行 / 会话菜单打开方式 / 工作区菜单打开行 / 末尾 / 两键」，无命中；剩余「两个开关」仅出现在 README 使用步骤第 3 条，指工作区的「工作区菜单打开入口」与「复制目录行」两个开关，属当前形态。
- locale 元数据既有断言：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/locale-meta.spec.ts --maxWorkers=1` → RC=1，6 例中 4 通过、2 失败；失败的两例是 `tests/locale-meta.spec.ts` 里 `EXPECTED_ZH_META` / `EXPECTED_EN_META` 逐字字面量与新描述不一致（该文件属测试面，按本票边界未改），其中「`package.json` description 与 `locale/en.json` `meta.description` 逐字一致」一例已通过。
- 规格产物不含本机绝对路径：`task-back/impl-4.2.log` 中的执行目录已归一为 `<repo>`。

## 承接与待办

- `tests/locale-meta.spec.ts` 的两条期望字面量需按新 `meta.description` 同步（测试面，4.3 承接；同步后该文件 6/6 通过）。
- 设置卡三布尔行与已安装软件表格的渲染/接线（3.1、3.3）与客户端组合根挂载门、设置源观察、设置卡 scope 包装注入（4.1）尚未落地；本次文档按已批准设计描述其最终形态，实现落地后无需再改文档正文。

## 整改记录（第 1 轮）

- 评审结论 REJECTED，整改项：内部契约 §7 的 `src/client/components/settings/` 清单缺已安装软件表格组件，测试目录缺对应测试条目。
- 已按 design.md 的 New Files 补齐：§7 settings 清单加入 `editor-preferences-table.tsx` 与 `editor-preferences-table.module.css`，测试目录加入 `editor-preferences-table`；§6 设置卡条目点名该组件与同名样式模块。
- 复跑：`pnpm check:docs` → RC=0；`pnpm check:repo` → RC=0（追加在 `task-back/impl-4.2.log` 第 5 节）。未改源码、未改 tasks.md、未提交。
