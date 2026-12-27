# 任务 4.5 实现回执 · 五屏人工对照与差异登记

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 4.5 节（_Requirements: 7.5, 8.5, 8.6, 10.1, 10.2_；_Depends: 4.4_；_UI: SC-02, SC-03, SC-07, SC-13, SC-14_）
- 工作目录：`.dsh/worktree/worktree/auto-2f21200b`
- 状态：完成（未提交、未推送；未动 `tasks.md` 勾选）

## 1 结论

五屏（SC-02 / SC-03 / SC-07 / SC-13 / SC-14）逐屏对照已完成并落盘；首批**十一项**差异逐项登记（D-01–D-11，字段齐全：位置 / 标准值 / 现状 / 影响 / 建议），对照中另行发现两项（D-12 / D-13）。逐屏结论：SC-02 七条符合、一条差异（D-04 的「右侧」位）；SC-03 六条符合；SC-07 七条符合（其中两条无判面：凭据字段与键值集合在本包不存在）；SC-13 四条符合（其中两条无判面）、一条差异（D-12）；SC-14 五条符合。待裁定项两项：`R-2-CL-CFG-16` 的空值口径（待裁定，落点规则面）与已收口的「字段行传草稿文本」（任务 1.7）。

新增文件：`docs/todo/20261203-配置页迁移差异.md`（119 行，32519 字节）。本轮只新增这一个文件 + 本回执。

## 2 逐屏结论表

| 屏 | 核对要点数 | 符合（含无判面） | 差异 | 结论落点 |
| --- | --- | --- | --- | --- |
| SC-02 · open-design-mcp · 配置页 | 8 | 7 | 1（第 ① 条 → D-04） | `docs/todo/20261203-配置页迁移差异.md` §2.1 |
| SC-03 · session-notification · 配置页 | 6 | 6 | 0 | 同文件 §2.2 |
| SC-07 · cost-panel · 配置页 | 7 | 7（其中 2 条无判面：③ 凭据字段、④ 键值集合——本包无该对象） | 0 | 同文件 §2.3 |
| SC-13 · cost-panel · 运行期界面 | 5 | 4（其中 2 条无判面：④ 本屏无徽章、⑤ 本屏无图标按钮） | 1（第 ③ 条 → D-12） | 同文件 §2.4 |
| SC-14 · cost-panel · 实例详情 | 5 | 5 | 0 | 同文件 §2.5 |

说明：SC-02 第 ① 条的「右侧有恢复默认」只成立到「按钮存在 + 默认态禁用」，位置未落，根因就是 D-04（`settings-field-row.module.css` 未落地）；SC-13 第 ③ 条只在「无窗口位」形态成立，带旧窗口位的失败态把原因丢了，单列为 D-12。SC-13 另有「失败档取灰而非稿面的 danger」一处不同向，属成本面板自己 spec 的既有裁定（需求 5.7），按不重复登记处理，理由写在 §2.4 的脚注里。

## 3 十一项登记摘要（编号 + 一句现状）

| 编号 | 一句话现状 |
| --- | --- |
| D-01 | 停用态只能在组件级快照里判（`plugin-config-page.spec.tsx:300-317`、cost-panel `settings.spec.tsx:1238-1254`）；实机里行关后 browser half 不加载，宿主按已注册 key 决定是否渲染整个配置节（`PluginManagerPage.tsx:1817`、`config-ledger.ts:40-52`）→ 7.5 的实机半区不可达 |
| D-02 | 宿主 `@deepseek-ai/dsh-client-ui-primitives` 入口只导出组件与类型（`src/index.ts:83-91`），`settings-form/fields.module.css` 的类无导出映射；包侧唯一取法是 import 宿主 CSS，`design.md:50` 明列禁止 |
| D-03 | 新增实例弹窗已用宿主 `Modal` 门户到 body（`add-provider-dialog.tsx:48,135-216`），落位合规；但 `07-cost-panel.html` 的四个 `<h2>`（`:27/:111/:460/:632`）里没有它的节点 |
| D-04 | `design.md:134` 列的 `settings/settings-field-row.module.css` 不存在，行根只带 `data-settings-field-row`、零 CSS；共享包 CSS 真源被守卫与 `classes.ts` 按三份登记（`shell-css-consistency.spec.ts:37-54`、`docs/limits/plugin-shared.md:5,14,18`） |
| D-05 | 布尔 / 有限集合 / 多行由 `nativeFieldOf`（`settings-field-row.tsx:304-380`）直接渲染宿主 `Switch` / 原生 `select` / `textarea`，标签与说明无类可挂；宿主 `fields.tsx` 只有 `SettingsValueField`(:49) 与 `SettingsSecretField`(:125)，CSS 无这三种形态的字段类 |
| D-06 | 字段行以 `spec.field` 直接作 DOM id（`settings-field-row.tsx:315,424,447,460`），无前缀入参；两处按包槽同页并存时同名字段撞 id。本仓暂无包注册行槽（`plugins.row.config` 零命中），冲突目前不可达 |
| D-07 | `docs/limits/cost-panel.md:11`、`session-notification.md:24`、`open-design-mcp.md:25` 三处仍写「自有 list 子槽 `heaven.plugins.settings.item` / order」；三包源码已无该注册（只剩五包在用聚合函数） |
| D-08 | standards 三处立据引文失效：`:258` 的 `.badge`/`.dot` 行号与 `card-model.ts:98`/`:141-155` 已漂（现 `:102`/`:165`）；`:266` 仍写 `status.command ?? t(KEY.statusIdle)`（现为 `statusConnectingHint`/`statusConnectedHint`，`card-model.ts:200,202`）；`:284` 的 `statusDisabledHint` 反例已被改写为带动作的文案，两支 hint 也已渲染 |
| D-09 | 根 `README.md:111` 仍写「设置卡渲染在本仓聚合 Tab 容器（「Heaven 插件」页）内」；13.1 只覆盖卡头举例一位，整体重写须单列一条 |
| D-10 | 行关形态只由 `pluginRowEnabled` 入参在组件级喂桩（`open-design-mcp-settings-card.tsx:79,134,159`；`fields.ts:66`；用例 `parameters-section.spec.tsx:328-356`）；宿主 `PluginConfigViewProps` 只有 `view` + 可选 `form`（`slot-contract.ts:26-31`），`PluginRowRef.enabled` 在 `plugins.detail.*` 面，注册点未传该入参 |
| D-11 | 实例项是 `configProviders` 数组元素，走 `api.updateInstance` / `POST …/route/limit-mode` 即时写（`config-provider-card.tsx:15-19`）；宿主 `volatileForm` 只沿对象字典递归（`schema.ts:37-48`）、`validatePaths` 只走对象键（`index.ts:400-411`）、非 volatile 路径在 `:389` 抛错 → 字段路径接不住数组下标 |

追加两项（不在首批清单，来历见正文 §3 与 §2.4 / §2.1）：

| 编号 | 一句话现状 |
| --- | --- |
| D-12 | `instance-strip-card.tsx:288` 在「非 ok 但仍有旧窗口位」时走 `cells` 分支，三个破折号顶掉 `reason`；三档原因在该形态下同屏同形（需求 10.5），用例 `runtime-surface.spec.tsx:159-184` 的夹具不带窗口位故未覆盖 |
| D-13 | `ui-design.md:31` 的组件映射仍指 `cfg-*` / 宿主 `.badge`、`.dot` / `.notice`，这三组类在迁移后都不存在（模块 CSS 顶层类清单已核，徽章与状态点改为宿主 `Tag`/`StateDot`，说明块为包内 `.note`） |

## 4 待裁定项

| 项 | 状态 | 落点 | 承担方 |
| --- | --- | --- | --- |
| `R-2-CL-CFG-16` 的空值口径：「空串不进遮蔽判定」的作用对象是取值信号，字段名信号仍判 | 待裁定（未收口） | 规则面——`docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-16` 条款文本；须单独立项把口径写进条款 | 规则面（一条只装规则修改的 spec）；本 spec 保留实作口径（`settings-field-row.tsx:239-263`）作实现基线 |
| 「字段行传草稿还是已保存值」 | 已收口 | `settings-field-row.tsx:66-75,424-427,436,500-506`；取数面 `plugin-config-page.tsx:60-69,310-319`；用例 `settings-card.spec.tsx:362,371,377` | 结论由任务 1.7 定：**传草稿文本**（`state.field(f)` 的 `text`），`state.value` 仍是已保存叶值，遮蔽判定按草稿文本走 |

## 5 验证

- **文件存在性**：`docs/todo/20261203-配置页迁移差异.md` 存在（119 行，32519 字节，权限 644，与同目录既有文档一致）；本回执 `.kiro/specs/20261203-config-migration-foundation/task-back/impl-4.5.md`。
- **条目计数**：`grep -c '^| D-'` → `13`；编号序列 `D-01 … D-13` 连续、无重复（`grep -o '^| D-[0-9]*'` 读数逐项列出）；其中 D-01–D-11 为首批十一项、D-12 / D-13 为逐屏追加。
- **逐屏节计数**：`grep -c '^### 2\.'` → `5`（SC-02 / SC-03 / SC-07 / SC-13 / SC-14 各一节）；每节的核对要点数与 `ui-design.md` 逐屏条数一致（8 / 6 / 7 / 5 / 5）。
- **`node scripts/check-repo.mjs`**：`RC=0`，末行 `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- **`pnpm lint`**：`RC=0`，输出仅一行命令行 `$ oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`（`--format=unix` 下零诊断不打印条目）。
- **未越界**：`git status --short` 里的**新增面**是 `docs/todo/20261203-配置页迁移差异.md` 与 `.kiro/specs/20261203-config-migration-foundation/task-back/impl-4.5.md`；`git diff --stat` 为空（无一处已跟踪文件被改）。工作树里另有四个未跟踪文件不属本任务：`task-back/impl-4.4.md` 与三份 `packages/*/tests/client/i18n/copy-audit.spec.ts`——它们是任务 4.4 的在飞产物，本任务未创建、未读取、未改动。`docs/standards/**`、`docs/limits/**`、`scripts/**`、各包 `src/**`、`tasks.md`、`ui-design.md` 均未改（D-13 建议的 `ui-design.md` 改动明确交 5.1）。
- **现状核对纪律**：每条「现状」都先读了对应文件再写；引用宿主的四处在 DSH 检出 `~/Workspaces/deepseek-harness` 内实读（`ui-primitives/src/index.ts`、`settings-form/fields.tsx`、`ui-plugin-manager/src/client/slot-contract.ts` 与 `PluginManagerPage.tsx`、`settings/settings/src/{schema.ts,index.ts}`），本文件把检出路径写在 D-02 一格里以便复核。稿面四处实读项目 `dsh-plugins` 的 `07-cost-panel.html`。

## 6 CONCERNS

1. **`D-12` 的修法不在本 spec 面内，且会牵动三面同值口径**：`stripReadoutOf` 与设置卡「当前值」列、详情弹层共用 `instance-quota.ts` 的读数投影（`docs/limits/cost-panel.md:34` 记着这条收敛）。要让「有原因时原因优先」成立，改的是渲染面互斥规则而不是投影本身，但仍可能重开三面一致的断言，故只登记、交给成本面板下一个 spec。
2. **`D-13` 属 spec 内文档面但仍不该由本任务顺手改**：本轮硬约束只允许改两个文件，因此把 `ui-design.md:31` 的修正明确写成「由 5.1 就地改」；若 5.1 不接，任务 5.1 的三处对齐核到这一行会把它当差异再记一次。
3. **SC-03 第 ④ 条只做了抽核**：本屏只判「无写死文案」（源文件零硬编码中文），字典命中率的分子 / 分母读数归任务 4.4；本任务开工时 `tasks.md` 4.4 未勾选（工作树里已有 4.4 的在飞产物，见 §5），本屏的「符合」不以 4.4 的读数为前提，也不代替它。
4. **「无判面」四处是按对象缺席判的，不是按条款豁免判的**：SC-07 ③/④ 与 SC-13 ④/⑤ 在本包确实没有对应对象（凭据字段 v0.9.0 收口、无键值集合、条上无徽章、无图标按钮），依据都给了文件或读数；若后续给该屏加上这些对象，「无判面」即失效，应在同一节改判并追加条目。
5. **D-01 / D-07 / D-09 的承担方都在宿主或规则面**：本 spec 无法自证这三项已修；回执只保证「登记了、落点写了、现状是实读的」，不声称已修。
6. **稿面读数依赖 Open Design 项目目录**：`~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html` 是工作区外路径，若该目录被重新派发覆盖，D-03 / D-12 / SC-13 的稿面行号需重取；本回执已把用到的行号段（`:27/:111/:460/:632`、`:719-736`、`:723-736`、`:740/:743`、`:757-773`）写进正文，便于按行号复核。
