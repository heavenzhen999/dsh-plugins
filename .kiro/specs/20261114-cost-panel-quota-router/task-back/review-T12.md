---
VERDICT: APPROVED
TASK: T12
RC: 0
EVIDENCE: task-back/verify-T12.md
---

## 变更摘要
- 独立评审者（`opencode-go/deepseek-v4.1-flash`，effort `high`）判 `APPROVED`：抽取真实、薄委托、边界内。
- 机械检查：typecheck RC=0；全量 62 文件 / 1416 通过；`TBD|TODO|FIXME` 与 `.skip/.only/.todo` 零命中；边界 WITHIN（仅 `quota.ts`、`quota.spec.ts`、`impl-T12.md`）。
- 关键核实：通用函数体只读 `view.percentByWindow` 与注入阈值，无 provider 名或专属字段；旧入口为一行纯委托；旧 35 条用例 `git diff --numstat` 64/0 纯新增；突变「全零窗口判为可用」后仅该例变红（1 failed / 38 passed），还原后 sha256 一致。
- 档位两档未渗入 `quota.ts`；`no-data` / `fetch-failed` 靠 `reason` + `sourceStatus` 区分。

## 证据明细
- FYI（非阻断）：函数仍绑定 `WINDOW_ORDER` 三窗（`WindowDimension` 域模型，非 provider 专属），与「通用三窗口」定性一致。
- FYI（非阻断）：「新旧等价」用例当前天然成立，属对委托关系的钉子，防未来回灌。
