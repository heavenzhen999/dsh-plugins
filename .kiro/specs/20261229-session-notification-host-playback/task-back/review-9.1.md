---
STATUS: APPROVED
TASK: 9.1
RC: 0
EVIDENCE: task-back/review-9.1.log
---

## 审查依据

本轮为整改后复评。仍对照 `requirements.md` 5.1、5.4、5.5、5.7、5.8、5.9、5.10、5.11、8.4；`design.md` 的 `SystemNotifier`、`ReminderProtocol`、`SessionTitleLookup`、Data Models、Error Handling、Testing Strategy（`system-notifier.spec.ts`）；`tasks.md` 任务 9.1 与 `_Boundary: SystemNotifier_`。实际复阅：

- 最新 `git diff`：仅 `packages/dsh-session-notification/src/host/behaviors/system-notifier.ts`（+66/-18）与 `tests/host/behaviors/system-notifier.spec.ts`（+389/-18）有源码改动；另见未跟踪的 `task-back/impl-9.1.md`、`review-9.1.md`。`tasks.md`、共享协议、`session-title.ts`、`dispatcher.ts`、`host/index.ts`、客户端均未改动。
- 复阅 `system-notifier.ts` 完整改动：相较上轮，唯一新增为 `powershellQuoted`（`value.replaceAll(/[\u2018\u2019\u201A\u201B]/g, "'").replaceAll("'", "''")`）及 `powershellToastScript` 对 title/body 改用它；其余逻辑未变。
- 复阅测试改动：新增 `Electron 通知无标题时三类事件回落固定标题位与固定正文`（`eventKinds` 循环）；osascript 用例追加 `script` 不含原始 title/body 的显式断言；新增 `PowerShell 把四类弯单引号归一为 ASCII 单引号并双写`（循环 U+2018/U+2019/U+201A/U+201B，断言归一后双写正文进入脚本、原始未转义正文/原始标题不进入脚本、脚本不含四类弯单引号）。
- 复阅整改 RED 日志 `task-back/impl-9.1-remediation-red.log`：`Tests 1 failed | 45 passed (46)`，失败即弯单引号用例（PowerShell 收到未归一弯引号），与整改目标直接相关。更新报告 `impl-9.1.md` 与上轮审查记录一致。

## 机械检查结果（复跑）

- 单文件：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/system-notifier.spec.ts --maxWorkers=1` → RC=0，46 passed。
- 包全量：`pnpm -C packages/dsh-session-notification test` → RC=0，25 files / 516 passed。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- oxlint（两改动文件，`--deny-warnings`）→ RC=0，0 warnings / 0 errors。
- `node scripts/check/r-host/index.mjs` → RC=0，`check:host 通过（扫描 6 项）`。
- 占位标记（TBD/TODO/FIXME/HACK/XXX）：CLEAN。
- 密钥/凭据模式：CLEAN。
- 边界：WITHIN（仅 SystemNotifier 实现与测试；task-back 为报告产物）。
- 边界审计：CLEAN（`powershellQuoted` 为文件内私有函数，无新依赖、无跨边界耦合）。
- RED 阶段：VERIFIED（初次 RED 13 failed/31 passed；整改 RED 1 failed/45 passed）。

## 原 Critical 关闭确认

- 上轮发现：Windows PowerShell toast 仅双写 ASCII `'`，U+2018–U+201B 弯单引号可截断 `CreateTextNode('...')` 注入。
- 现实现：`powershellQuoted` 对 title 与 body 先把 U+2018/U+2019/U+201A/U+201B 全部归一为 ASCII `'`，再双写为 `''`；归一在规范化标题进入 `notificationBody` 后仍安全（弯引号不改变正文结构，只转为转义后的 ASCII 单引号）。
- 负例测试覆盖全部四类弯单引号，且断言脚本不含任何弯单引号字符、不含原始标题与原始未转义正文；ASCII `'` 既有负例保留。原注入面已关闭。
- osascript 仍为 `\\`/`\"` 转义且测试显式断言原始 title/body 不入命令；terminal-notifier 与 notify-send 走参数数组无 shell 插值；标题/正文仍只由 `NOTIFICATION_TITLE`、`notificationBody` 与规范化标题构成，不读取消息正文/凭据。
- 上轮 Suggestion（Electron 无标题三类循环）已补齐；无新引入问题、无越界改动。

## 结论

原 Critical 阻断项已按 REMEDIATION 收敛，整改限于 `SystemNotifier` 边界内；所有必需验证命令在本轮独立复跑均 RC=0，测试与 spec 契约一致，接受任务 9.1。
