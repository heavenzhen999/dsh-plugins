---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要
- `docs/limits/prompt-hub.md` 第 57 行「与上游并存」条目的一条尾句改写为契约 C2。
- 删除 overlay 槽唯一性说法「该槽只有本包一个条目」。
- 写为「宿主 slash 菜单常驻同槽 order 0，本包浮层与它同槽共存」。
- 同段前半句「独立 item、order 12、与上游按钮不重叠」逐字保留，未改动。
- 判据：改前 该槽只有本包一个条目=1 / order 0=0 / order 12=2（RED）；改后 =0 / =1 / =2（GREEN）。
- 仅改这一行，其余文件（含 tasks.md、spec 文档）未动，未提交。

## 证据明细
改动前（RED，`grep -nE '该槽只有本包一个条目|order 0|order 12|slash 菜单' docs/limits/prompt-hub.md`）：

```
13:  ... 条目 id `prompt-hub-overlay`、order 12，与按钮各自独立）
57:  ... 浮层占 `conversation.input.overlay` 的 order 12，该槽只有本包一个条目。
old=1 o0=0 o12=2
```

改动后（GREEN，同一命令；RC=0）：

```
13:  ... 条目 id `prompt-hub-overlay`、order 12，与按钮各自独立）
57:  ... 与上游按钮不重叠、不互相遮挡；浮层占 `conversation.input.overlay` 的 order 12，宿主 slash 菜单常驻同槽 order 0，本包浮层与它同槽共存。
old=0 o0=1 o12=2
```

判据对照（design.md U2：`grep -c '该槽只有本包一个条目'` = 0；`grep -c 'order 0'` ≥ 1；`grep -c 'order 12'` ≥ 1）：

| 判据 | 期望 | 实测 | 结论 |
| --- | --- | --- | --- |
| `该槽只有本包一个条目` | 0 | 0 | 通过 |
| `order 0` | ≥1（任务卡口径 =1） | 1 | 通过 |
| `order 12` | 2（任务卡口径） | 2 | 通过（第 13 行 + 第 57 行） |

改动位置：`docs/limits/prompt-hub.md:57`（`git diff --stat` = 1 file changed, 1 insertion(+), 1 deletion(-)）。
契约 C2 文本「宿主 slash 菜单常驻同槽 order 0，本包浮层与它同槽共存」逐字采用；与 requirement 2.1/2.2/2.3 逐条对应。
