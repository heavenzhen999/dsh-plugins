RC=0 ｜ 失败清单：无（`pnpm check:all` 九项全 `ok`；`pnpm smoke` RC=0，8 个插件真 boot、零未激活条目）｜ 结论：`GO`（6.2 的条文读法由 9.2 裁决；见末节）

# 票 9.1 全量套件与覆盖矩阵 — 证据

- 基线：`task-back/pre-batch-status.txt` 首行 `30046349317a7226c0c2c768c3c28e74fb3a5236`；本票 HEAD `5d35001a`（分支 `worktree/auto-f9804012`）。
- 全量运行（**整改后重跑，数据以本次为准**；结果供票 9.2 / 9.3 与后续特性级校验共用）：
  - `pnpm check:all > task-back/validate-full.log 2>&1; echo RC=$?` → `RC=0`（日志 1148 行，末尾逐项 `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build` + 「check:all 通过（9 项）」）。
  - `pnpm smoke > task-back/validate-smoke.log 2>&1; echo RC=$?` → `RC=0`（日志 9 行：产物齐全 → 临时 profile → 8 包挂载 → 组合校验 → 服务启动 URL → HTTP 303，末行「失败清单=无」）。
  - **两次运行的关系**：首轮（16:31）`check:all` RC=0、`smoke` RC=0（smoke 首跑因 PATH 缺 dsh 的 RC=1 见下条）；本轮按 lead 裁决，在修正 `docs/limits/plugin-shared.md` 三处份数陈述之后重跑同一命令、覆盖同一份 `.log`，`check:all` 与 `smoke` 均 `RC=0`。重跑理由：文档在上一次证据产生后被改过，旧证据已不新鲜。
  - 两份 `.log` 已被 `.gitignore:15`（`*.log`）排除，不入库。
- 一次环境性重跑（非代码问题，如实记录）：首跑 `pnpm smoke` RC=1，原因 `[dsh-plugins] 未找到 dsh CLI（ENOENT）`——本 worktree 的 PATH 无 `dsh`，而冒烟的前置条件就是「PATH 上有 dsh CLI」（`scripts/smoke.mjs:15`、`scripts/plugin-local-shared.mjs:272`）。把本机已装 CLI `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`（`dsh --version` = `0.2.2-rc.5`，落在本仓 engines `>=0.2.2-rc.2 <0.3.0` 内）前置到 PATH 后重跑得 `RC=0`。该红项属**既有环境缺件**（同一个 shell 在票 1 基线时同样没有 dsh），**不属本批引入**，不构成本票缺陷；账面上它仍是「冒烟不是零配置可跑」，留给 9.2 引用。首跑输出已被重跑覆盖（按票面只保留一份 `.log`，未另存文件），此处**按原样转录**留审计线索：`$ node scripts/smoke.mjs` → `[dsh-plugins] 未找到 dsh CLI（ENOENT）。` / `本仓插件要求 dsh >=0.1.5-rc.1，请先装好 dsh CLI 再重跑。` / `[ELIFECYCLE] Command failed with exit code 1.`；重跑日志末行为 `RC=0`。
- 测试体量（从全量日志汇总）：**278 个测试文件 / 5747 个用例全绿**——shared 23/282、figma-mcp 20/485、open-design-mcp 25/333、prompt-hub 22/561、open-in-editor 32/645、cost-panel 83/2045、ui-plus 15/222、session-notification 18/261、git-worktree 40/913。

## 需求覆盖矩阵

口径：7 条需求 / 25 条 AC 全量逐条核，不抽样。「实现位」给文件 + 行或符号；「测试位」给 spec 文件 + 用例名。

**证据类型计数（25 条）：23 条机器证据**（测试断言 / 门禁 / 零命中检索）、**1 条人工核对**（7.2 文档面，首轮发现三处失真、本轮已修并复核通过）、**1 条「机器证据 + 条文口径」**（6.2：cost-panel 有测试断言；figma / open-design 的「条件不适用」由 `ui-design.md` 的分屏契约支撑，`design.md:63` 的字面读法留 9.2 裁决）。即：**25 条全部有证据、无未满足项**；唯一待外部裁决的是 6.2 的条文读法，不是实现缺件。需说明：1.2 / 1.3 的机器证据是 DOM 与 CSS 结构断言，不含像素级视觉回归（像素比对在需求文档的「范围外」）。

### 需求 1 · 布尔字段的控件位置

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 1.1 开关在字段名所在行的下一行 | `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:361-372`（布尔标签交出为 `headLabel`、`Switch` 留字段壳）、`:575-592`（`rowHead` 在先、字段壳在后）；`settings-field-row.module.css:42-47`（`.rowHead` 是 flex 头行） | `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`「布尔行在行根内自建头行：头行是本组件自有节点且为 flex 容器，标签在头行内」`:961`、「布尔行头行子节点恒 2，控件在头行下一行且不在头行内」`:999`；`packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx`「按共享字段行的堆叠形态渲染：标签在头行、开关是字段壳的直接子节点」`:496`；`packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx`「承接共享字段行：布尔行是堆叠形态…」`:317` |
| 1.2 复位键留在字段名行右端，三盒右缘对齐 | `settings-field-row.tsx:566-572`（`resetButton`）、`:588`（`resetInline` 作头行流内末项）；`settings-field-row.module.css:37-39`（`.rowIsBoolean { padding-right: 0 }` 撤 72px 右内衬）、`:78-80`（`.resetInline { margin-left: auto }`）、`:30-33`（`.row` 的 72px 只留给非布尔行） | 同文件「复位键是头行的流内末项：走流内定位类，布尔行内没有绝对定位的复位壳」`:971`、「布尔行用修饰类撤掉 72px 右内衬，`.row` 的 72px 保留给其余形态」`:986`、「布尔行三类节点的类名逐字等于本组件 module 的键值（形态不来自别处）」`:1015`；`figma-mcp-settings-card.spec.tsx:516`（复位键常驻头行右端、默认禁用） |
| 1.3 两页布尔头行高度相同 | 结构唯一性即实现：只有这一处头行实现（`settings-field-row.tsx:577-594`），两页都经同一组件与同一 module，没有第二份头行样式 | `settings-field-row.spec.tsx:951-958` 的取证注释 + 上述 `:961` / `:999` / `:1015`；两页各自的结构断言 `figma-mcp-settings-card.spec.tsx:496`、`parameters-section.spec.tsx:317` 落在同一 DOM 形态上 |

### 需求 2 · 操作行的动作与状态

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 2.1 按钮在行内右侧、文案只含动作词 | `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx:90-101`（唯一 `Button`，文案原样取 `action.label`）；`action-row.module.css:50-53`（`.action { flex: none; margin-left: auto }`） | `packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx`「同一动作行恰一枚按钮，按钮文案只取动作词」`:97`、「按钮是行根的末项，靠本组件 module 的 margin-left: auto 贴右」`:137`；figma 侧按钮文案断言 `figma-mcp-settings-card.spec.tsx:589`（按钮文本逐字取字典 `testButton`）、`:602`/`:625`（进行中与失败都不改文案）；open-design 侧 `parameters-section.spec.tsx:202`（按 `buttonSync` 文案取到按钮）、`:433-434`（两枚按钮就是字典当期取值）、`probe-result.spec.tsx:283`（进行中只禁用、文案不变） |
| 2.2 状态点与状态句落描述行、按钮内无状态文字 | `action-row.tsx:62-72`（`descriptionRowOf`：`StateDot` + 状态句同在 `role=status` 的描述行）、`:88`（描述行是标题行的下一兄弟） | `action-row.spec.tsx`「状态点与状态句都在描述行内，按钮子树里没有状态节点」`:117`、「标题行与描述行同属一个左列节点」`:152`；`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`「W2 刷新状态落描述行：状态点 + 状态句，按钮文案不随状态变」`:1158` |
| 2.3 同一操作行只有一个动作按钮 | `action-row.tsx:90-101`（组件只渲染 props 交来的那一枚，进行中只改 `disabled`，不另立按钮；`:6-7` 契约注释） | `action-row.spec.tsx`「同一动作行恰一枚按钮…」`:97`；`figma-mcp-settings-card.spec.tsx`「恰一个 [data-action-row]…」`:580`；`open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`「DOM 内 [data-action-row] 恰 2 个：各一行一按钮」`:201` |
| 2.4 多页同类操作行同一形态 | 三处消费**同一个** shared `ActionRow`：`figma-mcp-settings-card.tsx:31`+`:40`、`open-design-mcp-settings-card.tsx:38`+`:42`、`cost-panel-settings-card.tsx:24`+`:31` 全部 `from '@heavenzhen999/dsh-plugin-shared/client'`；唯一导出在 `packages/dsh-plugin-shared/src/client/index.ts:37` | `action-row.spec.tsx`（组件级四组）、`open-design-mcp/tests/client/components/settings/card-source-face.spec.ts`「卡从 shared barrel import ActionRow，卡内不自绘 data-action-row 锚点」`:93`、`cost-panel settings.spec.tsx`「W1 卡内恰一个 [data-action-row]：标题「额度刷新」+ 唯一按钮「刷新」」`:1137`（`describe` `:1136`）、figma 侧 `figma-mcp-settings-card.spec.tsx:580` |

### 需求 3 · figma 配置页收敛到一级

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 3.1 一级页四部分（参数 → 说明块 → 验证 → 状态，说明块不计段数） | `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx:232-248`（`data-config-section="params"`）、`:251-261`（`data-guide` 说明块，无段标记）、`:262-275`（`verify`）、`:278-291`（`status`）；字段表 `register.ts:42`（`FIELDS = [ENABLED_FIELD]`） | `figma-mcp-settings-card.spec.tsx`「四部分自上而下：参数段 → 说明块 → 验证段 → 状态段（说明块不计段数）」`:457`、「卡只渲染一处，三段互不嵌套、都不带段标题」`:472`、「说明块：使用前置标题 + 三行前置 + Release 链接 + 端口提示」`:482` |
| 3.2 无第二层入口（chevron / 「查看」/ 面包屑） | 二级页已整体删除（见 3.3），注册点是 `register.ts:50-57` 的整包槽；卡内无入口节点 | `packages/dsh-figma-mcp/tests/client/components/settings/zero-hit.spec.ts`「chevron 在 src 内零命中」`:99`、「面包屑在 src 内零命中」`:104`、「「查看」入口在 src 内零命中」`:109`；`figma-mcp-settings-card.spec.tsx`「无 chevron、「查看」按钮与面包屑；卡内按钮只有复位键与「测试」」`:721`；`integration-save.spec.tsx`「无 chevron /「查看」按钮 / 面包屑：宿主外壳与卡都不画入口」`:465` |
| 3.3 残留的二级页不承载配置内容 | 二级页文件已删：`figma-mcp-component-page.tsx`（-268）、`figma-mcp-component-page.module.css`（-82）；无替代承载点 | `zero-hit.spec.ts`「`component-page` 在 src 内零命中」`:70`；`register.spec.ts`「包入口 inject 恰三项且含 slots；旧聚合子槽零探测」`:229` |
| 3.4 配置页只在包详情页一处 | `register.ts:50-57`（唯一注册点，`registerBundleConfigPage`）、`:5-8` 契约注释（槽 key 逐字等于包名） | `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`「整包槽恰一条：key = 包名、locale = profile 条目 id，无 order / id / tab」`:159`、「`view: 'page'` 渲染一级页卡四处；`'summary'` 只一行摘要」`:202` |

### 需求 4 · figma 的写入模型

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 4.1 拨开关只改草稿，保存才写 | `figma-mcp-settings-card.tsx:218-221`（`enabledDraft = state.field('enabled')`）、`:241-246`（`actions.edit('enabled', …)` / `actions.reset('enabled')`，无写盘调用）；写入只经宿主 `SettingsForm`（`register.ts:11-12` 契约） | `integration-save.spec.tsx`「拨开关只改草稿：写通道零调用，保存键随草稿转可点」`:480`、「点保存才写入一次：写通道收到一次 set(enabled=true)」`:496`；`figma-mcp-settings-card.spec.tsx`「拨开关只把布尔草稿交回调用方，不触发保存」`:558` |
| 4.2 保存中同一键改文案，不新增按钮 | 卡不自建保存键（宿主 `SettingsForm` footer）；卡内按钮只有复位键与「测试」（`:232-277`） | `integration-save.spec.tsx`「保存中同一键文案变「保存中…」，页面上不出现第二个保存键」`:515`；`figma-mcp-settings-card.spec.tsx:721`（卡内无第二枚保存键） |
| 4.3 失败文案在保存键左侧同一行、取宿主失败标签 | 卡内无失败提示节点（`figma-mcp-settings-card.tsx:232-291` 全文无失败文案位），失败位由宿主 `SettingsForm` 渲染 | `integration-save.spec.tsx`「保存失败：失败文案在保存键左侧同一行，卡内没有第二处提示」`:542`（断言失败位是页脚里保存键的前一个子节点、全文只有一处、`[data-figma-settings-card]` 内不含该文案） |
| 4.4 离页丢弃草稿，不持久化、无「放弃」类按钮 | 卡无 `localStorage` / `sessionStorage` / 模块级可变状态；无「放弃 / 丢弃 / 撤销修改」按钮（`figma-mcp-settings-card.tsx:17-22` 契约注释 + 全文） | `integration-save.spec.tsx`「卡源码不写 localStorage / sessionStorage，也没有模块级可变状态」`:442`、「卡源码与页面 DOM 都没有「放弃 / 丢弃 / 撤销修改」按钮」`:452` |
| 4.5 `enabled` 假 → 不注册 5 个工具、状态路由仍应答；改真保存后重挂 | `packages/dsh-figma-mcp/src/index.ts:174-205`（`toolsEnabled()` 读 `config.enabled.get()`、`syncTools()` dispose-before-register、`:196-201` `/loader/volatile-update` 重挂；路由注册不门控 `:202-204`）；schema `src/behaviors/config.ts`、值面 `src/shared/config.ts` | `packages/dsh-figma-mcp/tests/tools/index.spec.ts`「工具注册的服务端门控（需求 4.5）」`:343`——「enabled 为假 → 0 个工具，但两条路由仍注册且状态查询可答」`:354`、「真→假切换…」`:368`、「假→真切换：重新注册 5 个工具」`:387`；`integration-save.spec.tsx`「enabled 假→真并保存后 5 个 figma_* 重新注册，状态路由始终在」`:628`；`tests/behaviors/config.spec.ts`「Config schema（唯一字段 enabled）」`:33` |

### 需求 5 · open-design 页的显示

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 5.1 参数区一行端点摘要，不逐字段键值表 | `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx:313-318`（`[data-endpoint-summary]` 一行）；键值表实件 `parse-preview.tsx` 已删、`kvRow` 类名同步删除（`open-design-mcp-settings-card.module.css` 无 `kvRow`） | `open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`「参数段没有键值表：<dl> / <dt> / <dd> 零个，端点摘要恰一处」`:228`；`parameters-section.spec.tsx`「可解析草稿给出一行端点摘要：页面里没有键值表…」`:267`、「不可解析的草稿：摘要显示字典的空值词」`:284`、「草稿为空时回落已保存原文的端点」`:298`；`card-source-face.spec.ts`「src/** 内键值表类名 kvRow 与已删的解析预览组件 parse-preview 零命中」`:76` |
| 5.2 动作只有「同步」与「测试」 | `open-design-mcp-settings-card.tsx:303-311`（同步 `ActionRow`）、`:342-350`（测试 `ActionRow`）；字典 `src/client/i18n/index.ts:82` 起两键 `buttonSync` / `buttonTest` | `settings-card.spec.tsx`「DOM 内 [data-action-row] 恰 2 个：同步在参数段、测试在验证段，各一行一按钮」`:201`、「两行都是共享 ActionRow 产出的形态」`:215`；`parameters-section.spec.tsx`「同步：POST /detect 回填草稿并交回草稿动作，不写回已保存的配置」`:198` |
| 5.3 无「清除配置」动作与相关状态 | 「清除配置」按钮及其唯一消费者 `CommitChannel` 已删：`open-design-mcp-settings-card.tsx` 全文无 `buttonClear` / `commit`；`src/client/index.ts` 去 `createCommitChannel`；`register.ts` 注册点不再收 `commit` 入参 | `card-source-face.spec.ts`「src/** 内 CommitChannel / createCommitChannel / PATCH_FIELDS / buttonClear 零命中」`:60`、「注册点不再接收写回通道：调用形态是 registerConfigPage(ctx)」`:67`；`settings-card.spec.tsx`「两个字段都在参数段内，且页面上没有「清除配置」动作」`:332` |
| 5.4 连接状态只在正文末段一处 | `open-design-mcp-settings-card.tsx:355-366`（`data-config-section="status"`，`data-status-row` + `data-tier`），参数段与验证段无状态展示 | `settings-card.spec.tsx`「连接状态只在正文末段一处：徽章恰一枚且在状态段，参数段与验证段都没有」`:239`、「段序按 data-config-section 的渲染顺序真判」`:268` |

### 需求 6 · 配置页不出现分组起止线

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 6.1 不渲染「配置开始」/「配置结束」类起止线 | `packages/*/src` 内零命中（`grep -rn '配置开始\|配置结束\|section-divider\|role="separator"' packages/*/src` = 0，**本票手工检索，无持久化用例**；`tests` 内唯一相关命中是 `settings-field-row.spec.tsx:958` 的注释）；分组边框逐处撤除见「分组边界」一节 | `cost-panel settings.spec.tsx`「W7 分组边界靠标题承载：字段区与路由区的横线撤除，列表分隔线与弹层头脚线保留」`:1270`；`open-design-mcp card-source-face.spec.ts`「样式的分组边界只剩 .spinner 的 border-top-color 着色（不是分隔线）」`:82` |
| 6.2 分组边界由分组标题承载 | **cost-panel 成立**：`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:357-358`（所辖字段超过五个时才出 `<h3 data-group-title>`）、`cost-panel-settings-card.module.css:19-26`（`.groupTitle`）。**figma / open-design 属「条件不适用」**：已批准的 UI 契约里这条本就是分屏的——`ui-design.md:47`（SC-22 figma）的组件映射是 `cfg-section` + `cfg-field is-switch is-stack` + `cfg-hint` + `cfg-action-row` + `pill`/`dot`/`caption`，**没有** `cfg-group-title`；`ui-design.md:64`（SC-23 open-design）同样是 `cfg-form` + 字段 + `cfg-action-row`×2 + `cluster`，无 `cfg-group-title`；映射了 `cfg-group-title` 的是 `ui-design.md:91`（SC-25 ui-plus）。代码与契约一致：figma 卡全文无 `h1`-`h6`（`:252` 是 `<div data-guide>`、`:264` 是 `ActionRow` 的行标题 `div`），open-design 只有卡级 `h3:283`。故按 AC 条件句「当页面按分组建块时」，两页不按分组建块、条件不适用。**`design.md:63`「分组边界一律改由标题承载」的字面读法与上述分屏契约有出入——该读法留 9.2 显式裁决**（本票只记录裁决输入，不下结论）。 | `cost-panel settings.spec.tsx`「P2 分组标题只在所辖字段超过五个时出现」`:1586`、「W7 …字段区与路由区的横线撤除」`:1270`；figma / open-design 两页无分组标题可断言（与 `ui-design.md:47`/`:64` 的映射一致），两页的边界表达由 6.1 的「零起止线」覆盖 |

### 需求 7 · 版本与文档收口

| AC | 实现位 | 测试位 |
| --- | --- | --- |
| 7.1 九包统一到 `0.16.0`，lockstep 点位一致 | 九个 `package.json` 均 `0.16.0`；九个 `src/version.ts` 均 `definePluginVersion(…, '0.16.0')`；九个 `tests/version.spec.ts` 取 `'0.16.0'`；九个 `README.md` blockquote 与九个 `docs/limits/<短名>.md` blockquote 同值（`packages/*/README.md:3`、`docs/limits/*.md:3`） | 九个包 `tests/version.spec.ts`（全量日志内 9 包均绿）；`check:repo` 的 `R-2-CM-DEP-2` 零命中（`pnpm check:all` 的 `ok check:repo`） |
| 7.2 `docs/limits/<包>.md` 与各 README 反映本批形态 | `docs/limits/figma-mcp.md`（行槽陈述改整包槽、空 schema 改「只有 `enabled` 一项」）、`docs/limits/open-design-mcp.md`、`docs/limits/plugin-shared.md`（首轮仅版本 blockquote 改动、**份数陈述未同步**；本轮已把 `:5`/`:17`/`:30` 三处「当前两份」改为「当前三份」并补 `settings/action-row.module.css`，**属票 8.2 漏项、由本票发现并修正**）、`packages/dsh-figma-mcp/README.md`、`packages/dsh-open-design-mcp/README.md`、`packages/dsh-plugin-shared/README.md`、根 `README.md`、`docs/todo/20261126-配置聚合待迁移.md` | **文档类：人工核对**——门禁对文档正文**无覆盖**：`R-2-CM-SHARE-4` 是 shared 导出 / 导入对账（只读各包 `src` 与 `tests` 的 import），不读文档；`check:standards` 是规范文档自身的元断言（S1–S6：标准索引、条款前缀与判定方式首句、规则登记表与 oxlint 启用面的等集），同样不核对运行文档里的现状陈述。核对范围与逐份结论见下「7.2 文档面人工核对」。**结论：已满足**（首轮发现 `docs/limits/plugin-shared.md` 三处「当前两份」失同步，修正后与 `packages/dsh-plugin-shared/README.md:112`/`:152` 的「当前三份」口径一致）。 |
| 7.3 全仓门禁 `pnpm check:all` 通过 | — | 本文件首行的全量运行：`RC=0`，九项 `ok`（见 `task-back/validate-full.log` 末尾） |

#### 7.2 文档面人工核对（人工证据，门禁不覆盖）

- **为什么只有人工证据**：`R-2-CM-SHARE-4` 是 shared 导出 / 导入对账（只读各包 `src` 与 `tests` 的 import 语句），不读文档正文；`check:standards` 判的是规范文档自身的结构与条款形态（S1–S6），也不核对文档里的现状陈述。因此 7.2 的覆盖只能按「逐份读改动行 + 全文旧形态关键词检索」来做——下面列出实际核对的范围与结论。
- **逐份核对**（按 base `30046349317a7226c0c2c768c3c28e74fb3a5236` 的 diff 逐句读改动行）：
  1. `docs/limits/figma-mcp.md`（9/9 行）：整包槽、`Config` 只有 `enabled` 一项、「测试」、状态段、四态——**一致**。
  2. `docs/limits/open-design-mcp.md`（4/4 行）：三段卡、参数段一行端点摘要 + 两枚动作、状态段——**一致**。
  3. `docs/limits/plugin-shared.md`（首轮 1/1 行，仅版本 blockquote）：**首轮不一致**——`:5`、`:17`、`:30` 三处仍写「当前两份：`components/setting-row.module.css`、`settings/settings-field-row.module.css`」，缺本批新增的 `settings/action-row.module.css`；同仓 `packages/dsh-plugin-shared/README.md:112`/`:152` 已写「当前三份」，两份文档互相矛盾。**本轮已就地改写为「当前三份」并补 `action-row.module.css`（属票 8.2 漏项、由本票发现并修正），修正后复核通过。**
  4. `docs/limits/{cost-panel,git-worktree,open-in-editor,prompt-hub,session-notification,ui-plus}.md`（各 1/1 行，仅版本）：本批未改其形态陈述，无新失真——**无需复核**。
  5. 根 `README.md`（12 行）：8 包一槽、注册项四样、卡面、视觉真源三份（含 `action-row.module.css`）——**一致**。
  6. `packages/dsh-plugin-shared/README.md`（134 行）：`ActionRow` 导出 `:41`、消费点 `:51`、三份 module `:112`/`:152`、`registerRowConfigPage` 无消费 `:101`/`:110`——**一致**。
  7. `packages/dsh-figma-mcp/README.md`（63 行）：整包槽、`enabled` 字段表、四部分段序、「测试」——**一致**。
  8. `packages/dsh-open-design-mcp/README.md`（11 行）：三段、同步 / 测试两动作、原文清空即注销——**一致**。
  9. 其余六个包 README（各 1-2 行）：仅版本串与内嵌版本注释，无形态陈述变化。
  10. `docs/todo/20261126-配置聚合待迁移.md`（6 行）、`docs/todo/20261206-补漏清单.md`（4 行）：figma 行槽 → 整包槽的事实陈述改写，与代码一致；但后者 `:244` 仍把 `docs/limits/plugin-shared.md` 的「份数表述」列为未关项。
- **旧形态关键词检索**（检索面：根 `README.md` + `docs/limits/**` + 各包 `README.md`）：`plugins.row.config` / `registerRowConfigPage` 只余 shared README 的「无消费包」登记（正确）；`清除配置` / `空 Config` / `空 schema` / `无字段` / `二级组件页` / `组件详情页` / `测试连接` / `立即刷新` 零命中（`立即刷新` 仅存于 `历史计划归档` 的历史计划记录，不是现行形态文档）。
- **结论**：7.2 **已满足**——首轮缺件（`docs/limits/plugin-shared.md` 三处份数陈述）已就地修正为「当前三份」，修正后与 shared README 口径一致；除此以外的文档面与本批形态一致。

## 跨任务一致性（重点：需求 2.4）

结论：figma / open-design / cost-panel 三处消费的是**同一个** shared `ActionRow`——同一导出、同一份样式，不是三份长得像的实现。逐条证据：

1. **单一实现**：组件本体与行布局只存在一份——`packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`（103 行：标题行 + 描述行 + 行内唯一按钮）与 `action-row.module.css`（`.row` flex、`.text` 左列、`.action { flex: none; margin-left: auto }`）。
2. **单一导出**：`packages/dsh-plugin-shared/src/client/index.ts:37` 是唯一的 barrel 导出行 `export { ActionRow, type ActionRowAction, type ActionRowProps } from './settings/action-row.tsx'`。
3. **三处 import 同一 barrel**：三张卡都 `from '@heavenzhen999/dsh-plugin-shared/client'`——figma `figma-mcp-settings-card.tsx:31`（import 块 `:30-40`）、open-design `open-design-mcp-settings-card.tsx:38`（`:37-42`）、cost-panel `cost-panel-settings-card.tsx:24`（`:23-31`）。
4. **无人自绘锚点**：`grep -rn 'data-action-row' packages/*/src | grep -v dsh-plugin-shared` = 0（exit 1，零命中）——三个消费包都不自己产出 `[data-action-row]` 节点。
5. **样式不复制**：三包 css 里没有与动作行等价的第二份行布局；cost-panel 原自建 `.actionRow`（`.actionRow { display: flex; … }` 9 行）已在 7 号票连同复用改造一并删除（`git diff` 见 `cost-panel-settings-card.module.css` -9 行）。
6. **文案分层同口径**：三处只传文案与回调，按钮只取动作词——figma `testButton`「测试」、open-design `buttonSync`「同步」/ `buttonTest`「测试」、cost-panel `settingsRefreshNow`「刷新」（标题另走 `settingsRefreshTitle`「额度刷新」）；状态点与状态句全部落描述行（`figma-mcp-settings-card.tsx:263-276`、`open-design-mcp-settings-card.tsx:303-311`/`:342-350`、`cost-panel-settings-card.tsx:343-353`）。
7. **测试互证**：组件级 `action-row.spec.tsx` 四组断言（一行一按钮 / 按钮内无状态节点 / 按钮在行内右侧 / 标题与描述同列）；open-design `card-source-face.spec.ts:93`（卡从 barrel import、卡内不自绘锚点）；cost-panel `settings.spec.tsx:1137`（W1 卡内恰一个 `[data-action-row]`）；figma `figma-mcp-settings-card.spec.tsx:580`（验证段恰一个 `[data-action-row]`）。

补充的跨任务咬合：figma 的 `enabled` 假→真保存后 5 个工具重挂，正是 4 号票（服务端门控）与 5 号票（客户端卡）同一条链的接口处，由 `integration-save.spec.tsx:628` 一例跨两端取证；open-design 的「同步」经 `actions.edit` 回填草稿、不再经已删的 `CommitChannel`，由 `parameters-section.spec.tsx:198` 取证。

## 分组边界

清单 = 4 个文件 8 行（shared 1 行 + open-design 2 行 + cost-panel 5 行）。逐行结论与依据如下，同类边界处置一致。

| # | 文件:行 | 规则 | 结论 | 具体依据 |
| --- | --- | --- | --- | --- |
| 1 | `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css:59-61` | `[data-settings-field-row] + [data-settings-field-row] { border-top: 0.5px solid … }` | **保留** | 相邻**字段行之间的分隔线**（与宿主 `.field + .field` 同值，`:59` 注释自述），不承担分组标识；需求 6.2 判的是「分组边界」，两行字段同属一个分组，这条线不划组。design:62 同判。 |
| 2 | `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css`（原 `:120-121`） | `.kvRow + .kvRow { border-top: … }` | **撤除** | 键值表行间线。撤除原因是**全表退场**：参数段收敛为一行端点摘要后键值表不再渲染（`parse-preview.tsx` 删除、`kvRow` 类名同步删除），无渲染者的线不保留。它不是分组边界，故不参与「分组线撤/留」的一致性比较；`grep -rn kvRow` 在 `src` 零命中（`card-source-face.spec.ts:76`）。 |
| 3 | `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:192` | `.spinner { … border-top-color: var(--dsw-alias-label-primary) }` | **保留** | 2px 圆环的**一侧着色**（加载圆点），不是边界线；design:62 与 `card-source-face.spec.ts:82`（断言全表 `border-top*` 只剩这一条）同判。 |
| 4 | `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css`（原 `:129-132`，现 `.instanceFields:118-123`） | `.instanceFields { … border-top: 1px solid var(--dcp-line-soft) }` | **撤除** | 字段区的**分区块边界**——正是需求 6.2 点名的对象；区块边界改由组标题承载（`.groupTitle:19-26` 的 `<h3 data-group-title>` 只在超过五个字段时出现）。`padding-top` 间距保留。`settings.spec.tsx:1270`（W7）逐字断言「无 `border-top`、有 `padding-top`」。 |
| 5 | `packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css`（原 `:21`，现 `.panel:16-21`） | `.panel { … border-top: 1px solid var(--dcp-line-soft) }` | **撤除** | `.panel` 自带 `.head` + `.title` 标题，属**带标题的分组**——分组边界由标题承载，线撤；`margin-top` / `padding-top` 保留。W7 同断言。 |
| 6 | `packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:63` | `.row { … border-top: 1px solid var(--dcp-line-soft) }` | **保留** | 路由列表的**行间分隔线**（数据行之间），与 #1 同类；不划组。W7 断言保留。 |
| 7 | `packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:280` | `.sheetHead { … border-bottom: 1px solid var(--dcp-line) }` | **保留** | 弹层**表头分隔线**，标识的是弹层结构而不是配置分组；与配置页分组边界不同类。W7 断言保留。 |
| 8 | `packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:371` | `.foot { … border-top: 1px solid var(--dcp-line) }` | **保留** | 弹层**页脚分隔线**，同上；把弹层操作行与内容分开，不标分组。W7 断言保留。 |

一致性复核：撤除的 3 行 = 「分区块边界 / 带标题分组 / 随组件退场的表格行线」；保留的 5 行 = 「字段或列表的行分隔线（#1、#6）/ 弹层结构线（#7、#8）/ 圆点着色（#3）」。**没有同类边界一处撤一处留**：`shared` 的字段行线与 `route-panel` 的 `.row` 同为「行分隔线」同判保留；`cost-panel` 的 `.instanceFields` 与 `.panel` 同为「分组边界」同判撤除。行号漂移说明：design:150 写的 `route-panel` `:64`/`:281`/`:372` 现在是 `:63`/`:280`/`:371`（同三条线，`.panel` 撤除后整体上移 1 行），不是换线。

## 设计端到端对齐

基准与口径：以票 1 基线 SHA `30046349317a7226c0c2c768c3c28e74fb3a5236` 为基准，`git add -N .` 后 `git diff --stat <base>` → **130 个文件 / +4844 / -2251**（本文件落盘前）。分类：`packages/*/src` 39、`tests` 35（豁免）、`task-back/**` 25（豁免）、`package.json` 9、`README` 10、`docs/limits` 9、`docs/todo` 2、`tasks.md` 1。下面把非豁免的实际改动逐条对回 `design.md` 的 Directory Structure（:104-132）与 Modified Files（:134-170）。

| design 条目 | 实际落点 | 结论 |
| --- | --- | --- |
| shared `settings-field-row.tsx` + `.module.css`（:140） | 布尔标签交自有头行 `:361-372`、行根分叉 `:575-594`；css `.rowIsBoolean:37`、`.rowHead:42`、`.resetInline:78` | ✓ 一致（非布尔行零变化由 `settings-field-row.spec.tsx:1038` 防回归） |
| shared `action-row.tsx` / `action-row.module.css`（新增，:111-112、:141） | 新文件 103 行 / 53 行 | ✓ 一致 |
| shared `src/client/index.ts` 补 barrel（:142） | `:37` 导出组件与两个类型 | ✓ 一致 |
| shared `config-field-specs.ts`（:169 写「不改」） | 未出现在 diff | ✓ 一致 |
| figma `figma-mcp-settings-card.tsx`（新增，:118） | 291 行，四部分段序 `:232-291` | ✓ 一致 |
| figma `figma-mcp-component-page.tsx` / `.module.css`（:136-137 删除） | 两文件已删（-268 / -82） | ✓ 一致 |
| figma `register.ts` 撤行槽改包槽（:147） | `:50-57` `registerBundleConfigPage`，字段表 `:42` | ✓ 一致 |
| figma `card-api.ts` 注释随卡改写（:160） | 仅注释改动；取数行为保留 | ✓ 一致 |
| figma `client/index.ts` inject `['locale','slots','configForms']` 与行槽陈述改写（:159） | `:42` inject 三项；全文行槽陈述已改 | ✓ 一致 |
| figma `shared/config.ts` / `behaviors/config.ts`（:156-157） | `ConfigValues = { enabled: boolean }`、`z.object({ enabled: … })` | ✓ 一致 |
| figma `src/index.ts` 工具门控 + 变化重挂（:158） | `:174-205` | ✓ 一致 |
| figma 三个字典 / README / limits（:152、:154） | 均已改，zh 与 en 双份 | ✓ 一致 |
| open-design 卡 `:285-366` 三段 + 端点摘要（:168） | 参数/验证/状态三段，`:313-318` 摘要、删「清除配置」与 `CommitChannel` | ✓ 一致 |
| open-design `register.ts` 去 `commit`（:125、:168） | `:34-40` 注册点只剩 ctx | ✓ 一致 |
| open-design `client/index.ts` 去 `PATCH_FIELDS` / `createCommitChannel`（:162） | 已删，typecheck 绿 | ✓ 一致 |
| open-design css `.kvRow` 删 / `.spinner` 留（:163） | `kvRow` 零命中；`border-top-color` 在 `:192` | ✓ 一致（行号由删除上移） |
| open-design `parse-preview.tsx`（:164，写「若仍渲染键值行须一并改」） | **整体删除**（-96 行），其用例 `tests/client/i18n/parse-preview.spec.tsx` 同批删 | ⚠ 偏差：处置从「改」变成「删」。依据：参数段收敛后键值行无任何渲染者（`card-source-face.spec.ts:76` 断言 `parse-preview` / `kvRow` 零命中），保留死组件反而与「一行端点摘要」相悖；行为面由「删」达成，无需求缺口。另：`design.md:164` 的条件式措辞（「该组件若仍渲染键值行须一并改」）在本批语境下已失真，需在 9.2 报告或 limits 记一笔 |
| cost-panel 卡 tsx 复用 `ActionRow`（:148） | `:343-353` 一条 `ActionRow`；原自建 `.actionRow` 布局同步删 | ✓ 一致 |
| cost-panel 卡 css 撤分组边框（:149） | `.instanceFields:118-123` 无 `border-top` | ✓ 一致 |
| cost-panel `route-panel.module.css`（:150） | `.panel` 撤；`.row:63` / `.sheetHead:280` / `.foot:371` 保留 | ✓ 一致（行号漂移 -1） |
| cost-panel 字典换词 + 新键（:148、:151） | `settingsRefreshNow`「刷新」、新增 `settingsRefreshTitle`「额度刷新」；`src` 内注释串同批换词（仅 `behaviors/balance-scheduler.ts:825,827` 等 4 处历史注释仍是「立即刷新」，见 Implementation Notes，评审判定随下次触碰收口） | ✓ 一致（残留为已登记的既有项） |
| 九个 `package.json` + `version.ts` + `version.spec.ts` + README + limits（:155） | 均 `0.16.0` | ✓ 一致 |
| root `README.md` 四处行槽陈述（:143） | 已改（12 行改动） | ✓ 一致 |
| `docs/limits/figma-mcp.md`（:144） | 行槽陈述改整包槽、空 schema 改「只有 `enabled` 一项」 | ✓ 一致 |
| `docs/todo/20261126-配置聚合待迁移.md`（:145） | 两处（`:83`/`:98` 附近）改一级页口径 | ✓ 一致 |
| shared `shell-css-consistency.spec.ts` 改三份（:138） | 断言与文档串均改为三份 module（含 `action-row.module.css`），`:96-102` | ✓ 一致（测试面，豁免） |
| ui-plus / prompt-hub / session-notification / open-in-editor / git-worktree 的 `src/client/settings`（:129-131 写「本批不改」） | 五包 `src/client/settings` 零改动 | ✓ 一致（但 ui-plus 有两处非 settings 的 css 注释改动，见下） |

design 未列、实际改了的（逐条点名，全部无行为偏离需求）：

1. `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` — `CLIENT_INFO.version` 由 `'0.6.0'` 改为 `'0.16.0'`，是本批的**第 6 个版本字面量**（`design.md:155` 的「版本身份五处」之外）。它**没有测试守护**：`tests/version.spec.ts` 只钉 `definePluginVersion` 那一条，`check:repo` 的 `R-2-CM-DEP-2` 只对账五处点位，漏同步或再次漂移都不会变红。**需登记入账**（并入版本身份点位或补一条断言），本票不擅自改码。
2. `packages/dsh-ui-plus/src/client/components/badge/badge.module.css:1`、`packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:1` — 文件头注释版本串 `v0.6.0` → `v0.16.0`。**更正上一版的引述**：`design.md:129-131` 的「本批不改」只限定这五个包的 `src/client/components/settings/`（目录结构段），**不是整包 `src`**；被这两行打破的是 `design.md:140`「有布尔字段的三个（ui-plus / session-notification / open-in-editor）零源码改动即生效」这句话——严格说「零源码改动」已不字面成立。两行都是注释，零行为、零样式，属版本收口的机械连带。
3. `docs/todo/20261206-补漏清单.md`（2 处：A-01 结论、Q1 结论）— figma 从行槽改整包槽后原文成事实错误，同批改写；design:145 只点了另一份 todo。
4. `.kiro/specs/20261211-config-page-basics/tasks.md`（39 行改动）— spec 面（任务勾选与 Implementation Notes），不在 design 的文件计划内，按 spec 流程正常演进。

**已知偏差（只登记，不改 design）**：`design.md:164` 对 `parse-preview.tsx` 用的是条件式措辞（「该组件若仍渲染键值行须一并改」），实际该组件已整体删除——措辞在本批语境下失真；`design.md` 是已批准的规格产物，本票不改它，仅在 9.2 报告与本节登记。同理 `design.md:63`「分组边界一律改由标题承载」的字面读法与 `ui-design.md:47`/`:64`/`:91` 的分屏契约有出入，登记为 6.2 的裁决输入（见「需求覆盖矩阵」6.2 行），不改 design。

design 写了、代码里没有的：在 design 的文件计划范围内**无缺件**（`docs/limits/plugin-shared.md` 的份数缺件不属 design 的 Modified Files，是需求 7.2 的文档缺口——首轮发现、本轮已修，见「7.2 文档面人工核对」）。逐条核过的「写了但位置/形态不同」只有三处**行号漂移**（`route-panel` 三条线因 `.panel` 撤除上移 1 行；open-design `.spinner` 因 `.kvRow` 段删除上移到 `:192`；`figma-mcp-component-page` 已按 design 删除，属达成而非缺件）。反向核对：`src` 内没有出现 design 未授权的**新文件**——新增的只有 `action-row.tsx` / `action-row.module.css`（design:111-112 点名的两个）。

## 结论

**GO**。全部 25 条 AC 有证据、无未满足项；唯一外部待裁项是 6.2 的**条文读法**（见第 2 条），不影响实现与门禁结论。逐项点明：

1. **7.2 已满足（最后一处缺件已修）**：首轮核对发现 `docs/limits/plugin-shared.md:5`、`:17`、`:30` 三处仍写「当前两份」，与本批新增的第三份 `src/client/components/settings/action-row.module.css` 冲突（同仓 `packages/dsh-plugin-shared/README.md:112`/`:152` 已写「当前三份」）。**本轮已就地改写为「当前三份」并补 `action-row.module.css`，与 shared README 口径一致**——该漏项属**票 8.2 的产物、由票 9.1 发现并修正**，是本票唯一的越界改动，除此未动任何文件。门禁不会兜住这类失真：`R-2-CM-SHARE-4` 只对账 import，`check:standards` 只判规范文档自身的结构与条款形态（S1–S6）。
2. **6.2 的读法交 9.2 裁决（非缺件）**：cost-panel 成立——`<h3 data-group-title>`（`:357-358`）+ W7 / P2 断言。figma / open-design 在已批准的 UI 契约里本就不映射 `cfg-group-title`（`ui-design.md:47` SC-22、`:64` SC-23 都没有；映射它的是 `:91` SC-25），代码与契约一致（figma 全文无 `h1`-`h6`、open-design 只有卡级 `h3:283`），故按 AC 条件句「当页面按分组建块时」两页条件不适用。`design.md:63`「分组边界一律改由标题承载」的字面读法与分屏契约有出入——**这一读法由 9.2 显式裁决**，本票只给裁决输入，不判。
3. **登记项（非缺件，需入账）**：`packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` 是本批第 6 个版本字面量，不在 `design.md:155` 的「版本身份五处」内，**无测试守护**（`tests/version.spec.ts` 不覆盖、`DEP-2` 只对账五处点位），需并入版本身份点位或补断言。

各要件的一线证据：

- **全量套件**：`pnpm check:all` → `RC=0`，九项逐项 `ok`（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），日志 `task-back/validate-full.log`（1148 行，整改后覆盖）。
- **运行时冒烟**：`pnpm smoke` → `RC=0`，8 个插件真 boot、零未激活条目、HTTP 303，日志 `task-back/validate-smoke.log`（9 行）。前置是一次环境补齐（PATH 里加本机 dsh 0.2.2-rc.5），不影响结论。
- **需求覆盖**：25/25 有证据——23 条机器证据 + 1 条人工核对（7.2，已修并复核）+ 1 条「机器证据 + 条文口径」（6.2）。1.2 / 1.3 的机器证据是 DOM / CSS 结构断言，不覆盖像素（像素回归属需求文档明示的范围外）。
- **跨任务一致性**：需求 2.4 成立——三页经同一 barrel 消费同一个 `ActionRow`、同一份 css，`src` 内无人自绘 `[data-action-row]`（见「跨任务一致性」）。
- **分组边界**：8 行逐行有结论，4 文件全覆盖，同类边界处置一致（见「分组边界」）。
- **设计对齐**：非豁免改动已逐条对回 design 的目录与组件职责；4 处 design 未列改动已点名追认，另有 2 处**已知偏差只登记不改 design**（`design.md:164` 对 `parse-preview.tsx` 的条件式措辞已失真；`design.md:63` 与 `ui-design.md` 分屏契约的读法出入）。

未满足需求 ID：**无**。待 9.2 裁决：**6.2 的条文读法**。登记项：`bridge-client.ts:72` 第 6 个版本字面量。红项：**无**（首跑冒烟的环境性 RC=1 已还原为 RC=0，并原样转录在首段；两次 `check:all` 与两次 `smoke` 均 RC=0）。

退出码：`pnpm check:all` = 0 ｜ `pnpm smoke` = 0（与首行 RC 同值；日志 `task-back/validate-full.log` / `task-back/validate-smoke.log`）
