---
VERDICT: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3.md
---

## 结论摘要

1. 门禁与证据：本人复跑 `pnpm check:standards` → `RC=0`、零命中（19 个族登记、142 条条款）；`logs/task-1-3.log` 9 步全 `# exit: 0`、「check:all 通过（9 项）」，生成于 12:26:20，晚于最终代码 12:25:26。
2. 签名：`check-standards.mjs:27` 与 `check-repo.mjs:66` 逐字一致；S1 / S2 的 8 处调用点全部前置 `clause`，其余判定逻辑零改动；`report.mjs` 的 `clause ?? '-'` 用探针实测（省略与显式 `null` 都落 `-`）。
3. S3：注入 `机械算吧。` → `RC=1`，报 `R-2-CM-DEP-3` @ `:54`、消息尾 `（R-1-CM-RS-5）`；恢复后 `RC=0`。S4：`机械判定。` + 立据核查 → `RC=1` @ `:58`；恢复后 `RC=0`。全仓 28 处立据核查都挂在 `type=null` 条款上，S4 不报，人工判据的立据核查确实是合法形态。
4. 零行解析：把 `readClauses` 替成 `() => []` 的 /tmp 探针 → `RC=1`，S3 / S4 各报一条 `R-1-CM-RS-5`，不 `return` 空集。
5. 旧词豁免（`人工核验` / `机械核验`）裁决：**接受**。逐字判别式在中间态必红（自身复现 17 处）；豁免是「零命中」可观察完成的最小做法，且与 C1 数据模型（这 17 条 `type=null`）一致；纯词法判别式下不存在「用数据表达」的替代写法（用 `type===null` 会把 `机械算吧。` 一并放过，破坏 1.5 的负例要求）。
6. 边界：工作区仅 `scripts/check-standards.mjs`（+ 回执）；`.kiro/steering/roadmap.md` 为开工前既有改动（mtime 02:13），未碰 `clauses.mjs` / 条款 / 登记表 / 配置 / `tasks.md`。

## 核实明细

### 机械检查（按 kiro-review §机械检查）

- **回归**：`pnpm check:standards`（唯一受影响的门禁）`RC=0` 零命中；`check:all` 9 步 `# exit: 0`，不重跑全量（读 `logs/task-1-3.log`）。
- **占位标记**：`scripts/check-standards.mjs` 内 `TBD|TODO|FIXME|HACK|XXX` 0 命中。
- **密钥**：`sk-|ghp_|AKIA|PRIVATE KEY` 0 命中。
- **边界**：`git -c core.quotePath=false diff --name-only` = `.kiro/steering/roadmap.md`、`scripts/check-standards.mjs`；前者 mtime 02:13、内容是阶段 7 规划文字（与本任务实现无关），属开工前既有。
- **RED 证据**：本仓行为类任务的 RED 形态是「注入 → RC=1 + 编号 → 恢复 → RC=0」。四份日志齐全：`task-1-3-base.log`（逐字判别式 17 处 RC=1）、`task-1-3-inject-s3.log`、`task-1-3-inject-s4.log`、`task-1-3-restore-s3.log` / `task-1-3-restore.log`；四份 mtime 12:26:27–28，均晚于最终代码 12:25:26，即用最终代码取数。
- **静态面**：改动只用 `readClauses()`（C1，设计允许的入向）、`readText`、`fileExists`、`walk`、`report`；无新依赖、无 Markdown 解析库，符合 C2 的依赖约束。

### 旧词豁免：三问复核

**1) 首段前导词实况（自己复算，不信回执）**：按 `clauses.mjs` + 本文件的块扫描逻辑独立复算 142 条，`**判定方式**` 首段以 `机械` / `人工` 开头的**只有 17 条，全部是 `人工核验` 开头**，四种尾形态：`：`（DESIGN-1～6、DEP-3、SHARE-2，共 8）、`（`（DESIGN-7～11，共 5）、`。`（CFG-6 / CFG-20 / CFG-22，共 3）、`，`（DESIGN-12，共 1）；分布 = 设计稿 12 + 配置页形态 3 + 包间依赖矩阵 1 + 跨包共享与复制 1 = 17。`机械核验` 全仓 **0** 处（依据是现行 `docs/规范维护.md` §2.2「一条规则必须为「机械核验」或「人工核验」」的二择一，属对称提前量，不是凭空加词）。

**2) 逐字实现是否恒红**：会。`logs/task-1-3-base.log` 17 处、`RC=1`，与我的复算一致；而这 17 条在 C1 里本来就是 `type=null`（review-1.2 已记为「判定方式行为散文（无首句）」）。任务卡的「逐字判别式」与「可观察完成 RC=0 零命中」在本仓现有数据上互斥，属任务卡级别的口径冲突，不是实现者能靠改代码消解的分歧。

**3) 是否有更贴设计的做法（「用数据表达」）**：没有可行解。判别式是纯词法的；能用的「数据」只有 `ClauseRecord.type`，而 `type` 对**任何**非法首句都记 `null`——若 S3 改成「`hasJudgeLine && type===null` 即视为未加首句」，则 `机械算吧。` 也会被放过，直接破坏 1.5 的负例要求（`机械算吧。` 必须报）。改成按 17 个条款编号的白名单只会更脆、更大。因此硬编码旧词表就是本波次的最小做法；而且它**不制造永久判据真空**：6.1 的覆盖半边要求「缺首句」与「首句不以 `机械` / `人工` 开头」同分支报，落到 `!LEGAL_SENTENCES.has(firstSentence)` 形态后 17 条（若还残留）会全部被报；6.1 另有「带合法首句条款数 = 143」的验收，两层都能兜住。

**4) 反例实测（探针直接求值本文件的 `isIllegalFirstSentence`）**：`机械算吧。`→true（报）；`人工判定，x。`→true（报）；`机械判定`（缺句号）→true（报）；`人工算了吧。`→true（报）；`大概算机械。`→false（不以 `机械`/`人工` 开头，逐字判别式同样不报，属覆盖半边）；`人工核验。`/`人工核验：…`/`人工核验一下。`/`机械核验：…`→false（豁免）。也就是说豁免放过的是「以旧口径词声明类型」这一**类**，不是任意将来字符串；`机械算吧。`、`大概算机械。` 这两类都没有被豁免放过。

**5) 注释**：`scripts/check-standards.mjs:103-107` 写明了理由（§2.2 首句二择一之前的旧口径）、范围（全仓 17 处）、处置（按「未加首句」本波次不报）与去向（收尾波次的覆盖半边报，改写后自然消失）。理由与去向齐备；**失效条件未写成「6.1 落覆盖半边时删除本豁免」这种可执行形式**，见 FINDINGS 第 2 条。

### S3 / S4 判据逐条

- S3：`机械判定。` / `人工判定。` 逐字比对（`LEGAL_SENTENCES`）；首段取到首个 `。`，无句号整行也算首段（与条款写法一致）；报出位置是 `**判定方式**` 行（注入实测 `:54`）；`clause` 位放违规条款自己的编号，消息尾 `（R-1-CM-RS-5）` 逐字符合任务原文与 design C2 表。
- S4：只对 `clause.type === '机械'` 报（`check-standards.mjs:185`）；当前全仓 `type=机械` 为 0 条，故 S4 判据集合为空集——与 design「波次 1：S4 判据集合为空集」一致；注入 `机械判定。` 后同一条款的立据核查被报在 `:58`，说明块扫描（`ClauseRecord.line` 起、跳过围栏、遇下一个 `## ` 停）定位正确。28 处立据核查全部 `type=null`，S4 不报，需求 4.4「人工判据的立据核查合法」在数据面上成立。
- 报出形制：`docs/standards/2-common-包间依赖矩阵.md:54: R-2-CM-DEP-3: 判定方式首句「机械算吧。」不是「机械判定。」或「人工判定。」（R-1-CM-RS-5）`——`<文件>:<行>: <条款编号>: <消息>` 与 `docs/门禁规范.md` §2 一致；消息不复述文件名、不复述本条编号。
- 通过摘要 `check:standards通过（19 个族登记、142 条条款）`：design C2 明确 `report('check:standards', entries, detail)` 带 detail，不是漂移。

### 解析零行

`check-standards.mjs:170-173` 在 `clauses.length === 0` 时以 `CARRIER = R-1-CM-RS-5` 各报一条 S3 / S4 的错，不 `return`。用 /tmp 探针把 `readClauses` 替成 `() => []` 实跑：`RC=1`，输出两行 `docs/standards: R-1-CM-RS-5: 条款块解析到 0 条：S3 / S4 无从判定…`。符合「任一组解析零行按该组编号报错」。

### 证据真实性

- `logs/task-1-3-inject-s3.log`：`RC=1`、编号出现、行号 `:54`；`task-1-3-restore-s3.log`：`RC=0` 零命中。
- `logs/task-1-3-inject-s4.log`：`RC=1`、编号出现、行号 `:58`；`task-1-3-restore.log`：`RC=0` 零命中。
- `logs/task-1-3.log`：9 步全 `ok`、末行 `check:all 通过（9 项）`（`scripts/check-all.mjs` 仅在全部 `exit=0` 时打印该行），9 份 step 日志均带 `# exit: 0`。
- `git status --porcelain`：` M .kiro/steering/roadmap.md`、` M scripts/check-standards.mjs`、`?? …/task-back/impl-1.3.md`——与开工前既有面一致，无注入残留。

### FINDINGS

1. **FYI（旧词豁免的裁决依据已记录）**：`LEGACY_OPENERS` 是任务卡「写死判别式」与仓库既有 17 行之间的唯一可解，不是静默替换；建议控制器在 spec 侧（`design.md` Migration Strategy 波次 1 行或任务卡 1.3 备注）补一句记录，避免后续评审把它当成未申报偏离。
2. **Suggestion**：`check-standards.mjs:103-107` 的注释缺「何时删除」的可执行形式；建议补「6.1 落覆盖半边时删除本豁免」。
3. **Suggestion**：6.1 的覆盖半边负例注入，建议点名一条「还原成 `人工核验…` 原文」的样本；否则若 6.1 挑到 `判定方式` 原文不以 `机械`/`人工` 开头的条款，缺首句分支照常报错、豁免仍会静默驻留。
4. **FYI**：零行解析的位置写 `docs/standards`（目录）而非 `-`，与 `docs/门禁规范.md` §2「完全没有位置写 `-`」有轻微张力；指向扫描面本身可读，不影响判定，未作为整改项。
