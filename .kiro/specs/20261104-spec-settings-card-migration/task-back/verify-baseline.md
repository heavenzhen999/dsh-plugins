---
STATUS: DONE
TASK: baseline
RC: 1
EVIDENCE: task-back/baseline-typecheck.log
---

## 变更摘要
1.2 迁移基线读数（本轮由父控制器于派发前实测，供三批批末对照）。

| 读数 | 值 |
| --- | --- |
| `pnpm -r --no-bail typecheck` RC | 1 |
| tsc 报错总数 | 31 |
| 逐包错误数 | cost-panel 4 / figma-mcp 3 / git-worktree 3 / open-in-editor 6 / session-notification 5 |
| 四符号命中文件数 | 11 |
| `dsh-plugin-shared` 用例数 | 157（15 files） |

四符号逐文件命中：figma-mcp 10、cost-panel-settings-card 7、git-worktree 6、cost-panel/settings-model 5、open-in-editor 5、session-notification 3、cost-panel/provider-panel 1。

## 证据明细
`pnpm -r --no-bail typecheck > /tmp/tc-baseline.log 2>&1` RC=1；`pnpm -C packages/dsh-plugin-shared test` RC=0，15 files / 157 tests 全通过。
