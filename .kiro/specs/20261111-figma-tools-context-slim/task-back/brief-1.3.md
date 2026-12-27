# Task Brief · 1.3 建立预算测量契约

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 1.3 |
| 原文 | 按 name + description + 参数定义序列化 计数，建立测量函数与断言入口；可观察完成：测量函数对基线返回 10,123 字符 |
| 需求 | `requirements.md` 需求 1.1（瘦身后 5 个工具声明 ≤ 7,000 字符） |
| 设计 | `design.md` File Structure Plan（预算断言落在 `tests/tools/tool-registry.spec.ts`）、Components and Interfaces › `ToolDeclaration` 的 `measureToolDeclarations` 契约 |

## 验收标准

- 测量口径：`name.length + description.length + JSON.stringify(parameters).length`，逐条相加。
- 测量函数 `measureToolDeclarations(definitions): number` 与 design 契约签名一致。
- 断言入口存在：对该函数在改动前基线（6 个工具）上的返回值断言恰为 **10,123**（任务 1.2 实测值）。
- 该断言具备敏感性：去掉任一工具的说明文本，测得值恰随该说明长度下降（自审项 7 的常驻化验证）。

## 完成定义

- RED：先落测量函数与断言，运行失败并记录失败输出。
- GREEN：`pnpm -C packages/dsh-figma-mcp test` RC=0。
- 只改 `packages/dsh-figma-mcp/tests/tools/tool-registry.spec.ts`；不新增产品代码文件、不改 `src/**`、不改 `tasks.md`、不提交。

## 设计约束

- 10,123 是**改动前**基线快照，不是永久不变量：任务 2.x 瘦身后本断言改为「≤ 7,000 并与该基线比对」，代码注释中已写明该演变，常量命名取 `PRE_CHANGE_BASELINE_CHARS`。
- 既有 `· 工具定义常驻成本预算（≤ 16,384 字节）` 的 describe 是另一口径（仅 `parameters` 序列化长度、16,384 上限），本任务不动它。
- 因不得改 `src/**`，测量函数落在该 spec 文件内并 `export`，供任务 2.x / 7.1 在同一文件内复用。

## 验证方式

- RED/GREEN 命令与输出落盘到 `task-back/impl-1.3.log`，本目录 `impl-1.3.md` 记录结论与行号证据。
