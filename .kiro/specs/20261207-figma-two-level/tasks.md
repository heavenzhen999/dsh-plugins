# 实现计划

本 feature 把 `dsh-figma-mcp` 的配置页从包详情页整包卡迁到组件详情页行槽（`plugins.row.config`），同批删除 `config.enabled` 字段、把桥改为懒挂载、把协议体从 7 字段收敛为 6 字段，并按定稿的两级页把组件页收成「验证段 → 状态段 → 说明块」。

**编排**：基线 → shared 行槽注册器（波 1）→ figma 配置/协议退场、懒挂载（波 2，同触 `src/index.ts` 与路由依赖，串行）→ 注册点与组件页（波 3）→ 客户端用例与宿主用例（波 4，两票不共享文件，`(P)`）→ 3081 实测 → 收尾三票（波 5）。shared 必须先落：figma 的注册点与组件页都依赖 `registerRowConfigPage` 与行槽常量。

**路径归属切分**（同一判据不落在两张票上）：shared 的槽名、注册器、导出与共享 README 归 2 号票；figma 的配置值面 / schema / 协议 / 状态路由归 3 号票；挂载、探测、测试路由、host 入口与路由依赖归 4 号票；client 注册点、组件页、i18n、取数面与字段表删除归 5 号票；`tests/client/**` 归 6 号票；`tests/behaviors/**`（3 号票删掉的 config 用例除外）与 `tests/routes/**` 归 7 号票。静态读数在 8 号票复算。

**验收命令形态**：一律 `<cmd> > task-back/logs/<票号>.log 2>&1; echo RC=$?; tail -n 30 <log>`；输出超过 40 行只报 `RC` 与失败条数。全量套件（`pnpm check:all`）在本 feature 生命周期内只跑一次，落点在 9.1；其余票只跑受影响的最小集。`task-back/`（含 `logs/`）由 1 号票建。

**中间态**：3 号票删 schema / 协议字段后，`src/index.ts` 与卡的旧引用会短时红；按 `docs/规范维护.md` 6.4 节用 `--no-verify` 提交并写明承接票（4 号或 5 号），不为让门禁变绿而越界改后续票的文件。4 号票删 `probe.ts` 后，测试路由与依赖面同票改完再提交。

**UI 门**：本 spec 在册两屏 `SC-01`（包详情页一级）与 `SC-20`（组件详情页二级）；涉及界面的票带 `_UI:` 标注。1、3、4、7 号票不触碰屏结构，不标 `_UI`。

- [x] 1. 基线：开工前置与改写前读数
  - 首次在本工作树开工先跑 `pnpm install --frozen-lockfile`；建 `.kiro/specs/20261207-figma-two-level/task-back/`（含 `logs/`）
  - 复跑四条现状读数并落盘：行槽使用数（期望 0）、shared 注册器行数（期望 2 行 / 1 个注册器）、协议 `enabled` 行（期望 `:45` 字段 + `:30` 注释）、`config.enabled|values.enabled`（期望 2 处：`mount.ts:51`、`:144`）
  - 核对宿主契约与票面一致：`slot-contract.ts:167` 的 `plugins.row.config`、`PluginManagerPage.tsx:711` 的 `{ view: 'page', form }`、`config-ledger.ts:36` 的 `rowConfigKey`；签名或 key 形态有变即停并报 BLOCKER，不现场改宿主
  - 核对共享包导出面：`registerBundleConfigPage` 的入参、`ConfigPageTranslate`、`configPageText`、`TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 的签名；行槽注册器只复用这些，不改整包注册器
  - 可观察完成：`task-back/logs/baseline-T01.log` 内可读到四条读数、宿主三处契约的逐行摘录与「一致 / 有变（已停）」结论
  - _Boundary: 仓库基线, 宿主契约（只读）, shared 导出面（只读）_
  - _Requirements: 3.1, 3.4, 3.5, 4.3, 5.2_

- [x] 2. shared：行槽注册器与槽名常量
  - `contracts/slot-names.ts` 新增 `PLUGINS_ROW_CONFIG_SLOT = 'plugins.row.config'`；`client/index.ts` 转出新常量、`registerRowConfigPage` 与相关类型
  - 新建 `behaviors/row-config-slot.ts`：`RowConfigSlotContext` / `RowConfigPageOptions` / `RowConfigCardProps` / `RowConfigViewProps`；注册项 `{ name, key: `${packageName}#${rowId}`, locale: namespace }`，不带 `order`
  - 包装组件：`view === 'summary'` 渲染一行摘要（复用 `CONFIG_PAGE_KEY.summary` 与 `configPageText`），否则渲染卡；不读 `configForms`、不造 `SettingsFormModel`、不挂 `SettingsForm`，接收 `form` 但不消费、不透传
  - 去重与 disposer 照整包槽注册器的外层函数语义：同 ctx 同 key 返回同一引用；disposer 清去重表后重新注册可再次注入
  - 共享包 `README.md` 的「导出 → 使用方」清单登记新导出（`R-2-CM-SHARE-4`）
  - 新建 `tests/client/behaviors/row-config-slot.spec.tsx`：注册 meta 四键、无 `order`、summary/page 两分支、`form` 存在/缺席同形、同 key 两次返回同一函数、disposer 后重注册、页面内无字段行与保存键
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` `RC=0`；`pnpm -C packages/dsh-plugin-shared typecheck` `RC=0`；`grep -rn 'plugins.row.config' packages/dsh-plugin-shared/src` ≥ 1
  - _Boundary: shared slot-names, shared row-config-slot, shared client 导出, shared README, shared tests_
  - _Depends: 1_
  - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.7_
  - _UI: SC-20_

- [x] 3. figma：配置值面与协议退场
  - `src/shared/config.ts` 清空配置值面（`ConfigValues` 无字段、`CONFIG_DEFAULTS` 为空对象），删 `Volatile` import；保留 `ENTRY_ID` / `PACKAGE_NAME` / `PLUGIN_SHORT` / `BRIDGE_*`
  - 重写 `src/behaviors/config.ts` 为空 schema `z.object({})`、`tests/behaviors/config.spec.ts` 为空面用例（裁定 11）；`src/index.ts` 的空 `Config` 再导出由 10 号票恢复（本票不碰 index）
  - `src/shared/protocol.ts` 的 `BridgeStatusSnapshot` 改 6 字段：删 `enabled`，更新 `BridgeState.unmounted` 注释为「未挂载（未探测 / 启动失败）」
  - `src/routes/status.ts`：响应体 = `deps.mountStatus()`，删 `deps.readConfig()` 与 `{ ...snapshot, enabled }`
  - `cordis.patch.yml` 删 `config:` 子树，只留 `id` / `name`
  - 改 `tests/shared/protocol.spec.ts`：快照字段集恰为 6、键序无 `enabled`；状态路由的响应断言归 7 号票（同一文件不双归属）
  - 可观察完成：`grep -n 'enabled' packages/dsh-figma-mcp/src/shared/protocol.ts` 只剩注释命中（字段 0）；`grep -c 'config:' packages/dsh-figma-mcp/cordis.patch.yml` = 0；`grep -c 'z.object({})' packages/dsh-figma-mcp/src/behaviors/config.ts` = 1；本票用例 `RC=0`（整包 typecheck 可因 index 旧引用短时红，承接 4 号票）
  - _Boundary: figma shared/config, figma behaviors/config（改写为空 schema）, figma shared/protocol, figma routes/status, figma cordis.patch.yml, figma tests/behaviors/config.spec.ts（改写为空面用例）, figma tests/shared/protocol.spec.ts_
  - _Depends: 1_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6_

- [x] 4. figma：懒挂载与 host 入口装配
  - `src/behaviors/mount.ts` 重写挂载面：删 `enabled` / `fingerprintOf` / `apply` 门；新增 `ensureMounted()`（并发合并、只 spawn 一次）与 `probe(timeoutMs?)`；`call` 先 `ensureMounted`；`status()` 只读不挂载；`dispose` 释放并复位
  - `stateOf`：`client === null` 时按「是否尝试过挂载 + 入口是否可解析」区分 `unmounted` / `dependency-missing`；`client !== null` 时按 `lastPing` / `pluginConnected` 区分四态
  - `probe` 复用常驻客户端（`ping` + `list_files`，15s 预算），产出既有 `ProbeOutcome` 形状；删 `src/behaviors/probe.ts`，逻辑不回退成临时客户端
  - `src/routes/test.ts` 与 `routes/shared/route-face.ts` 改走 mount 的 `probe`；`routes/index.ts` 随依赖面同步
  - `src/index.ts`：`apply(ctx)` 无 config；删 `ConfigSchema` import 与 `Config` 再导出、`readValues`、`syncTools` 的 enabled 门、`syncSkill` 的 enabled 门与 `loader/volatile-update` 监听；恒注册 5 工具与技能；卸载时 `mount.dispose()`
  - 改/补用例：未挂载时 `status()` = `unmounted` 且零 spawn；首个工具调用只 spawn 一次；并发两个调用只 spawn 一次；`probe` 不创建第二个客户端；挂载失败不抛；`dispose` 释放
  - 可观察完成：本票用例 `RC=0`；`grep -rn 'values.enabled\|config.enabled' packages/dsh-figma-mcp/src` = 0；`grep -n 'readConfig' packages/dsh-figma-mcp/src/routes` = 0；`grep -n 'probeBridgeConnection' packages/dsh-figma-mcp/src` = 0
  - _Boundary: figma mount, figma probe（删）, figma routes（test / index / route-face）, figma src/index, figma mount/probe/route tests_
  - _Depends: 3_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 4.5, 4.7_

- [x] 5. figma：注册点迁行槽与组件页
  - `src/client/components/settings/register.ts` 改调 `registerRowConfigPage(ctx, { packageName: PACKAGE_NAME, rowId: ENTRY_ID, namespace: NS, card: seat })`；座位 `({ t }) => <FigmaMcpComponentPage t={t} api={getApi()} />`；删 `registerBundleConfigPage`、`FIGMA_MCP_FIELDS` 与卡面 props 适配
  - `src/client/index.ts` 的 `inject` 收为 `['locale', 'slots']`；注册 effect 改行槽；注释改两级页口径
  - `figma-mcp-component-page.tsx`（由 `figma-mcp-settings-card.tsx` 改名，`R-1-CL-VIEW-1` 要求基名 PascalCase 与导出名一致）改为组件页：段 `verify` → `status` → 说明块；删参数段、字段行、`state` / `actions` props、保存/复位相关 import 与文案键
  - 验证段：`Button` 唯一、`disabled={testing}`、提示句/结果行三态；状态段：`StateDot` + `Tag` + 说明句，映射按 design 的四档表；测试完成后重拉读数，结果不回填状态段
  - `card-api.ts` 类型随 6 字段快照收敛；`figma-mcp-fields.ts` 删除
  - `i18n/index.ts`：删 `enabledLabel` / `enabledDesc` / `settingsResetDefault` / `settingsInvalidValue` / `statusSnapshotPending*` / `statusUnmounted*` / `statusBridgeNotStarted*`；黄档徽章改「桥已启动」并补说明句；灰档新增 `statusNotMounted*`（徽章「状态未知」）；`statusNoSurface` 徽章改「状态未知」；`statusUnknown*` 保留给闭集外读数；zh / en 两侧等键
  - `figma-mcp-component-page.module.css` 删参数段/字段行样式，保留验证、状态、说明块布局
  - 可观察完成：组件页渲染树中 `[data-config-section]` 恰为 `verify` / `status`；`[data-settings-field-row]` = 0；无「保存」「恢复默认」节点；状态四档各有渲染分支。本票删 `figma-mcp-fields.ts` 后，`tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 的旧 import 会短时红，typecheck 的可达判据延到 6 号票（旧测试同票改写），本票不越界改 `tests/**`
  - _Boundary: figma client/settings/register, figma client/settings/card, figma client/settings/card-api, figma client/settings/fields（删）, figma client/i18n, figma client/index, figma card css_
  - _Depends: 2, 3, 4_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.2, 3.6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_
  - _UI: SC-20_

- [x] 6. (P) figma：客户端用例改写
  - `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`：段序、无参数段与字段行、按钮/结果三态、状态四档、读数计数（挂载 1 + 测试后 1）、测试结果不回填、说明块三行 + 端口提示
  - `tests/client/components/settings/register.spec.ts`：只注册 `plugins.row.config`、key = `<包名>#<行 id>`、locale = NS、无 order；`plugins.bundle.config` 0 条；`view: 'page'` 渲染组件页
  - `tests/client/components/settings/figma-mcp-fields.spec.ts` 删除；`tests/client/components/settings/card-api.spec.ts` 的快照夹具改 6 字段、删 `enabled`；`tests/client/i18n/locales.spec.ts` 覆盖删键与新增 `statusNotMounted*` 的 zh/en 等键
  - `figma-mcp-settings-card.spec.tsx` 删 `FIGMA_MCP_FIELDS` import 与字段行断言（本票是 typecheck 的承接点）
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp exec vitest run tests/client` `RC=0`；`pnpm -C packages/dsh-figma-mcp typecheck` `RC=0`；本包 `tests/client/**` 内 `figma-mcp-fields` / `SettingsFieldRow` / `保存` 相关旧断言 0 残留
  - _Boundary: figma tests/client（含旧字段 import 与卡面用例改写）_
  - _Depends: 5_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.2, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_
  - _UI: SC-01, SC-20_

- [x] 7. (P) figma：宿主侧用例改写
  - `tests/behaviors/mount.spec.ts`：懒挂载、并发合并、状态区分、失败不抛、dispose；`tests/routes/index.spec.ts`：6 字段响应、删 `readConfig` 替身与「enabled 取配置即时值」两条、probe 走 mount；`tests/behaviors/probe.spec.ts` 删除（逻辑归 mount）
  - `tests/tools/index.spec.ts`：`apply` 改无 config 入参、包根断言改为「原样再导出空 `Config`、解析 `{}` 得 `{}`」、删 `CONFIG_DEFAULTS` / `values.enabled` 夹具、删「未启用不造桥」类断言、改为「加载即注册工具、未调用不 spawn」；`tests/tools/tool-registry.spec.ts` 的 `enabled: true` 夹具随 `ToolRegistryDeps` 收敛
  - `tests/bundle-entry-id.spec.ts`：删「`insert.config` 与 `CONFIG_DEFAULTS` 锁步」用例，改为断言 patch 只含 `id` / `name`（`insert.config` 0 命中）
  - `tests/behaviors/config.spec.ts` 归 3 号票（空面用例）；本票不碰该文件，包根断言落在 `tests/tools/index.spec.ts`
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp exec vitest run tests/behaviors tests/routes tests/tools tests/bundle-entry-id.spec.ts` `RC=0`；上述目录与本文件内 `config.enabled` / `values.enabled` / `BridgeStatusSnapshot.enabled` 0 命中（`tests/shared/protocol.spec.ts` 归 3 号票）
  - 追加（承接 6 号票延后的整包判据）：`pnpm -C packages/dsh-figma-mcp typecheck` `RC=0`——6 号票提交时 29 错全部落在本票的 `tests/tools/**`、`tests/routes/index.spec.ts`、`tests/bundle-entry-id.spec.ts`（3/4 号票已删符号的旧引用），由本票改写后归零
  - _Boundary: figma tests/behaviors（除 config.spec.ts）, figma tests/routes, figma tests/tools, figma tests/bundle-entry-id.spec.ts_
  - _Depends: 3, 4_
  - _Requirements: 4.1, 4.3, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 8. 装进 3081 实测：两级页落位
  - 前置（缺一即记「未核过」，不得跳步）：`pnpm -r build` 全绿 → 3081 实例在跑（`DSH_HOME=~/.dsh-plugins-workspace`，profile `web`）→ 按当前 worktree 重链 profile 的 `@heavenzhen999/dsh-plugin-shared` 与 `@heavenzhen999/dsh-figma-mcp` 符号链接 → 重启 3081（界面读 `lib/`，不重启读到旧快照）
  - 打开插件列表 → 该包详情页（一级）：读 `[data-plugin-config]` 计数，期望 0；确认「包含的组件」行有配置入口
  - 点组件行进入组件详情页（二级）：读 `[data-plugin-config]`，期望 1；读 `[data-settings-field-row]`，期望 0；确认无「保存」「恢复默认」节点、段序为 verify → status → 说明块
  - 点一次「测试连接」：确认按钮进行中禁用、结果行恰 1 条；确认状态段读数字段为 6（无 `enabled`）
  - 读 profile 的条目配置（`$DSH_HOME/profiles/web/cordis.patch.yml` 或 `dsh plugin` 输出）核对残留：本包条目不得再有 `insert.config` / `config.enabled`；命中则重装/重新 add 后再读，记录前后两条读数
  - 取不到读数（3081 未跑 / 重链失败 / 构建失败）时，把命令、RC 与差距写进 `task-back/manual-T08.md`，记「未核过 + 重放命令」，不得记为通过；该文件有未核过项时 9.1 结论不得为 `GO`
  - 可观察完成：`task-back/manual-T08.md` 逐项记录读数与结论；包页 0、组件页 1 两条为硬读数
  - _Boundary: 3081 实测 + 本 spec 的 task-back 记录（不改 packages/\*\*）_
  - _Depends: 5, 6, 7_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.2, 3.2, 3.6, 5.2, 5.4_
  - _UI: SC-01, SC-20_

- [x] 9. 收尾：特性级校验
- [x] 9.1 全量套件与覆盖矩阵
  - 跑一次 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码；唯一允许的红点为既有基线 `R-1-CM-RT-14`
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项；核对 UI 覆盖矩阵：SC-01 / SC-20 各至少一行、需求 1/2/3/6 全覆盖、矩阵无屏清单外 ID
  - 跨任务一致性核对：同一契约（行槽 key、6 字段快照、状态四档）在实现、测试、文档三处无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - `task-back/manual-T08.md` 有未核过项时，结论不得为 `GO`，落 `MANUAL_VERIFY_REQUIRED` 并列出缺件
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_

- [x] 9.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、3081 实测、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 9.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 9.1、9.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

- [x] 10. 配置面收口与文档回填（2026-12-08 作者裁定）
  - `src/behaviors/config.ts` 恢复为空 schema `z.object({})`；`src/shared/config.ts` 留空值面（`ConfigValues` 无字段、`CONFIG_DEFAULTS` 为空对象）；`src/index.ts` 以 `export { Config } from './behaviors/config.ts'` 原样再导出（需求 4.1 / design 裁定 11）
  - `tests/behaviors/config.spec.ts` 断空面（解析 `{}` 得 `{}`）；`tests/tools/index.spec.ts` 断包根空 schema；`tests/shared/protocol.spec.ts` 断 `CONFIG_DEFAULTS` 为 `{}`
  - 回填包 `README.md`、`package.json` 的 `description`、根 `README.md`（包清单、两个开关的分工、跨包契约的行槽一节）与 `docs/limits/figma-mcp.md` 的旧口径（启用开关 / `plugins.bundle.config` / `insert.config` / 临时起桥实例 / 状态只在设置卡展开时读）
  - 清 `task-back/manual-T08.md` 已过期的 `cordis.patch.yml` 注释登记；关闭 `docs/todo/20261026-规范落地差距.md` §14
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp test` `RC=0`；`pnpm check:repo` 只剩基线 `R-1-CM-RT-14` 一条；`pnpm check:all` 8/9 ok（唯一 FAIL 是 `check:repo` 的基线红）；figma 相关段落内 `enabled` 字段表与 `plugins.bundle.config` 旧口径 0 命中
  - _Boundary: figma src/shared/config.ts + src/behaviors/config.ts + src/index.ts + tests/{behaviors,tools,shared}, 包 README / package.json / 根 README / docs/limits / spec task-back_
  - _Depends: 3, 4, 7, 9_
  - _Requirements: 4.1, 4.7_

## 评审记录

**任务计划评审门（自评，1 轮）**

- 覆盖评审：6 条需求逐条有承载票；验收标准 ID 并集与 `requirements.md` 的 42 条一致（逐票 `_Requirements` 并集，不含 9.1 的通栏列举；缺 0 多 0）。
- 可执行性评审：逐票 0.5–3 小时；每票至少一条可观察完成；`(P)` 票之间不共享文件（6 号 = `tests/client/**`，7 号 = `tests/behaviors/**` 与 `tests/routes/**`）；3 号与 4 号同触 `src/index.ts`，用 `_Depends` 串行。
- 收尾三票：9.1 / 9.2 / 9.3 顺序固定，未标 `(P)`、未标 `- [ ]*`、未并入其它任务；9.2 判能否把 9.1 说成 GO，9.3 核证据复用。
- UI 标注核对：SC-01 / SC-20 均在册；2、5、6、8 号票带 `_UI`，1、3、4、7 号票不触屏结构。
- 结论：自评三项通过。

**独立合理性评审（模式 `independent`，第 1 轮 `NEEDS_FIXES`）**

评审者亲读 `requirements.md` / `design.md` / `ui-design.md` / 本草案与 `tasks-generation.md` / `tasks-parallel-analysis.md` / `ui-design-gate.md`，机械项（需求 ID 42/42、UI 矩阵、`_UI` 标注、阶段自洽）全过；6 项采纳如下：

| 项  | 问题                                                                                                                      | 处置                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | `tests/tools/**` 与 `tests/bundle-entry-id.spec.ts` 依赖 `config.enabled` / `CONFIG_DEFAULTS` / `insert.config`，无票承接 | 并入 7 号票，票面点名三处改法与零命中判据                                                                                               |
| N2  | 6、7 号票都跑整包 test，`(P)` 下任一方未落必红                                                                            | 改为 `exec vitest run` 按目录收窄（6 号 `tests/client`；7 号 `tests/behaviors tests/routes tests/tools tests/bundle-entry-id.spec.ts`） |
| N3  | 5 号票 typecheck 因 6 号票的旧 `FIGMA_MCP_FIELDS` import 不可达                                                           | 票面写明 typecheck 延到 6 号票；6 号票补 typecheck 与旧 import 删除                                                                     |
| N4  | 7 号票点名不存在的 `tests/routes/status.spec.ts` / `test.spec.ts`，且与 3 号票双归属                                      | 改为 `tests/routes/index.spec.ts`，路由断言整段归 7 号票；3 号票只管协议用例                                                            |
| N5  | 迁移策略的 profile 残留键无实测承接                                                                                       | 8 号票加「读 profile 条目，残留 `insert.config` / `config.enabled` 即重装并记录」                                                       |
| N6  | 8 号票边界「不写仓库」与 task-back 交付物矛盾                                                                             | 边界改为「3081 实测 + spec 内 task-back 记录，不改 packages/**」                                                                        |

**第 2 轮（自评复核，`PASS`）**：6 项逐条落回票面；需求 ID 并集仍 42/42；`(P)` 两票文件面仍不重叠（`tests/client` vs 其余测试目录）。

## Implementation Notes

- 行槽 key 的 `rowId` 必须与 `cordis.patch.yml` 的插入 `id` 逐字一致（`heavenzhen999-dsh-figma-mcp`）；写错时宿主不显示配置入口，页不报错，属静默失败，实测票必须核对。
- `figma_status` 是只读工具，不触发挂载；「首次工具调用」指其余四个需要桥的工具。
- 3 号票删 schema 后，`src/index.ts` 与卡会短时红；不要为让门禁变绿提前改 4/5 号票的文件。
- `lib/**` 是 gitignored 旧产物：实测前必须 `pnpm -r build`，否则界面读的是旧快照。
- 黄档真机读数不在本 spec 断言；替身下四档逐档断言即可。
- 4 号票边界实际追加 `src/tools/shared/tool-runtime.ts`（`statusResult` 改为纯读 `deps.status()`）：需求 5.3 的落点，计划原漏列；7 号票须在 `tests/tools/**` 补「未挂载调 `figma_status` 零 spawn」断言。
- 测试归属：`tests/behaviors/mount.spec.ts` 与 `probe.spec.ts`（删）归 4 号票；7 号票负责 `tests/routes/**`、`tests/tools/**`、`tests/bundle-entry-id.spec.ts` 与 `tests/behaviors/` 其余文件。
- 5 号票把卡与 CSS module 改名为 `figma-mcp-component-page.*`（`R-1-CL-VIEW-1` 判据 `PascalCase(基名) === 导出名`，`scripts/oxlint-plugin-dsh/index.mjs` 判定面只含 `packages/*/src/client/**`）：6 号票的测试文件名可保留 `figma-mcp-settings-card.spec.tsx`，只改 import 指向。
- `mount.ts` 的 `inflight` 合并支路（`:209`–`:218`）在当前同步 `createClient` 下不可达（`client` 在首个 `await` 前已赋值，第二路走 `client !== null` 短路）；`tests/behaviors/mount.spec.ts` 断言的是「并发只 spawn 一次」这条契约，契约成立、支路为冗余。若将来 `createClient` 改异步或加启动期 await，该支路即被激活，届时需补一条真正命中 `inflight` 的用例。
- `packages/dsh-figma-mcp/package.json` 的 `dsh.client.inject` 仍留 `ui-settings`（`configForms` 已离开 inject）：是否下移待 8 号票实测确认 `slots` 提供方后决定，不提前删。

## 证据

- 全量门禁原始输出：`task-back/logs/T10-check-all.log`（`RC=1`，9 项 ok 8 / FAIL `check:repo` 1 处＝既有基线 `R-1-CM-RT-14`）；`logs/T09-check-all.log` 为 10 号票之前的旧跑，留档对照
- 9.1 逐项与覆盖矩阵：`task-back/validate-full.md`（结论 `GO`，42/42 需求、UI 矩阵 4 行）
- 9.2 完成断言：`task-back/validate-assert.md`（`FEATURE_GO`）
- 9.3 落盘与复核：`task-back/validate-evidence.md`（首行 `RC` 与失败清单、末行 `exit code: 1`）
- 实测：`task-back/manual-T08.md`（14 条读数 + 两次复跑；两条硬读数：包详情页 `[data-plugin-config]`=0、组件详情页=1）
- 逐任务：`task-back/impl-T0{1..7}.md`、`task-back/review-T0{1..7}.md`
- 规范面回归：`docs/todo/20261026-规范落地差距.md` §14 已闭合——空面恢复后 `R-1-HS-CFG-1` 归零，条款与判据未动
