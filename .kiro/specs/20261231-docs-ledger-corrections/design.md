# 设计文档

## Overview

**Purpose**：把熵减计划「非规则 01」的 6 个文档与台账项落成一次可逐句复核的文档纠偏，让 limits、配置槽契约与台账口径重新对齐宿主 0.4.0 的现状、当前实现与已发生的实测。

**Users**：查阅 `docs/limits/**` 判断「本包有什么限制」的贡献者与使用者；按台账派单的维护者；引用配置槽契约实现新配置卡的开发者。

**Impact**：改写 8 份既有 Markdown 的特定句子与结论，不新增、不删除文件（`.kiro/specs/20261231-docs-ledger-corrections/**` 本身除外），不改任何代码、标准条款、判据脚本或插件行为。

### Goals

- 六份配置槽文档的落位表述收敛到唯一措辞，`grep` 旧句归零。
- `prompt-hub`、`open-in-editor` 两处事实与宿主 0.4.0 一致；两份 MCP limits 补齐 Connectors 覆盖面与 figma 放行定性。
- Figma 两级详情页的旧台账条目统一改判为「已被 `20261211-config-page-basics` 撤回」，不再被读作待落差距。
- `docs/limits` 两处落后描述按现态回填（黄档已取、额度条无 `max-width` 护栏）。
- 全部改动可由 `grep` 与 `pnpm check:docs` / `pnpm check:all` 复核，不新增规则、不写负例。

### Non-Goals

- 不统一「契约文档权威 vs limits 各自复述」的结构问题（见 `docs/projects/配置页整包配置槽契约.md` §1「其余文档不得复述本文」）——本 spec 只让复述的落位一致，不改复述关系。
- 不改写 `docs/standards/**` 条款、`.repo-lint.yaml` 判据、`scripts/**`、`docs/projects/internal-contracts/**` 与插件实现/测试。
- 不改写其它 `docs/todo/**` 历史盘点与 `.kiro/specs/**/task-back/**` 回执中的既有表述。台账面只认领：`20261126` §6 SC-01 与 §7 八行、`20261205` `:141` 与 `:219-220` 与 `:240`、`20261206` A-01 与 B-01、`20261231-todo项状态汇总.md` 的 N-12 与 N-13 两行。
- 不代替 `E-01` 绿档真机读数、`E-04` 列宽实测等验证挂账；文档只登记「已取/未取」。
- 不新增门的自动化判据来守护文档口径。

## Boundary Commitments

### This Spec Owns

- 下列 **12 份**既有文档的**指定句子与指定条目**的改写、撤回与回填，以及随之成立的措辞一致性（表内 22 行按文件去重 = 12 个被改文件）。
- `docs/todo/20261231-todo项状态汇总.md` 的**单写者**身份：本 spec 只回填 N-12 / N-13 两行；N-01、N-14、N-16 等其它 spec 的状态由主控在对应 spec 收口后统一回填。
- 跨 spec 的文件面归属判据：`docs/limits/ui-plus.md` 属非规则 07（`20261231-ui-plus-selector-migration`），`docs/limits/plugin-shared.md` 属非规则 02，两者均不在本 spec 的落位计数与判定集合内。
- 「落位唯一措辞」这一事实在本仓文档中的表达：`包详情页 Settings 页签、Components 之前`。
- 「两级详情页已被 `20261211-config-page-basics` 撤回」这一结论在台账层的表达，含三要素句式（撤回、现行口径、须另立 spec）。
- 每处改动的 `grep` 可判定判据（改前命中、改后归零/命中），登记于本设计的验证判据表。

### Out of Boundary

- 标准条款与判据载体：`docs/standards/**`、`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`。
- 实现契约：`docs/projects/internal-contracts/**`（描述卡面与字段，不复述落位）。
- 插件代码、测试、`cordis.patch.yml` 与任何运行时行为。
- 其它 spec 的 `requirements.md` / `design.md` / `tasks.md` / `task-back/**`；`20261203-config-migration-mid/ui-design.md` 只改 `:17-19` 三行的锚点与状态标注，其余内容不动。
- 配置槽契约与 limits 之间的「复述 vs 链接」结构调整（Non-Goal 第一条）。
- 已撤回条目所在盘点文档的**其余条目**（同一文件其它编号项的现状与建议）。

### Allowed Dependencies

- 事实真源：`docs/todo/20261230-0.4.0-限制升级调查.md`（落位、overlay 槽、菜单 id、Connectors 覆盖面）、`.kiro/specs/20261211-config-page-basics/design.md`（撤回二级页）、`docs/todo/20261208-E组挂账.md`（黄档读数）、`packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css`（额度条宽度）。
- 仓内门禁：`scripts/check/r-docs/index.mjs` 与 `scripts/check-all/`；不改其判据。
- 模板与规则：`.kiro/settings/rules/*.md`、`.kiro/settings/templates/specs/*.md`（只读）。
- 不得依赖：仓外稿项目内容（不可读，已由 D8 裁决绕开）、插件运行期读数、任何未落盘的会话结论。

### Revalidation Triggers

- 宿主落位再次变化（Settings 页签改名、Components 区块重排）→ 需求 1 的措辞与六份文档需重新核对。
- `20261211-config-page-basics` 的撤回结论被后续 spec 反转 → 需求 5 的三要素句式失效。
- 官方 Connectors 页开始列出运行时 `mcpManager.register()` 服务器或加入工具白名单 → 需求 4 的 Connectors 事实失效。
- Figma 绿档读数补做 → 需求 6 的「待取绿档」需改为已取。
- 若后续能从稿项目证实现行一级节锚点 → D8 的「失效标注」可升级为「改指真实节点」，需求 5.4 的出口随之切换。

## Architecture

### Existing Architecture Analysis

- 本仓文档分层：条款（`docs/standards/**`，可判）→ 契约/承载（`docs/projects/**`，记事实）→ limits（`docs/limits/**`，记限制与不修理由）→ 台账（`docs/todo/**`，记盘点与结论）。
- 既有约束：契约文档 §1 声明「其余文档不得复述本文，只链接本文」，但 5 份 limits 事实上各自复述落位句——本 spec 认这一现状，只统一措辞，不动复述关系。
- 既有约束：文档改动无内容级机械判据。`R-DOCS-LINK-TARGET` 覆盖 `**/*.md` 但排除 `.kiro/**`，且带锚点链接只判锚点前路径 → 悬挂锚点无门禁可见性，只能人工 `grep`。
- 既有模式：台账条目改判时保留「结论（日期）」行内就地改写（如 `20261206-补漏清单.md:228` 的「结论（2026-12-08）：已落」），本设计沿用该形态，日期写 `2026-12-31`。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Truth[事实真源 docs/todo 调查与 20261211 design] --> Contract[配置槽契约 唯一落位句]
    Truth --> Limits[五份 limits 复述同一句]
    Truth --> Ledger[三份台账 撤回结论]
    Contract --> Reader[读者 一次读到一种口径]
    Limits --> Reader
    Ledger --> Reader
    Gate[check docs 与 check all] --> Limits
    Gate --> Ledger
```

- 关键决策：事实只从真源单向流向文档，文档之间不互相引用（避免新增悬挂面）。
- 关键决策：门禁只做回归（改后仍绿），不承担口径正确性判定；正确性由本设计的 `grep` 判据承担。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 文档 | Markdown（仓内既有） | 全部交付物载体 | 不引入新格式 |
| 门禁 | `scripts/check/**`（既有 9 项） | 回归：改动后仍绿 | 不改判据 |
| 检索判据 | `grep -n` / `rg` | 每条需求的判定手段 | 判据写进 Testing Strategy |

## File Structure Plan

### Modified Files

不新增文件。**改动面定义**：下表 22 行按文件去重为 **12 个被改文件**（表中出现的 `.kiro/specs/20261211-config-page-basics/design.md` 是替代真源指针，不是被改文件）；`.kiro/specs/20261231-docs-ledger-corrections/**`（`tasks.md`、`task-back/**`）是本 spec 自身产物，不计入改动面，越界判据须先剔除该前缀再比对。

| 单元 | 文件 | 改动位置 | 改写内容 | 契约 | 需求 |
| --- | --- | --- | --- | --- | --- |
| U1 | `docs/limits/cost-panel.md` | `:135` | 落位句改「Settings 页签、Components 之前」 | C1 | 1.1–1.4 |
| U9 | `docs/limits/cost-panel.md` | `:131-133` | 宽度口径改为 `width: 100%` 跟随槽位、无 `max-width` 护栏 | C8 | 6.3, 6.4 |
| U1 | `docs/limits/open-in-editor.md` | `:12`、`:77` | 2 处落位句改 C1 | C1 | 1.1, 1.2 |
| U3 | `docs/limits/open-in-editor.md` | `:30` | 宿主菜单项改 `workspace.edit`，补图标键括注 | C3 | 3.1, 3.2 |
| U1 | `docs/limits/git-worktree.md` | `:20` | 落位句改 C1 | C1 | 1.1 |
| U1 | `docs/limits/open-design-mcp.md` | `:34`、`:43` | 2 处落位句改 C1 | C1 | 1.1, 1.2 |
| U4 | `docs/limits/open-design-mcp.md` | `:39` 起的 `## 共存与冲突结论` | 新增一条 Connectors 口径 | C4 | 4.1, 4.2 |
| U1 | `docs/limits/figma-mcp.md` | `:130` | 落位句改 C1 | C1 | 1.1 |
| U4 | `docs/limits/figma-mcp.md` | `:126` 起的 `## 共存与冲突结论` | 新增一条 Connectors 口径 | C4 | 4.1, 4.2 |
| U5 | `docs/limits/figma-mcp.md` | `:115` | 写能力条就地补「主动取舍」定性 | C5 | 4.3 |
| U8 | `docs/limits/figma-mcp.md` | `:120-121` | 状态判据句改为黄档已取、绿档待取 | C7 | 6.1, 6.2 |
| U2 | `docs/limits/prompt-hub.md` | `:57` | overlay 槽唯一性说法改为与 slash 菜单共存 | C2 | 2.1–2.3 |
| U1 | `docs/projects/配置页整包配置槽契约.md` | `:10` | 落位句改 C1（权威载体） | C1 | 1.1, 1.3 |
| U6 | `docs/todo/20261126-配置聚合待迁移.md` | `:198`（§6 SC-01） | 改判为撤回结论（三要素） | C6 | 5.1–5.3 |
| U6, U7a | `docs/todo/20261126-配置聚合待迁移.md` | `:222` 起 §7 的 8 行 | 各行的 `#组件详情页` 锚点改 C9；条目结论补撤回三要素 | C6, C9 | 5.1–5.5 |
| U6 | `docs/todo/20261205-现状四问盘点.md` | `:141`（§3.1 缺口条） | 同一条目按 C6 改判为已撤回 | C6 | 5.1, 5.2, 5.3 |
| U6 | `docs/todo/20261205-现状四问盘点.md` | `:219-220`（P0 段） | 改判为撤回结论（三要素） | C6 | 5.1–5.3 |
| U6, U7a | `docs/todo/20261205-现状四问盘点.md` | `:240`（§5 第 3 条） | 「要么开 spec 接 DECISION」改判为已撤回、须另立 spec | C6 | 5.1–5.3 |
| U6 | `docs/todo/20261206-补漏清单.md` | `:77` 起 A-01 | 标题与「应然」段改判为撤回结论（三要素） | C6 | 5.1–5.3 |
| U6, U7a | `docs/todo/20261206-补漏清单.md` | `:223`、`:228`（B-01） | 结论改判为「锚点已失效，撤回真源为 20261211」 | C6, C9 | 5.1–5.5 |
| U6, U8 | `docs/todo/20261231-todo项状态汇总.md` | `:44`（N-12）、`:45`（N-13） | 两行按纠偏后的实际状态回填，不再写成待纠偏；其它编号行（N-01、N-14、N-16 等）留给对应 spec 收口后由主控统一回填 | C6, C7, C8 | 5.1, 5.2, 6.1, 6.3, 7.1 |
| U7b | `.kiro/specs/20261203-config-migration-mid/ui-design.md` | `:17-19` | 只改「稿子节点」列文本：改为稿文件名 + C9 失效标注并指向 `20261211-config-page-basics/design.md`；不加列、不改表头 | C9 | 5.4, 5.5 |

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口/契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 六份文档只说一种落位 | U1 落位改写 | C1 | — |
| 1.2 | 多处复述同改 | U1 | C1 | — |
| 1.3 | 旧表述归零 | U1 | C1 | — |
| 1.4 | 其它事实保持原样 | U1 | C1 | — |
| 2.1 | overlay 槽写明 slash 菜单 order 0 | U2 | C2 | — |
| 2.2 | 唯一性说法归零 | U2 | C2 | — |
| 2.3 | order 12 与不重叠结论保留 | U2 | C2 | — |
| 3.1 | 宿主菜单 id 为 `workspace.edit` | U3 | C3 | — |
| 3.2 | 图标键仍 `workspace.rename` | U3 | C3 | — |
| 4.1 | 两份文档写明 Connectors 只列 profile 配置行 | U4 | C4 | — |
| 4.2 | 写明不列运行时注册、无白名单 | U4 | C4 | — |
| 4.3 | figma 写明主动取舍 | U5 | C5 | — |
| 4.4 | 不新增 `plugins.bundle.settings` 表述 | U4 | C4 | — |
| 4.5 | `open-design-mcp` 版本归属保持原样 | U4 | C4 | — |
| 5.1 | 三条台账统一标注已撤回 | U6 | C6 | — |
| 5.2 | 不再读作待落/未实现/未复核 | U6 | C6 | — |
| 5.3 | 保留「须另立 spec」说明 | U6 | C6 | — |
| 5.4 | 锚点指向真实节点或标注失效 | U7a, U7b | C9 | — |
| 5.5 | 不残留指向不存在节点的锚点 | U7a, U7b | C9 | — |
| 6.1 | figma 写明黄档已取、绿档待取 | U8 | C7 | — |
| 6.2 | 「待 E-04 黄档」归零 | U8 | C7 | — |
| 6.3 | cost-panel 按 `width: 100%` 登记 | U9 | C8 | — |
| 6.4 | 两处不修理由保留 | U8, U9 | C7, C8 | — |
| 7.1 | 跨文档口径一致 | U1–U9 | C1–C9 | — |
| 7.2 | 不越界改标准/判据/实现/测试 | 全部 | 文件面约束 | — |
| 7.3 | 保留原「不修理由」形态 | U8, U9 | C7, C8 | — |

## Components and Interfaces

### 统一句式契约

| 契约 | 句式（逐字采用，仅可插入上下文必要的连接成分） | 承载 |
| --- | --- | --- |
| C1 | `由宿主渲染在包详情页 Settings 页签、Components 之前` | 6 份文档 8 处 |
| C2 | `宿主 slash 菜单常驻同槽 order 0，本包浮层与它同槽共存`（同段保留 order 12 与不重叠结论） | `prompt-hub.md:57` |
| C3 | `位于宿主 workspace.edit 100 / workspace.delete 300 之后（该菜单项图标键仍为 workspace.rename）` | `open-in-editor.md:30` |
| C4 | `官方 Connectors 页只列出 profile 中模块为 @deepseek-ai/dsh-mcp-manager/server 的配置行，不列运行时 mcpManager.register() 注册的服务器，也不提供工具白名单过滤` | 两份 MCP limits 的共存节 |
| C5 | `这是主动取舍：tools/pre-execute 只保留委托、不拦截本包工具，写操作一律放行` | `figma-mcp.md:115` |
| C6 | 三要素：`已被 20261211-config-page-basics 撤回` + `现行口径是一级整包卡 registerBundleConfigPage 加卡内 enabled 字段` + `后续如要再做两级页须另立 spec` | 三份台账 |
| C7 | `「桥已起但插件未连」黄档已于 2026-12-08 实测取到；「已连接」绿档待 E-01 一次真机读数` | `figma-mcp.md:120-121` |
| C8 | `额度条卡按 width: 100% 跟随槽位，无 max-width 护栏` | `cost-panel.md:131-133` |
| C9 | `该锚点已失效：原二级页由 20261211-config-page-basics 撤回`（保留稿文件名，去掉不存在的节锚点），并同处给出替代真源 `.kiro/specs/20261211-config-page-basics/design.md` | 锚点处 |

### 文档层

#### U1 落位改写

| 字段 | 细节 |
| --- | --- |
| Intent | 六份文档 8 处落位句统一为 C1 |
| Requirements | 1.1, 1.2, 1.3, 1.4 |
| 职责 | 逐处替换落位子句；不动同句其它成分 |
| 判据 | 在六份文件内 `grep -c '描述与行列表之间\|简介与行列表之间'` 每份为 0（`docs/todo/**` 与 `*/task-back/**` 的既有表述不在判定面）；六份文件内 `grep -c 'Settings 页签、Components 之前'` 合计 = 8 |

**责任与约束**：只替换落位子句，保留槽 key、命名空间、卡序、不自绘卡头等既有事实；契约文档 §1 改写后仍是唯一权威表述，但不新增「其余文档须链接本文」的执行动作。

#### U2 overlay 槽共存事实

| 字段 | 细节 |
| --- | --- |
| Intent | `prompt-hub.md:57` 的尾句改为 C2 |
| Requirements | 2.1, 2.2, 2.3 |
| 判据 | `grep -c '该槽只有本包一个条目'` = 0；`grep -c 'order 0'` ≥ 1；`grep -c 'order 12'` ≥ 1 |

#### U3 宿主菜单项 id

| 字段 | 细节 |
| --- | --- |
| Intent | `open-in-editor.md:30` 改 C3 |
| Requirements | 3.1, 3.2 |
| 判据 | `grep -c 'workspace.rename'` = 1（仅图标键括注）；`grep -c 'workspace.edit'` ≥ 1 |

#### U4/U5 两份 MCP limits 补事实

| 字段 | 细节 |
| --- | --- |
| Intent | 两份文档 `## 共存与冲突结论` 各加一条 C4；figma `:115` 补 C5 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5 |
| 判据 | 两份各 `grep -c 'dsh-mcp-manager/server'` = 1；figma `grep -c '主动取舍'` ≥ 1；两份 `grep -c 'plugins.bundle.settings'` = 0；`open-design-mcp.md` 的 `都由该基线提供` 保持 1 处（改前实测 1） |

**约束**：新增条目不重复 figma 已有的「不设审批」后果句；不新增跨包链接。

#### U6 台账撤回改判

| 字段 | 细节 |
| --- | --- |
| Intent | 三份台账的 Figma 两级页条目改判为 C6 三要素 |
| Requirements | 5.1, 5.2, 5.3 |
| 判据 | 三份文档各 `grep -c '20261211-config-page-basics'` ≥ 条目数；`grep -c '须另立 spec'` ≥ 3；**限定在被改条目内**（`20261126` §6 SC-01、`20261206` A-01 等）`待落\|未实现\|未复核` 归零 |

#### U7a / U7b 锚点处理

| 字段 | 细节 |
| --- | --- |
| Intent | U7a 消除 `docs/todo/**` 内指向已撤回二级页的锚点；U7b 把 `.kiro/specs/20261203-config-migration-mid/ui-design.md` 的 3 处改为稿文件名 + C9 失效标注（D8 方案 A） |
| Requirements | 5.4, 5.5 |
| 判据 | U7a：`grep -rn '#组件详情页' docs/todo/` 为 0（裸模式同时覆盖 `xx.html#组件详情页`）；`20261205:220` 的复合锚点 `#包详情页 + 配置节` 亦归零。U7b：`.kiro/specs/20261203-config-migration-mid/ui-design.md` 内 `#组件详情页` 为 0，且三行各含 `20261211-config-page-basics/design.md` 指针。判定面排除本 spec 自身文档（`research.md`/`design.md` 引用该锚点属取证）与 `*/task-back/**` 回执 |

#### U8/U9 `docs/limits` 回填

| 字段 | 细节 |
| --- | --- |
| Intent | figma 状态条改 C7；cost-panel 宽度条改 C8 |
| Requirements | 6.1, 6.2, 6.3, 6.4 |
| 判据 | figma：`grep -c '未实测，待 S13'` 与 `grep -c 'E-04 黄档读数'` 均归零（改前各 1），并含 `2026-12-08` 与 `绿档`。cost-panel：`grep -c 'max-width:100%'` 归零（改前 1），并含 `width: 100%`。两处「不修的理由」计数不变 |

## Testing Strategy

文档类交付没有可执行单元，验证按「改前存在 → 改后归零/命中」成对判定。判据命令与期望写在 `tasks.md` 的验收字段，实施时照抄。

- **逐契约判据（13 项）**：C1–C9 各一条 `grep` 归零/命中判据（见各 U 组件「判据」行）；C1 拆成「旧句归零」与「新句 8 处」两条，C6 拆成「撤回真源」与「须另立 spec」两条。
- **锚点汇总判据（需求 5.5）**：`grep -rn '#组件详情页' docs/ .kiro/specs/` 后剔除整目录前缀 `.kiro/specs/20261231-docs-ledger-corrections/`（本 spec 的任务文本与取证引用）与 `.kiro/specs/**/task-back/**` 回执，剩余命中为空。模式取裸 `#组件详情页`，以同时覆盖 `xx.html#组件详情页` 与 `20261206:228`、汇总台账 N-12 行的裸写法。
- **一致性判据（需求 7.1）**：`grep -rn 'Settings 页签、Components 之前' docs/limits docs/projects/配置页整包配置槽契约.md` 命中恰为 8 处、分布在六份文件；判定集合**固定为这六份**——`docs/limits/ui-plus.md`（非规则 07）与 `docs/limits/plugin-shared.md`（非规则 02）若出现同一措辞，只登记为跨 spec 观测项，不改写、不计入本 spec 判据。
- **共享工作区判据**：各 spec 可能在各自独立 worktree 执行；`git diff` 与全量门禁读数一律按本 spec 文件面归属判定，他 spec 的改动不计入、也不阻断本 spec。
- **越界判据（需求 7.2）**：按**本任务提交的 diff** 核对，不按工作区全量比对（并行 spec 会同时改 `scripts/` 等面，全量比对必然假红）：`git diff --name-only <任务起点>..HEAD` 的文件集合 = 本任务在 File Structure Plan 内认领的文件；且该集合与 `docs/standards/**`、`scripts/**`、`packages/**`、`docs/projects/internal-contracts/**` 交集为空。
- **回归判据**：`node scripts/check/r-docs/index.mjs` 与 `pnpm check:all` 全绿（文档改动不改判据，期望保持 9/9）。
- **不做**：不新增规则、不写负例、不做 Markdown 渲染快照、不做文档间交叉引用一致性自动化。

## Open Questions / Risks

### D8 稿面锚点替代目标（已裁决：方案 A，2026-12-31）

- **背景**：`xx.html#组件详情页` 在仓内无可验证节点（稿项目不进仓、本会话不可读），而需求 5.4 允许「改指真实节点」或「标注已失效」两条出口。
- **考虑过的备选**：A 在 `.kiro/specs/20261203-config-migration-mid/ui-design.md:17-19` 就地标注失效并指向替代真源；B 只改台账、旧契约不动（需把需求 5.5 收窄为「台账层不残留」）；C 只读访问稿项目后改指真实节。
- **选定**：**A**。三行锚点改为稿文件名 + C9 失效标注（`该锚点已失效：原二级页由 20261211-config-page-basics 撤回`），同处给出替代真源 `.kiro/specs/20261211-config-page-basics/design.md`；只改「稿子节点」列，不加列、不改表头。
- **理由**：读者按旧契约点进去仍有去处；不必依赖仓外稿面即可闭环 5.4/5.5；B 会留下不满足需求 5.5 的文件面，C 当前环境不成立。
- **取舍**：改动一份已收口 spec 的 UI 契约（三行、只加失效语义，不改屏清单结构与覆盖矩阵）；若日后取到真实节锚点，可把失效标注升级为改指。

### 风险

- **新旧并存**：改写漏处。缓解：每份文档的 C1 判据按文件逐个核对，不只做全仓总数。
- **台账过度改写**：把同一文件其它条目一并改掉。缓解：文件面表按行号限定，越界即 `git diff` 可见。
- **改动旧 spec 契约**（已裁决接受的代价）：U7b 只加失效语义与替代指针，不动屏清单结构与覆盖矩阵；若评审要求连结构一起改，须回到需求阶段。
