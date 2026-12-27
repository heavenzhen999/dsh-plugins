---
STATUS: DONE
TASK: 3.4
RC: 0
EVIDENCE: task-back/batch-b-typecheck.log
---

## 变更摘要
批 B 收口核对（3.4）。三包逐包已由各自评审者独立复跑通过，此处为**批次级**对照。

| 判据 | 批 A 收口(2.4) | 批 B 收口 | 结论 |
| --- | --- | --- | --- |
| `pnpm -r typecheck` 报错数 | 22 | 11 | 批 B 三包归零，余 11 全属批 C 两包 |
| 报错分布 | 五包 | open-in-editor 6 / session-notification 5 | 与预期完全一致 |
| 四符号命中文件数 | 8 | 2 | 批 B 三包清零 |
| `pnpm lint` | 0 | 0 | — |
| `pnpm fmt:check` | 0 | 0 | — |

**三特殊点边界核对**：
- `cost-panel` 卡内 `scope.(set|unset|mutate|write)(` 命中 **0**（需求 1.9a 达标）；
- `cost-panel` 「包装 scope 交壳」形态命中 **0**（`scope={scope}` 右值为 scope 本身）；
- `switchesOf` 只做值投影、`parseNumberInput` 只做解析——两者均未回头介入取值或 status（各自评审已核）。

## 证据明细
`pnpm -r --no-bail typecheck` RC=1（预期，批 C 未做），报错 11 处；
`rg -l 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/*/src/client/components/settings/` = 2 文件（session-notification、open-in-editor）；
`pnpm lint` RC=0；`pnpm fmt:check` RC=0。

