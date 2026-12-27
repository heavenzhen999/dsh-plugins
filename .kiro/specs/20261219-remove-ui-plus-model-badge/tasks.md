# 实现计划

> 本 spec 只删减插件既有界面元素，无屏级界面结构变化（`ui_design.required: false`），故不带 `_UI:` 标注。
> 本 spec 的任务触及同一包耦合的类型面、字段表、入口与文案，跨任务互相等待对方删引用后才能通过整体类型检查，不满足并行条件，故不标 `(P)`；按编号与 `_Depends:` 顺序执行。
> 旧配置残留键由 schemastery 非 strict 解析静默忽略，全程不写迁移或兼容代码。

- [x] 1. 执行期前置与基线
  - worktree 首次开工安装依赖（`pnpm install --frozen-lockfile`），确认当前目录是 linked worktree（`git rev-parse --git-dir` 与 `git rev-parse --git-common-dir` 不同）且 `spec.json` 的需求、设计、任务审批与 `phase` / `approvals` 自洽
  - 创建 `task-back/`；跑一次基线全仓门禁，全文落盘 `task-back/baseline.log`，只回退出码与尾部（≤40 行）；记录实现起点提交到 `task-back/baseline.sha`（本地执行材料、不入库）
  - 本票只做执行期前置（依赖安装与基线记录），不承担任何需求的完成判定；需求 5.4 的最终判定由 2.4、3.3、3.4、4.1 承接
  - 可观察完成：安装与基线命令 RC=0；`task-back/baseline.log`、`task-back/baseline.sha` 存在，基线失败清单为空或逐条记明归属与承接方
  - _Boundary: 环境与基线_

- [ ] 2. 配置面与客户端模型徽章下线
- [x] 2.1 配置值面与 host schema 收缩为单键
  - `src/shared/config.ts` 删除 `ModelBadgeMode`、`ConfigValues.modelBadge`、`CONFIG_DEFAULTS.modelBadge` 与 `Config.modelBadge`，只保留 `enabled` 及其注释口径
  - `src/host/behaviors/config.ts` 的 schema 只声明 `enabled`（沿用 `CONFIG_DEFAULTS.enabled` 默认值与 `.volatile()`），注释由「两键」改「一键」
  - `tests/host/behaviors/config.spec.ts` 键集改 `['enabled']`，保留默认值与往返断言，新增含残留 `modelBadge` 键（覆盖 `always` / `mainOnly` / `never` 与任意非法值）解析不抛错且 `enabled` 取值不变的用例；断言解析不改写入参、输出仍保留残留键（不主动改写从配置面落实），并核对未声明键的处置与设计一致——若实测抛错或丢弃未知键，停下回到设计阶段调整，不自行加兼容层或迁移代码
  - 中间态整体类型检查尚未通过（由 2.2、2.3 承接引用清理）：本票若需提交，按 `docs/规范维护.md` §6.4 使用 `--no-verify` 并在提交说明写明承接任务 2.2 / 2.3 / 2.4
  - 可观察完成：`pnpm -C packages/dsh-ui-plus exec vitest run tests/host/behaviors/config.spec.ts --maxWorkers=1` 退出码 0；schema 键集只有 `enabled`，含残留键的输入解析成功且 `enabled` 独立生效
  - _Boundary: 配置值面与 host schema_
  - _Requirements: 2.4, 3.1, 3.2, 3.3, 3.4_

- [x] 2.2 设置字段表、设置卡与字典单字段收口
  - `src/client/settings/ui-plus-fields.ts` 删除 `MODEL_BADGE_OPTIONS` 与 `modelBadge` 行，`UIPLUS_FIELDS` 只剩 `enabled` 一项
  - `src/client/settings/ui-plus-settings-card.tsx` 单字段渲染：保留 `draftSpecOf` 的假态说明切换、恢复默认与 `setUiPlusStylesEnabled` 同步 effect，注释改单行口径
  - `src/client/i18n/index.ts` 删除 5 个 `modelBadge*` 键与 `badgeCopyDone` / `badgeCopyFailed` 的键和 zh / en 文案
  - 改写 `tests/client/settings/ui-plus-fields.spec.ts`、`ui-plus-settings-card.spec.tsx`、`register.spec.ts`、`register-render.spec.ts` 与 `tests/client/i18n/locales.spec.ts`：字段表恰一项、卡面单行且无选择控件、中英文键集一致且不含已删键，保留默认/恢复默认/假态说明/样式同步断言
  - 中间态整体类型检查由 2.3 承接：本票若需提交，按 `docs/规范维护.md` §6.4 使用 `--no-verify` 并在提交说明写明承接任务 2.3 / 2.4
  - 可观察完成：相关设置卡/字段表/语言包用例（`pnpm -C packages/dsh-ui-plus exec vitest run tests/client/settings tests/client/i18n --maxWorkers=1`）退出码 0；设置卡渲染恰一行「启用侧栏样式修正」，语言包无模型徽章与复制播报键
  - _Boundary: 设置字段表与设置卡, Locale 字典_
  - _Depends: 2.1_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1_

- [x] 2.3 客户端入口下线徽章挂载与整链删除
  - 删除 `src/client/badge/`（`model-badge.tsx`、`contracts.ts`、`provider-display.ts`、`badge.module.css`）与 `tests/client/badge/`（3 个测试文件）、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx`
  - `src/client/index.ts` 删除徽章 import、`ModelBadgeMode`、`RemoteContextLike`、`InjectSeam`、`UiPlusInjectedScopeLike`、`ModelDirectoriesLike`、`CatalogAccess`、`createCatalogAccess`、`identityKey`、`BadgeSwitches`、`readBadgeSwitches`、`BadgeSlotGateOptions`、`gateBadgeSlot`、`mountModelBadge` 与 `ctx.inject(['modelDirectories'])`；保留字典注册、配置快照读取、`installUiPlusStyles` 与 `registerSettingsCard`，`inject` 维持 `['slots', 'locale', 'configForms']`
  - `tests/stubs/ui-primitives.ts` 只删除 `SegmentedControl`、`SegmentedControlOption`、`SegmentedControlProps` 及其辅助函数，保留共享配置页与其它测试仍在使用的替身导出；`vitest.config.ts` 的 `stubs: ['ui-primitives']` 不改
  - 重写 `tests/smoke.spec.ts`：断言 `apply` 注册字典、样式与设置卡；不注入会话头槽、不注册 `model-badge`；缺 `configForms` / 快照缺失时回落默认值；不依赖 `modelDirectories` 与 `ctx.remote`
  - 可观察完成：`pnpm -C packages/dsh-ui-plus exec vitest run tests/smoke.spec.ts tests/client/behaviors/styles.spec.ts --maxWorkers=1` 退出码 0；smoke 断言对会话头槽零注入、零注册；包内 `src/` 与 `tests/` 检索 `modelBadge`、`model-badge`、`模型徽章`、`badgeCopy` 为零命中
  - _Boundary: Client 入口, 测试套件_
  - _Depends: 2.1, 2.2_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.4, 5.5_

- [x] 2.4 集成：包级类型检查与全量测试收口
  - 在 2.1–2.3 全部完成后运行包级类型检查与包全量测试：`pnpm -C packages/dsh-ui-plus typecheck`、`pnpm -C packages/dsh-ui-plus test`，输出落盘 `task-back/impl-2.4.log`（只回退出码与尾部），回执 `task-back/impl-2.4.md` 记录命令与 RC
  - 核对 `src/client/badge/` 与 `tests/client/badge/` 不存在，`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx` 已删除；包内 `src/`、`tests/` 旧能力关键词零命中
  - 可观察完成：`pnpm -C packages/dsh-ui-plus typecheck` 与 `pnpm -C packages/dsh-ui-plus test` RC=0；`task-back/impl-2.4.log`、`task-back/impl-2.4.md` 存在且 RC 一致；无徽章源码/测试文件残留
  - _Boundary: 配置值面与 host schema, Client 入口, 设置字段表与设置卡, Locale 字典, 测试套件_
  - _Depends: 2.1, 2.2, 2.3_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 5.4, 5.5_

- [ ] 3. 文档、显示元数据、版本与截图集成
- [x] 3.1 包内元数据、limits 与版本 lockstep 收口
  - 就地改写 `packages/dsh-ui-plus/README.md` / `README.en.md`：删除模型徽章展示/复制/显示方式与 `modelBadge` 配置说明及 YAML 示例行，保留固定二级节骨架，中英标题层级与围栏代码块逐字一致
  - 改写 `packages/dsh-ui-plus/locale/zh.json` / `locale/en.json` 与 `package.json` 的 description，三者一致且只描述侧栏样式修正
  - 改写 `docs/limits/ui-plus.md`：删除三条仅徽章可用的限制行（槽 props 形状、模型投影形状、`modelDirectories` 依赖），`enabled` 描述改只控样式修正，「已知功能缺口」段中 `modelBadge` 三值语义改为仅 `enabled` 口径，保留三节骨架
  - 版本由 `0.16.0` 升至 `0.17.0` 并同步六处点位：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、包 `README.en.md`、`docs/limits/ui-plus.md`；同步改写 `tests/locale-meta.spec.ts` 描述断言
  - 不改历史 spec、roadmap、`docs/todo/**` 与规则面；不修改共享包源码与测试
  - 可观察完成：`tests/locale-meta.spec.ts` 与 `tests/version.spec.ts` RC=0；六处版本点位同为 `0.17.0`；`node scripts/check-repo.mjs` 的文档与包清单相关段通过
  - _Boundary: 文档与显示元数据, 测试套件_
  - _Depends: 2.4_
  - _Requirements: 4.1, 4.2, 4.3, 5.3_

- [x] 3.2 仓库文档收口与残留检索
  - 改写 `docs/projects/内部契约-ui-plus.md` 为仅样式修正契约：删除第 2 节徽章契约、徽章配置项与源码/测试目录条目，总控段与历史键段改为仅 `enabled` 口径并写明旧键残留不参与读取
  - 改写 `docs/projects/配置页整包配置槽契约.md` 的 `enabled` 说明（去掉模型徽章挂载语义）；根 `README.md` / `README.en.md` 包表描述改为纯样式修正插件
  - 共享包 `README.md` / `README.en.md` 使用方清单中 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 一行改为仅 `dsh-git-worktree` 并同步消费处计数；不修改共享包源码与测试
  - 全仓检索 `modelBadge`、`model-badge`、`模型徽章`、`ModelBadge`、`显示模型徽章`、`model badge`（排除 `node_modules`、`.git`、`lib/`、`.kiro/specs/**`、`.kiro/steering/**`、`docs/todo/**`，以及 `docs/standards/07-客户端运行时与界面.md` 中以 `badge/model-badge.tsx` 为举例的规则面文本），断言零残留
  - 可观察完成：`node scripts/check-repo.mjs` 的共享使用方与文档相关段通过；上述残留检索零命中
  - _Boundary: 文档与显示元数据_
  - _Depends: 3.1_
  - _Requirements: 4.4, 5.5_

- [x] 3.3 构建产物核查与概览截图重拍替换
  - 先清理 `packages/dsh-ui-plus/lib`，再执行 `pnpm -C packages/dsh-ui-plus build`；核对 `lib` 中无已删徽章组件的 `.d.ts` 或 JS 产物残留
  - 构建后按仓内安装方式装入隔离的宿主实测环境（显式隔离 `DSH_HOME`，用 `DSH_HOME=<隔离目录> pnpm install:local --profile <name>` 或仓内等价入口，不污染默认 profile），启动 DSH Web/桌面实例并记录可访问 URL/实例信息，完成后关闭实例
  - 在宿主界面打开 `dsh-ui-plus` 设置卡与会话界面，核对会话头无模型徽章、设置卡只显示「启用侧栏样式修正」一行；沿用既有截图尺寸基线重拍并替换 `packages/dsh-ui-plus/assets/screenshots/overview.png`，保持 `screenshots.json` 条目与资源路径有效
  - 记录构建结果、截图来源、窗口尺寸与核对结论到 `task-back/impl-3.3.md`，命令输出落盘 `task-back/impl-3.3.log`；若本机缺少可运行宿主环境，不得宣称通过，按缺件与 `MANUAL_VERIFY_REQUIRED` 记录
  - 可观察完成：清理后构建 RC=0 且 `lib` 无徽章残产；`assets/screenshots/overview.png` 已替换且人工核对通过；`screenshots.json` 门禁通过；`task-back/impl-3.3.md` 存在
  - _Boundary: 截图资产, 构建产物_
  - _Depends: 3.2_
  - _Requirements: 5.1, 5.2, 5.4_

- [x] 3.4 全仓门禁收口
  - 在 3.1–3.3 全部完成后运行 `pnpm check:all`（9 项全量门禁），全文落盘 `task-back/impl-3.4.log`，只回退出码与尾部（≤40 行）；回执 `task-back/impl-3.4.md` 记录命令与 RC
  - 判据：`pnpm check:all` RC=0、失败清单为空、`logs/` 下 9 条 step 日志齐全且退出码均为 0（通过时末行输出「check:all 通过（9 项）」；失败时为「check:all 失败（n/9 项）」并逐项列出未通过项）；如有失败，修复失败项涉及的检查后重跑受影响检查，不改无关代码、不豁免门禁
  - 可观察完成：`pnpm check:all` RC=0 且末行为「check:all 通过（9 项）」；`task-back/impl-3.4.log`、`task-back/impl-3.4.md` 与 `logs/` 下 9 条 step 日志存在且 RC 一致
  - _Boundary: 全仓门禁_
  - _Depends: 3.1, 3.2, 3.3_
  - _Requirements: 5.4_

- [ ] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 复用 3.4 落盘的全量验证证据（`task-back/impl-3.4.log` 与 `logs/` 下 9 条 step 日志；首行给出 `RC` 与失败清单，末行为退出码）；仅当证据产生后代码又有改动时重跑一次全量测试套件并更新证据，无代码改动不重复跑
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 4.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 残留关键词检索口径（review-2.3 F1，适用于 2.4 / 3.2 / 4.1）：`modelBadge`、`model-badge`、`模型徽章`、`ModelBadge`、`显示模型徽章`、`badgeCopy`、`model badge` 在 `src/` 产品代码、`locale/`、`package.json`、README、limits、`docs/projects/**` 中须零残留；`tests/**` 中仅允许需求 3.2/3.3 残留键兼容用例与禁词/键集守卫所必需的字面量，不属于「能力残留引用」；`.kiro/specs/**`、`.kiro/steering/**`、`docs/todo/**` 历史记录与 `docs/standards/07-客户端运行时与界面.md` 旧路径举例按既定排除。
- 用户裁决（R-PKG-31，方案 2）：ui-plus `src/host/behaviors/config.ts` 以具名局部常量 `enabledSchema` 的等价形态避免与 figma-mcp 的 config.ts 逐字镜像；不改规则面、共享包与 figma-mcp。若 figma-mcp 后续采用同样写法，需重新评估镜像判据。

## 验证证据

- **证据文件**：`task-back/validate-full.log`（1145 行；首行 `RC=0 失败清单=无`，第 6–1144 行为 `task-back/impl-3.4.log` 全文 1139 行逐字复制，末行 `0`）。
- **命令与复跑**：仓根 `pnpm check:all`（9 项），预期退出码 `0`、末行「check:all 通过（9 项）」。首跑一次（2026-12-19 21:32，对应提交 `52ea507a`）；其后每次提交钩子与遗留收口后的等价复跑均 9/9 `# exit: 0`（同命令多次复跑，均未改动证据所述代码状态；最新一次见 `task-back/followup-leftovers.log`，1134 行、RC=0，`logs/` 九条 mtime 22:55 且末行均 `# exit: 0`），遗留收口（`d98533f7`、`ab7648be`）后仍可复跑得到相同退出码 `0`。
- **覆盖矩阵**：`task-back/validate-full.md` §3 逐条列 22 条需求 ID（1.1–1.4 / 2.1–2.5 / 3.1–3.4 / 4.1–4.4 / 5.1–5.5）的实现位与测试位，22/22「满足」，未满足项无；`logs/test.log` 显示 dsh-ui-plus 10 文件 / 105 用例全通过。
- **完成断言**：`task-back/complete-assertion.md` §8 → `STATUS: VERIFIED` / `CLAIM_TYPE: FEATURE_GO` / `GAPS: 无缺件`；三项残余限制见 `validate-full.md` §7，均不构成未满足需求。
- **同一份证据的引用方**：`validate-full.md`（V1）、`complete-assertion.md`（V2）、`review-3.4` / `review-4.1` / `review-4.2` 均引 `task-back/impl-3.4.log` 与 `logs/` 九条并注明未重跑；逐任务评审的任务级证据为各自 `task-back/impl-<task>.log`，与全量证据分层，不冲突。遗留收口复跑证据为 `task-back/followup-leftovers.log`（覆盖待移交状态），与首跑证据同命令、同结果。
- **结论**：GO / VERIFIED；12 份任务评审（1、2.1–2.4、3.1–3.4、4.1–4.3）全部 `APPROVED`；特性级集成校验 `validate-impl.md` `DECISION: GO`；遗留 5 项已收口（`task-back/followup-leftovers.md`）。
