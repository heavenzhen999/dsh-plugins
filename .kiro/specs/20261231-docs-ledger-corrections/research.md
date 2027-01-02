# 差距分析：文档与台账纠偏

- 规格：`20261231-docs-ledger-corrections`
- 分析日期：2026-12-31
- 输入：`.kiro/specs/20261231-docs-ledger-corrections/requirements.md`、`tmp/entropy-reduction/规格地图.md`、`tmp/entropy-reduction/内容项清单.md`、`docs/todo/20261230-0.4.0-限制升级调查.md`、`docs/todo/20261231-todo项状态汇总.md`、`docs/limits/*.md`、`docs/todo/20261126-配置聚合待迁移.md`、`docs/todo/20261205-现状四问盘点.md`、`docs/todo/20261206-补漏清单.md`、`docs/standards/08-配置页.md`、`scripts/check/r-docs/*.mjs`

## 1 分析摘要

- 本 spec 是**纯文档与台账面纠偏**，不新增代码、接口、依赖或界面。7 条需求的承载物全部是既有 Markdown 文件中的具体句子，没有待建模块。
- 六份配置槽文档的落位表述共 **8 处**仍写 0.4.0 之前的「包详情页描述与行列表之间」（含一处写作「简介与行列表之间」），与宿主 0.4.0 现状「Settings 页签、Components 之前」不符。
- 另外三处事实缺口各自独立：`prompt-hub.md:57` 的 overlay 槽唯一性说法、`open-in-editor.md:30` 的宿主菜单项 id、两份 MCP limits 缺 Connectors 覆盖面与 figma 放行定性。
- 台账面有两类问题：Figma 两级详情页条目仍被读作待落差距（`20261126` §6/§7、`20261205` P0、`20261206` A-01/B-01），以及 14 处指向已撤回二级页的稿面锚点（`xx.html#组件详情页`）。
- 主要风险不是可行性，而是**边界**：改动点全部落在历史台账与旧 spec 的契约正文上，容易顺手改写历史记录或越界改标准条款；锚点替代目标依赖仓外稿项目，无法在仓内证实。
- 建议采用**方案 A（就地改写）**：逐句改写原句，不追加并列段落、不新建纠偏清单文件。

## 2 需求-资产映射

| 需求 | 承载资产 | 现状 | 差距标签 |
| --- | --- | --- | --- |
| 1（`B-01`） | `docs/limits/{cost-panel,open-in-editor,git-worktree,open-design-mcp,figma-mcp}.md`、`docs/projects/配置页整包配置槽契约.md` | 8 处旧落位表述 | Missing（事实落后于宿主 0.4.0） |
| 2（`B-02`） | `docs/limits/prompt-hub.md:57` | 「该槽只有本包一个条目」 | Constraint（与宿主 slash 菜单同槽 order 0 冲突） |
| 3（`B-03`） | `docs/limits/open-in-editor.md:30` | 宿主菜单项写 `workspace.rename` | Missing（宿主 0.4.0 已改 `workspace.edit`） |
| 4（`B-04`） | `docs/limits/figma-mcp.md`、`docs/limits/open-design-mcp.md` | 均无 Connectors 覆盖面；figma 未给放行定性 | Missing |
| 5（`N-12`） | `docs/todo/20261126-配置聚合待迁移.md`、`20261205-现状四问盘点.md`、`20261206-补漏清单.md`；锚点另涉 `.kiro/specs/20261203-config-migration-mid/ui-design.md:17-19` | 条目仍读作待落；14 处 `#组件详情页` 锚点 | Constraint（真源已由 `20261211-config-page-basics` 反转） |
| 6（`N-13`） | `docs/limits/figma-mcp.md:120-121`、`docs/limits/cost-panel.md:131-133` | 黄档已取却记为待取；`max-width` 护栏不存在却被记 | Missing（描述落后于实现与实测） |
| 7 | 全部被改文档 | — | Unknown（无机械判据，需人工 grep 判） |

## 3 现状取证

### 3.1 `B-01` 落位表述（8 处 / 6 文件）

- `docs/limits/cost-panel.md:135`「由宿主渲染在该详情页的**简介与行列表之间**」。
- `docs/limits/open-in-editor.md:12`、`:77`「包详情页在**描述与行列表之间**」。
- `docs/limits/git-worktree.md:20`「渲染在包详情页**描述与行列表之间**」。
- `docs/limits/open-design-mcp.md:34`、`:43` 同形 2 处。
- `docs/limits/figma-mcp.md:130` 同形 1 处。
- `docs/projects/配置页整包配置槽契约.md:10`「渲染在**包详情页描述与行列表之间**」。该文是这条事实的权威载体（§1 并声明「其余文档不得复述本文，只链接本文」）。
- 真源：`docs/todo/20261230-0.4.0-限制升级调查.md:24`「包详情改 Settings｜Overview 两页签，`bundle.config` 落在 Settings 页签、Components 之前」。
- 检索口径：`grep -n '描述与行列表之间\|简介与行列表之间'` 在 `docs/`、`.kiro/specs/` 内另命中 `docs/todo/**` 与 `*/task-back/**` 回执——这些按当时事实留存，不入本次改动。

### 3.2 `B-02` `prompt-hub.md:57`

- 现句末：「浮层占 `conversation.input.overlay` 的 order 12，**该槽只有本包一个条目**。」
- 真源：同调查 `:27`「官方 slash 菜单常驻同槽 order 0」。同段前半句「独立 item order 12、与上游按钮不重叠」仍成立，须保留。

### 3.3 `B-03` `open-in-editor.md:30`

- 现句：「`order: 400`（位于宿主 `workspace.rename` 100 / `workspace.delete` 300 之后）」。全文件仅此一处出现 `workspace.rename`，`workspace.edit` 零命中。
- 真源：同调查 `:29`「`workspace.rename` 菜单项 id 改 `workspace.edit`（icon key 仍 `workspace.rename`）」。
- 代码面零命中（`grep -rn 'workspace.rename\|workspace.edit' packages/dsh-open-in-editor/src` 无结果），该 id 只是文档对宿主菜单序位的引用，改动不牵动实现。

### 3.4 `B-04` 两份 MCP limits

- `docs/limits/figma-mcp.md` 结构：`## 依赖的非公开契约`（含「审批 seam」`:26`）、`## 已知功能缺口（不修的理由）`（`:112` 起，「写能力是破坏性的且不设审批」`:115`）、`## 共存与冲突结论`（`:126`）。
- `docs/limits/open-design-mcp.md` 结构：`## 依赖的非公开契约`、`## 已知功能缺口`、`## 共存与冲突结论`（`:39`，其「与本仓其余插件无争用」条 `:43`）。
- 两份文档 `Connectors` 均零命中，缺「官方 Connectors 只列 profile 中 `@deepseek-ai/dsh-mcp-manager/server` 的配置行、不列运行时 `mcpManager.register()` 服务器、无工具白名单过滤」。
- figma 的放行定性缺「主动取舍」措辞（`:115` 只陈述「不设审批」的事实与后果）；真源：同调查 `:30`「figma 把写操作一律放行是其主动取舍（`tools/pre-execute` 只保留委托、不拦截非本包工具）」。
- 排除项已核实：`plugins.bundle.settings` 在两份文档零命中（不新增）；`open-design-mcp.md:20` 的版本归属表述实际措辞为「全仓统一值，下界即本仓唯一的宿主兼容基线……都由该基线提供」（兼容区间口径），不按「0.4.0 新增」改写；原文没有「由 0.4.0-rc.1 基线提供」这一字面，requirements 4.5 已按实际措辞校正。

### 3.5 `N-12` 两级详情页台账与锚点

- 真源：`.kiro/specs/20261211-config-page-basics/design.md` 撤行槽与二级组件页，改一级整包卡；现行实现为 `registerBundleConfigPage` + 卡内 `enabled`（`packages/dsh-figma-mcp/src/client/components/settings/register.ts`）。
- `docs/todo/20261126-配置聚合待迁移.md`：`§6` 的 SC-01 条目 `:198` 写「**未复核**……**待按新锚点复核**」；`§7` 的 8 行（`:222` 起，SC-01/02/03/04/06/07/08/09）各带 `xx.html#组件详情页`。
- `docs/todo/20261205-现状四问盘点.md`：§4.3 P0 段 `:219-220`「figma-mcp 两级页……设计定稿为两级……契约指向与稿面脱节」；§5 第 3 条 `:240`「要么开一份实现 spec 接 `DECISION-two-level`……同时修正 `config-migration-mid` 的 SC-01 指向」。
- `docs/todo/20261206-补漏清单.md`：A-01（`:77` 起，标题「已裁：改实现接 DECISION」，正文「应然 = 两级导航」）与 B-01（`:223`「两处一律改指 `01-figma-mcp.html#组件详情页`」、`:228`「13 处稿面锚点改指 `#组件详情页`」）。
- 锚点统计：`xx.html#组件详情页` 共 13 处（台账 §7 8 处 + `20261203` ui-design 3 处 + 补漏清单 2 处），另有台账 §6 `:198` 的一处无文件名叙述；`20261205:220` 还留着更早的 `#包详情页 + 配置节` 复合锚点。全仓 `grep` 得 18 处，其余 5 处是本 spec 自身 `research.md`/`design.md` 的取证引用，不计入改动面。
- 稿面不在仓内：`01-figma-mcp.html` 等稿子在 Open Design 项目（`docs/standards/09-设计稿.md`「稿子不进仓」），本会话文件沙箱不可读 → 无法证实现行稿面上哪一节可作替代锚点。

### 3.6 `N-13` 两处落后描述

- `docs/limits/figma-mcp.md:120-121` 跨行句：「「桥已起但插件未连」\n 未实测，待 S13（E-04 黄档读数）。」而黄档（`plugin-disconnected`）已于 2026-12-08 取到（`docs/todo/20261208-E组挂账.md:22`、`docs/todo/20261231-todo项状态汇总.md:45`），待取的是绿档「已连接」（`E-01`）。
- `docs/limits/cost-panel.md:131-133`：「宽度口径（设计 250 vs 槽位实宽 248，已加 `max-width:100%` 自家护栏）」。实测 `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:7` 为 `width: 100%`，`max-width` 在 `panels/` 下仅出现在 `instance-dialog.module.css:6`（弹窗，不是额度条）→ 额度条无该护栏。

### 3.7 判据面（决定测试与验证怎么写）

- `scripts/check/r-docs/r-docs-link-target.mjs`（`R-DOCS-LINK-TARGET`）：范围 `**/*.md`，但排除 `.kiro/**`；且**带锚点的链接只判锚点前路径**、站内锚点不判。→ 现有门禁**不会**发现 `#组件详情页` 悬挂锚点，需求 5.5 只能靠文本判据。
- 9 项门禁（`pnpm check:all`）中无 Markdown 内容语义校验；文档改动不会因落位措辞变化而变红，也不会因改对而变绿。
- 因此测试策略以**可复核的 grep 判据 + `pnpm check:docs` / `check:all` 回归绿**为主，不新增规则、不写负例。

## 4 实施方式选项

| 方案 | 做法 | 优势 | 风险 |
| --- | --- | --- | --- |
| A 就地改写（推荐） | 在每份文档的原句位置改写措辞或结论 | 符合仓内「同一事实不得新旧并存」惯例；文件面不增；读者不会读到两套口径 | 需要逐处定位，改错一处即产生新旧并存 |
| B 追加纠偏段落 | 每处保留原句，另加「2026-12-31 更正：……」 | 改动机械、不破坏原句 | 同一文件出现两套事实；与既有文档风格冲突 |
| C 新建纠偏清单文件 | 汇总一张「旧口径 → 新口径」对照表，原句不动 | 一次看全 | 事实仍错在原文；对照表成为第四处复述，叠加而非纠偏 |

- 工作量：**S**（约 8 份文档、20 余处句子改写，无代码）。
- 风险：**低**（无运行时面；唯一较高风险是锚点替代目标不可证实，见 §7）。

## 5 设计决策

### D1 落位统一措辞
- **背景**：6 份文档 8 处表述各异（「简介与行列表之间」「描述与行列表之间」）。
- **备选**：① 各自保住原句式只换位置词；② 统一为一句话。
- **选定**：统一为「渲染在包详情页 **Settings 页签、Components 之前**」；契约文档 §1 为权威载体，5 份 limits 用同一句。
- **理由**：同一事实只留一处措辞，后续 grep 可一次性核对全仓。
- **取舍**：句子略长于原句；不追求进一步压缩，避免「Settings 页签之前」这类歧义。

### D2 就地改写而非追加
- 见 §4 方案 A。**理由**：仓内文档惯例是就地改写；用户规则亦要求同一事实不得新旧并存。**取舍**：历史台账的「当时结论」会被覆盖为撤回结论，需在同一条内保留「已撤回」+「真源」+「须另立 spec」三要素，使读者仍能追溯。

### D3 Connectors 事实的落点
- **选定**：两份 MCP limits 各在 `## 共存与冲突结论` 新增一条，标题与句式一致；figma 侧同时说明「官方 Connectors 不列本包运行时注册的服务器」即本包读取面的必然结果。
- **理由**：该事实回答的是「官方界面里能不能看到本包」——属共存面，不属「依赖的非公开契约」（后者记的是被依赖的宿主内部形状）。
- **取舍**：两份文档各存一份同义表述；这是 L 明确要求的双写，靠同一句式对齐，不引入交叉链接（跨包 limits 互引会形成维护耦合）。

### D4 figma 写操作定性
- **选定**：在 `figma-mcp.md:115` 原条目内就地补定性——「这是**主动取舍**：`tools/pre-execute` 只保留委托、不拦截本包工具」，其后原「撤销手段只有 Figma 自身的 undo」等后果句保留。
- **理由**：只补定性、不新建条目，避免同一约束出现两条登记。

### D5 `workspace.edit` 与图标键并写
- **选定**：`open-in-editor.md:30` 改 id 为 `workspace.edit`，并在同处加括注「该菜单项图标键仍为 `workspace.rename`」。
- **理由**：需求 3.2 要求图标键表述保留；原文没有该句时括注是唯一可复核的承载位，也防止后续再把图标键一起改掉。
- **取舍**：新增一句原文没有的事实；该事实来自宿主 0.4.0 调查（`:29`），与 B-03 同源。

### D6 撤回结论的统一三要素
- **选定**：台账与盘点里的每条两级页条目改写后必须含三要素：①「已被 `20261211-config-page-basics` 撤回」；②现行口径「一级整包卡（`registerBundleConfigPage`）+ 卡内 `enabled` 字段」；③「后续如要再做两级页须另立 spec」。
- **理由**：需求 5.1–5.3 的三条各自可 grep 判定；三要素同条并存可一次核对。
- **取舍**：条目会变长；不把三要素抽成共用段落再引用（跨文件引用会引入新的悬挂风险）。

### D7 锚点处理（未定，见 §7）
- 需求 5.4 给出两条可接受出口：改指真实节点，或标注已失效并给撤回依据。仓内不可读稿面 → 需用户裁决后再定；设计按「不影响其余六条需求落地」的方式切分任务。

## 6 风险与缓解

- **新旧并存**（高）：改写只覆盖一半出现处。缓解：每份文档的判定以「旧句 grep 归零 + 新句 grep ≥1」成对核对，见 design 的验证判据。
- **锚点替代不可证实**（中）：稿项目在仓外。缓解：§7 列三个选项，裁决前不动 `20261203` 契约；其余改动不依赖该裁决。
- **越界改标准**（中）：`docs/standards/08-配置页.md` 与 `docs/projects/internal-contracts/**` 同处描述配置页。缓解：本 spec 不改二者；若实施时发现必需，停下回需求。
- **历史记录失真**（低）：改写台账会覆盖「当时结论」。缓解：D6 三要素保留真源与去向。

## 7 未决项（2026-12-31 用户裁决：方案 A）

`N-12` 的稿面锚点替代目标无法从仓库或可读稿面证实（稿子在 Open Design 项目，本会话不可读），三种出口：

1. **A（推荐）改旧契约就地失效标注**：把 `.kiro/specs/20261203-config-migration-mid/ui-design.md:17-19` 三行的锚点文本改为稿文件名 + 「（该屏已由 `20261211-config-page-basics` 撤回，原锚点失效）」，状态列标撤回。满足需求 5.4/5.5，代价是改动另一份（已收口）spec 的历史契约。
2. **B 只改台账，不动旧契约**：在 `20261126`/`20261206` 的撤回结论里点名「`20261203` 的 3 处锚点已失效」，旧契约原文不动。需求 5.5 需据此收窄为「台账层不新增悬挂引用」，即要回改一条验收标准。
3. **C 查稿后改指真实节**：需要只读访问 Open Design 稿项目（`~/Workspaces/open-design-workspace/dsh-plugins`）确认现行 `01-figma-mcp.html` 的一级节标题。满足 5.4，但当前环境不成立。

## 8 参考资料

- `tmp/entropy-reduction/规格地图.md`（非规则 01 范围与真源清单）
- `tmp/entropy-reduction/内容项清单.md`（`B-01`～`B-04`、`N-12`、`N-13` 逐条出处）
- `docs/todo/20261230-0.4.0-限制升级调查.md`（§2.2 逐面结论、§4 P0 候选）
- `docs/todo/20261231-todo项状态汇总.md`（`:44` N-12、`:45` N-13 口径）
- `.kiro/specs/20261211-config-page-basics/design.md`（撤回二级页、改一级整包卡的真源）
- `docs/todo/20261208-E组挂账.md:22`（黄档已取、绿档未取）
- `docs/standards/09-设计稿.md`（稿子不进仓）
- `scripts/check/r-docs/r-docs-link-target.mjs`（锚点不在门禁判定面内）

## 9 设计评审结论（2026-12-31）

- **机械校验**：26/26 需求 ID 在设计内可追溯；`Boundary Commitments` 四节非空；`File Structure Plan` 含具体文件路径、无占位；U1–U9 全部映射到文件面，无孤立组件。
- **关键关切 3 条（定稿前已就地修复）**：
  1. 需求 5.4 的「标注失效」出口可能只留一个失效锚点、读者无处可去 → C9 追加「同处给出替代真源 `.kiro/specs/20261211-config-page-basics/design.md`」。
  2. 原 U7 混合了无依赖面与 Q1 依赖面，实施会互相阻塞 → 拆为 U7a（`docs/todo/**`）与 U7b（`.kiro/specs/20261203-config-migration-mid/ui-design.md`），U7b 在 `tasks.md` 中挂 Q1 依赖。
  3. 越界判据原按工作区全量比对（`git status --porcelain`），会被并行 spec 的改动打红 → 改为按本任务提交的 `git diff --name-only <任务起点>..HEAD` 核对。
- **基线实测**（判据可用性，改前读数）：旧落位句 8 处 / `Settings 页签、Components 之前` 0 处；`该槽只有本包一个条目` 1；`workspace.rename` 1 / `workspace.edit` 0；两份 MCP 的 `dsh-mcp-manager/server` 0/0、`主动取舍` 0；figma `未实测，待 S13` 1、`E-04 黄档读数` 1；cost-panel `max-width:100%` 1、`width: 100%` 0；`xx.html#组件详情页` 13 处（另 5 处为本 spec 自身取证引用，不入判定面）。
- **结论：GO**。未决 Q1 不阻断 U1–U6、U7a、U8、U9。

## 10 决策记录：锚点出口定为方案 A（2026-12-31）

- **裁决**：用户选定方案 A——`.kiro/specs/20261203-config-migration-mid/ui-design.md:17-19` 三行改为「稿文件名 + 失效标注」，同处指向替代真源 `.kiro/specs/20261211-config-page-basics/design.md`，状态列标撤回。
- **依据**：读者按旧契约仍有去处；不必依赖仓外稿面即可闭合需求 5.4/5.5；方案 B 会留下不满足 5.5 的文件面，方案 C 在当前环境不成立（稿项目不可读）。
- **影响**：design.md 的 Q1 未决项改为决定 D8，`U7b` 从「依赖裁决」变为可实施任务；需求与既有契约其余部分不变，不构成实质设计变化。
- **不改**：`20261203` 的屏清单结构、覆盖矩阵与其余屏明细；`20261126`/`20261205`/`20261206` 的其余条目。

## 11 独立评审驱动的设计内修订（2026-12-31）

独立任务计划评审（`tmp/entropy-reduction/reviews/docs-ledger-tasks.md`，结论 NEEDS_FIXES）提出的 5 项已全部落到本 spec 文件，改动只在任务计划与对应文件面/判据，不触及需求范围与实现面：

1. **改动面定义**：`File Structure Plan` 补「23 行按文件去重为 12 个被改文件」，并写明 `.kiro/specs/20261231-docs-ledger-corrections/**` 不计入改动面、越界判据须先剔除该前缀。
2. **文件面补齐**：`20261205:141`（§3.1 缺口条）与 `20261231-todo项状态汇总.md:44/:45`（N-12、N-13 行）纳入认领面——前者随两级页撤回改判，后者是本 spec 与规则 01 共同引用却无人认领的汇总台账。
3. **U7b 改列口径**：`20261203-config-migration-mid/ui-design.md` 屏清单只有 4 列、无「状态/备注」列；只改「稿子节点」列，不加列、不改表头。
4. **需求 4.5 引文**：原文实为「都由该基线提供」，通配判据改为对该字面量的计数守护（改前 1）。
5. **需求 5.5 汇总判据**：新增全仓锚点归零判据，模式取裸 `#组件详情页`（同时覆盖 `xx.html#组件详情页` 与 `20261206:228`、汇总台账 N-12 行的裸写法），判定面整目录剔除 `.kiro/specs/20261231-docs-ledger-corrections/` 与 `.kiro/specs/**/task-back/**`。实测：剔除后剩余 15 处、恰好是本 spec 待改的 4 份文件，判据非空且可达成。

## 12 跨 spec 协调结论落点（2026-12-31）

跨 spec 检查（`tmp/entropy-reduction/reviews/cross-spec-tasks.md`，结论 NEEDS_FIXES）的两项协调项已落入本 spec：

- **A×C 落位计数漂移**：`docs/limits/ui-plus.md:34` 现为「卡序与落位由宿主决定」，不含旧落位句；该文件属非规则 07 的改写面。本 spec 的落位判定集合**固定为六份**（5 份 limits + 契约），ui-plus 出现 C1 措辞只登记为跨 spec 观测项，不算违规；已在 design 的 Owns、Testing Strategy 与 tasks 1.2/7.1 写明。
- **汇总台账单写者**：`docs/todo/20261231-todo项状态汇总.md` 无 spec 认领，本 spec 认领为**单写者**但只回填 N-12 / N-13 两行（tasks 5.3）；N-01、N-14、N-16 等行由主控在对应 spec 收口后统一回填，本票不提前声称完成。
- **共享工作区**：同一 worktree 并发提交会互污染 `git diff` 与全量门禁读数；已写明按本 spec 文件面归属判定、剔除本 spec 自身产物前缀与他 spec 改动。
- 未采纳（不在本 spec 边界）：`.kiro/specs/20261207-figma-two-level/ui-design.md` 的「组件详情页」提及不是 `.html#组件详情页` 锚点形态，需求 5.5 不覆盖，需另立票。
