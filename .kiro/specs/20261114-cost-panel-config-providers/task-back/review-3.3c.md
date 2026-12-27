---
VERDICT: REJECTED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3c.log
---

## 结论摘要

1. **I3 主条目已如实**：`docs/limits/cost-panel.md:41` 现写「3.4 的集成测试只覆盖端点级成功/失败与错误信封，**不含**重挂验证，故此缺口当前无任务承接」，无「由某任务接管/覆盖」的冒领；「client 是否自动重读**未证实**」保留。
2. **影响面三条与代码一致**：①`src/index.ts:444` `scheduler.start()` / `:451` `stop()`；②四条 REST 路由 = `instance-collection` / `instance-item` / `refresh` / `state`，`index.ts:442` 统一 `webServer.register`；③③ client 侧未证实。
3. **tasks.md 3.4 与 limits 互不矛盾**：`tasks.md:65` 范围外声明（「不在本任务验证范围」「client 是否自动重读同样未证实」）与 limits 同口径，`tasks.md:61-64` 正文亦无重挂字样。
4. **I3 未落实——全仓仍有第二处冒领**：`packages/dsh-cost-panel/src/routes/shared/config-write.ts:37` 写「已知副作用（**由 3.4 集成面覆盖**，此处如实登记）」，与 limits 新口径直接矛盾（3.4 恰恰不覆盖重挂）。构建产物 `lib/types/routes/shared/config-write.d.ts:37` 同文（`lib/` 未入库，随 `src` 重生成，不单独改）。
5. **整改（1 行注释）**：该行改为「已知副作用（**不在 3.4 验证范围**，此处如实登记）」——与 `limits` 末句逐字同向；改后 `grep -rn '由 3.4' packages docs .kiro | grep -v lib/ | grep -v task-back/` 应零命中。
6. 门禁：`pnpm -C packages/dsh-cost-panel test` RC=0，`pnpm fmt:check` RC=0（本次两处文档改动未影响代码面）。`tests/routes/instances.spec.ts`（34 例）无 `configEditor` 引用，佐证「3.4 不覆盖重挂」属实。
