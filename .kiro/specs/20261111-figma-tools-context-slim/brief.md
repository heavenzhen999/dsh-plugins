# Brief: 20261111-figma-tools-context-slim

## Problem

`dsh-figma-mcp` 的 6 个原生工具定义每次请求常驻 10,123 字符（DSH token-meter 4 字符/token 口径约 2,531 tokens，中文实际密度约 4,600 tokens），其中 `figma_edit` 占 64%（68 个参数、74 个 kind 枚举）。实测四个项目 1,785 次调用中，编辑 kind 实际只用到 22 个、Top 10 覆盖 91%，说明大部分参数说明是低频能力的长尾提示，却按全量能力面付费。用户已拍板「不动能力面」，因此可压缩的只有说明文字；同时两个与能力无关的冗余必须一并处理：零副作用的 `figma_approval_reset` 入口，以及 `enabled=false` 时 6 个工具仍注册的开关泄漏。

## Current State

- 6 个工具定义合计 10,123 字符（name + description + `JSON.stringify(parameters)`）；参数说明文字四工具合计 3,304 字符，集中在 `figma_edit`（2,221）。
- 参数说明与技能文档重复维护：节点 id 必须带引号的规则在 schema 的 8 个字段描述与 `SKILL.md` §2.6 各写一遍；`batch.ops` 结构同样两处。
- `figma_approval_reset` 本版无审批、调用无副作用，仍在工具面（README 两处说明其为兼容入口）。
- `enabled=false` 只撤桥与技能，6 个工具照常注册（`src/index.ts` 无条件调用 `registerFigmaTools`）；关掉的插件仍留下不可用的工具面。
- 版本 lockstep 落在 7 处：`package.json`、`src/version.ts`、`behaviors/bridge-client.ts` 的 `CLIENT_INFO`、`tests/version.spec.ts`、`README.md` 两处、`docs/limits/figma-mcp.md`。

## Desired Outcome

- 工具面常驻降到约 6,800 字符（-33%）；能力面不变：74 个编辑 kind、31 个读取 kind、8 个删除 kind 的 enum 与 68 个参数名/结构全部保留。
- 说明文字只存在于按需加载的 `SKILL.md`；schema 只保留三类硬约束（节点 id 带引号、`batch.ops` 结构、`detail` 三档语义）。
- `figma_approval_reset` 从工具面移除，相关测试与文档同步删除，`FACADE_TOOL_NAMES` 收为 5 个。
- `enabled=false` 时 5 个工具随开关注销，重新启用后恢复；翻转不残留重复注册。

## Approach

描述外置：把四组 `*_PARAMETERS` 的参数 description 迁入 `SKILL.md` 新增的「kind → 参数速查」一节；`PREREQUISITE` 六份去重；删除 `figma_approval_reset`；把工具注册/注销挂到 `enabled` 的同步函数上。

Why：用户已选定「不动能力面」，enum 与参数名是「提示 + 校验」一体的硬边界（DSH `validateArgs` 按 enum 拦截），删了就损失能力与报错质量；可无损外置的只有说明文字。

Rejected alternatives：裁 kind（能力缩水、发版级）、拆工具（工具数上升、契约与技能重写）、`deferLoading`（DeepSeek 路线仍随请求发送声明，不省常驻）、合并 `figma_status`/`figma_files`（只省约 140 字符，不够付契约与测试成本）。

## Scope

- **In**：四组参数 schema 的说明文字外置、`SKILL.md` 速查节、`PREREQUISITE` 去重、删除 `figma_approval_reset` 及其测试/文档、`enabled` 联动注册与注销、版本 0.4.3 lockstep、`docs/limits/figma-mcp.md` 与 README 的工具面同步。
- **Out**：不改 kind 集合、参数名、参数结构；不拆/合并工具；不引入 `deferLoading`；不改 MCP 桥协议与上游映射；不改 client 设置卡视觉与配置 schema；不新增/修改 `docs/standards` 条款；不动 `历史计划归档`。

## Boundary Candidates

- schema 文本面：`src/tools/shared/tool-runtime.ts` 的四组 `*_PARAMETERS`
- 技能文档面：`SKILL.md` 的速查节（跨项目复用，不得含本仓规格）
- 入口裁剪面：`figma-approval-reset.ts`、`tools/index.ts` 的 `TOOL_UNITS`、`tool-map.ts` 的 `FACADE_TOOL_NAMES`
- 开关联动面：`src/index.ts` 的工具注册生命周期
- 版本与文档 lockstep 面

## Out of Boundary

- 不新增工具、不改上游 `@figwright/mcp` 调用语义。
- 不把 enum 迁出 schema，不在 schema 里做按 kind 的分支（DSH 参数根是静态 open object）。
- 不改 `docs/limits/figma-mcp.md` 中「上游 117 工具 / 放行 107」的口径，只同步本项目自身的工具面条目。

## Upstream / Downstream

- **Upstream**：`@deepseek-ai/dsh-tools` 的 `defineTool`、参数 schema 编译（open object）与 `tools.register` 注册面；`@figwright/mcp@0.6.0` 的 `z.strictObject` 参数校验；宿主 `skills` 服务的按需加载。
- **Downstream**：无其他包依赖本包工具面；后续可把「kind → 参数速查」从 SKILL.md 下沉到 `docs/limits/figma-mcp.md`，但不属于本 spec。

## Existing Spec Touchpoints

- **Extends**：无（既无 figma 专属 spec，也不扩展现有 spec）。
- **Adjacent**：`20261101-spec-src-faces` 等只改过本包的注释/类型/路径，不拥有本工具面。

## Constraints

- 目标值以同一测量口径复测：6 个工具定义合计约 6,800 字符（±200）。
- `SKILL.md` 只写工具调用与作业流程，不得写本仓规格（`AGENTS.md`）。
- 版本定为 0.4.3，7 处 lockstep 同步。
- 验证：`pnpm -C packages/dsh-figma-mcp test`（全包）；提交前 `pnpm fmt`；`pre-commit` 全量 `check:all`。
- 提交切分：schema/技能/入口裁剪/开关联动可合为一个提交；版本号与文档同步可同提交。
