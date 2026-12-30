---
STATUS: APPROVED
TASK: 7.1
RC: 0
EVIDENCE: task-back/review-7.1.log
---

## 变更摘要（裁决）

独立复核通过。按任务约束**未重跑** `pnpm check:all`，只读既有证据 + 当前 git 状态 + 代码/文档实读；命令原件见 `review-7.1.log`。

1. **证据首末行真实**：`validate-full.log` 末行为 `check:all 通过（15 项）`，该串只在 `scripts/check-all/run.mjs:78` 打印（`failed.length===0` 分支才走到），等价 `RC=0`；全文仅 1 处 `FAIL`，落在 log:113 的**否定用例标题**（figma-mcp「同一断言 FAIL」），非失败记录。报告首段 `RC=0 失败清单=无`、末行 `RC=0` 与 log 一致。
2. **当前代码 15/15 成立**：`scripts/check-all/gates.mjs` 现有 15 个 gate，名称与顺序（`lint`…`build`）与 log 的 15 个 `=== … ===` 段逐项同序同数，证据之后未增删 gate，不存在「证据里 15、代码里已改」的漂移。
3. **新鲜度**：HEAD=`e466ddb`（02:53:18），log 02:57（包测试 `Start at 02:56:50`）、报告 03:00:28；`git status --porcelain` 仅列未跟踪的 `validate-full.md`（`.log` 按惯例被忽略）。证据产生后无代码改动，判「新鲜」成立。
4. **套件计数自洽**：log 求和 9 包 / 295 文件 / 5858 用例，本包 24 文件 / 452 用例（log:711-712），与报告 §1 逐项相同。
5. **45 个需求 ID 无漏项**：矩阵 45 行，ID 集合与 requirements 1.1–8.4 全集逐一相等（无缺无多）；机械校验全部被引文件存在、行号均未越 EOF、每行都有实现位与测试位。语义抽检 6 处均对得上：`reminder-engine.ts:355-363`（`armBackground` 30 秒上限）、`:465-479`（非根活动只 `reconcileWaiting`、不建候选）、`:315-316`（`jobsAvailable=false` 读作 0）、`reminder-engine.spec.ts:602`（按间隔持续提醒）、`:837`（配置热更新 describe）、`dispatcher.spec.ts:68`（同角色两连接只收一份帧）。
6. **F1 真源已落到当前代码**：唯一真源 `shared/reminder-types.ts:80-87`；`host/behaviors/system-notifier.ts:12` 只留共享导入、`:186`（defaultText）与 `:332`/`:353`（平台命令参数）取共享常量，`const APP_NAME` / 本地 `NOTIFICATION_BODIES` 计数为 0；锁步用例 `system-notifier.spec.ts:444` 按三种事件逐一对比 `NOTIFICATION_BODIES`，任一侧漂移即红。
7. **设计对齐结论可信**：计时常量落 `reminder-types.ts:59-63`（250 / 1200 / 30_000）；`design.md:648` 的 `z.union([...])` 口径与 `host/behaviors/config.ts` 的实现与用例一致；design 点名的 `config-runtime.ts`、`event-stream.ts`、`quiet-hours-editor.*` 在 File Structure Plan 与代码两侧都在；README / README.en 字段表 9 行与 `CONFIG_DEFAULTS` 默认值逐项相同；`ISessions.open(id)` 在 `@deepseek-ai/dsh-client-runtime` 契约（`contract/sessions.d.ts:35`）确有声明确认点击路径非悬空；`dependencies` 仍只有 `schemastery`。
8. **7.2 未被隐藏**：§4「未在本环节执行的部分」与 §5「7.2 待核对项」两处点名五项运行时冒烟未执行、归 7.2 范围，并声明 GO 只覆盖 7.1 四项；未把未执行项写成已通过。

## 机械检查

| 项 | 命令/取法 | 结果 |
| --- | --- | --- |
| 全量套件 | 读 `validate-full.log`（未重跑） | `check:all 通过（15 项）`，等价 `RC=0` |
| 失败清单 | `grep -c FAIL` | 1 命中，均为否定用例标题（log:113） |
| gate 一致性 | `grep -c "name: '" scripts/check-all/gates.mjs` | 15，与 log 15 段同序 |
| 新鲜度 | commit 时间 vs 证据 mtime vs `git status --porcelain` | 无代码改动，判新鲜 |
| 占位标记 | `e466ddb` 改动文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | 仅 1 命中，位于 `review-3.2.md` 对扫描脚本的自述文本，非新占位 |
| 密钥 | 同批改动文件 | 0 命中 |
| 边界 | `e466ddb` 改动面 | 生产代码仅 `system-notifier.ts` + 其 spec，其余为 3.2 回执回写，属 F1 整改范围内 |
| RED/证据 | 7.1 为验证类任务 | N/A |

## 发现

- **S1（Suggestion）**：§4「design §Testing Strategy 列出的 12 个测试文件全部存在且全绿」的**归属表述**不准。design 按文件名只点名 10 个 spec（`design.md:669-679`），另有 `:693` 提到 `engine.spec.ts` / `status-frame.spec.ts` 两个**已删旧件**（4.3 提交说明已标替代位置）；报告把 2 个集成 spec（`host-playback-notification` / `host-entry`）算进了 design 清单，而同节组件表又写明那两个旧 spec「已不存在」。计数本身（12 个存在且全绿）成立，建议改写为「design 点名 10 个 + 集成面 2 个」。不影响设计对齐结论。
- **S2（Suggestion）**：§3「计时窗口 250 / 1200 / 30000」的文档列引了 `README:59`，但 README:59 只写「最长等 30 秒」一项，250 / 1200 仅见 `docs/limits/session-notification.md:15-16` 与内部契约:12；引证略宽，宜收窄为「limits:15-16、内部契约:12（README:59 仅 30 秒项）」。
- **S3（Suggestion）**：2.3 与 5.7 两行的实现位是**整文件引用**（`signal-source.ts`、`reminder-engine.ts` 无行号），可复核性弱于其余 43 行；建议补 `pending` 信号构造与判定入口的行号。
- **FY1（FYI）**：上一轮 7.1 驳回（F1 文案两份真源）没有 `review-7.1.md` 落盘，`e466ddb` 直接以「7.1 整改」提交。本文件补齐回执链路；提交时宜与 `validate-full.md` 一并暂存。
- **FY2（FYI）**：`e466ddb` 顺带回写了任务 3.2 的 `impl-3.2.md` / `review-3.2.md`（跨任务文档），内容与 F1 整改同源、未与新代码矛盾，记录以便追溯。
- **FY3（FYI）**：7.1 判 `GO` 是对任务边界的正确切分（运行时冒烟属 7.2 要件），但 7.2 的五项冒烟不得以本报告替代；`FEATURE_GO` 仍需 7.2 逐项一线证据。

## 复核结论

`APPROVED`。无 Critical / Important 级发现；三条 Suggestion 为证据精确度改进，不改变四项目标（全量套件、需求覆盖、跨任务一致性、设计对齐）的结论。
