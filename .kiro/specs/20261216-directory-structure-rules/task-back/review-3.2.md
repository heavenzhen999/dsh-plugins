---
STATUS: DONE
TASK: 3.2
VERDICT: APPROVED
EVIDENCE: task-back/review-3.2.md
---

## 变更摘要

- 真实 diff 中属 3.2 的改动仅为 `scripts/check-repo.mjs` 的 `package-json` 段与 `scripts` 段（含同文件新增 `checkPackageScripts` helper）；`packages` 段（`checkPackageDirs` / `checkPackageRoots`）为 3.1 未提交增量，未误算为本任务；HEAD 仍为 `8fef027c`，无单独提交，未触碰 docs/packages/limits/plans/tasks.md，未提前实现 3.3（无 `checkDocsRoot` / `checkKiroLayout` / `RT-16` / `DOC-10` 改动）。
- 对照设计 `RT-2` / `RT-10` / `RT-13` 与 F2 逐项核验：`RT-2` 非共享包一律要求 `exports["./locale/*.json"]` 存在且值恰为 `./locale/*.json`（删除“存在 locale 目录才要求”条件，其余键集/types/default 与共享库 `./src/**` 例外保持）；`RT-10` 允许集为 `lib`/`cordis.patch.yml`/`README.md`/`locale`/`assets`/`SKILL.md`，非共享包必列 `locale`，可入库面存在 `assets/` 文件或 `SKILL.md` 时对应条目必列，`src`/`tests`/`scripts` 等非允许项照报；`RT-13` 仓库脚本一级只放行 kebab `.mjs` 与 `lib/`、`oxlint-plugin-dsh/`，`lib/` 的 `.ts` 仅放行被包 `tsdown.config.ts`/`vitest.config.ts` 导入的工厂（kebab 仍判），包内 `scripts/` 只允许平铺 kebab `.mjs` 与同名成对 `.d.mts`，既有包 `package.json.scripts` 仓库级命令禁令保留。
- 所有新增违规经 `add(clause, path, message)` 输出精确条款编号与仓库相对路径；判定面取 `trackableFiles()`，空目录不入面，与 F2 一致；判定失败沿既有通道抛错，无静默吞错。未破坏 3.1/切片 A 判据。
- RED/GREEN 证据真实对应：`task-back/impl-3.2.log` 记录实现前 `failures=12`（均为本任务新增判据未命中）与实现后 `failures=0`；整仓基线/实现后均 284 处存量红且无 `RT-2/10/13` 命中；工作区无夹具残留或占位标记/密钥新增。
- 独立核验：`node --check` RC=0、oxlint RC=0、oxfmt `--check` RC=0、`node scripts/check-repo.mjs package-json scripts` RC=0；另在独立 `/tmp` 最小 git 夹具抽检（复制真实插件/共享库清单与仓库脚本）确认缺 locale 导出键、`files` 漏 `locale`、已有 `assets/` 未入 `files`、包内 `.d.mts` 单独出现、包脚本非 kebab、仓库脚本未知一级子目录、`lib/` 非工厂 `.ts` 均报对应条款与路径，恢复后基线零违规，共享库例外正例通过。

## 证据明细

- 真实 diff：`git diff -- scripts/check-repo.mjs`（3.2 改动位于 `checkPackageJson` 与 `checkScripts` / 新增 `checkPackageScripts`；`packages` 段为 3.1 增量）；`git status --porcelain` 仅 `scripts/check-repo.mjs` 为任务代码改动（`.kiro/steering/roadmap.md` 与未跟踪 spec 目录为派发前既有）；`git log --oneline -1` = `8fef027c`。
- 规格核对：`requirements.md` 2.4、2.5、2.6、4.3、6.1；`design.md` L155–160（实施切片与提交原子性）、L166（F2）、L238–245（RepositoryChecks 条款行）、L299–330（RepositoryChecks 明细）、L348–354（Error Handling）、L356–373（Testing Strategy）；`tasks.md` L45–68（3.1/3.2/3.3 边界）。
- 实现者证据：`task-back/impl-3.2.md`、`task-back/impl-3.2.log`（RED L1–118、GREEN L120–232、仓库验证 L234–823；整仓基线/实现后均 284 处）。
- 独立命令输出：`/tmp/r32-check.log`、`/tmp/r32-lint.log`、`/tmp/r32-fmt.log`、`/tmp/r32-pkgjson-scripts.log`；独立夹具探针输出见本次评审执行记录（基线 RC=0；7 组负例各命中预期 `R-1-CM-RT-2` / `R-1-CM-RT-10` / `R-1-CM-RT-13`，恢复后 RC=0）。
- 边界与非阻塞说明：未发现 Critical / Important 发现；共享库在 `files` 中允许列 `locale`（非必需）为 design `RT-10` 允许集口径的自然结果，非缺陷。
