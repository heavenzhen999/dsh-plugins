---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 变更摘要

- 三条门禁：`pnpm check:docs` **RC=0**（12 项）、`pnpm check:all` **RC=0**（15 项全绿，`test` 步骤 9 个测试工程 / 307 文件 / 6284 用例全通过）、`pnpm smoke` **RC=0**（dsh `0.4.0-rc.2`、8 个 bundle 包真 boot、零未激活条目、根路径 HTTP 303）；失败数均为 0。
- smoke 首跑因本会话 PATH 缺 dsh CLI（`ENOENT`）失败（RC=1，未进入 boot）。控制器核实日志与可执行文件存在后裁决：不重跑 `check:all`，只以同一命令注入 CLI 目录重跑一次 smoke，得 RC=0。重跑覆盖了同路径日志，首跑读数只保留在本文与 `validate-full.md` 命令表——**不伪造日志**。
- `task-back/validate-full.md` 已按实测补全：保留任务 1「改动前基线」段，含命令读数表（6 行，`check:docs` 首跑 / `check:all` / smoke 首跑 / smoke 重跑 / 回填 §8 后 / 本轮整改落地后）、29 条验收标准逐条「实现位 + 测试位/证据位 + 满足状态」（未满足项：无）、跨文档交叉核对、设计端到端对齐、实际变更文件与 `File Structure Plan` 的边界比对、阻塞/未验证项。
- 评审第 1 轮 REJECTED 的证据文档整改已全部落地：①补记覆盖交付树的 `check:docs` 读数（`/tmp/task-7.1-check-docs-final.log`、返工后 `/tmp/task-7.1-check-docs-final2.log`）并入证据清单；②改写「仍为唯一一次」与重跑互斥的表述为「`check:docs` 每轮文档改动各重跑、`check:all` 唯一一次」；③订正 smoke 首跑日志已被覆盖的事实；④更正 `task-back/` 枚举（`impl-*` 8 + 审计 2 + `review-*` 8 + `validate-full` 1 = 19，加 `tasks.md` 为 20）与 `R-CONFIG-ENABLE-GATES` 的 diff 范围表述（含「立据核查」段整段重写）。
- 台账 `docs/todo/20261231-todo项状态汇总.md` §8 已回填：合并轮读数改为带轮次注记的独立条目，新增规则 02 收口轮的验证条目、证据与变更边界条目（41 个文件 = 已跟踪 40 + 新增 `impl-7.1.md`），以及最终文档门禁与证据订正一行。
- 机械检查：`TBD|TODO|FIXME|HACK|XXX` 在源码/测试/标准/限制/台账 **0 命中**（10 处命中全在 `task-back/review-*.md` 的自述引文里）；硬编码密钥模式 **0 命中**。
- 变更边界：与设计 `File Structure Plan` 逐项吻合；`packages/dsh-plugin-shared/**`、`package.json`、`pnpm-lock.yaml`、`packages/dsh-ui-plus` 零改动；无 `plugins.row.config` / `PLUGINS_ROW_CONFIG_SLOT` / `idPrefix` 实现；未触 N-05 / N-06 / N-15；代码与测试零改动。
- 结论：**GO**，未满足需求 ID 无。

## 证据明细

| 命令 | RC | 失败数 | 关键读数 | 日志 |
| --- | --- | --- | --- | --- |
| `pnpm check:docs`（收尾首跑） | 0 | 0 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs.log` |
| `pnpm check:all` | 0 | 0 | `check:all 通过（15 项）`；lint / fmt:check / check:repo / check:pkg / check:code / check:docs / check:test / check:host / check:client / check:config / check:gov / check:rule-cases / typecheck / test / build 全 `ok`；`Test Files 307 passed (307)`、`Tests 6284 passed (6284)` | `/tmp/task-7.1-check-all.log` |
| `pnpm smoke`（首跑） | 1 | 1（环境前置） | `未找到 dsh CLI（ENOENT）`；`which dsh` RC=1，`/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh` 存在 | `/tmp/task-7.1-smoke.log`（原内容已被下次重跑覆盖，首跑读数仅存本文与 `validate-full.md`） |
| `PATH="…/runtime/cli/bin:$PATH" pnpm smoke`（裁决后同命令重跑一次） | 0 | 0 | `dsh 0.4.0-rc.2`；`[1/6] 8 个 bundle 包`、`[4/6] 8 个条目均在 roster 中`、`[5/6] 零未激活条目`、`[6/6] 根路径 303` | `/tmp/task-7.1-smoke.log`（现内容即本次重跑输出） |
| `pnpm check:docs`（回填 §8 后） | 0 | 0 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs-after.log` |
| `pnpm check:docs`（整改前交付树复核） | 0 | 0 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs-final.log` |
| `pnpm check:docs`（本轮评审整改落地后） | 0 | 0 | `check:docs通过（扫描 12 项）` | `/tmp/task-7.1-check-docs-final2.log` |

- 一次性纪律：`check:all` 全程唯一一次；`check:docs` 属文档门禁，在每轮文档改动后各重跑（收尾首跑、回填 §8 后、整改前交付树复核、整改落地后，加任务 1 基线共 5 次）；`smoke` 两次（首跑环境失败 + 裁决后重跑）；未另起包测试或其它全量运行，未重跑 `check:all` 或 `smoke`。
- 覆盖映射与边界清单：见 `task-back/validate-full.md`（29 条逐条映射、跨文档核对、设计对齐、40+1 文件边界比对）。
- 负例与审计证据：`task-back/negative-checks.md`（两条注入与撤销后回归）、`task-back/n04-audit.md`（七项对账 + N-11 例外）。
- 台账回填位置：`docs/todo/20261231-todo项状态汇总.md` §8 的「验证（规则 02 收口轮，2027-01-01）」「规则 02 收口的证据与变更边界」「最终文档门禁与证据订正（2027-01-01）」三条新增条目，以及合并轮条目的轮次注记。
- 未改动：代码、测试、其它标准/台账、`tasks.md`（勾选由父控制器负责）；未提交 git。评审遗留建议「台账 §4.6 悬空括注」属任务 6 的面，本任务未获授权改动，已登记给后续收口。
