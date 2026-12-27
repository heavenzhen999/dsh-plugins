---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- 在 `scripts/check-repo.mjs` 的 `packages` 段新增 `checkPackageDirs()`（`R-2-CM-PKG-9`）：从 `packages/` 可入库路径面取一级条目，`packages/` 下只允许含 `package.json` 的包目录，目录名须与包名去 `@heavenzhen999/` 前缀后逐字相同（共享库固定 `dsh-plugin-shared`），每条违规带路径与条款编号。
- 新增 `checkPackageRoots(pkg)`（`R-2-CM-PKG-2`）：按可入库路径面归并包根直接条目，判公共必备文件与 `src/`、`tests/`，插件专属文件与 `locale/zh.json`、`locale/en.json`，放行可选 `assets/`、`SKILL.md`、包内 `scripts/`，报出包级 `.gitignore`、陌生条目与已跟踪的 `lib/` / `node_modules/` 生成目录条目；共享库保留公共必备与插件专属条目例外。
- 替换原 `checkPackages()` 中分散的必备文件/共享库断言并挂入新检查；`PKG-1/4/5/8` 与 `inject` 消费面判定保持原样。未新增 helper、未改持久化测试、未改 `packages/**` / `docs/standards/**` / `docs/门禁规范.md` / `docs/规范维护.md` / `tasks.md` 或其它 spec 产物，未创建 commit。
- 系统临时 git 夹具运行 20 项正反探针：RED 阶段 12 项新条款探针失败（预期条款未实现），GREEN 阶段 20/20 通过、`failures=0`；每项负例恢复后确认新增违规消失且基线零违规。夹具与临时脚本已清理，原始输出见 `task-back/impl-3.1.log`（`*.log` 已忽略，未入库）。

## 证据明细

- 规格对照：`requirements.md` 2.1、2.2、2.3、2.5、2.7、2.8、6.1；`design.md` `RepositoryChecks` 的 `PKG-2` / `PKG-9` 行、`System Flows` 的 F2、`Testing Strategy`（含验证协议 1–3）、`Error Handling`、`File Structure Plan` 的 `实施切片与提交原子性` / `不变文件与边界理由`。
- 改动文件：`scripts/check-repo.mjs`（仅 `packages` 段及必需调用点；新增 `checkPackageDirs`、`checkPackageRoots` 与相关常量，删除原 `checkPackages` 内旧的必备/共享库分支）。
- 完整原始输出落盘于 `task-back/impl-3.1.log`（370 行：RED、GREEN、仓库验证命令与整仓失败清单）。
- RED 阶段（`node /tmp/probe-3.1.mjs`，实现前）：`RED_RC=1`，`probes=20 failures=12`；失败项为 4 条 `PKG-9` 探针与 8 条新 `PKG-2` 探针（缺 locale 文件、包级 `.gitignore`、包根陌生条目、缺 `src`/`tests`、空 `tests/`、跟踪 `lib/` 条目等均未报出预期条款）；原有 `PKG-2` 必备文件与共享库例外探针保持通过。
- GREEN 阶段（`node /tmp/probe-3.1.mjs`，实现后）：`GREEN_RC=0`，`probes=20 failures=0`。关键探针输出：
  - 合法插件包 + 合法共享库布局：`check:repo通过`（RC=0，零违规）；可选 `assets/` + `SKILL.md` + 包内 `scripts/` 合法放行零违规；空目录不产生路径、不进入判定面。
  - `R-2-CM-PKG-9`：包目录名与包名不一致 `packages/dsh-demo` 命中；`packages/` 下无 `package.json` 的非包目录 `packages/dsh-broken` 命中；共享库目录改名为 `packages/dsh-shared` 命中「源码直出共享库目录固定为 dsh-plugin-shared」；`packages/loose.txt` 顶层文件命中。
  - `R-2-CM-PKG-2`：缺 `packages/dsh-demo/locale/zh.json` / `locale/en.json` 各命中；包级 `.gitignore` 命中；包根陌生条目 `packages/dsh-demo/stray.txt` 命中；缺 `src` / `tests` 与空 `tests/` 命中「缺少必备目录」；已跟踪生成目录条目 `packages/dsh-demo/lib` 与 `packages/dsh-plugin-shared/lib` 命中（消息含生成目录说明）；缺插件专属 `tsdown.config.ts`、缺公共必备 `vitest.config.ts`、共享库含插件专属 `cordis.patch.yml`、共享库缺公共必备 `README.md` 均保持原有条款命中。
  - 每条违规行均为 `<仓库相对路径>: <条款编号>: <消息>`；每条负例探针后重建干净夹具复跑，确认目标条目消失且整段零违规。
- 仓库验证命令与 RC（完整输出见 log）：
  - `node --check scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxfmt --check scripts/check-repo.mjs` → RC=0。
  - `pnpm check:standards` → RC=0（未改条款文档，标准元断言通过）。
  - `node scripts/check-repo.mjs packages` → RC=1（15 处：既有 `R-2-CM-PKG-1` 8 处旧布局存量红 + 本任务新增 `R-2-CM-PKG-2` 7 处包级 `.gitignore` 存量红）。
  - `node scripts/check-repo.mjs`（整仓）→ RC=1（284 处 = 基线 277 处存量旧布局/迁移 spec 红 + 7 处新增 `R-2-CM-PKG-2` 包级 `.gitignore`；条款计数：`R-1-CM-NAME-6` 128、`R-1-CM-TEST-1` 113、`R-1-HS-CFG-1` 16、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8、`R-2-CM-PKG-2` 7、`spec.json` 缺件 1）。无脚本异常、无 `R-2-CM-PKG-9` 存量命中、无其它段新增回归；存量红属迁移边界。
- 自查：未改 `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其他 spec 产物；改动文件无 `TODO` / `TBD` / `FIXME`；未提前实现 3.2 的 `package.json` 清单/`scripts/` 布局判定与 3.3 的 `docs`/`.kiro` 判定；`git diff --check` RC=0；临时夹具与 `/tmp/probe-3.1.mjs` 已删除。
