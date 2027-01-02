# 需求文档

## 引言

本规格把熵减计划「非规则 01」的 6 个文档与台账项落成一次纯文档纠偏：把六份配置槽文档的落位表述统一到宿主 0.4.0 的现行落位，纠正 `prompt-hub` 的 overlay 槽条目唯一性说法与 `open-in-editor` 的菜单项标识，为两份 MCP 文档补上 Connectors 覆盖面与 figma 放行取舍两处事实，撤回 Figma 两级详情页的旧台账条目并消掉悬挂锚点，回填 `docs/limits` 两处落后于实现的现状描述。规格只改文档陈述与台账结论，不改插件产品行为、标准条款与判据。

## 边界上下文

- **范围内**：`B-01` 六份文档的落位表述（`docs/limits/cost-panel.md`、`docs/limits/open-in-editor.md`、`docs/limits/git-worktree.md`、`docs/limits/open-design-mcp.md`、`docs/limits/figma-mcp.md`、`docs/projects/配置页整包配置槽契约.md`）；`B-02` `docs/limits/prompt-hub.md` 的 overlay 槽条目唯一性说法；`B-03` `docs/limits/open-in-editor.md` 的 `workspace.rename` → `workspace.edit`；`B-04` `docs/limits/figma-mcp.md` 与 `docs/limits/open-design-mcp.md` 的 Connectors 覆盖面与 figma 放行取舍；`N-12` Figma 两级详情页在 `docs/todo/20261126-配置聚合待迁移.md`、`docs/todo/20261205-现状四问盘点.md`、`docs/todo/20261206-补漏清单.md` 的条目撤回标注，以及仓库内引用 `#组件详情页` 的悬挂锚点；`N-13` `docs/limits/figma-mcp.md` 的状态判据条目与 `docs/limits/cost-panel.md` 的额度条宽度条目。
- **范围外**：主计划其余 9 份 spec 的内容；`docs/standards/**` 条款正文、规则判据与插件实现代码/测试；`docs/projects/internal-contracts/**` 内的实现契约；`L` 的 `P1`/`P2`/`P3` 条目；其它 `docs/todo/**` 历史盘点与 `.kiro/specs/**/task-back/**` 回执中的既有表述（这些按当时事实留存，不随本次纠偏改写）。
- **相邻期望**：宿主 0.4.0 的落位事实（配置卡落在包详情页 Settings 页签、Components 之前）与 `20261211-config-page-basics` 撤掉二级页的结论是本规格的真源，本规格不改写它们；`E-01` 的 Figma 绿档真机读数、`E-04` 的 Open Design 列宽实测等挂账仍留在验证清单，不由本次文档回填代替。

## 需求

### 需求 1：六份配置槽文档的落位口径统一（`B-01`）

**目标：** 作为文档读者，我希望配置卡的落位只有一种读法，以便按文档能直接在宿主 0.4.0 界面上找到配置卡。

#### 验收标准

1. 当读者查阅本需求范围所列六份文档中任一份的配置卡落位说明时，该文档应当只给出「包详情页 Settings 页签、Components 之前」这一处落位。
2. 如果某份文档在同一篇里多处复述落位（`docs/limits/open-in-editor.md` 与 `docs/limits/open-design-mcp.md` 各两处），那么每一处都应当改为同一落位，不得只改其中一处。
3. 当纠偏完成后，六份文档中不应当再出现「描述与行列表之间」「简介与行列表之间」这类 0.4.0 之前的落位表述。
4. 当改动某处落位表述时，该处其余事实（槽 key、配置命名空间、卡序由宿主决定、包内不自绘卡头）应当保持原样。

### 需求 2：`prompt-hub` overlay 槽共存事实更正（`B-02`）

**目标：** 作为文档读者，我希望知道 overlay 槽里的实际占用者，以便评估本包浮层与宿主 slash 菜单共存的层级风险。

#### 验收标准

1. 当读者查阅 `docs/limits/prompt-hub.md` 的 overlay 槽说明时，该文档应当写明宿主 slash 菜单常驻同槽、order 0。
2. 当纠偏完成后，该文档不应当再出现「该槽只有本包一个条目」这类唯一性说法。
3. 当同一段被改正时，本包浮层的 order 12 与「与上游按钮不重叠」的既有结论应当保留，不因去掉唯一性说法而一并删除。

### 需求 3：`open-in-editor` 菜单项标识更正（`B-03`）

**目标：** 作为文档读者，我希望文档里的宿主菜单项 id 与实际 id 一致，以便按文档定位菜单项。

#### 验收标准

1. 当读者查阅 `docs/limits/open-in-editor.md` 的 workspace 菜单项描述时，该文档应当把宿主菜单项 id 写作 `workspace.edit`。
2. 当纠偏完成后，该文档中图标键的表述应当仍是 `workspace.rename`，不应当把该图标键一并改成 `workspace.edit`。

### 需求 4：两份 MCP 文档的事实补充（`B-04`）

**目标：** 作为文档读者，我希望两份 MCP limits 写明官方 Connectors 的覆盖面与 figma 的放行取舍，以便不再按「官方能替代自建卡」去评估本包。

#### 验收标准

1. 当读者查阅 `docs/limits/figma-mcp.md` 与 `docs/limits/open-design-mcp.md` 中任一份的官方并列面说明时，该文档应当写明官方 Connectors 只列出 profile 中模块为 `@deepseek-ai/dsh-mcp-manager/server` 的配置行。
2. 当读者读同一处说明时，该文档应当写明官方 Connectors 不列出运行时 `mcpManager.register()` 注册的服务器，也不提供工具白名单过滤。
3. 当读者查阅 `docs/limits/figma-mcp.md` 的审批面时，该文档应当写明「写操作一律放行是主动取舍」。
4. 如果某处补充会牵涉 `plugins.bundle.settings` 对本包配置卡的影响，那么两份文档不应当新增该表述。
5. 当纠偏完成后，`docs/limits/open-design-mcp.md` 现有的版本归属表述（`>=0.4.0-rc.1 <0.5.0` 为全仓统一值、下界即宿主兼容基线，`mcpClientHost.probe` 与 `toolLoading` / `catalogDescriptionMaxLength`「都由该基线提供」）应当保持原样，不按「0.4.0 新增」改写。

### 需求 5：Figma 两级详情页旧台账撤回与悬挂锚点（`N-12`）

**目标：** 作为台账读者，我希望两级页条目不再被读作待实现差距，以便不再按已撤回的形态反复派单。

#### 验收标准

1. 当读者查阅 `docs/todo/20261126-配置聚合待迁移.md`、`docs/todo/20261205-现状四问盘点.md`、`docs/todo/20261206-补漏清单.md` 中 Figma 两级详情页相关条目时，这些条目应当统一标注为「被 `20261211-config-page-basics` 撤回」。
2. 当撤回标注完成后，上述条目不应当再被读作「待落」「未实现」「未复核」这类待办状态，其现行口径应当是一级整包卡加 `enabled` 字段。
3. 当读者读上述条目时，文档应当保留「后续如要再做两级页须另立 spec」的说明。
4. 当仓库文档引用 `#组件详情页` 锚点时，该引用应当指向现行稿面中真实存在的节点；如果无法指认该节点，引用处应当明确标注该锚点已失效并给出撤回依据。
5. 当纠偏完成后，仓库文档中不应当存在指向不存在节点的 `#组件详情页` 锚点。

### 需求 6：`docs/limits` 两处现状回填（`N-13`）

**目标：** 作为文档读者，我希望 limits 记的是当前实现与已发生的实测，以便不再把已完成的事当欠账。

#### 验收标准

1. 当读者查阅 `docs/limits/figma-mcp.md` 的状态判据条目时，该文档应当写明黄档已于 2026-12-08 取到、待取的是绿档。
2. 当回填完成后，该条目不应当再出现「未实测，待 E-04 黄档读数」这类把黄档列为待取的表述。
3. 当读者查阅 `docs/limits/cost-panel.md` 的额度条宽度条目时，该文档应当按现状登记额度条宽度跟随槽位（`width: 100%`），不再声称已加 `max-width: 100%` 自家护栏。
4. 当回填完成后，两处条目的「不修的理由」与后果登记应当保留，不因回填删掉既有结论。

### 需求 7：纠偏口径的唯一性与改动边界

**目标：** 作为仓库维护者，我希望纠偏后同一事实只有一份口径，且改动不越出文档面。

#### 验收标准

1. 当同一事实落在多份被纠偏文档中时，各文档给出的口径应当一致，不应当出现一份新、一份旧并存。
2. 如果纠偏需要改写标准条款正文、规则判据、插件实现或测试，那么这些面不应当被本次改动，纠偏只落在文件清单所列的文档与台账上。
3. 当改动某条 limits 条目时，该条目原有的「不修的理由」「后果」登记形态应当保持，不以新增并列段落替代原句。
