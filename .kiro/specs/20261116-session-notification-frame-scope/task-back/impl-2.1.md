## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.1

- 结论：帧只承载主会话——成帧写出行前丢弃 `origin !== 'main'` 的行；`kindOfPending`、挂起字段构造与 `origin` 三态判定口径未改
- 改动文件：`src/client/behaviors/status-frame.ts`（过滤点 + 注释就地改写）；`tests/client/behaviors/status-frame.spec.ts`（子代理 / 列表缺失 / 行值 undefined 三条改为「不出现在帧中」，补「一主会话 + 若干子代理」用例）；`tests/client/client-inject.spec.ts`（仅 G4/G5 两条帧断言 + 文件头一句契约描述）
- 自检实测：`pnpm -C packages/dsh-session-notification typecheck && pnpm -C packages/dsh-session-notification test` → RC=0；15 文件 / 204 用例全过（基线 203，+1；`status-frame.spec.ts` 独跑 20/20，0 条 TS 错误）
- RED 记录：先改帧构建 4 条断言 → 4 红（RC=1，失败原因均为非主行仍在帧中）；G4/G5 旧断言在旧实现下同理必红，实现落地后全绿
- 残留风险：`StatusRow.origin` 输出恒为 `'main'`，`subagent` / `unknown` 仅作内部判定值；宿主新增 `origin` 取值时仍走「非 subagent 即 main」，需按 design.md Revalidation Triggers 复核
