## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.2

- 结论：判定层新增已播请求记忆 `played: Set<string>`（键 `sessionId|kind|key`，容量 `MAX_PLAY_MEMORY = 10`，按插入序淘汰、命中不续命）；挂起派发收敛为单点 `dispatchPending`，首帧外新出现与常规差分两处共用；`completed` 边仍走 `dispatch`，不查重不写入；`MAX_SESSIONS` 淘汰算法未改
- 改动文件：`src/client/behaviors/engine.ts`（常量 + 记忆 + 查重单点 + 头部不变量注释就地改写）；`tests/client/behaviors/engine.spec.ts`（E7 / E16b 改预期为「同 key 不再发」，新增 E17 窗口内静默 / E18 窗口外再播 / E19 新 key 必播 / E20 命中不续命）
- 自检实测：`pnpm -C packages/dsh-session-notification typecheck` → TC_RC=0；`test` → TEST_RC=0；15 文件 / 208 用例全过（基线 204，+4，无删断言）
- RED 记录：先只改测试跑一次 → RC=1，5 红（E7 `['approval','approval']`≠1、E16b、E17 各多播一次、E18 `MAX_PLAY_MEMORY` 未导出、E20），实现落地后全绿
- 残留风险：窗口外同 key 重现会再播一次，与需求 2.2 的「短暂缺席后重现不再播」在窗口外为已知边界，已由 E18 钉住，需按 design.md 在 limits 登记（任务 4）
