---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要
- 基线实测（改动前，`buildFigmaToolDefinitions` 真实产出）：6 个工具声明合计 **10,123** 字符，与后续任务 1.3 期望值一致。
- 逐工具：status 146 / files 420 / read 1,785 / edit 6,520 / delete 1,106 / approval_reset 146。
- 参数名：`figma_edit` 恰 **68** 个参数名（tasks 原文的 68 即该面属性集合）；6 工具合计 95 项（含跨工具重复），去重并集 86。
- kind 计数：编辑 **74**、读取 **31**、删除 **8**。
- 新增：`task-back/impl-1.2.md`（本文件）、`task-back/impl-1.2.log`（测量命令原始输出）。未改产品代码、未改 `tasks.md`、未提交；临时测试已删除。

## 证据明细

## Task Brief

- **验收标准**：以「`name.length + description.length + JSON.stringify(parameters).length`」为口径（design.md `ToolDeclaration` 的 `measureToolDeclarations` 契约），记录 6 个工具各自的声明字符数与合计；记录参数名（按工具分组的完整清单，`figma_edit` 面为 68 个）；记录 `EDIT_KINDS.size` / `READ_KINDS.length` / `DELETE_KINDS.size` = 74 / 31 / 8。
- **完成定义**：上述数值全部来自 vitest 环境下的真实调用输出（`buildFigmaToolDefinitions`），落盘到 `task-back/impl-1.2.md` 与 `.log`，可按 `impl-1.2.log` 复核；`pnpm -C packages/dsh-figma-mcp test` 仍 RC=0；工作区除 `task-back/` 外无改动；临时测试文件删除。
- **设计约束**：设计文档 `File Structure Plan` 中 `tools/index.ts`（`TOOL_UNITS` 收为 5 条）、`shared/tool-map.ts`（`FACADE_TOOL_NAMES` 收为 5）、`shared/tool-runtime.ts`（参数说明外置、保留三类硬约束）三个后续改动点在本任务**只读不改**——本任务记录的是它们被改动**前**的数字。`figma_approval_reset` 在基线中仍存在（6 个工具），其 146 字符将随任务 3.1 归零，属预期差异。
- **验证方式**：以 `impl-1.2.log` 的 `BASELINE_JSON` 行与逐工具输出行为唯一真源；退出码见下。

## 测量方法

临时 spec（已删除，不在工作区留下痕迹）：

- 路径：`packages/dsh-figma-mcp/tests/tmp-baseline.spec.ts`（vitest 配置 `stubs: ['ui-primitives','dsh-scope','dsh-timeout']`、`inlineSchemaChain: true`，无需额外替身）
- 构造 `ToolRegistryDeps` 替身（`call` 返回固定成功、`status` 返回 `state:'ready'` 快照、`listFiles` 返回单文件、`attachments` 返回 `undefined`）
- 调用 `buildFigmaToolDefinitions(deps, deps.status)`，对每条定义取 `name.length + description.length + JSON.stringify(parameters).length`
- 参数名取编译后 schema 的 `parameters.properties` 键（`defineTool` 会把作者期 `parameters` 规范化为 JSON Schema；`properties` 缺省时回退到 `parameters` 本身）
- kind 计数取 `tool-map.ts` 的 `EDIT_KINDS.size` / `READ_KINDS.length` / `DELETE_KINDS.size`

### 命令与退出码

```bash
pnpm -C packages/dsh-figma-mcp exec vitest run tests/tmp-baseline.spec.ts \
  > .kiro/specs/20261111-figma-tools-context-slim/task-back/impl-1.2.log 2>&1
# 退出码：0（Test Files 1 passed，Tests 1 passed）
```

复算命令（临时 spec 删除后，用同一口径在任意 spec 文件中复现）：

```ts
const total = (buildFigmaToolDefinitions(deps, deps.status) as DefinitionLike[]).reduce(
  (sum, d) => sum + d.name.length + d.description.length + JSON.stringify(d.parameters).length,
  0,
) // => 10123
```

## 逐工具声明字符数（基线）

口径：`name.length + description.length + JSON.stringify(parameters).length`

| 工具 | name | description | parameters | 合计 | 参数数 |
| --- | --- | --- | --- | --- | --- |
| `figma_status` | 12 | 101 | 33 | 146 | 0 |
| `figma_files` | 11 | 97 | 312 | 420 | 4 |
| `figma_read` | 10 | 227 | 1,548 | 1,785 | 11 |
| `figma_edit` | 10 | 106 | 6,404 | 6,520 | 68 |
| `figma_delete` | 12 | 92 | 1,002 | 1,106 | 12 |
| `figma_approval_reset` | 20 | 93 | 33 | 146 | 0 |
| **合计（6 个工具）** | | | | **10,123** | **95** |

- 合计 **10,123** 字符：与 `tasks.md` 任务 1.3「测量函数对基线返回 10,123 字符」逐字相符。
- 预算口径对照（`requirements.md` 需求 1.1：瘦身后 5 个工具合计 ≤ 7,000）：基线远超预算，瘦身空间主要来自 `figma_edit`（6,520，其中参数定义 6,404）。
- `figma_approval_reset` 占 146 字符，按任务 3.1 移除后归零。

## 参数名（按工具分组的完整清单）

合计 95 项（含跨工具重复名），去重并集 **86** 个不同参数名。`figma_edit` 的 68 个即 tasks 原文所指的「68 个参数名」，也是 design.md `ToolDeclaration`「参数属性集合等于改动前的 68 个」不变量所指的集合。

### `figma_status` — 0 个参数名

（零参数工具：编译后 `parameters` 无 `properties`，序列化仅 33 字符的 schema 外壳。）

### `figma_files` — 4 个参数名

| # | 参数名 | # | 参数名 |
| --- | --- | --- | --- |
| 1 | `action` | 3 | `sessionId` |
| 2 | `fileName` | 4 | `release` |

### `figma_read` — 11 个参数名

| # | 参数名 | # | 参数名 |
| --- | --- | --- | --- |
| 1 | `kind` | 7 | `depth` |
| 2 | `nodeId` | 8 | `dedupeComponents` |
| 3 | `nodeIds` | 9 | `type` |
| 4 | `format` | 10 | `types` |
| 5 | `scale` | 11 | `root` |
| 6 | `detail` | | |

### `figma_edit` — 68 个参数名

| # | 参数名 | # | 参数名 |
| --- | --- | --- | --- |
| 1 | `kind` | 35 | `strokeWeight` |
| 2 | `parentId` | 36 | `strokeAlign` |
| 3 | `name` | 37 | `dashPattern` |
| 4 | `x` | 38 | `strokeTopWeight` |
| 5 | `y` | 39 | `strokeRightWeight` |
| 6 | `width` | 40 | `strokeBottomWeight` |
| 7 | `height` | 41 | `strokeLeftWeight` |
| 8 | `characters` | 42 | `fills` |
| 9 | `fontSize` | 43 | `effects` |
| 10 | `nodeId` | 44 | `dx` |
| 11 | `nodeIds` | 45 | `dy` |
| 12 | `layoutMode` | 46 | `newParentId` |
| 13 | `paddingTop` | 47 | `index` |
| 14 | `paddingRight` | 48 | `instanceId` |
| 15 | `paddingBottom` | 49 | `componentId` |
| 16 | `paddingLeft` | 50 | `componentKey` |
| 17 | `itemSpacing` | 51 | `ranges` |
| 18 | `primaryAxisAlignItems` | 52 | `variableId` |
| 19 | `counterAxisAlignItems` | 53 | `modeId` |
| 20 | `layoutWrap` | 54 | `value` |
| 21 | `counterAxisSpacing` | 55 | `pageId` |
| 22 | `counterAxisAlignContent` | 56 | `visible` |
| 23 | `itemReverseZIndex` | 57 | `opacity` |
| 24 | `strokesIncludedInLayout` | 58 | `blendMode` |
| 25 | `gridRowCount` | 59 | `isMask` |
| 26 | `gridColumnCount` | 60 | `rotation` |
| 27 | `gridRowGap` | 61 | `svg` |
| 28 | `gridColumnGap` | 62 | `ops` |
| 29 | `radius` | 63 | `fromNodeId` |
| 30 | `topLeftRadius` | 64 | `fontName` |
| 31 | `topRightRadius` | 65 | `lineHeight` |
| 32 | `bottomRightRadius` | 66 | `letterSpacing` |
| 33 | `bottomLeftRadius` | 67 | `layoutSizingHorizontal` |
| 34 | `strokes` | 68 | `layoutSizingVertical` |

### `figma_delete` — 12 个参数名

| # | 参数名 | # | 参数名 |
| --- | --- | --- | --- |
| 1 | `kind` | 7 | `modeId` |
| 2 | `nodeIds` | 8 | `find` |
| 3 | `pageId` | 9 | `replace` |
| 4 | `styleId` | 10 | `root` |
| 5 | `variableId` | 11 | `caseSensitive` |
| 6 | `collectionId` | 12 | `renames` |

### `figma_approval_reset` — 0 个参数名

（零参数工具：编译后 `parameters` 无 `properties`，序列化仅 33 字符的 schema 外壳。）

### 跨工具重名（7 个，出现在 ≥2 个工具）

- `kind` — 3 处：figma_read / figma_edit / figma_delete
- `modeId` — 2 处：figma_edit / figma_delete
- `nodeId` — 2 处：figma_read / figma_edit
- `nodeIds` — 3 处：figma_read / figma_edit / figma_delete
- `pageId` — 2 处：figma_edit / figma_delete
- `root` — 2 处：figma_read / figma_delete
- `variableId` — 2 处：figma_edit / figma_delete

- 分组清单总项数：**95**；去重并集：**86**；跨工具重名：**7**（95 − 9 = 86；9 = Σ(出现次数 − 1) = (3−1) + (2−1) + (3−1) + (2−1) + (2−1) + (2−1) + (2−1)）。

## kind 计数（基线）

| 集合 | 来源 | 计数 |
| --- | --- | --- |
| 编辑 kind | `EDIT_KINDS`（`Set<string>`） | **74** |
| 读取 kind | `READ_KINDS`（`readonly string[]`） | **31** |
| 删除 kind | `DELETE_KINDS`（`Set<string>`） | **8** |
| 合计 | — | **113** |

原始输出行：`KINDS	EDIT=74	READ=31	DELETE=8`

## 需求映射（只读章节）

- `requirements.md` 需求 1.1（5 个工具声明合计 ≤ 7,000 字符）：本任务记录改动前基线 **10,123**（6 个工具口径），为任务 1.3 的预算测量契约与任务 7.1 的复测提供对照值。
- `requirements.md` 需求 6.1（允许的 kind 集合与改动前完全一致：编辑 74、读取 31、删除 8）：本任务实测三值与需求逐项相等，构成 6.1 的基线锚点。
- `requirements.md` 需求 6.4（参数名与取值结构不变）：`figma_edit` 68 个参数名 + 其余工具的分组清单已完整落盘，后续任务 2.3 可逐项比对。
- `design.md` `File Structure Plan`：`src/tools/index.ts` / `shared/tool-map.ts` / `shared/tool-runtime.ts` 三处改动前的数字即本文件所记录者，本任务未修改任一文件。
- `design.md` `Requirements Traceability`：1.1 → `measureToolDeclarations`（本任务给出其输入口径下的基线值）、6.1 → 枚举常量、6.4 → 参数常量的逐项锚点。

## 自审

- 所有数字均摘自 `impl-1.2.log` 的 `BASELINE_JSON` 行与逐工具输出行，无估计值；§逐工具字符数 表的四个分项相加等于该行合计（实测行由脚本原样记录）。
- 临时文件 `packages/dsh-figma-mcp/tests/tmp-baseline.spec.ts` 已删除，`git status --porcelain` 确认工作区仅 `task-back/` 下有新增。
- `.log` 按仓约定不纳入版本库（`.gitignore` 的 `*.log`），需要时可按上文的命令复跑得到相同数字。
