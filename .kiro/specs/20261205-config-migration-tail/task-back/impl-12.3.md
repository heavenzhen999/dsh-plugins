---
STATUS: DONE
TASK: 12.3
RC: 0
EVIDENCE: task-back/logs/final-check-all.log; task-back/validate-full.md; tasks.md 末尾「证据索引」
NOTE: 12.1 / 12.2 与逐任务评审读的是同一批证据（`final-check-all.log` + `validate-full.md`），没有各跑一次；证据路径与复跑命令写回 `tasks.md` 末尾。
---

# 回执：12.3 证据落盘与复核

## 证据文件读数（首行 RC / 失败清单，末行退出码）

| 文件 | 首部 | 末行 |
| ---- | ---- | ---- |
| `task-back/logs/final-check-all.log` | `=== lint ===` 起九段逐项；汇总段列出 9 项 1 红（check:repo 的既有假阳性） | `RC=1`（聚合器把任一项红翻成 1；test 段自身 `ok`） |
| `task-back/logs/final-fulltest.log` | 早期单跑全量（已被 check:all 的 test 段取代，未参与判定） | 中止，未用作证据 |
| `task-back/logs/final-timeout-probe.log` | 6.2s 用例不写显式超时 → 通过 | `RC=0` |
| `task-back/logs/final-timeout-probe-5s.log` | 同一条用例 `--testTimeout=5000` → 超时失败 | `RC=1` |
| `task-back/validate-full.md` | 首部结论 `GO` + 四条理由 | 末节为复跑命令与证据索引 |

## 同一份证据的复用

- 12.1 的 `impl-12.1.md`、12.2 的 `impl-12.2.md` 与 `validate-full.md` 引用的都是上表这同一批路径；没有为不同票各跑一次全量。
- 逐任务评审（`review-*.md`）的读数是各票自己的最小集，与本表不构成「同一命令多次读数」。

## 写回

- 证据路径与复跑命令写回 `tasks.md` 末尾的「证据索引」节（12.3 票面允许二选一，本次选 `tasks.md`）。
- `spec.json` 未改：`phase` 沿用 `tasks-generated`（本仓既有 spec 的收尾惯例）。

## 复跑命令

```sh
# 门禁整读（9 项；test 段即全量套件）
pnpm check:all

# 只跑全量套件
pnpm -r test

# 超时探针（临时放一条 6.2 秒用例到 packages/dsh-cost-panel/tests/ 下）
cd packages/dsh-cost-panel && pnpm exec vitest run tests/<探针文件>
```
