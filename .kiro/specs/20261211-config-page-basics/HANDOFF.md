# 交接件：20261211-config-page-basics

写于 2026-12-12 14:20。给接手的新会话用。上一任在 `/kiro-spec-tasks` 阶段卡了 38 轮评审，未落盘 `tasks.md`。

---

## 1. 一句话现状

三份设计产物（requirements / ui-design / design）已生成并批准，`spec.json` 的 `phase` 是 `design-generated`、`ready_for_implementation` 是 `false`。**任务清单还没写**。当前卡在两件事：一是用户裁定 A 之后三份文档有残留旧口径未改完，二是评审还有 9 条未修。

## 2. 环境

- worktree：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f9804012`
- 分支：`worktree/auto-f9804012`
- 仓根无 `node_modules`，开工第一条必须是 `pnpm install --frozen-lockfile`
- 全量门禁：`pnpm check:all`（9 项）

## 3. 用户已定的决策（不要推翻）

### 决策 A：figma 卡内的「启用」开关是真配置项

2026-12-12 用户明确裁定。依据不是新想法，而是既有条款 `R-2-CL-CFG-11`「两道启用闸串联」早就要求：

- profile 行开关决定插件是否加载（关掉则整包不出现，卡也看不到）
- `enabled` 启用字段决定工具是否注册给模型
- **两面取值互不写入**：保存不替用户改启用字段、切换启用字段不改插件行
- 启用字段为假时，字段说明位必须写「工具未注册给模型」**并点名恢复动作**（把启用字段打开并保存）

原来 figma 没有这个字段，是因为它挂在行槽上有 row toggle；本批撤行槽后那个 toggle 没了，卡内 `enabled` 补位。**这不是推翻「行开关是唯一加载边界」，而是撤行槽的必然后果。**

### 其他已落定的口径

- figma 配置页是 `R-2-CL-CFG-19` 的「参数 → 验证 → 状态」三段 + 说明块（说明块不计段数，「使用前置」块落在参数段与验证段之间，条款明写不判违规）
- 布尔字段行一律堆叠形态（需求 1.1 无条件，无例外）
- 动作行按钮只写动作词，状态只进描述行（需求 2.1/2.2）
- 九包版本 lockstep 到 `0.16.0`

## 4. 三份产物的当前状态

### requirements.md —— 7 个需求 24 条

已按决策 A 改过：

- 需求 3.1：四部分「参数（`enabled` 启用开关 + 恢复默认）、验证段、状态段、说明块」
- 需求 4：整条改回「草稿 + 保存」模型（拨开关只改草稿 / 保存中同一键改文案 / 失败文案在保存键左侧 / 离开丢弃草稿、无放弃类按钮）

**未改完的**：需求 4 缺「`enabled` 为假则 5 个 `figma_*` 不注册、路由仍可答状态、保存后重挂」这条可观察结果；需求 5.3 措辞说「不提供提交动作」但实际删的是「清除配置」（见第 5 节第 3、9 条）。

### ui-design.md —— 9 屏

SC-22 已改为四部分 + 8 条核对要点。

**未改完的**：`:187` 还留着「`config.enabled` 已退场…卡内不渲染该行，此偏差登记待下一轮改稿」（见第 5 节第 1 条）。

### design.md

figma 段已重写：

- 四部分，参数段是布尔行（复用任务 2 的堆叠）
- `Config` 从 `z.object({})` 改成 `z.object({ enabled: z.boolean().default(true).volatile() })`
- 服务端按 `enabled` 门控工具注册（现状 `src/index.ts:144-152` 是恒注册 5 个 `figma_*`）
- 文件面补了 `src/shared/config.ts`、`src/behaviors/config.ts`、`src/index.ts`
- Testing Strategy 补了两组集成测试（草稿保存链路、服务端门控）

**未改完的**：`:189` System Flows 还写「本包没有可编辑字段，草稿与保存全在宿主内」；`:45` 还写「`config.enabled` 退场后由该槽承载包级开关」；`:227` 说「头行是宿主的 `.head`」与代码相反（见第 5 节第 2、6 条）。

## 5. 评审剩余 9 条（逐条给位置与改法）

上一轮评审结论 `NEEDS_FIXES`。以下按要紧程度排序。

| # | 位置 | 问题 | 改法 |
| --- | --- | --- | --- |
| 1 | `ui-design.md:187` | 仍写「`config.enabled` 已退场…卡内不渲染该行，此偏差登记待下一轮改稿」，与需求 3.1 四部分完全相反 | 就地删除这段，改为四部分口径 |
| 2 | `design.md:189`、`design.md:45` | `:189`「本包没有可编辑字段，草稿与保存全在宿主 `SettingsForm` 内」、`:45`「`config.enabled` 退场后由该槽承载包级开关」都是无字段口径 | `:189` 改为「卡内有 `enabled` 草稿，写入经宿主保存键」；`:45` 改为「`enabled` 为卡内参数」 |
| 3 | `requirements.md:48-51` | 需求 4 没写服务端门控的可观察结果，任务 4 的 `_Requirements: 3.1, 4.1` 无从对应 | 在需求 4 补一条 AC：「`enabled` 为假时 5 个 `figma_*` 不注册、路由仍可答状态查询；改为真并保存后重新注册 5 个」 |
| 4 | 任务 4 票面 | 只有初始真/假与 schema 默认值三类用例，缺「注册后切换重挂」（重复注册、dispose 幂等） | 补一条用例；点名既有机制 `ctx.on('loader/volatile-update')`（参考 `packages/dsh-open-in-editor/src/index.ts`） |
| 5 | 任务 5 票面 + `ui-design.md` SC-22 组件映射 | 条款 `R-2-CL-CFG-11` 要求 `enabled` 为假时说明位写「工具未注册给模型」+ 恢复动作，任务 5 只写「新增 label / hint 键」，SC-22 组件映射没列 hint | 任务 5 补该字典值的文案要求与快照断言；SC-22 组件映射补 hint 位 |
| 6 | `design.md:227` | 写「头行是宿主的 `.head`、本组件管不到它的内衬」，但代码里 `nativeFieldOf` 产出的是 `div[data-settings-field-shell]` 直挂 label/control/hint，**没有 `.head`** | 改为「布尔行的可见标签是 `.field` 内的 `span[data-settings-field-label]`，本组件可直接挪进自有头行」 |
| 7 | 需求 3.1 与任务 5 | 需求写「自上而下 参数→验证→状态→说明块」，条款 `R-2-CL-CFG-19` 明写「使用前置」块落在参数段与验证段之间；任务 5 只断言「四部分各一处」不判序 | 需求改为「参数段 →（使用前置说明块）→ 验证段 → 状态段」，说明块不计段数；任务 5 补顺序断言 |
| 8 | 任务 8 | 纯簿记票（只抄 2/6/7 的边框结论做口径核对），10.1 已承担跨任务一致性，且不产源码改动 | 并入 10.1，或把核对结果写进各票验收 |
| 9 | `requirements.md:59` | 需求 5.3 说「不提供提交动作」，但 design 认定实际删的是「清除配置」（`buttonClear`），全包无 `submit` / 「提交」键 | 需求 5.3 改为「不提供清除配置动作」，任务 6 的判据随之改为判 `buttonClear` 键删除 |

## 6. 任务图当前草稿

9 张实现票 + 1 父票 + 3 收尾票。这是上一轮送评审的版本，**已吸收第 5 节之外的历轮修正**（figma 拆成服务端票与客户端票）。

### 票 1 · 执行期前置与基线

- `pnpm install --frozen-lockfile` RC=0
- `pnpm -r build` RC=0（worktree 初始 `lib/` 为空）
- `DSH_HOME=<home 根> node scripts/install-local.mjs --profile <p>`（须点名 profile；本机有 web / desktop / open-design 三个），装完重启宿主
- 基线落盘 `task-back/pre-batch-status.txt`：首行 `git rev-parse HEAD`，其后 `git status --porcelain` 原样
- 核 `plugins.bundle.config` 槽契约，落盘 `task-back/slot-contract.md`：
  - `BundleConfigPageOptions` 四字段：`packageName`（槽 key = npm 包名）、`namespace`（profile 条目 id，**与槽 key 不同名**）、`fields`、`card`
  - 注入 props 与保存通道
  - 同 `packageName` 重复注册**返回既有 disposer、不抛错**（抛错在宿主 keyed 槽那层）——见 `plugins-config-slot.ts:87-91`
  - 共享 `plugins-config-slot.ts` 要求 `inject` 必含 `slots`
- 完成：node_modules 就位、install 与 build 各 RC=0、install-local 退出码 0、快照首行 40 位 SHA、槽契约五条结论各一行
- 本票不跑全量门禁
- `_Requirements: 3.4_`

### 票 2 · 共享字段行：布尔行的头行与三盒同右缘

范围限 `kind === 'boolean'`。两步改：

- **(a) 布尔行自建头行**：把布尔行当前的可见标签（`.field` 内的 `span[data-settings-field-label]`）挪进 `.row` 内本组件自己的头行节点，复位键作为它的流内末项（`margin-left: auto` 靠右）
- **(b) 布尔行去右内衬**：新增修饰类 `.rowIsBoolean { padding-right: 0 }` 用在布尔行上，复位键改用流内定位类

`.row` 的 72px 右内衬与 `.reset` 的绝对定位**保持原样**，供 `text` / `number`（走宿主 `SettingsValueField`，它无条件渲染 `.field > .head > label`）与 `select` / `multiline`（本组件 `nativeFieldOf` 自渲染）继续使用。

`data-settings-field-row` 根锚点与行内 `data-settings-field-*` 标记均不改名。

在既有 `tests/client/components/settings/settings-field-row.spec.tsx` 上补断言：

- 布尔行七项：头行自有且 flex、复位键流内末项、无 `padding-right: 72px`、复位键无 `position: absolute`、头行子节点恒 2、控件不在头行内、样式来自本组件 module
- 非布尔行防回归两项：仍带 `padding-right: 72px`、复位键仍为绝对定位

本票边框结论：`settings-field-row.module.css:43` 是字段行分隔线，保留。

完成：`pnpm -C packages/dsh-plugin-shared test` 与 `typecheck` 全过；有布尔字段的三个直调包 `dsh-ui-plus`、`dsh-session-notification`、`dsh-open-in-editor` 单包 test 全过；间接消费的 `dsh-prompt-hub`、`dsh-git-worktree`（经 `createBooleanOnlySettingsCard`，`boolean-only-settings-card.ts:94`）单包 test 全过。

`_Boundary: shared settings + 五包的 test 面_`　`_Requirements: 1.1, 1.2, 1.3, 6.1, 6.2_`

### 票 3 · 共享动作行与导出面

- 新增 `settings/action-row.tsx` + `action-row.module.css` + `action-row.spec.tsx`
- `client/index.ts` 补 barrel 导出（组件与其 props 类型）
- `tests/client/shell-css-consistency.spec.ts:98` 的 `.css` 清单从两份改三份（同文件「当前两份」文档串同步）

单测四项：一行一按钮、按钮内无状态节点、按钮在行内右侧、标题与描述在左侧同列。

完成：shared test 与 typecheck 全过；能从 barrel import `ActionRow` 与其 props 类型（类型导出只有 tsc 能验）；`data-action-row` 在 shared `src` 内恰一处产出。

`_Boundary: shared settings / shared barrel / shared css 守卫_`　`_Requirements: 2.1, 2.2, 2.3, 2.4_`

### 票 4 · figma 配置面：`enabled` 落成真字段 + 服务端门控（服务端侧，可独立验证）

- `src/shared/config.ts`：`ConfigValues` 从 `Record<string, never>` 改为 `{ enabled: boolean }`，`CONFIG_DEFAULTS` 加 `{ enabled: true }`，文件头「配置值面是空面」说明改写
- `src/behaviors/config.ts`：`Config` 从 `z.object({})` 改为 `z.object({ enabled: z.boolean().default(true).volatile() })`，文件头注释同步
- `src/index.ts`：工具注册按 `config.enabled` 门控（现状 `:144-152` 恒注册 5 个 `figma_*`），配置变化时重挂（false → dispose、true → 重注册）；路由注册不门控

测试：`enabled` 真时注册 5 个；假时 0 个且路由仍可答状态；schema 默认值导出 `{ enabled: true }`；（补）切换后重挂与 dispose 幂等。

完成：figma 单包 test 与 typecheck 全过。

`_Boundary: figma 配置面（shared / behaviors / index）_`　`_Requirements: 3.1, 4.1_`（待按第 5 节第 3 条补需求后调整）

### 票 5 · figma 一级页卡与注册迁移（显式集成票，依赖 2/3/4）

- **5.1 包入口**：`src/client/index.ts` 的 `inject` 改为 `['locale','slots','configForms']`（`slots` 保留）、停调 `registerComponentPage`、行槽陈述整体改写七处（`:32`、`:9-19`、`:38`、`:40`、`:52`、`:62`、`:74-77`）
- **5.2 注册点**：`settings/register.ts` 撤 `registerRowConfigPage` 与 `plugins.row.config`，改调 `registerBundleConfigPage`，四必填项：`packageName` = 包名、`namespace` = `NS`/`ENTRY_ID`、`fields` = 只含 `enabled` 一项的字段表（`kind: 'boolean'`、默认 `true`）、`card` = 新卡
- **5.3 卡本体**：新增 `figma-mcp-settings-card.tsx`，四部分——参数段（`enabled` 布尔行）、验证段（一条 `ActionRow`）、状态段、说明块；删组件页两文件；`card-api.ts` 头注释改写
- **5.4 字典与测试**：`i18n/index.ts` 的 zh 与 en 逐键改（`testButton`、`testFail`、`statusNotMountedSummary`、`statusTestingSummary`，共 10 处）；新增 `enabled` 的 label / hint 键（hint 须含「工具未注册给模型」+ 恢复动作）；重写 `figma-mcp-settings-card.spec.tsx`；改 `register.spec.ts` 行槽断言

完成判据：

- 检索面限 `packages/dsh-figma-mcp/src/client` 时 `component-page`、`plugins.row.config`、`registerRowConfigPage` 各零命中；`registerBundleConfigPage` 调用点恰 1 处（不计注释）
- 注册选项断言 `namespace` 等于 `ENTRY_ID` 且不等于 `PLUGIN_PACKAGE_NAME`；`fields` 恰一项且 `kind` 为 `boolean`
- 卡 spec 断言四部分各渲染一处且顺序正确（需求 3.1）
- 参数段的布尔行渲染为堆叠形态
- 草稿与保存四项：拨开关不触发写盘、点保存才写入一次、保存中同一键文案变「保存中…」且无第二个按钮、失败文案在保存键左侧同一行且卡内无第二处提示（需求 4.1–4.3）
- 卡源码未写 localStorage/sessionStorage/模块级可变状态、无「放弃 / 丢弃 / 撤销修改」按钮（需求 4.4）
- 卡 spec 渲染后 DOM 内 `[data-action-row]` 恰 1 个（需求 2.4）
- 集成用例：点「测试」→ 动作行描述行状态更新三态各一次、按钮文案不随状态变，含失败分支（需求 2.1/2.2）
- 状态段三态各渲染一次
- 无 chevron、「查看」、面包屑三类二级入口（需求 3.2）
- i18n 内「测试连接 / Test connection」零命中
- figma 单包 test 与 typecheck 全过

`_Depends: 2, 3, 4_`　`_Boundary: figma package entry / settings / i18n / tests_`　`_Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4_`

### 票 6 · (P) open-design 页显示重设计（显式集成票：删一个类型及其全部消费方）

- 参数段收敛为一行端点摘要；动作只留「同步」「测试」并复用 `ActionRow`
- 删「清除配置」按钮与其旁状态展示；连带删 `CommitChannel` 及其引用：`src/client/index.ts`（`PATCH_FIELDS:57` / `createCommitChannel:67` / `registerConfigPage:97`）、`register.ts`、`open-design-mcp-settings-card.tsx`、四个测试文件（`draft-harness.tsx:17/:46/:105`、`register.spec.tsx` 11 处、`probe-result.spec.tsx` 2 处、`parse-preview.spec.tsx` 5 处）
- `open-design-mcp-settings-card.module.css` 的 `.kvRow`（`:112`）与 `border-top`（`:120-121`）同删；`parse-preview.tsx` 与 `settings-card.spec.tsx:287/:705`、`locales.spec.ts:71`、`parameters-section.spec.tsx` 同步
- 同步经 `actions.edit` 回填；字典 zh 与 en 同步
- `card-model.ts` 与 `fields.ts` 只读消费不改
- 承接布尔行 open-design 侧回归（`fields.ts:40` 的 `ENABLED_FIELD` 是 `kind: 'boolean'`）
- 本票对 `:235` 给出结论：`.spinner` 的 `border-top-color` 是加载圆点着色，保留

完成：无键值表、动作按钮恰 2 个、状态只一处、点同步后摘要更新、`buttonClear` 键已删、`.kvRow` 零命中、DOM 内 `[data-action-row]` 恰 2 个、布尔行渲染为堆叠、单包 test 与 typecheck 全过

`_Depends: 2, 3_`　`_Boundary: open-design settings / i18n / package entry / tests_`　`_Requirements: 1.1, 1.2, 1.3, 2.4, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2_`

### 票 7 · cost-panel 动作行、字典与区块边界

- 运行期动作行改为复用 `ActionRow`；新增「额度刷新」字典键、`settingsRefreshNow` → 「刷新」，zh 与 en 同步
- `src/client/**` 内 11 处「立即刷新」逐处改（`i18n/index.ts:270` 字典值；`cost-panel-settings-card.tsx` 5 处、`register.ts:54`/`:70`、`behaviors/api.ts:550`、`client/index.ts:69`、`cost-panel-settings-card.module.css:18` 注释）
- `tests/client/components/settings/settings.spec.tsx` 五处随词同步（`:371`/`:548`/`:564`/`:1035`/`:1108`）
- 边框逐处：`cost-panel-settings-card.module.css:132` 撤除；`route-panel.module.css:21` 判为分组边界即撤；`:64`/`:281`/`:372` 给保留依据
- 承接非布尔行 cost-panel 侧回归（`config-provider-card.tsx` / `cost-panel-settings-card.tsx` 直调 `SettingsFieldRow`，字段全是 number/select/text）

完成：无双行同名按钮、字典命中新词、两文件内「立即刷新」零命中、5 条边框逐处有结论、DOM 内 `[data-action-row]` 恰 1 个、三类非布尔行布局未变、单包 test 与 typecheck 全过

`_Depends: 2, 3_`　`_Boundary: cost-panel settings / i18n / tests_`　`_Requirements: 2.1, 2.2, 2.3, 2.4, 6.1, 6.2_`

### 票 8 · 分组边界判定一致性复核（只校验不改文件）

抄入票 2 / 6 / 7 的逐行结论，核对同一类边界不得一处撤一处留。清单 8 行按归属票登记（shared `:43` → 2；open-design `:121`/`:235` → 6；cost-panel 5 行 → 7），落 `task-back/grouping-audit.md`。本票不产生源码改动。

完成：清单覆盖 4 文件 / 8 行、逐行有结论、口径一致性一行；`git status --porcelain` 里本票新增路径只有该清单。

> 注：评审第 8 条建议并入 10.1，待定。

`_Requirements: 6.1, 6.2_`

### 票 9 · 九包版本 lockstep 与文档收口

版本按包计数统一到 `0.16.0`：八个可装包各五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` blockquote、`docs/limits/<短名>.md` blockquote 取 `pkg.short`）、`dsh-plugin-shared` 四处。

文档形态收口逐份点名：

- `packages/dsh-figma-mcp/README.md`（`:8`/`:35`/`:121`）
- `packages/dsh-open-design-mcp/README.md`（`:28`）
- `packages/dsh-cost-panel/README.md`（给结论）
- `docs/limits/figma-mcp.md`（`:20`/`:86`，另「空 Config schema / 无字段」的陈述要改为「只有 `enabled` 一项」）
- `docs/limits/open-design-mcp.md`
- `packages/dsh-plugin-shared/README.md` 六处（`:59`/`:78`/`:89`/`:98`/`:100`/`:144`）+ 新增 `ActionRow` 一行
- `README.md`（根）`:115`/`:117`/`:127`/`:128`
- `docs/todo/20261126-配置聚合待迁移.md` 的 `:83`/`:98`
- 其余五包逐包给「改写 / 无需改」结论

完成：`check-repo` 的 `R-2-CM-DEP-2` 与 `R-2-CM-SHARE-4` 零命中且退出码 0；版本去重只有一行；三类陈述零命中；其余五包逐包有结论

`_Requirements: 7.1, 7.2_`

### 票 10 · 收尾：特性级校验

- **10.1 全量套件与覆盖矩阵** —— 读票 1 的基线；唯一一次全量运行（`pnpm check:all` + `pnpm smoke`），落盘 `task-back/validate-full.md`（首行 RC 与失败清单、末行为退出码）；逐条给需求 ID 的实现位与测试位；跨任务一致性（含需求 2.4 三处消费同一 `ActionRow`）；设计端到端对齐（base SHA + `git add -N .` + `git diff --stat` 逐行对回 design，豁免 `task-back/**` 与本批测试文件）；需求 7.3 取证。完成：证据文件存在、结论 GO/NO-GO/MANUAL_VERIFY_REQUIRED、点名未满足项
- **10.2 完成断言** —— `FEATURE_GO`；新鲜证据（代码有改动则重跑受影响项）；五项要件各附一线证据 + 三条人工路径截图
- **10.3 证据落盘与复核** —— 首行 RC 与失败清单、末行退出码；确认 10.1/10.2 与逐任务评审读同一份；路径写回 `tasks.md` 末尾

## 7. 后续步骤

1. 修第 5 节的 9 条（都是确定要改的，无分歧）
2. 重跑一次任务图合理性评审，拿到 `PASS`
3. 写 `tasks.md`（8 条实现票 + 父票 + 3 收尾票，格式照 `.kiro/settings/templates/specs/tasks.md`）
4. 改 `spec.json`：`approvals.tasks.generated/approved = true`、`phase` 推进、`ready_for_implementation = true`
5. **请用户重新确认 approvals**：决策 A 改了 `requirements.md` 与 `design.md`，这两份在 `spec.json` 里仍是 `approved: true`，按规矩内容变了应重新过一遍
6. 逐任务实现（中间提交可走 `--no-verify`，旧引用由后续票承接）
7. `/kiro-validate-impl` 出 GO / NO-GO，然后 merge commit 提交（**不要 squash / rebase**）

## 8. 关键代码事实（行号已实测）

### figma

| 位置 | 现状 |
| --- | --- |
| `src/shared/config.ts:28` | `export const Config = z.object({})` 在 `behaviors/config.ts`；`shared` 里是 `ConfigValues = Record<string, never>`、`CONFIG_DEFAULTS = {}` |
| `src/behaviors/config.ts` | `export const Config = z.object({})`，注释明写「启停由 profile 的行开关承担」 |
| `src/index.ts:144-152` | 恒注册 5 个 `figma_*` |
| `src/client/index.ts:32`/`:9-19`/`:38`/`:40`/`:52`/`:62`/`:74-77` | 七处行槽陈述 |
| `src/client/components/settings/register.ts:32`/`:74` | `registerRowConfigPage` 走 `plugins.row.config` |
| `src/client/components/settings/card-api.ts:3-7` | 头注释指向待删的组件页 |
| `i18n/index.ts` | 「测试连接 / Test connection」共 10 处（`testButton` 值 + `testFail`/`statusNotMountedSummary`/`statusTestingSummary` 三键内文，中英各一） |

### 共享包

| 位置 | 现状 |
| --- | --- |
| `settings-field-row.module.css:26-29` | `.row { position: relative; padding-right: 72px }` |
| `settings-field-row.module.css:43` | `[data-settings-field-row] + [data-settings-field-row] { border-top: ... }`（字段行分隔线，保留） |
| `settings-field-row.module.css:54-58` | `.reset { position: absolute; top: 12px; right: 0 }` |
| `settings-field-row.tsx:282` | `isNativeFieldSpec` = boolean / select / multiline → 走 `nativeFieldOf` |
| `settings-field-row.tsx:357` | 布尔行标签是 `span[data-settings-field-label]`，在 `div[data-settings-field-shell]` 内，**没有宿主 `.head`** |
| `settings-field-row.tsx:502` | text / number 走宿主 `SettingsValueField`（它无条件渲染 `.field > .head > label`） |
| `boolean-only-settings-card.ts:94` | 直接用 `SettingsFieldRow`（prompt-hub / git-worktree 经它间接消费） |
| `tests/client/shell-css-consistency.spec.ts:98` | 断言 shared `src` 的 `.css` 清单恰两份 |
| `behaviors/plugins-config-slot.ts:62-69` | `BundleConfigPageOptions` 四字段 |
| `behaviors/plugins-config-slot.ts:87-91` | 同 `packageName` 返回既有 disposer，**不抛错** |
| `client/index.ts:30`/`:40`/`:95` | settings 模块的 barrel 导出行 |

### open-design

| 位置 | 现状 |
| --- | --- |
| `src/client/components/settings/open-design-mcp-settings-card.tsx:65` | `export type CommitChannel` |
| `...:70` | `commit: CommitChannel` prop |
| `...:250` | `actions.edit` 回填草稿 |
| `...:269` | `commit({ rawConfig: '', enabled: false })` —— **唯一调用点**，就是「清除配置」 |
| `...:327-331` | 「清除配置」按钮 |
| `src/client/index.ts:57`/`:67`/`:97` | `PATCH_FIELDS`、`createCommitChannel`、`registerConfigPage({ commit })` |
| `open-design-mcp-settings-card.module.css:112`/`:120-121` | `.kvRow` 与行间线 |
| `...:235` | `.spinner` 的 `border-top-color`（加载着色，保留） |
| `i18n/index.ts:201` | `buttonClear: '清除配置'`；全包**没有** `submit` 或「提交」键 |
| `fields.ts:40` | `ENABLED_FIELD` = `kind: 'boolean'` |

### cost-panel

| 位置 | 现状 |
| --- | --- |
| `cost-panel-settings-card.module.css:132` | 分组边框（`.instanceFields` 上边线） |
| `route-panel.module.css:21`/`:64`/`:281`/`:372` | 四条边框 |
| `src/client/**` | 「立即刷新」11 处，逐处见票 7 |
| `tests/client/components/settings/settings.spec.tsx` | `:371`/`:548`/`:564`/`:1035`/`:1108` 五处；真正的断言 `:565`/`:1109` 取 `zh[KEY.settingsRefreshNow]`，字典改值会自动跟随 |
| `config-fields.ts` | 只有 number / select / text，**无布尔字段** |

## 9. 坑（上一任踩过的）

1. **`docs/limits/` 用短名**：`figma-mcp.md`、`plugin-shared.md`，不是 `dsh-figma-mcp.md`。取 `pkg.short`
2. **`pnpm -C packages/<pkg> test -- <name>` 过滤不生效**，每次都跑全包
3. **worktree 初始 `lib/` 为空**，不先 `pnpm -r build` 的话 typecheck 与 check-repo 全卡住
4. **`pnpm check:all` 已含 `pnpm -r test` 与 build**，不要重复跑；`pnpm smoke` **不在** check:all 内，要单独加
5. **包间依赖是 `workspace:*`**（lockfile 落 `link:`，不记版本号），升号不产生 lockfile 改动
6. **`registerBundleConfigPage` 同 key 不抛错**，返回既有 disposer；抛错在宿主 keyed 槽那层
7. **`namespace` 取错会走 `configForms` 缺失时的字段默认值回退分支**（卡上方多一句范围说明、宿主保存行不渲染），这是静默失败
8. **task-back 落点**：`.kiro/specs/<feature>/task-back/`，仓根没有 `task-back`
9. **`git diff --stat` 看不见 untracked 文件**，要 `git add -N .` 后再 diff，或用 `git status --porcelain`
10. **九包版本的第五处**：`dsh-plugin-shared` 只有四处（它的 `src/version.ts` 是版本常量工厂，没有自身版本字面量）

## 10. 上一任的教训

38 轮评审里，问题是靠「评审指出一处 → 改一处」的方式修的，所以每轮都冒出新矛盾。有三类：

- **真设计错误**（约 10 条）：值得修，不修实现就红
- **覆盖遗漏**（约 20 条）：漏测试文件、漏包、漏文档
- **判据措辞与编号**（约 25 条）：多数是打补丁打出来的次生问题

接手时建议：**一次性把三份文档对着代码扫一遍**，而不是逐条打补丁。用户对这件事有明确要求（「同一事实不得新旧并存，就地改写，不另加补丁段落」）。
