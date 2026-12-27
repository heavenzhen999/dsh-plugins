# Brief: 20261125-spec-plugin-config-unified

## Problem

插件的配置界面在 9 个包里各写各的：字段几何（控件高 28/32/34/36 四种并存、边框 1px 与 0.5px 混用、label 有的在上有的在左）、状态标记（本仓自造的「已覆盖」徽章）、复位能力（有的字段有、有的没有）、以及配置的落点（现有实现全部聚在设置弹窗的一个 tab 里）。

这些差异不是审美问题：同一个「阈值」字段在 A 插件是 34 高上下布局、在 B 插件是 32 高左右布局，用户每换一个插件就要重新认一遍界面；而聚合 tab 让「哪个插件的哪一项」失去归属，插件数量增长后导航成本线性上升。宿主 DSH 0.2.2-rc.2 已提供按包的配置槽（`plugins.bundle.config` / `plugins.row.config`）与 `SettingsForm` 字段体系，本仓的聚合实现是待迁移的旧形态。

## Current State

- **落点**：`packages/*/src/client/components/settings/*-settings-card.tsx` 共 16 个文件、9 个包经 `registerPluginsSettingsCard` 注册进本仓自有的 `heaven.plugins.settings.item` 子槽，由 `packages/dsh-plugin-shared/src/client/components/plugins-settings-tab.tsx` 聚合成设置弹窗里的「Heaven 插件」tab。宿主 `plugins.bundle.config` 与 `plugins.row.config` **本仓零使用**。
- **字段几何**：`packages/*/src/client/**/*.module.css` 共 28 份、4615 行，字段类无共享真源；各包的设置卡 CSS 各自定义 input 高度（实测 32 / 34 并存）、边框粗细（1px 与 0.5px 并存）、label 位置。
- **状态标记**：共享卡壳 `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` 自持「已更新」行内状态；宿主 `ui-settings-shell` 另有 `overridden`（中文字典「已覆盖」）能力，本仓未接但设计口径混用。
- **复位能力**：宿主 `SettingsValueField` 的 `resetLabel` 传的是宿主字典原文「恢复默认」，本仓设计稿曾误写「重置为默认值」；实现侧只有部分字段带复位。
- **写入模型**：共享卡壳走实时写入（拨动即生效，无保存按钮），与宿主 `SettingsForm` 的「草稿 + 保存」不同。
- **MCP 两包（figma-mcp / open-design-mcp）的现状**：都是「参数 + 测试 + 状态」挤在同一块——figma 把「测试连接」按钮和状态簇放在同一个 `.pkg-actions-row` 里；open-design 的测试读的是已保存的 `rawConfig`（`card-model.ts:232` 的 `api.postTest()` 不带参数，字典 `testRunningHint` 也这么写），且保存顺手把 `enabled` 置真（`open-design-mcp-settings-card.tsx:201`），`enabled` 开关又混在按钮行右侧（`:363`）。两层 `enabled`（插件行开关 / 配置字段）从未分开表述过，「插件行关了但 `enabled` 开着」这一矛盾态没有任何页面处理。
- **凭据面**：`parse-preview.tsx:54,58` 的 `env` 已只列 key；但同卡上方的配置原文 `textarea`（`:309`）整段明文——那是原文编辑器，遮蔽它等于挡住编辑，按设计判定不属于凭据字段。本仓目前没有专门的 token 输入框（figma 无密钥面，Notion 类插件尚未纳入）。
- **设计底座**：`00-base.html`（Open Design 项目 `dsh-plugins`）沉淀了 23 条统一项，此前只存在于设计稿与对话里、未落进本仓任何 spec；本 spec 把它们固化进来，作为后续实现的条款来源。设计侧真源是同项目的 `UNIFIED.md`（U1–U23），两份逐条对应。

## Desired Outcome

本 spec 不实现迁移，只**固化约束**。产出一份可被后续每个插件的配置页实现直接引用的统一项清单，覆盖：

1. **落点**：每个插件的配置落它自己的包详情页（`plugins.bundle.config`），废弃聚合 tab 与 `heaven.plugins.settings.item` 子槽模型。
2. **复位**：每一项配置都带「恢复默认」文字按钮，默认态禁用、改动后可点，文案逐字为「恢复默认」。
3. **状态**：不设「已覆盖」徽章；按钮的启用态就是该信号。
4. **几何**：字段 `padding 12px 0`、`gap 6`、0.5px 分隔；控件高 34、边框 0.5px、圆角 12、字号 13、内衬 `0 12`；label 在上 13px/500。
5. **形态**：只允许八种 setting 形态（布尔 / 下拉 / 单行 / 数字 / 多行 / 只读 / 分组标题 / 不可用态）。
6. **写入**：草稿 + 保存，footer 只有「保存」，失败文案在左，无「放弃修改」。
7. **组件一套**：setting 是通用组件的一类，不与结构类（按钮/标签/状态点/提示条/空态/表格/弹窗/Tab/菜单/进度）分成两套。
8. **几何真源**：一律以宿主 `ui-primitives` 的真实声明为准（按钮 36、开关 36×20 视觉 + 36×32 命中区、Tag 高 17 字号 12、通用输入 32、状态点布局 10 视觉 6、Toast 内衬 12/16 圆角 16、Tooltip 圆角 8、Modal 圆角 28、分段 Tab 每项 34、Pill 高 24）。
9. **配色双档**：语义色作填色用亮档、作文字用 `-ink` 深档（主 `#4176e6`/`#345eba`、成功 `#22c55e`/`#15803d`、警告 `#f59e0b`/`#b45309`、危险 `#ec1313`/`#b31414`）；`--dim` 只做非文字，文字用 `--muted`。不复制宿主 `.crumb` 用 `label-tertiary`（3.71:1）的对比度缺陷。
10. **字号六档**：`12 / 13 / 14 / 16 / 20 / 24`，下限 12，正文 13；不收宿主 `.crumb` 的 12.5px，标签用 12 不用宿主 11。
11. **不自造组件**：每个组件必须在宿主源码里能 grep 到对应 `.module.css`；抄不到就是自造件，不写。
12. **字段类一套**：只用 `cfg-*`（`cfg-field` / `cfg-field-head` / `cfg-label` / `cfg-input` / `cfg-select` / `cfg-textarea` / `cfg-reset` / `cfg-hint` / `cfg-invalid` / `cfg-group-title` / `cfg-note` / `cfg-footer` / `cfg-save` / `cfg-failed`）；通用输入 `.input` / `.select`（高 32）只用于非字段场景。
13. **圆角六档**：`4 / 8 / 12 / 16 / 20 / 28`，即宿主 `--dsw-radius-{xs,sm,md,lg,xl,panel}` 的声明集合；宿主未声明的圆角取值不得出现。
14. **`cfg-label` 只属于配置字段**：出现即意味该字段必须有 `cfg-reset`。样张内的说明标签用 `.comp-sub-label`（13/500/1.5，无 `flex: 1`）。判据：任一页面 `cfg-label` 数 == `cfg-reset` 数。
15. **字典没覆盖的两类句子由设计稿自拟**：范围提示 `<范围说明>。`、状态说明 `<状态说明>。`；其余文案一律在包 `zh` 字典 grep 得到。
16. **`00` 不内联覆写 `assets/` 已有的类**：`00` 的 `<style>` 在 assets 之后加载会静默覆盖（已踩过 `.plug-tag`、`.sec-head`、`.sec-lede` 三处）。内联只写这一页独有的类。
17. **配置页之外还有运行期界面**：侧栏条 / 弹窗 / 菜单 / 浮层 / 徽章，落点分别是 `sidebar.footer.action`、`conversation.session.header.utilities`、`conversation.input.left`、`conversation.session.header.actions`、`shell.overlay`。设计稿按 D 节单列；运行期界面**不带「恢复默认」**（那是配置字段的规则），图标按钮不得小于 24×24，状态说明必须对上状态机的触发条件。
18. **施工表只写值**：几何表的格子只写数值，与宿主的差异解释、推算过程、旧值残留都不进表。判据是同一行在十张页里逐字相同。
19. **插件页编号由简到繁**：`00` 是底座不占位；`01` 起按界面复杂度升序——无运行期界面（只 setting）→ 1 个界面 → 2 个界面 → ≥3 个界面，组内按几何表行数 / 状态数 / 界面差异度。现行：`01` figma-mcp、`02` open-design-mcp、`03` session-notification、`04` ui-plus、`06` open-in-editor、`07` cost-panel、`08` prompt-hub、`09` git-worktree。
20. **MCP 类配置页固定三段**：参数 → 验证 → 状态，段不增不减、不换序。MCP 插件与别的插件的区别是：配置里填的是**连接参数**，连接本身有状态，所以这页要同时回答「怎么连」和「现在通不通」。

    | 段 | 内容 | figma-mcp 填什么 | open-design-mcp 填什么 |
    |---|---|---|---|
    | ① 参数 | 凭据 / 配置原文 / 开关 | 只有 `enabled` 一个开关 | `enabled` + JSON 编辑区 + 解析预览 |
    | ② 验证 | 一个「测试」按钮 + 就地结果行 | 「测试连接」 | 「测试」 |
    | ③ 状态 | 一枚徽章 + 一句话 | 四态 | 六态（多出「配置无法解析」） |

    三段是**阅读顺序**，不加段标题——U5 的分组标题只在字段超过 5 个时用，这两页各只有 1–2 个字段。三段之后容许一个说明块（`.notice`，如 figma 的「使用前置」），它不算第四段。

    状态四档，**文字一律 `-ink` 档，填色不兼职文字**：

    | 档 | 徽章 | 状态点 | 含义 |
    |---|---|---|---|
    | 灰 | `.badge` | `.dot.is-idle` | 未配置 / 已停用 / 连接中（均为非判定态） |
    | 绿 | `.badge.is-ok` | `.dot` | 能用 |
    | 黄 | `.badge.is-warn` | `.dot.is-warn` | 部分可用，能修 |
    | 红 | `.badge.is-danger` | `.dot.is-danger` | 失败，需干预 |

    四档是**可用档位，不是每页都要凑齐**。判据：坏在用户手里能修 = 黄；坏在环境里、要先动环境 = 红。figma-mcp 的黄档是「桥已启动，但 Figma 插件未连接」（去 Figma 里跑插件），open-design-mcp 的黄档是「配置无法解析」（去改 JSON）。

    **徽章与句子都从字典里切，不新造词**。切法固定：徽章 = 状态句的首个分句（切在 `：` / `，` / `（` 之前）；句子 = 其余部分，若以连词（`但` / `且` / `并`）开头则去掉该连词。字典本身已分成「徽章 + 说明」两个键的（open-design 的 `statusConnected` / `statusConnectedHint`），直接用两个键，不切。

    | 字典键与原文（figma 的 `src/client/i18n/index.ts`） | 徽章 | 句子 | 档 |
    |---|---|---|---|
    | `statusReady` `已连接：Figma 插件在线` | `已连接` | `Figma 插件在线` | 绿 |
    | `statusPluginDisconnected` `桥已启动，但 Figma 插件未连接（在目标文件里运行 Figwright 插件）` | `桥已启动` | `Figma 插件未连接（在目标文件里运行 Figwright 插件）` | 黄 |
    | `statusUnmounted` `未启用（打开上方开关并在 Figma 里运行插件）` | `未启用` | `打开上方开关并在 Figma 里运行插件` | 灰 |
    | `statusDependencyMissing` `依赖未安装：找不到 @figwright/mcp 入口` | `依赖未安装` | `找不到 @figwright/mcp 入口` | 红 |
    | `statusUnknown` `状态未知（宿主未返回状态面；打开本卡会重试一次）` | `状态未知` | `宿主未返回状态面；打开本卡会重试一次` | 灰 |

    状态句必须带**下一步**：open-design 的 `statusFailedHint` 就是正例——`{reason} · 先启动 Open Design，再点「测试」重试`（`packages/dsh-open-design-mcp/src/client/i18n/index.ts`）。而 figma 的 `testFail` `连接失败（{code}）：{reason}` 是**测试结果行**而非状态句，逐字保留，不按本条改写。

    **「测试」与「状态」分两行**：测试结果只在点过之后出现，状态随读数持续更新；合并成一处，用户分不清「刚才点的那次」和「现在到底通不通」。

    figma-mcp 的「测试连接」是**纯诊断，不产生配置值**——它的配置里没有端点，`3055` 由 Figma 端插件的 `manifest.json` 声明（`packages/dsh-figma-mcp/src/shared/config.ts:70`，注释明写「仅作文档与排错提示，本包不连接该端口」）。能查四项：桥入口能否解析、`3055` 是否被占、Figma 桌面版是否在跑、两端版本是否配套。其中端口冲突是它唯一的**静默失效**入口（`docs/limits/figma-mcp.md:11`），值得在指引段单列一行。

21. **凭据字段默认遮蔽**：判据是字段名或值命中密钥模式（`token` / `secret` / `password` / `apiKey` / `bearer` / `-----BEGIN`），不靠人工判断；命中即默认遮蔽并配显示/隐藏按钮。键值集合（`env` 一类）在概览里**只列 key**，要看值经显示按钮逐条展开。

    已合规的一处：`parse-preview.tsx:54,58` 的 `env` 只取 `Object.keys(server.env)`，列表中不出现值。
    另一处刻意不套用：同一张卡上方的配置原文编辑区（`open-design-mcp-settings-card.tsx:309` 的 `textarea`）整段明文——编辑区是**原文编辑器**，遮蔽它等于挡住编辑，判为「不是凭据字段」。本条只约束概览 / 预览这类展示面；一旦出现专门收 token 的字段（如 Notion 的 token 框），按本条遮蔽。

    边界：本条管 UI 面。值不进日志、不进错误响应是 `R-1-HS-CFG-6` 的事，两条不重复。

22. **测试测当前草稿**：测编辑区里现在的内容，不测已保存的配置——MCP 配置的习惯是先试通再保存，测已保存的值会退化成「保存 → 失败 → 再改 → 再保存」，且失败的值会污染已存档。

    现状不一致（两处要改）：`card-model.ts:232` 的 `api.postTest()` 不带参数，host 侧读的是已保存的 `rawConfig`；字典 `KEY.testRunningHint`（`i18n/index.ts:196`）也写着「正在用**已保存的**配置建立连接」。

    配置里没有连接参数的插件测环境属**合法例外**：figma-mcp 的「测试连接」不带任何当前值（卡注释原话），它测的是桥与插件，不是配置。

23. **两层 enabled 与保存不强制启用**：三层含义分开，都保留：

    | 开关 | 位置 | 控制什么 |
    |---|---|---|
    | 插件行开关 | 宿主插件列表 | 插件进程是否运行 |
    | `enabled` 字段 | 配置页 | 是否把 MCP 工具注册给模型 |
    | 「保存」 | 配置页 footer | 只写参数，**不写 `enabled`** |

    组合里只有一个矛盾态：**插件行关、`enabled` 开**——插件不跑，配置却写着启用。配置页遇到这一态时把 `enabled` 显示为**禁用态**，并加一句 `.cfg-note`「插件未运行，先在插件列表启用」。不能让用户看到一个开着却什么都不发生的开关。

    保存不碰 `enabled`，允许「先配好、等要用再开」。`enabled` 是字段，与别的字段平级：带「恢复默认」（条款 2）、有 hint、不混进按钮行。

    现状不一致（两处要改）：`open-design-mcp-settings-card.tsx:201` 的保存是 `commit({ rawConfig: draft, enabled: true })`——保存顺带把 `enabled` 置真，正是本条禁止的；`enabled` 在 `:363` 又混在按钮行右侧的 `label.switch` 里。

## Approach

本 spec 是**约束性 spec**，不含实现任务。它的用途是：后续每个「把某插件迁到新配置方案」的 spec 在 Design 阶段引用本文的条款，不再逐插件重新裁决几何与形态。

落地方式（2026-11-26 用户裁决）：上述 23 条落进 `docs/standards/` 的新条款族 `R-2-CL-CFG-`（`2-client-配置项形态.md`），并按 `docs/规范维护.md` 的条款修订流程同批做完三件事——改写 `2-client-设置卡与面板形态.md` 的 `R-2-CL-SURFACE-1`～`3`（这三条写的是聚合注册点模型，与本文件条款 1 相反）、登记 `docs/门禁规范.md` 的归属行、登记 `docs/standards/README.md` 的索引行。后续迁移 spec 引用条款号（`R-2-CL-CFG-n`），**不引用**本 spec 的需求号：spec 目录是规划产物，条款文件才是长期真源。

设计稿真源在 Open Design 项目 `dsh-plugins`（`~/Workspaces/open-design-workspace/dsh-plugins`）的 `00-base.html`，**不进仓库**：本仓 `design/` 下的既有目录均有真实消费者（`design/cost-panel-sidebar/tokens.css` 被 `packages/dsh-cost-panel/tests/client/components/settings/tokens.spec.ts` 解析、`design/open-design-mcp/` 被 `docs/todo/` 逐行引用），设计底座稿没有，故不复制。

## Scope

- **In**：把 23 条统一项写成 `docs/standards/2-client-配置项形态.md` 的条款族；改写 `2-client-设置卡与面板形态.md` 的 `R-2-CL-SURFACE-1`～`3`；登记门禁归属行与索引行；每条条款的判定方式落到「机械判定 / 人工核验」两档；登记「聚合 tab 待迁移、`plugins.bundle.config` 零使用」这一现状。
- **Out**：不改任何插件代码；不迁移聚合 tab（逐插件迁移各开自己的 spec）；不创建 `cfg-*` 的共享样式真源（何时抽共享包由第一个迁移 spec 决定）；不动设计稿（在 Open Design 工作区维护）。
