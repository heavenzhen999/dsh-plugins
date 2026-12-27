---
STATUS: READY_FOR_REVIEW
TASK: 10
RC: 0
EVIDENCE: task-back/impl-10.log
---

## 变更摘要

- `scripts/check-repo.mjs` 的 `checkSecondDefault()`（`:1476-1511`）入口条件从「本行含 `readConfigValues(`」改为「含该入口 **或** 含 `config.<f>` / `cfg.<f>`（`f` ∈ 本包 schema 字段名）」，两个锚点共用同一段回退判定。
- 回退形态拆成三个原语：`configFieldAnchor()`（`:1412`，锚点）、`configFieldFallback()`（`:1425`，锚点 + 无实参调用链 + `??` / `||` + token）、`normalizeFallbackToken()`（`:1440`，剥尾随 `;`/`,` 与不配平 `)`）。
- 新增同源放行：回退 token 与 schema 该字段 `.default(...)` token 逐字相同即放行；四条出口互斥——同源放行 / 异源字面量 / 字面量但默认读不到 / 非字面量解析不出。
- `scripts/lib/cfg-ast.mjs` 新增只读原语 `defaultTokensOf(schemaSource, fieldName)`（`:495-528`）与 `defaultArgumentOf()`（`:532`）：按语法树全文件收集同名字段的 `.default(...)` 实参 token（多片取并集、去重），读不到给空数组；`checkHostConfigFace()` 每包算一次 `schemaDefaults` 表（`:1746-1749`）后传参（`:1773`）。
- 回填 `R-1-HS-CFG-5` 的 `**判定方式**`（并集 + 同源放行 + 无默认字段口径边界）与 `**负例复验**`（三例 + 探针读数）；`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行 CFG-5 承载描述改为「回退面（`readConfigValues(…)` 链 ∪ `config.<f>` / `cfg.<f>` 锚点，同源放行）」。
- 探针 `task-back/probes/a18-anchor.mjs` 11 例：未实现版本 RED `失败 5 条 / 共 11 条`（RC=1），实现后 GREEN `失败 0 条 / 共 11 条`（RC=0）。
- 端到端三例（`packages/dsh-git-worktree/src/index.ts:114`）：异源字面量 1 条、非字面量 1 条、同源零条目；逐例 `git checkout --` 还原，`git status --porcelain packages/` 空输出，`config` 段 RC=0。

目录：实现落点表 :22 ｜ 探针 RED-GREEN :40 ｜ 端到端注入 :58 ｜ 验收读数 :66 ｜ 边界核对 :82 ｜ 偏差与口径边界 :88

## 证据明细

### 一、实现落点表

| 位置 | 内容 |
| --- | --- |
| `scripts/check-repo.mjs:1399` | `READ_VALUES_ANCHOR`：既有 `readConfigValues(` 锚点抽成常量，行为不变 |
| `scripts/check-repo.mjs:1402` | `LITERAL_FALLBACK`：字面量族（数字 / 布尔 / null / undefined / 字符串 / 模板串） |
| `scripts/check-repo.mjs:1412-1414` | `configFieldAnchor()`：`(?<![.\w$])(?:config\|cfg)\.<f>\b`，接收者限字面名，排除 `other.config.<f>` |
| `scripts/check-repo.mjs:1425-1429` | `configFieldFallback()`：锚点后只允许无实参调用链（`config.<f>.trim()`）再接 `??` / `\|\|`，捕获回退 token |
| `scripts/check-repo.mjs:1440-1448` | `normalizeFallbackToken()`：剥尾随 `;`/`,` 与不配平的 `)`（`getDefault()` 的括号保留） |
| `scripts/check-repo.mjs:1476-1511` | `checkSecondDefault()`：两锚点并集 + 同源放行 + 四类出口；`readConfigValues(…)` 分支正则逐字未改 |
| `scripts/check-repo.mjs:1746-1749` | `schemaDefaults`：每包一次「字段 → 默认 token 表」 |
| `scripts/check-repo.mjs:1773` | 调用点传满 5 参 |
| `scripts/lib/cfg-ast.mjs:478` | `schemaDefaultTokens`：按 schema 原文缓存解析结果 |
| `scripts/lib/cfg-ast.mjs:495-528` | `defaultTokensOf()`：全文件收集同名字段 `.default(...)` 实参原文，多片并集、去重；解析失败 / 无实参给空数组 |
| `scripts/lib/cfg-ast.mjs:532-553` | `defaultArgumentOf()`：沿调用 / 成员链下行找 `.default(...)` |
| `docs/standards/1-host-配置与设置.md:62` 附近 | CFG-5 判定方式行（并集 + 同源放行 + 边界）与负例复验行（三例） |
| `docs/门禁规范.md:23` | CFG-5 承载描述：回退面 = 链 ∪ 锚点 + 同源放行 |

### 二、探针 RED-GREEN 表（`task-back/probes/a18-anchor.mjs`）

| # | 例 | 期望 | RED（未实现） | GREEN |
| --- | --- | --- | --- | --- |
| 1 | `config.dirName \|\| DEFAULT_DIR_NAME`（schema 默认同 token） | 零命中 | 零命中 | 零命中 |
| 2 | `config.dirName \|\| 'worktree'` | 1 条（schema 外回退字面量） | **0 条（FAIL）** | 1 条 |
| 3 | `config.dirName \|\| FALLBACK` | 1 条（解析不出回退值） | **0 条（FAIL）** | 1 条 |
| 4 | schema 无 `.default(...)` + `\|\| 'worktree'` | 1 条（schema 默认读不到） | **0 条（FAIL）** | 1 条 |
| 5 | `cfg.showBadge ?? true`（schema 默认 `false`） | 1 条（schema 外回退字面量） | **0 条（FAIL）** | 1 条 |
| 6 | `config.mode ?? 'auto'`（schema 默认同字面量） | 零命中 | 零命中 | 零命中 |
| 7 | `config.timezone ?? 'UTC'`（非本包 schema 字段） | 零命中 | 零命中 | 零命中 |
| 8 | `config.dirName.trim()`（无回退） | 零命中 | 零命中 | 零命中 |
| 9 | `readConfigValues(config).dirName \|\| 'worktree'`（既有锚点） | 1 条 | 1 条 | 1 条 |
| 10 | `config.dirName` 与 `.trim() \|\| 'worktree'` 分两行 | 1 条 | **0 条（FAIL）** | 1 条 |
| 11 | schema 无默认 + `config.configProviders ?? []`（读侧归一） | 零命中 | 零命中 | 零命中 |

RED 读数：`失败 5 条 / 共 11 条`（RC=1）；失败恰为扩面五例，例 9 在未实现版本照旧命中，故非回归项。

### 三、端到端注入表（真实仓库，`node scripts/check-repo.mjs config`）

| 例 | `:114` 注入 | 命中 | 还原后 |
| --- | --- | --- | --- |
| ① | `\|\| 'worktree'` | 1 条「字段 dirName 在 schema 外再写回退字面量」 | `git checkout --`；`git status --porcelain packages/` 空；`config` RC=0 |
| ② | `\|\| FALLBACK` | 1 条「字段 dirName 的回退值不是字面量，判定无法执行（解析不出回退值）」 | 同上 |
| ③ | 保持 `\|\| DEFAULT_DIR_NAME` | 零条目（同源放行） | 不注入；`config` RC=0 |

### 四、验收读数表

| 命令 | RC | 读数（尾行） |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` | 0 | check:repo通过（扫描 1 段 / 9 包） |
| `node scripts/check-repo.mjs faces` | 0 | check:repo通过（扫描 1 段 / 9 包） |
| `node scripts/check-repo.mjs barrel` | 0 | check:repo通过（扫描 1 段 / 9 包） |
| `node scripts/check-repo.mjs docs` | 0 | check:repo通过（扫描 1 段 / 9 包） |
| `node scripts/check-standards.mjs` | 0 | 通过（19 族 / 143 条条款 / 31 条登记） |
| `npx oxfmt --check scripts` | 0 | All matched files use the correct format.（21 files） |
| `pnpm lint` | 0 | `oxlint --deny-warnings packages scripts` 无输出 |
| `node task-back/probes/a10-compose.mjs` | 0 | 失败 0 条 / 共 6 条 |
| `node task-back/probes/a5-cross-fn.mjs` | 0 | 失败 0 条 / 共 14 条 |
| `node task-back/probes/a5-cache-gap.mjs` | 0 | 零命中 4 条 / 共 4 条 |
| `node task-back/probes/a18-anchor.mjs` | 0 | 失败 0 条 / 共 11 条 |

### 五、边界核对

- `git diff --stat` 只含 4 个文件：`scripts/check-repo.mjs`（+118/−22 行级）、`scripts/lib/cfg-ast.mjs`、`docs/standards/1-host-配置与设置.md`（2 行）、`docs/门禁规范.md`（1 行）。`packages/**` 与 `tasks.md` 零改动；负例注入后 `git status --porcelain packages/` 空输出。
- 探针只读临时目录里的最小仓库（`packages/dsh-fixture` + `git init`），不 import `check-repo.mjs`（按 `spawnSync` 调真实入口），用后即删；不触碰本仓文件。
- `.kiro/specs/20261206-gate-parity/task-back/impl-10.log` 不入库（`.gitignore` 的 `*.log`），回执只给路径与读数；未 `git add -f`。

### 六、偏差与口径边界（CONCERNS）

1. **`configProviders` 三处既有回退**：扩面后新判据在 `packages/dsh-cost-panel/src/behaviors/balance-scheduler.ts:755`、`src/routes/shared/route-domain.ts:246`、`src/routes/state.ts:323` 命中「解析不出回退值」。实况：`configProviders` 的 schema 刻意**无**默认（`behaviors/config.ts:233-244`，`undefined` = 从未迁移的闸门），这三处读的是**值面** `Config`（`src/shared/types.ts:445`，`configProviders?` 可选、值面缺省形状在 `shared/config.ts:142` 的 `CONFIG_VALUES_DEFAULTS`），`?? []` 是读侧归一而非第二处默认。本任务边界禁改 `packages/**`，spec/design 的「影子扫描零存量」漏计了这三处，二者不可同时满足。处置：锚点面的同源比对以「schema 该字段有 `.default(...)`」为前提；无默认字段的非字面量回退不报（`check-repo.mjs:1501-1502`，探针例 11 钉住）。偏差影响：需求 10.4 对「schema 无默认字段的非字面量回退」不再报出；`readConfigValues(…)` 既有链不随此收窄（不变量保持）。
2. **行号漂移**：任务书写 `checkSecondDefault()` `:1297-1316`，实况 HEAD 为 `:1415-1434`；实现后为 `:1476-1511`。
3. **契约参数偏差**：design 的签名是 4 参 `checkSecondDefault(path, lines, index, fieldNames)`；实现加第 5 参 `schemaDefaults`（字段 → 默认 token 表）。理由：同源比对必须有 schema 默认 token，且每包只算一次；`cfg-ast` 内部按 schema 原文缓存，不重复解析。
4. **折行边界**：沿用既有 `statementEnd()` 的折叠面（括号配平 / 续行以 `.` 起头）；以 `||` 起头的续行不在既有折叠面（既有 `readConfigValues(…)` 链同此边界），未扩；探针例 10 用 `.trim()` 续行验证折叠成立。
5. **集合字面量归类**：`[]` / `{}` 按非字面量（沿用既有字面量族），这是 `configProviders ?? []` 落入「非字面量」分支的原因。
6. **覆盖写**：`impl-10.md` 原文件是旧任务编号（任务 6 第 5 轮整改）的历史回执，按「同一任务被重派覆盖同名文件」惯例覆盖，旧内容由 git 追溯。
