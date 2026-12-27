STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 0
EVIDENCE: .kiro/specs/20261129-standards-enforcement/task-back/impl-1.3.md

## 变更摘要

1. `scripts/check-standards.mjs` 单文件改写：`add` 改为 `(clause, file, message, line)`（与 `check-repo.mjs` 同签名），既有 S1 / S2 的 8 处调用点全部换到新签名，结构类条目 `clause` 传 `null`，报告行落 `-`。
2. 新增 S3（`**判定方式**` 首句以 `机械` / `人工` 开头时必须逐字为 `机械判定。` 或 `人工判定。`）与 S4（已标机械的条款块内不得出现 `**立据核查**`），两组各自跑完、共用一次 `report()`。
3. 报出编号：违规条款自己的编号放 `clause` 位，承载条款 `（R-1-CM-RS-5）` 放消息尾；违规行位置分别是该条款的 `**判定方式**` 行与 `**立据核查**` 行（`clauses.mjs` 不暴露这两行，按 `ClauseRecord.line` 起的块重读文件、跳过围栏定位）。
4. 缺首句（不以 `机械` / `人工` 开头）本波次不报；`人工核验` / `机械核验` 两个旧口径开头同样按「未加首句」处理（理由见「口径偏差」）。
5. 条款块解析到 0 条时以 `R-1-CM-RS-5` 为两组各报一条错，不返回空集；S4 的「已标机械」子集为空是合法中间态、不报。
6. 通过摘要追加条款数：`check:standards通过（19 个族登记、142 条条款）`。

## 证据明细

### 口径偏差（需控制器知晓）

- 先按任务原文逐字实现（以 `机械` / `人工` 开头即必须合法）：`pnpm check:standards` = `RC=1`、17 处命中，全部是 `**判定方式**：人工核验…` 旧口径行（`2-client-设计稿.md` 12、`2-client-配置页形态.md` 3、`2-common-包间依赖矩阵.md` 1、`2-common-跨包共享与复制.md` 1），日志 `logs/task-1-3-base.log`。
- 这 17 条在 `readClauses()` 里本来就是 `type=null` 的「有行但无合法首句」形态（review-1.2 记为「判定方式行为散文（无首句）」）。为同时满足本任务「中间态零命中」且不越界改条款文档，S3 对这两个旧口径开头豁免（`LEGACY_OPENERS`，两行）；覆盖半边在收尾波次会经 `type=null` 把这 17 条全部报出，故无判据真空。
- 若不接受该豁免：删掉 `LEGACY_OPENERS` 与相应 `if` 行即回到逐字判别式，代价是门禁在 17 行改写前恒红，1.4 / 1.5 的零命中验收同时不可达。这是 spec 内部的口径冲突，按裁决执行。

### 注入与恢复（真实仓库文件，均以 `git checkout -- <明确路径>` 恢复）

- S3：把 `2-common-包间依赖矩阵.md:54` 的 `R-2-CM-DEP-3` 首句改为 `机械算吧。` → `RC=1`，输出 `docs/standards/2-common-包间依赖矩阵.md:54: R-2-CM-DEP-3: 判定方式首句「机械算吧。」…（R-1-CM-RS-5）`；恢复后复跑 `RC=0`、零命中。日志 `logs/task-1-3-inject-s3.log`、`logs/task-1-3-restore-s3.log`。
- S4：同一行改为 `机械判定。`（该条款块 58 行有 `**立据核查**`）→ `RC=1`，输出 `…:58: R-2-CM-DEP-3: 已标机械判据的条款出现「立据核查」（R-1-CM-RS-5）`；恢复后复跑 `RC=0`、零命中。日志 `logs/task-1-3-inject-s4.log`、`logs/task-1-3-restore.log`。
- 人工判据的立据核查不报：中间态基线里 `R-2-CM-DEP-3` 正是「人工核验 + 立据核查」形态，`pnpm check:standards` 零命中即为证。
- 两组注入均用最终代码复跑取数（先改后 `oxfmt` 一次，注入实验在其后重做）。

### 门禁

- `pnpm check:all`：`RC=0`，9 项全 `ok`；日志 `logs/task-1-3.log`。
- 单项：`pnpm check:standards` `RC=0`、零命中（19 个族登记、142 条条款）。
- 首跑 `check:all` 曾 `RC=1`（`lint` 的 `no-plan-coordinate` 命中注释里的裸 `§2.2`、`fmt:check` 未格式化），改正后重跑 `RC=0`。

### 边界

- 工作区改动仅 `scripts/check-standards.mjs`（加本回执）；未改 `scripts/lib/**`、条款文档、登记表、配置、`tasks.md`。
- 工作区另有一处 `.kiro/steering/roadmap.md` 改动（23 行新增），开工 `git status` 时已存在，非本任务所为，未触碰。
- 本文件内无 `TBD` / `TODO` / `FIXME`（`rg` 零命中）。
