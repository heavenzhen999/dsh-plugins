---
STATUS: DONE
TASK: 2.4
RC: 0
EVIDENCE: task-back/batch-a-typecheck.log
---

## 变更摘要
批 A 收口核对（2.4）。三包逐包已由各自评审者独立复跑通过，此处为**批次级**对照。

| 判据 | 基线(1.2) | 批 A 收口 | 结论 |
| --- | --- | --- | --- |
| `pnpm -r typecheck` 报错数 | 31 | 22 | 批 A 三包归零，余 22 全属批 B/C 五包 |
| 报错分布 | 6 包 | cost-panel 4 / open-in-editor 6 / session-notification 5 | 与预期完全一致 |
| 四符号命中文件数 | 11 | 8 | 批 A 三包清零 |
| `pnpm lint` | — | RC=0 | — |
| `pnpm fmt:check` | — | RC=0 | — |

三包 `typecheck` / `test` 各自的 RC=0 证据见 `impl-T02.1.log` / `impl-T02.2.log` / `impl-T02.3.log`。

## 证据明细
`pnpm -r --no-bail typecheck` RC=1（预期，批 B/C 未做），报错 22 处，分布见上表；
`rg -l 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/*/src/client/components/settings/` = 8 文件；
`pnpm lint` RC=0；`pnpm fmt:check` RC=0。
