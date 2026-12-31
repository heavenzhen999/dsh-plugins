---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md
---

## 变更摘要

- `docs/limits/figma-mcp.md` 状态判据条目（原 120-121 两行）就地改写为契约 C7：黄档「桥已起但插件未连」已于 2026-12-08 实测取到，「已连接」绿档待 `E-01` 一次真机读数。
- 原文跨行的「未实测，待 S13（E-04 黄档读数）」删除，句子并入 120 行，文件行数 132 → 131。
- 保留：四态枚举、「不逐个核对上游工具清单」结论、`不修的理由` 全句（上游工具清单是上游实现细节）与「静默失效」后果。
- 未改：1.2 落位句、3.1 Connectors 条、3.2 主动取舍条、同节其它 6 条条目；未改 tasks.md、spec 文档；未提交。

## 证据明细

- 改动位置：`docs/limits/figma-mcp.md:120`（单行）；`git diff --stat` = 1 file changed, 1 insertion(+), 2 deletions(-)，仅此一处 hunk。
- RED（改前）：`s13=1 e04=1 d1208=0 lvdang=0`；节内条目数 `items=7`、`不修的理由=7`、`total_lines=132`；命中行 `121:  未实测，待 S13（E-04 黄档读数）。`
- GREEN（改后）：`s13=0 e04=0 d1208=1 lvdang=1`；节内条目数 `items=7`、`不修的理由=7`、`total_lines=131`；唯一命中行为 `120: ...「桥已起但插件未连」黄档已于 2026-12-08 实测取到；「已连接」绿档待 E-01 一次真机读数。`
- 条目数口径：`awk 'NR>=112 && NR<=124' | grep -c '^- \*\*'`（改前 7）；改后行号整体前移 1，取 `NR>=112 && NR<=123` 同口径仍为 7。
- 判据命令：
  - `grep -nE '未实测，待 S13|E-04 黄档读数|2026-12-08|绿档' docs/limits/figma-mcp.md; echo "s13=$(grep -c '未实测，待 S13' docs/limits/figma-mcp.md) e04=$(grep -c 'E-04 黄档读数' docs/limits/figma-mcp.md)"`
  - `git diff -- docs/limits/figma-mcp.md`
- 原始输出落盘：`/tmp/red-4.1.log`、`/tmp/green-4.1.log`（未纳入版本库）。
- 契约对照：C7 句逐字采用 `「桥已起但插件未连」黄档已于 2026-12-08 实测取到；「已连接」绿档待 E-01 一次真机读数`（含前端连接成分「。」，无改写）。
- 对应需求：6.1（写明黄档已取、绿档待取）、6.2（「待 E-04 黄档」归零）、6.4（不修理由与后果保留，条目数不变）；对应设计：C7 行、U8/U9 `docs/limits` 回填节。
