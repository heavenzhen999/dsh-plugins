# 读取索引

本 feature 生命周期内每份规格文档整读一次，其后按区间取；派子代理时给本文件路径，不让子代理各自整读。
行号以 2026-11-21 的工作树为准（design.md 783 行 / requirements.md 107 行 / tasks.md 398 行）。

## requirements.md（107 行）

| 节 | 行区间 |
|---|---|
| 引言 | 5 |
| 边界上下文（范围内 / 范围外 / 相邻期望） | 7–11 |
| 需求 1 编辑器名册与图标自持（1.1–1.7） | 15–27 |
| 需求 1 终端分别成行（1.8）；无具体终端时保留泛化行（1.9） | 28–29 |
| 需求 2 启动实现自持（2.1–2.5） | 31–41 |
| 需求 3 工作区菜单编辑器行单开关（3.1–3.7） | 43–55 |
| 需求 4 默认项可见默认态与回落（4.1–4.5） | 57–67 |
| 需求 5 自定义命令区块下线（5.1–5.4） | 69–78 |
| 需求 6 复制目录文案（6.1–6.3） | 80–88 |
| 需求 7 跨插件菜单一致（7.1–7.2） | 90–97 |
| 需求 8 文档与版本口径（8.1–8.3） | 99–107 |

## design.md（783 行）

| 节 | 行区间 |
|---|---|
| 概览 / Goals / Non-Goals | 3–30 |
| 边界承诺：This Spec Owns / Out of Boundary / Allowed Dependencies | 31–59 |
| Revalidation Triggers | 60–70 |
| Overrides（与 `20261110-qoder-builtin`） | 71–85 |
| 架构：Existing Analysis / Pattern & Boundary Map / Tech Stack | 86–165 |
| 文件结构计划：Directory Structure / Modified / 删除的文件 | 166–253 |
| 系统流程：会话头菜单 | 256–286 |
| 系统流程：图标取用 img 优先 → 线稿兜底 | 287–315 |
| 系统流程：工作区菜单注入门（双布尔） | 316–329 |
| 需求可追溯性（1.1–8.3 逐条 → 组件/接口/流程；1.8、1.9 在 341–342） | 330–372 |
| 组件与接口 · shared 域（EditorCatalog） | 392–438 |
| 组件与接口 · host 域（EditorRuntime / EditorsRoute / OpenEditorRoute / IconStore / IconRoute） | 439–558 |
| 组件与接口 · client 域：AppRoster（终端条件剔除唯一判据） | 561–582 |
| 组件与接口 · client 域：EditorIcon | 583–614 |
| 组件与接口 · client 域：EditorsApi | 615–635 |
| 组件与接口 · client 域：OpenInAppMenu | 636–650 |
| 组件与接口 · client 域：WorkspaceMenuRows / WorkspaceMenuMount | 651–665 |
| 组件与接口 · client 域：SettingsCard | 666–679 |
| 数据模型（领域 / 逻辑 / 物理） | 680–718 |
| 错误处理（Strategy / Categories / Monitoring） | 719–745 |
| 测试策略（单元 / 集成 / E2E / 门禁 / 未覆盖与人工核验） | 746–783 |

## tasks.md（398 行）

| 节 | 行区间 | 状态 |
|---|---|---|
| 1–10（含 1.1–10.2） | 3–190 | 已勾 |
| 11 首轮收尾三票 | 192–194 | 已失效（不勾） |
| 12 图标取自本机应用（12.1–12.7） | 196–261 | 已勾 |
| 13 第二轮收尾三票 | 263–286 | 已失效（不勾） |
| 14 终端族按已装情况分别成行（14.1–14.5） | 288–333 | 待做 |
| 15 收尾：特性级校验（第三轮：15.1–15.3） | 335–355 | 待做 |
| Implementation Notes | 358–391 | 约束与教训 |
| 验证证据 | 393–398 | 本轮结论待 15.x 写回 |

## 本会话已确认的执行期事实

- 验证命令：`pnpm -C packages/dsh-open-in-editor test`（RC + 尾部）、`pnpm -C packages/dsh-open-in-editor typecheck`、仓库门禁 `pnpm check:all`（9 段）。
- 冒烟阻塞已解除：本机 PATH 无 `dsh`，但 DSH 检出 `~/Workspaces/deepseek-harness/apps/cli/lib/bin.js` 可执行（`--version` = 0.2.2-rc.2）；用 `/tmp/dsh-bin/dsh` 包装脚本 + `PATH=/tmp/dsh-bin:$PATH` 即可跑 `pnpm smoke`（需先 `pnpm -r build` 出 `lib/`）。
- task-back 命名沿用本 spec 既有约定：`impl-<任务号>.md`、`review-<任务号>.md`、`verify-<范围>.md`，命令原始输出落 `<阶段>-<任务号>.log`（不跟踪）。
