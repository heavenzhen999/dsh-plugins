---
STATUS: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.log
---

## 变更摘要

- 四条可观察判据全部由本评审自跑复现，未采信实现者报告：`PKG_GONE_OK`、`LIMIT_GONE_OK`、`SCRIPTS=0`、`LOCK=0`、`FROZEN_RC=0`，组合命令 `RC=0`。
- 改动面 = 删除 99 个已跟踪文件（包目录 94 + 4 个资产脚本 + 1 份限制档）+ `pnpm-lock.yaml` 纯删 73 行、零新增，无版本漂移。
- 锁文件仅摘除 `packages/dsh-whale-on-desk` importer 块，其余 9 个 importer 逐字未动；workspace 项目数 10（9 包 + 根）与 `pnpm-workspace.yaml` 的 `packages/*` 一致。
- 无空目录残留：`find` 排除 `node_modules` 后零空目录，仅余 `node_modules/.vite-temp`（构建缓存，非本任务面）。
- 边界守持：座位表仍保留 `'whale-on-desk': 50`（2.2 承接），根 README / 共享 README / `docs/standards/**` / `历史计划归档` 零改动。
- `check:all` 仍红（1/9，`check:repo` 27 处 `R-2-CM-*`），全部落在根 README 包表与共享 README 消费方清单，属 2.3 承接的中间态；`test` / `typecheck` / `build` / `lint` / `fmt:check` / `check:standards` / `check:gate` / `check:git` 均 ok。
- 发现：Critical 0、Important 0、Boundary Violation 0；3 条非阻塞 Suggestion。

## 证据明细

### 1. 机械验收（自跑，`task-back/review-2.1.log`）

```
PKG_GONE_OK
LIMIT_GONE_OK
SCRIPTS= 0
LOCK=0
FROZEN_RC=0
RC=0
```

requirements 1.4 是合取条件，两半分别取证：`grep -c 'whale-on-desk' pnpm-lock.yaml` = 0，且 `pnpm install --frozen-lockfile` 退出码 0。

### 2. 需求 1.1–1.4 逐条核对

| 需求 | 判据 | 实测 | 结论 |
| --- | --- | --- | --- |
| 1.1 | `test ! -d packages/dsh-whale-on-desk` | `PKG_GONE_OK` | 满足 |
| 1.2 | 4 个脚本按名逐个不存在 | 4 个逐个 `GONE`；`ls scripts/whale-*.mjs` 计数 0 | 满足 |
| 1.3 | `test ! -f docs/limits/whale-on-desk.md` | `LIMIT_GONE_OK` | 满足 |
| 1.4 | 锁文件零条目 + frozen 安装成功 | `LOCK=0`、`FROZEN_RC=0` | 满足 |

1.2 的四个脚本名与 requirements 逐字核对一致：`whale-scan-sheet.mjs`、`whale-process-sprites.mjs`、`whale-measure-scales.mjs`、`whale-make-test-grid.mjs`。

### 3. 边界核对（`_Boundary: C1_`）

`git status --porcelain` 共 102 行，逐类归并后无一行越界：

| 类 | 条数 | 归属 |
| --- | --- | --- |
| ` D packages/dsh-whale-on-desk/**` | 94 | C1 |
| ` D scripts/whale-*.mjs` | 4 | C1 |
| ` D docs/limits/whale-on-desk.md` | 1 | C1 |
| ` M pnpm-lock.yaml` | 1 | C1（design.md:164） |
| ` M .kiro/steering/roadmap.md` | 1 | 开工前既有，非本任务文件面 |
| `?? .kiro/specs/20261202-remove-whale-on-desk/` | 1 | 本 spec 目录，开工前既有 |

- 实现者用 `rm` 而非 `git rm`，第 3 列前为 `D`，改动停在未暂存工作区，与「不 `git add`／不 commit」的边界一致。
- `packages/` 下现存 9 个 `dsh-*` 包；`docs/limits/` 现存 9 份（不含被删件），均无空目录。
- 未越界修 2.2：`plugins-settings-seat.ts` 仍命中 `whale-on-desk` 1 次，`plugins-settings-seat.spec.ts` 未动。

### 4. 设计一致性

- `## File Structure Plan` → `### Directory Structure`（design.md:138-148）列出的删除对象为包目录、4 个脚本、限制档；本任务只删其中 C1 归属的三类，`历史计划文档` 与 W1 证据文件属 3.1（C7），正确未动。
- `### Modified Files` 的 `pnpm-lock.yaml` 行（design.md:164）写明「由 `pnpm install` 重生成」，实现者报告与锁文件形态（纯删 73 行、无版本重排）一致；frozen 复验报 `Already up to date` 亦只在 node_modules 已按新锁文件同步时出现，与「非 `--lockfile-only`」相容。
- `## Error Handling` →「锁文件冲突」（design.md:318）要求「`pnpm install`（非 `--lockfile-only`）重生成，再以 `--frozen-lockfile` 复验」，顺序与实测读数相符。
- `## Requirements Traceability` 1.1–1.4 行（design.md:213-216）的契约命令全部被我复跑命中。

### 5. 回归与门禁（`task-back/review-2.1-gate.log`）

`pnpm check:all` → `CHECK_ALL_RC=1`，失败 1/9 项：`check:repo` 27 处 `R-2-CM-*`。

- 逐行看全部落在查表面：`README.md` 的 `R-2-CM-PKG-4`（包清单表仍登记已删包）、`packages/dsh-plugin-shared/README.md` 的 `R-2-CM-SHARE-4`（9 个导出的消费方清单仍列该包）。二者分别是 2.3（C3）与 2.3/2.4 的承接面。
- 与锁文件、构建、测试相关的失败零条：`typecheck` / `test` / `build` / `lint` / `fmt:check` / `check:standards` / `check:gate` / `check:git` 全部 `ok`。
- 故本任务未引入结构性红；红因是任务卡明示的中间态。

### 6. 协议第 1–12 条结论

- 回归安全：`test` 项 ok（该包测试随目录删除，共享包测试属 2.2）；`check:all` 红因已归因，不构成本任务失败。
- 占位标记 / 硬编码密钥：本任务唯一被改的已跟踪文件是 `pnpm-lock.yaml`（纯删除），CLEAN。
- 运行时敏感静态检查：无源码改动，`typecheck` / `build` ok，无需另行抽查。
- RED 阶段：N/A（删除类任务无红阶段）。实现者给的是删前存在性证据（目录/脚本/限制档在、锁文件命中 1），与任务形态匹配。
- 真实性 / 验收覆盖 / 错误处理：删除真实发生（磁盘与 `git status` 双向可证）；1.4 的合取条件两半分别取证；锁文件冲突路径按 design 处理。

### 7. 非阻塞发现

1. **Suggestion** — `task-back/impl-2.1.log` 只留了 frozen 复验段，非 frozen 的 `pnpm install` 段（含 `INSTALL_RC`）只存在于回执正文，原始输出随 `/tmp` 丢失。判据不受影响（锁文件 diff 形态 + `Already up to date` 可间接印证），但下次同类任务建议把重生成段的 `RC` 与尾部一并落进同一份 `.log`。
2. **FYI** — 「非 `--lockfile-only`」这一动作在评审时无法直接证伪：本仓 worktree 首跑 frozen 安装本身会同步 node_modules，故只能靠间接形态推断。建议后续把该判据的可观察形态定为「锁文件 diff 无版本重排 + 重生成段 `RC=0`」，比「用了哪条命令」更可核。
3. **FYI** — 空目录检查需排除 `packages/*/node_modules/.vite-temp` 这类构建缓存，否则会得到 9 条假阳性；本次已按排除口径复核为零残留。

### 8. 结论

机械判据全中、范围零越界、设计契约逐条对齐、红因归属清晰。任务 2.1 可接受为完成；后续 2.3 收口后 `check:repo` 的 27 处应清零。
