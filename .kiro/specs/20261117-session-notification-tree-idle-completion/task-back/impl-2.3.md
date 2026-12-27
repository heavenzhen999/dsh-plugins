---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: /tmp/r23-test.log
---

## 变更摘要
- `engine.ts`：`SETTLE_MS=250` / `TREE_SETTLE_MS=1200`，`EngineDeps.schedule(ms, fn)` 注入式计时，`roots` 条目 `{ busy, origin, cancel }`，忙转闲起窗、变忙/根行缺席取消、`stop()` 全量取消、到期身份校验
- `client/index.ts`：仅 `schedule` 注入一处
- 测试：新增 W1–W5；E3/E4/E5/E13/E14/T1–T11 改为窗口到期断言；E10/E11/E12/E16a/S1/S2/S3/G7 补计时推进（修掉「恒真式」退化）
- 授权适配：`client-inject.spec.ts`、`e2e-playback.spec.ts`、`e2e-resolution.spec.ts` 只补 `schedule` 与推进
- 评审：agent-7 两轮（首轮 REJECTED：七处零断言退化为恒真；整改后 APPROVED，三次独立变异验证区分力）
