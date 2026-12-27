---
STATUS: DONE
TASK: 9.7
RC: 0
EVIDENCE: task-back/logs/b5-after.log; task-back/logs/b5-private-scales.log; task-back/logs/b5-script-consistency.log; task-back/logs/b5-head-tree-scan.log; task-back/logs/impl-9.7-test-dsh-figma-mcp.log; task-back/logs/impl-9.7-typecheck-dsh-figma-mcp.log
---

# 回执：9.7 全仓档位外零命中复核

## 结论

- 全仓一条命令复算：**九包 violations 全 0，`档位外声明：0 处`，RC=0**（`b5-after.log`）。
- 收敛前后对照：**62 → 0**（九包 + 合计见下表）。
- 私有刻度：`--dcp-fs` / `--dcp-radius` **0 行**；全仓 `packages/*/src` 内**无任何自持的字号 / 圆角刻度定义**（形如 `--*-fs-*` / `--*-radius*`）。
- 复算仍有档位外声明 → 无，故**零回填**（不向 9.1–9.6 回填任何项）。
- 复算脚本版本与 baseline 一致：版本时序、算术对账、逐包声明计数、判据探针四重核对全部对齐（见「脚本版本一致性」）。

## 收敛前后对照表

基线取 `design-tiers-baseline.md` 的「基线（9.x 开工前）」小节（合计 62）；收敛后取 `b5-after.log`。

| 包 | 基线档位外处数 | 对应收敛票 | 收敛后处数 | 收敛后读数（css / font-size / radius） |
| --- | ---: | --- | ---: | --- |
| `dsh-cost-panel` | 15 | 9.1（+ 9.8 正文 13 复核） | 0 | css=5 font-size=42 radius=15 |
| `dsh-figma-mcp` | 0 | 9.8（本包无档位外声明） | 0 | css=1 font-size=3 radius=0 |
| `dsh-git-worktree` | 21 | 9.4 | 0 | css=5 font-size=21 radius=14 |
| `dsh-open-design-mcp` | 4 | 9.5 | 0 | css=1 font-size=10 radius=5 |
| `dsh-open-in-editor` | 3 | 9.5 | 0 | css=2 font-size=2 radius=2 |
| `dsh-plugin-shared` | 0 | 9.8（本包无档位外声明） | 0 | css=1 font-size=3 radius=0 |
| `dsh-prompt-hub` | 16 | 9.2 | 0 | css=4 font-size=18 radius=11 |
| `dsh-session-notification` | 1 | 9.6 | 0 | css=1 font-size=3 radius=1 |
| `dsh-ui-plus` | 2 | 9.3 | 0 | css=2 font-size=1 radius=1 |
| **合计** | **62** | — | **0** | 22 个 css（= 各包 css 列合计） |

差额全部由 9.1–9.6 的取值收敛承担；9.1/9.2/9.3 先行收掉 33 处（15 + 16 + 2），9.4/9.5/9.6 收掉余下 29 处中经脚本修复后仍成立的 26 处（详见下节算术对账）。

## 私有刻度复核清单

| # | 检查 | 命令 | 读数 | 结论 |
| --- | --- | --- | --- | --- |
| 1 | cost-panel 两族私有刻度 | `grep -rn -- '--dcp-fs\|--dcp-radius' packages/dsh-cost-panel/src` | **0 行**（grep exit=1） | 9.1 已删净，无残留定义或引用 |
| 2 | 全仓包内字号 / 圆角刻度定义 | `grep -rn --include='*.css' -E '^\s*--[A-Za-z0-9_-]+\s*:' packages/*/src` | 命中均为**颜色 / 间距 / 宽度 / 字体族**，无 `*-fs-*`、无 `*-radius*` | 0 处自持刻度 |
| 3 | `--*-fs-*` / `--*-radius*` 全量记号（含引用） | `grep -rn --include='*.css' --include='*.ts' --include='*.tsx' -E '\-\-[A-Za-z0-9_-]*(fs\|radius)[A-Za-z0-9_-]*' packages/*/src` | 全部是宿主 `--dsw-font-*` / `--dsw-radius-*` 的**使用**与注释引用 | 无包内定义 |
| 4 | 样式表面完整性 | `find packages -name '*.css' … -not -path '*/src/client/*'` + 计数 | src/client 外 **0 个** css；src/client 内 **22 个**（= 扫描器九包 css 计数合计） | 扫描面无遗漏 |

第 2 项实际保留的包内自定义属性（**均不属 R-2-CL-DESIGN-9 / -10 判据**，记录备查）：

- `dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css:170–209`（深色段 `:215–230` 同名重绑）：`--dcp-bg` / `--dcp-surface` / `--dcp-text` / `--dcp-muted` / `--dcp-line` / `--dcp-line-soft` / `--dcp-primary` / `--dcp-on-primary` / `--dcp-accent` / `--dcp-accent-soft` / `--dcp-ok` / `--dcp-warn` / `--dcp-danger` / `--dcp-idle` / `--dcp-shadow` / `--dcp-mask`（颜色、阴影）、`--dcp-font` / `--dcp-mono`（字体族）、`--dcp-sp-2/4/6/8/12/16/24/32`（**间距**刻度）、`--dcp-rail-w` / `--dcp-card-w` / `--dcp-card-h`（宽度）。
- `dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:144`、`dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:23`：`--dsw-elevation-stroke-color: var(--dsw-alias-border-l1)`，是**宿主 alias 的局部重绑（颜色）**，非包内刻度。

第 1 项同时被 9.1 留下的就地说明佐证：`route-panel.module.css:11` 与 `cost-panel-settings-card.module.css:159` 的头注释均写明「包内不自留刻度（任务 9.1）」。

## 零回填结论

**零回填**。全仓复算 0 处，不存在需按包回填到 9.1–9.6 的「未归零」项；本票未改任何包文件（只读 + 落证据）。9.8 的「配置项正文 13」判据与本票的「档位外取值」判据正交，9.8 已单独复核，本票不重判。

## 脚本版本一致性（复算脚本 vs baseline 数字）

基线文档里的两段读数是不同时点的：`基线` 小节 62 处（9.x 开工前）、`现状` 小节 26 处（9.1–9.3 落盘后、脚本修好 top-level 拆分与分号处理之后）。四重核对全部对齐（`b5-script-consistency.log`）：

1. **时序**：`scan-tiers.mjs` mtime `18:50:58` → `design-tiers-baseline.md` mtime `18:51:08`，即「现状」小节是脚本定版后写下的读数，不是旧脚本的产物。
2. **算术对账**：基线 62 = 15 + 21 + 4 + 3 + 16 + 1 + 2；9.1/9.2/9.3 收掉 33（15 + 16 + 2），应余 29；脚本修复把 3 行 `var(--x, Npx)` 从「非静态 px」改判为档内（git-worktree `workspace-menu-adapter:27` / `fork-entry-menu:27` + open-in-editor `rows:27`），29 − 3 = **26** = 「现状」小节合计 ✓。
3. **逐包声明计数**：九个包的 `css / font-size / radius` 计数在「现状」与本票 after 之间**逐值全等**（见对照表末列）→ 9.1–9.8 只改取值 / 删无引用私有刻度块，未增删 `font-size` / `border-radius` 声明；22 个 css = 各包 css 列合计，扫描面无增减。
4. **判据探针**：用当前脚本跑固定 fixture（`/tmp/t97-fixture`，输出已入日志）验证修复语义——`var(--dsw-radius-md, 8px)` 按宿主声明值 12 判档内、尾分号不污染、多值 `8px 12px` 正确拆分、档内 13 放行；负向对照 `6px` / `15px` 仍各报 1 处（合计 2 处，RC=1）。与「现状」小节里 3 行 var 兜底消失、其余判据不变的读数一致。

旁证（`b5-head-tree-scan.log`）：对 HEAD 树（`b84ecfff`，12:24）复算得 60 处 ≠ 62，差额可完全解释——`62 − 3`（顶层拆分修复改判的 3 行 var 兜底）`+ 1`（HEAD 仍含 `dsh-plugin-shared/src/client/components/settings/settings-card-shell.module.css` 的 `font-size: 15px`，工作区迁移任务已删除该聚合 tab 样式）。所以基线 62 的分母只在「9.x 开工前的工作区」成立，HEAD 树不是基线快照。

## 命令读数

| 命令 | RC | 关键读数 | 日志 |
| --- | ---: | --- | --- |
| `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs --all` | **0** | 9 包 `violations=0`；`档位外声明：0 处` | `task-back/logs/b5-after.log` |
| `grep -rn -- '--dcp-fs\|--dcp-radius' packages/dsh-cost-panel/src` | 1（grep 无命中） | 0 行 | `task-back/logs/b5-private-scales.log` |
| 全仓自定义属性定义 / 刻度记号 / 样式表面三条 grep | 0 / 0 / —（前两条有命中，命中项即清单） | 无字号 / 圆角刻度；22 css 全在 src/client | `task-back/logs/b5-private-scales.log` |
| `pnpm -C packages/dsh-figma-mcp test` | **0** | `Test Files 20 passed (20)`、`Tests 487 passed (487)` | `task-back/logs/impl-9.7-test-dsh-figma-mcp.log` |
| `pnpm -C packages/dsh-figma-mcp typecheck` | **0** | `tsc --noEmit` 无输出 | `task-back/logs/impl-9.7-typecheck-dsh-figma-mcp.log` |
| `git status --porcelain=v1`（本票开工 19:26 / 收工 19:30 各一次，`sort` 后 diff） | 0（无本票引入的包文件差异） | 收工比对新增项全部是并发任务 10.1 的版本 lockstep 点位（`dsh-ui-plus` / `dsh-prompt-hub` 的 `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` 与 `docs/limits/*.md`，mtime 19:29 起，数量随其进度增长），无 CSS；本票自身只新增 `task-back/**` | 见「边界与疑点」第 1、8 条 |

figma-mcp 是「本来就合规」的对照包（基线 0 处、收敛后 0 处，`css=1 font-size=3 radius=0` 计数一字未变），其 test / typecheck 双 RC=0 说明全仓收敛没有弄坏这个本来就干净的包；487 用例 / 20 文件与 9.8 的读数一致。

## 边界与疑点

1. **只读 + 落证据**：本票只写 `task-back/**`（回执与日志）；未改任何包文件、未改 `tasks.md`、未 `git add` / `git commit`。开工前（19:26）与收工后（19:30）各取一次 `git status --porcelain=v1 | sort`：原有 103 项 dirty 为前序任务产物，收工比对新增的文件全部是**并发任务 10.1（版本 lockstep）**在 19:29 起写入的版本点位（数量随其进度增长），与本票无关，也不含 CSS（不影响档位读数）；本票自身未产生任何 `packages/**` 或 `docs/**` 差异。
2. **判据面**：扫描器只读 `src/client/**/*.css` 的 `font-size` / `border-radius` 行首声明；全仓 `.css` 共 22 个且全部位于各包 `src/client`，不存在判据面之外的样式表。行内 `style` 与 TS 常量不在条款与票面口径内（9.8 的正文档位另判）。
3. **解析口径边界**：`inherit` / `1em` / `0` 跳过；解析不出静态 px 的（calc / rem / % / 非 1 相对倍数）一律判档位外。当前 0 命中说明连这类「非静态」声明也没有残留。
4. **间距刻度仍在**：cost-panel 保留 `--dcp-sp-*` 间距族与颜色 / 宽度自定义属性（见私有刻度清单第 2 项）。R-2-CL-DESIGN-9 / -10 只判字号与圆角，故本票不判、不回填；若后续要收间距刻度，需先有对应条款，不能在 9.x 票面外扩判据。
5. **基线分母的成立条件**：62 对应「9.x 开工前的工作区」，不是任一 git 提交（HEAD 树为 60，差额已解释）。后续若有人重跑基线，必须用同一工作区状态，否则会与 62 对不上。
6. **HEAD 树复算属旁证**：`b5-head-tree-scan.log` 的解包目录在 `/tmp`，仅用于解释差额，不构成验收判据；长期留证的读数已写进本回执正文（日志目录不入库，见既有惯例）。
7. **无遗留疑点**：本票未发现「命中 0 但判据有漏洞」的情形——第 4 节的探针已覆盖 top-level 拆分、分号、多值拆分与两类负向对照。
8. **并发任务干扰已排除**：本票执行期间（19:26–19:31）另一并行任务在写 10.1 的版本 lockstep 点位（若干非 CSS 文件，数量随其进度增长）。`b5-after.log` 取的是收工前最终一次复算（19:30，覆盖并发改动后），读数仍 0；figma-mcp 的 test / typecheck（19:27）在并发改动前取得，且并发改动不含 `packages/dsh-figma-mcp/**`，读数不受影响。
