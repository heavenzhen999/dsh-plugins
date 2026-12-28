RC=0 ｜ 失败清单=无

# 任务 5.1 全量套件与覆盖矩阵

## 全量结果

- 命令：`pnpm check:all > .kiro/specs/20261228-open-in-editor-session-menu/task-back/verify-full.log 2>&1; rc=$?`（worktree 根执行一次，完整输出未裁剪）
- 日志：`task-back/verify-full.log`（911 行；末段 `check:all 通过（15 项）`；本批新增 md 之外工作区无改动）
- RC：0；失败数：0
- 逐段结果：

| 项 | 结果 |
| --- | --- |
| lint | ok |
| fmt:check | ok |
| check:repo | ok |
| check:pkg | ok |
| check:code | ok |
| check:docs | ok |
| check:test | ok |
| check:host | ok |
| check:client | ok |
| check:config | ok |
| check:gov | ok |
| check:rule-cases | ok |
| typecheck | ok |
| test | ok |
| build | ok |

- 包级测试汇总（取自 `verify-full.log`）：`dsh-plugin-shared` 22 文件 / 323 测试全过；`dsh-open-in-editor` 36 文件 / 646 测试全过（含 `session-menu-contribution.spec.ts` 24 例、`client-index.spec.ts` 22 例）；其余各包测试、类型检查与构建均通过。
- 工作区核对：运行前后 `git status --porcelain` 为空（`lib/` 等构建产物被忽略，未改动受版本控制文件）。

## 需求覆盖矩阵

| 需求 ID | 验收要点 | 实现位 | 测试位 | 判定 |
| --- | --- | --- | --- | --- |
| 1.1 | 会话头「更多」菜单提供本包入口 | `session-menu-contribution.ts:135-141,143-145`；`client/index.ts:176-200` | `session-menu-contribution.spec.ts:311`；`client-index.spec.ts:633`；真实宿主 `verify-smoke.md:22` | 满足 |
| 1.2 | 会话行/标题菜单提供本包入口 | `session-menu-contribution.ts:128-134,142-145` | `session-menu-contribution.spec.ts:311`；`client-index.spec.ts:633`；真实宿主 `verify-smoke.md:21` | 满足 |
| 1.3 | 有编辑器时呈「打开方式」子菜单、名册顺序、末尾复制、默认态 | `session-menu-contribution.ts:94-125`；`context-menu-register.ts:13-15,21`；共享 `context-menu.ts:42-51` | `session-menu-contribution.spec.ts:426,458,475,502`；`context-menu-register.spec.ts:105,196` | 满足 |
| 1.4 | 选择编辑器打开当前会话工作区（worktree 优先/cwd）并更新默认项 | `session-menu-contribution.ts:85,104-113`；`session-path.ts:47-64`；`editors-api.ts` 默认项缓存 | `session-menu-contribution.spec.ts:378,534`；`session-path.spec.ts:65-81`；`menu-service-integration.spec.tsx:690` | 满足 |
| 1.5 | 「复制目录」把会话工作区路径写入剪贴板 | `session-menu-contribution.ts:64-76` | `session-menu-contribution.spec.ts:602`；真实宿主 `verify-smoke.md:23` | 满足（运行时剪贴板内容未回读，见未满足项残留观测） |
| 1.6 | 无已装编辑器回退为可用「复制目录」、无空白子菜单、不报错 | `session-menu-contribution.ts:93` | `session-menu-contribution.spec.ts:397,416` | 满足 |
| 1.7 | 打开失败呈现可理解提示、无未捕获异常 | `session-menu-contribution.ts:109-110` | `session-menu-contribution.spec.ts:556,574` | 满足 |
| 1.8 | 剪贴板失败呈现可理解提示、无未捕获异常 | `session-menu-contribution.ts:69,72-74` | `session-menu-contribution.spec.ts:611` | 满足 |
| 1.9 | 同一编辑器未完成时重复选择被忽略 | `session-menu-contribution.ts:55,105-113` | `session-menu-contribution.spec.ts:586`；`menu-service-integration.spec.tsx:1051` | 满足 |
| 1.10 | cwd 晚到后按最新工作区信息解析、无需重启 | `client/index.ts:147,157,190`；`session-menu-contribution.ts:46-47,59-64,132` | `session-menu-contribution.spec.ts:365`；`client-index.spec.ts:668`；`menu-service-integration.spec.tsx:958` | 满足 |
| 2.1 | `showMenuItems` 显示名「会话菜单打开方式」/`Session menu Open with`，保留键/默认/保存 | `i18n/index.ts:126,163`；`settings/fields.ts:11-18` | `locales.spec.ts:180`；`open-in-editor-fields.spec.ts:31-43`；`settings-card.spec.tsx:108,203` | 满足 |
| 2.2 | 设置说明更新为双菜单且与工作区开关独立、无「覆盖官方」表述 | `i18n/index.ts:127-128,145-146,164-165,182-183` | `locales.spec.ts:173,180`；`settings-card.spec.tsx:203`；`locale-meta.spec.ts:52` | 满足 |
| 2.3 | 开关关闭隐藏两处入口与「复制目录」 | `client/index.ts:176-200` | `client-index.spec.ts:470,585,613,738`；`menu-service-integration.spec.tsx:922` | 满足 |
| 2.4 | 重新开启后恢复入口、无需重启宿主/会话 | `client/index.ts:194-199` | `client-index.spec.ts:738`；`menu-service-integration.spec.tsx:922` | 满足 |
| 2.5 | 两开关显隐与内容互不影响 | `client/index.ts:176-200,203-226`（两个独立 effect） | `client-index.spec.ts:470,613,738`；`menu-service-integration.spec.tsx:922` | 满足 |
| 2.6 | 双关时设置卡可访问并可重新开启 | `client/index.ts:163,166` | `client-index.spec.ts:585`；`menu-service-integration.spec.tsx:851`；`settings-card.spec.tsx:108` | 满足 |
| 3.1 | 不修改官方 `open-in-app` 启用状态、不写停用配置 | `cordis.patch.yml:1-10`；client 代码无官方状态读写 | `cordis-patch.spec.ts:10-21`；真实宿主 `verify-smoke.md:28` | 满足 |
| 3.2 | 与官方同时启用时官方打开入口/文件树/文档预览/交付物按钮/快捷键可用 | `cordis.patch.yml:1-10`（移除 `ui-open-in-app` 停用块） | `cordis-patch.spec.ts:10`；真实宿主 `verify-smoke.md:24,39`：会话入口/文件树/文档预览/快捷键已核对，**交付物文件动作按钮未目视核对** | **未验证**（运行时缺口，见未满足项） |
| 3.3 | 两方入口同时出现、均可见可展开可执行、互不覆盖 | `session-menu-contribution.ts:20-23,142-145`；`cordis.patch.yml` | `menu-service-integration.spec.tsx:996`；真实宿主 `verify-smoke.md:21-23` | 满足（官方入口动作经快捷键同一链路核对） |
| 3.4 | 手动停用官方后本包入口继续可用、官方入口消失 | `session-menu-contribution.ts`（独立贡献，不读取官方状态）；`cordis.patch.yml` | `cordis-patch.spec.ts:10`；真实宿主 `verify-smoke.md:29-31` | 满足（停用经临时 profile patch 模拟，见未满足项说明） |
| 3.5 | 始终按本包开关决定显隐、不自动检测/隐藏/停用任一方 | `client/index.ts:169-170,176-200`；`session-menu-contribution.ts`（无官方插件引用） | `client-index.spec.ts:585,613,738`；`verify-smoke.md:28` | 满足 |
| 4.1 | 宿主菜单能力缺失时不崩溃、不注入替代菜单项 | `client/index.ts:51-62,169-170` | `client-index.spec.ts:500,569,860` | 满足 |
| 4.2 | 卸载摘除会话菜单贡献、无残留监听/观察者/回调 | `client/index.ts:195-199`；`session-menu-contribution.ts:147-151` | `client-index.spec.ts:540,793`；`session-menu-contribution.spec.ts:327` | 满足 |
| 4.3 | 菜单关闭/注销/卸载取消未完成准备、异步结果不生效 | `session-menu-contribution.ts:84,87,91,148-150` | `session-menu-contribution.spec.ts:627,640,660,700` | 满足 |
| 4.4 | 注销/卸载后失效动作不执行且不报错 | `session-menu-contribution.ts:71,73,105` | `session-menu-contribution.spec.ts:684`；`client-index.spec.ts:793`；`menu-service-integration.spec.tsx:1051` | 满足 |
| 4.5 | 重复卸载/重复注销幂等、无重复条目 | `session-menu-contribution.ts:148-151`；`client/index.ts:195-199` | `session-menu-contribution.spec.ts:327`；`client-index.spec.ts:540,793` | 满足 |
| 4.6 | 同一菜单重复打开只呈现最新一次准备结果 | `session-menu-contribution.ts:84-91` | `session-menu-contribution.spec.ts:671` | 满足 |
| 5.1 | 工作区菜单/名册/探测/启动/默认项/内联图标行为不变 | `workspace-menu-contribution.ts`（未改动）；`editors-api.ts`（未改动）；`context-menu-register.ts:13-18,55-75` | `workspace-menu-contribution.spec.ts:239-577`；`editors-api.spec.ts`；`open-in-app-menu.spec.tsx`；`verify-full.log` 全绿 | 满足 |
| 5.2 | 跨插件复用的打开、复制、默认态与失败提示不变 | `open-in-app-menu.tsx`（仅注释同步）、`service.ts`、`editors-api.ts` | `open-in-app-menu.spec.tsx:165-689`；`service.spec.ts`；`service-face.spec.tsx`；`menu-service-integration.spec.tsx:548-791`；`dsh-git-worktree` 测试全绿 | 满足 |
| 5.3 | 文档同步新入口/共存/手动停用/新文案并删旧口径 | `README.md:5,61-62,88,99-100`；`README.en.md:73,127,130`；`docs/limits/open-in-editor.md:17-19,23-27,68-70`；`docs/projects/internal-contracts/open-in-editor.md:90-92,114`；根 `README.md:13`；共享 `README.md:86,93`/`README.en.md:94,101`；`docs/standards/05-测试与能力降级.md:192-194` | `locale-meta.spec.ts:38-52`；`verify-static.md` 全表一致 | 满足 |
| 5.4 | 测试覆盖两个入口、回退、失败提示、开关、取消/注销、共存与旧入口移除 | `session-menu-contribution.spec.ts:310-709`；`client-index.spec.ts:633-857`；`menu-service-integration.spec.tsx:548-1090`；`cordis-patch.spec.ts:9-21`；`context-menu-register.spec.ts:105-217`；`locales.spec.ts:180` | `verify-full.log`：本包 36 文件 / 646 测试全过 | 满足 |
| 5.5 | 类型检查、测试与全仓门禁通过，不改官方插件或宿主源码 | 未改动官方插件与宿主源码；`package.json` 仅 description（版本仍 `0.1.1`） | `pnpm check:all` 15/15（`task-back/verify-full.log`，RC=0） | 满足 |

## 未满足项

- **3.2（未验证，运行时缺口）**：官方 `ui-open-in-app` 的交付物文件动作按钮（`deliverables.file.actions` 槽渲染出的打开按钮）未在真实宿主 UI 目视核对。原因见 `verify-smoke.md:12,37-38`：隔离 profile 没有真实交付回合（缺少 `deliverables/presented`），也未登录或配置模型凭据以产生真实交付物。**缺失验证步骤**：在隔离 profile（临时 `DSH_HOME`/`HOME`）中产生或注入一个真实交付回合，打开交付物面板/文件动作区，目视确认官方交付物文件动作按钮存在且可点击。该需求其余部分（官方会话打开入口、文件树、文档预览、快捷键）已在真实宿主核对（`verify-smoke.md:21-24,39`）。
- 其他已披露的运行时残留观测（均记入 `verify-smoke.md:38-41`，属未验证/替代验证，不是已证实的实现缺陷）：
  - 1.5：真实宿主点击「复制目录」后菜单关闭、无控制台错误、无失败提示，但浏览器剪贴板读取权限被拒，未回读剪贴板内容；单元测试 `session-menu-contribution.spec.ts:602` 已断言 `writeClipboard` 收到解析后的会话工作区路径。
  - 3.3：官方会话菜单项本身未单独点击；官方动作链路经官方快捷键 `Meta+Shift+O` → `POST /open-in-app/open → 200` 核对（`verify-smoke.md:39`）。
  - 3.4：手动停用经临时 profile 的 `disabled: true` patch 模拟，未点击插件列表 UI 按钮（`verify-smoke.md:32`）。
- 实现与测试无已知不符合项；除 3.2 运行时缺口外，32 条需求均有实现位、测试位或静态证据。

## 跨任务一致性核对

| 契约口径 | 实现位 | 测试位 | 文档位 | 结论 |
| --- | --- | --- | --- | --- |
| 会话双目标 `session`/`sessionHeader`、同 id `dsh-open-in-editor.openWith`、order 500 | `session-menu-contribution.ts:20-23,128-145` | `session-menu-contribution.spec.ts:311` | `README.md:5,61`；`limits/open-in-editor.md:27,70`；`internal-contracts/open-in-editor.md:90` | 一致 |
| 父动作无 `run`、子项按名册顺序、默认态变体、复制子项末尾带分隔 | `session-menu-contribution.ts:94-125` | `session-menu-contribution.spec.ts:426-530` | `internal-contracts/open-in-editor.md:90`；`README.md:5` | 一致 |
| 开关显示名/说明/双开关独立、无旧「覆盖」口径 | `i18n/index.ts:126-128,145-146,163-165,182-183`；`client/index.ts:176-226` | `locales.spec.ts:173,180`；`settings-card.spec.tsx:203`；`client-index.spec.ts:613,738` | `README.md:99-101`；`README.en.md:127,130`；`limits/open-in-editor.md:70`；`internal-contracts/open-in-editor.md:91,114` | 一致 |
| 官方共存、手动停用、历史 profile 已物化停用行说明 | `cordis.patch.yml:1-10` | `cordis-patch.spec.ts:10-21` | `README.md:62`；`README.en.md:73`；`limits/open-in-editor.md:17-19,68`；`internal-contracts/open-in-editor.md:92` | 一致 |
| 路径优先级（显式 → worktree → 会话 cwd）、cwd 注入与观察源 | `session-path.ts:47-64,82-93`；`client/index.ts:147,157,190` | `session-path.spec.ts:65-81`；`session-menu-contribution.spec.ts:365,378`；`client-index.spec.ts:668` | `limits/open-in-editor.md:23-27`；`internal-contracts/open-in-editor.md:90,104-107` | 一致 |
| 失败反馈：打开失败 `notify`、复制失败抛错并带 `failureLabel` | `session-menu-contribution.ts:64-76,104-113` | `session-menu-contribution.spec.ts:556,574,611` | `limits/open-in-editor.md:41,48`；`internal-contracts/open-in-editor.md:95-97` | 一致 |
| 取消/注销/幂等：注销后空数组、旧动作不执行、重复注销无副作用 | `session-menu-contribution.ts:84-91,147-151` | `session-menu-contribution.spec.ts:327,627-709` | `internal-contracts/open-in-editor.md:90` | 一致 |
| 旧会话头槽位/旧 Seat 退役；共享槽使用方清单 | 无 `open-in-app-menu-seat.tsx`；`register.ts:1-61` 无旧槽 | `client-index.spec.ts:633` | 包 README/limits/内部契约仅描述 `session`/`sessionHeader`；共享 `README.md:86,93`、`README.en.md:94,101` 使用方仅 `dsh-git-worktree` | 一致 |
| 能力降级登记行号与实际代码位置一致 | `client/index.ts:155,169`；`host/index.ts:46` | `docs/standards/05-测试与能力降级.md:192-194` 登记失败点对应用例 | `docs/standards/05-测试与能力降级.md:192-194` | 一致 |
| 旧口径残留检查 | 包 `src/` 与 `docs/` 无 `OpenInAppMenuSeat`/`open-in-app-menu-seat`/旧槽引用 | — | 旧「覆盖官方」口径零命中（仅共存表述「互不覆盖」）；`docs/todo/20261126-配置聚合待迁移.md:208,269` 仍提旧槽与 `OpenInAppMenuSeat` | **FYI（范围外既有 TODO，非未满足项）** |

- 与任务 4.2 的 `task-back/verify-static.md` 结论交叉核对：本次抽查的行号与口径一致，无相矛盾处。
- FYI 说明：`docs/todo/20261126-配置聚合待迁移.md` 是范围外既有 TODO 清单，其 `:208`、`:269` 对旧槽与旧 Seat 的引用不属本特性契约文档，本次不改动，也不作为未满足项；旧 spec 产物按边界不修改。

## 设计端到端对齐核对

| design.md 组件/文件 | 代码落点 | 结论 |
| --- | --- | --- |
| SharedContextMenuContract（`context-menu.ts` / shared `index.ts`） | `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts:20-30,42-51`（`SessionMenuTarget`、`session` 映射、`children`）；`src/client/index.ts:71` 转出类型；共享测试 `tests/client/contracts/client-entry.spec.ts:52,69-83` | 落点齐（类型与测试同步） |
| SessionMenuContribution（`session-menu-contribution.ts`，新增） | `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts:20-152`（ID/ORDER、可观察源、路径解析、动作树、失败/去重、双目标注册、幂等注销）；`tests/.../session-menu-contribution.spec.ts`（24 例） | 落点齐 |
| ClientCompositionRoot（`client/index.ts`、`menu/register.ts`） | `client/index.ts:49,123-227`（inject、字典/服务/设置卡早退前、`sessionCwd` 与 `sessionsSource`、会话/工作区两个独立 effect、fail-open）；`menu/register.ts:8-58`（`SessionMenuSettingsView`、读取开关）；测试 `client-index.spec.ts`（22 例）、`menu-service-integration.spec.tsx` | 落点齐 |
| SessionPathResolver（`behaviors/session-path.ts`） | `session-path.ts:28-96`（deps 代际令牌、注入 `sessionCwd`、worktree 优先、注册表兜底）；组合根注入 `client/index.ts:150-160`；测试 `session-path.spec.ts`（23 例） | 落点齐（行为不变，仅注释同步） |
| ContextMenuIconRegistry（`context-menu-register.ts`） | `context-menu-register.ts:13-21,55-75`（`OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'` 注册通用线稿、既有 key 不变、disposer 回收）；测试 `context-menu-register.spec.ts:96-217` | 落点齐 |
| SettingsCopyAndLocaleMeta（`i18n/index.ts`、`locale/*.json`、`package.json`） | `i18n/index.ts:126-128,145-146,163-165,182-183`；`locale/zh.json:4`、`locale/en.json:4`；`package.json:4`（description 与英文 meta 一致）；测试 `locales.spec.ts`（18 例）、`locale-meta.spec.ts`（6 例）、settings 两文件 | 落点齐 |
| PatchManifest（`cordis.patch.yml`） | `packages/dsh-open-in-editor/cordis.patch.yml:1-10`（仅自身 insert 行，无 `ui-open-in-app`/`disabled: true`）；测试 `cordis-patch.spec.ts:9-21` | 落点齐 |
| WorkspaceMenuContribution（保留） | `workspace-menu-contribution.ts` 未改动；测试 `workspace-menu-contribution.spec.ts`（24 例）全过 | 落点齐 |
| OpenInAppMenuService / EditorsApi（保留） | `open-in-app-menu.tsx` 仅注释同步，`service.ts`、`editors-api.ts` 未改动；测试 `open-in-app-menu.spec.tsx`、`service.spec.ts`、`service-face.spec.tsx`、`menu-service-integration.spec.tsx` 全过 | 落点齐 |
| DocsSet | 包 `README.md`/`README.en.md`、`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md`、根 `README.md`/`README.en.md`、共享 `README.md`/`README.en.md`、`docs/limits/plugin-shared.md`、`docs/standards/05-测试与能力降级.md` 均已更新；`verify-static.md` 核对一致 | 落点齐 |
| TestSuite | 新增 `session-menu-contribution.spec.ts`；更新 `client-index.spec.ts`、`session-path.spec.ts`、`context-menu-register.spec.ts`、`menu-service-integration.spec.tsx`、`open-in-app-menu.spec.tsx`、`locales.spec.ts`、`locale-meta.spec.ts`、`settings-card.spec.tsx`、`cordis-patch.spec.ts` 与共享 `client-entry.spec.ts`；`verify-full.log` 全绿 | 落点齐 |

- File Structure Plan 核对：新增的 `session-menu-contribution.ts` 与对应 spec 存在；计划删除的 `open-in-app-menu-seat.tsx` 已不存在；`session-path.ts` 仅注释改动；`client/index.ts`、`register.ts`、`context-menu-register.ts`、`i18n/index.ts`、`locale/*.json`、`package.json`（仅 description）、`cordis.patch.yml` 均按设计落点。
- 流程 F1/F2/F3 与 Error Handling 落点：路径缺失返回 `[]`（`session-menu-contribution.ts:88`）；无编辑器只回复制（`:93`）；打开失败 `notify`（`:109-110`）；复制失败抛出 `failureLabel` 文案（`:69,74`）；中止以 `AbortError` 拒绝（`:84,87,91`）；注销幂等并双目标回收（`:147-151`）；宿主菜单能力缺失/残缺 fail-open（`client/index.ts:51-62,169-170`）；配置缺失早退但服务与设置卡已注册（`:138-166`）。
- Data Models / Migration 核对：无新增持久化 schema；领域模型动作树深度 2、父动作无 `run`、`sessionHeader` 分隔标记与设计 `:659-661` 一致；历史 profile 停用行不自动清理的迁移限制已写入 `README.md:62`、`limits/open-in-editor.md:19,68` 与 `internal-contracts/open-in-editor.md:92`。
- 边界核对：特性 diff 未改官方插件/宿主源码与版本号（`package.json` 仅 description），未改 `tasks.md` 与旧 spec 产物；`git status --porcelain` 在本次证据落盘前为空。

## 结论

`MANUAL_VERIFY_REQUIRED`

理由：全量门禁 `pnpm check:all` 15/15 通过（RC=0，失败数 0，`verify-full.log`）；32 条需求均有实现位与测试位/静态证据；跨任务三处（实现/测试/文档）一致，design.md 组件、契约、文件结构与流程均有代码落点，未发现真实实现不符合需求或测试失败，因此不是 `NO-GO`。但需求 **3.2** 的官方交付物文件动作按钮未在真实宿主 UI 目视核对（`verify-smoke.md:10-12,37-38`），不能判 `GO`。未满足/未验证需求 ID：**3.2**（决定项）；另记运行时残留观测 **1.5、3.3、3.4**（均有替代证据，见「未满足项」）。补齐 3.2 所需验证后再复判。

0
