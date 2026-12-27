# 12.1 全量套件与覆盖矩阵 · 验证证据

**结论：GO**

- 任务：`12.1 全量套件与覆盖矩阵`（spec `20261205-config-migration-tail`）
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-16ebacb5`
- HEAD：`d0411129`（`54c9897f` 规则面的 testTimeout + `d0411129` 本批实现与文档）
- 判定时点：2026-12-05 21:35 +0800
- 结论理由（四条，逐条附证据）：
  1. 全量套件一次跑绿：`pnpm check:all` 的 test 段 **RC=0**，275 文件 / 5730 用例（§0.1 的 run4）。
  2. 11.3 四屏实机核对已执行：`task-back/manual-T31.md`，四屏全部核过；核对中发现的 open-in-editor 箭头命中区 21×26（< 24）已修复并复测（§0.3）。
  3. 需求 11.1 / 11.2 的过时子句已按 lead 裁定就地改写为现行产品口径（会话 id 徽章与润色面在本批之前已下线），替代判据有用例承接（§1 需求 11）。
  4. 需求 12.2 的文档缺件已就地改写，按裁定记在任务 10.4 名下（§1 需求 12）。
- 表面读数差异：`pnpm check:all` 唯一红的是 `check:repo` 的 `R-1-CM-RT-14`（figma-mcp 的版本常量出口判据待收窄，既有假阳性），无本批新增命中（§0.4）。

---

## 0. 读数

### 0.1 全量测试套件（命令＝根 `package.json` 的 `test` = `pnpm -r test`）

| # | 命令 | 日志 | RC | 失败清单 | 合计 |
| - | ---- | ---- | -- | -------- | ---- |
| run1 | `pnpm -r test` | `task-back/logs/full-suite.log` | **1** | 1 条：`dsh-cost-panel tests/behaviors/scaffold.spec.ts > scaffold smoke > S1 host entry exports > name is cost-panel` —— `Error: Test timed out in 5000ms`（`scaffold.spec.ts:9`，`await import('../../src/index.ts')` 冷加载在并发负载下超时） | 该包 `Test Files 1 failed \| 82 passed (83)`、`Tests 1 failed \| 2068 passed (2069)`；`pnpm -r` 首败即中断，其余包未跑完 |
| run2 | `pnpm -r test`（同命令） | `task-back/logs/full-suite-rerun.log` | **0** | 无 | 9 包全绿：`275` 个测试文件、`5730` 条用例（20/249、20/487、25/323、22/561、32/645、83/2069、15/222、18/261、40/913） |
| run3 | `pnpm -r test`（同命令） | `task-back/logs/full-suite-run3.log` | **1** | 1 条（与 run1 **不同**用例、同一症状）：`dsh-cost-panel tests/behaviors/instances-integration.spec.ts:332 > 实例端点 × /state 联动（3.4） > 创建：响应回声新实例，随后 /state 出现同一实例，旧实例逐字节不变` —— `Error: Test timed out in 5000ms` | 该包 `Test Files 1 failed \| 82 passed (83)`、`Tests 1 failed \| 2068 passed (2069)`；其余包（shared / figma / open-design / prompt-hub / open-in-editor / ui-plus / session-notification）在中断前已各自全绿 |
| run4（最终） | `pnpm check:all` 的 test 段（同一条 `pnpm -r test`） | `task-back/logs/final-check-all.log`（段内 `ok test`；根 `logs/test.log`） | **0** | 无 | 9 包全绿：`275` 文件 / `5730` 用例；单用例默认超时已改为 20s（提交 `54c9897f`），并发负载不再吃满 5s |
| 定位复跑 A | `pnpm -C packages/dsh-cost-panel test`（整包） | `task-back/logs/t121-test-cost-panel-alone.log` | **0** | 无 | `83` 文件 / `2069` 用例全绿，`Duration 12.7s` |
| 定位复跑 B | `pnpm exec vitest run tests/behaviors/scaffold.spec.ts`（run1 红的那条） | 就地输出：`16 passed (16)`，`RC=0` | **0** | 无 | 单文件 227ms，`import 21ms` |

**归因与处置**：三次红都只出现在「9 包并发 + 该包 83 个文件 / 2069 条」的负载下，被超时的是**冷 `import` 与钩子链**（`transform 62s / import 72s`），默认 `testTimeout: 5000` 被吃满；同包单跑 `12.7s` 全绿——套件对负载敏感，与实现失败无关。lead 裁定把共享工厂（`scripts/lib/vitest.base.ts`）的单用例默认超时改为 20 秒，单独成提交 `54c9897f`（规则面不与功能新增混提交）。探针读数：同一条 6.2 秒用例不写显式超时默认通过、`--testTimeout=5000` 时红（`logs/final-timeout-probe.log`、`logs/final-timeout-probe-5s.log`）；run4 即为改后的全量读数。

### 0.2 全仓 typecheck（需求 4.5 的『全仓 typecheck 通过』）

| 命令 | 日志 | RC | 读数 |
| ---- | ---- | -- | ---- |
| `pnpm -r typecheck` | `task-back/logs/t121-typecheck.log` | **0** | `Scope: 9 of 10 workspace projects`；无 `error TS`；`EXIT_CODE=0` |

### 0.3 结论门（manual-T31）

- `task-back/manual-T31.md`：**存在**（实例 3081，核对时段 2026-12-05 20:43–20:58）。
- 四屏结论：SC-04 / SC-08 / SC-10 / SC-15 全部核过；核对中判出 1 处条款不达标（open-in-editor 下拉箭头命中区声明 21×21 / 渲染 21×26，小于 `R-2-CL-CFG-23` 的 24），已就地修复（`min-width/min-height: 24px`）并复测为 24×26，包内 645 条用例全绿。
- 票面规则「该文件有未核过项时 12.1 不得为 GO」：文件内**无未核过项**，该门通过。

### 0.4 门禁整读（`pnpm check:all`）

| 项 | 读数 |
| -- | ---- |
| lint / fmt:check / check:standards / check:gate / check:git / typecheck / test / build | 全部 `ok` |
| check:repo | `RC=1`，唯一命中 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`——`BRIDGE_VERSION` 与包版本撞数的**既有假阳性**（判据待收窄，`task-back/review-10.3.md` 已记；本批零新增命中） |
| 汇总 | 9 项中 8 项绿；日志 `task-back/logs/final-check-all.log`，逐项根 `logs/<name>.log` |

---

## 1. 覆盖矩阵（60/60 逐条）

判定列口径：`满足` = 实现位与用例位都能指到；`部分满足` = 有实现位/用例位但子句缺对象或只覆盖其一；`未核过` = 判据只能在实机面成立，本票无读数。
「实现位」列的行号取 HEAD `d0411129` 的文件。

### 需求 1 · ui-plus 配置页迁入包详情页（1.1–1.7）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 1.1 | `packages/dsh-ui-plus/src/client/index.ts:356`（`ctx.effect(() => registerSettingsCard(ctx))`）；`src/client/components/settings/register.ts:41,69-75`（槽 key = `@heavenzhen999/dsh-ui-plus`，只传 `packageName/namespace/fields/card`，无位置/排序入参）；位置由宿主决定 | `tests/client/components/settings/register.spec.ts:262`（槽 key = 包名、`locale = NS`、恰三键且无 `order`）；`register-render.spec.ts:223`（`view:'page'` 两行齐出） | 满足 |
| 1.2 | `src/client/components/settings/ui-plus-fields.ts:39-55`（`modelBadge` select 三值 + `enabled` boolean，各带 `labelKey`/`hintKey`）；字典 `src/client/i18n/index.ts:74-84` | `ui-plus-fields.spec.ts:54,59,63,68`（两项、形态、labelKey、hintKey）；`ui-plus-settings-card.spec.tsx:194,217`（下拉三选项 + 开关，行数 = 表长） | 满足 |
| 1.3 | 卡只消费 `state/actions/t`、只调 `actions.edit/reset`：`ui-plus-settings-card.tsx:97-118`；保存行唯一由共享包装 `dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:19`（宿主 `SettingsForm` 底部行） | `ui-plus-settings-card.spec.tsx:291`（复位/编辑点击后 `actions.save` 恒 0 次）；`register-render.spec.ts:243`（整页挂宿主表单，页脚恰一枚保存行） | 满足 |
| 1.4 | `ui-plus-settings-card.tsx:87`（两枚文案取 `KEY.settingsResetDefault` = 「恢复默认」/`KEY.settingsInvalidValue`）；常驻复位按钮 `dsh-plugin-shared/src/client/components/settings/settings-reset-button.tsx:28,36-39`；字段行 `overridden` 恒假（`settings-field-row.tsx:486`） | `ui-plus-settings-card.spec.tsx:223`（两枚常驻、默认禁用）、`:240`（无卡头/版本行/保存键/「已覆盖」「已更新」与空徽章容器）、`:311`（复位启用态按草稿判） | 满足 |
| 1.5 | `ui-plus-fields.ts:41`（`kind:'select'`）/`:49`（`kind:'boolean'`）；卡自有样式表已删（`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.module.css` 工作区为 `D`），包内无同角色字段类 | `ui-plus-fields.spec.ts:59`；`ui-plus-settings-card.spec.tsx:194-217`（原生 `select` 三选项 / `role=switch` 由共享字段行渲染） | 满足 |
| 1.6 | `src/client/i18n/index.ts:40-56`（`KEY` 常量面）+ `:74-84`（zh）+ `:93-106`（en）；字段表只带取词键（`ui-plus-fields.ts:43-52`） | `ui-plus-fields.spec.ts:103,116`（全部键在 zh/en 可查、源码代码面无中文）；`tests/client/i18n/locales.spec.ts:186-215`（四键中英逐字落盘） | 满足 |
| 1.7 | `src/client/components/settings/register.ts:72`（`namespace: NS`）；`NS` 值与迁移前同值（`tests/client/components/settings/register.spec.ts:282` 的字面量锚点 `@heavenzhen999/dsh-ui-plus` 未动），取值经 `configForms.get(NS)` 读 | `register.spec.ts:262`（注册项 `locale = NS`、scope 由 `configForms.get(NS)` 交回）、`:282`（`NS` 逐字等于 profile 条目 id 锚点）、`:307`（缺 `configForms` 时按字段默认值成页）；`register-render.spec.ts:121`（带 `{enabled:true, modelBadge:'always'}` 的 scope 渲染成页） | 满足（「同一命名空间」由字面量锚点钉住；端到端「旧 profile 数据」无实机读数 → 随 11.3） |

### 需求 2 · prompt-hub 配置页迁入包详情页（2.1–2.6）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 2.1 | `packages/dsh-prompt-hub/src/client/index.ts:445`（`ctx.effect` 注册）；`src/client/components/settings/register.ts:42,50-56`（槽 key = 包名、只四样入参） | `tests/client/index.spec.ts:784`（按包配置槽恰一条、槽 key = 包名、`locale` = 命名空间、无 `order`、旧聚合面零注册）；`settings/register-render.spec.ts:219,271`（页视图单行齐出、零第二入口） | 满足 |
| 2.2 | `src/client/components/settings/fields.ts:26-35`（唯一布尔字段 `promptButtonEnabled`，带 `labelKey`/`hintKey`）；字典 `src/client/i18n/index.ts:180-181,245-246` | `settings/fields.spec.ts:15,20,25`（一项、布尔、字段名与配置键逐字一致、默认值 = `CONFIG_DEFAULTS`）；`prompt-hub-settings-card.spec.tsx:141,163` | 满足 |
| 2.3 | 卡体在共享工厂 `dsh-plugin-shared/src/client/components/settings/boolean-only-settings-card.ts:84`（只 `actions.edit/reset`，不写盘）；保存行由宿主 `SettingsForm`（`plugin-config-page.tsx:19`） | `prompt-hub-settings-card.spec.tsx:174`（拨动开关交布尔草稿、不保存不写盘）、`:217,224`（只读/在飞一并禁用）；`register-render.spec.ts:237`（页脚恰一枚保存行） | 满足 |
| 2.4 | 共享工厂 `boolean-only-settings-card.ts:84`（文案键由本包给：`settingsResetDefault` / `settingsInvalidValue`）；本包卡 `prompt-hub-settings-card.tsx:31-36` | `prompt-hub-settings-card.spec.tsx:141`（常驻「恢复默认」逐字取字典）、`:151`（无覆盖徽章）、`:189`（复位交 `actions.reset`）、`:205`（默认禁用、偏离可点） | 满足 |
| 2.5 | `fields.ts:27`（`kind:'boolean'`）；包内卡样式表已删（`packages/dsh-prompt-hub/src/client/components/settings/prompt-hub-settings-card.module.css` 为 `D`）；字典 zh/en 两键齐 | `fields.spec.ts:15,43`；`prompt-hub-settings-card.spec.tsx:141,163` | 满足 |
| 2.6 | `register.ts:52-53`（`packageName: PLUGIN_PACKAGE_NAME`、`namespace: NS`）；源码面命名空间字面量只在 `i18n/index.ts` 一处 | `tests/client/index.spec.ts:784`（`locale` = 命名空间）；`settings/register-render.spec.ts:353-356`（卡文件不认识包名/命名空间，取数只在注册点） | 满足（同 1.7 的实机面随 11.3） |

### 需求 3 · ui-plus 启用字段为假时的说明位（3.1–3.6）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 3.1 | `ui-plus-settings-card.tsx:62-67`（`draftSpecOf`：启用行草稿 `'false'` → `hintKey = KEY.enabledOffHint`）；假态句 `src/client/i18n/index.ts:82`（zh「…本插件的工具未注册给模型；把启用字段打开并保存后恢复。」）/`:103`（en） | `ui-plus-settings-card.spec.tsx:343`（草稿假 → 换假态句，下拉行不受影响）、`:365`（假态句点名恢复动作）；`ui-plus-fields.spec.ts:146`（假态说明含「未注册给模型」语义 + 「打开并保存」动作） | 满足 |
| 3.2 | 判定规则由 3.1 的文案承接：假态句含动作，不是「已关闭/未启用」状态词（`i18n/index.ts:82`） | `ui-plus-settings-card.spec.tsx:365`（「不是只有状态词」）；`ui-plus-fields.spec.ts:146,153` | 满足 |
| 3.3 | `ui-plus-fields.ts:52`（常态 `hintKey = KEY.enabledHint`）；卡按草稿改取 `KEY.enabledOffHint`；两键在 zh/en 各一处（`i18n/index.ts:81-82`、`:101-103`） | `ui-plus-fields.spec.ts:103`（全部 `hintKey` 在 zh/en 可查）、`:129,136-153`（四键在两侧存在、复位与非法值沿用既有键名）；`locales.spec.ts:194,210` | 满足 |
| 3.4 | `ui-plus-settings-card.tsx:99-118`（启用行与徽章行同经 `SettingsFieldRow`，同一层级、带标签/说明；卡内无底部操作行） | `ui-plus-settings-card.spec.tsx:194`（两行同级齐出）、`:291`（编辑只改草稿）；`register-render.spec.ts:243`（底部只有宿主那一枚保存行） | 满足 |
| 3.5 | 写入计划由宿主 `SettingsFormModel` 按草稿算、经 scope `mutate` 落地；卡不参与（`plugin-config-page.tsx` 投影面），字段名 `enabled` 为扁平单段路径 | `register.spec.ts:324`（未编辑：保存路径里 `enabled` 出现 0 次、前后取值相等）、`:345`（编辑过：入参 `enabled` 逐字等于草稿，两向各一遍） | 满足 |
| 3.6 | 启用字段与插件行开关互不相干：`ui-plus-settings-card.tsx:91-95`（样式只跟**已保存** `enabled`，草稿不生效）；插件行开关在 `src/client/index.ts` 的装配面 | `register.spec.ts:378`（切字段只改草稿、不动插件行、保存只写本包命名空间）、`:401`（切插件行不改字段取值、不清草稿、不产生本包写入） | 满足 |

### 需求 4 · 聚合配置页与聚合注册入口退役（4.1–4.5）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 4.1 | 聚合面已删：`dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts`、`settings/settings-card-shell.tsx(+css)`、`components/plugins-settings-tab.tsx(+css)` 均为 `D`；`contracts/slot-names.ts` 删旧子槽常量。读数：`task-back/logs/t121-scan-req4-zero-hits.log` A/B/D 三组 `(0 hits)` | `register-render.spec.ts:278`（设置弹窗面零聚合页条目）；`prompt-hub/tests/client/index.spec.ts:784`（旧聚合面零注册）；`session-notification/tests/client/client-inject.spec.ts:450`（G1b：聚合子槽与宿主 Tab 席位零注册）；门禁 `scripts/check-repo.mjs:3004-3014`（`R-1-CL-SLOT-1`）、`R-2-CL-CFG-2/-3` | 满足 |
| 4.2 | 共享包删除面完成：`src/client/index.ts`（桶导出）、`components/classes.ts`（无 shell/tab 键）、`contracts/css-modules.d.ts`（只剩 `*.module.css` 通配声明，两份具名声明已删）；公司样式只余 `components/setting-row.module.css` | `tests/client/shell-css-consistency.spec.ts:89`（src 下 `.css` 清单只有 `setting-row.module.css`）、`:102-124`（`classes.ts` 导出键集与 module 键双向一致）；`contracts/slot-names.spec.ts:62`（10 条槽名两两不同，聚合常量已不在表内） | 满足 |
| 4.3 | 旧子槽名 `heaven.plugins.settings.item` 在 `packages/**`、`docs/limits/**`、根 `README.md` **0 命中**（`t121-scan-req4-zero-hits.log` 组 C；另一份 `static-after.log` 组 1a 同读数；`docs/standards/**` / `历史计划归档` 的沿革命中已单列、不在判面） | 无专属用例；由门禁判据 `R-1-CL-SLOT-1`（`scripts/check-repo.mjs:3004`）+ 本票静态扫描承接 | 满足（静态面；用例面为门禁而非 spec） |
| 4.4 | 聚合 Tab 容器与卡序表已删（见 4.1/4.2）；两包只注册 `plugins.bundle.config`（`register.ts:70-75`、`:50-56`），宿主设置弹窗面不再有条目来源 | `register-render.spec.ts:278`（注入面恰一条按包配置槽）；`prompt-hub/tests/client/index.spec.ts:784`；`client-inject.spec.ts:450` | 满足（界面实机面随 11.3） |
| 4.5 | 删除后 typecheck 全绿：`task-back/logs/t121-typecheck.log` `RC=0`（9 包） | 全量套件读数见 §0.1（run2 `RC=0`；run1/run3 的红为 5s 超时，非聚合残留）；穷尽 `it.skip` / `describe.skip`：仅 `prompt-hub/tests/behaviors/store.spec.ts:317,342`（root/win32 条件）、`ui-plus/tests/client/behaviors/styles.spec.ts:225-265`（`:has` 支持条件），**无一条由聚合面残留引入的空断言** | 满足（但「全量套件复跑读数一致」不成立，见 §0.1） |

### 需求 5 · 字号与圆角落档（5.1–5.5）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 5.1 | 九个包 client 样式表字号全落 `12/13/14/16/20/24`；配置项标签与取值控件走宿主字段类（宿主 `fields.module.css` 的 `.label` = 13、`.input` = 13，见 `logs/impl-9.8-audit.md:7`）；`boolean`/`select`/`multiline` 由共享字段行原生渲染、**无类无字号声明**（登记 D-05，`docs/todo/20261203-配置页迁移差异.md:16`） | `node .kiro/…/scan-tiers.mjs --all` → `task-back/logs/t121-scan-req5-tiers.log`：九包 `violations=0`、`档位外声明：0 处`、`RC=0`；13 档判据 = `logs/impl-9.8-audit.md` 对照表（三形态无声明，按 D-05 据实记录） | 满足（13 档在 bool/select 形态上不可机械取证，属已立项的 D-05，不计为本条不满足） |
| 5.2 | 圆角全落 `4/8/12/16/20/28`（含 `0`/`inherit`）；胶囊与圆点交宿主 `Tag`/`Switch`/`StateDot` 自带声明（`ui-plus/src/client/components/badge/badge.module.css`、`prompt-hub/src/client/components/panels/*.module.css` 的胶囊声明已删） | 同上 `scan-tiers` 圆角列 `0 处`；`shell-css-consistency.spec.ts:158`（插件 CSS 不得用页面底色 token，同类视觉纪律） | 满足 |
| 5.3 | 私有刻度清零：`--dcp-fs*` / `--dcp-radius*` 全仓 `0` 命中（本票复跑 `grep -rn -- '--dcp-fs\|--dcp-radius' packages/*/src` → 无输出）；`--dcp-*` 余项只剩色/间距/几何，不承载字号与圆角 | `scan-tiers.mjs` 的 `var()` 逐层解析（脚本头部 `collectVars`）即判据；历史读数 `logs/b5-private-scales.log`、`logs/b5-after.log` | 满足 |
| 5.4 | 使用点只取宿主档位/宿主变量（`--dsw-font-*` / `--dsw-radius-*`），未新增包内刻度（`scan-tiers.mjs` 的 `HOST_FONT` / `HOST_RADIUS` 表在扫描时对宿主声明逐值校验，漂移即抛错） | `t121-scan-req5-tiers.log`（`assertHostTokens` 通过 = 宿主六档齐在且同值）；`task-back/logs/static-after.log` 组 4（九包旧版本/刻度复算） | 满足 |
| 5.5 | 收敛只动 `*.module.css`：`git status` 内 SC-10 / SC-15 相关组件**零改动**（`ui-plus/src/client/components/badge/model-badge.tsx` 未改；`prompt-hub/src/client/components/panels/*.tsx` 未改，只改 3 份 `.module.css`）；已迁六包配置页结构同样只动样式 | 结构用例在收敛后仍绿：`ui-plus/tests/client/components/badge/model-badge.spec.tsx`（15 文件 / 222 用例）、`prompt-hub/tests/client/components/panels/prompt-hub-panel.spec.tsx`、`prompt-hub-launcher.spec.tsx`、`entry-form.spec.tsx`（22 文件 / 561 用例）——读数见 `full-suite-rerun.log` | 满足（「区块划分与组件构成不变」的实机观感随 11.3） |

### 需求 6 · 命名空间值单一常量承载（6.1–6.4）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 6.1 | `dsh-session-notification/src/client/i18n/index.ts:34`（`export const NS = 'heavenzhen999-dsh-session-notification'`）；`src/client/index.ts:62` 用 `[NS]` 计算键（不再抄第二份字面量）。本票复跑：`grep -rn 'heavenzhen999-dsh-session-notification' packages/dsh-session-notification/src` = **1 行** | `tests/client/index.spec.ts:28,31`（编译期 `Equals<LocaleNamespaceMap[typeof NS], NotificationsKey>`；运行期取 `keyof LocaleNamespaceMap = NS`） | 满足（「包内同值字面量只剩一处」由静态扫描取证，无用例直接计数） |
| 6.2 | 同 6.1：类型面键由常量推导（`[NS]: NotificationsKey`），改常量即改键 | 同 `tests/client/index.spec.ts:28`（值类型漂移即 tsc 红） | 满足 |
| 6.3 | 字典注册与取词仍走 `NS`：`src/client/index.ts` 的 `registerPluginLocale(NS, …)` + 取词路径不变 | `tests/client/client-inject.spec.ts:533`（zh/en 键集一致）、`:543`（只注册自己的 NS，不再代注册共享 Tab 的 NS）；`tests/client/index.spec.ts:33`（NS 可作键） | 满足 |
| 6.4 | 既有字面量断言未放宽 | `tests/client/client-inject.spec.ts:25`（`LOCAL_NS` 字面量锚点）、`:465`（`page.locale` 逐字 `= 'heavenzhen999-dsh-session-notification'`） | 满足 |

### 需求 7 · 默认值只由 schema 承载（7.1–7.4）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 7.1 | `packages/dsh-cost-panel/src/index.ts:161`（`const cfg = config ?? ConfigSchema({})`）；`packages/dsh-figma-mcp/src/index.ts:118`（同形）；两包 `behaviors/config.ts` 无 `defaultConfig` 导出 | `cost-panel/tests/behaviors/apply.spec.ts:745`（源码不出现 `defaultConfig`、且形如 `ConfigSchema(config ?? {})`）；`cost-panel/tests/behaviors/scaffold.spec.ts:43`（`defaultConfig` 不再导出）；`figma-mcp/tests/behaviors/config.spec.ts:105` | 满足 |
| 7.2 | 默认值只由 schema `.default(...)` 给（figma `behaviors/config.ts:18` 注释即为口径；cost-panel schema 引用 `CONFIG_DEFAULTS`）；未传 config 时交 `{}` 给 schema | `apply.spec.ts:707`（未传 config：工具注册 `session_usage`/`cost_route_pick`、`/state` 读数 5/5/rolling/300000、实例 0 条、零网络）；`figma-mcp/tests/tools/index.spec.ts:193`（未传 config 按 schema 默认装配，2 条路由照常注册） | 满足 |
| 7.3 | 同 7.1：两包 schema 面与组合入口均无 `defaultConfig` / 默认值常量（`cost-panel/src/behaviors/config.ts`、`figma-mcp/src/behaviors/config.ts`） | `scaffold.spec.ts:43`；`figma-mcp/tests/behaviors/config.spec.ts:105-113`（入口零 `defaultConfig`、schema 面不导出、值面不定义） | 满足 |
| 7.4 | 未改 schema 与注册面（两包 schema 文件只删 `defaultConfig`） | 两包全量测试在 run2 全绿（`cost-panel 83/2069`、`figma 20/487`）；默认值断言取值未变（`apply.spec.ts:707` 内的 5 / 5 / rolling / 300000 仍为该期望） | 满足 |

### 需求 8 · 逐实例投影单一来源（8.1–8.5）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 8.1 | `packages/dsh-cost-panel/src/routes/state.ts:165-180`（唯一组装点 `buildInstanceViews`）；`/state` 走 `:330`；`/refresh` 走 `src/routes/refresh.ts:52` | `tests/routes/instance-views-equivalence.spec.ts:132`（同一份实例数据经两端口组装，实例数组逐字段相等，含 `broken`/`quota` 的键存在性） | 满足 |
| 8.2 | `/state` 不再内联等价投影：`state.ts:328-331`（注释 + 单一调用），包内 `instances:` 组装只剩 `:193`（写端点回包）与 `:330`（读端点），都调同一函数 | 同 `:132`；`tests/routes/route-integration.spec.ts:325`（设置卡侧同样走 `buildInstanceViews`） | 满足 |
| 8.3 | JSDoc 已收敛为实际共用关系：`state.ts:147-164`（写明 `/state`、`/refresh`、实例集合面与写端点回包三处出口）——本票逐点复核：`:193` / `:330` / `refresh.ts:52` 与注释一致 | 无自动断言（文档类判据）；人工比对上述三处调用点 | 满足（人工核） |
| 8.4 | 单一组装点即「改一处作用两处」的实现形态（`:165-180`） | `instance-views-equivalence.spec.ts:132,185`（等价性 + `active` 缺席时 `broken` 缺席） | 满足 |
| 8.5 | `state.ts:141-143`（`broken` 按 `active` 是否给值决定是否下发，键可缺省） | `instance-views-equivalence.spec.ts:185`（列表读端点不传 active → `broken` 键缺席；`/state` → true/false 都下发） | 满足 |

### 需求 9 · figma-mcp 状态读数重拉（9.1–9.5）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 9.1 | `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx:225-229`（`wasSaving` 由真转假 → `refreshBridgeStatus()`）；`:206-209`（唯一读数通道，只落 `bridgeStatus`，不碰测试结果） | `tests/client/components/settings/figma-mcp-settings-card.spec.tsx:662`（保存落定：重拉成功进新档、失败进灰档「读数缺失」） | 满足 |
| 9.2 | `:278-282`（启用行 `onEdit` 内 `void refreshBridgeStatus()`） | `:696`（启用切换：重拉成功/失败两类都进状态段） | 满足 |
| 9.3 | `:239-250`（`runTest`：探测 → 结果行 → 重拉读数 → 复位 `testing`；结果不回填状态段） | `:728`（点测试后状态段取重拉读数）、`:750`（不改 `state.value`、`actions.save` 零次）、`:435`（测试行与状态行分属两个段容器） | 满足 |
| 9.4 | 本包无清除动作（卡内无 clear 动作/按钮）；豁免已写进 UI 契约 `.kiro/specs/20261205-config-migration-tail/ui-design.md:105`（「本包无清除动作…显式豁免」）与 `design.md` 的 System Flows 豁免句 | 无自动断言（条款类判据）；判面 = 卡内无清除入口（`figma-mcp-settings-card.tsx` 全文无 clear 动作） | 满足（人工核） |
| 9.5 | 计数点三处：挂载 `:213-219`、保存落定 `:225-229`、启用切换 `:278-282` | `:601`（读数计数按「挂载 1 + 保存落定 1 + 启用切换 1」递增，三次读数都进状态段） | 满足 |

### 需求 10 · figma-mcp 桥档读数直接断言（10.1–10.4）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 10.1 | `src/client/components/settings/card-api.ts` 的 `readBridgeStatus`（成功返快照；错误信封/网络异常/非 JSON 返 `null`，fail-open；取数面不做形状校验） | `tests/client/components/settings/card-api.spec.ts:50`（成功）、`:63`（错误信封 → null）、`:69`（网络异常 → null）、`:80`（非 JSON → null） | 满足 |
| 10.2 | 三处调用面同 9.5 | `figma-mcp-settings-card.spec.tsx:643`（挂载：成功/失败）、`:662`（保存落定：成功/失败）、`:696`（启用切换：成功/失败） | 满足 |
| 10.3 | 结构异常走卡面默认分支：`bridgeStatusBranchOf` 不识别 → 灰档「状态未知」，取 `settings.status.unknown` / `.unknownSummary`（未新增校验代码） | `:569-598`（缺 `state`、字段类型不符、`state` 在四态闭集外三形态各断言灰档 + 双键，zh/en 各一遍） | 满足 |
| 10.4 | 取数面只依赖注入的 `fetch`，不建真实桥 | `card-api.spec.ts` 全程 `fetch` 替身；卡面用例用 `api` 替身与 `api.calls` 计数（`:600` 组） | 满足 |

### 需求 11 · 两屏运行期界面保持落位与状态（11.1–11.4）

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 11.1 | ui-plus 会话头模型徽章：`src/client/components/badge/model-badge.tsx` + `badge.module.css`（会话头槽 `conversation.session.header.actions`，见 `docs/limits/ui-plus.md:18`）。需求子句已按裁定改写为现行产品口径（多个会话的徽章互相独立、无模型信息整组不显示） | `model-badge.spec.tsx:565`（会话 a/b 两枚徽章互不影响、无模型信息整组不显示且不留空容器）、`:471-495`（前置门一律零占位）、`:531`（仅主会话） | 满足 |
| 11.2 | 浮层落位与同宽：`src/client/components/panels/prompt-hub-launcher.tsx`、`prompt-hub-panel.tsx` + `*.module.css`（锚定 composer 实测矩形）；空态两分支 `prompt-hub-panel`。需求子句已按裁定改写（落位 / 同宽 / 水平对齐 / 空态） | `prompt-hub-panel.spec.tsx:372-503`（贴卡片上边缘、宽度取锚定实测 ±2px、左缘对齐、跟随与兜底）、`:996`（两种空态互斥）、`prompt-hub-launcher.spec.tsx:297`（开合） | 满足 |
| 11.3 | 两屏不带「恢复默认」：运行期组件不引用共享字段行/配置卡（`model-badge.tsx`、`prompt-hub-panel.tsx` 无 `data-settings-reset`）；文案取各自字典；图标按钮命中区按 `R-2-CL-CFG-23` | 无用例：命中区与「两屏无复位按钮」由实机判据承接 | 满足（`manual-T31.md` §3 逐屏读数；箭头命中区缺陷已修并复测） |
| 11.4 | 收敛只动样式表：`ui-plus/src/client/components/badge/badge.module.css`、`prompt-hub/src/client/components/panels/{entry-form,prompt-hub-launcher,prompt-hub-panel}.module.css` 改动；对应 `.tsx` 零改动（`git status` 可核） | 结构用例在收敛后全绿：`model-badge.spec.tsx`、`prompt-hub-panel.spec.tsx`、`prompt-hub-launcher.spec.tsx`、`entry-form.spec.tsx`（读数见 `full-suite-rerun.log`） | 满足（实机观感随 11.3） |

### 需求 12 · 版本 lockstep 与文档口径（12.1–12.5）

版本读数（本票逐包读盘，`package.json` / `src/version.ts` 的 `definePluginVersion(…, 'x.y.z')` / `tests/version.spec.ts` / 包 `README.md:3` / `docs/limits/<包>.md:3`）：

| 包 | 版本 | 五处一致 |
| -- | ---- | -------- |
| dsh-ui-plus | 0.6.0 | ✔（package.json、`src/version.ts:14`、tests/version.spec.ts、README:3、limits:3） |
| dsh-prompt-hub | 0.2.0 | ✔（同五处） |
| dsh-plugin-shared | 0.4.0 | ✔（无版本声明文件 → 三处字面量 + `tests/version.spec.ts:62` 的 `assertVersionMatchesPackageJson`，与 tasks 评审 N4 口径一致） |
| dsh-cost-panel | 0.14.0 | ✔ |
| dsh-figma-mcp | 0.6.0 | ✔（另有运行期 `src/behaviors/bridge-client.ts:72` `CLIENT_INFO.version='0.6.0'`） |
| dsh-session-notification | 0.9.0 | ✔（另有 `tests/package-assets.spec.ts:25` 硬断言 0.9.0） |
| dsh-git-worktree | 0.15.1 | ✔ |
| dsh-open-in-editor | 0.13.1 | ✔ |
| dsh-open-design-mcp | 0.2.1 | ✔ |

| ID | 实现位 | 测试位 | 判定 |
| -- | ------ | ------ | ---- |
| 12.1 | 见上表九包；根 `README.md` **无包版本展示位**（改写后卡头举例段整段删除，`git diff README.md` 可见），该子句空置 | 九包 `tests/version.spec.ts` 各 3 条；`session-notification/tests/package-assets.spec.ts:25` | 满足 |
| 12.2 | 两包 README / limits 已改按包槽口径（`packages/dsh-ui-plus/README.md:5,81-83`、`docs/limits/ui-plus.md:16,29,33`、`packages/dsh-prompt-hub/README.md:42`、`docs/limits/prompt-hub.md:16`）；原先的 `docs/limits/open-design-mcp.md` 两处聚合口径已就地改写为宿主按包配置槽口径，按裁定记在任务 10.4 名下（`task-back/impl-10.4.md` 追加节） | 无用例（文档判据）；`grep -rn "Heaven 插件\|聚合 Tab" README.md docs/limits packages/*/README.md` 0 命中 | 满足 |
| 12.3 | 根 `README.md:109-127`（「跨包契约：按包配置页」整节就地改写，聚合 Tab 容器叙述已删）；`docs/limits/plugin-shared.md:11`（「唯一一份共享组件 `.module.css`」与实际一份一致） | `shell-css-consistency.spec.ts:89`（真源一份）+ 文档口径同源 | 满足 |
| 12.4 | 沿革句保持原样：`packages/dsh-ui-plus/README.md:98`（「v0.5.0 下线…」）、`packages/dsh-prompt-hub/README.md:36`（「骨架期（v0.1.0）」）未被改写；`docs/standards/**` 与 `历史计划归档` **零改动**（`git status` 无这些路径） | 无用例；判据 = 工作区改动白名单 | 满足（人工核） |
| 12.5 | 旧版本字面量在 lockstep 点位零残留（本票逐包 `grep '<旧版本>'`：仅余上述两处沿革句；figma 命中的 `0.5.0` 是 `protocolVersion '2025-06-18'` 里的子串，非包版本） | `tests/version.spec.ts` 九包在 run2/run3 全绿 | 满足 |

---

## 2. 未满足 / 缺件清单（点名 ID）

**阻塞项：无。** 60 条验收标准逐条有承载（§1）；原列的四项已在裁定后收口：

| 原缺件 | 处置 |
| ------ | ---- |
| 11.3 四屏实机核对 | 已执行并全部核过；核对中判出的箭头命中区缺陷已修并复测（§0.3） |
| 11.1「会话 id 徽章」子句 | 按裁定就地改写需求为现行产品口径，替代判据 = 两个会话的模型徽章互不影响 + 无模型信息整组不显示 |
| 11.2「润色两态」子句 | 按裁定就地改写需求（落位 / 同宽 / 水平对齐 / 空态），替代判据 = `prompt-hub-panel.spec.tsx:372-503` |
| 12.2 `docs/limits/open-design-mcp.md` 两处聚合口径 | 已就地改写，按裁定记在任务 10.4 名下 |

**不计入未满足、在 12.2 记明的读数差异**：

- 全量套件的并发超时已按裁定处置（默认 20s，提交 `54c9897f`），run4 一次跑绿（§0.1）。
- 5.1 的「正文档 13」在 `boolean` / `select` / `multiline` 三形态没有字号声明可核（走共享字段行原生渲染），已作为 D-05 立项（`docs/todo/20261203-配置页迁移差异.md:16`），按「配置页只承担自己样式面的字号」不作本条违规。

---

## 3. 跨任务一致性核对（实现 / 测试 / 文档三处）

| 契约 | 实现 | 测试 | 文档 | 结论 |
| ---- | ---- | ---- | ---- | ---- |
| 槽 key = 包名 | `ui-plus settings/register.ts:41,71`；`prompt-hub settings/register.ts:42,52` | `register.spec.ts:262`；`prompt-hub/tests/client/index.spec.ts:784` | 根 `README.md:115`（「包名（槽 key，逐字等于 npm 包名）」）、`docs/limits/ui-plus.md:16,29`、`docs/limits/prompt-hub.md:16` | 一致 |
| 配置命名空间 = profile 条目 id | `namespace: NS`（两包 `register.ts:72` / `:53`）；`NS` 与包名不同名 | `register.spec.ts:262,282`；`prompt-hub/tests/client/index.spec.ts:784` | 根 `README.md:115`（「配置命名空间（= profile 条目 id）」）、`:119`；`packages/dsh-ui-plus/README.md:83`（`heavenzhen999-dsh-ui-plus`） | 一致 |
| 无 `order` | 注册项只三键（`packageName/namespace/fields/card` → 包装后 `{name,key,locale}`） | `register.spec.ts:262`（「恰三键且无 order」）；`prompt-hub/tests/client/index.spec.ts:784` | 根 `README.md:117`（「注册项不带 `order` 或其它排序字段」） | 一致 |
| 一份共享样式 | 共享包只剩 `components/setting-row.module.css`；两份聚合样式随卡壳/Tab 删除 | `shell-css-consistency.spec.ts:89,102-124` | `docs/limits/plugin-shared.md:11`（「唯一一份共享组件的 `.module.css`」）、根 `README.md:120-122` | 一致 |
| 字号档位 | 九包样式表全落 `12/13/14/16/20/24`；标签/控件取宿主 `.label`/`.input` = 13 | `t121-scan-req5-tiers.log`（0 处档位外） | `docs/standards/2-client-设计稿.md:102-112`（条款原文，未改）；`docs/limits/*` 未重复列取值（符合「条款族单一来源」） | 一致（bool/select 形态无声明，见 D-05） |
| 版本号 | 九包 `package.json` / 版本声明 / 测试 / 包 README / limits 同值（见 §1 需求 12 表） | 九包 `tests/version.spec.ts` 全绿 | 同上五处 + `docs/limits/plugin-shared.md:3` | 一致 |
| 聚合口径 | 代码面零命中（`t121-scan-req4-zero-hits.log`） | 零第二入口用例 + 门禁 `R-1-CL-SLOT-1` | 根 README 与九份 `docs/limits/**` 均已改；`docs/limits/open-design-mcp.md` 的两处按裁定记在 10.4 名下 | 一致 |

---

## 4. design.md 端到端对齐（逐项落点）

### 4.1 设计点名的组件与契约，代码落点

| design 项 | 代码落点 | 判定 |
| --------- | -------- | ---- |
| `UIPLUS_FIELDS`（`settings/ui-plus-fields.ts` 形态） | `packages/dsh-ui-plus/src/client/components/settings/ui-plus-fields.ts:39`（`prompt-hub` 用 `settings/fields.ts`）；design 的文件名已按实况回写 | 有落点 |
| `UiPlusSettingsCard(props: ConfigCardProps)` | `ui-plus-settings-card.tsx:84`（`export function UiPlusSettingsCard(props: ConfigCardProps)`） | 有 |
| 启用假态说明位按**草稿**选键 | `ui-plus-settings-card.tsx:62-67` + `KEY.enabledOffHint`（`i18n/index.ts:82,103`） | 有 |
| 布尔行 `onEdit` 还原布尔、下拉原样交字符串 | `ui-plus-settings-card.tsx:111-114`；共享工厂 `boolean-only-settings-card.ts:84` 区段 | 有 |
| `PromptHubFields` / `PromptHubSettingsCard` | `prompt-hub/src/client/components/settings/fields.ts:35`、`prompt-hub-settings-card.tsx:36-38` | 有 |
| `registerBundleConfigPage`（入参四样、`locale = NS`、无 `order`） | `dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`（保留的唯一注册器）；两包 `register.ts:50-56` / `:69-75` | 有 |
| `SettingsFieldRow` / `ConfigFieldSpec` / `ConfigCardProps` / `booleanOnlyFieldRowLabels`（只读消费） | `shared/src/client/components/settings/settings-field-row.tsx:71`；`settings/config-field-specs.ts`；`settings/plugin-config-page.tsx:80` | 有 |
| 共享包删除面（注册器以外的聚合面 + 桶导出 + 类导出 + CSS 守卫 3→1） | 见 §1 需求 4 行 4.1/4.2；`shell-css-consistency.spec.ts:89` | 有 |
| `LocaleNamespaceMap` 键推导 | `dsh-session-notification/src/client/index.ts:60-63`（`[NS]: NotificationsKey`） | 有 |
| cost-panel / figma-mcp 组合入口默认值面 | `cost-panel/src/index.ts:161`、`figma-mcp/src/index.ts:118` | 有 |
| `buildInstanceViews(instances, deps, active?)` 单一来源 + JSDoc 写实际共用关系 | `cost-panel/src/routes/state.ts:165-180`、`:147-164`（JSDoc）；调用点 `:193`、`:330`、`refresh.ts:52` | 有 |
| figma 重拉三触发点（挂载 / 保存落定 / 启用切换）+ 测试不回填 | `figma-mcp-settings-card.tsx:213-219`、`:225-229`、`:278-282`、`:239-250` | 有 |
| `FigmaMcpCardApi.readBridgeStatus` 直接断言（成功 / 错误信封 / 异常 / 非 JSON / 结构异常落灰档） | `card-api.ts`；`card-api.spec.ts:50-80`；卡面灰档 `figma-mcp-settings-card.spec.tsx:569-598` | 有 |
| 清除子句豁免（`R-2-CL-CFG-19` 同类例外） | `ui-design.md:105`；`design.md` System Flows 豁免句 | 有 |
| `SC-04` / `SC-08` / `SC-10` / `SC-15` 四屏 | 四屏的组件与用例落点见需求 1 / 2 / 11；实机读数见 `manual-T31.md` | 有（实机已核） |
| 样式面（私有刻度删除、按档位收敛） | 字号 / 圆角两族私有刻度已删（`--dcp-fs*` / `--dcp-radius*` 0 命中）；`cost-panel/src/client/components/settings/cost-panel-settings-card.module.css` 的 `:root` 仍留色 / 间距 / 几何变量（如 `:197` 的 `--dcp-sp-2`，不承载字号与圆角）；读数 `t121-scan-req5-tiers.log` | 有（design 已按实况回写为「删字号 / 圆角两族」） |
| 版本与文档面（九包 + 根 README + limits） | §1 需求 12 表 | 有 |

### 4.2 design.md 与实现的差异（2026-12-05 按裁定回写）

原列 5 项，D-1 / D-2 / D-3 / D-5 属 design 落后于实现，已就地回写；D-4 一致、无需改：

| # | 原差异 | 回写结果 |
| - | ------ | -------- |
| D-1 | 新增共享卡工厂 `createBooleanOnlySettingsCard` 与 design 的「不新增抽象 / 不新建共享组件」自相矛盾 | `design.md` 的架构段改为「本批新增两处共享面」（卡工厂 + 作用域类型），File Structure Plan 补该文件 |
| D-2 | 契约结构面新增 `contracts/config-scope.ts`，design 未列 | File Structure Plan 与 Modified Files 各补该文件；`src/client/index.ts` 的转出说明同步 |
| D-3 | ui-plus 字段表实为 `settings/ui-plus-fields.ts`（design 写 `settings/fields.ts`） | 目录树改为实况；`prompt-hub` 保持 `fields.ts` |
| D-4 | 结构化异常「不校验、原样下发」的落点 | 一致，未改 |
| D-5 | cost-panel 的 `:root` 只删了字号 / 圆角两族，色 / 间距 / 几何变量仍在，design 写「整块移除」 | 「客户端样式面（需求 5）」与 Modified Files 改为「删字号阶梯与圆角刻度两族，其余保留」；静态判据改为「`--dcp-fs*` / `--dcp-radius*` 声明 0」 |

---

## 5. 边界与复跑

- 本票首轮（20:37 读数）**只读 + 落证据**，未改包文件；裁定后的收口由 lead 在本工作区执行：`requirements.md` 11.1 / 11.2 与 `design.md` 四处、`tasks.md` 11.3 的「三态」口径、`docs/limits/open-design-mcp.md` 两处、`scripts/lib/vitest.base.ts` 的 20s 默认超时，分两笔提交（`54c9897f` 规则面、`d0411129` 实现与文档）。
- `pnpm check:all` 已在收口后的同一工作树跑过一次整读（§0.4），根 `logs/` 内逐项日志与本票引用的证据是同一份，没有各跑一次；`check:repo` 的唯一红是既有假阳性。
- 证据新鲜度：run4 与 §0.4 的读数产生于两笔提交之后、再无代码改动。
- 复跑命令（逐条可重放）：

```sh
# 全量套件（同一条命令，读数可能因并发负载在 0/1 间摆动）
pnpm -r test

# 全仓 typecheck
pnpm -r typecheck

# 归因复跑（稳定全绿）
pnpm -C packages/dsh-cost-panel test
cd packages/dsh-cost-panel && pnpm exec vitest run tests/behaviors/scaffold.spec.ts

# 档位扫描（0 处档位外）
node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs --all

# 聚合面 / 旧子槽名零命中
grep -rnE 'registerPluginsSettingsCard|ensurePluginsSettingsTab|SettingsCardShell|PluginsSettingsTab|PLUGINS_SETTINGS_CARD_ORDER|PLUGINS_SETTINGS_ITEM_SLOT' packages/*/src
grep -rn 'heaven\.plugins\.settings\.item' packages docs/limits README.md
```

- 证据文件索引：`logs/full-suite.log`（run1）、`logs/full-suite-rerun.log`（run2）、`logs/full-suite-run3.log`（run3）、`logs/t121-test-cost-panel-alone.log`、`logs/t121-typecheck.log`、`logs/t121-scan-req4-zero-hits.log`、`logs/t121-scan-req5-tiers.log`；最终读数 `logs/final-check-all.log`、`logs/final-timeout-probe.log`、`logs/final-timeout-probe-5s.log`。
