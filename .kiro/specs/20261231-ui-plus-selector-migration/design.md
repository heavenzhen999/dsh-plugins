# 技术设计：20261231-ui-plus-selector-migration

## Overview

**Purpose**：把 `@heavenzhen999/dsh-ui-plus` 侧边栏三条样式修正的「定位依据」重新分层：脚部按钮排改用宿主槽锚点、New Session 按钮先验证再决定、logo 行保留并单独登记失效面，使上游改版造成的静默失效面收敛为可逐条点名的一小组。

**Users**：本包维护者（改版后判断「哪一项失效了、怎么发现」）与升级上游版本时的实现者。

**Impact**：样式表仍只有 3 条规则、5 条声明、单一 `.armed` 作用域；变化只在第 3 条规则的**选择器形态**，以及随之而来的测试文本断言与两份文档。页面观感、几何取值与开关行为均不变。

### Goals

- 脚部按钮排规则不再依赖 `footArea` / `footerActions` 两个上游局部类名，改以 `data-slot="sidebar.footer.action"` 锚点定位（需求 1）。
- New Session 按钮的替换按「先验证槽内占用者、再决定」的分支执行，并把结论落盘，禁止无差别替换（需求 2）。
- logo 行明确保留现选择器，并在失效登记面单独成条（需求 3）。
- 本包的选择器现状描述与实际样式表、失效登记面三者一致（需求 4）。

### Non-Goals

- 不改任何声明取值（几何、行距、折叠态基线）与设置卡、配置键。
- 不新增逐项开关、不新增样式表或运行期 `<style>`、不引入选择器常量模块。
- 不改其它插件对 `sidebar.footer.action` 的占用、顺序与样式，不改宿主侧代码。
- 不为 logo 行寻找替代锚点，不消除对折叠态 `collapsed` 类名的依赖。

## Boundary Commitments

### This Spec Owns

- `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css` 中 3 条规则的选择器集合（含第 3 条的锚点形态）。
- New Session 槽内占用者验证记录及其结论（保留或迁移），以及该结论与样式表的一致性。
- `docs/limits/ui-plus.md` 全文：「依赖的非公开契约」节按项分条（失效登记面），同文件「已知功能缺口」节里「取值来源文件」的过时表述就地改正。
- `docs/projects/internal-contracts/ui-plus.md` §1 的选择器现状描述。

### Out of Boundary

- 声明取值与视觉形态（含几何数值、排间行距、折叠 rail 基线）——本设计只承诺「迁移前后一致」，取值以既有样式表为准。
- 宿主槽机制本身（`data-slot` / `data-slot-children` / `data-slot-item`、`display:contents`）与其稳定性承诺。
- 其它包的槽注册与样式；`dsh-cost-panel` 余额条的表现归其自身 spec。
- 测试框架与门禁形态、版本号与发版、README 文案。

### Allowed Dependencies

- 宿主 DOM 契约（非公开）：`data-slot="sidebar.footer.action"` 与 `data-slot="sidebar.session.action"` 两个槽 key，以及槽锚点为 `display:contents` 的事实（P0，已登记为静默失效面）。
- 上游局部类名：`logoRow`、`newSession`、`collapsed`（P0，迁移后仍保留，逐项登记）。
- 本包既有机制：`.armed` 激活类名挂在 `<html>`、关闭态整表失效、零 `!important`、零硬编码 hash（P0）。
- 测试环境：`vitest 4.1.12` + `jsdom 26.0.0`（P1，其选择器解析能力限制见下）。

### Revalidation Triggers

- 宿主改槽 key 或锚点属性名（`data-slot` → 其它），或槽锚点不再是 `display:contents`。
- `sidebar.session.action` 的 kind 从 `hoc` 变为 `list`（或反之），或本仓/用户 profile 新增向该槽注册 HOC 的包。
- 上游改 `logoRow` / `newSession` / `collapsed` 任一局部名，或改折叠态判定方式。
- 本包新增第 4 条样式规则，或引入逐项开关。
- 宿主小版本升级：`app.asar` 取证是单版本快照，升级后必须复核槽结构。

## Architecture

### Existing Architecture Analysis

- 现行形态是**静态 CSS Module**：`ui-plus.module.css` 随 client 构建打包，无运行期注入；`styles.ts` 只负责把 `.armed` 激活类名挂到 `<html>`（apply 期按初始值、设置卡保存后命令式同步）。
- 三条规则全部以 `[class*='<局部类名>']` 命中上游 CSS Module 的哈希类名，`styles.spec.ts` 以文本级断言钉住全部选择器与声明，并有一组可跳过的 jsdom DOM 探针。
- 既有约束：零 `!important`（否则会压过上游 `.collapsed` 变体）、零硬编码 hash、关闭态整表失效。
- 需要绕过的技术债：JS 与 CSS 之间没有选择器常量共享通道（CSS 不能 import TS），因此选择器文本必然在两处出现（样式表 + 测试断言），一致性靠文本断言维持。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Host[Host Sidebar DOM] --> SlotFooter[data-slot sidebar.footer.action]
    Host --> SlotSession[data-slot sidebar.session.action]
    Sheet[ui-plus.module.css] --> RuleFooter[规则 3 脚部排布]
    Sheet --> RuleNew[规则 2 New Session]
    Sheet --> RuleLogo[规则 1 logo 行]
    SlotFooter --> RuleFooter
    SlotSession --> RuleNew
    Armed[styles.ts 激活类名 armed] --> Sheet
    Test[styles.spec.ts 文本断言与探针] --> Sheet
    Limits[docs limits ui-plus 失效登记面] --> RuleFooter
    Limits --> RuleNew
    Limits --> RuleLogo
    Contract[docs internal-contracts 选择器现状] --> Sheet
```

**Architecture Integration**：
- 选定模式：静态样式表 + 宿主锚点选择器，**不新增运行期机制**。理由：三条规则是纯 CSS 修正，迁移只需换选择器形态。
- 领域边界：样式表只声明「命中哪些元素、给什么声明」；失效登记面只记「依赖什么、坏了什么表现」；现状描述只记「现在用什么选择器」。三者不互相复制内容。
- 保留的既有模式：`.armed` 单作用域、关闭态整表失效、零 `!important`、零硬编码 hash、文本级断言。
- Steering 符合度：符合「就地改写」（只改既有规则，不并列新旧两套选择器）与「同一事实只存一处」（失效后果只在登记面写，选择器文本只在样式表写）。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / 客户端 | 静态 CSS Module（`ui-plus.module.css`）+ `:has()` 选择器 | 承载三条修正 | `:has()` 已被宿主自身 CSS 使用，目标浏览器基线不变 |
| 客户端装配 | `styles.ts`（`.armed` 激活类名） | 开关与作用域 | 本设计不改 |
| 测试 | `vitest 4.1.12` + `jsdom 26.0.0`（nwsapi 2.2.27） | 文本断言与结构探针 | nwsapi 不能解析 `:has(> [属性])`，见 Testing Strategy |
| 文档 | Markdown（`docs/limits`、`docs/projects/internal-contracts`） | 失效登记与现状描述 | 非条款载体，属事实记录 |

## File Structure Plan

### Directory Structure

```
packages/dsh-ui-plus/
├── src/client/behaviors/
│   ├── ui-plus.module.css      # 唯一改动点：规则 3 的选择器换成槽锚点形态
│   └── styles.ts               # 不改（.armed 激活机制）
└── tests/client/behaviors/
    └── styles.spec.ts          # 文本断言换新选择器；探针分档；等价探针

docs/
├── limits/ui-plus.md                          # 失效登记面：按项分条改写
└── projects/internal-contracts/ui-plus.md     # §1 选择器表：迁移后形态 + 未迁移标注

.kiro/specs/20261231-ui-plus-selector-migration/
└── task-back/
        ├── baseline.md                      # 1.1 依赖安装与包级基线读数
        ├── verify-b14-slot-occupants.md     # 1.2 B-14 占用者验证记录
        ├── verify-manual.md                 # 4.2 实机目视逐项结论
        ├── verify-cross-doc.md              # 4.3 文档交叉核对结论
        └── validate-full.md                 # 5.1 全量套件与覆盖矩阵结论
```

### Modified Files

- `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css` — 规则 3 的选择器改为 `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)`；声明与文件头注释（祖先锚点理由）就地改写，不并列旧选择器。
- `packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts` — 三条选择器文本断言中替换脚部一条；新增「不再出现 `footArea` / `footerActions`」反向断言；探针支持探测拆分为两个布尔；新增脚部结构等价探针与提问框反例。
- `docs/limits/ui-plus.md` — 「依赖的非公开契约」按项分条：脚部槽锚点、New Session 局部类名（未迁移）、logo 行局部类名、折叠态类名、标签限定、折叠态基线；每条写依赖、失效后果、识别方式。「已知功能缺口」节的「取值来源文件」表述就地改正。
- `docs/projects/internal-contracts/ui-plus.md` — §1 选择器表第 5 行改为槽锚点形态并标注「已迁移」，第 3/4 行标注「未迁移（沿用局部类名）」；特异度数字随新选择器更新；就地改正「取值硬编码在 `styles.ts`」为 `ui-plus.module.css`。
- `.kiro/specs/20261231-ui-plus-selector-migration/task-back/` — 新增四份实现期证据：`baseline.md`（依赖与基线读数）、`verify-b14-slot-occupants.md`（占用者取证）、`verify-manual.md`（实机目视逐项）、`verify-cross-doc.md`（文档交叉核对）；`validate-full.md` 由收尾票写。

## System Flows

脚部规则的命中链路与 New Session 的分支判定：

```mermaid
graph TB
    A[插件启用且 html 带 armed 类名] --> B{展开态}
    B -->|折叠态 命中 collapsed 祖先| C[规则不生效 上游折叠形态]
    B -->|展开态| D{footerActions 是否有直接子元素 data-slot sidebar.footer.action}
    D -->|是| E[纵向逐排 + 保留迁移前行距]
    D -->|否| F[规则不生效 无报错]
    G[New Session 规则] --> H{验证记录结论}
    H -->|日后证实槽内占用者全部同形 需求 2.2 触发| I[迁移支 改用槽锚点系 需再走一次设计复核]
    H -->|结论未证实或存在异形占用者 已裁决走此支| J[保留现选择器 登记为未迁移]
```

**关键决策**：脚部规则只判断「容器是否直接含该槽锚点」，不再判断容器类名，因此上游改 `footArea` / `footerActions` 不会失效；而折叠态排除仍依赖 `collapsed` 类名，这一依赖本次刻意保留并登记（把失效面从 2 个类名收敛到 1 个）。New Session 侧不做自动判定：结论未成立即走保留支。

## Requirements Traceability

| 需求 | 概要 | 组件 | 契约 | 流程 / 验证 |
| --- | --- | --- | --- | --- |
| 1.1 | 展开态槽内容器逐排纵向排列、行距不变 | C1 | 选择器 S1 | 文本断言 + 等价探针 + 实机目视 |
| 1.2 | 以槽锚点为定位依据，不以页脚类名为前提 | C1 | 选择器 S1 | 文本断言「不含 footArea / footerActions」 |
| 1.3 | 宿主未渲染槽锚点时规则不生效且不报错 | C1 | 选择器 S1 | 反例探针（无锚点容器不命中） |
| 1.4 | 折叠态保持上游形态 | C1 | 选择器 S1 的 `:not()` 段 | 文本断言 + 实机目视（脚部折叠态探针随旧断言退役） |
| 1.5 | 同名按钮排容器（提问框）不被命中 | C1 | 选择器 S1 | 提问框形态反例探针 |
| 1.6 | 不改变脚部设置区位置与间距 | C1 | 声明不变 + 选择器只命中按钮排容器 | 设计复核（settingsArea 是兄弟节点） |
| 1.7 | 关闭态回到上游值、零残留 | C2 | `.armed` 作用域 | 既有开关接线用例 |
| 2.1 | 留下可逐项对照的占用者验证记录 | C5 | 验证记录格式 | 记录文件存在且含占用者/形态/结论 |
| 2.2 | 结论为全部同形时才可迁移；本次结论未证实故不触发（已裁决走保留支） | C5 | 结论判据 | 记录写明触发条件是否成立 + 样式表与结论一致 |
| 2.3 | 存在异形占用者则保留现选择器 | C1, C5 | 选择器 S2（保留） | 文本断言仍含 S2 |
| 2.4 | 保留时只命中展开态按钮本身 | C1 | 选择器 S2 | 既有探针（label span 不命中） |
| 2.5 | 占用者集合变化后重新验证 | C5 | 复核触发条件 | 记录中的触发条件条目 |
| 2.6 | 槽锚点未渲染时保留且不报错 | C1 | 选择器 S2 | 无需新探针（不依赖锚点） |
| 2.7 | 样式表与验证记录选择一致 | C1, C5 | 一致性判据 | 评审对照 |
| 3.1 | logo 行保留现选择器 | C1 | 选择器 S3（不变） | 文本断言 |
| 3.2 | 失效登记面为 logo 行单独成条 | C3 | 登记条目格式 | 条目存在且含依赖/后果/识别方式 |
| 3.3 | 上游改名时不抛错、不阻断装载 | C2 | 静态表 + 无运行期探测 | 设计复核（无 throw 路径） |
| 3.4 | 折叠态不生效 | C1 | 选择器 S3 的 `:not()` 段 | 既有折叠态探针 |
| 3.5 | 失效登记面按项分条、不合并概括 | C3 | 登记条目粒度 | 条目数 ≥ 5 且逐项有失效后果 |
| 4.1 | 现状描述与实际选择器集合一致 | C4 | 选择器表 | 逐行对照样式表 |
| 4.2 | 未迁移项在现状描述中标为未迁移 | C4 | 标注约定 | 表格字段核对 |
| 4.3 | 已迁移项不再把旧类名列为现行依赖 | C3, C4 | 一致性判据 | 全文检索 `footArea` 只出现在历史/背景语境 |
| 4.4 | 两份文档对同一项说法一致 | C3, C4 | 一致性判据 | 逐项交叉核对 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 样式规则集 | 客户端样式 | 三条规则的选择器与声明 | 1.1–1.6, 2.3, 2.4, 2.6, 3.1, 3.4 | 宿主槽锚点（P0）、上游类名（P0） | 选择器集合 S1/S2/S3 |
| C2 激活作用域 | 客户端装配 | `.armed` 开关与整表失效 | 1.7, 3.3 | 无 | 类名契约 |
| C3 失效登记面 | 文档 | 每项失效后果与识别方式 | 3.2, 3.5, 4.3, 4.4 | C1 的选择器集合 | 条目格式 |
| C4 选择器现状描述 | 文档 | 现行选择器与迁移状态 | 4.1, 4.2, 4.4 | C1 | 表格字段 |
| C5 占用者验证记录 | 规格产物 | B-14 的取证与结论 | 2.1, 2.2, 2.5, 2.7 | C1 | 记录格式 |

### 客户端样式

#### C1 样式规则集

| 字段 | 细节 |
| --- | --- |
| Intent | 以最少的选择器依赖命中三处上游 DOM，并保持开关可整表失效 |
| Requirements | 1.1–1.6, 2.3, 2.4, 2.6, 3.1, 3.4 |

**Responsibilities & Constraints**
- 三条规则各一个选择器，全部带 `.armed` 前缀；不得引入 `!important` 或硬编码 hash。
- 脚部规则只命中「直接含 `sidebar.footer.action` 槽锚点的容器」；不得命中提问框的按钮排容器。
- 折叠态排除统一用 `:not([class*='collapsed'] *)`；该依赖是本 spec 明确保留的已知失效面。

**Dependencies**
- 入向：宿主 DOM 的 `data-slot` 锚点（P0）；上游局部类名 `logoRow` / `newSession` / `collapsed`（P0）。
- 出向：无。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ] —— 本组件不产出上述契约；其契约是**选择器集合**：

| 记号 | 选择器 | 迁移状态 | 特异度 |
| --- | --- | --- | --- |
| S1 | `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)` | 已迁移（本 spec 新增形态） | (0,3,0) |
| S2 | `.armed button[class*='newSession']:not([class*='collapsed'] *)` | 未迁移（`B-14` 保留支基线） | (0,3,0) |
| S3 | `.armed [class*='logoRow']:not([class*='collapsed'] *)` | 未迁移（无可替锚点） | (0,3,0) |

- 前置条件：宿主存在侧边栏 DOM 且 `html` 带激活类名。
- 后置条件：命中元素的声明与迁移前一致；未命中的情况不抛错、不写日志。
- 不变量：关闭态摘掉激活类名后三条规则全部失效；规则条数恒为 3、声明条数恒为 5。

**Implementation Notes**
- 集成：S1 命中的元素与旧选择器相同（`footerActions` 容器），因为槽锚点是它的直接子元素且为 `display:contents`，其条目参与该容器的 flex 排布。
- 校验：S1 无法在 jsdom 中原样解析，验证靠文本断言 + 等价探针 + 实机目视（见 Testing Strategy）。
- 风险：S1 特异度比旧规则低一级（(0,4,0) → (0,3,0)），仍高于上游 `.footerActions{display:flex}` 与 `.collapsed .footerActions`，因此不改变胜负；该数字必须同步进现状描述。

#### C2 激活作用域

| 字段 | 细节 |
| --- | --- |
| Intent | 用一个挂在 `<html>` 的局部类名承载总开关 |
| Requirements | 1.7, 3.3 |

**Responsibilities & Constraints**：`styles.ts` 不改；关闭态必须让三条规则整体失效（不是「带开关的裸规则」）。

**Dependencies**：无出向依赖。

**Contracts**：State [x]（激活类名存在/不存在两种状态）。

**Implementation Notes**：集成——`installUiPlusStyles` 作用于 apply 期，`setUiPlusStylesEnabled` 由设置卡调用；校验——既有开关接线用例不变；风险——无新风险。

### 文档面

#### C3 失效登记面

| 字段 | 细节 |
| --- | --- |
| Intent | 逐项记录「依赖哪个非公开契约、坏了什么表现、怎么发现」 |
| Requirements | 3.2, 3.5, 4.3, 4.4 |

**Responsibilities & Constraints**：范围是整份 `docs/limits/ui-plus.md`——「依赖的非公开契约」节一行一项、一行一个依赖点，每行必须含三项（依赖的非公开契约、失效后果、识别方式），禁止把多项压成一条概括（如现状「四个局部类名」合并写法）；同文件「已知功能缺口」节只做一处过时表述的就地改正（取值来源文件应由样式表承担）。脚部项改写为槽锚点失效面；New Session 项标注「未迁移」，不得写成已迁移；不得引入宿主落位类子句（同批另一 spec 以该措辞的份数与处数为判据）。

**Contracts**：无代码契约；条目格式为本组件的契约。

**Implementation Notes**：集成——定位在 `docs/limits/ui-plus.md`，两节各归其职；校验——按需求 3.5 数条目并逐条检查三要素，另核对同文件无新增落位子句；风险——条目膨胀，故不合并但可按「样式定位」与「配置/表单面」两类分组。

#### C4 选择器现状描述

| 字段 | 细节 |
| --- | --- |
| Intent | 让维护者不读源码即可知道现在用什么选择器、哪几项仍依赖局部类名 |
| Requirements | 4.1, 4.2, 4.4 |

**Responsibilities & Constraints**：§1 表格逐行对齐 C1 的选择器集合；未迁移项必须显式标注；不得重复抄录失效后果（那是 C3 的职责，只引用）。

**Contracts**：表格字段固定为「目标 / 选择器 / 迁移状态 / 声明」。

**Implementation Notes**：集成——`docs/projects/internal-contracts/ui-plus.md` §1；校验——逐行与样式表比对；风险——文档随样式漂移，故把「新增第 4 条规则」写进 Revalidation Triggers。

### 规格产物

#### C5 占用者验证记录

| 字段 | 细节 |
| --- | --- |
| Intent | 让 `B-14` 的「验证 → 分支」可回溯，避免无差别替换 |
| Requirements | 2.1, 2.2, 2.5, 2.7 |

**Responsibilities & Constraints**
- 落点：`.kiro/specs/20261231-ui-plus-selector-migration/task-back/verify-b14-slot-occupants.md`，随实现任务提交。
- 必含：取证方式、槽内占用者清单与各自形态、结论（迁移 / 保留）、不可实测时的原因与后续复核触发条件。
- 结论为「保留」时，记录必须写明该项在 C3/C4 中标注为未迁移。
- 触发条件判据：需求 2.2 的触发条件是「验证记录结论为全部同形」。本次取证只能证实「宿主只往槽里放一个按钮」与「本仓无包注册该槽 HOC」，不能证实用户 profile 中第三方 HOC 缺席，故结论记为**未证实**，2.2 不触发，选 S2 合规（已裁决）。若日后证实槽内全部同形，2.2 触发，须改为槽锚点系选择器、同步 C3/C4，并回到设计复核选择器形态。

**Contracts**：记录格式（上列四段）。

**Implementation Notes**
- 集成：实现期把结论同时落到 C1（选 S1 系还是 S2）与 C3/C4 的标注。
- 校验：任务评审核对「记录结论 == 样式表实际选择器」。
- 风险：取证依赖 `app.asar` 单版本快照与仓内注册面扫描，属间接证据；因此记录里必须区分「已证实」（宿主 JSX 事实、仓内无 HOC 注册）与「未证实」（用户 profile 的第三方 HOC），不得把未证实写成已证实。

## Error Handling

本 spec 无运行期错误分支：三条规则是静态 CSS，命中失败即**静默失效**（不抛错、不打日志、页面回到上游形态）。这与既有契约一致，也不引入新的可观测性需求。

设计上的「错误处理」只体现在文档与记录侧：

- 无法验证（`B-14` 不可实测）→ 落保守分支并在记录中标注未证实项，不假设、不猜测。
- 上游锚点或类名变化 → 登记面已写明后果与识别方式，由人工按登记面核对。

## Testing Strategy

- **文本级断言（`styles.spec.ts`，必跑）**：① 样式表含 S1 完整字符串；② 样式表**不再含** `footArea` 与 `[class*='footerActions']`；③ 仍含 S2、S3 完整字符串；④ `.armed ` 前缀恰 3 处；⑤ 无 `!important`、无硬编码 hash；⑥ 声明文本仍为既有五条。
- **旧脚部断言的退役**：现状测试文件里脚部选择器常量与两条以它为被测对象的探针（脚部槽命中、提问框反例）必须一并处置——命中探针改写为等价形态（按下方等价探针），提问框反例保留但其被测对象换成等价形态；不得留下指向样式表已不存在选择器的常量或断言，否则该断言会恒绿、自证一份不存在的契约。
- **结构探针（jsdom）**：logo 行展开/折叠与 New Session 命中按钮不命中文案两条探针保持现状；脚部新增两条——等价探针与反例探针：等价探针构造「容器直接含槽锚点」的 DOM，先用 jsdom 可解析的 `div:has([data-slot='sidebar.footer.action'])` 命中容器，再用 `container.firstElementChild.getAttribute('data-slot')` 断言锚点是**直接子元素**（补上 `>` 语义，避免锚点被再包一层时探针仍通过、规则却失效）；反例探针构造「同名按钮排容器但不含槽锚点」（提问框形态），断言不命中。探针支持探测拆成两个布尔：logo 行与 New Session 共用一个、脚部等价形态单独一个，避免把无法解析的 `:has(> [属性])` 并进前者而让既有探针整体跳过。
- **手工复核（不写成自动用例，结论落盘）**：① 安装进宿主后目视一次展开态侧边栏（三条修正生效、提问框按钮排仍横向、设置区位置不变），逐项结论写 `task-back/verify-manual.md`，未做项记「未做 / 待人工」而非收尾票的三值结论词；② 有宿主可测时执行 `B-14` 占用者验证并回填 `task-back/verify-b14-slot-occupants.md`；③ 文档交叉核对结论写 `task-back/verify-cross-doc.md`。
- **门禁**：`pnpm -C packages/dsh-ui-plus test`、`pnpm -C packages/dsh-ui-plus typecheck`、提交前 `pnpm check:all`（本轮不实施）。依赖安装与基线读数单独作为首个任务，每个 worktree 内各自安装（worktree 之间不共享 `node_modules`）；全量门禁若因他 spec 并行中间态而红，按「非本 feature 引入」归因，不扩面修他人文件。

## Migration Strategy

单步迁移，无阶段拆分与回滚窗口：一条 CSS 规则替换选择器 + 一次测试同步 + 两份文档改写，`C2` 与开关行为不变。若实机目视发现脚部排布异常，回滚方式是把选择器换回 `[class*='footArea']… > [class*='footerActions']`（一次提交内可逆）。

## Decisions & Residual Risks

1. **`B-14` 已裁决为方案 A（保留现选择器）**：S2 不动，验证记录结论记为「未证实」，需求 2.2 的触发条件不成立，该项在登记面与现状描述中标注为未迁移。裁决理由：`hoc` 槽的包裹层使「锚点 + 直接子元素」不可达，「锚点 + 后代 button」会把按钮样式外溢到日后任何插件注入的按钮，且 CSS 层无法守卫「槽内仅一个按钮」。被否决的备选：改用 `[data-slot='sidebar.session.action'] button`（去掉类名依赖但新增外溢误伤面）；锚点 + 类名双限定（双依赖，失效面不减反增）；等待宿主按钮级稳定锚点（已记入 Revalidation Triggers，属日后选项而非本次方案）。
2. **验证强度已定为「文本断言 + 等价探针 + 实机目视一次」**：S1 无法被 jsdom 原样解析，故不引入真实浏览器依赖；若日后要求样式计算级证据，需另开 spec 引入浏览器自动化。
3. **文档侧就地修正已纳入范围**：`docs/limits/ui-plus.md` 中「取值硬编码在 `styles.ts`」的过时表述就地改为 `ui-plus.module.css`，不保留旧表述。
4. **残余风险**：`collapsed` 类名仍是三条规则的共同依赖，上游改折叠态判定方式时三条同时静默失效（已登记，本次不消除）；`app.asar` 取证是单版本快照，宿主升级后槽结构可能变化（已列入 Revalidation Triggers）。
