---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.md
---

## 变更摘要

- 按设计 `Testing Strategy` 在系统临时 git 夹具中完成 2.1 / 2.2 新增或改写机械判据的正反探针：`NAME-3/4`（项目配置 oxlint）、`NAME-5/6`、`TYPE-6`、`CFG-1/2/5/6`、`ROUTE-1/2/3/4/5/6/7`、`LIFE-1/2/3/4` 路径口径、`PKG-1/5/7/8`、`TEST-1/3/7/8`、`DOC-3/6`；每条探针均先跑基线（目标段零违规）、注入后确认预期条款编号与路径命中、恢复后确认新增违规消失，共 86 项探针/对照、210 项断言全 OK，`failures=0`。未在夹具或本仓写探针文件；临时夹具与脚本已清理。
- 在独立 oxlint 夹具中以项目 `.oxlintrc.json`（含本地插件）运行路由三规则：`src/host/routes/**` 的 `route-factory` / `loopback-first` / `route-effect` 分别命中 `R-1-HS-ROUTE-1/3/6`，同内容放旧 `src/routes/**` 均 RC=0；新旧两文件同跑仅新路径命中。`NAME-3` 新布局 6 段正例 RC=0、7 段负例命中 `R-1-CM-NAME-3`；`NAME-4` 重复 `node` 段负例命中 `R-1-CM-NAME-4`。`LIFE-1`–`LIFE-4`：`src/host/behaviors/**` 命中对应规则，`src/host/routes/**` 不命中本族（由路由族承接），旧 `src/routes/**` 不再豁免 `LIFE-1`。
- 8 份受影响标准文档的 30 条条款 `**负例复验**` 就地追加 `2026-12-17 切片 A 复验` 记录（保留既有带日期历史证据与原口径括注）：`1-common-命名与目录.md` 4 条（`NAME-3/4/5/6`）、`1-common-类型与依赖.md` 1 条（`TYPE-6`）、`1-common-注释与文档.md` 2 条（`DOC-3/6`）、`1-host-配置与设置.md` 4 条（`CFG-1/2/5/6`）、`1-host-路由与端面.md` 7 条（`ROUTE-1`–`ROUTE-7`）、`1-host-生命周期.md` 4 条（`LIFE-1`–`LIFE-4`）、`2-common-插件包骨架.md` 4 条（`PKG-1/5/7/8`）、`1-common-测试形态.md` 4 条（`TEST-1/3/7/8`）。
- 探针未发现切片 A 判据缺陷，未新增/修改脚本逻辑；未改 `packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`docs/规范维护.md`、`1-client-组件形态.md`、`tasks.md` 或既有 spec 产物；未新增规范、测试或 helper 文件。
- 按切片 A 提交边界以显式 14 个规则面路径一次提交：`8fef027c feat(20261216-directory-structure-rules): 切片 A：切换 src/host 布局模型与既有路径判定面`；提交说明写明 `check:repo` 存量旧布局红由迁移 spec `20261216-directory-structure-migration` 承接，以及因存量未迁 + 既有迁移 spec 缺 `spec.json` 使 `pnpm check:all` 必红而使用 `--no-verify`；提交用后 `git log --oneline -1` 确认，`git status --porcelain` 仅余任务前既有 `.kiro/steering/roadmap.md` 与两份未跟踪 spec 目录（含本任务回执/日志）。

## 证据明细

- 规格对照：`requirements.md` 6.3、6.6、7.1、7.2、7.3；`design.md` `ClauseBaseline`、`RepositoryChecks` 切片 A 行、`Testing Strategy`（含验证协议 1–4）、`File Structure Plan` 的 `实施切片与提交原子性` / `Modified Files` / `不变文件与边界理由`、`Error Handling`；`tasks.md` 第 35–41 行。
- 完整原始输出（夹具基线、86 项探针与 oxlint 夹具的注入/恢复输出、仓库验证命令与整仓失败清单）落盘于 `task-back/impl-2.4.log`（`.gitignore` 的 `*.log` 忽略，未入库；1055+ 行）。
- 仓库验证命令与 RC：
  - `node --check scripts/check-repo.mjs` / `scripts/lib/src-scan.mjs` / `scripts/lib/cfg-ast.mjs` / `scripts/oxlint-plugin-dsh/index.mjs` → 各 RC=0。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix <4 个改动脚本>` → RC=0。
  - `pnpm exec oxfmt --check <4 个改动脚本>` → RC=0（4 files，正确格式）。
  - `node scripts/check-standards.mjs` → RC=0（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）。
  - `git diff --check`（提交前）与 `git diff --check HEAD~1 HEAD` → 均 RC=0。
  - 整仓 `node scripts/check-repo.mjs` → RC=1（预期迁移边界）：277 处 = `R-1-CM-NAME-6` 128 + `R-1-CM-TEST-1` 113 + `R-1-HS-CFG-1` 16 + `R-1-CM-NAME-5` 11 + `R-2-CM-PKG-1` 8（均为存量旧布局命中新条款，由迁移 spec 承接）+ 既有 `.kiro/specs/20261216-directory-structure-migration/spec.json` 缺 `spec.json` 1；与任务 1 基线（1 处既有外部项）及 2.2 读数（277 处）一致，无脚本异常/未捕获错误/无关段回归。
- 探针覆盖摘录（完整消息与恢复输出见 log）：
  - `halves`：`NAME-6` 顶层旧目录/根文件/`host/` 根文件与索引/非面目录/三处平铺/共享库例外与 `NAME-5/6`；`PKG-1` 缺失 `src/host/behaviors/` 报 `R-2-CM-PKG-1`，新路径归属三类与旧顶层目录不再进入半区归属。
  - `barrel` / `faces`：`NAME-5` 允许层级正例零违规，`src/host/index.ts`、`src/shared/index.ts`、类别/面内嵌套、共享库非放行 barrel 与 `host/routes/index.ts` 互引 `../behaviors/config.ts` 均命中对应文案；`PKG-7` 未进清单/一文件两动作/清单缺文件命中，旧 `src/routes/old.ts` 零命中；`PKG-1` 缺失行为面探针在 `packages` 段命中。
  - `config`：`CFG-1` 旧落点与旧导出路径命中、新路径与 `./host/behaviors/config.ts` 正例零违规；`CFG-2` 新 schema 路径缺 `.volatile()` 命中、旧路径仅报 `CFG-1` 不报 `CFG-2`；`CFG-5` 默认 token `1000` 同源放行/`999` 命中；`CFG-6` 新 schema 凭据字段 `apiKey` 出境命中。
  - `imports`：`TYPE-6` 新路径双向互引命中，`shared` 与旧 `src/routes/**` 放行。
  - `routes`：新路径 `ROUTE-2/4/5/7` 各子形态命中，旧 `src/routes/old.ts` 零命中；oxlint `ROUTE-1/3/6` 新路径命中、旧路径不命中。
  - `tests`：`TEST-1` 顶层旧目录/缺镜像父目录命中、`stubs`/根/同目录辅助正例；`TEST-3` 替身表任意文件名正例、缺文件/未登记/跨包 import/空表命中；`TEST-7` 单面错位/镜像下沉缺失/多面错落点/共享库 `node` 面错位命中、正例多面共同祖先 `tests/host/multi.spec.ts` 零违规；`TEST-8` 根单面（含 `src/index.ts` + `src/client/index.ts` 计 `client` 面）与共享库根单面命中、根多面与零面正例。
  - `docs`：`DOC-3` 新 `node` 路径段 `@module` 正例、旧标签命中；`DOC-6` 新路径引用正例，不存在路径/裸 `src/` 路径/旧路径引用命中。
- 清理与状态：系统临时夹具目录、探针脚本与临时日志已删除（`impl-2.4.log` 留在已 gitignore 的 `task-back/` 作为证据）；提交后 `git status --porcelain` 仅剩既有 ` M .kiro/steering/roadmap.md` 与未跟踪 `.kiro/specs/20261216-directory-structure-migration/`、`.kiro/specs/20261216-directory-structure-rules/`；无规则面未提交改动、无 `packages/**` 改动、无夹具残留。
