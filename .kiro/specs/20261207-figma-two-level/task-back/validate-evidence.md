RC=1 | FAIL: check:repo（1 处：既有基线 R-1-CM-RT-14）

# 9.3 · 证据落盘与复核

## 证据文件

| 内容                                                                             | 文件                                                                                 |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `pnpm check:all` 全量输出（含 `=== <项> ===` 分段与末尾汇总）                    | `.kiro/specs/20261207-figma-two-level/task-back/logs/T10-check-all.log`              |
| 9.1 九项逐项、`check:repo` 1 处、42/42 覆盖矩阵、UI 矩阵、跨任务一致性、设计对齐 | `.kiro/specs/20261207-figma-two-level/task-back/validate-full.md`                    |
| 9.2 完成断言（`FEATURE_GO`）与要件证据                                           | `.kiro/specs/20261207-figma-two-level/task-back/validate-assert.md`                  |
| 实测读数（14 条 + 定稿产物复跑）与宿主环境偏离说明                               | `.kiro/specs/20261207-figma-two-level/task-back/manual-T08.md`                       |
| 逐任务评审（T01–T07）                                                            | `.kiro/specs/20261207-figma-two-level/task-back/review-T0{1..7}.md`                  |
| 逐任务实现记录（T01–T07）与本票日志                                              | `.kiro/specs/20261207-figma-two-level/task-back/impl-T0{1..7}.md`、`task-back/logs/` |

## 计数

- `check:all`：9 项，ok 8、FAIL 1。
- `check:repo`：1 处（既有基线 `R-1-CM-RT-14`）。
- `test`：`figma-mcp` 全包 vitest 全过（18 文件 / 448 用例）；`dsh-plugin-shared` 全过（21 文件 / 259 用例，含行槽注册器与槽名常量）。
- 需求覆盖：42 条，未满足 0 条。
- UI：在册 2 屏 / 矩阵 4 行，清单外 ID 0。

## 证据复用核对

- 9.1 的所有读数取自 `logs/T10-check-all.log` 这一份日志，未为 9.1 另跑命令。`logs/T09-check-all.log` 是 10 号票之前的旧跑（`check:repo` 2 处），留档供对照，不再被引用。
- 9.2 未跑任何命令，只引用 9.1 与 `manual-T08.md`。
- 逐任务评审（T01–T07）各自跑的是本票收窄的测试面，与本文件引用的全量日志不是同一次执行；两者不冲突：评审判实现正确性，全量日志判集成后整体，且 9.1 的 `test` 项覆盖了被评审的全部用例。
- 复跑方法：`cd <worktree> && pnpm check:all`，退出码应为上文首行的 `1`（唯一失败项 `check:repo`）。

## 落点

本文件路径与 `validate-full.md`、`validate-assert.md`、`manual-T08.md` 已写回 `tasks.md` 末尾的「证据」段；`spec.json` 的 `phase` 置为 `implementation-complete`、`updated_at` 更新为本次收口时间。

exit code: 1
