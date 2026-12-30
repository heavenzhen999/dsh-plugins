RC=0 ｜ 失败清单=无

# 特性级校验报告：20261229-open-in-editor-menu-config

任务 5.1（全量套件与覆盖矩阵）。校验范围 = tasks.md 1.1–4.4 已完成的 17 个任务，逐条对 requirements.md 1.1–6.8 共 44 条验收标准。

## Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm check:all`，RC=0，15/15 项通过：lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build）
  - 本包测试：40 个测试文件 / 776 条用例全通过（同一次全量门禁内跑出）
  - TBD/TODO grep: CLEAN（0 处，范围见「机械检查」节）
  - Secrets grep: CLEAN（0 处；命中的 `PATH_TOKEN`/`executableToken` 均为词法 token，非凭据）
  - Smoke boot: PASS（复用 4.4 同一份证据：真 boot、8 插件装载、零降级、HTTP 303→200，未重跑）
- INTEGRATION:
  - Cross-task contracts: PASS（父项 `openWith`／子项 `editor:<id>`／复制行 `copy-path`、四键默认值、分隔线口径、挂载门 OR、保存桥单次写入，实现/测试/文档三处一致）
  - Shared state consistency: PASS（`CONFIG_DEFAULTS` 为唯一默认值真源，schema、字段表、贡献缺省值与文档同源）
  - Boundary audit: PASS，1 处已声明并经授权的边界外修复（见「边界审计」W1）
- COVERAGE:
  - Requirements mapped: 44/44 条验收标准均有实现位与测试位（矩阵见下）
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无（14 个组件全部落点；新增 5 个文件与 File Structure Plan 逐项对应）
  - Dependency direction: 无违规（`src/host/behaviors/config.ts` 不被 `src/client/**` 引用；`shared/editor-preferences.ts` 无 IO/React/配置库依赖；client 未反向导入 host 实现）
  - File Structure Plan vs actual: 一致（新增/修改文件按计划落位；外部设计资产 `06-open-in-editor.html` 的表格块已同步）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无（1.1–4.4 全部 `[x]`；5.1–5.3 属本阶段收尾，5.2/5.3 待 5.1 证据消费后执行）
- REMEDIATION: 不适用（GO）

## 证据

- 全量门禁原始输出：`task-back/impl-5.1.log`（919 行，末行 `EXIT_CODE=0`；首行 `RC=0`、失败清单「无」）
- 运行时冒烟（复用，未重跑）：`task-back/impl-4.4.md`、`task-back/impl-4.4.log`
- 逐任务回执与评审：`task-back/impl-1.1.md` … `impl-4.4.md`、`review-1.1.md` … `review-4.4.md`（17 份评审，全部 `VERDICT: APPROVED`；4.2 为第 2 轮通过）
- 本报告即 5.2、5.3 与逐任务评审复用的同一份证据；代码在证据产生后无改动（工作树无已跟踪改动）。

## 机械检查

- 残留标记（`TBD|TODO|FIXME|HACK|XXX`）：覆盖 `packages/dsh-open-in-editor/src`、`tests`、`README.md`、`README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md` 与本特性 diff 全部文件 → 0 处。
- 硬编码密钥：同范围检索 `password|passwd|secret|api_key|apikey|access_key` 与 `token` 赋值形态 → 0 处凭据；无 `.env`、无私钥、无 base64 凭据字面量。
- 模板占位符：`.kiro/specs/20261229-open-in-editor-menu-config/**` 无未替换 `{{...}}`。

## 覆盖矩阵（44/44）

| 需求 | 实现位 | 测试位 |
| --- | --- | --- |
| 1.1 父项文案+官方箭头图标 | `client/i18n/index.ts:181,234`；`menu/context-menu-register.ts:22,60`；`menu/editor-actions.ts:113-119` | `tests/client/i18n/locales.spec.ts:289`；`tests/client/components/menu/context-menu-register.spec.ts:197-211` |
| 1.2 生效顺序+默认态标记 | `shared/editor-preferences.ts:22-47`；`menu/editor-actions.ts:62-74,86-89` | `tests/shared/editor-preferences.spec.ts`；`tests/client/components/menu/editor-actions.spec.ts` |
| 1.3 无可显示编辑器不显示空子菜单 | `menu/editor-actions.ts:110-112,156-163` | `editor-actions.spec.ts`（无可见/无已装用例）；`workspace-menu-contribution.spec.ts:613` |
| 1.4 工作区折叠进子菜单 | `menu/workspace-menu-contribution.ts:88-99` | `workspace-menu-contribution.spec.ts:443-445`（子项结构、无平铺行） |
| 1.5 打开目标目录+默认编辑器更新 | `menu/editor-actions.ts:90-101`；`session-menu-contribution.ts:109-112`；`workspace-menu-contribution.ts:93` | `menu-service-integration.spec.tsx`；`session-menu-contribution.spec.ts`；`tests/client/behaviors/session-path.spec.ts` |
| 1.6 打开失败提示、不崩溃 | `menu/editor-actions.ts:95-97`；`menu/editor-failure.ts` | `editor-actions.spec.ts`（失败用例）；`workspace-menu-contribution.spec.ts:779-790` |
| 1.7 重复选择忽略 | `menu/editor-actions.ts:91-92,98` | `editor-actions.spec.ts`（inFlight 去重用例） |
| 2.1 复制目录顶层行 | `menu/editor-actions.ts:122-142,159-162` | `editor-actions.spec.ts:309-313`；`session-menu-contribution.spec.ts:443` |
| 2.2 剪贴板写入目标路径 | `menu/editor-actions.ts:135-141`；`session-menu-contribution.ts:109`；`workspace-menu-contribution.ts:93` | `session-menu-contribution.spec.ts:36`；`workspace-menu-contribution.spec.ts:35,779` |
| 2.3 复制失败提示 | `menu/editor-actions.ts:128,135-140` | `workspace-menu-contribution.spec.ts:779-790`；`editor-actions.spec.ts` |
| 2.4 `showCopyDirectory` 默认开启 | `shared/config.ts:17-22`；`host/behaviors/config.ts:20`；`menu/register.ts:82-85`；`settings/fields.ts:26-32` | `tests/host/behaviors/config.spec.ts`；`menu/register.spec.ts`；`settings/open-in-editor-fields.spec.ts` |
| 2.5 值变化即时生效（不重启） | `client/index.ts:194,220,224,249,253`；两贡献 `observe` | `tests/client-index.spec.ts:819` |
| 2.6 与打开入口互不影响 | `menu/editor-actions.ts:159-162`；`session-menu-contribution.ts:108`；`workspace-menu-contribution.ts:83` | `editor-actions.spec.ts`（开关组合）；`client-index.spec.ts:628` |
| 2.7 无编辑器仍显示复制行 | `menu/editor-actions.ts:111-112,159-162` | `workspace-menu-contribution.spec.ts:613`；`editor-actions.spec.ts` |
| 3.1 四键值面/默认空数组/未列项追加 | `shared/config.ts:17-22`；`shared/types/config.ts:14-15,22-23`；`shared/editor-preferences.ts:39-44`；`menu/register.ts:91-105` | `tests/host/behaviors/config.spec.ts`；`tests/shared/editor-preferences.spec.ts`；`menu/register.spec.ts` |
| 3.2 未安装/名册外 id 忽略 | `shared/editor-preferences.ts:16,26-37` | `editor-preferences.spec.ts`；`editor-preferences-table.spec.tsx:104` |
| 3.3 重复 id 取首次 | `shared/editor-preferences.ts:34`；`menu/register.ts:100` | `editor-preferences.spec.ts`（重复 id）；`menu/register.spec.ts` |
| 3.4 设置卡只列已安装 | `settings/editor-preferences-table.tsx:48-51` | `editor-preferences-table.spec.tsx:96` |
| 3.5 行显示开关 | `editor-preferences-table.tsx:103-110`；`menu/editor-actions.ts:68-72` | `editor-preferences-table.spec.tsx:147`；`settings-card.spec.tsx:413` |
| 3.6 上移/下移+首末边界 | `editor-preferences-table.tsx:68-78,118-135` | `editor-preferences-table.spec.tsx:131,160,178` |
| 3.7 打开按生效顺序/重开反映最新 | `editor-preferences-table.tsx:48-51`；`settings-card.tsx:60-77` | `settings-card.spec.tsx:330,349` |
| 3.8 探测失败不崩溃、其余可编辑保存 | `settings-card.tsx:64-69`；`editor-preferences-table.tsx:39-43` | `editor-preferences-table.spec.tsx:220`；`settings-card.spec.tsx:371` |
| 3.9 无已装软件空态 | `editor-preferences-table.tsx:39-43` | `editor-preferences-table.spec.tsx:229`；`settings-card.spec.tsx:362` |
| 3.10 保存持久化+恢复默认空数组 | `settings/register.ts:28-47`；`editor-preferences-draft.ts:20-28`；`settings-card.tsx:79-97,124-135` | `editor-preferences-draft.spec.ts:112-151`；`settings-card.spec.tsx:400-523` |
| 4.1 `showMenuItems` 收窄 | `settings/fields.ts:11-18`；`client/index.ts:184-188` | `open-in-editor-fields.spec.ts:30-52`；`client-index.spec.ts:759` |
| 4.2 `showWorkspaceMenu` 收窄 | `settings/fields.ts:19-24`；`workspace-menu-contribution.ts:83-85` | `client-index.spec.ts:449-478`；`workspace-menu-contribution.spec.ts` |
| 4.3 任一开关只影响自身 | `client/index.ts:202-259`；两贡献 `readSettings` | `client-index.spec.ts:449,628,819` |
| 4.4 三开关全关仍可访问设置卡 | `client/index.ts:174-177,202-259`；`host/index.ts:44-55` | `client-index.spec.ts:593`；`tests/host/behaviors/index.spec.ts:303` |
| 4.5 缺失/未就绪按默认开启 | `menu/register.ts:41-52,63-70,82-85` | `menu/register.spec.ts`（fail-open 五态）；`client-index.spec.ts:966` |
| 4.6 标签说明准确+逐项恢复默认 | `settings/fields.ts:11-33`；`settings-card.tsx:52,101-123`；`editor-preferences-table.tsx:84` | `open-in-editor-fields.spec.ts:73-126`；`settings-card.spec.tsx:291-315`；`locales.spec.ts:198-222` |
| 5.1 工作区首项前分隔线 | `workspace-menu-contribution.ts:53-54`；`editor-actions.ts:156-161` | `workspace-menu-contribution.spec.ts:458,504` |
| 5.2 父项+复制行并存时复制行前分隔线 | `workspace-menu-contribution.ts:54`；`editor-actions.ts:159-162` | `workspace-menu-contribution.spec.ts:443-444,493-494` |
| 5.3 会话头复制行前分隔线 | `session-menu-contribution.ts:77` | `session-menu-contribution.spec.ts:450,508` |
| 5.4 会话行复制行前分隔线 | `session-menu-contribution.ts:76` | `session-menu-contribution.spec.ts:443,492` |
| 5.5 无多余/重复分隔线 | `editor-actions.ts:156-161`（首行标记只施加一次） | `workspace-menu-contribution.spec.ts:505,529-531`；`session-menu-contribution.spec.ts:485` |
| 5.6 分隔线无配置项 | `settings/fields.ts`（仅三布尔+标记字段） | `open-in-editor-fields.spec.ts:141-157` |
| 6.1 既有能力/名册 35 项不回归 | 名册与启动实现零改动（diff 为空）；`menu/editor-actions.ts:86-101` | `menu-service-integration.spec.tsx`；`session-path.spec.ts`；`locales.spec.ts:249,275` |
| 6.2 跨插件复用不变 | `client/index.ts:149-155`；`menu/open-in-app-menu.tsx` 未改 | `menu-service-integration.spec.tsx:597-693`；`menu/service-face.spec.tsx:42` |
| 6.3 与官方 `open-in-app` 共存 | 官方面零改动、不读写其启用状态 | `impl-4.4.md` §运行时核对结论 3–4（双条目共存、双入口 200） |
| 6.4 无 `contextMenus` 不崩溃不注入 DOM | `client/index.ts:262-270` | `client-index.spec.ts:508,938` |
| 6.5 卸载/重挂幂等、无残留 | 贡献 `dispose` 幂等 + `ctx.effect` 清理 | `client-index.spec.ts:548,871`；`host/behaviors/index.spec.ts:329` |
| 6.6 文档/契约/locale 收口 | `README.md`、`README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md`、`locale/{zh,en}.json` | `pnpm check:docs` RC=0；残留检索无「打开方式」「平铺」「Open with」旧口径 |
| 6.7 测试覆盖+类型检查+门禁 | 本报告「MECHANICAL_RESULTS」 | `task-back/impl-5.1.log`（15/15、RC=0） |
| 6.8 不改包名/版本/图标/官方与宿主源码 | `package.json` 仅改 description（`version` 仍 `0.2.0`，`name` 不变）；`icon.svg`、官方插件、宿主源码零改动；无 CHANGELOG | 提交树 diff 核对；`impl-4.4.md` §运行时核对结论 5 |

**未满足需求 ID：无。**

## 跨任务一致性核对

抽查七组跨契约，实现、测试、文档三处表述一致，无矛盾：

1. **父项名称**：字典 `menu.toggle` = 「在应用中打开 / Open in」（`i18n/index.ts:181,234`）= README 中英文 = internal contract = limits §图标槽条目 = 设计文档。
2. **三开关职责**：三个布尔字段标签/说明只陈述各自入口，复制行为独立顶层（`fields.ts:11-33`；`locales.spec.ts:198-222` 断言旧「覆盖/Override」口径无残留）；README 配置表与实现同口径。
3. **四键配置**：`CONFIG_DEFAULTS` 四键（三布尔 `true` + `editorPreferences: []`）= host schema 逐键 `.default(CONFIG_DEFAULTS.*)` = 字段表 `defaultValue` = README 配置表 = internal contract §schema。
4. **分隔线**：三目标口径 `{session: copy 前, sessionHeader: parent+copy 前, workspace: 首行+copy 前}` 在 `editor-actions.ts`、两贡献、README、limits、internal contract、design §分隔线 六处同述；测试按行断言不重复。
5. **挂载门 OR**：`client/index.ts` 实现 = client-index 测试 = internal contract §贡献挂载 = design §ClientCompositionRoot（全部关闭才注销，设置卡先注册）。
6. **保存桥单次写入**：`wrapSettingsScope` 一次 `mutate`（标记 op 过滤 + 数组 op 合入）= draft spec「同一 revision、一次写入、失败无部分保存」= design §SettingsScopeBridge = internal contract §保存桥。
7. **路由常驻**：`host/index.ts` 去掉开关门与 volatile 重判 = host index spec「三开关全关仍注册」= design §HostCompositionRoot = limits §配置命名空间落空后果。

## 设计端到端对齐

- **组件落点（14/14）**：`ConfigSchemaAndDefaults`、`ConfigReaders`、`EditorPreferenceResolver`、`EditorMenuActionBuilder`、`SessionMenuContribution`、`WorkspaceMenuContribution`、`ContextMenuIconRegistry`、`EditorPreferencesTable`、`EditorPreferencesDraftControl`、`SettingsScopeBridge`、`SettingsCard`、`EditorsApi`、`ClientCompositionRoot`、`HostCompositionRoot` 全部有实现文件与对应测试；`Boundary Commitments` 的 7 条归属项逐条有落点。
- **契约形状**：`EditorPreference`/`ConfigValues`/`Config`、`ResolvedEditorPreference`、`buildEditorMenuActions(deps, options)`、`EditorPreferencesTableProps`、`EditorPreferencesDraftControl`、`refreshInstalledEditors → null`、`SettingsCardProps.draftControl` 与 design 声明逐字一致。
- **依赖方向**：`host/behaviors/config.ts` 仅被 host 侧引用（client 无任何形式导入，含 `import type`）；解析函数留在 `src/shared/`；client 不反向导入 host 实现；无新增第三方依赖（`package.json` 依赖面未变）。
- **流程一致**：菜单解析流程（读快照 → 两个独立门 → 解析可见编辑器 → 父项/复制行 → 分隔线）与设置卡保存流程（改草稿 → stage 标记 → 保存时合并一次 `mutate`）在代码中与 design 的时序图一致。
- **File Structure Plan**：新增 5 个文件（`shared/editor-preferences.ts`、`menu/editor-actions.ts`、`settings/editor-preferences-table.tsx` + `.module.css`、`settings/editor-preferences-draft.ts`）与计划逐项对应；修改文件无遗漏、无越界新增源文件。
- **外部设计资产**：`06-open-in-editor.html` 配置节含已安装软件表格块（表格/状态相关标记命中 15 处），满足 `_UI: SC-1_` 开工前置；`ui-design.md` SC-1 的 8 条核对要点由 `settings-card.spec.tsx` / `editor-preferences-table.spec.tsx` 断言覆盖。

## 边界审计

- **W1（已声明、经授权，非阻断）**：`scripts/base/install/shared.mjs:32` 一行修复（`REPO_ROOT` 解析深度 `'../..'` → `'../../..'`），不在 design 的 Modified Files 内，由 `impl-4.4.md` §边界外修复 登记为「启动冒烟的前置缺陷」并按裁决授权。核实：主分支同一行内容相同（该缺陷非本特性引入），修复后 `pnpm smoke`、`pnpm check:repo` 均 RC=0；不触碰官方插件、宿主源码、包名、图标、版本号。建议在提交收口时把该行单列到仓维护面说明，避免与本特性改动混杂追溯。
- 除 W1 外无跨任务职责溢漏：无下游专属绕法被嵌进上游（配置读取、动作构造、保存桥各自只做本层职责），无 design 未声明的新隐藏依赖或共享所有权。
- **观察项 O1（非阻断）**：`requirements.md`、`design.md`、`brief.md`、`research.md`、`ui-design.md`、`spec.json` 目前仍为未跟踪文件（`tasks.md` 与 `task-back/**` 已随提交入库）。不影响本报告结论；提交收口时需决定是否一并纳入版本库。

## 结论

GO。全量门禁 15/15 通过（RC=0），44 条验收标准全部有实现位与测试位、无未满足项；跨任务契约三处一致；设计的组件、契约与文件结构在代码中均有落点，依赖方向无违规；运行时证据复用 4.4 同一份（真 boot、零降级、与官方共存）。唯一边界外改动已声明并获授权，不改变结论，按 W1 的说明随提交收口。

EXIT_CODE=0
