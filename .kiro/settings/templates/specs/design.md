# 设计文档模板

---
**用途**：提供足够的细节，保证不同实现者之间实现一致，避免理解漂移。

**做法**：
- 包含那些直接影响实现决策的必要小节
- 省略可选小节，除非它对避免实现错误至关重要
- 细节程度与功能复杂度相匹配
- 优先使用图和表，而不是冗长的文字

**警告**：接近 1000 行说明功能复杂度过高，可能需要简化设计或拆分成多个 spec。

---

> 当它能提升清晰度时，小节顺序可以调整（例如把 Requirements Traceability 提前，或把 Data Models 移到更靠近 Architecture 的位置）。在每个小节内部，保持 **Summary → Scope → Decisions → Impacts/Risks** 的流向，让评审者能一致地扫读。

## Overview 
最多 2-3 段
**Purpose**：本功能向 [目标用户] 交付 [具体价值]。
**Users**：[目标用户群] 会用它来完成 [具体工作流]。
**Impact**（如适用）：通过 [具体改动] 改变当前的 [系统状态]。


### Goals
- 主要目标 1
- 主要目标 2  
- 成功标准

### Non-Goals
- 明确排除的功能
- 当前范围之外的未来考虑
- 推迟处理的集成点

## Boundary Commitments

用具体的表述写明本 spec 的责任边界。把它当作架构、任务以及后续验证的锚点。

### This Spec Owns
- 本 spec 负责的能力与行为
- 本 spec 拥有、或作为权威来源的数据
- 本 spec 定义或稳定下来的接口与契约

### Out of Boundary
- 本 spec 明确不负责的相关关注点
- 推迟到其他 spec、既有子系统或后续阶段的工作
- 本 spec 不得以「顺手再加一项」的方式吸收的改动

### Allowed Dependencies
- 本设计可以依赖的上游系统/spec/组件
- 本设计可以使用的共享基础设施
- 不得违反的依赖约束

### Revalidation Triggers
列出那些应当迫使依赖方 spec 或调用方重新检查集成的改动类型。

- 契约形态变化
- 数据归属变化
- 依赖方向变化
- 启动/运行时的前置条件变化

## Architecture

> 只把 `research.md` 中的详细调研记录当作背景引用；把全部决策与契约都写在这里，让 design.md 对评审者保持自足。
> 关键决策用文字记录，结构细节交给图表承载——避免在文字里重复同样的信息。
> 下面的支撑小节应保持尽可能轻，除非它们确实能说清责任边界、依赖规则或集成接缝。

### Existing Architecture Analysis (if applicable)
修改既有系统时：
- 当前的架构模式与约束
- 需要遵守的既有领域边界
- 必须保持的集成点
- 被处理或绕过的技术债

### Architecture Pattern & Boundary Map
**RECOMMENDED**：加入 Mermaid 图，展示选定的架构模式与系统边界（复杂功能必需，简单新增可选）

**Architecture Integration**：
- 选定模式：[名称与简要理由]
- 领域/功能边界：[职责如何划分以避免冲突]
- 保留的既有模式：[列出关键模式]
- 新组件的理由：[每个新组件为什么需要]
- Steering 符合度：[保持了哪些原则]

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 前端 / CLI | | | |
| 后端 / 服务 | | | |
| 数据 / 存储 | | | |
| 消息 / 事件 | | | |
| 基础设施 / 运行时 | | | |

> 这里的理由写简洁；需要更深的展开（取舍、基准数据）时，补一段简短总结，并指向 Supporting References 小节和 `research.md` 中的原始调研记录。

## File Structure Plan

为本功能规划目录结构与文件职责。这一节直接决定任务的 `_Boundary:_` 标注与实现侧的 Task Brief。按合适的细节程度来写：

- **小型功能**：逐个列出文件及其职责
- **大型功能**：描述目录级结构 + 每个领域/模块的模式，只单独列出那些职责不显而易见的文件

### Directory Structure
```
src/
├── domain-a/              # 领域 A 的职责
│   ├── controller.ts      # 端点处理函数
│   ├── service.ts         # 业务逻辑
│   └── types.ts           # 领域类型
├── domain-b/              # 领域 B（与 domain-a 同模式）
└── shared/
    └── cross-cutting.ts   # 不显而易见：为什么需要它
```

> 对重复的结构，模式只描述一次（例如「domain-b 沿用 domain-a 的模式」）。只有当职责无法从路径看出时，才单独列出文件。

### Modified Files
- `path/to/existing.ts` — 改什么以及为什么改

> 每个文件都应有一项清晰的职责。把一起改动的文件归为一组。对重复的结构，模式描述一次即可，不必逐个文件列举。
> 避免重复 Components and Interfaces 已经描述过的内容——聚焦于 Components 所映射到的物理文件布局。

## System Flows

只提供解释非平凡流程所需的图。使用纯 Mermaid 语法。常见模式：
- 时序图（多方交互）
- 流程 / 状态（分支逻辑或生命周期）
- 数据 / 事件流（流水线、异步消息）

简单的 CRUD 改动可以整节跳过。
> 在图的后面简要写明流程层面的决策（例如放行条件、重试），不要逐步复述。

## Requirements Traceability

当需求横跨多个领域、或功能复杂/涉及合规时，使用这一节。直白的 1:1 对应关系可以依靠 Components 汇总表。

把每个需求 ID（例如 `2.1`）映射到实现它的设计元素。

| 需求 | 概要 | 组件 | 接口 | 流程 |
|-------------|---------|------------|------------|-------|
| 1.1 | | | | |
| 1.2 | | | | |

> 只有在单个组件满足单条需求、且没有横切关注点时，才省略这一节。

## Components and Interfaces

在进入逐组件的细节之前，先给出一份快速索引。

- 汇总可以是表格或紧凑列表。示例表格：
  | 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
  |-----------|--------------|--------|--------------|--------------------------|-----------|
  | ExampleComponent | UI | 展示 XYZ | 1, 2 | GameProvider（P0）, MapPanel（P1） | Service, State |
- 只有引入新边界的组件（例如逻辑钩子、外部集成、持久化）才需要完整的细节块。单纯的展示型组件可以依靠汇总行加一条简短的 Implementation Note。

按领域或架构分层归组细节块。对每个有细节的组件，把需求 ID 写成 `2.1, 2.3`（省略 “Requirement”）。多个 UI 组件共用同一契约时，引用基础接口/props 定义，而不是重复代码块。

### [Domain / Layer]

#### [Component Name]

| 字段 | 细节 |
|-------|--------|
| Intent | 一句话说明该职责 |
| Requirements | 2.1, 2.3 |
| Owner / Reviewers | （可选） |

**Responsibilities & Constraints**
- 主要职责
- 领域边界与事务范围
- 数据归属 / 不变量

**Dependencies**
- 入向：组件/服务名 — 用途（紧要程度）
- 出向：组件/服务名 — 用途（紧要程度）
- 外部：服务/库 — 用途（紧要程度）

在这里概括外部依赖的调研结论；更深入的调查（API 签名、限流、迁移说明）放在 `research.md` 中。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ]  ← 只勾选适用的项。

##### Service Interface
```typescript
interface [ComponentName]Service {
  methodName(input: InputType): Result<OutputType, ErrorType>;
}
```
- 前置条件：
- 后置条件：
- 不变量：

##### API Contract
| 方法 | 端点 | 请求 | 响应 | 错误 |
|--------|----------|---------|----------|--------|
| POST | /api/resource | CreateRequest | Resource | 400, 409, 500 |

##### Event Contract
- 已发布的事件：  
- 已订阅的事件：  
- 顺序 / 投递保证：

##### Batch / Job Contract
- 触发方式：  
- 输入 / 校验：  
- 输出 / 目的地：  
- 幂等与恢复：

##### State Management
- 状态模型：  
- 持久化与一致性：  
- 并发策略：

**Implementation Notes**
- 集成： 
- 校验： 
- 风险：

## Data Models

只聚焦于数据版图中随本功能变化的部分。

### Domain Model
- 聚合与事务边界
- 实体、值对象、领域事件
- 业务规则与不变量
- 复杂关系可选配 Mermaid 图

### Logical Data Model

**结构定义**：
- 实体关系与基数
- 属性及其类型
- 自然键与标识符
- 参照完整性规则

**一致性与完整性**：
- 事务边界
- 级联规则
- 时间维度（版本化、审计）

### Physical Data Model
**何时包含**：实现需要具体的存储设计决策时

**关系型数据库**：
- 带数据类型的表定义
- 主键/外键与约束
- 索引与性能优化
- 面向规模的拆分策略

**文档存储**：
- 集合结构
- 内嵌与引用的取舍
- 分片键设计
- 索引定义

**事件存储**：
- 事件 schema 定义
- 流聚合策略
- 快照策略
- 投影定义

**键值/宽列存储**：
- 键设计模式
- 列族或值结构
- TTL 与压缩策略

### Data Contracts & Integration

**API 数据传输**
- 请求/响应 schema
- 校验规则
- 序列化格式（JSON、Protobuf 等）

**事件 Schema**
- 已发布的事件结构
- Schema 版本策略
- 向后/向前兼容规则

**跨服务数据管理**
- 分布式事务模式（Saga、2PC）
- 数据同步策略
- 最终一致性的处理

与本功能无关的小节请跳过。

## Error Handling

### Error Strategy
针对每种错误类型，给出具体的错误处理模式与恢复机制。

### Error Categories and Responses
**用户错误**（4xx）：输入非法 → 字段级校验；未授权 → 认证引导；未找到 → 导航提示
**系统错误**（5xx）：基础设施故障 → 优雅降级；超时 → 熔断；资源耗尽 → 限流  
**业务逻辑错误**（422）：违反规则 → 条件说明；状态冲突 → 迁移指引

**流程可视化**（存在复杂业务逻辑时）：
只在涉及业务流程的复杂错误场景下加入 Mermaid 流程图。

### Monitoring
错误跟踪、日志与健康监控的实现方式。

## Testing Strategy

### Default sections (adapt names/sections to fit the domain)
- 单元测试：来自核心函数/模块的 3–5 项（例如认证方法、订阅逻辑）
- 集成测试：3–5 条跨组件流程（例如 webhook 处理、通知）
- E2E/UI 测试（如适用）：3–5 条关键用户路径（例如表单、看板）
- 性能/负载（如适用）：3–4 项（例如并发、大批量操作）

## Optional Sections (include when relevant)

### Security Considerations
_当功能涉及认证、敏感数据、外部集成或用户权限时使用这一节。只记录本功能特有的决策；基线控制措施交给 steering 文档。_
- 威胁建模、安全控制、合规要求
- 认证与授权模式
- 数据保护与隐私方面的考虑

### Performance & Scalability
_当存在性能目标、高负载或扩容顾虑时使用这一节。只记录本功能特有的目标或取舍，通用做法依靠 steering 文档。_
- 目标指标与度量策略
- 扩容方式（横向/纵向）
- 缓存策略与优化手段

### Migration Strategy
需要 schema/数据搬迁时，加入展示迁移阶段的 Mermaid 流程图。
- 阶段拆分、回滚触发条件、校验检查点

## Supporting References (Optional)
- 只有当把信息留在正文会损害可读性时（例如超长的 TypeScript 定义、厂商选项矩阵、穷举式 schema 表）才新建这一节。决策上下文仍留在主小节内，让设计保持自足。
- 从正文链接到支撑引用，而不是把大段片段内联进来。
- 背景调研记录与对比仍留在 `research.md` 中，但它们的结论必须概括进主设计。
