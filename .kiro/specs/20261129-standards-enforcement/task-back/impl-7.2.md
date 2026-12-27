# 任务 7.2 · 完成断言

> 执行者：主控（lead）。工作区 worktree `auto-cc3168e4`，分支 `worktree/auto-cc3168e4`。
> 新鲜证据的 HEAD：`39671b66`（7.2 裁决落地的那条规则面提交）。
> 本票只写两处产物：本回执与 `task-back/verify-7.3-full-suite.log`；不改产品代码。

## 0 断言

- **结论：FEATURE_GO**（本 feature 可交付）。
- **新鲜证据**：本回执成文前最后一次代码内容变化是 `39671b66`，之后仅 `pnpm check:all` 运行与文档写入；运行读数 `RC=0`、9 项全 `ok`、退出码 `0`（2026-12-02T11:08:18+0800），日志 `task-back/verify-7.3-full-suite.log`（首行 `RC=0 失败清单：无`，末行 `退出码=0`）。
- 7.1 报告的 `MANUAL_VERIFY_REQUIRED` 三条未满足（`R-1-CM-RT-10` / `R-1-CM-RT-8` / `R-1-CM-RT-11`）已在 7.2 内各自裁决并落地，见 §2；`requirements.md` 的 9 个需求、41 个验收子项现无未满足项。

## 1 五要件逐项核对

| # | 要件 | 证据（一线读数） | 结论 |
| --- | --- | --- | --- |
| 1 | 全量套件结果 | `pnpm check:all` → `lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build` 九项 `ok`，`check:all 通过（9 项）`，退出码 0 | 满足 |
| 2 | 运行时冒烟 | 四个注入复验，各「注入报出 → 撤销零命中」：`R-1-CM-RT-8` 包名面（往 `dsh-figma-mcp` 的 `inject` 注入 `@deepseek-ai/dsh-host-webserver`）、`R-1-CM-RT-8` 值导入面（从 `dsh-open-in-editor` 的 `inject` 摘掉 `client-ui-primitives`）、`R-1-CM-RT-11` 根级文件面（`rt11-probe-file.txt`）、`R-1-CM-RT-11` 一级目录面（`rt11-probe-dir/a.txt`）。另 `pnpm -C packages/dsh-open-in-editor test` → 31 files / 637 passed（补 `inject` 后无回归） | 满足 |
| 3 | 需求覆盖 | `task-back/validate-full.md` §2 的 9 需求 41 子项矩阵：39 项满足、1 项形式满足、1 项（需求 5.4）当时不满足；本票将其闭合。逐条复核见 §2 每项的「复核命令」 | 满足 |
| 4 | 跨任务集成 | 判据载体统一在 `scripts/check-repo.mjs`（23 段 / 10 包）与 `scripts/check-standards.mjs`（S1–S6）；三张规则表 ⇄ `.oxlintrc.json` 启用面双向等集（31 / 31）、143 条条款首句全覆盖、108 条负例复验行首合规；`pnpm check:gate` 零命中 | 满足 |
| 5 | 设计端到端对齐 | `design.md` 的 C1–C8 组件在代码均有落点（`validate-full.md` §4 逐条给出文件与函数）；本票未新增或删除组件，只改 `root` 段与 `package-json` 段的判据函数体，均落在 C7（判据载体）与 C2（平台面）名下 | 满足 |

## 2 三条裁决的落地

### 2.1 `R-1-CM-RT-10`（7.1 期间已订正）

- 裁决：条款的 `files` 允许集补 `SKILL.md`（`dsh-figma-mcp` 以它为随包技能入口）。
- 落点：`docs/standards/1-common-工程基线.md:104`；判据未改（`check-repo.mjs` 的 `package-json` 段允许集早已含 `SKILL.md`）。
- 复核：`node scripts/check-repo.mjs package-json` 零命中；`packages/dsh-figma-mcp` 的 build 步 `[verify-skill-bundle] 通过`。

### 2.2 `R-1-CM-RT-8`（本轮按用户裁决重写）

- 裁决：**不改包清单**。原文「`client.inject` 集合与 `devDependencies` 平台包集合一致，两个方向均视为违规」按机制不成立——`client.inject` 是宿主装配客户端行的组合边，不是依赖声明：只做类型增补的包（`client-ui-slots` 一类）必须只留 `devDependencies`；`dsh-client-ui-settings-plugins`、`dsh-client-ui-workspace` 在本仓未安装，无法声明依赖。条款改成两条可判面，集合关系两个方向都写进不判面。
- 判据：① 包名面——`client.inject` 成员必须以 `@deepseek-ai/dsh-client-` 开头（前缀由 `dsh-` 收窄）；② 值导入面——新增 `checkClientInjectEdges()`，`src/client/**` 的值导入（`import type` / `export type` 除外）引用的 `client-*` 包必须在 `client.inject` 里。
- 真漏：值导入面实测命中 1 处（`dsh-open-in-editor` 用了 `client-ui-primitives` 却没注入），已单独一笔修（`6ecfae53`），该包 637 个用例全绿。
- 复核：`node scripts/check-repo.mjs package-json` 零命中；两面各注入一次均报出、撤销后零命中。

### 2.3 `R-1-CM-RT-11`（本轮按用户裁决接上）

- 裁决：白名单补 `.kiro/`、`design/`，接上目录判据（不迁目录）。
- 判据：`checkRoot()` 改为按 `listTrackableFiles(REPO_ROOT)` 的一级条目判——根级文件与一级目录两面都判；被 `.gitignore` 收掉的 `logs/`、`tmp/` 自然不进判定面。删掉 `void ROOT_ALLOWED_DIRS`。为支持根目录取面，`scripts/lib/repo.mjs` 的 `listTrackableFiles()` 在 `pathspec` 为空时不再传 `-- ''`。
- 顺带订正：条款正文的 `oxlint.json` 改为实况 `.oxlintrc.json`。
- 复核：`node scripts/check-repo.mjs root` 零命中；注入 `rt11-probe-dir/a.txt` 与 `rt11-probe-file.txt` 各报出一次，删除后归零。

## 3 残余与不判面（已登记，非待办）

- `inventory.md` §4.1 现登记 8 条残余不判面（本轮新增 `RT-8`、`RT-11` 两条，均已写成「已裁决」而非「待裁决」）；`docs/todo/20261026-规范落地差距.md` §13.2 逐条对应，两条待裁决原文保留并追加「已闭合（2026-12-02）」结论。
- 条款自身写明的不判面：`R-1-CM-RT-8` 的集合关系两个方向与「`inject` 里的非导入项」；`R-1-CM-RT-11` 判的是可入库面，`.gitignore` 收掉的本地目录不判。两处都写进 `**判定方式**` 正文，避免下一轮按对称性重做一遍。

## 4 已知证据链缺陷（不属 7.2 要件，保留现状）

- `task-back/impl-6.1.md`～`impl-6.4.md` 四份回执缺失（7.1 的 D7）。6.1 有 `logs/task-6-1-*.log` 可代，6.2～6.4 只有提交说明；按「不补写未发生的记录」保留。
- 7.1 的 D6（`settings-register.spec.tsx` 路径不存在）是**误判**：`tasks.md` 6.3 写的是 `packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx`，该文件存在，其第 365 行的冗余 spread 已随 6.3 就地去掉了。
