# Brief: 20261211-config-page-basics

> 定位：功能面 spec。规格从稿面与条款出发重新生成，**不从既有实现倒推**；`feat/config-page-basics-v0.15.0` 上的 v0.15.0 代码只在 kiro-impl 阶段作参考。
> 上游：规则面 spec `20261211-config-page-basics-rules`（条款口径与最终条款号）、Open Design 已定稿稿子（`~/Workspaces/open-design-workspace/dsh-plugins`）。
> 下游：五包 v0.15.0 发布；后续配置页批次沿用本批的共享形态。

## Problem

五项配置页基础项已由用户裁定并出稿，但没有一条由 kiro 链路生成的规格承载它们：原分支上的 spec 是手写件，`phase` 置 `implementation-complete` 而四项 `approvals` 全 `false`，投影到 master 的规格门禁后实测 5 处红（含「`design.md` 已写但 UI 契约未批准」）。代码也已先于规格落库，等于「实现跑在批准前面」。本 spec 把顺序倒回来。

## Current State

- **稿面已定稿**：Open Design 项目 `~/Workspaces/open-design-workspace/dsh-plugins`，9 屏（`00-base` / `01-figma-mcp` / `02-open-design-mcp` / `03-session-notification` / `04-ui-plus` / `06-open-in-editor` / `07-cost-panel` / `08-prompt-hub` / `09-git-worktree`），屏索引 `screens.md`，几何读数 `assets/reports/_/geometry-audit.md`。稿子不进仓。
- **条款由同批规则面 spec 承载**：`-1′` / `-3′` / `-14′` / 新增 `-24` / `DESIGN-7′` / `DESIGN-10′`。功能面的 design 引用其最终条款号，因此规则面先收口。
- **既有实现**：`feat/config-page-basics-v0.15.0` 的 `c6ee76db`（94 文件、+3023 −1077、五包 v0.15.0），外加 `0e4d975a`（figma 回到草稿 + 保存，移除 fieldless 与即时写入）与 `13cd4f75`（撤回 B5）。按用户口径，这些**只作参考**。
- **原 spec 的待裁决 3 条仍开着**（见下）。

## Desired Outcome

- 五项各有可验收的行为：**B1** 布尔开关落名称下一行、与控件盒同右缘，复位键留标签行右端贴字段右缘；**B2** 操作行右侧只留动作词按钮，状态点与状态句进描述行；**B3 = O1** figma-mcp 取消组件详情页（二级），验证段 / 状态段 / 说明块上提进包详情页一级，注册面落 `plugins.bundle.config`；**O2** open-design-mcp 参数段由七行键值表收敛为一行端点摘要，动作只留「同步」「测试」，删 `commit` 通道，状态留正文末段。
- UI 契约由稿子核验反查产出：屏清单、屏 ID、行为、异常态；不抄视觉取值，不做像素比对。
- 五包 v0.15.0 lockstep 与 `docs/limits/**`、包 README、根 README 收口。
- 本 spec 的 `phase` / `approvals` / 产物自洽，`check:repo` 的 `spec` 段零命中。

## Approach

1. 需求与设计只从「稿面 + 条款 + 已确认裁决」推，不读 `feat` 分支的实现代码。
2. UI 契约以已有稿子为事实源：门前动作是核验稿子并反查屏清单、行为与异常态，缺的项回 requirements 补，不在契约里私加。
3. kiro-impl 阶段再把 `feat` 分支当参照物：能直接沿用就核对后沿用，与规格不符的按规格改，不为了省事改规格。
4. 共享组件先行（字段行、动作行），八个包随后，最后版本收口——三者文件面有真实依赖，不能并行。

## Scope

- **In**：`dsh-plugin-shared` 的字段行布尔形态与操作行组件；`dsh-figma-mcp` 一级包详情页与草稿 + 保存模型；`dsh-open-design-mcp` 页显示重设计；`dsh-ui-plus` 撤回分组包裹；`dsh-cost-panel` 的操作行对齐；五包 v0.15.0 的 lockstep、`docs/limits/**`、README。
- **Out**：B4 删「保存」按钮（宿主 `SettingsForm` 写死 footer，插件侧无入口，另立待办）；B5 分组起止线（已撤回）；`next-feature` 下 cost-panel 六条逻辑、git-worktree 五条、session-notification 播放调研、open-in-editor 按钮精简、ui-plus 菜单展开；像素比对与视觉回归；`历史计划归档`。

## Boundary Candidates

- 共享面：字段行的布尔形态与三盒右缘、操作行组件
- `dsh-figma-mcp`：屏级结构（取消二级页、验证 / 状态 / 说明上提）、注册面落点、草稿 + 保存写链
- `dsh-open-design-mcp`：参数段收敛、动作按钮、`commit` 通道删除、状态位置
- `dsh-ui-plus`：撤回两层包裹与 `ConfigGroup`
- 版本与文档收口：五包 lockstep、limits、README

## Out of Boundary

- 任何二级页回归：`20261207-figma-two-level` 建立的组件详情页结构面本批推翻，但行槽注册器能力限定收窄保留。
- 「已覆盖」徽章与「恢复默认」文字按钮：由 `20261125-spec-plugin-config-unified` 定形，本批保持、不重议。
- 所有配置项的草稿 + 保存模型：不开即时写入口子（原实现中 `fieldless` 分支跳过宿主 `SettingsForm` 导致既无保存按钮也无写通道，已整体删除），写链固定为 `actions.edit`（草稿）→ `SettingsForm.onSave` → `actions.save()` → `plan()` → `scope.mutate(ops, revision)`。

## Upstream / Downstream

- **Upstream**：规则面 spec `20261211-config-page-basics-rules`（条款口径）；`20261125-spec-plugin-config-unified`（配置项统一项）；`20261203`–`20261205` 配置迁移系列（一级包详情页与 `plugins.bundle.config` 落点已建立）；宿主 `SettingsForm` 的草稿 + 保存契约。
- **Downstream**：五包 v0.15.0；后续配置页批次沿用字段行与操作行的共享形态。

## Existing Spec Touchpoints

- **Extends**：无。不改已完成 spec 的产物。
- **Adjacent**：`20261207-figma-two-level` —— 本 spec 推翻其屏级结构决定（二级页、包详情页无配置节），须在 design 的 Overrides 里显式声明，不留双口径；`20261125-spec-plugin-config-unified`、`20261203`–`20261206` 系列保持原样。

## 待裁决（仍开着）

1. 页内行内 `style` 是否纳入判定：`07` / `08` / `09` 各 8 / 3 / 12 处（按 `REVIEW-23:56` 口径 `R-12①` 只判 `00`，本批未计）。
2. `08` 运行期表单的 `pwh-*` 控件（28 / 8 / 12 处）是否另按 `R-7`（字段几何以宿主声明为唯一来源）判。
3. `09` 是否补独立载入态样品（原产出未要求）。

三条都在 UI 契约 / 设计阶段裁决，不阻塞 requirements。

## 已结裁决（勿再问）

- 规则面单列一条 spec；共享组件先于各包。
- MCP 页参数段用 `enabled` 开关行顶上，不采用「参数段为空」的两段形态。
- 状态留正文末段，不采用卡头徽章（会撞 `-19` 段序句）。
- 全部配置项走草稿 + 保存，不开即时写入口子。
- 稿 vs 实现逐像素对比**不做**：本仓 UI 门只判屏清单 / 屏 ID / 行为 / 状态，不判像素、不做视觉回归；几何由单测断言承担，稿面差异由用户在 impl 收尾人工抽验。

## Constraints

- 依赖规则面 spec 的最终条款号；规则面未收口时功能面的 design 不得定稿。
- 稿子不进仓；`ui-design.md` 只写屏清单、屏 ID、行为、异常态与稿子路径引用，不抄色值与字号。
- 版本 lockstep 按仓内实测点位（`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 `README.md` / `docs/limits/<pkg>.md`），五包同批 v0.15.0。
- 验收命令（输出 ≤40 行 + 退出码）：`pnpm check:all`、`pnpm -C packages/<pkg> test`；门禁类全文落盘只回退出码与尾部。
- 规格产物只由 `/kiro-spec-*` 生成；`/kiro-spec-init` 与 `/kiro-spec-requirements` 之间不提交。提交点只落在门禁绿的门收口。
- 批准由人给；UI 契约未批准不得写设计。
