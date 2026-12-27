---
STATUS: DONE
TASK: 5.3
RC: 0
EVIDENCE: task-back/verify-final.md
---

## 变更摘要
四符号机检收口与残留核对（5.3）。六项判据全部通过。

| # | 判据命令 | 结果 |
| --- | --- | --- |
| 1 | `rg -n "INITIAL_DRAFT\|UNAVAILABLE_SNAPSHOT\|makeFallbackScope\|buildOps" packages/*/src/client/components/settings/` | 零命中，退出码 **1** |
| 2 | `rg -n 'ctx\.locale\.register\(' packages/*/src/client/` | 零命中，退出码 **1** |
| 3 | `rg -n 'scope\.(set\|unset\|mutate\|write)\(' packages/*/src/client/components/settings/ --glob "!packages/dsh-plugin-shared/**"` | 零命中，退出码 **1** |
| 4 | `rg -n 'setTimeout\|debounce\|retry\|rac[ei]\|queue' … --glob "!packages/dsh-plugin-shared/**"` | 零命中（无写入防抖 / 串行队列 / 代际号 / 自动重试） |
| 5 | `git diff --stat -- packages/dsh-plugin-shared packages/dsh-ui-plus` | **空**（只读基线未被改动） |
| 6 | `git status --porcelain` | 空（工作区干净） |

需求 1.9a 的另一半（8 包卡内不把 scope 包装后交给壳）已由 3.4 的批次核对覆盖：`cost-panel` 的 `scope={...}` 右值为 `scope` 本身，另有 3.2 评审独立确认「`toShellScope` 整函数消失、零包装 scope」。

## 证据明细
六条命令实测输出与退出码见上表；`logs/spec-settings-card-migration-verify.log` 为同代码状态下的九项门禁证据（RC=0）。
