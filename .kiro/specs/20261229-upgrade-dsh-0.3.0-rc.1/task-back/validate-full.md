RC=0 ｜ 失败清单：无（31 条需求无未满足项；真机观测边界见 §2）
结论：GO

# 任务 7.1 需求覆盖矩阵与一致性核对（最终）

判据：最终代码（`e8fbf66` + 通知完成事件修复）上 `pnpm check:all` 一次完整运行为 `RC=0`、15/15 项通过（`task-back/verify-full.md` / `verify-full.log`，9 包 289 文件 / 5683 用例）；最终 HEAD 冒烟 `pnpm smoke` RC=0（`verify-smoke-final.md`）；第 6 轮真实 GUI 复验（`verify-gui-r6.md`）确认 8 插件 active、真实会话完成发声、会话菜单、cost-panel 数值条、Open Design 成功连接与 8 张配置卡。31 条需求均有实现、测试与证据落点；无未满足需求 ID。

## 1. 需求逐条矩阵（1.1–7.4 共 31 条）

| 需求 | 实现位（文件:行 / 符号） | 测试位 / 验证证据 | 判定 |
|---|---|---|---|
| 1.1 | 8 插件包 `package.json` 顶层 `engines.dsh` = `>=0.3.0-rc.1 <0.4.0`；`dsh-plugin-shared` 无该键 | manifest 扫描 9/9；`check:pkg` 25 项 | 满足 |
| 1.2 | 9 包 `engines.node` = `^24.22.3 \|\| >=26.13.1`；`.nvmrc:1` = `24.22.3` | 同上扫描；`check:pkg` | 满足 |
| 1.3 | 宿主包 dev 钉 `0.3.0-rc.1`、peer `>=0.3.0-rc.1 <0.4.0`；`react`/`react-dom` `^19.3.1`；`@types/react*` `~19.3`；`@deepseek-ai/cordis` `~4.2.0`；`@deepseek-ai/schemastery` `~3.20.0` | `check:pkg` 25 项；manifest 扫描实测值 | 满足 |
| 1.4 | `pnpm-lock.yaml`（宿主 0.3.0-rc.1、cordis@4.2.0、schemastery@3.20.0；无 0.2.2-rc.5）；`pnpm-workspace.yaml` overrides | 锁文件计数；`check:pkg`；`verify-boundary.md` §3 | 满足 |
| 1.5 | `engines.dsh` 区间 + 真实 CLI 组合校验 | `verify-smoke-final.md`（最终 HEAD 重跑：0.3.0-rc.1 CLI、8/8 入 roster、零未激活、HTTP 303）；`check:host` 6 项 | 满足 |
| 2.1 | 47 个 `JSX.Element` 文件全部自 `react` 取 `JSX` 类型；`Context` 迁至 `@deepseek-ai/cordis` | `verify-full.md` typecheck：9 包 Done、`error TS` 0；`verify-boundary.md` §3 | 满足 |
| 2.2 | 客户端半区构建 + `dsh.client.inject` | `verify-gui-r6.md`：8/8 `fiberPhase=active`，pageerror 0、React 报错 0、`did not activate` 0；build 16 半区 | 满足 |
| 2.3 | 全仓扫描无 `ReactDOM.render` / `findDOMNode` / `unmountComponentAtNode` / `react-dom/test-utils` / `defaultProps`（0 命中） | `verify-boundary.md` §3；typecheck 通过 | 满足 |
| 3.1 | 9 包 manifest 无 `@deepseek-ai/dsh-client-runtime` 与 `...-ui-settings-plugins`（依赖/peer/inject 三处均无） | `check:pkg`；manifest 扫描 | 满足 |
| 3.2 | `packages/*/src`、`tests`、`tsdown-base.ts` 对两已删包 0 命中；平台表 `tsdown-base.ts:34` `PLATFORM_MODULES` 已对齐 | `check:code` 3 项、`check:client` 8 项；build 全绿 | 满足 |
| 3.3 | `ConfigFormSnapshot` 自 `dsh-client-ui-settings/client`；`SessionListState` 自 `api-session-controller/client`；读取口 `client/index.ts:132,148`；会话状态子服务 `uiSession.sessionStatus` 注入（`session-notification/src/client/index.ts` `inject`） | open-in-editor 648 用例；session-notification 273 用例（含 G1e 子服务形态回归）；typecheck | 满足 |
| 3.4 | `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'`（`shared/.../slot-names.ts:8`）经 `behaviors/plugins-config-slot.ts:72` 注入；9 个包 `components/settings/register.ts` 注册；`SETTINGS_PLUGIN_ITEM_SLOT` 在 `src`/`tests` 0 命中、`settings-slot.ts` 已删 | `check:config` 1 项、`check:client` 8 项；`verify-gui-r6.md` 8 卡实开 | 满足 |
| 3.5 | 9 包 `dsh.client.inject` 均为宿主现存客户端包，无已删包 | `check:client` 8 项、`check:pkg` | 满足 |
| 4.1 | `probe.ts:30-36` `probeViaClientHost`、`:57` 默认取用、`:88-101` `toProbeConfig` | `verify-gui-r5.md` / `r6.md`：真机无 OD 端点时结构化失败；打开 Open Design 后 `连接成功 · 22 个工具 · 0.4 s`，测试后「启用」仍 false；`probe.spec.ts:91/280` 覆盖成功/缺席 | 满足 |
| 4.2 | `runProbe` 捕获 + `withDeadline`、单次日志、不注册工具（`probe.ts:40-86`） | 真机观察结构化失败不含外抛（r5/r6）；三项不变量（不注册工具/不影响已注册连接/日志不含 env）由 `probe.spec.ts:231/244` 单测覆盖（宿主无 `tools/list`/`mcpManager/list` 只读端点，无法直接读取，详见 §2） | 满足（不变量单测） |
| 4.3 | `open-in-editor/src/client/index.ts:131-136`（configForms 可选读）、`:148`（sessions）、`:163-166`（设置卡早退前注册）、`menu/register.ts:21,53` | `verify-gui-r5.md`/`r6.md`：会话行与会话头「更多操作」均有「打开方式」及访达/VS Code/GitHub Desktop/Ghostty/终端/复制目录；关闭开关保存重载后两处本包入口消失、恢复默认回归；`client-index.spec.ts` / `session-path.spec.ts` 全绿 | 满足 |
| 4.4 | `index.ts` 早退顺序（服务出口与设置卡先于早退、缺服务按默认值成页、不抛） | `client-index.spec.ts:341,392,867,895-896` + sessions 缺席 fail-open 用例（648 用例全绿）；真机无法在不弄崩宿主自身 UI 的前提下制造 `configForms` 缺席（详见 §2） | 满足（单测 fail-open） |
| 4.5 | 未改配置键/命令/工具名/槽名/文案语义（字典键与字段表沿用） | 5683 用例全绿（各包 i18n 与配置测试）；`verify-gui-r6.md` 8 卡逐张核对；`check:docs` 12 项 | 满足 |
| 5.1 | —— | `verify-full.md`：最终全量 `check:all` RC=0，15/15 通过（log 末段） | 满足 |
| 5.2 | —— | 9 包 289 文件 / 5683 用例 passed，含 cost-panel 2003（R10 预热、W8 `act` 包裹）、session-notification 273（G1e 新增子服务装配回归） | 满足 |
| 5.3 | `tsdown-base.ts:34,49`（`PLATFORM_MODULES`/`CLIENT_EXTERNALS`） | build 16 半区；`verify-build.md`（平台表外外部依赖 0 项、React 未内联） | 满足 |
| 5.4 | `scripts/base/install/shared.mjs:32` `REPO_ROOT='../../..'` | `verify-smoke-final.md`（最终 HEAD 重跑：6/6 步、8 条目激活、零未激活、HTTP 303） | 满足 |
| 5.5 | —— | `verify-gui-r6.md`：8 张配置卡全部重开正常；cost-panel 侧栏 `data-strip=quota`、`count=1`、`deepseek-official 01:21 余额 ¥73.33`；真实会话完成 2 轮触发 Web Audio `createBufferSource/start`（starts 0→1→2，试听对照 3），通知完成事件 PASS；控制台 pageerror 0、React 报错 0 | 满足 |
| 5.6 | probe / editor 同 4.1–4.3 | `verify-gui-r6.md`：OD 成功连接（22 工具/0.4 s）、会话/工作区菜单与开关闭环、8 卡实测；`verify-gui-r5.md` 保留初始结构化失败记录 | 满足 |
| 6.1 | 根 `README.md:78-79` 与 `README.en.md`、8 包中英 README 共 18 个文件写入 `24.22.3` / `^24.22.3 \|\| >=26.13.1` / `>=0.3.0-rc.1 <0.4.0` | 扫描：18 文件命中新区间、`0.2.2-rc.5` 0 命中；`check:docs` 12 项 | 满足 |
| 6.2 | `docs/limits/open-design-mcp.md:20-25`（区间与 `mcpClientHost.probe` 口径）、`plugin-shared.md:10,22`（槽常量表）、`figma-mcp`/`open-in-editor`/`cost-panel`/`ui-plus` 同批 | `check:docs` 12 项；扫描：limits 内无已删包/旧槽现行描述 | 满足 |
| 6.3 | README / limits / `docs/projects/internal-contracts/**` 无「已删包或 `settings.plugin.item` 为现行能力」条目 | 扫描：`README*`、`docs/limits/*` 命中 0；残留仅在规则面（`docs/standards/03-源码模块与类型.md:112`、`scripts/oxlint-plugin-dsh/r-code-platform-imports.mjs:23`）与历史 `docs/todo/**` | 满足（附观察，§3#7） |
| 7.1 | 9 包 `version` 与基点一致（0.1.2 / 0.2.0 / 0.0.0）、无 changeset、无发布/推送改动 | `verify-boundary.md` §1 | 满足 |
| 7.2 | 规则面：`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`、`docs/standards/**` 其他文件未改 | `verify-boundary.md` §2 + §6「规则面例外」（用户 2026-12-29 批准 `docs/standards/05-测试与能力降级.md` 降级点登记表新增 3 行） | 满足（含已批准例外） |
| 7.3 | 除本 spec 外其他 `.kiro/specs/**` 的 requirements/design/tasks/brief 未改 | `verify-boundary.md` §2 | 满足 |
| 7.4 | 单一基线：无 0.2.2 兼容分支/双矩阵；锁内 `0.2.2-rc.5` 0 命中；`0.2.2` 仅历史 `docs/todo/20261214-配置页对照设计稿缺陷.md` 一条 | `verify-boundary.md` §3.1–3.4 | 满足 |

## 2. 未满足 / 验证边界

**未满足需求 ID：无。**

以下两项无法在真机直接观测，已由对应单元测试与真机可观测部分组合覆盖，不构成未满足项：

| 需求 | 为什么真机不可直接观测 | 已有一线证据 |
|---|---|---|
| 4.2 的三项不变量 | 宿主无 `tools/list`、`mcpManager/list` 只读端点（实测 404），真机只能直接读到「结构化失败」；无法在外部读取「未注册工具/未影响已注册连接/日志无 env」 | 真机结构化失败：`verify-gui-r5.md`（spawn 阶段失败）与 `r6.md`（成功路径）；三项不变量：`probe.spec.ts:231`（探测期间管理器与取值入口零调用）、`:244`（单条日志且不含 env）、`:280`（不外抛）；本轮未新增代码分支 |
| 4.4 的真实服务缺席 | 禁用 `ui-settings` 会让宿主本体 UI 崩溃（host 自身的 locale/theme/account 依赖 configForms），无法在不破坏宿主的前提下构造缺席场景 | `client-index.spec.ts` 的缺 `configForms` / `sessions` fail-open 用例（真实 Cordis 装配语义，648 用例全绿）；`client/index.ts` 早退顺序未变 |

**已解决的失败记录**：第 5 轮真机发现通知完成事件无声（`verify-gui-r5.md`，RC=1）。根因是 `sessionStatus` 在 0.3.0-rc.1 为独立子服务 `uiSession.sessionStatus`，而 `dsh-session-notification` 的 `inject` 未声明；修复后加 0.3.0-rc.1 形态装配回归（`client-inject.spec.ts` G1e），第 6 轮真机完成事件发声通过（`verify-gui-r6.md`，RC=0）。

## 3. 跨任务一致性核对（实现 / 测试 / 文档三处）

| # | 契约 | 核对结果 |
|---|---|---|
| 1 | 配置页槽位 `plugins.bundle.config` | 一致：常量 `slot-names.ts:8` ↔ 注入 `plugins-config-slot.ts:72` ↔ 9 个包 `register.ts` ↔ 测试 ↔ `docs/limits/plugin-shared.md:10,22` |
| 2 | `ConfigFormSnapshot` | 一致：实现与测试同取 `@deepseek-ai/dsh-client-ui-settings/client`；全仓无 `ConfigSnapshot` 残留；旧名 `SettingsScopeSnapshot` 注释已改 `ConfigFormSnapshot<T>` |
| 3 | 槽位模块 `/client` | 一致：9 处 `@deepseek-ai/dsh-client-ui-slots` 导入全部 `/client`；`ui-primitives` 值导入仍取包根 |
| 4 | `export const inject` ↔ `dsh.client.inject` | 一致且有意区分：客户端 `inject` 列服务名，manifest `inject` 列平台包名；session-notification 的 `inject` 现含 `uiSession.sessionStatus`（与 `ui-workspace`/`ui-conversation` 等宿主消费方一致），4.2 不变量与缺服务 fail-open 单测覆盖 |
| 5 | `mcpClientHost` 探测 | 一致：实现 `probe.ts:35,88-101` ↔ 测试 `probe.spec.ts` ↔ 文档 `docs/limits/open-design-mcp.md:22-25`；真机成功/失败双路径见 r5/r6 |
| 6 | Node / DSH 区间 | 一致：9 包 `engines` + `.nvmrc` = `24.22.3` ↔ `README.md:78-79` ↔ `docs/limits/open-design-mcp.md:20` ↔ `verify-smoke-final.md` 真机（Node v24.22.3 / CLI 0.3.0-rc.1） |
| 7 | 文档现行描述 | 一致：`README*` 与 `docs/limits/*` 无已删包 / `settings.plugin.item` 的现行描述（0 命中）；规则面仍留已删包表述（`docs/standards/03:112`、`r-code-platform-imports.mjs:23`），属另立规则面 spec 的观察项 |
| 8 | 降级点登记 ⇄ 读取口 ⇄ 覆盖标记 | 一致（用户批准例外）：`docs/standards/05` 3 行 ↔ `probe.ts:35`、`open-in-editor/src/client/index.ts:132,148` ↔ 2 个 spec 文件的 `// degrade:` 标记；`check:test` 5 项通过 |
| 9 | 通知状态服务 `uiSession.sessionStatus` | 一致：`session-notification` 注入名单 ↔ 测试替身同时提供 `uiSession` 与 `uiSession.sessionStatus`（含真实 `Service` tracker 形态 G1e）↔ `docs/limits/session-notification.md`「`ctx.uiSession.sessionStatus`（dsh ≥ 0.1.6-alpha.2）」；第 6 轮真机完成事件发声 |

## 4. design.md 组件与契约端到端落点

| 组件 | 落点核对 |
|---|---|
| CompatBaseline | 有落点：9 包 manifest + `.nvmrc` + `pnpm-workspace.yaml` overrides + `pnpm-lock.yaml`（0.3.0-rc.1、0.2.2-rc.5 0 处）；交付边界见 `verify-boundary.md` §1–§6 |
| ClientRuntimeSurface | 有落点：47 个 `JSX.Element` 文件自 `react` 取 `JSX`；`Context` 迁至 `@deepseek-ai/cordis`；`ui-slots`→`/client` 9 处；`tsdown-base.ts:34` 平台表；5 个死槽位文件已删；`SETTINGS_PLUGIN_ITEM_SLOT` 0 命中；session-notification 补 `uiSession.sessionStatus` 注入 |
| ProbeAdapter | 有落点：`probe.ts:30-36` + `:57`（`deps.probeServer` 注入保留）+ `:88-101`；`probe.spec.ts`；r6 真机成功（22 工具/0.4 s）与 r5 真机结构化失败 |
| EditorConfigReader | 有落点：`open-in-editor/src/client/index.ts:131-136`、`:148`、`:163-166` + `menu/register.ts:21,53`；`client-index.spec.ts`（648 用例）、`session-path.spec.ts`、`menu/service.spec.ts:137`；r6 会话/工作区菜单 |
| VerificationHarness | 有落点：`shared.mjs:32`；`verify-full.md`（最终 15/15、5683 用例）、`verify-smoke-final.md`、`verify-gui-r5/r6.md`、`verify-boundary.md`、`verify-recheck.md` |
| DocsSync | 有落点：根 README 中英、8 包中英 README、`docs/limits/{open-design-mcp,figma-mcp,open-in-editor,plugin-shared,cost-panel,ui-plus,session-notification}.md`、`docs/projects/internal-contracts/**`；`check:docs` 12 项通过 |

## 5. 结论

- 结论 **GO**：31 条需求均有实现、测试与验证证据落点，无未满足需求 ID；全量门禁 15/15、最终 HEAD 冒烟、真实 GUI 会话/菜单/通知/cost-panel/Open Design 连接/8 卡全部通过。
- 4.2 三不变量与 4.4 服务缺席 fail-open 属「真机不可直接观测、由单测覆盖」的两项边界说明（§2），不是未满足项。
- 需求 7.2 的例外已如实记入（用户 2026-12-29 批准 `docs/standards/05-测试与能力降级.md` 新增 3 行降级点登记；规则面其他文件未改，见 `verify-boundary.md` §6）。
- 后续建议：另立规则面 spec 收口 `docs/standards/03` 与 oxlint 平台导入表中已删包存量表述；4.2/4.4 若未来宿主提供只读端点/可隔离服务缺席，可追加真机观测。

退出码 0
