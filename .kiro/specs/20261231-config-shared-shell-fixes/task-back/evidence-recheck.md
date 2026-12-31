RC=0 ｜ 失败清单=无

# 证据落盘与复核（任务 7.3）

> 结论：证据文件格式、同一份证据复用与路径写回均已核对成立。

## 1 证据文件首末行与计数

| 证据文件 | 首行 | 末行 | 计数/退出码 |
| --- | --- | --- | --- |
| `task-back/validate-full.md` | `RC=0 ｜ 失败清单=无` | `退出码：0` | 需求 17/17；全量 15/15 项；9 包 307 测试文件 / 6270 例；未满足项 0 |
| `task-back/complete-assertion.md` | `VERIFIED ｜ CLAIM_TYPE=FEATURE_GO ｜ RC=0 ｜ 失败清单=无` | `退出码：0` | 要件 8 项逐项一线证据；遗留 3 条不阻断 |
| `task-back/verify-text.md` | 结论与读数表 | 检索前后读数与豁免基线 | 两组检索声明根 0 命中；两豁免档各 1 行不变 |
| `task-back/verify-geometry.md` | 标题与量测时间 | 截图路径与复现步骤 | U=L=12.00（基线 18.00/12.00） |
| `task-back/validate-full.log` | `$ node scripts/check-all/index.mjs`（原始命令输出） | `check:all 通过（15 项）` | 15 个 `ok` 行、0 失败；新鲜度优先故不补写 RC 行，证据首末行以 `validate-full.md` 为准 |
| `task-back/verify-geometry-7pages.md` | 标题与量测时间 | 逐项比对与截图路径 | 七页 ΔA=0.00；含 B 的三页 ΔB=0.00（其余四页 B=n/a） |

## 2 同一份证据复用（V1 / V2 / 逐任务评审）

- **V1（7.1 特性级校验 · `kiro-validate-impl`）**：`review-7.1.md` 直接读 `task-back/validate-full.log` 与 `task-back/validate-full.md`，未重跑 `pnpm check:all` / `pnpm smoke`（评审回执明示「未重跑」）。
- **V2（7.2 完成断言 · `kiro-verify-completion`）**：`complete-assertion.md` 依据同一份 `validate-full.log`（RC=0、15/15、307/6270）与 `smoke.log`（8 插件 RC=0）核对；`review-7.2.md` 复核同一份证据，未另跑全量。
- **逐任务评审**：任务 3.1/3.2/4.1/4.2/5/6.1/6.2/6.3 的评审只复跑各自范围内的单包测试/类型检查或只读证据；6.1/6.2 的实测由实现阶段在隔离实例完成并落盘，评审未重复起实例取数，仅核对证据与截图实物；全量门禁只在 7.1 显式运行一次（原始日志 `task-back/validate-full.log`，与 `tmp/20261231-config-shared-shell-fixes/validate-full.log` 内容一致）。
- 备注：各任务提交时 pre-commit 钩子按其固有行为自动执行全量检查（不产出独立证据文件、不另存结论）；交付判据以 7.1 落盘的 `validate-full.log` 为唯一全量证据。

## 3 路径写回与复跑

- 证据路径已写回 `tasks.md` 末尾「## 验证证据」节（见本文件同目录 `tasks.md`）。
- 复跑方式：在 worktree 根（`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-84ccc78b`）执行 `pnpm check:all`，按 7.1 证据应得相同退出码 `0`（`validate-full.log` 末行 `check:all 通过（15 项）`）；`pnpm smoke`（PATH 带 dsh CLI）应得 `RC=0`。
- 证据新鲜度：`validate-full.log` / `smoke.log` 生成于 2026-12-31 21:59，晚于最后一次行为/文档改动 `79daebe`（21:53:57）；此后仅本 spec `tasks.md` 与 `task-back/*.md` 变更，代码与行为面零改动。

退出码：0
