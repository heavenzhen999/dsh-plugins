---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- 仅改 `scripts/check-repo.mjs`；未新增 helper 文件、持久化测试文件或提交，未触碰 `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其它 spec 产物；沿用 3.1 的包根/包目录判定未改动。
- `package-json` 段（`checkPackageJson`）：
  - `R-1-CM-RT-2`：非共享包一律要求 `exports["./locale/*.json"]` 存在且值为 `./locale/*.json`；删除「仅当 locale/ 目录存在时才要求」的条件；其余键集、`types`/`default` 双键与共享库 `exports` 直指 `./src/**` 例外保持。
  - `R-1-CM-RT-10`：保留现有 `files` 允许集（`lib`、`cordis.patch.yml`、`README.md`、`assets`、`SKILL.md`、`locale`）；非共享包要求列出 `locale`；可入库路径面存在 `assets/` 目录时要求列出 `assets`，存在 `SKILL.md` 时要求列出 `SKILL.md`；`src`/`tests`/`scripts` 等非允许条目仍报违规。
- `scripts` 段（`checkScripts` 与同文件内新增 `checkPackageScripts`）：
  - `R-1-CM-RT-13` 仓库级脚本：`scripts/` 下一级只允许 kebab-case `.mjs` 文件及 `lib/`、`oxlint-plugin-dsh/` 子目录；未知一级子目录报违规；`lib/` 下 `.ts` 仅放行被包 `tsdown.config.ts` / `vitest.config.ts` 导入的工厂，其它文件保持 `.mjs` + kebab 要求。
  - `R-1-CM-RT-13` 包内 `scripts/`：只允许平铺 kebab-case `.mjs` 与同名 `.d.mts`；单独 `.d.mts`、非 kebab、子目录、其它后缀均报 `R-1-CM-RT-13`。
  - 既有各包 `package.json.scripts` 的仓库级命令禁令保留。
- 新增违规均经 `add(clause, path, message)` 输出，消息带精确条款编号，路径为仓库相对路径。

## 证据明细

- 规格对照：
  - `requirements.md` 2.4、2.5、2.6、4.3、6.1（并复核 7.1–7.3 范围边界）。
  - `design.md` `RepositoryChecks` 的 `RT-2` / `RT-10` / `RT-13` 行、`System Flows` F2、`Testing Strategy`（含临时夹具验证协议 1–4）、`Error Handling`、`File Structure Plan` 的 `实施切片与提交原子性` / `不变文件与边界理由`。
- 改动文件：`scripts/check-repo.mjs`（仅 `package-json`、`scripts` 段及既有调用面；新增同文件 `checkPackageScripts` helper）。
- 临时 git 夹具正反探针（`node /tmp/probe-3.2.mjs`，系统临时目录创建最小 git 仓库、夹具用后即删）：
  - RED（实现前）：`RED_RC=1`，`SUMMARY probes=23 failures=12`；失败项为新判据尚未实现：缺 locale 导出（有/无 locale 目录各 1）、`files` 漏 `locale`/`assets`/`SKILL.md`、包脚本非 kebab、单独 `.d.mts`、`.d.mts` 非 kebab、包脚本子目录、包脚本非法后缀、仓库脚本未知一级子目录、`lib/` 非配置工厂 `.ts`。
  - GREEN（实现后）：`GREEN_RC=0`，`SUMMARY probes=23 failures=0`。覆盖：
    - 正例：合法插件清单（`files` 含允许项 + `./locale/*.json` 导出）、可选 `assets/`/`SKILL.md` 已在 `files` 中、包内 `scripts/verify-x.mjs` + 同名 `.d.mts`、仓库根 `.mjs` + `lib/` 工厂 `.ts` + `lib/helper.mjs` + `oxlint-plugin-dsh/index.mjs`、共享库例外，均零违规且 RC=0。
    - 负例：`R-1-CM-RT-2`（缺 locale 导出键、目标值非 `./locale/*.json`、产物 default 指向错）；`R-1-CM-RT-10`（`files` 漏 `locale`、已有 `assets/` 或 `SKILL.md` 未入 `files`、`files` 含 `src`/`tests`/`scripts`）；`R-1-CM-RT-13`（包脚本非 kebab、单独 `.d.mts`、`.d.mts` 非 kebab、包脚本子目录、包脚本非法后缀、仓库脚本未知一级子目录、顶层非 kebab、顶层非 `.mjs`、`lib/` 非配置工厂 `.ts`、包 `package.json.scripts` 仓库级命令）。
    - 每条负例均校验违规行带 `R-*` 条款编号与仓库相对路径，且无预期外条目；恢复后重建一致状态确认新增违规消失、基线零违规。
- 仓库验证命令与 RC（原始输出见 `task-back/impl-3.2.log`）：
  - `node --check scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-repo.mjs` → RC=0。
  - `pnpm exec oxfmt --check scripts/check-repo.mjs` → RC=0（All matched files use the correct format）。
  - `pnpm check:standards` → RC=0（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）。
  - `node scripts/check-repo.mjs package-json scripts` → RC=0，零违规（本任务未在真实仓库新增存量红：现有 8 个插件包均已声明 locale 导出、`files` 齐备；共享库为例外；仓库与包内脚本布局均合规）。
  - `node scripts/check-repo.mjs`（整仓）→ RC=1，284 处，与改动前基线完全一致（`R-1-CM-NAME-6` 128、`R-1-CM-TEST-1` 113、`R-1-CM-NAME-5` 11、`R-2-CM-PKG-1` 8、`R-2-CM-PKG-2` 7、`spec.json` 缺件 1），无新增违规、无 `R-1-CM-RT-2`/`R-1-CM-RT-10`/`R-1-CM-RT-13` 命中。
  - `git diff --check` → RC=0。
- 自查：改动文件新增内容无 `TODO` / `TBD` / `FIXME`（既有源码中的 `TODO` 仅属 `DOC-6`/`DOC-7` 与 `todo` 段既有代码，未改动）；`scripts/check-repo.mjs` 的 3.1 包根/包目录判据（`PKG-2` / `PKG-9`）与切片 A 判据未破坏；未提前实现 3.3 的 docs 根 / `.kiro` / spec 命名判定；`git status --short` 中任务代码改动仅 `scripts/check-repo.mjs`（`.kiro/steering/roadmap.md` 与未跟踪 spec 目录为派发前既有）；临时夹具目录与 `/tmp/probe-3.2.mjs` 未留在仓库。
- 完整原始输出落盘于 `task-back/impl-3.2.log`（823 行，`*.log` 已 gitignore）。
