---
STATUS: APPROVED
TASK: 9.5
RC: 0
EVIDENCE: task-back/review-9.5.log
---

## 审查依据

复评对象：任务 9.5 整改后的当前工作树。对照 `requirements.md` 的 3.7、3.10、5.8、5.9、5.11；`design.md` 的 `File Structure Plan`、`Testing Strategy` 及 `ReminderProtocol` / `ReminderEngine` / `SessionTitleLookup` / `SystemNotifier` / `NotificationBridge` / `HostSignalSource` 契约；`tasks.md` 任务 9.5（`Docs, ReminderProtocol, SystemNotifier, NotificationBridge`）。实际复阅最新 `git diff`（10 文件，+112/-108）、todo 文档正文与 4 个测试文件的 diff，并独立复跑全部验证命令。

## 机械检查（独立复跑）

- `pnpm -C packages/dsh-session-notification test -- --maxWorkers=1` → RC=0，25 files / 548 tests passed。
- `pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- `pnpm check:repo` → RC=0；`pnpm check:docs` → **RC=0**（扫描 12 项）；`pnpm fmt:check` → **RC=0**（1109 文件）；`pnpm lint` → RC=0；`git diff --check` → RC=0。
- 原两项失败已关闭：`docs/todo/20270101-session-notification-premature-completion.md` 已符合 R-DOCS-TODO-FILE（第 1 行 `# 已裁决：…`、第 3 行状态行、第 4 行 `> 类型：议题 ｜ 落点：无（…）`，5 节且前四节为 前因/现状/需要考虑的点/候选选项、第五节 裁决）；4 个测试文件通过 `oxfmt --check`。
- 测试语义未变核实：对 4 个文件逐一取 `HEAD` 版本经 `oxfmt` 格式化后与当前工作树版本 `diff`，四个文件均 `FMT_EQ=YES`（纯格式变动，无逻辑/断言改动）。

## 文档与实现一致性

1. 4 份文档（README 中英、内部契约、limits）仍与实现一致：初始 250/1200 ms 不变；后稳定期固定 `POST_WAIT_SETTLE_MS = 1200`；按 `jobId` 记入 `timedOutJobIds` 排除、超时后新任务仍等待；等待/后稳定期主会话重新运行取消；固定标题位 `DeepSeek Harness`、三类带标题模板、`notificationBody` 缺失/空串回落固定文案、通知标题不影响声音；无过时口径残留、无本机绝对路径、无历史记录误改。
2. `src/shared/reminder-types.ts` 仅 `BACKGROUND_WAIT_TIMEOUT_MS` 注释一行改写，无行为变化；改动未越界（未改 `tasks.md`、未改生产行为、未提交）。
3. todo 文档整改保留全部正文（P0/P1/P2 方案、证据链、复现手法、决策记录均在，仅按议题骨架重排节次与标题），无内容丢失。

## 发现

无阻塞性发现。前次 REVIEW 的两项问题均已按 REMEDIATION 关闭；复评未发现新问题。FYI：测试文件格式改动与 todo 文档规范化为本增量文件的收尾，范围限于本任务允许范围。

## 结论

任务 9.5 的文档与实现一致、全部相关静态门禁与测试退出码为 0，整改完整且无越界。APPROVED。
