# Task Brief · 6.2 工具面文档同步

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 6.2 |
| 原文 | 工具面文档同步：README 与限制文档工具数 6→5，删除旧入口条目；可观察完成：文档不再出现旧入口名 |
| 需求 | requirements.md 3.3（用户查阅项目文档与 README 的工具列表时，不再出现 `figma_approval_reset` 条目） |
| 设计 | design.md Components and Interfaces › 文档 › DocsAndVersion（README、限制文档、版本常量、桥握手信息统一为 5 个工具） |
| 承接评审遗留 | `src/behaviors/session-port.ts:16`、`:57` 注释仍以旧名举例；`src/index.ts:220` 注释只提「桥重挂与技能」 |

## grep 复核后的实际点位

### 工具数口径（6 → 5）

| # | 位置 | 现值 |
|---|---|---|
| 1 | `packages/dsh-figma-mcp/README.md:6` | 「模型用 6 个 `figma_*` 原生工具读写 Figma 画布」 |
| 2 | `packages/dsh-figma-mcp/README.md:64` | 「6 个工具由本包用 `ctx.tools.register` 原生注册」 |
| 3 | `packages/dsh-figma-mcp/README.md:109` | 「6 个 figma 工具照常注册」 |
| 4 | `packages/dsh-figma-mcp/README.md:130` | 「6 个工具从模型可见工具集中消失」 |
| 5 | `packages/dsh-figma-mcp/README.md:134` | 「除上述 6 个 `figma_*` 工具外」 |
| 6 | `packages/dsh-figma-mcp/README.md:142` | 「本包用它注册 6 个工具」 |
| 7 | `packages/dsh-figma-mcp/README.md:153` | 「只有本包注册的 6 个 `figma_*` 原生工具」 |
| 8 | `packages/dsh-figma-mcp/README.md:163` | 「注册 6 个 `figma_*` 工具」 |
| 9 | `docs/limits/figma-mcp.md:13` | 「插件加载失败，6 个工具全不出现」 |
| 10 | `docs/limits/figma-mcp.md:19` | 「插件加载即失败…6 个工具全不出现」 |
| 11 | `docs/limits/figma-mcp.md:24` | 「全部经由 6 个 facade 入口转发」 |
| 12 | `docs/limits/figma-mcp.md:50` | 「**6 个 figma 工具照常注册**」 |
| 13 | `README.md:16`（根 README） | 「Figma 读写：本机 Figwright 桥 + 6 个 figma_* 原生工具 + 设置卡」 |

### 旧入口条目（删除）

| # | 位置 | 动作 |
|---|---|---|
| 14 | `packages/dsh-figma-mcp/README.md:73` | 删除工具表整行 `figma_approval_reset` |
| 15 | `packages/dsh-figma-mcp/README.md:85` | 删除「`figma_approval_reset` 保留为兼容入口，调用无副作用。」一句 |
| 16 | `packages/dsh-figma-mcp/src/behaviors/session-port.ts:16` | 旧名举例改为不含旧名的表述 |
| 17 | `packages/dsh-figma-mcp/src/behaviors/session-port.ts:57` | 同上（改为 `forget` 清空放行记录） |
| 18 | `packages/dsh-figma-mcp/src/index.ts:220` | 注释补「工具面注册/注销」 |

## 明确不改的点位

- **上游计数口径不动**：117 / 107 / 24 读 / 82 写 / 33 覆写 / 8 删除 / 10 不放行 全部保留；只改「入口个数」这一个数。
- `docs/limits/figma-mcp.md` 的「工具面边界」表：档位表本就没有 `figma_approval_reset` 行，与 5 个实际入口已一致，只改表前的「6 个 facade 入口」。
- `packages/dsh-figma-mcp/README.md:18` 的会话级放行为描述若不含旧名/工具数则不动（grep 未命中）。
- `packages/dsh-figma-mcp/tests/**` 中的旧名断言：任务 3.1 / 6.1 留下的**回归断言**，是「旧入口不存在」的正面证据，保留。
- `历史计划归档`：历史计划归档（v0.2.0 / v0.3.0 / v0.3.3 当时的记录），不改写历史。
- `packages/dsh-figma-mcp/lib/**`：gitignore 的构建产物。
- 工具实现、参数 schema、版本号（0.4.3）、`tasks.md`：一律不动。

## 红线

- 只改文档与注释文本，不改任何工具声明、参数、行为、版本字面量。
- 不提交、不改 `tasks.md`。

## 完成定义

- RED：文档类任务无测试可先红（N/A）；取而代之的是改动前 grep 命中 2 处旧名（README）+ 2 处旧名注释（session-port.ts）。
- GREEN：`grep -rn 'figma_approval_reset' packages/dsh-figma-mcp docs/limits/figma-mcp.md`（排除 `lib/`、`node_modules`、`tests/`）为 0 行。
- 门禁：`pnpm -C packages/dsh-figma-mcp test` RC=0、`typecheck` RC=0、`oxlint` 改动文件 RC=0。
