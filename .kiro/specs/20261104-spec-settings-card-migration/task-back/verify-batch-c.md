---
STATUS: DONE
TASK: 4.3
RC: 0
EVIDENCE: task-back/batch-c-typecheck.log
---

## 变更摘要
批 C 收口核对（4.3），同时也是**全仓 typecheck 首次归零**的批次。

| 判据 | 批 B 收口(3.4) | 批 C 收口 | 结论 |
| --- | --- | --- | --- |
| `pnpm -r typecheck` 报错数 | 11 | **0** | 八包全部归零，基线 31 处清零 |
| 四符号命中文件数 | 2 | **0** | 需求 8.6 可机检判据达成 |
| `ctx.locale.register(` 残留 | — | **0** | 8 包注册点全部换成 `registerPluginLocale` |
| `pnpm lint` | 0 | 0 | — |
| `pnpm fmt:check` | 0 | 0 | 首轮 FMT=1（open-in-editor 两文件未格式化），补 `pnpm fmt` 后复检为 0 |

**全仓唯一豁免（需求 2.1）**：`rg -n 'useSyncExternalStore' packages/*/src/client/components/settings/ --glob "!packages/dsh-plugin-shared/**"` 只剩 `dsh-figma-mcp` 的 `:29` import 与 `:305` 唯一调用（只订阅标量 `status`）；`dsh-cost-panel:11` 的命中是注释里的禁令说明，非实际订阅。

## 证据明细
`pnpm -r --no-bail typecheck` **RC=0**，报错 0 处（对照基线 31 处）；
`rg -l 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/*/src/client/components/settings/` = **0** 文件；
`rg -n 'ctx\.locale\.register\(' packages/*/src/client/` = **0** 命中；
`pnpm lint` RC=0；`pnpm fmt:check` RC=0。
