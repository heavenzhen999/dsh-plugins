---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- 五份 limits 共 7 处落位子句统一为 C1 措辞「由宿主渲染在包详情页 Settings 页签、Components 之前」，逐处替换，未整篇重写。
- cost-panel 1 处（`:135`）、open-in-editor 2 处（`:12`、`:77`）、git-worktree 1 处（`:20`）、open-design-mcp 2 处（`:34`、`:43`）、figma-mcp 1 处（`:130`），与 design.md File Structure Plan 的 U1 行逐行一致。
- 每处只换落位子句：槽 key、配置命名空间 NS、卡序与归属/落位由宿主决定、包内不自绘卡头、包内不传卡片标识/排序字段等既有事实原样保留；open-in-editor 的 `workspace.rename`、figma 的未实测条目、Connectors 条目均未触碰。
- 逐文件判据转绿：旧句老计数 0/0/0/0/0，新句 1/2/1/2/1，五份合计 7；加契约文档（`:10` 已有 1 处，非本任务文件面）合计 8。
- `git diff --stat`：5 files changed, 7 insertions(+), 7 deletions(-)，等于 7 处单行替换、无附加行。

## 证据明细

RED（改前，逐文件 `old` = `grep -cE '描述与行列表之间|简介与行列表之间'`，`new` = `grep -c 'Settings 页签、Components 之前'`）：

```
docs/limits/cost-panel.md old=1 new=0
docs/limits/open-in-editor.md old=2 new=0
docs/limits/git-worktree.md old=1 new=0
docs/limits/open-design-mcp.md old=2 new=0
docs/limits/figma-mcp.md old=1 new=0
```

GREEN（改后，同一命令）：

```
docs/limits/cost-panel.md old=0 new=1
docs/limits/open-in-editor.md old=0 new=2
docs/limits/git-worktree.md old=0 new=1
docs/limits/open-design-mcp.md old=0 new=2
docs/limits/figma-mcp.md old=0 new=1
five_total=7   # 五份合计
contract=1     # docs/projects/配置页整包配置槽契约.md:10，属其它任务，仅作合计 8 的读数
```

改动位置（`git diff -U0` 的 hunk 头，替换行号 = 原行号）：

| 文件 | 行 | 旧落位子句 | 新落位子句 |
| --- | --- | --- | --- |
| `docs/limits/cost-panel.md` | 135 | 由宿主渲染在该详情页的简介与行列表之间 | 由宿主渲染在包详情页 Settings 页签、Components 之前 |
| `docs/limits/open-in-editor.md` | 12 | 包详情页在描述与行列表之间渲染 `plugins.bundle.config` | `plugins.bundle.config` 由宿主渲染在包详情页 Settings 页签、Components 之前 |
| `docs/limits/open-in-editor.md` | 77 | 渲染在包详情页描述与行列表之间 | 由宿主渲染在包详情页 Settings 页签、Components 之前 |
| `docs/limits/git-worktree.md` | 20 | 渲染在包详情页描述与行列表之间 | 由宿主渲染在包详情页 Settings 页签、Components 之前 |
| `docs/limits/open-design-mcp.md` | 34 | 卡渲染在包描述与行列表之间 | 卡由宿主渲染在包详情页 Settings 页签、Components 之前 |
| `docs/limits/open-design-mcp.md` | 43 | 渲染在包详情页描述与行列表之间 | 由宿主渲染在包详情页 Settings 页签、Components 之前 |
| `docs/limits/figma-mcp.md` | 130 | 渲染在包详情页描述与行列表之间 | 由宿主渲染在包详情页 Settings 页签、Components 之前 |

`git diff --stat -- docs/limits/`：cost-panel 2 +-、figma-mcp 2 +-、git-worktree 2 +-、open-design-mcp 4 ++--、open-in-editor 4 ++--；合计 7 insertions / 7 deletions，无其它改动。
