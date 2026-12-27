---
VERDICT: CHANGES_REQUESTED
TASK: 9
RC: 1
EVIDENCE: task-back/review-9.md
---

## 变更摘要

- 判据主体独立复核**通过**：四形态命中（含左值为局部名）、`apply` 四种承载形态真能取到 body 区间、同一行只出一条、解析失败按失败条目报（不静默放行）、8 包现状零命中；`packages/**` 与 `tasks.md` 零改动，条款正文与编号未动。
- **Blocker 一条**：`docs/standards/1-host-配置与设置.md:60`（CFG-5 判定方式）把 `ConfigSchema({ ...defaultConfig })` 并入「组合入口形态」一支，声称它与另一支报同一条带「组合入口形态」后缀的消息，并称「`apply` 之外的组合入口不报」。实测该形态由既有展开支命中、文案不带后缀，且在 `apply` 之外（模块级 `ConfigSchema({ ...defaultConfig })`）照样命中一条；这与同句前半句「成员读取与展开报…」也自相矛盾（同一句里对同一形态两种说法）。
- 三条 Suggestion、两条 FYI，不阻断：`docs/门禁规范.md:36` 仍称 CFG-5「在代码行文本上判」（新支要靠 `parseOnce()` 定 `apply` 区间）；`docs/todo/20261026-规范落地差距.md:229` 的 CFG-5 组合入口行仍写「判据只判…当值取用才报」；多行 `ConfigSchema(\n defaultConfig\n)` 不判。

## 证据明细

### 一、机械检查（末次改动之后，本次独立执行）

读数在 `git archive b3eb1700` 的解包副本上重跑取得：评审期间本工作树被另一任务写入了未提交改动（`scripts/check-repo.mjs`、`scripts/lib/cfg-ast.mjs`、新探针 `a18-anchor.mjs`，非本评审所为，未触碰），故不采工作树当时状态，以提交 b3eb1700 的干净拷贝为准（副本 `git init` 后 `git ls-files` 可得 2866 个文件，与仓内同一套判定）。

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` | 0 | 零命中（9 包：插件 8 + 共享库 1） |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一红点 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（既存容忍项） |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条条款 / 31 条登记 · 31 条启用 |
| `npx oxfmt --check scripts` | 0 | 21 个文件格式一致 |
| `pnpm lint` | 0 | oxlint `packages scripts` 无输出 |
| `node …/probes/a10-compose.mjs` | 0 | 6/6（四形态 + 两反向） |

### 二、判据主体逐项核（自建临时仓库 + 真 `config` 段，不导入 `check-repo.mjs`）

| 例 | 期望 | 实得 |
| --- | --- | --- |
| A `apply` 内 `ConfigSchema(config ?? defaultConfig)`（嵌套） | 1 | 1（带组合入口后缀） |
| B `apply` 外模块级箭头 `?? defaultConfig` | 0 | 0 |
| C `apply` 形参默认值 `cfg = defaultConfig` | 0（任务限定 body 区间） | 0 |
| D 对象方法 `apply(){ return config ?? defaultConfig }` | 1 | 1 |
| E 类方法 `apply(){ return config \|\| defaultConfig }` | 1 | 1 |
| F 箭头赋给 `apply`（违例行不以 `export const` 起头） | 1 | 1 |
| G 具名函数表达式赋给 `apply` | 1 | 1 |
| H 多行 `ConfigSchema(\n defaultConfig,\n)` | 1 | **0**（Suggestion 3） |
| I `apply` 内字符串字面量 `'ConfigSchema(defaultConfig)'` | 0 | 0（`withoutStrings()` 生效） |
| J `apply` 内注释里的同形串 | 0 | 0 |
| K 箭头体折行到下一行 | 1 | 1（区间起点取表达式行） |
| L `apply` 内嵌套回调里的兜底 | 1 | 1 |
| O 一行同时成员 + 展开 | 1 | 1（按行去重成立） |
| P 一行 compose + 兜底 | 1 | 1 |
| R 模块级 `const merged = { ...defaultConfig }` | 条款称 `apply` 外不报 | **1**（Blocker 证据） |
| S 模块级 `const merged = ConfigSchema({ ...defaultConfig })` | 条款称 `apply` 外不报 | **1**（Blocker 证据） |
| T 语法错误 + `config ?? defaultConfig` | CFG-5 失败条目 | `R-1-HS-CFG-5: AST 解析失败，判定无法执行：'}' expected.`，RC=1 |

### 三、边界与回执核对

- `git show b3eb1700 --numstat` 五文件：`check-repo.mjs` +129/−4、探针 +156、`1-host-配置与设置.md` ±2、`门禁规范.md` ±1、`impl-9.md` ±。`packages/**` 0 处、`tasks.md` 0 处；`.log` 未入库（符合台账约定）；条款数仍 143（编号未增删）。
- 回执与实况一致处：四形态与四承载描述、按行去重、解析失败口径、探针 6/6、8 包零命中，均实测复现。唯一微差是行号漂移（`isApplyName()` 实为 `:1456`，回执写 `:1470-1495` 覆盖其后两支），不影响判定。
- 无残留占位标记（本次 diff 的 `TODO`/`FIXME`/`HACK`/`XXX`/`TBD` 命中 0 行）；无新增死代码或未使用导出（`DEFAULT_CONFIG_COMPOSE_ENTRY` / `_MESSAGE` 与五个助手全部被 `checkDefaultConfigMisuse()` / `applyBodyLineRanges()` 使用，`pnpm lint` RC=0）。

### 四、条款回填与跨任务一致性

- `负例复验`（`:62`）与实现同宽：写明「展开形态由既有展开支命中」，逐条实跑对得上。
- `判定方式`（`:60`）的「同一行只出一条」「`apply` 区间算不出按失败条目报」两句与实测一致；「组合入口四形态同一条消息」一句超出实况（Blocker）。
- `docs/门禁规范.md` §1 `R-1-HS-CFG-` 行：承载描述加「`apply` 内 `defaultConfig` 组合入口」、并把「组合入口」从「按清点表收窄」清单移除，两处都与实现一致；同文件 `:36` 仍称 CFG-5「在代码行文本上判」，与新支依赖语法树取 `apply` 区间不符（Suggestion 1）。
- 措辞为判据 + 动作的平实陈述，无口号、无比喻，符合本仓偏好。
- 跨任务：任务 5（A9，`checkNamespaceLiterals()`）与任务 8（A5，`cfg-ast.mjs` 的 `parameterHandoff()`）都不涉及 `apply` 区间；全仓 `apply` 区间助手仅此一组，且与 `checkSecondDefault()` 的回退字面量支无同一行重复产出（例 O / P 各 1 条）。

### 五、必需整改（Blocker）

改 `docs/standards/1-host-配置与设置.md:60` 的 CFG-5 判定方式，把 `ConfigSchema({ ...defaultConfig })` 从「组合入口形态同一消息」的枚举里拿出去、并写清展开支不限 `apply`。建议措辞（一段替换该句后半）：

> `apply` 函数体内把 `defaultConfig` 当 schema 入参（`ConfigSchema(defaultConfig)`）或兜底（`config ?? defaultConfig` / `config || defaultConfig`，左值可为 `cfg` 一类局部名）报「`defaultConfig` 被当作默认值直接取用（未流入 schema 解析）：组合入口形态（在 `apply` 内作为 schema 入参或兜底）」；`ConfigSchema({ ...defaultConfig })` 由既有的展开支命中、文案不带该后缀，该支不限位置（`apply` 外同样报）；上述组合入口形态在 `apply` 之外不报；与成员读取 / 展开按行去重，同一行只出一条；`apply` 区间算不出时按失败条目报「判定无法执行」。

### 六、非阻断项

- **Suggestion 1**：`docs/门禁规范.md:36`（`scripts/` 判定层的语法树通道）写「行级形态（`R-1-HS-CFG-1` / `-5`）仍在代码行文本上判」。新支的命中面确实是行文本，但 `apply` 区间来自 `parseOnce()` 语法树，建议补一句「`-5` 的 `apply` 区间由语法树取得」，免得后续维护者以为该条款不碰 AST。
- **Suggestion 2**：`docs/todo/20261026-规范落地差距.md:229` 的 `R-1-HS-CFG-5` 组合入口行仍写「判据只判 schema 外回退字面量与越界取用…保持当前口径（当值取用才报），差额留在这里」。本提交已把 `门禁规范` §1 里指向它的收窄条目删掉，该行成了唯一还声称此能力缺失的记录（且三个包早已不写该形态，`grep -rn defaultConfig packages/*/src` 只剩注释与 `dsh-session-notification/src/behaviors/config.ts:77` 的导出）；按该行自己的结论「届时本行转成已修」处置即可。属既有陈旧记录，故不阻断。
- **Suggestion 3**：多行 `ConfigSchema(\n  defaultConfig,\n)` 不判（正则按行匹配）。本仓 `oxfmt` 对单实参短调用保留一行，实际风险低，登记即可。
- **FYI 1**：`export const apply = (cfg) => cfg ?? defaultConfig` 这类**一行写完**的形态会被既有行首豁免（`/^\s*(?:import|export\s+const|export\s+type)\b/`）跳过；该豁免与本支无关，成员读取支同样被吞（基线面，非本任务引入）。
- **FYI 2**：组合入口条目消息在任务原文文案后追加了「：组合入口形态（在 `apply` 内作为 schema 入参或兜底）」。前缀逐字一致、判据与条款回填均已写明，属可接受的细化；记录以免后续按逐字比对时误判。

### 七、评审期间的工作树状态（须知会）

- 开工时 `git status --porcelain` 为空（与票面「工作树干净」一致）。评审末段复检发现工作树被**另一任务**写入：`M scripts/check-repo.mjs`、`M scripts/lib/cfg-ast.mjs`、`?? task-back/probes/a18-anchor.mjs`（A18 锚点面，mtime 12:56）。这些改动不属本任务、也不属本评审；本评审只新增本文件，未读改其内容。
- 因此本文件所有读数按 b3eb1700 的干净副本重取（见 §一）；若控制器要在该脏工作树上合并或复核，需先把 A18 的在途改动与 b3eb1700 分开落库，否则 `config` / 全量的读数不再是本任务的结论。
