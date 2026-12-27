# Task Brief · 5.1 速查节写入技能正文

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 5.1 |
| 原文 | 速查节写入技能正文：覆盖编辑 74、读取 31、删除 8 的 kind 与参数子集；正文不含色值、字号、画板尺寸与版式；可观察完成：技能正文含速查节且覆盖全部 kind |
| 边界 | `_Boundary: SkillGuide_` |
| 需求 | requirements.md 2.1（加载技能即得 kind → 可用参数速查，覆盖全部编辑 kind）、2.2（正文仍只含工具调用与作业流程，不含任何项目的色值 / 字号 / 画板尺寸 / 版式）、2.3（三类必守约束的表述与工具声明一致，同一规则不得两种说法） |
| 设计 | design.md Components and Interfaces › 文档 › SkillGuide（速查覆盖 74 / 31 / 8；正文不含项目规格；三类硬约束表述与声明一致） |
| 承接 | 2.1 / 2.2 已把描述性说明从 `FIGMA_*_PARAMETERS` 撤出，声明面只剩三类硬约束（`ID_HINT`、`ops` 的 description、`detail` 的 description）。参数知识因此只在声明里剩骨架，正文需承接「kind → 可用参数」 |

## 参数来源与口径

| 类别 | 来源 | 口径 |
|---|---|---|
| 读取 31 | `src/tools/shared/tool-map.ts` 的 `READ_KINDS` = 7 个语义别名（`READ_TARGETS`，字段已收窄）+ 24 个上游读工具名（`READ_TOOL_NAMES`，原样透传） | 语义别名的参数集合已逐项核对 = `READ_TARGETS.fields`（7/7 相等）；上游名取上游 schema 顶层字段 |
| 编辑 74 | `EDIT_KINDS`（74 项）× `@figwright/mcp@0.6.0` 各工具的 zod schema 顶层字段 | `figma_edit` 对上游原样透传，表里只列该 kind 用得上的字段 |
| 删除 8 | `DELETE_KINDS`（8 项）× 上游 schema 顶层字段 | 同上 |

提取方式：解析 `packages/dsh-figma-mcp/node_modules/@figwright/mcp/dist/index.mjs` 的 `name: …` + `inputSchema: z.object({…})` + `kind: "read"|"write"` 三元组（含 `*_TOOL_NAME` 常量名写法），剥字符串字面量后按括号深度取顶层键；共解析 114 个工具（88 write / 26 read），三张表 113 行全部命中，无缺项。

同族字段在「关键参数」列折叠为可读形态（仍能一对一还原）：`padding(Top/Right/Bottom/Left)`、`gridRow(Count/Gap)`、`gridColumn(Count/Gap)`、`topLeft/topRight/bottomRight/bottomLeftRadius`、`stroke(Top/Right/Bottom/Left)Weight`。

## 落点

- `packages/dsh-figma-mcp/SKILL.md`：新增 §9（153 行起）——口径段 + §9.1 三类硬约束 + §9.2 读取表 31 行 + §9.3 编辑表 74 行 + §9.4 删除表 8 行。
- §9.1 的三条与工具声明同文：`ID_HINT`「须为带引号的字符串」、`ops` 的 `{"tool": …, "params": …}` 同级 + 单批 ≤20 条、`detail` 的 `minimal` / `compact` / `full`（默认 `full`，仅 `kind=context`）。
- §2 第 6、7 条不重述规则，改为标注「§9.1 硬约束一 / 二 / 三」——保证同一规则只有一个说法（需求 2.3），不复述声明原文。

## 覆盖与守卫

| 检查 | 判据 |
|---|---|
| kind 覆盖 | §9.2 = 31 行、§9.3 = 74 行、§9.4 = 8 行，与 `READ_KINDS` / `EDIT_KINDS` / `DELETE_KINDS` 逐字相等 |
| 表格结构 | 每个 kind 行 `|` 计数 = 4（三列无转义问题） |
| 正文洁净 | §9 内无色值、无 px 数值、无字体 / 字号预设、无画板尺寸与版式、无本仓项目名 |
| 既有节 | §0–§8 一条未删；§2 仅两处措辞对齐到 §9.1 |

## 完成定义

- 只改 `packages/dsh-figma-mcp/SKILL.md`，新增 `task-back/brief-5.1.md`。
- 验证：`pnpm -C packages/dsh-figma-mcp build` RC=0（含 `verify-skill-bundle`：SKILL.md 随包、`files` 覆盖、产物侧 `../SKILL.md` 指回包根）、`pnpm -C packages/dsh-figma-mcp test` RC=0。
- 不改 `tasks.md`、不提交、不改 `src/**`、不改工具声明与 kind 集合。
