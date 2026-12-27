---
STATUS: READY_FOR_REVIEW
TASK: 21.1 全量套件与覆盖矩阵
RC: 0
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/validate-batch3.md
---

## 变更摘要

- 只出证据，未改 `tasks.md` / `src/**` / `tests/**`，未创建 git 提交。
- 全量门禁一次：`pnpm check:all` **RC=0，9/9 项 ok**，`dsh-cost-panel` 61 文件 / 1383 用例全过；原始日志落盘 `task-back/validate-batch3.log`（92 KB，不提交 git）。
- 覆盖矩阵：**44/44 满足，缺口 0**。条数口径更正——`requirements.md` 实为 44 条（任务卡与批二标题的「43 条」是计数笔误）。
- 跨任务一致性五项全绿：实例五键、`broken` 判定、`no-credentials` 档、发现三层供给、版本 0.9.0。
- 设计对齐六节全有落点，无架构漂移；文档 `docs/limits/cost-panel.md` 与实现无相反表述。
- 运行时冒烟 `pnpm smoke` **RC=1**（无 `dsh` CLI，与前两批同一根因），未改代码。
- **结论：MANUAL_VERIFY_REQUIRED**，未满足需求 ID：无；唯一待人工项 = 真实宿主 `dsh web` 装载后的运行时冒烟。
- 观察项（LOW，不影响判定）：`config-provider-card.spec.tsx:425/426` 的 describe 标题与 C8 用例名残留「凭据入口」旧表述，同用例断言已改为「不再有凭据入口」。

## 证据明细

- 门禁：`task-back/validate-batch3.log` 收尾行 `check:all 通过（9 项）`；九项逐条 `ok`。
- 授权矩阵：`task-back/validate-batch3.md` §1（44 行，实现位给到 `文件:符号`，测试位给到 `文件:用例名`）。
- 一致性：同文件 §3（五项逐条列实现 / 测试 / 文档三处）。
- 设计对齐：同文件 §4（按 design §Components and Interfaces 六节逐项点）。
- 冒烟：`/tmp/smoke-21.1.log`，`RC=1`，缺件 = `dsh` CLI（ENOENT）。
- 文件指纹：`packages/dsh-cost-panel` 版本 0.9.0 五处一致（package.json / version.ts / version.spec.ts / README / docs/limits）。
- 未落盘改动：证据文件两份（`validate-batch3.md`、`validate-batch3.log`），均在 spec 的 `task-back/` 下。
