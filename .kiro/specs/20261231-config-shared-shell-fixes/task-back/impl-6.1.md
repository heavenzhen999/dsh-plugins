---
STATUS: READY_FOR_REVIEW
TASK: 6.1
RC: 0
EVIDENCE: task-back/verify-geometry.md
---

## 变更摘要

1. 本任务为人工量测类任务（design.md Non-Goals 明写「不做像素级自动回归：测试环境无布局引擎，几何只做人工量测」），**无 TDD 红阶段**：没有新增或改动的测试文件，RED_PHASE_OUTPUT 记为「不适用」。
2. 隔离实例起于 `/tmp` 下的临时 `DSH_HOME`、profile `geom`、端口 3083（起前 `lsof` 为空），加载本轮 `pnpm -r build`（RC=0）产物，其中含任务 3.1 的改动：提示文案为空的字段行不再创建提示位节点。
3. 按基线 §3 的同一位点、§9 的判读口径重测声音提醒页「音量」行：**A = 12.00px、B = 17.25px**，`borderTopWidth` = 1.00px，故 **U = A = 12.00**、**L = B − 1.00 − 4.25 = 12.00**，两侧留白 12 / 12 等距，达成需求 1.4 与 SC-3。改动前为 U 18.00 / L 12.00，差额 6.00px 即空提示位占用的壳 `row-gap`。
4. 只写证据文件，未改任何源码 / 文档 / `tasks.md`，未创建提交；截图落 `tmp/<feature>/screenshots-geometry/`（被根 `.gitignore` 的 `/tmp/` 覆盖，不入库）。

## 证据明细

| 项 | 位置 |
| --- | --- |
| 读数、量测方法、截图路径（正式证据） | `task-back/verify-geometry.md` |
| 原始读数记录（六段测量记录 + 判读） | `task-back/impl-6.1.log`（60 行，`*.log` 属忽略规则、不入库） |
| 改动前对照对象 | `task-back/verify-geometry-baseline.md` §1 / §4 / §9 |
| 截图 | `tmp/20261231-config-shared-shell-fixes/screenshots-geometry/session-notification.png`（1200×1965 px ＝ 逻辑 600×982.5，DPR 2） |

改动前后并列读数：

| 读数 | 改动前（基线） | 改动后（本轮） | 差 |
| --- | --- | --- | --- |
| A（控件底 → 分隔线外沿顶） | 18.00 | 12.00 | −6.00 |
| B（分隔线外沿顶 → 下一行标签盒顶） | 17.25 | 17.25 | 0.00 |
| 实测线宽 | 1.00 | 1.00 | 0.00 |
| U = A | 18.00 | **12.00** | −6.00 |
| L = B − 线宽 − 4.25 | 12.00 | **12.00** | 0.00 |

- 分解佐证（逐项实测）：控件 `input[data-settings-slider]` top 489.98 / bottom 513.98 与基线完全一致（行及以上零位移）；壳 `row-gap: 6px`、`padding: 12px 0` 未变，壳内**无** `p[data-settings-field-hint]` 节点（基线时期该节点存在、高 0.00）；分隔线为「完成」事件组容器 `div.KhFzGG_eventGroup` 的 `border-top`，顶边 525.98（＝行底）；下一行「完成」标签盒顶 543.23 ＝ 525.98 + 1.00 线宽 + 12.00 `rowHead` padding-top + 4.25 标签 leading。
- 交叉复核：两套独立 headless Chrome 159 × 两种视口（1512×900、1512×1600）、DPR 2、深色主题（body 底 `rgb(21,21,23)`），四种组合 A / B 逐项完全一致（差异 0）。
- 环境与构建：`dsh 0.4.0-rc.2`（与基线同版本）；worktree 内 `pnpm -r build` RC=0；起实例前 `lsof -nP -iTCP:3083 -sTCP:LISTEN` 为空。
- 需求逐条对应：1.4「分隔线上下两侧留白相等」→ U = L = 12.00（SC-3 的 12 / 12），A 由 18.00 收到 12.00，B 与线宽不变。
- 边界自查：`git status --porcelain` 仅新增 `task-back/impl-6.1.md`、`task-back/verify-geometry.md` 两项（`task-back/impl-6.1.log` 命中 `*.log` 忽略规则，不出现在 `git status`）；未改 `tasks.md`、未动源码与 docs、无提交；量测用的隔离实例与 `/tmp` 临时目录（`/tmp/dsh-geom-after`、`/tmp/chrome-geom61b`）已清理，`~/.dsh` 与 `~/.dsh-plugins-workspace` 未触碰。
- 遗留：其余七页的几何回归属任务 6.2；本文件只覆盖 SC-3 主位点。
