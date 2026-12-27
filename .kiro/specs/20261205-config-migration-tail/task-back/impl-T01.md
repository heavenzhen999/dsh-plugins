---
STATUS: READY_FOR_REVIEW
TASK: T01
RC: 0
EVIDENCE: task-back/baseline-T01.log
---

# T01 · 开工前置与改写前读数

## 变更摘要

- 无代码改动：只读源码 + 只写本目录两个文件；RED_PHASE_OUTPUT：不适用（非行为类——读数与核对，无 RED/GREEN 循环）。
- 安装：`pnpm install --frozen-lockfile` RC=0，一致。
- 契约四项（`registerBundleConfigPage` 四件套 / `ConfigCardProps` / `SettingsFieldRow` 九项 props / `ConfigFieldSpec.select`）：逐项一致，签名无变，未停。
- 字号档位外 23 处：10px×1 / 11px×14 / 11.5px×5 / 12.5px×1 / 15px×2（26 个 module.css，含 `--dcp-*` 解析后取值）。
- 圆角档位外 37 处：10px×9 / 14px×3 / 24px×1 / 5px×1 / 6px×13 / 7px×1 / 999px×8 / 50%×1（同样含 `--dcp-*`：radius 10px×7、sm 6px×4、pill 999px×4）。
- 旧子槽名 `heaven.plugins.settings.item`：13 命中 / 12 文件（packages 10 + docs/limits 3；根 README 零命中），逐路径见日志 [3]。
- 九包版本表与 lockstep 点位：一致，九包五点齐全（ui-plus v0.5.0、prompt-hub v0.1.0、shared v0.3.1 等，见日志 [4]）。
- 票面读数：有变（不阻断）——B5 三组读数互不相等、条款号已重排为 `R-2-CL-DESIGN-9/-10`、A9/A10/D5 出处不在票面所指登记簿；后续票按日志 [9] 实测判。
- 门禁：`pnpm check:repo` RC=0。

## 证据明细

- `pnpm install --frozen-lockfile`：RC=0
- `pnpm check:repo`：RC=0
- `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1`：RC=0，13 文件 / 192 用例，失败 0
- `pnpm -C packages/dsh-prompt-hub test -- --maxWorkers=1`：RC=0，20 文件 / 535 用例，失败 0
- 字号 / 圆角：font-size 109 条、border-radius 51 条；逐值分布与档位外清单见日志 [2]，宿主 token 校正与分类汇总见 [2b]
- 旧子槽名：见日志 [3]（含逐路径计数）
- 九包版本 / lockstep 点位：见日志 [4]
- 契约核对（含文件:行）：见日志 [5]
- 票面 vs 实测：见日志 [9]；核对结论汇总见 [10]
- 日志：`.kiro/specs/20261205-config-migration-tail/task-back/baseline-T01.log`

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: T01
- 改动：`task-back/baseline-T01.log`、`task-back/impl-T01.md`（未提交、未 git add）
- 未触碰：`packages/**`、`docs/**`、根 `README.md`
