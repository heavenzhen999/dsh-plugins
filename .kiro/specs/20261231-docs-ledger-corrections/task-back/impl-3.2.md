---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要
- `docs/limits/figma-mcp.md:115`（第 115 条内）就地补 C5 句式：`这是主动取舍：tools/pre-execute 只保留委托、不拦截本包工具，写操作一律放行。`
- 插入位置：`不再驱动弹窗。` 之后、`撤销手段只有 Figma 自身的 undo 栈。` 之前，原后果句完整保留。
- 未新建条目、未重排该节、未改动该文件其它条目（3.1 的 Connectors 条、1.2 的落位句保持原样）；未改 tasks.md 与 spec 文档；未提交。

## 证据明细
- RED（改前）：`grep -c '主动取舍' docs/limits/figma-mcp.md` = 0；`grep -n '主动取舍\|撤销手段'` 仅命中 115 的「撤销手段」；`## 已知功能缺口（不修的理由）` 节（112–125 行）行首 `- **` 条目数 = 7。
- GREEN（改后）：`grep -c '主动取舍'` = 1，命中行 = 115，落在该节内；节内条目数 = 7（不变）；`grep -n '撤销手段'` 仍命中 115，句尾「撤销手段只有 Figma 自身的 undo 栈。」原样保留。
- `git diff --stat`：1 file changed, 1 insertion(+), 1 deletion(-)，唯一改动行即 115。
- 观测命令：`grep -n '主动取舍' docs/limits/figma-mcp.md; grep -n '撤销手段' docs/limits/figma-mcp.md; awk 'NR>=112 && NR<126' docs/limits/figma-mcp.md | grep -c '^- \*\*'; git diff -- docs/limits/figma-mcp.md`，全部 RC=0。
