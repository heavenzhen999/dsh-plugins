# 任务图评审 · R1（独立评审）

评审对象：`requirements.md`（12 需求 / 60 条）、`design.md`、`notes/tasks-draft.md`（34 票）。基线为本 worktree 实测读数，只读被评审文件。

## 阻断项

### N1 需求 3.5、3.6、9.5 无承接票
- 票号：全图（3.1 / 6.1 / 8.2 / 12.1）
- 问题：逐票 `_Requirements` 并集（剔除 12.1 通栏）缺 3.5、3.6、9.5；评审记录「缺 0 多 0」是靠 12.1 全列撑出来的。
- 证据：60 条 ID 与 34 票比对 → missing=`3.5,3.6,9.5`；8.2 已有「挂载 1 + 保存 +1 + 启用 +1」计数断言，实为 9.5 内容却未写 9.5。
- 建议：9.5 补进 8.2；3.6（配置字段与插件行开关互不写入）与 3.5（保存 payload）落 6.1 用例面；若 3.5 判为宿主行为不可测，回需求收窄判面，不得留给 12.1。

### N2 删 `PLUGINS_SETTINGS_ITEM_SLOT` 会打红四个已迁包的测试，无票承接
- 票号：5.1 / 5.2 / 6.1 / 11.1
- 问题：5.1 删常量、5.2 只改共享包测试；四包测试仍 import 该常量并断言 `not.toContain`，删后编译即红，且断言沦为需求 4.5 禁止的空断言。
- 证据：git-worktree tests/client/client-index.spec.ts:14,337、settings-register.spec.tsx:27,288-289；open-design-mcp tests/…/register.spec.tsx:25,169,224；figma-mcp tests/…/register.spec.ts:25,226-227；cost-panel tests/…/settings.spec.tsx:31,1301。
- 建议：新增「已迁四包测试面随删」一票（4 包 5 文件，显式文件面），5.2 与 11.2 的 `_Depends` 接到它。

### N3 需求 4.3 的零命中面仍有残留，票面无归属
- 票号：4.1 / 5.1 / 10.3 / 10.4 / 11.2
- 问题：旧子槽名与已删符号在非末两包的 src/tests 残留无人承接；11.2 只「复算」不「回填」，命中即卡住收尾。
- 证据：`heaven.plugins.settings.item` → session-notification src/client/i18n/index.ts:121、src/client/index.ts:10、open-design-mcp tests/…/register.spec.tsx:8、docs/limits/cost-panel.md:11、session-notification.md:24；`SettingsCardShell` → figma-mcp src/shared/config.ts:45、session-notification/README.md:141；`registerPluginsSettingsCard`/`ensurePluginsSettingsTab` → session-notification tests/client/client-inject.spec.ts:60,556。
- 建议：src/tests 注释清理并入 N2 的票；10.3/10.4 各补「本包 limits 旧子槽名 `rg -c` 为 0」；11.2 增「非零即回填票号」规则。

### N4 10.2 对共享包「五处版本逐字相同」不可执行
- 票号：10.2
- 问题：共享包 `src/version.ts` 是版本常量工厂，无版本字面量，票面该点位永远对不上。
- 证据：`packages/dsh-plugin-shared/src/version.ts` 只有 `definePluginVersion`/`assertVersionMatchesPackageJson`；`rg 0.3.1` 仅命中 package.json:3、README.md:3、docs/limits/plugin-shared.md:3、tests/version.spec.ts:62。
- 建议：改为「三处字面量 + tests/version.spec.ts 经 `assertVersionMatchesPackageJson` 断言」，可观察条件同步改写。

### N5 版本票漏了两个会硬红的点位
- 票号：10.3 / 10.4
- 问题：session-notification 另有一处硬断言版本，升版必红却不在验收面；figma-mcp 有运行时上报版本字面量，升版后与包版本分叉。
- 证据：session-notification tests/package-assets.spec.ts:25-26（`toBe('0.8.0')`）；figma-mcp src/behaviors/bridge-client.ts:72（`CLIENT_INFO.version='0.5.0'`）。
- 建议：10.4 验收增「package-assets.spec.ts 随升版更新、四包全量 test RC=0」；10.3 明确 bridge-client 是升版还是保留旧值（保留须写理由），否则与 11.2「旧版本字面量 0 残留」自相矛盾。

### N6 (P) 判错：7.2 与 7.4 同包并行
- 票号：7.2 / 7.4
- 问题：两票同在 dsh-cost-panel 且都要动 `tests/**`；本仓单包 test 无过滤恒跑全包，任一方未落定即让另一方 `RC=0` 不可达，属共享可变资源争用。
- 证据：7.2「更新受影响用例」、7.4「新增等价性用例」；AGENTS.md 验证节「`-- <name>` 过滤不生效，恒跑全包」。
- 建议：7.4 去 `(P)` 并加 `_Depends: 7.2`（或交换顺序），同波其它 `(P)` 不变。

## 应修项

### N7 同一判据落在两票
- 票号：8.1 / 8.2；6.1 / 6.2 / 11.1
- 问题：8.1 可观察完成已是「挂载 1 + 保存 1 + 启用 1」计数，8.2 重复同一计数；6.1/6.2 已断「槽 key = 包名、locale = NS、无 order」，11.1 原样再断一遍。
- 证据：tasks-draft.md:157 与 :164；:104 与 :256。
- 建议：计数只留 8.1，8.2 专注 `readBridgeStatus` 直接断言（需求 10）；6.x 留注册调用面、11.1 留渲染后注入面，票面写清层级差异。

### N8 8.1 的 `_UI: SC-01` 不在本批在册屏
- 票号：8.1
- 问题：在册仅四屏，SC-01 被明确排除出屏明细；票面标注与编排说明、ui-design 三方不一致（编排说明的排除句还漏了需求 9）。
- 证据：ui-design.md:17-20（SC-04/08/10/15）、:105（SC-01 不出屏明细）；tasks-draft.md:13。
- 建议：删 8.1 的 `_UI`；若确需 SC-01 面，先改 ui-design 与编排说明再回票面。

### N9 卡面样式表无人承接（需求 1.5 / design 文件面）
- 票号：3.1 / 3.2 / 9.3
- 问题：两卡各自 import 自己的 module.css；design 要求「只服务旧卡壳则删、有自有声明按需求 5 收敛」，票面未给去留，9.3 只做 badge.module.css。
- 证据：ui-plus-settings-card.tsx:35、prompt-hub-settings-card.tsx:38；design.md:163。
- 建议：3.1/3.2 增一条可观察项（删除或收敛到宿主档位），否则需求 1.5「包内不出现同角色自建字段类」无判据。

### N10 11.x 把实机前置藏进步骤，且允许「未核过」收尾
- 票号：11.3 / 11.1 / 12.1
- 问题：11.3 只写「装构建产物后」，未点名九包重装、profile 与宿主重启；「未核过」分支又让需求 11 可带未验证收尾（12.1 不会因此自动落 MANUAL_VERIFY_REQUIRED）。11.3 列了需求 11.3，但票面无「两屏不带恢复默认 / 图标命中区」判据；11.1 的「两徽章互不影响」也无断言。
- 证据：根 README.md:32,89（build + `dsh plugin --profile web add` + 重启）；tasks-draft.md:272-275；requirements.md:145-146。
- 建议：11.3 显式写重装与重启命令；「未核过」项接进 12.1 结论判定（不得记 GO）；11.1 增徽章独立性断言。

### N11 7.1 的可观察完成按自身口径不可达
- 票号：7.1
- 问题：票面要求「src 内同值字面量只剩 NS 本体一处」，但 src 另有三处注释含同值；draft 第 7 行又明确判定「含注释」。
- 证据：`rg -c` → session-notification src/client/i18n/index.ts:2（:3 注释 + :34 NS）、src/client/index.ts:1（:62 类型键）、src/index.ts:1（:11 注释）、src/behaviors/config.ts:1（:17 注释）。
- 建议：判据写成「键与字面量（不含注释）」并把三处注释归入同票清理；需求 6.1 的「包内」收窄为「src」，否则与 6.4 冲突（tests/client/client-inject.spec.ts:25 有 `LOCAL_NS`）。

## 结论

NEEDS_FIXES：阻断项 N1–N6 修完即可进入 `tasks.md`；N1 中 3.5 若确认包内不可测，需回需求收窄该条判面，不构成整份 design 返回。
