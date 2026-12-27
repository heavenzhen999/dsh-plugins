STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: .kiro/specs/20261129-standards-enforcement/task-back/impl-1.2.md

## 变更摘要

1. 新增 `scripts/lib/clauses.mjs`（311 行），按设计 C1 契约导出五个读取函数；未改动任何既有文件。
2. `readClauses`：经 `trackableFiles` 取 `docs/standards/[12]-*.md`，按 `## R-` 切块、跳过围栏代码块，识别四个固定前缀，产出 7 字段记录。
3. 块边界取下一个二级标题：`## R-` 起新块，非条款的 `## ` 节（如「规则集登记」）同样终结上一块——比只认 `## R-` 更严，防登记节被算进末条条款。
4. `type` 只认「机械判定。」/「人工判定。」；首句缺失与首句非法都记 `null`，由 `hasJudgeLine` 区分「无判定方式行」与「有行但不合契约」。
5. `negativeStatus` 三态：无行 `缺失`，行首 `已复核` 为 `已复核`，其余（含形态非法）为 `未复核`。
6. `readOwnership` 按列位解析归属表，只产出 `R-…-` 前缀行（维护层行不是前缀行）；`readRuleRegistry` 解析三组表，本地组状态取「N 条全部 `<state>`」统一声明，有表而缺声明即抛错。
7. `readIgnorePatterns` 取静音账段落中含通配符的代码片段；`readDegradeRegistry` 解析「降级点登记」四列表，节未建时返回 `[]`。
8. 零结果一律返回 `[]`（调用方按自己的条款编号报错），结构异常上抛，模块内无 `try/catch`。

## 证据明细

### 计数证据（一次性调用，脚本在 /tmp，未入仓）

- 命令：在 worktree 根执行 `node /tmp/probe-clauses.mjs`，退出码 `RC=0`。
- 计数：`clauses=142`（覆盖 19 份主题文件）、`ownership=19`、规则登记 `builtin=2 / thirdParty=2 / local=10`、`ignorePatterns=5`、`degrade=0`。
- `ignorePatterns` 清单：`**/node_modules/**`、`**/lib/**`、`**/coverage/**`、`docs/**`、`**/*.d.ts`。
- 字段读数（与当前波次一致）：`hasJudgeLine=142`、`hasEvidence=28`（全仓立据核查总数）、`type=null=142`（首句由后续波次补）、`未复核=142`、`degrade=0`（登记节由任务 5.7 新增）。

### 解析逻辑合成探针（假仓在 /tmp，未入仓）

- 围栏代码块内的 `## R-` 标题与 `**判定方式**` / `**立据核查**` 行不产出记录、不污染字段（合成文只读出 2 条，围栏内第 3 条被跳过）。
- 非条款的 `## 登记节` 里的 `**立据核查**` 不外溢到其上一条条款（`hasEvidence` 保持 false）。
- 首句非法的条款记 `type=null` 且 `hasJudgeLine=true`；`已复核——` 行首记 `已复核`。

### 门禁

- `pnpm check:all`：`RC=0`，9 项全 `ok`；日志 `logs/task-1-2.log`。
- 单项：`node scripts/check-repo.mjs` `RC=0`、`node scripts/check-standards.mjs` `RC=0`、`pnpm lint` `RC=0`、`oxfmt --check scripts/lib/clauses.mjs` `RC=0`。

### 边界

- 工作区新增仅 `scripts/lib/clauses.mjs`（`git status` 显示 `?? scripts/lib/clauses.mjs`）；未改 `check-*.mjs`、条款文档、登记表、配置。
- 工作区另有一处 `.kiro/steering/roadmap.md` 改动（23 行新增），非本任务所为。
- 模块内无 `try/catch` 语句；唯一出现处是模块 JSDoc 中「不 try/catch 吞错」的规则陈述。
