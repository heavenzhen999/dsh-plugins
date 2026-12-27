# 设计文档

## Overview

**Purpose**：降低 `dsh-figma-mcp` 六个工具声明在每次请求中的常驻成本，同时保持工具能力面不变。做法是把参数说明文字移入按需加载的技能正文、移除零副作用入口，并让工具注册跟随启用开关。

**Users**：在 DSH 会话中使用 `figma_*` 工具画设计稿的模型，以及维护本插件包的作者。

**Impact**：工具声明从 10,123 字符降到约 6,800 字符；工具目录从 6 个入口收为 5 个；`enabled=false` 时工具从模型可见面移除（与 README 既有承诺对齐）；版本记为 0.4.3。

### Goals

- 5 个工具声明的常驻文本不超过 7,000 字符。
- 参数说明只存在于按需加载的 `figma-draw` 技能正文，工具声明只保留三类必守约束。
- 工具目录为 5 个 `figma_*` 入口，`figma_approval_reset` 彻底移除。
- 工具注册与注销跟随 `enabled`，翻转幂等。
- 版本与工具面文档在 0.4.3 收口。

### Non-Goals

- 不裁减允许的 kind 集合、参数名与参数结构。
- 不拆分工具体、不引入 `deferLoading`、不把 enum 迁出 schema。
- 不改 MCP 桥协议、上游调用语义与设置卡界面。
- 不改动其他插件包。

## Boundary Commitments

### This Spec Owns

- 5 个 `figma_*` 工具声明的文本（名称、说明、参数定义）与其预算口径。
- 工具注册与注销的生命周期（跟随 `enabled`）。
- `figma-draw` 技能正文中的「kind → 参数速查」节。
- 工具目录数量在 README、限制文档与版本行中的对外表述。

### Out of Boundary

- 允许的 kind 集合（编辑 74、读取 31、删除 8）与 68 个参数名/结构。
- `@figwright/mcp` 的调用语义、桥客户端协议、路由与设置卡配置面。
- 其他插件包的工具面与版本。
- 上游工具的参数校验规则（`z.strictObject`）。

### Allowed Dependencies

- `@deepseek-ai/dsh-tools` 的 `defineTool`、`ToolRegistryCtx` 与参数 schema 编译。
- `@deepseek-ai/cordis` 的 `effect` 与 `loader/volatile-update` 事件。
- 宿主 `skills` 服务的按需加载（既有）。
- 不新增运行时依赖。

### Revalidation Triggers

- 工具数量或工具名变化（影响 README、限制文档与 5 个入口的目录）。
- 参数 schema 的字段集合变化（影响预算口径与速查表覆盖）。
- `enabled` 语义变化（影响注册生命周期与配置文档）。
- 技能正文的加载方式从按需变为常驻（会使说明外置失去意义）。

## Architecture

### Existing Architecture Analysis

组合根 `src/index.ts` 按「配置 → 桥挂载 → 技能注册 → 工具注册 → 路由」顺序装配：桥与技能跟随 `enabled` 重挂/注销，工具由 `registerFigmaTools` 无条件注册。工具面唯一装配点是 `src/tools/index.ts` 的 `TOOL_UNITS`，工具名真源是 `src/tools/shared/tool-map.ts` 的 `FACADE_TOOL_NAMES`。

已知不一致：README 声称「关闭启用时 6 个工具从模型可见工具集中消失」，实现没有联动。本 spec 把工具注册并入既有 `sync` 生命周期，同时修正文档中的工具数量口径。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Config[配置 enabled] --> Sync[同步函数]
    Sync --> Mount[桥挂载]
    Sync --> Skill[技能注册]
    Sync --> Registry[工具注册面]
    Registry --> Tools[5 个 figma 工具声明]
    Tools --> Decl[参数定义与硬约束]
    Skill --> Guide[技能正文速查]
    Tools --> Bridge[Figwright MCP 桥]
```

关键决策：工具注册与桥、技能使用同一次配置变更驱动，避免三个生命周期各自判断 `enabled`。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 运行时 | Node 22 / TypeScript 5.7 | 插件宿主代码 | 沿用既有 |
| 工具注册 | `@deepseek-ai/dsh-tools` | `defineTool` 与参数 schema | 参数根是 open object |
| 生命周期 | `@deepseek-ai/cordis` | `effect` / `volatile-update` | 与桥挂载共用 |
| 测试 | Vitest 4 | 单元与集成断言 | 单包全量跑 |

## File Structure Plan

### Directory Structure

```
packages/dsh-figma-mcp/
├── src/
│   ├── index.ts                    # 组合根：工具注册/注销并入 sync
│   ├── tools/
│   │   ├── index.ts                # TOOL_UNITS 收为 5 条
│   │   ├── figma-status.ts         # 动作文件：说明去重复前置语
│   │   ├── figma-files.ts          # 同上
│   │   ├── figma-read.ts           # 同上
│   │   ├── figma-edit.ts           # 同上
│   │   ├── figma-delete.ts         # 同上
│   │   └── shared/
│   │       ├── tool-map.ts         # FACADE_TOOL_NAMES 收为 5；删撤销常量与分支
│   │       └── tool-runtime.ts     # 参数说明外置；保留三类硬约束
│   └── behaviors/
│       ├── bridge-client.ts        # CLIENT_INFO 版本 0.4.3
│       └── version.ts              # 版本常量 0.4.3
├── SKILL.md                        # 新增 kind → 参数速查
├── README.md                       # 工具表 5 行；版本 0.4.3
└── tests/
    ├── tools/tool-registry.spec.ts # 5 个定义与预算断言
    ├── tools/shared/tool-map.spec.ts # 常量真源断言
    ├── behaviors/index.spec.ts     # enabled 翻转的注册断言
    ├── skill-bundle.spec.ts        # 速查节覆盖断言
    └── version.spec.ts             # 0.4.3
```

### Modified Files

- `packages/dsh-figma-mcp/src/tools/shared/tool-runtime.ts` — 四组 `*_PARAMETERS` 删除说明文字，保留 id 引号、`batch.ops` 结构、`detail` 三档三类硬约束。
- `packages/dsh-figma-mcp/src/tools/shared/tool-map.ts` — `FACADE_TOOL_NAMES` 收为 5 项；删除 `APPROVAL_RESET_TOOL_NAME` 与 `mapCall` 的对应分支。
- `packages/dsh-figma-mcp/src/tools/index.ts` — `TOOL_UNITS` 删除撤销工具条目。
- `packages/dsh-figma-mcp/src/tools/figma-approval-reset.ts` — 删除。
- `packages/dsh-figma-mcp/src/tools/figma-{status,files,read,edit,delete}.ts` — 说明去掉重复的 PREREQUISITE 文案。
- `packages/dsh-figma-mcp/src/index.ts` — 工具注册并入 `sync`；`enabled=false` 时 dispose。
- `packages/dsh-figma-mcp/SKILL.md` — 新增速查节。
- `packages/dsh-figma-mcp/README.md`、`docs/limits/figma-mcp.md` — 工具数 6→5、版本 0.4.3。
- `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts`、`src/version.ts` — 版本 0.4.3。
- `packages/dsh-figma-mcp/tests/**` — 按测试策略调整。

## System Flows

```mermaid
stateDiagram-v2
    [*] --> Disabled
    Disabled --> Enabled: enabled 变真
    Enabled --> Disabled: enabled 变假
    Enabled --> Enabled: 配置其它字段变化
```

每次转换固定顺序：先注销旧注册（disposer 幂等），再按目标状态注册。`enabled` 为假时不创建桥客户端、不注册工具、不注册技能。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1 | 5 个工具声明合计 ≤ 7,000 字符 | ToolDeclaration、DocsAndVersion | `measureToolDeclarations` | 预算断言 |
| 1.2 | 参数定义只留三类硬约束 | ToolDeclaration | 参数常量 | 速查外置 |
| 2.1 | 技能正文提供 kind → 参数速查 | SkillGuide | `SKILL.md` | 技能加载 |
| 2.2 | 技能正文不含项目视觉规格 | SkillGuide | `SKILL.md` | 技能加载 |
| 2.3 | 速查与硬约束表述一致 | ToolDeclaration、SkillGuide | 两类文本 | 一致性断言 |
| 3.1 | 工具目录为 5 个入口 | ToolRegistryFace | `FACADE_TOOL_NAMES` | 注册 |
| 3.2 | 调用撤销工具名返回工具不存在 | ToolRegistryFace | 注册面 | 调用 |
| 3.3 | 文档工具列表同步 | DocsAndVersion | README、limits | 文档同步 |
| 4.1 | enabled 真→假注销工具 | EnableLifecycle | `sync` | 配置变更 |
| 4.2 | enabled 假→真注册工具 | EnableLifecycle | `sync` | 配置变更 |
| 4.3 | 假期间不触达桥 | EnableLifecycle | `sync` | 配置变更 |
| 4.4 | 反复翻转不重复不残留 | EnableLifecycle | disposer | 配置变更 |
| 5.1 | README 版本行 0.4.3 | DocsAndVersion | `README.md` | 版本收口 |
| 5.2 | 所有版本展示位一致 0.4.3 | DocsAndVersion | 版本常量与握手信息 | 版本收口 |
| 5.3 | 限制文档版本行 v0.4.3 | DocsAndVersion | limits 文档 | 版本收口 |
| 6.1 | kind 集合与改动前一致 | ToolDeclaration、ToolRegistryFace | 枚举常量 | 回归断言 |
| 6.2 | 非法 kind 的报错不变 | ToolRegistryFace | `mapCall` | 回归断言 |
| 6.3 | 必填参数缺失报错不变 | ToolRegistryFace | 上游校验 | 回归断言 |
| 6.4 | 参数名与结构不变 | ToolDeclaration | 参数常量 | 回归断言 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| ToolDeclaration | tools | 承载 5 个工具的参数定义与硬约束 | 1.1, 1.2, 6.1, 6.4 | 上游工具参数（P0） | State |
| ToolRegistryFace | tools | 装配与白名单 | 3.1, 3.2, 6.2, 6.3 | ToolDeclaration（P0） | State |
| EnableLifecycle | behaviors | 跟随 enabled 注册/注销 | 4.1–4.4 | dsh-tools 注册面（P0） | Event |
| SkillGuide | 文档 | 参数速查的承载 | 2.1–2.3 | ToolDeclaration（P1） | – |
| DocsAndVersion | 文档 | 对外量与版本收口 | 3.3, 5.1–5.3 | 版本常量（P0） | – |

### tools

#### ToolDeclaration

| 字段 | 细节 |
|-------|--------|
| Intent | 定义 5 个工具的参数面与必守约束 |
| Requirements | 1.1, 1.2, 6.1, 6.4 |

**Responsibilities & Constraints**

- 参数定义不含描述性说明文字，只保留三类硬约束：节点 id 带引号、`batch.ops` 结构、`detail` 三档。
- 允许的 kind 枚举与参数名/结构保持不变。

**Dependencies**

- 入向：ToolRegistryFace — 装配（P0）
- 外部：`@figwright/mcp` 工具参数 — 字段语义（P0）

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]

```typescript
type FacadeToolName =
  | 'figma_status'
  | 'figma_files'
  | 'figma_read'
  | 'figma_edit'
  | 'figma_delete'

/** 预算口径：name + description + JSON.stringify(parameters) 的字符数。 */
declare function measureToolDeclarations(
  definitions: readonly { name: string; description: string; parameters: unknown }[],
): number
```

- 前置条件：5 个定义已由装配面产出。
- 后置条件：合计字符数 ≤ 7,000。
- 不变量：参数属性集合等于改动前的 68 个。

#### ToolRegistryFace

| 字段 | 细节 |
|-------|--------|
| Intent | 白名单常量、kind 映射与注册装配 |
| Requirements | 3.1, 3.2, 6.2, 6.3 |

**Responsibilities & Constraints**

- `FACADE_TOOL_NAMES` 恰为 5 项且顺序固定。
- `mapCall` 不再接受撤销工具名；未知 kind 报既有错误码与文案。

**Dependencies**

- 入向：ToolDeclaration（P0）、EnableLifecycle（P0）
- 外部：上游工具名（P0）

**Contracts**：State [x]

- 不变量：注册前查重名，冲突即抛错；disposer 逆序、幂等。

### behaviors

#### EnableLifecycle

| 字段 | 细节 |
|-------|--------|
| Intent | 把工具注册并入配置同步 |
| Requirements | 4.1, 4.2, 4.3, 4.4 |

**Responsibilities & Constraints**

- `enabled=true`：注册 5 个工具；`enabled=false`：注销；翻转不重复。
- `enabled=false` 时不得创建桥客户端。

**Dependencies**

- 入向：`loader/volatile-update`（P0）
- 外部：`ctx.tools.register`（P0）

**Contracts**：Event [x]

```typescript
interface ToolRegistration {
  sync(enabled: boolean): void
  dispose(): void
}
```

- 后置条件：`dispose` 后再 `sync(true)` 得到与首次注册相同的工具集。

### 文档

#### SkillGuide

| 字段 | 细节 |
|-------|--------|
| Intent | 承载 kind → 参数速查与作业规程 |
| Requirements | 2.1, 2.2, 2.3 |

**Responsibilities & Constraints**

- 速查覆盖全部 74 个编辑 kind、31 个读取 kind、8 个删除 kind。
- 正文不包含任何项目的色值、字号、画板尺寸与版式。
- 三类硬约束的表述与工具声明一致。

**Contracts**：–

#### DocsAndVersion

| 字段 | 细节 |
|-------|--------|
| Intent | 工具面对外表述与版本 lockstep |
| Requirements | 3.3, 5.1, 5.2, 5.3 |

**Responsibilities & Constraints**

- README、限制文档、版本常量、桥握手信息统一为 5 个工具与 0.4.3。

**Contracts**：–

## Error Handling

- 调用已移除的 `figma_approval_reset`：注册面不存在该工具，宿主返回未知工具错误；不在插件内兼容。
- `enabled` 翻转中重复注册：注册前 dispose，disposer 幂等；若仍冲突，抛出明确的注册冲突错误并保留旧注册。
- 桥未连接：沿用既有错误码（`bridge-down` / `plugin-not-connected`），本次不改。
- 技能正文缺失速查节：构建守卫与测试断言拦截，不进入运行时。

## Testing Strategy

### 单元测试

1. 工具面预算：`buildFigmaToolDefinitions` 产出 5 个定义，合计 ≤ 7,000 字符（1.1）。
2. 硬约束：参数定义中 `description` 只出现在 id、`batch.ops`、`detail` 白名单（1.2）。
3. 常量真源：`FACADE_TOOL_NAMES` 为 5 项、`TOOL_UNITS` 5 条、disposer 逆序不含撤销工具（3.1、6.1）。
4. 映射：未知 kind 的错误码与文案不变（6.2、6.3）。
5. 装配：`registerFigmaTools` 注册 5 个，`dispose` 幂等（4.4）。

### 集成测试

1. `enabled=true` 注册 5 个工具；`false` 注销；两次翻转后注册数仍为 5（4.1、4.2、4.4）。
2. `enabled=false` 时不创建桥客户端、不触达桥（4.3）。
3. 技能正文含速查节且覆盖全部 kind，正文不含色值/尺寸字样（2.1、2.2）。
4. 版本：`package.json`、`src/version.ts`、`CLIENT_INFO`、README、limits 与测试断言一致为 0.4.3（5.1–5.3）。

### 手工验证

1. 复测工具面字符数，记录前/后值。
2. 浏览 README 与限制文档的工具列表。
