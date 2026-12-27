---
STATUS: DONE
SCOPE: T12
RC: 0
EVIDENCE: task-back/impl-T12.log
---

## 变更摘要
- 任务 1.2 通过。`src/behaviors/quota.ts` 抽出与 provider 无关的 `evaluateWindowQuota`，`evaluateOpencodeGoQuota` 保留为一行纯委托（不复制逻辑），真正下线留给 3.4。
- 旧 35 条用例未删未改（测试文件 `git diff --numstat` = 64/0，纯新增）；新增四条各自独立：任一窗口达标 / 全部窗口为零 / 无窗口数据 / 新旧等价。
- typecheck RC=0；全量 62 文件 / 1416 通过（独立评审者在本任务最后一次代码改动之后自跑，代码此后未改，按「同一验证命令只跑一次全量」复用）。
- 评审 APPROVED。突变检验由评审者执行：「全零窗口」判为可用后仅该例变红（1 failed / 38 passed），还原后 sha256 一致、39 passed。
- 唯一调用方 `src/tools/opencode-go-quota.ts:152` 零迁移。

## 证据明细
- typecheck：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- 全量套件：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，62 files / 1416 passed。
- RED：`impl-T12.log:77-84` 报单文件 4 failed / 35 passed（`evaluateWindowQuota` 未导出），先红后绿成立。
- 无 provider 残留：通用函数体（`quota.ts:159-231`）只读 `view.percentByWindow` 与注入阈值；档位选择未渗入 `quota.ts`。
- 遗留（非阻断）：通用函数仍绑定 `WINDOW_ORDER` 三窗（`WindowDimension` 域模型、非 provider 专属），与「通用三窗口」定性一致；「新旧等价」用例属对委托关系的钉子。
