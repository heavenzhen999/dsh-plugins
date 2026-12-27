# Brief: 20261211-config-page-basics-rules

> 定位：规则面 spec。只改条款正文与索引，不改 `scripts/**` 判据、不动 `packages/**` 源码。
> 上游：功能面 spec `20261211-config-page-basics`（同批五项）、Open Design 已定稿稿子（`~/Workspaces/open-design-workspace/dsh-plugins`）、`feat/config-page-basics-v0.15.0` 的条款改动（仅作对照）。
> 下游：功能面 spec 按本 spec 的条款口径实现；本 spec 不含功能实现任务。

## Problem

五项改动的稿面形态已定，现行条款却没有承载体，或与稿面正面冲突——照稿实现则条款失真，照条款实现则稿面被推翻：

| 条目 | 冲突条款 | 冲突点 |
| --- | --- | --- |
| B1 布尔开关位置 | `R-2-CL-CFG-14` | 只管字段类来源与标签 / 复位按钮计数，不管开关落在哪一行、与谁同右缘；旧形态（开关在标签行尾）与稿面的堆叠形态都读得通 |
| B2 操作按钮拆分 | 无 | 没有条款管「按钮只写动作词、状态与状态点落描述行」；`R-2-CL-CFG-19` 的两行分工只面向 MCP 类页 |
| B3 / O1 取消组件详情页 | `R-2-CL-CFG-1` / `-3`，及 `20261207-figma-two-level` | 现行口径允许二级页，`20261207` 更要求「包详情页无配置节 + 组件详情页承载验证 / 状态 / 说明」；用户 2026-12-11 裁定取消二级页 |
| B1 布尔行几何 | `R-2-CL-DESIGN-7` / `-10` | 布尔行 head 高 28、按钮盒 / 控件盒 / 内容盒三盒同右缘、开关轨道 `--radius-pill` 与滑块 `--radius-sm` 都不在现有档位里；`-10` 还把「配置页自行声明胶囊」写作违规 |

另一件事：原分支上的同主题 spec 是手写产物——`phase` 置 `implementation-complete`、四项 `approvals` 全 `false`，投影到 master 的规格门禁后实测 4 处红。它不是规则落地的凭据，本 spec 重建。

## Current State

- 现行条款 19 份主题 / 144 条，`check-standards` 绿；`R-2-CL-CFG-*` 族全为人工判定，`scripts/` 内无该族判据。
- 条款改写曾在 `feat/config-page-basics-v0.15.0` 的 `0c2ccb0a` 落过一次，内容与本 spec 要落的基本相同；承载它的 spec 无效，故只作 impl 阶段的对照物，不作为真源。
- `20261207-figma-two-level` 已 implementation-complete 且四项批准齐备，其结构面（两级导航、包详情页无配置节）与稿面冲突。
- B5 分组起止线已由用户撤回，`ConfigGroup` 组件与共用层 `.cfg-group*` 规则已删；`R-2-CL-CFG-13` 因此**保持原样**（只认「分组标题」一种边界）。

## Desired Outcome

- 五条改写 + 一条新增各自有持有点：`R-2-CL-CFG-1′` / `-3′`（配置页只注册在包详情页一级，禁二级页与二级入口）、`-14′`（布尔字段的容器与控件归属、三盒同右缘）、新增 `R-2-CL-CFG-24`（操作行：按钮只写动作词、状态落描述行、与 `-19` 按页类分工）、`R-2-CL-DESIGN-7′`（布尔行四项几何）、`R-2-CL-DESIGN-10′`（开关圆角两档：轨道 `--radius-pill`、滑块 `--radius-sm`）。
- `20261207-figma-two-level` 的 `design.md` 顶部加一行状态注记：结构面被本 spec 取代，`plugins.row.config` 行槽注册器能力限定收窄保留，其余正文原样留存。
- 索引同步：`docs/standards/README.md` 的 `R-2-CL-CFG-` 区间由 `-23` 改 `-24`，主题列补「操作行」。
- 门禁不红：`check:standards` / `check:repo` / `check:gate` 全 RC=0；本 spec 的 `phase`、`approvals` 与产物自洽。

## Approach

规则面单独立项（`AGENTS.md`），一条 spec、一次提交只装规则修改。本批无判据改动（该族本就无脚本判据），因此只动条款正文、索引与旧 spec 注记。条款文本在 impl 阶段按本 spec 的 requirements / design 落地；`feat` 分支的旧 diff 只用来核对措辞差异。

`-13` 不动是本批的显式结论，不是遗漏：撤回 B5 后没有第二种分组边界需要条款承载。

## Scope

- **In**：`docs/standards/2-client-配置页形态.md` 的 `-1` / `-3` / `-14` 三条正文，与文件尾新增 `-24`；`docs/standards/2-client-设计稿.md` 的 `-7` / `-10`；`docs/standards/README.md` 的 `R-2-CL-CFG-` 行；`.kiro/specs/20261207-figma-two-level/design.md` 顶部一行状态注记。
- **Out**：`R-2-CL-CFG-13`（保持原样）；`R-2-CL-CFG-19`（三段结构与段序不动，与 `-24` 的分工写进 `-24`）；`-15` / `-9` / `-11`（B4 推迟，草稿 + 保存模型不动）；`scripts/**` 判据；`packages/**` 源码；稿子项目文件；像素比对与视觉回归；`历史计划归档`。

## Boundary Candidates

- 布尔字段条款：容器、控件归属、三盒右缘
- 操作行条款：新增 `-24`，与 `-19` 按页类分工
- 页级结构条款：`-1` / `-3` 只在一级包详情页
- 设计稿几何条款：布尔行四项、圆角两档
- 索引与旧 spec 状态注记

## Out of Boundary

- B4 删「保存」按钮：宿主 `SettingsFormProps` 只有 `labels` / `state` / `onSave` / `onDiscard` / `children`，footer 与保存按钮写死在宿主，插件侧无入口 → 另立待办，本批不判、不写条款。
- B5 分组起止线：已撤回，本批只确认条款回到「标题一种边界」，不新增起止线条款。
- 任何视觉回归、像素比对、稿子质量评审。

## Upstream / Downstream

- **Upstream**：`docs/standards` 现行条款体系与 `check-standards` 门禁；Open Design 稿子（`00-base.html` / `01-figma-mcp.html` / `02-open-design-mcp.html` / `04-ui-plus.html` 与共用层 `assets/settings-form.css`、`assets/tokens.css`）；`feat/config-page-basics-v0.15.0` 的条款 diff（对照）。
- **Downstream**：功能面 spec `20261211-config-page-basics` 的实现以本 spec 的条款为准；后续配置页批次引用同一批条款号。

## Existing Spec Touchpoints

- **Extends**：无。不改任何已收口 spec 的产物；`20261207-figma-two-level` 只加状态注记，正文不动。
- **Adjacent**：`20261207-figma-two-level`（结构面被取代）；`20261125-spec-plugin-config-unified`（「恢复默认」文字按钮、去除「已覆盖」徽章等统一项保持原样）；`20261101-spec-gate-faces` 与 `20261129-standards-enforcement`（判定器形态不动）。

## Constraints

- 一条 spec、一次提交只装规则修改，不与功能新增、版本发布混提交。
- 不改判据：改动后 `git diff -- scripts/` 应为空。
- 验收命令（输出 ≤40 行 + 退出码）：`node scripts/check-standards.mjs`、`node scripts/check-repo.mjs`、`node scripts/check-gate.mjs` 三条 RC=0。
- 规格产物只由 `/kiro-spec-*` 生成；`/kiro-spec-init` 与 `/kiro-spec-requirements` 之间不提交（门禁登记表无 `initialized` 阶段）。
- 批准由人给：`approvals.*.approved` 只在用户明确同意后置位，不由模型推断。
