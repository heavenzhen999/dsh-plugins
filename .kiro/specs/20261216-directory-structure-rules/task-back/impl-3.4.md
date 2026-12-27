---
STATUS: READY_FOR_REVIEW
TASK: 3.4
RC: 0
EVIDENCE: task-back/impl-3.4.md
---

## 变更摘要

- `docs/standards/2-common-插件包骨架.md`：将 `R-2-CM-PKG-2` 改写为包根允许集（公共必备、插件专属必备、可选条目、禁止包级 `.gitignore`、生成目录 `lib/` / `node_modules/`、共享库公共必备与例外差异），判定方式按 `packages` 段逐项对齐；新增 `R-2-CM-PKG-9`（包目录名与包名去 `@heavenzhen999/` 前缀后逐字相同、`packages/` 下只放含 `package.json` 的包目录、共享库固定 `dsh-plugin-shared`，机械判定）与 `R-2-CM-PKG-10`（`assets/`、`SKILL.md`、包内 `scripts/` 的适用语义，业务层人工判定，写明核对步骤、期望值与依据，不伪装成门禁）；同步 `R-2-CM-PKG-8` 对旧「七个必备文件」的交叉引用。
- `docs/standards/1-common-工程基线.md`：更新 `R-1-CM-RT-2`（非共享包必含 `./locale/*.json` 导出键且目标值为 `./locale/*.json`，删除「存在 `locale/` 目录才强制」条件，保留原口径括注与共享库/其它键）；更新 `R-1-CM-RT-10`（`files` 允许集 `lib` / `cordis.patch.yml` / `README.md` / `locale` / `assets` / `SKILL.md`，非共享包 `locale` 必列，`assets/` 或 `SKILL.md` 存在时对应条目必列，`src` / `tests` / `scripts` 与配置文件禁入）；更新 `R-1-CM-RT-13`（`scripts/` 一级只放 kebab-case `.mjs` 与 `lib/` / `oxlint-plugin-dsh/`，`lib/` 允许被包配置直接导入的 `.ts` 工厂，包内 `scripts/` 平铺 kebab-case `.mjs` 与同名 `.d.mts`，`files` 不得列入 `scripts`，保留包 `package.json` scripts 仓库级命令禁令）；新增 `R-1-CM-RT-16`（`.kiro/` 根只允许 `settings/` / `specs/` / `steering/`，spec 目录名 `<YYYYMMDD>-<kebab-name>`，`feature_name` 与目录名逐字一致；既有阶段/审批/产物元断言不变且不挂条款编号）。
- `docs/standards/1-common-注释与文档.md`：新增 `R-1-CM-DOC-10`（`docs/` 根只允许 `规范维护.md`、`门禁规范.md` 与 `standards/`、`limits/`、`todo/`、`projects/`、`plans/`；`docs/projects` 一主题一文件与 `docs/plans` 冻结的人工口径指向 `../规范维护.md` §4）；未改切片 A 既定的 `DOC-3` / `DOC-6` 与历史证据，未新增 `DOC-11`。
- `docs/standards/README.md`：§1 将 `RT` 区间扩到 `R-1-CM-RT-16`（摘要加 `.kiro/` 根布局与 spec 命名）、`PKG` 扩到 `R-2-CM-PKG-10`（摘要加包目录名/包根允许集/可选条目人工判定）、`DOC` 扩到 `R-1-CM-DOC-10`（摘要加 `docs/` 根一级白名单）；新增 §3「按目录查」指针表，列固定为「目录或落点 / 主要条款 / 判定入口」，覆盖 `src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/`、仓库根；同步 §2 新包阅读路径表述。
- `docs/门禁规范.md`：`R-1-CM-RT-` 行承载段与命令补 `spec`，同步 `RT-2/10/13/16` 落地说明；`R-1-CM-DOC-` 行补 `DOC-10` 落地说明；`R-2-CM-PKG-` 行同步 10 条条款（9 条机械 + `PKG-10` 人工）与 `PKG-2/9` 落地说明，并在表下明确 `R-2-CM-PKG-10` 为业务层人工判定、无门禁、不进入 `check-repo` 判定面。
- `docs/规范维护.md`：§1.5 的 `docs/plans/`、`docs/projects/`、`.kiro/` 行补载体说明（`docs/` 根与 `.kiro/` 根白名单指向 `DOC-10` / `RT-16`；`docs/projects` 一主题一文件与 `docs/plans` 冻结写明为维护层人工巡检、不设门禁）；§4 补维护层人工巡检小节，写明可行核对步骤（`ls docs/projects`、`git status/diff/log -- docs/plans`）与依据；历史登记表与既有历史证据未改写。
- 新增/改写条款均保留既有节结构（条款 / 判定方式 / 负例复验），判定方式首句只写 `机械判定。` 或 `人工判定。`；新条款负例复验只引用 3.1–3.3 已落盘初步探针并明确标注系统性负例复验待切片 B 收口回填，未编造未执行证据。未改 `scripts/**`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其它 spec 产物（仅写本 task-back 回执与日志），未新增规范文件或并行规范文档，未创建 commit。

## 证据明细

- 规格对照：
  - `requirements.md` 2.1、2.2、2.3、2.4、2.5、2.6、2.7、2.8、4.1、4.2、4.3、4.4、4.5、5.1、5.3、5.4、5.5、6.2、6.4、6.5。
  - `design.md` `ClauseBaseline`（`PKG-2/9/10`、`RT-2/10/13/16`、`DOC-10` 行及约束）、`IndexAndMaintenanceDocs`、`File Structure Plan` 的 `Modified Files` / `不变文件与边界理由` / `实施切片与提交原子性`、`Testing Strategy`、`Error Handling`。
- 改动文件：`docs/standards/2-common-插件包骨架.md`、`docs/standards/1-common-工程基线.md`、`docs/standards/1-common-注释与文档.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`docs/规范维护.md`。
- 完整原始输出落盘于 `task-back/impl-3.4.log`（含关键命令、RC 与核对输出）。
- 验证命令与 RC（详见 log）：
  - `node scripts/check-standards.mjs` → RC=0，`check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`；S1/S2 索引区间与条款实际区间一致、S3/S4 判定方式首句与机械条款立据核查约束通过、S5 全部机械条款在归属表前缀命中（`PKG-9` → `packages`、`DOC-10` → `docs`、`RT-16` → `spec`）。
  - `node scripts/check-repo.mjs spec` → RC=1，唯一命中为既有外部项 `.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json`（无条款编号，非本 spec 新增）；无 `R-1-CM-RT-16` 命中。
  - `node scripts/check-repo.mjs docs` → RC=0（无 `R-1-CM-DOC-10` 或文档引用命中）；`node scripts/check-repo.mjs coordinates` → RC=0；`git diff --check` → RC=0。
- 一致性核对：
  - `README` §1 登记区间 `RT-1–16` / `PKG-1–10` / `DOC-1–10` 与条款实际首末条一致（`check-standards` S1/S2 RC=0）；§3「按目录查」表头固定为三列并覆盖 `src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/`、仓库根七行。
  - `门禁规范` 归属表按前缀可命中全部机械条款，`R-2-CM-PKG-10` 在归属行状态与表下注释、`README` §3 均标为人工判定且无门禁，不写成自动门禁；未新增框架层人工条款（`1-common-*` 无新人工判定条款）。
  - `规范维护` §1.5 载体说明与 §4 人工巡检步骤可按原文直接重放：`ls docs/projects` RC=0、`git status --porcelain docs/plans` RC=0、`git diff -- docs/plans` RC=0、`git log --oneline -n 3 -- docs/plans` RC=0（历史记录保留）。
  - 新条款负例复验所引消息均来自 `task-back/impl-3.1.log` / `impl-3.2.log` / `impl-3.3.log` 已落盘探针，并标注「系统性负例复验待切片 B 收口回填」；`R-2-CM-PKG-10` 负例复验标为 `未复核——人工注入`，未伪造已执行证据。
  - 历史证据与旧口径括注保留（如 `R-1-CM-RT-2` / `-10` 的原口径括注及既有日期证据），未保留与现行规则冲突的现行描述。
- 自查：改动文件无新增 `TODO` / `TBD` / `FIXME`；未越界改动 `scripts/**`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其它 spec 产物；未新增并行规范文件；未创建 commit。
