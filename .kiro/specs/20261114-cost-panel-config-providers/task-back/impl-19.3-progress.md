# impl-19.3 进度

- [x] 阶段 0 开工体检（2026-11-19 03:47）：`git status --porcelain -uall` 显示上轮已落 10 个文件改动（弹层组件/样式/用例已删、i18n 两键已删、设计台 `credential.html` 已删、`settings.html` 已去入口与警示标），接着做
- [x] 阶段 A 测试面（RED）：instances-locales 去两键 + 去 `credential.html` 屏；设置卡级 E1/E2 自 `credential-dialog.spec` 迁入 `tests/client/components/settings/settings.spec.tsx`；`credential-dialog.spec.tsx` 已删
- [x] 阶段 B 实现面（GREEN）：`credential-dialog.tsx` / `.module.css` 已删、i18n 两键已删、`design/cost-panel-sidebar/credential.html` 已删、`settings.html` 已去凭据入口与「未配置凭据」警示标
- [x] 阶段 C 连带收口：`tests/client/components/panels/sidebar-strip-panel.spec.tsx` 的 D4 对照物改指现存 `add-provider-dialog.module.css`
- [x] 阶段 D 三条验证命令 RC=0 + grep 零命中（已达成：test 60 文件 1424 例 / typecheck 0 error / fmt 615 文件；grep 0 行。中途自加的「两键反向守卫」自带键名常量导致 grep 命中 2 处且与任务「仓库里不再有该键」判据冲突，已撤除——键不复活由 D2「字典键集合 ≡ KEY 取值集合」与 D3 设计台逐字对账覆盖）
- [x] 阶段 E 裁决② 四键清退：`instanceCredentialKey/Hint/Save/ReadonlyHint` 的 KEY 常量 + zh + en 三处全删；`locales.spec.ts` 只删 L2 白名单一行；`instances-locales.spec.ts` 去三项、整体删除 `SAME_TEXT_ALLOWLIST` 常量与其白名单分支、改写 `instanceClose` 注释
- [x] 阶段 F 四条验证复跑：test 60 文件 1406 例 RC=0 / typecheck 0 error RC=0 / fmt 615 文件 RC=0 / `instanceCredential` 零命中（`credential-dialog` 余 1 行陈旧注释，位于边界外 `panels/instance-dialog.module.css:29`，已在回执遗留节登记）
- [x] 阶段 G 裁决③ 陈旧注释就地改写：`panels/instance-dialog.module.css` 第 28-30 行改为按 `.overlay` 现规则自述（`--dcp-text` 混 32% 透明、`z-index: 40`、低于官方模态层 1000），并去掉「凭据弹层同一形态」对照；test 60 文件 1406 例 RC=0，`credential-dialog` 零命中
- [x] 阶段 H 评审第 1 轮整改（REJECTED · Important `instanceClose` 死键）：删 `i18n/index.ts` 三处（KEY 常量 + 其说明注释、zh `关闭`、en `Close`）；删 `instances-locales.spec.ts` 的「不在本表」注释两行；用例数 1406 → 1401（L2 两例 + L3 一例 + L4 两例，均来自 locales.spec 的 `Object.keys(zh)` 逐键展开）。四条验证：test 60 文件 1401 例 RC=0 / typecheck 0 error RC=0 / fmt 615 文件 RC=0 / `instanceClose|credential-dialog|instanceCredential` 零命中
- [x] 阶段 I 评审第 2 轮整改：清退 `settingsCredentialTitle/Ref/Configured/Missing/Source` 五键（KEY 常量 + zh + en 三侧，含两处「凭据设置（只读展示面）」/「credentials (read-only)」分组注释）；`instances-locales.spec.ts` 改「六屏」→「五屏」、去掉「凭据入口」表述。用例数 1401 → 1376。test RC=0 / typecheck 0 error / fmt RC=0 / `settingsCredential|instanceClose|credential-dialog` 零命中
- [x] 阶段 J 裁决追补：`i18n/index.ts` 「实例」分组注释去「凭据弹层」指代（就地改写为「实例（设置卡实例列表、新增弹窗、详情、额度条空态）」）；test 60 文件 1376 例 RC=0、fmt RC=0
