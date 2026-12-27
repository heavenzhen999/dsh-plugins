# Task Brief · 6.1 版本 0.4.3 lockstep

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 6.1 |
| 原文 | 版本 0.4.3 lockstep：版本号在全部展示与上报位置同步为 0.4.3；可观察完成：版本断言通过 |
| 需求 | requirements.md 5.1（README 版本行显示 0.4.3）、5.2（所有对外展示或上报版本号的位置一致为 0.4.3）、5.3（限制文档「对应当前版本」为 v0.4.3） |
| 设计 | design.md Components and Interfaces › DocsAndVersion（README、限制文档、版本常量、桥握手信息统一为 0.4.3） |

## lockstep 点位（grep 复核后的实际清单）

| # | 位置 | 现值 | 角色 |
|---|---|---|---|
| 1 | `packages/dsh-figma-mcp/package.json` `version` | `0.4.2` | 唯一真源 |
| 2 | `packages/dsh-figma-mcp/src/version.ts` 行 19 注释 + 行 20 字面量 | `0.4.2` | 运行时对外版本 |
| 3 | `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts` `CLIENT_INFO.version` | `0.4.2` | 桥握手上报 |
| 4 | `packages/dsh-figma-mcp/tests/version.spec.ts` 字面量回归期望 | `0.4.2` | 咬合断言（RED 落点） |
| 5 | `packages/dsh-figma-mcp/README.md` 行 3 版本行、行 166 settings 片段首行注释 | `v0.4.2` ×2 | 对外展示 |
| 6 | `docs/limits/figma-mcp.md` 行 3「对应当前版本」 | `v0.4.2` | 对外展示 |

## 明确不改的点位

- 根 `README.md`：无本包版本字面量；版本号一律取自 `PLUGIN_VERSION.version`（根 README 行 138 已声明），故无展示位。
- `packages/dsh-figma-mcp/lib/**`：`packages/dsh-figma-mcp/.gitignore` 已忽略 `lib/`，是 `tsc` 构建产物，由 build 重新生成，不手改。
- `pnpm-lock.yaml`：importer 段只记录依赖 specifier，不记录工作区包自身版本，无需改动。
- 客户端卡头 `名称 v版本` 走 `PLUGIN_VERSION.version` 动态渲染，无字面量。

## 红线

- 不改任何功能代码（参数、工具面、行为），仅版本字面量与文档展示位。
- 不改 `tasks.md`、不提交。

## 完成定义

- RED：`tests/version.spec.ts` 期望先改为 `0.4.3`，在 package.json 仍为 `0.4.2` 时跑 `pnpm -C packages/dsh-figma-mcp test` 记录失败。
- GREEN：其余点位同步 `0.4.3` 后 `test` RC=0、`typecheck` RC=0。
- 复核：`grep -rn '0\.4\.2' packages/dsh-figma-mcp docs/limits/figma-mcp.md README.md` 只剩构建产物 / 无关第三方版本，逐条说明。
