---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: /tmp/r31-test.log
---

## 变更摘要
- `client/index.ts`：`statusSubscribe` 同时订阅 `sessionStatus` 与 `ctx.sessions.list`，共用同一 `emit`，任一变化重合成整帧；返回组合解绑；首帧构建抛错先解绑两个再抛；模块头与步骤 5 注释就地改写
- `client-inject.spec.ts`：新增 G4b（列表订阅被注册、只改列表触发第 2 帧且子行带父标识）、G4c（卸载后两订阅归零、`stop()` 恰好一次）
- 评审：agent-11 APPROVED；包级 234 条全绿。两条非阻塞建议（两次 subscribe 纳入同一 try、G4b 钉住状态侧重读）并入票 3.2
