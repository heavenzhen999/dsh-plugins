---
STATUS: DONE
TASK: 2.1
VERDICT: APPROVED
EVIDENCE: task-back/review-2.1.md
---

## 变更摘要

- 核实 `git diff` 仅改动 4 个切片 A 脚本：`scripts/lib/src-scan.mjs`、`scripts/check-repo.mjs`、`scripts/oxlint-plugin-dsh/index.mjs`、`scripts/lib/cfg-ast.mjs`；`.kiro/steering/roadmap.md`（mtime 2026-12-16 23:01，早于任务）与两份 spec 目录属任务前既有/未跟踪产物，未改 docs、packages、limits/plans 与任务产物，无提交（HEAD 仍为 `df09e04d`）。
- LayoutModel 契约逐项符合设计：`PLUGIN_TOP_DIRS` / `allowedTopDirs`、`srcPositionOf`、`isAllowedBarrel`、`resolveImporterTarget`（返回 `srcRel`、无 `srcTop`），旧 `FACE_DIRS` / `DELIVERY_FACE_DIRS` 已删，四份脚本内无 `srcTop` 与旧面顶层路径判断残留。
- RepositoryChecks 切片 A 面已切换：`halves` 新顶层白名单 + `checkSrcLayout` 容器/平铺、`barrel` / `faces` 面键与互引 `host/<面>` / `client`、`imports` TYPE-6 经 `srcPositionOf`、`config` 新 schema 路径与模块根、`routes` 与 oxlint 路由目标 `src/host/routes/**`、`cfg-ast` 虚拟路径标签 `host/behaviors/config.ts`、新增 `checkNodeFacePresence`（`R-2-CM-PKG-1`），`expectedModule` 沿用路径派生仅同步注释。
- 独立核验：4 份脚本 `node --check` 全部 RC=0；`git diff --check` RC=0；独立复跑 `node scripts/check-repo.mjs` RC=1（164 处 = 128 NAME-6 / 16 CFG-1 / 11 NAME-5 / 8 PKG-1 存量旧布局迁移边界 + 1 处既有迁移 spec 缺 `spec.json`），与实现者证据一致；全量 `pnpm test` 按覆盖层不重跑（无行为包改动，基线 RC=0 见 `task-back/verify-baseline.md`）。
- 按 2.1 / 2.2 边界，tests 段镜像/替身语义（`specFaces` 旧面键）留给 2.2，运行时未崩溃。

## 证据明细

- 规格对照：`requirements.md` 1.1、1.2、1.3、1.5、1.6、5.2、6.1；`design.md` LayoutModel（262–297）、RepositoryChecks（299–330）、Modified Files / 不变文件与边界理由 / 实施切片与提交原子性（126–160）、Testing Strategy（356–373）、Error Handling（348–354）；`tasks.md` 第 11–18 行与 2.2 边界（20–25 行）。
- 独立命令输出：`/tmp/review-2.1-check-repo.log`（165 行，RC=1，条款计数 128/16/11/8 + 1 既有外部项）；`git diff --check -- scripts/` RC=0；`git status --porcelain` 无夹具残留。
- 实现者证据：`task-back/impl-2.1.md`、`task-back/impl-2.1.log`（426 行，含 RED/GREEN 夹具探针、oxlint 新旧路由路径探针、33 项 LayoutModel / cfg-ast 断言与仓库命令读数）、`task-back/verify-baseline.md`。
- 变更面核对：`git diff --stat` 为 5 个已跟踪文件（4 脚本 + 任务前既有 roadmap.md）；`.kiro/specs/20261216-directory-structure-rules/task-back/impl-2.1.log` 按 `.gitignore` 忽略未入库。
- 占位/密钥 grep：改动行无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 或密钥模式（`check-repo.mjs` 中的 `TODO` 为既有 DOC-7 判据代码）。
- 非阻塞备注：tests 段 `specFaces`（`scripts/check-repo.mjs` 5068–5095 行）与旧面键注释按 2.2 边界保留，待 2.2 调整；`barrelShape` 对 `src/host/<非法面>/index.ts` 落入通用文案，不影响条款编号与路径可定位性。
