---
DECISION: GO
TASK: 5.1
RC: 0
EVIDENCE: task-back/validate-full.log
---

# 特性级校验报告 · 20261215-config-page-form-revision（任务 5.1）

**DECISION: GO**

- 结论：全部需求 ID 满足，机械门禁、跨任务集成、设计对齐与 UI 门三屏对齐均通过；SC-3「加载中（上传中）」差异已由方案 A 补实现并经实机复现关闭。
- 未满足需求 ID：**无**。
- 差异登记：`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`（状态 `已完成`，SC-3 上传中态已按方案 A 补实现并实机复现关闭；仍保留三条非阻断观察：已上传 / 清除按钮文字口径、`ActionRowProps` inline 片段 `title?` 表述、shared 测试陈旧标题）。
- 证据：`task-back/validate-full.log`（首行 `RC=0 ｜ FAILURES=无`，末行 `0`，1134 行）；`task-back/validate-upload-state-smoke.log`；三屏部署后观感对照与上传中态实机截图见 `task-back/verify-shots/`。

## MECHANICAL_RESULTS

- Tests: **PASS**。命令：`pnpm check:all`（最终代码状态，含新登记的 `docs/todo/` 文件）。结果：`RC=0`，9/9 项通过（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），失败清单无。
- 全量测试读数（来自 `task-back/validate-full.log`）：9 个测试包合计 284 files / 5559 tests 全部通过（shared 23/330；open-design 25/295；figma 21/488；prompt-hub 23/565；open-in-editor 33/635；cost-panel 84/1869；ui-plus 14/208；session-notification 19/275；git-worktree 42/894）。
- TBD/TODO: **CLEAN**。改动源码 / 测试目录 grep `TODO|FIXME|TBD` 命中 0；`pnpm check:all` 的 `check:repo` / `check:standards` 通过。
- Secrets: **CLEAN**。相对基线新增行中未命中 `sk-…` / `ghp_…` 等凭据字面量；4.4 回执与逐任务评审记录一致。
- Smoke boot: **PASS（最终代码树重新执行）**。`task-back/validate-upload-state-smoke.log`（首行 `RC=0 FAILURES=无（pnpm -r build RC=0 / pnpm smoke RC=0）`，末行 `0`，304 行）与 `task-back/validate-upload-state-smoke.md`：`pnpm -r build` RC=0、`pnpm smoke` RC=0，8 个插件全部在 roster 并激活（零未激活条目，`did not activate` / `failed to import` 命中 0）；服务打印 `http://127.0.0.1:64208/?token=***`、根路径 HTTP 303；隔离 profile 实机启动与三屏观感见 VISUAL_CHECK。

## INTEGRATION

跨任务契约核对（实现 / 测试 / 文档三处）：

| 契约 | 实现 | 测试 | 文档（README / limits） | 结论 |
| --- | --- | --- | --- | --- |
| `ActionRow` split | `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx:91-113`（inline 默认分支 `:81-89`） | `tests/client/components/settings/action-row.spec.tsx:205-283`、`:178-204` | `docs/limits/plugin-shared.md`「共享件对外契约」；figma / open-design README 配置页节 | 一致（仅 `design.md` 契约片段与实现兼容字段 `title?` 的表述差异，见 todo §2.2） |
| `ConfigFieldSpec` slider | `config-field-specs.ts:24-31,80-87`；`settings-field-row.tsx:237-259` | `config-field-specs.spec.ts:165-214`；`settings-field-row.spec.tsx:591-699` | `docs/limits/plugin-shared.md:23`、session-notification README / limits | 一致（仅一条陈旧测试标题，见 todo §2.2） |
| `prepareSave` / `SavePreparation` | `plugin-config-page.tsx:95-103,254-274`；`plugins-config-slot.ts:53,71,96-102`；`index.ts:78-79` | `plugin-config-page.spec.tsx:360-531`；`plugins-config-slot.spec.ts:267-315` | `docs/limits/plugin-shared.md:24`；open-design README | 一致 |
| `SaveGate` | `packages/dsh-open-design-mcp/src/client/components/settings/save-gate.ts:11-70`；`register.ts:33-50` | `save-gate.spec.ts:11-62`；`register.spec.tsx:316-446` | open-design README / limits | 一致 |
| 三屏描述行取句与文案 | figma `connection-view.ts:25-85`；open-design `connection-view.ts:29-98`；notifications 字典 | figma `connection-view.spec.ts:39-190`；open-design `connection-view.spec.ts:92-240`；各卡 spec | figma README 写明「未测试说明仅在首读在飞」，open-design README 写明取句优先级；limits 同步 | 一致 |
| `rawConfig` 内部字段 | open-design `fields.ts:23-35`（注册保留、不渲染） | `settings-card.spec.tsx:255-316`；`parameters-section.spec.tsx:210-232` | open-design README / limits（不渲染、不提供同步） | 一致 |
| 事件行同排 | `notifications-section.tsx:211-289`（开关 + 行内试听 / 上传；上传中该行试听 / 上传禁用与文案切换见 `:109-161,214,237-281`） | `settings.spec.tsx:343-470,471-569` | session-notification README:77-79 / limits:9 已同步行内上传与上传中态 | 一致（「已上传 / 清除」为既有行为，仅契约文字未列举，见 todo §2.2） |
| 旧键 / 旧组件清理 | figma i18n 旧 `testHint` / `*Summary` 已删；open-design `probe-result.tsx` 不存在、旧同步键已删 | figma `locales.spec.ts:36-68`；open-design `connection-view.spec.ts:222-240`、`card-model.spec.ts:121-138` | 三包 README + 四份 limits 无 `probe-result` 旧引用 | 一致 |
| 需求 4.5 / design:599 与 ui-design SC-3 上传中态 | `notifications-section.tsx:109-113,137-161,214,237-281`：每事件行独立 `uploading` + `uploadLocks` 防重复，校验通过后进入上传中态，该行「试听」「上传」禁用且上传按钮显示 `KEY.uploading`，其它行 / 开关 / 恢复默认不禁用，成功 / 失败在 `finally` 恢复 | `settings.spec.tsx:471-569`（上传中 / 成功 / 失败 / 校验失败不进入 / 其它行与开关隔离 / 防重复 / zh·en 文案键）、`copy-audit.spec.ts:437-444`（读数 21） | `i18n/index.ts` 新增 `KEY.uploading`（zh `上传中…` / en `Uploading…`）；README:77-79 与 limits:9 已同步 | 一致；SC-3 上传中态差异已关闭（todo `已完成`） |

- 共享状态：`PluginConfigPage` 仍为唯一保存入口，`prepareSave` 走页内在途标志防重入；open-design 保存成功只经宿主 `actions.save()` 一次写入，失败 `proceed:false` 写入 0 次；测试结果 / 状态读数刷新不覆盖已有测试结果或保存读取失败。无跨任务共享可变文件冲突。
- 边界审计：相对实现起点 `d1a98a81f7061491ad44e24a13e9a21cf9636bac`，本 feature 自身提交 `4bc37017` 对未点名五包（cost-panel / ui-plus / open-in-editor / prompt-hub / git-worktree）`git diff --name-only d1a98a81..4bc37017` 为空；当前分支 `worktree/auto-0318806b` 基于 `feat/config-page-and-locale-meta`（HEAD `c1dd7d159ad47e842080ec09a4b1e07026acf649`，合并 `feat/config-page-design-alignment` 与 locale 元数据提交 `63248b71`），locale 元数据（另一 spec `20261215-locale-meta-gates` / `20261215-plugin-display-meta`）在五包新增 `locale/{zh,en}.json`、`package.json` 元数据与 `tests/locale-meta.spec.ts`（20 文件），五包 `src/**` 相对基线零改动，未改五页配置节；本轮复验未创建新提交。

## COVERAGE

需求 22/22 逐条映射（`requirements.md` 原始编号）：

| 需求 ID | 实现位 | 测试位（spec / 用例） | 结论 |
| --- | --- | --- | --- |
| 1.1 | `figma-mcp-settings-card.tsx:85-134`（enabled → split 操作行 → guide） | `figma-mcp-settings-card.spec.tsx:337-380`、`integration-save.spec.tsx:405-423` | 满足 |
| 1.2 | `figma-mcp-settings-card.tsx:121-133`（guide 在 verify 之后、宿主保存之前） | `integration-save.spec.tsx:406`；`figma-mcp-settings-card.spec.tsx:364-398` | 满足 |
| 2.1 | `action-row.tsx:91-113`；figma 卡 `:105-119`；open-design 卡 `:130-143` | `action-row.spec.tsx:205-283`；figma 卡 spec `:487-510`；open-design `settings-card.spec.tsx:317-338` | 满足 |
| 2.2 | 两卡仅 split 描述行承载状态；旧状态段 / 徽章已移除 | figma 卡 spec `:608-639`；open-design `settings-card.spec.tsx:279-289` | 满足 |
| 2.3 | figma `connection-view.ts:27`（首读在飞显示未测试说明）；open-design `connection-view.ts:98` + `card-model.ts:105-119`（未配置说明） | figma `connection-view.spec.ts:108-165`；open-design `connection-view.spec.ts:174-185`；`settings-card.spec.tsx:339-400` | 满足 |
| 2.4 | figma `connection-view.ts:53-60`；open-design `connection-view.ts:77-84`；`card-model.ts:147-150` | figma 卡 spec `:528-551`；open-design `settings-card.spec.tsx:479-506`、`connection-view.spec.ts:93-110` | 满足 |
| 2.5 | 两包 `connection-view.ts` 结果分支（成功读数 / 失败原因与下一步 + 档位） | figma `connection-view.spec.ts:58-92`、卡 spec `:552-566`；open-design `connection-view.spec.ts:126-173`、`settings-card.spec.tsx:507-575` | 满足 |
| 2.6 | 两卡无段标题（仅参数 / 验证 section 标记） | figma 卡 spec `:354-363`；open-design `settings-card.spec.tsx:224-254` | 满足 |
| 3.1 | open-design 卡 `:112-144`；`fields.ts:24-35` | `settings-card.spec.tsx:255-316`；`register.spec.tsx:251-287` | 满足 |
| 3.2 | open-design 卡无同步入口；`card-model.ts` 无同步态 | `settings-card.spec.tsx:256-278`；`card-model.spec.ts:121-138` | 满足 |
| 3.3 | `card-model.ts:147-175`（postDetect → format → postTest） | `settings-card.spec.tsx:401-436`；`card-model.spec.ts:187-230`；`draft-invalid-route.spec.ts:156-200` | 满足 |
| 3.4 | `register.ts:33-50`；`plugin-config-page.tsx:254-274` | `register.spec.tsx:316-342`；`plugin-config-page.spec.tsx:387-417` | 满足 |
| 3.5 | open-design `connection-view.ts:29-45`；`card-model.ts:151-161`；`register.ts:39-48` | `settings-card.spec.tsx:437-477`；`connection-view.spec.ts:186-221`；`register.spec.tsx:343-404` | 满足 |
| 3.6 | open-design 卡 `:116-127` 仅启用行；`fields.ts:35` | `settings-card.spec.tsx:290-302`；`parameters-section.spec.tsx:95-145` | 满足 |
| 4.1 | `notifications-section.tsx:36-44`；`settings-field-row.tsx:237-259`；`config-field-specs.ts:24-31,80-87` | `settings.spec.tsx:249-269`；`config.spec.ts:151-166`；`settings-field-row.spec.tsx:591-699` | 满足 |
| 4.2 | `notifications-section.tsx:36-44`（无 hintKey）；i18n 删音量说明与独立试听键 | `settings.spec.tsx:249-269,385-400,642-649` | 满足 |
| 4.3 | `settings-field-row.tsx:253-262`；`notifications-section.tsx:195-197` | `settings.spec.tsx:270-300`；`settings-field-row.spec.tsx:624-634`；`plugin-config-page.spec.tsx:739-806` | 满足 |
| 4.4 | `settings-field-row.tsx` 复位 + `config-field-specs.ts:128-133` 默认判据 | `settings.spec.tsx:472-495`；`settings-field-row.spec.tsx:635-650` | 满足 |
| 4.5 | `notifications-section.tsx:211-289`（三事件行开关 + 试听 / 上传同排，无说明句；上传中该行禁用与「上传中…」见 `:137-161,237-281`） | `settings.spec.tsx:343-470,471-569` | 满足 |
| 5.1 | 本 feature 对五包零改动（`git diff d1a98a81..4bc37017` 为空，当前 base 的 locale 元数据另属其它 spec，见边界审计）；`action-row.tsx:81-89` 默认 inline 不变 | `action-row.spec.tsx:178-204`；`pnpm check:all` 9/9 通过（含 cost-panel 84/1869） | 满足 |
| 5.2 | 三屏保存 / 草稿 / 恢复默认仍走宿主表单与共享字段行 | figma `integration-save.spec.tsx:424-539`；open-design `register.spec.tsx:316-446`、`settings-card.spec.tsx:290-302`；notifications `settings.spec.tsx:270-300,437-513`；shared `plugin-config-page.spec.tsx:739-860` | 满足 |
| 5.3 | figma `figma-mcp-settings-card.tsx:22-28,121-133`；guide 文案键 / 链接与基线一致 | `figma-mcp-settings-card.spec.tsx:364-398,439-465`；`locales.spec.ts:75+` | 满足 |

- **未满足需求 ID：无**。
- SC-3 状态覆盖「加载中（上传中）」与核对要点 5 已由方案 A 补实现并经实机复现关闭，见 UI_GATE 与 `docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`（状态 `已完成`）。

## DESIGN

- 组件落点（design.md 「Components and Interfaces」逐项）：
  - `ActionRow` split：实现 `action-row.tsx` + `action-row.module.css`（split 布局类与 inline 保留）——有落点。
  - `ConfigFieldSpec` slider + `SettingsFieldRow`：`config-field-specs.ts`（`SliderFieldSpec`、`parseDraft` slider 分支、默认值比较）与 `settings-field-row.tsx`（`input[type=range]`、读数节点、复位、禁用）——有落点。
  - `PluginConfigPage` / `registerBundleConfigPage` `prepareSave`：`plugin-config-page.tsx`、`plugins-config-slot.ts`、`index.ts`——有落点。
  - `FigmaMcpSettingsCard` + `connection-view.ts`：`figma-mcp-settings-card.tsx`、`connection-view.ts`（新建）——有落点。
  - `SaveGate` + `register`：`save-gate.ts`（新建）、`register.ts`、`card-api.ts`、`card-model.ts`——有落点。
  - `OpenDesignMcpSettingsCard` + `connection-view.ts`：`open-design-mcp-settings-card.tsx`、`connection-view.ts`（新建）、`fields.ts`——有落点；旧 `probe-result.tsx` 已删除。
  - `NotificationsSection` + 音量滑块规格：`notifications-section.tsx`、`shared/config.ts`、`notifications-section.module.css`、i18n——有落点。
- File Structure Plan 对照：新文件（两包 `connection-view.ts`、`save-gate.ts`）存在；测试文件（figma `connection-view.spec.ts`、open-design `connection-view.spec.ts` / `save-gate.spec.ts` 等）存在；三包 README 与四份 limits 已由 4.3 就地同步；无计划外目录 / 文件。
- 依赖方向：卡只依赖共享包公开入口 `@heavenzhen999/dsh-plugin-shared/client` 与宿主 `@deepseek-ai/dsh-client-ui-primitives`（经共享或既有导入）；open-design 仅复用既有 `/detect` / `/test` 路由，无新增路由 / 新依赖 / 反向依赖宿主私有实现；`config-field-specs` 保持单一出处。
- 漂移 / 备注（LOCAL，非阻断，已记入 todo §2.2）：`design.md:317-331` 的 `ActionRowProps` inline 分支片段未列实现保留的 `title?: string`（`design.md:342` 备注已说明）。
- 需求 12 的八包展示名 / 描述元数据、04 / 06 / 07 / 08 / 09 配置节、宿主表单样式均在本 feature 边界外未触碰（当前 base 分支另合入 locale-meta 元数据提交，五包元数据变更见 INTEGRATION 边界审计）。

## UI_GATE

三处对齐表（`ui-design.md` SC-1/2/3 契约 → `tasks.md` `_UI:` 标注 → 实现文件 / 测试证据）：

| 屏 | ui-design 契约（用途 / 主行动 / 状态 / 覆盖口径） | tasks `_UI:` 标注 | 实现文件 / 测试证据 | 结论 |
| --- | --- | --- | --- | --- |
| SC-1 · Figma MCP | 用途：开关 / 状态 / 连接测试 / 使用前置；主行动：测试与保存；状态覆盖：默认、加载中（测试中）、错误（连接失败）；核对要点 1–7 | 2.1、2.4、3.1、4.2、5.1 标 `SC-1`（3.1 `_UI: SC-1`） | 实现：`figma-mcp-settings-card.tsx:85-134`、`connection-view.ts:44-85`、`action-row.tsx:91-113`；测试：`figma-mcp-settings-card.spec.tsx:337-670`、`connection-view.spec.ts:39-190`、`integration-save.spec.tsx:405-590`；实机截图 `verify-shots/sc1-app-figma-dark.png` 对稿面 `01-figma-mcp.html`（`verify-shots/01-design-light-dark.png`） | 对齐；浅 / 深两态结构一致（实机仅默认深色观感已看，见 VISUAL_CHECK） |
| SC-2 · Open Design MCP | 用途：启用 + 连接测试管理配置、测试 / 保存读最新安装信息；主行动：测试、保存；状态覆盖：默认、加载中（测试中）、错误（连接失败或读取失败）；核对要点 1–8 | 2.1、2.4、3.2、4.1、4.2、5.1 标 `SC-2` | 实现：`open-design-mcp-settings-card.tsx:112-144`、`connection-view.ts:67-98`、`card-model.ts:147-175`、`register.ts:33-62`、`save-gate.ts:11-70`；测试：`settings-card.spec.tsx:224-631`、`connection-view.spec.ts:92-240`、`register.spec.tsx:251-467`、`parameters-section.spec.tsx:95-235`、`save-gate.spec.ts:11-62`；实机截图 `verify-shots/sc2-app-open-design-dark.png` 对稿面 `02-open-design-mcp.html`（`verify-shots/02-design-config.png`） | 对齐 |
| SC-3 · 声音提醒 | 用途：滑块调音量 + 三事件行开关与行内试听 / 上传；主行动：拖动后保存、行内试听 / 上传；状态覆盖：默认、加载中（上传中）、错误（上传失败）；核对要点 1–6 | 2.2、2.4、3.3、4.2、5.1 标 `SC-3`（3.3 `_UI: SC-3`） | 实现：`notifications-section.tsx:36-44,109-161,211-289`（`uploading` / `uploadLocks` 与 `KEY.uploading`）、`settings-field-row.tsx:237-259`、`shared/config.ts:42-50`；测试：`settings.spec.tsx:262-300,343-569,571-686`、`copy-audit.spec.ts:437-444`；实机截图 `verify-shots/sc3-app-notification-dark.png`（默认态，复用）、`verify-shots/sc3-uploading-dark.png`（上传中态，本轮实机）对稿面 `03-session-notification.html`（`verify-shots/03-design-all-states.png`） | 对齐；默认态与上传中态均有一致实机观感（见 VISUAL_CHECK） |

- `_UI:` 覆盖齐全性：所有触及屏结构 / 行为改动的任务均带 `_UI:` 标注（2.1、2.2、2.4、3.1、3.2、3.3、4.1、4.2、5.1）；2.3（共享 `prepareSave` 钩子，无独立界面）经 3.2 / 4.1 / 4.2 在 SC-2 内核到；4.3（文档）与 4.4（构建 / 冒烟）不承载屏改动。SC-1 / SC-2 / SC-3 在 `tasks.md` 与 `ui-design.md` 屏清单 / 覆盖矩阵中均出现，无未知屏 ID。
- 保存 / 草稿 / 恢复默认语义三屏无回退：三屏保存仍经宿主 `SettingsForm` 与共享 `PluginConfigPage`，草稿只进字段面不写盘，恢复默认只改草稿；证据同 COVERAGE 5.2（figma `integration-save.spec.tsx:424-539`、open-design `register.spec.tsx:316-446`、notifications `settings.spec.tsx:270-300,437-513`、shared `plugin-config-page.spec.tsx:360-531,739-860`）。
- 差异登记：`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`（状态 `已完成`：SC-3 上传中态已按方案 A 补实现并经实机复现关闭；三条非阻断观察保留在该文件 §2.2：已上传 / 清除按钮文字口径、`ActionRowProps` inline 片段 `title?` 表述、shared 测试陈旧标题）。

## VISUAL_CHECK

部署方式（隔离，不触碰用户 `~/.dsh` 生产 profile）：

- 最终复验使用新隔离 `DSH_HOME=/tmp/dsh-config-page-form-verify-20261216`（独占临时目录，未复用旧 `/tmp/dsh-config-page-form-verify`）；以 `PATH` 前缀执行 `pnpm install:local --profile web`，8 个包全部装入隔离 profile（`task-back/validate-upload-state-install.log`，`INSTALL_RC=0`）。
- 启动 `DSH_HOME=/tmp/dsh-config-page-form-verify-20261216 dsh --profile web --port 0 --no-open`，可访问 URL：`http://127.0.0.1:63740/?token=***`（token 已掩码；启动日志 `task-back/validate-upload-state-web-start.log`）。
- 浏览器：chrome-devtools MCP 打开该实例 → 侧栏「插件」→ 8 个插件全部在 roster（含声音提醒 v0.16.0）；进入声音提醒包详情页配置节，与稿面 `01-figma-mcp.html`、`02-open-design-mcp.html`、`03-session-notification.html` 对照：SC-1 / SC-2 复用旧实机截图 `verify-shots/sc1-app-figma-dark.png`、`sc2-app-open-design-dark.png`（本补丁未改两屏代码，本轮未重拍）；SC-3 默认态复用补丁后旧截图 `verify-shots/sc3-app-notification-dark.png` 并在本轮隔离实例初始快照复核（试听 / 上传均可用、无「上传中…」）；SC-3 上传中态为本轮实机新证据 `verify-shots/sc3-uploading-dark.png`。
- 上传中态复现方法（不改生产代码，只做浏览器侧临时桩）：在页面内把 `IDBDatabase.prototype.transaction` 替换为永不触发回调的假事务，再对「完成」事件行的隐藏 `input[type=file]` 选择一份 1034 字节 `audio/mpeg` 的 `.mp3` 占位文件（`DataTransfer` 触发 `change`）；上传 Promise 保持挂起，React 组件进入上传中态。
- 实机断言（页面 DOM 实测）：上传中「完成」行按钮「试听」禁用、按钮「上传中…」禁用、该行开关仍可用（`aria-checked=true` 且未禁用）；「提问」「授权」行按钮仍为「试听」「上传」且未禁用、开关可用；截图见 `verify-shots/sc3-uploading-dark.png`。
- 完成核对后已结束该隔离实例（`job_kill`，端口 63740 无监听，`curl` 返回 000），未触碰用户 `~/.dsh` 生产 profile。

逐屏观感对照结论：

| 屏 | 实机观感 vs 稿面 | 结论 |
| --- | --- | --- |
| SC-1（figma） | 配置节自上而下为「配置」节标题 →「启用」（开关右对齐、恢复默认、启用说明）→「连接测试」（左标题 + 状态点与状态句、右侧唯一「测试」按钮）→「使用前置」提示块（带边框卡、标题与正文分档、Release 链接、端口提示）→「保存」；无段落标题、无状态徽章、无第二份状态；与稿面 01 浅 / 深两态配置节结构、字号档位、间距、圆角、卡片形态一致。实机当前桥未启动显示「状态未知：桥还没启动…」，稿面样张显示「已连接」属运行态差异，非结构差异 | 观感一致（复用旧截图） |
| SC-2（open-design） | 配置节只有「启用」字段（唯一恢复默认、带说明）+「连接测试」操作行（标题、状态点与状态句、右侧「测试」）+「保存」；无配置原文 / 粘贴说明 / 端点读数 / 同步 / 状态徽章；与稿面 02 结构、排布、组件形态一致；实机当前未配置显示「未配置：没有读取到 Open Design 的安装信息…」，稿面样张显示已连接 / 已停用，属运行态差异 | 观感一致（复用旧截图） |
| SC-3（声音提醒） | 默认态：音量滑块（0–100、`80%` 读数、恢复默认、无说明句、无独立试听行）+「完成 / 提问 / 授权」三行开关与行内「试听 / 上传」同排、无说明句 +「保存」；与稿面 03 默认态 / 上传失败态结构、排布、组件形态一致（复用补丁后截图并在本轮隔离实例复核）。上传中态：本轮以浏览器临时桩挂起上传 Promise 复现，该行「试听」禁用 +「上传中…」禁用、其它两行仍为「试听 / 上传」可点、开关不禁用，与稿面 `03-session-notification.html:225-237` 的「上传中」样张一致；截图 `verify-shots/sc3-uploading-dark.png` | 观感一致；上传中态已补齐 |

- 观感限制：实机仅观察默认深色主题（应用环境默认深色），未单独切换浅色主题截图；浅 / 深两态结构一致性依据稿面样张与共用 `--dsw-*` token 的源码核对（两包卡 CSS 无硬编码色值）。
- 无阻断：本机 dsh CLI 可用（应用自带 CLI）、安装与启动成功、页面可访问；上传中态可复现。

## OWNERSHIP

- **LOCAL（本仓）**：
  - SC-3 上传中态差异已按方案 A 补实现并经实机复现关闭（`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md` 状态 `已完成`）。
  - `docs/todo/20261216-配置页表单修订SC-3上传中态差异.md` §2.2 三条文字口径观察（`ActionRowProps` 片段 `title?`、已上传 / 清除文字、shared 测试标题）。
- **UPSTREAM（宿主 / 外部）**：无本 spec 引入的上游阻断项；宿主按包配置槽不下发插件行启用态仍是既有已登记缺口（`docs/limits/open-design-mcp.md` 既有登记，不在本 spec 范围）。
- **UNCLEAR**：无（SC-3 上传中态按方案 A 归本仓实现并已实机复现关闭，不属上游）。

## BLOCKED_TASKS

无（5.1 校验完成，结论 `GO`；SC-3 上传中态已关闭）。

## REMEDIATION

无（SC-3 上传中态差异已由方案 A 补实现并经实机复现、最终全量门禁与启动冒烟关闭；剩余三条非阻断文字观察维持登记，不阻断 `GO`）。

## 证据路径

- 全量门禁原始日志：`task-back/validate-full.log`（首行 `RC=0 ｜ FAILURES=无`，末行 `0`，1134 行；9/9 项通过，9 包 284 files / 5559 tests）。
- 运行时构建 / 冒烟：`task-back/validate-upload-state-smoke.md`、`task-back/validate-upload-state-smoke.log`（首行 `RC=0 FAILURES=无（pnpm -r build RC=0 / pnpm smoke RC=0）`，末行 `0`，304 行；8 插件激活、零降级、URL 可达）。
- 隔离部署日志：`task-back/validate-upload-state-install.log`（8 包装入隔离 profile，`INSTALL_RC=0`）；隔离服务启动日志：`task-back/validate-upload-state-web-start.log`（token 已掩码）。
- 观感截图：`task-back/verify-shots/sc3-uploading-dark.png`（本轮实机上传中态）、`sc3-app-notification-dark.png`（默认态，补丁后旧截图复用并在本轮初始快照复核）、`sc1-app-figma-dark.png`、`sc2-app-open-design-dark.png`（复用）、`01-design-light-dark.png`、`02-design-config.png`、`03-design-all-states.png`（稿面截图，本地执行材料，不入库）。
- 上传中态补丁回执 / 评审：`task-back/impl-upload-state.md`、`task-back/review-upload-state.md`。
- 任务回执：`task-back/impl-5.1.md`、`task-back/impl-5.2.md`；差异登记：`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`（已完成）。
- 前序证据复用：`task-back/impl-2.4.md` … `impl-4.4.md`、`review-*.md`、`impl-*.log`、`task-back/baseline.sha`。
