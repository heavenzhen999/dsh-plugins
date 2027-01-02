---
STATUS: DONE
TASK: 6
RC: 0
EVIDENCE: task-back/impl-6.md
---

## 变更摘要
- 只改 `.kiro/specs/20261203-config-migration-mid/ui-design.md` 第 17–19 行的「稿子节点」列，三行去掉 `.html#组件详情页`，改为稿文件名 + C9 失效标注，并在同处给出替代真源 `.kiro/specs/20261211-config-page-basics/design.md`。
- 表头、屏清单结构、覆盖矩阵、屏明细及其余行（含 20 行以上）零改动；未加列、未改列数（仍为 ID / 名称 / 稿子节点 / 需求覆盖 四列），各行「需求覆盖」列原样保留。
- C9 措辞与 5.1/5.2/5.3 已落地的台账口径逐字对齐：`该锚点已失效：原二级页由 20261211-config-page-basics 撤回，替代真源 .kiro/specs/20261211-config-page-basics/design.md`。
- 本任务未改 spec.json / requirements.md / design.md / tasks.md，未提交。

## 证据明细
RED（改前，第 1–30 行已读，表格在第 15–19 行）：

    $ echo "anchor=$(grep -c '#组件详情页' .kiro/specs/20261203-config-migration-mid/ui-design.md) ptr=$(grep -c '20261211-config-page-basics/design.md' .kiro/specs/20261203-config-migration-mid/ui-design.md)"
    anchor=3 ptr=0

GREEN（改后，同一命令）：

    anchor=0 ptr=3

C9 措辞核对（改后同一句在 3 行各出现一次）：

    $ grep -c '该锚点已失效：原二级页由 `20261211-config-page-basics` 撤回' .kiro/specs/20261203-config-migration-mid/ui-design.md
    3

改动行号（`git diff -U0`，唯一 hunk 为 `@@ -17,3 +17,3 @@`，三行分别为 17/18/19）：

    -| SC-01 | figma-mcp · 配置页 | `01-figma-mcp.html#组件详情页` | 1、2、3、4、5、6、7、8、10、11 |
    +| SC-01 | figma-mcp · 配置页 | `01-figma-mcp.html`（该锚点已失效：原二级页由 `20261211-config-page-basics` 撤回，替代真源 `.kiro/specs/20261211-config-page-basics/design.md`） | 1、2、3、4、5、6、7、8、10、11 |
    -| SC-06 | open-in-editor · 配置页 | `06-open-in-editor.html#组件详情页` | 1、2、3、4、5、6、7、9、11 |
    +| SC-06 | open-in-editor · 配置页 | `06-open-in-editor.html`（该锚点已失效：原二级页由 `20261211-config-page-basics` 撤回，替代真源 `.kiro/specs/20261211-config-page-basics/design.md`） | 1、2、3、4、5、6、7、9、11 |
    -| SC-09 | git-worktree · 配置页 | `09-git-worktree.html#组件详情页` | 1、2、3、4、5、6、7、11 |
    +| SC-09 | git-worktree · 配置页 | `09-git-worktree.html`（该锚点已失效：原二级页由 `20261211-config-page-basics` 撤回，替代真源 `.kiro/specs/20261211-config-page-basics/design.md`） | 1、2、3、4、5、6、7、11 |

口径依据：design.md `:172`（C9 行）、`:125`（U7b 行）、`:225-227`（U7a/U7b 锚点处理判据）、`:255`（D8 选定方案 A）；requirements.md `:66-67`（5.4、5.5）。
