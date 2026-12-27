---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/verify-1.2.md
---

## 变更摘要

宿主侧删除会话事件桥与结束类型端点：删 `src/behaviors/host-events.ts`、`src/routes/kind.ts` 及其两个测试文件；`src/index.ts` 只注册语音路由；`src/routes/index.ts` 导出面只剩 voice；`VoiceWebRoute` 就地声明到 `src/routes/voice.ts`；新增 `tests/behaviors/host-entry.spec.ts` 五条守护。

## 证据明细

- RED：`vitest run tests/behaviors/host-entry.spec.ts` RC=1，5/5 失败（`expected [kind, voice] toEqual [voice]`、`subscribeHostEvents` 仍被调用、`registerKindEndpoint` 仍存在）— `/tmp/t12-red.log`
- GREEN：`pnpm -C packages/dsh-session-notification typecheck` RC=0；`test` RC=0，12 文件 / 198 用例 — `/tmp/t12-typecheck-final.log`、`/tmp/t12-test-final.log`
- 评审：APPROVED（宿主半区零 session/event、零缓存、零 kind 导出；被删两模块全仓无 import 残留；边界内）
- 已知非阻塞项：`lib/` 为陈旧构建产物（5.3 前需 `pnpm build`）；`README.md:103` 端点表与 `tests/routes/voice.spec.ts:312` 注释属 5.2 文档任务
