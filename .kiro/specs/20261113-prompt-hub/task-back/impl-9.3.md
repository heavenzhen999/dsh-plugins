---
STATUS: DONE
TASK: 9.3
RC: 0
EVIDENCE: task-back/verify-full.md
---

## 变更摘要

1. 跑一次整包门禁 `pnpm check:all`（9 项：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），RC=0，落盘为本 feature 唯一的全量读数。
2. 证据两件：`task-back/verify-full.md`（四行 YAML + 失败清单「无」+ 逐项计数 + test 分项 10 包表）；`task-back/verify-full.log`（原始输出 + `RC=` 行 + `# lint RC=0` 行，不入库）。
3. 人工项清单 `task-back/manual-verify.md`：票面六项（同宽贴合 / 焦点循环 / 剪藏 / 润色替换 / 按钮挂摘 / 并存不重叠）按「项目 / 为什么单测测不了 / 复核步骤 / 需求 ID」四列写全，另补两条已知人工项（真浏览器 `mousedown` 先折叠选区的剪藏浮标风险、真机并存截图），每项给可执行的点击与量测步骤。
4. 附注落码点口径核对（8.2 复核 F-6）：`polish.ts:242` 12000、`clip-action-capture.ts:49` 8000、`prompt-entry.ts:32` 40 三处同为码点 + 闭区间不截 + `slice().join()`，一致，未改实现。
5. 清掉 `packages/dsh-prompt-hub/tests/client/index.spec.ts` 两个 `describe` 标题里的历史坐标（只改标题文本，断言未动），改后 `pnpm lint` 仍 RC=0。

## 证据明细

- `task-back/verify-full.md`：RC=0，失败清单「无」，9 项逐项计数，test 分项 10 包 4147 passed / 0 failed。
- `task-back/verify-full.log`：`pnpm check:all` 原始输出，末尾 `RC=0` 与 `# lint RC=0`（`.log` 不入库）。
- `task-back/manual-verify.md`：8 项人工项 + 码点口径核对表。
- 代码改动：`packages/dsh-prompt-hub/tests/client/index.spec.ts` 两行 `describe` 标题。
- 未改 `tasks.md` / `design.md` / `task-back/decisions.md`；未新增依赖；无无关重构。
