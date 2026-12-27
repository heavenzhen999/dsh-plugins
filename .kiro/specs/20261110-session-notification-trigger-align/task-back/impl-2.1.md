---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

新增 `src/client/behaviors/status-frame.ts`：`StatusRow` / `StatusSourceRow` / `statusFrameOf` / `kindOfPending` / `OriginEvidence`，纯函数、唯一依赖为 `shared/sound.ts` 的类型。新增 19 条单测覆盖三态来源、运行标志缺失、类别归一、空集与全量成帧。

## 证据明细

- RED：`test` RC=1，`Cannot find module '.../status-frame.ts'` — `/tmp/sfn-21-red.log`
- GREEN：`typecheck` RC=0；`test` 13 文件 / 218 用例全绿 — `/tmp/sfn-21-tc.log`、`/tmp/sfn-21-green.log`
- 评审：APPROVED（突变验证两次：破坏 kindOfPending → 8 用例红；破坏 running/origin → 3 用例红，测试非恒真壳）
- 未接线：`engine.ts` 内私有 `kindOfPending` 与 `OriginEvidence` 待 2.2 消除
