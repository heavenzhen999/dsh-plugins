---
name: figma-draw
description: >
  用 dsh-figma-mcp 的 figma_* 工具在 Figma 文件里画或改设计稿：新增页面与画板、出深色/浅色与 PC/手机多变体、
  批量改色、复制组件、把旧稿搬迁到新页、以及调用报错时排障。
  触发于：用户要求把界面、配置页或组件画进 Figma；补某个插件的页面；出多色或多端变体；
  按设计标准整理 Figma 文件；或 figma_* 调用失败需要排查。
  不触发于：只查连接状态（figma_status）、与 Figma 无关的通用设计提问。
---

# Figma 绘图作业规程

本文件只写「怎么调用工具、按什么顺序做」。视觉与版式不在这里：色值、字体、字号、行高、字距、间距、
圆角、描边、断点、画板尺寸与坐标、变体排布、页面与图层命名，一律以**项目侧的设计标准**为准。

## 0. 设计标准来自项目

动手前先确定本项目的设计标准，按下表顺序命中即止：

| 顺序 | 位置                                                                                                | 取什么                                                       |
| ---- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1    | 项目根 `AGENTS.md`（或其引用的规则文件）中的 Figma 条目                                             | 标准文件路径、目标 Figma 文件、命名口径                      |
| 2    | 项目 `docs/standards/` 下的设计标准文件（文件名由项目自定，取其中声明了色值、字号、画板尺寸的那份） | 标准本体；上一行未声明时的默认位置                           |
| 3    | 以上都没有                                                                                          | 停下问用户要标准或要具体口径；不自行取色，不自行定尺寸与排版 |

规则：

1. 标准只对当前项目有效。换项目要重新解析，不得把上一次读到的数值套用到新项目。
2. 标准未覆盖的新情形（新组件、新端、新主题）先补标准再落稿，标准与稿子同一次提交。
3. 「标准要求」与「实现现状」不一致时：**Figma 按标准画**，差异登记到项目指定的台账（未指定则
   `docs/todo/<YYYYMMDD>-<主题>.md`），不当场改实现。
4. 本技能跨项目复用，**只写工具怎么调、按什么顺序调、报错怎么排**；项目规格与预设方案（色值、字体字号、
   间距圆角、断点、画板尺寸与坐标、变体排布、页面与分区结构、命名规则、各类落稿配方）一律只写进项目的
   标准文件，不进本技能、不写进记忆。本技能里出现具体数值或某项目的版式，就是写错了位置。

## 1. 动手前

1. 按 §0 解析标准，读本次要用的章节（颜色、字号、间距、版式、命名），确认变体集与画板尺寸。
2. `figma_status` 确认四态为 `ready`；不是则按状态提示处理（Figma 桌面版未开、Figwright 插件未运行、
   依赖未安装）。
3. `figma_files action=use` 绑定目标文件。**写操作必须绑定**，多文件未绑定时会被 `multi-file-unbound` 拒。
4. 目标页面不存在就 `figma_edit kind=add_page`；切页 `kind=navigate_to_page`（`pageId` 从
   `figma_read kind=outline` 的 page 引用取）。这两个 kind 在当前工具面可能未放行——报「kind 不在允许集合」
   时不要重试，请用户在 Figma 里手动建页或切页，再继续按 id 写。

## 2. 硬规则

1. **变体优先 `clone_node` + `batch`。**一个画板几十个节点，逐节点重画是几十次调用，克隆整板再批量改色
   只需几次。两条例外：工具面未放行 `batch`（报「kind 不在允许集合」）时退回逐节点；两个变体的结构本来就
   不同（例如桌面与手机的行项排法不同）时，克隆后要改的坐标比重建还多，直接建更快。
2. **画完必须截图自检**：`figma_read kind=screenshot`（`nodeIds` 指定画板）看实际渲染。
   色值 / 字号 / 间距不要从截图里读（截图会被降采样），用 `kind=node` 或 `kind=variables` 取精确值。
3. **写操作不需要审批**：`figma_edit` 与 `figma_delete` 的全部 kind 直接执行，含不可逆删除。覆写类
   （文本、填充、描边、效果、变量值、样式更新、`rename_node`、`ungroup_nodes`）与 `figma_delete` 的
   全部 kind 同样不弹确认——改之前先确认 `nodeId` 与目标文件，错了只能靠 Figma 的 undo。
4. **写前绑定可能漂移**：上游区分 `bound`（本 agent 认领的文件）与 `routed`（Figma 当前聚焦的文件）。
   焦点切走后插件会先自动重新认领；认领失败会报 `[binding-drifted]` 并停下 —— 此时不要重试，
   先 `figma_files action=use` 重新绑定。
5. **颜色变体优先 clone + batch**；只有确认要长期维护多主题、且所有填充都要跟着模式变色时，才上
   变量 + 模式（`bind_variable_to_paint` + `add_variable_mode`），那是逐节点改造，成本前置。
6. **参数写错会让整轮直接失败**：工具参数是模型现写的 JSON，一旦不是合法 JSON，请求在发出前就被判
   `tool input is invalid JSON`，回合结束、一个工具都没执行。所以：
   - 节点 id 须为带引号的字符串（`"82:1675"`），不要写成裸值 `82:1675`——§9.1 硬约束一；
   - `batch` 的每条 op 是 `{"tool": ..., "params": {...}}`，`tool` 与 `params` 在同一条 op 里同级，
     不要把 `params` 的键（`nodeId`、`fills` 等）提到 op 外层——§9.1 硬约束二；
   - 单批 `batch` ≤20 条（§9.1 硬约束二）；同一属性要改的节点更多时拆成多批，重复结构越长越容易写坏。
7. **读之前先选对读法**：`kind=node` 返回整棵子树的全保真数据（实测平均三万字符），只用于定点核对；
   探索结构用 `kind=context` + `detail=compact`（三档 `minimal` / `compact` / `full`，默认 `full`；
   可加 `depth` 限层，见 §9.1 硬约束三）。返回体超过阈值时工具会追加一条
   改用轻量读法的提示。

## 3. 实测硬约束（先建节点，再设属性）

上游的创建工具**只负责几何**，样式一律后设：

| 不能一次做完的事                     | 正确做法                                                      |
| ------------------------------------ | ------------------------------------------------------------- |
| `create_frame` 带 `fills`            | 先 `create_frame`，再 `set_fills`                             |
| `create_rectangle` 带 `radius`       | 先 `create_rectangle`，再 `set_corner_radius`                 |
| `create_text` 带 `name` / `fontName` | 先 `create_text`，再 `rename_node` 与 `set_text_range` 设字体 |

- **默认文本是 Inter Regular 黑字**。深色画板上不设字体和颜色就是看不见的字；每个文本节点都要
  `set_text_range`（字体 + 字号）与 `set_fills`（颜色）。
- `set_text_range` 的 `ranges[].end` 必须 ≤ 该文本的字符数，超出直接报错。中文字符串经常比估算少 1，
  写之前先确认长度；含 emoji 时按 UTF-16 码元算。
- **后建的填充矩形会盖住先建的文本**（z-order 后建在上）。被盖住时对**矩形**用
  `reorder_nodes` + `index:0`（0 = 最底层），不要移动文本。
- `navigate_to_page` / `add_page` / `rename_page` / `import_svg` / `create_component` 与其他写一样直接执行。

## 4. 克隆出变体（推荐路径）

```
1) figma_edit kind=clone_node nodeId=<顶层 frame id>          → 返回新节点 id（副本在同页、原节点之后）
2) figma_edit kind=set_position nodeId=<副本 id> x=… y=…      → 平移到标准给出的坐标
3) figma_edit kind=batch ops=[ … ]                            → 一次提交全部改色（kind 未放行则逐节点设）
```

`batch` 的 ops 结构是 `[{ tool: 'set_fills', params: { nodeId, fills } }, …]`：

- 只接受**可精确回滚**的写；删除类（`delete_*` / `ungroup_nodes` / `detach_instance`）上游直接拒。
- 整批一次提交；覆写类判定只用于分档，不产生审批。
- 原子性：中途失败全部回滚，不会留下半成品板。这比逐条改色可靠。

克隆的两条例外：克隆组件实例得到的仍是实例（要新实例用 `create_instance`）；克隆原型流的起始 frame
会把流程一起克隆（同名、在原节点后，用 `update_flows` 改名或移除）。

## 5. 变体与版式：只执行标准给出的值

标准之外不补数值。落稿需要的量全部从标准取，取不到就问用户：

| 需要                                                   | 从标准的哪类内容取 |
| ------------------------------------------------------ | ------------------ |
| 变体集（出几套、哪端、哪主题）                         | 变体排布章节       |
| 每张画板的尺寸，及其在外层容器内的坐标                 | 变体排布章节       |
| 容器与子节点的相对坐标（弹窗、卡片、行项、控件、页脚） | 落稿配方章节       |
| 深色 / 浅色之间哪些填充要换                            | 语义色表           |
| 页面名、Section 名、图层名                             | 命名章节           |

执行顺序固定：建首个画板（或克隆该页现有画板）→ `clone_node` 出其余变体 → `set_position` 平移到
标准坐标 → `batch` 换色换字 → 截图核对。

标准没给外层容器的尺寸时，按「紧包各张画板、四周留标准给定的组内边距」反推，并把这个口径补进标准的
落稿配方，不留口头约定。

## 6. 多色版本的三种做法

| 做法                                       | 适用                           | 代价                                                                          |
| ------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------- |
| `clone_node` + `batch` 改色                | 一次性出对照稿                 | 每变体 2–3 次调用                                                             |
| `create_component` + `combine_as_variants` | 同一组件多处复用，颜色成为属性 | 先转组件再建变体，之后 `create_instance`                                      |
| 变量 + 模式                                | 长期维护多主题                 | 前期逐节点 `bind_variable_to_paint`，之后切一次 `set_variable_value` 全图变色 |

## 7. 排障对照

| 报错                                  | 含义与处置                                                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `the user rejected tool "figma_edit"` | 本版已无审批；仍是该报错说明宿主侧另有一层工具放行策略（如 sandbox / 只读配置）在拦，查宿主的工具白名单                          |
| `[binding-drifted]`                   | 绑定与路由不一致且重新认领失败。`figma_files action=use` 重绑后重试                                                              |
| `[multi-file-unbound]`                | 多文件未绑定。先 `figma_files action=use`                                                                                        |
| `figma_edit.kind 不在允许集合`        | 该 kind 未放行：写本地磁盘 4 个、读本地文件系统 2 个、项目映射 4 个（共 10 个）。工具面分档见插件仓库 `docs/limits/figma-mcp.md` |
| `[plugin-not-connected]`              | Figma 端 Figwright 插件未运行或版本不配套                                                                                        |

| 报错                         | 含义与处置                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `tool input is invalid JSON` | 上一步提交的工具参数不是合法 JSON（多为节点 id 漏引号、或 batch 里 `params` 被提到 op 外层）。会话本身没坏：把这一批拆小、逐条重写参数再调一次 |

| 报错                   | 含义与处置                                                                  |
| ---------------------- | --------------------------------------------------------------------------- |
| `batch.ops 最多 20 条` | 单批超出上限。按提示拆成多批提交，或改用支持 `nodeIds` 的工具一次带多个节点 |
| 文字看不见             | 文本默认黑字 Inter Regular，未设色或未设字体                                |
| 元素被遮住             | 后建的填充矩形压在上面，对矩形 `reorder_nodes` `index=0`                    |

## 8. 收尾

- 每页画完截图确认变体齐全、命名与标准一致、画板之间不重叠。
- 页面名、Section 名、图层名按标准的命名章节，不沿用上一次项目的编号习惯。
- 发现「实现与标准不一致」时，Figma 侧按标准画，差异按 §0 第 3 条登记，不擅自改实现。

## 9. kind → 参数速查

参数说明不常驻在工具声明里，写参前按本节取。三张表依次对应 `figma_read`（31 个 kind）、
`figma_edit`（74 个）、`figma_delete`（8 个）：`kind` 必填，其余字段一律可选，缺必填值按上游既有
错误文案被拒。

- 表里的参数名与上游 schema 的顶层字段同名，只列该 kind 用得上的；表外字段传了不生效，也不报错。
- `figma_read` 前 7 个是语义别名，参数已收窄（表里列的就是全部可用字段）；后 24 个是上游读工
  具名直调，参数原样透传。
- `figma_edit` / `figma_delete` 对上游原样透传，不经本插件收窄。

### 9.1 三类硬约束（与工具声明同文）

1. **id 带引号**：节点 id 须为带引号的字符串。写成裸值 `82:1675`，整段参数就不再是合法 JSON，
   回合直接结束、一个工具都没执行。
2. **batch.ops 结构**：`kind=batch` 的操作列表，每条形如
   `{"tool": "set_fills", "params": {"nodeId": "82:1675"}}`——`tool` 与 `params` 在同一条 op 里
   同级，不要把 `params` 的键写到 op 外层；单批 ≤20 条。
3. **detail 三档**：仅 `kind=context` 生效——`minimal` / `compact` / `full`（默认 `full`）。

### 9.2 读取 `figma_read`（31）

| kind                   | 关键参数                                        | 备注                                                            |
| ---------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| `outline`              | —                                               | 页面与顶层结构，不带参数                                        |
| `node`                 | `nodeId`                                        | 整棵子树全保真；探索结构改用 `context` + `detail`               |
| `selection`            | —                                               |                                                                 |
| `styles`               | —                                               |                                                                 |
| `variables`            | —                                               |                                                                 |
| `context`              | `nodeId`, `depth`, `detail`, `dedupeComponents` | `detail` 三档见 §9.1 硬约束三                                   |
| `screenshot`           | `nodeIds`, `format`, `scale`                    | `nodeIds` 指定画板；`format` 默认 PNG，`scale` 只对栅格格式生效 |
| `get_annotations`      | `nodeId`                                        |                                                                 |
| `get_component_api`    | `nodeId`                                        |                                                                 |
| `get_design_context`   | `nodeId`, `depth`, `detail`, `dedupeComponents` | `detail` 三档见 §9.1 硬约束三                                   |
| `get_document`         | —                                               | 整份文档，体积最大                                              |
| `get_fonts`            | —                                               |                                                                 |
| `get_local_components` | `nodeId`                                        |                                                                 |
| `get_metadata`         | —                                               |                                                                 |
| `get_motion_context`   | `nodeId`                                        |                                                                 |
| `get_motion_styles`    | —                                               |                                                                 |
| `get_node`             | `nodeId`                                        | 整棵子树全保真；探索结构改用 `get_design_context` + `detail`    |
| `get_node_motion`      | `nodeId`                                        |                                                                 |
| `get_nodes_info`       | `nodeIds`                                       |                                                                 |
| `get_pages`            | —                                               |                                                                 |
| `get_reactions`        | `nodeId`                                        |                                                                 |
| `get_screenshot`       | `nodeIds`, `format`, `scale`                    | `nodeIds` 指定画板；`format` 默认 PNG，`scale` 只对栅格格式生效 |
| `get_selection`        | —                                               |                                                                 |
| `get_styles`           | —                                               |                                                                 |
| `get_variable_defs`    | —                                               |                                                                 |
| `get_viewport`         | —                                               |                                                                 |
| `list_files`           | —                                               | 列出 Figma 侧文件；不读本地磁盘                                 |
| `ping`                 | —                                               |                                                                 |
| `scan_nodes_by_types`  | `types`, `root`                                 | `root` 省略 = 当前页                                            |
| `scan_text_nodes`      | `root`                                          | `root` 省略 = 当前页                                            |
| `search_nodes`         | `name`, `type`, `root`                          | `root` 省略 = 当前页                                            |

### 9.3 编辑 `figma_edit`（74）

| kind                           | 关键参数                                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `navigate_to_page`             | `pageId`                                                                                                                   |
| `add_page`                     | `name`                                                                                                                     |
| `rename_page`                  | `pageId`, `name`                                                                                                           |
| `create_frame`                 | `parentId`, `name`, `x`, `y`, `width`, `height`                                                                            |
| `create_text`                  | `characters`, `parentId`, `x`, `y`, `fontSize`                                                                             |
| `create_rectangle`             | `parentId`, `name`, `x`, `y`, `width`, `height`                                                                            |
| `create_ellipse`               | `parentId`, `name`, `x`, `y`, `width`, `height`                                                                            |
| `create_section`               | `parentId`, `name`, `x`, `y`, `width`, `height`                                                                            |
| `clone_node`                   | `nodeId`                                                                                                                   |
| `move_nodes`                   | `nodeIds`, `dx`, `dy`                                                                                                      |
| `resize_nodes`                 | `nodeIds`, `width`, `height`                                                                                               |
| `reparent_nodes`               | `nodeIds`, `newParentId`, `index`                                                                                          |
| `reorder_nodes`                | `nodeIds`, `index`                                                                                                         |
| `group_nodes`                  | `nodeIds`, `name`                                                                                                          |
| `ungroup_nodes`                | `nodeIds`                                                                                                                  |
| `swap_component`               | `instanceId`, `componentId`, `componentKey`                                                                                |
| `rename_node`                  | `nodeId`, `name`                                                                                                           |
| `set_position`                 | `nodeId`, `x`, `y`                                                                                                         |
| `set_auto_layout`              | 见下方说明                                                                                                                 |
| `set_corner_radius`            | `nodeId`, `radius`, `topLeft/topRight/bottomRight/bottomLeftRadius`                                                        |
| `set_layout_props`             | 见下方说明                                                                                                                 |
| `set_layout_grids`             | `nodeId`, `grids`                                                                                                          |
| `rotate_nodes`                 | `nodeIds`, `rotation`                                                                                                      |
| `set_visible`                  | `nodeId`, `visible`                                                                                                        |
| `set_opacity`                  | `nodeId`, `opacity`                                                                                                        |
| `set_blend_mode`               | `nodeId`, `blendMode`                                                                                                      |
| `set_mask`                     | `nodeId`, `isMask`, `maskType`                                                                                             |
| `set_arc`                      | `nodeId`, `startingAngle`, `endingAngle`, `innerRadius`                                                                    |
| `set_constraints`              | `nodeId`, `horizontal`, `vertical`                                                                                         |
| `lock_nodes`                   | `nodeIds`                                                                                                                  |
| `unlock_nodes`                 | `nodeIds`                                                                                                                  |
| `set_text`                     | `nodeId`, `characters`                                                                                                     |
| `set_text_range`               | `nodeId`, `ranges`                                                                                                         |
| `set_text_properties`          | 见下方说明                                                                                                                 |
| `set_fills`                    | `nodeId`, `fills`                                                                                                          |
| `set_strokes`                  | `nodeId`, `strokes`, `strokeWeight`, `strokeAlign`, `dashPattern`, `stroke(Top/Right/Bottom/Left)Weight`                   |
| `set_effects`                  | `nodeId`, `effects`                                                                                                        |
| `create_component`             | `fromNodeId`, `parentId`, `name`, `x`, `y`, `width`, `height`                                                              |
| `create_instance`              | `componentId`, `componentKey`, `parentId`, `name`, `x`, `y`                                                                |
| `combine_as_variants`          | `nodeIds`, `parentId`, `name`                                                                                              |
| `detach_instance`              | `instanceId`                                                                                                               |
| `set_instance_properties`      | `instanceId`, `properties`                                                                                                 |
| `add_component_property`       | `componentId`, `name`, `type`, `defaultValue`, `preferredValues`                                                           |
| `bind_component_property`      | `nodeId`, `field`, `propertyId`                                                                                            |
| `edit_component_property`      | `componentId`, `propertyId`, `name`, `defaultValue`, `preferredValues`                                                     |
| `delete_component_property`    | `componentId`, `propertyId`                                                                                                |
| `create_paint_style`           | `name`, `paints`, `description`                                                                                            |
| `create_text_style`            | `name`, `fontName`, `fontSize`, `lineHeight`, `letterSpacing`, `textWrapStyle`, `boundVariables`, `description`            |
| `create_effect_style`          | `name`, `effects`, `description`                                                                                           |
| `create_grid_style`            | `name`, `grids`, `description`                                                                                             |
| `update_paint_style`           | `styleId`, `name`, `paints`, `description`                                                                                 |
| `update_text_style`            | `styleId`, `name`, `fontName`, `fontSize`, `lineHeight`, `letterSpacing`, `textWrapStyle`, `boundVariables`, `description` |
| `update_effect_style`          | `styleId`, `name`, `effects`, `description`                                                                                |
| `apply_style_to_node`          | `nodeId`, `styleId`, `field`                                                                                               |
| `create_variable`              | `name`, `collectionId`, `resolvedType`, `scopes`                                                                           |
| `create_variable_collection`   | `name`                                                                                                                     |
| `add_variable_mode`            | `collectionId`, `name`                                                                                                     |
| `update_variable_collection`   | `collectionId`, `name`, `modes`                                                                                            |
| `bind_variable_to_node`        | `nodeId`, `field`, `variableId`                                                                                            |
| `bind_variable_to_paint`       | `nodeId`, `target`, `index`, `variableId`                                                                                  |
| `rename_variable`              | `variableId`, `name`                                                                                                       |
| `set_variable_code_syntax`     | `variableId`, `codeSyntax`                                                                                                 |
| `set_variable_value`           | `variableId`, `modeId`, `value`                                                                                            |
| `set_reactions`                | `nodeId`, `reactions`                                                                                                      |
| `remove_reactions`             | `nodeId`                                                                                                                   |
| `update_flows`                 | `pageId`, `flows`, `remove`, `order`                                                                                       |
| `apply_animation_style`        | `nodeId`, `styleId`, `config`                                                                                              |
| `remove_animation_style`       | `nodeId`, `animationStyleId`                                                                                               |
| `apply_manual_keyframe_track`  | `nodeId`, `field`, `track`                                                                                                 |
| `remove_manual_keyframe_track` | `nodeId`, `field`                                                                                                          |
| `set_timeline_duration`        | `nodeId`, `timelineId`, `duration`                                                                                         |
| `import_svg`                   | `svg`, `name`, `parentId`, `x`, `y`, `width`, `height`                                                                     |
| `import_image`                 | `path`, `data`, `url`, `name`, `parentId`, `x`, `y`, `width`, `height`, `scaleMode`                                        |
| `batch`                        | `ops`                                                                                                                      |

**备注说明**

- `navigate_to_page`：工具面可能未放行；被拒不要重试，改用 §1 的手动路径
- `add_page`：工具面可能未放行；被拒不要重试，改用 §1 的手动路径
- `create_frame`：只给几何；填充 / 圆角 / 自动布局按 §3 后设
- `create_text`：只给几何；`name` / `fontName` 按 §3 后设
- `create_rectangle`：只给几何；填充 / 圆角按 §3 后设
- `create_ellipse`：只给几何；弧或圆环用 `set_arc` 后设
- `create_section`：只给几何，不作 UI 容器
- `clone_node`：返回新节点 id；副本在同页、原节点之后
- `ungroup_nodes`：删除类，不可放进 `batch`
- `swap_component`：`componentId` 与 `componentKey` 二选一
- `set_auto_layout`：见下方说明
- `set_layout_props`：见下方说明
- `set_mask`：`isMask=false` 取消蒙版
- `set_arc`：`innerRadius` 有值才是圆环
- `set_text_range`：`ranges[].end` ≤ 节点字符数，含 emoji 按 UTF-16 码元算
- `set_text_properties`：见下方说明
- `set_strokes`：分边权重可单独给，省略则用 `strokeWeight`
- `create_component`：`fromNodeId` 指定被转成组件的既有节点
- `create_instance`：`componentId` 与 `componentKey` 二选一
- `detach_instance`：删除类，不可放进 `batch`
- `apply_style_to_node`：`field` 指定作用到哪个属性
- `bind_variable_to_paint`：`target` + `index` 定位到具体填充或描边
- `set_variable_code_syntax`：按平台给值，`null` 移除该平台声明
- `set_variable_value`：`variableId` + `modeId` 定位一个值
- `remove_reactions`：删除类，不可放进 `batch`
- `update_flows`：`flows` / `remove` / `order` 可单独给
- `remove_animation_style`：删除类，不可放进 `batch`
- `apply_manual_keyframe_track`：`field` 指定动画属性
- `import_svg`：`svg` 传字符串内容；不传 `width` / `height` 按 SVG 固有尺寸
- `import_image`：`path` / `data` / `url` 三选一
- `batch`：`ops` 结构见 §9.1 硬约束二；单批 ≤20 条；删除类 op 上游直接拒

**补充参数说明**

- `set_auto_layout`：关键参数：`nodeId`, `layoutMode`, `padding(Top/Right/Bottom/Left)`, `itemSpacing`, `primaryAxisAlignItems`, `counterAxisAlignItems`, `layoutWrap`, `counterAxisSpacing`,
  `counterAxisAlignContent`, `itemReverseZIndex`, `strokesIncludedInLayout`, `gridRow(Count/Gap)`, `gridColumn(Count/Gap)`；备注：`GRID` 才用 `gridRow(Count/Gap)` / `gridColumn(Count/Gap)`
- `set_layout_props`：关键参数：`nodeId`, `layoutSizingHorizontal`, `layoutSizingVertical`, `layoutAlign`, `layoutGrow`, `layoutPositioning`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`；备注：四个 `min*` /
  `max*` 边界传 `null` 清除
- `set_text_properties`：关键参数：`nodeId`, `fontName`, `fontSize`, `lineHeight`, `letterSpacing`, `paragraphSpacing`, `paragraphIndent`, `textWrapStyle`, `textCase`, `textDecoration`, `textTruncation`,
  `maxLines`, `textAutoResize`；备注：与 `set_text_range` 同级覆写

### 9.4 删除 `figma_delete`（8）

| kind                         | 关键参数                                   | 备注                                                      |
| ---------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| `delete_nodes`               | `nodeIds`                                  | 不可逆；不可放进 `batch`                                  |
| `delete_page`                | `pageId`                                   | 不可逆；页内节点一并消失                                  |
| `delete_style`               | `styleId`                                  | 不可逆；引用它的节点回落为本地值                          |
| `delete_variable`            | `variableId`                               | 不可逆；已绑定的节点回落为本地值                          |
| `delete_variable_mode`       | `collectionId`, `modeId`                   | 不可逆；该模式下的取值一并消失                            |
| `delete_variable_collection` | `collectionId`                             | 不可逆；集合内变量与模式一并消失                          |
| `batch_rename_nodes`         | `renames`                                  | `renames` 是覆盖式改名列表                                |
| `find_replace_text`          | `find`, `replace`, `root`, `caseSensitive` | `root` 省略 = 当前页；`caseSensitive` 省略 = 不区分大小写 |

删除类全部不可逆，且都在 `batch` 之外单独调用。三类硬约束见 §9.1；执行顺序与收尾自检见 §3、§8。
