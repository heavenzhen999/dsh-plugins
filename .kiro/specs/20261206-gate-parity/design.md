# 设计文档

## Overview

**Purpose**：把重算表里「仍在」的 10 条判据补成与条款等强的断言，并把 2 笔条款文本（CFG-3、DOC-6）改成与判定面同宽的口径。交付物是 `scripts/**` 的判定器分支与 `docs/standards/**` 的条款文字，不含任何插件代码改动。

**Users**：规则维护者与提交者。前者按「条款说要判什么」核对判定器是否同宽；后者每次提交时由 `pnpm check:all` 施加判定力。

**Impact**：把「条款写了、判定器判不到」的九处静默旁路逐个封掉（编号位置、作废过滤、位置参数路由、凭据间接出境与可选链出口、跨函数快照捕获、命名空间出现计数、`defaultConfig` 组合入口、一行多声明符、跨包短名注释路径），再补一处新面（`config.<f>` / `cfg.<f>` 上的 schema 外回退）。落地后仓库仍为绿：影子扫描给出的存量是「A9 三包各 1 处类型键、A15① 三处注释、A18 一处同源放行」，其余全 0。

### Goals

- 十条判据各自带一例可重放的负例复验，结论回填到承载条款的 `**负例复验**` 行。
- 判据的判定面与条款的文字面同宽：条款没说的一律不判（A16③④），条款说了但现取形态不可枚举的进「不判」清单（A6）。
- 判据建成当天的基线是绿的：影子扫描已给出全部存量与放行点，不为让门禁变绿而临时放宽判据。
- 规则面提交只装规则修改：两笔 6 行存量清理各作独立提交，且只改那 3 行。

### Non-Goals

- 不新增、不作废条款；不改条款编号；不新增 `pnpm check:all` 步骤。
- 不复开已关闭的 A7、A8、A11、A12、A13、A14、A16③④ 与 A15②，不为它们预留条件分支或占位标记。
- 不把判定器升级成带类型检查的 Program 级分析：`cfg-ast.mjs` 的边界仍是 `ts.createSourceFile`（不建 Program、不做类型检查）。
- 不处理 `packages/dsh-figma-mcp/src/shared/config.ts` 的 `BRIDGE_VERSION` 既有红点（属 `R-1-CM-RT-14` 误判，按重算表 §4-6 用 `--no-verify` 提交）。
- 不做功能变更、不改运行期行为、不动 `packages/**`（除两条存量清理）与 `历史计划归档`。

## Boundary Commitments

### This Spec Owns

- `scripts/check-standards.mjs` 的 S5 与 S6 两组断言（A1、A2 的判定面）。
- `scripts/lib/clauses.mjs` 的 `clauseBlocks()` 作废过滤（A2 的解析前提）。
- `scripts/check-repo.mjs` 的 `config` / `docs` / `package-json` / `faces` 四段中对本 spec 十条判据的承载函数与分支。
- `scripts/lib/cfg-ast.mjs` 的数据流面：出口形态（`isSinkCall`）、间接出境（`secretEgressHits`）、跨函数捕获（`computeEscape` / `isCaptured`）。
- `scripts/lib/src-scan.mjs` 的 `countActionDefinitions('routes')` 与 `valueExportNames()`（2026-12-07 偏差：改由 `scripts/check-repo.mjs` 的 `facadeValueExports()` 按 TS 语法树读导出名，`src-scan.mjs` 的 `valueExportNames()` 已删——见本节末的偏差注记）。
- `docs/standards/1-host-配置与设置.md` 的 CFG-3 正文与 CFG-5 判定方式行；`docs/standards/1-common-注释与文档.md` 的 DOC-6 判定方式句。
- 承载条款的判定方式行与负例复验行回填：`docs/standards/1-common-规则集承载.md`（`R-1-CM-RS-2` / `R-1-CM-RS-4`）、`docs/standards/2-common-插件包骨架.md`（`R-2-CM-PKG-7`）、`docs/standards/1-common-命名与目录.md`（`R-1-CM-NAME-5`）、`docs/standards/1-host-配置与设置.md`（`R-1-HS-CFG-3` / `-4` / `-5` / `-6`）。回填只改判定方式行与负例复验行，不改条文、不新增编号。
- `docs/门禁规范.md` §1 归属表中相应行的**承载描述列**（`R-1-CM-RS-`、`R-1-CM-NAME-`、`R-1-HS-CFG-`、`R-1-CM-DOC-6` 四行）。「已落地」状态列不在本 spec 面内，一律不改。
- 本 spec 目录下的全部产物（brief / requirements / design / tasks / research）与 `task-back/` 回执。

### Out of Boundary

- 插件实现与运行期行为（`packages/**`，两条存量清理除外，且由 S2 执行）。
- 已关闭的 7 条与 A15②（A7、A8、A11、A12、A13、A14、A16③④、A15②）——重算表已给出关闭依据，本 spec 不重判。
- `历史计划归档`、`docs/todo/**` 的既有结论（本 spec 只在实现后按重算表的约定向那份 todo 追加结论，不改条目）。
- 规则面之外的文档（`docs/limits/**`、`docs/projects/**`、各包 README）。
- 判据的元判定（「判据是否真的在跑」）——`R-1-CM-RS-1` 已承接，本 spec 不扩。

### Allowed Dependencies

- Node ESM 与 `typescript` 的编译器 API（`ts.createSourceFile`、`ts.forEachChild`）——`cfg-ast.mjs` 既有通道，本 spec 不引入新依赖。
- `scripts/lib/repo.mjs` 的仓根解析、文件枚举与 `parseImports()`；`scripts/lib/report.mjs` 的条目落盘。
- `scripts/lib/clauses.mjs` 的条款解析（`parseClauses` 产出的 `row.clause` 列供 S6 使用）。
- `docs/门禁规范.md` §1 归属表作为「条款 → 段」的唯一真源；`docs/规范维护.md` §2 作为条款有效性与修订形态的唯一真源。
- 依赖约束：不得让 `cfg-ast.mjs` 反向依赖 `check-repo.mjs`（保持判定层单向：段 → 语法树工具）；任何新判据不得引入「逐条白名单 / 存量豁免清单」（`规范维护.md` §2.2 的附加准入门槛）。

### Revalidation Triggers

- 承载条款的编号或族代号变化（如 CFG-3 迁层）——S5 / S6 的集合与 `docs/门禁规范.md` §1 行需重核。
- `cordis.patch.yml` 的条目 `id` 形态变化，或命名空间常量的承载方式变化——A9 的计数口径需重核。
- 各包 schema 的字段命名或 `.default(...)` 写法变化——A18 的「本包 schema 字段名」集合与同源比对需重核。
- 出海口清单（`SINK_NAMES`）或日志助手形态变化（如统一改成 `ctx.logger.info(...)`）——A4 的出口形态需重核。
- 新增语法树判定通道的使用者——`cfg-ast.mjs` 的边界（无 Program、无类型检查）需重核，避免被当成类型分析层使用。

## Architecture

### Existing Architecture Analysis

本仓的规则面是一条五段管线：**条款 → 归属表行 → 段 → 判定函数 → 失败条目**。

- `docs/standards/**` 是条款的唯一真源，每条条款带 `**条款**` / `**判定方式**` / `**负例复验**` 三段。
- `docs/门禁规范.md` §1 归属表把「条款族 → 段名 → 命令」登记成表，是「哪条条款由什么判定」的唯一真源。
- `scripts/check-standards.mjs` 跑 S1–S6 六组判据，守的是**维护层自洽**（条款、归属表、规则登记表、`.oxlintrc.json` 之间的关系）。
- `scripts/check-repo.mjs` 按段跑**工程形态**判据（`config` / `docs` / `package-json` / `faces` / `degrade` / …），段名与归属表的承载描述一一对应。
- 判定层有两种通道，**并列而非分层**：行文本通道（正则 + 行号定位，占绝大多数）与语法树通道（`scripts/lib/cfg-ast.mjs`，用 `ts.createSourceFile` 解析单文件，只服务 `R-1-HS-CFG-2` / `-3` / `-6`；2026-12-07 起 `faces` 段的 `facadeValueExports()` 亦用 `ts.createSourceFile`，但它内联在段层、不入 `cfg-ast.mjs`）。

既有的三条硬约束，本 spec 必须遵守：

1. **判不了按失败计**（`门禁规范.md` §2）：解析不出、形态不认，一律产出失败条目并写明「判定无法执行」，不得静默放行。这正是本 spec 要修的漏——多数条目不是「判错」，而是「不判」。
2. **框架层不得降级为人工核验**（`规范维护.md` §2.2）：本 spec 补的全是框架层条款，判据必须落在静态工具上。
3. **无逐条白名单**（同上，附加准入门槛）：例外只能是普适形态或反向断言。A18 的「同源放行」属**反向断言**（与 schema 默认逐字相同即不算第二处真源），不是白名单。

### Architecture Pattern & Boundary Map

选定模式：**既有管线上的分支扩展**。十条判据全部落在既有段与既有通道内，不新建段、不新建判定层、不新建配置文件——每条判据要么给既有函数加一支（形态分支），要么给既有函数加一跳（数据流跳）。

理由：新建通道会让「条款 → 段」的归属表出现第二种登记形态；而重算表的十条缺口全是既有判定函数「少判了一支」，改法自然是补支。

```mermaid
flowchart LR
  A["docs/standards/** 条款<br/>条款 / 判定方式 / 负例复验"] --> B["docs/门禁规范.md §1 归属表行"]
  B --> C["段：check-standards.mjs / check-repo.mjs"]
  C --> D1["行文本通道<br/>正则 + 行号"]
  C --> D2["语法树通道<br/>lib/cfg-ast.mjs"]
  D1 --> E["失败条目：R-1-… + 路径:行 + 改法"]
  D2 --> E
  E --> F["退出码 1 / 报告落盘"]
  E --> G["负例复验：改坏 → 命中 → 还原 → 零命中"]
  G --> A
```

**Architecture Integration**：

- 领域/功能边界：`check-standards.mjs` 只判**维护层自洽**（条款文字与登记表之间），`check-repo.mjs` 只判**工程形态**（源码与配置之间），`cfg-ast.mjs` / `src-scan.mjs` 是**只读的解析工具**，不知道条款编号——条目的条款编号由调用方（段）注入。本 spec 不打破这条分工：A1/A2 在维护层，A3/A4/A5/A9/A10/A15①/A17/A18 在工程形态，语法树工具只提供判定原语。
- 保留的既有模式：失败条目统一走 `add(clause, file, message, line)`；「解析不到 = 失败条目」；段内先做**前置可判性检查**（如「归属表解析到 0 行 → 报无法执行」）再进主循环。
- 新组件的理由：无新组件。`cfg-ast.mjs` 内新增的是三个内部原语（出口判定扩展、派生绑定追踪、跨函数参数映射），不对外新增导出面——`secretEgressHits()` / `snapshotHits()` 的签名不变。
- Steering 符合度：`AGENTS.md` 的「规则面改动单独立项、不与功能面共用一次提交」；`规范维护.md` §2.4 的「修订落地后门禁断言同批同步」。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 运行时 | Node ESM（仓内既有版本） | 跑 `scripts/check-*.mjs` | 无新增依赖 |
| 解析 | `typescript` 编译器 API（`ts.createSourceFile`） | A4 / A5 / A9 / A17 的语法树判定 | 不建 Program、不做类型检查；解析失败按失败条目 |
| 解析 | 正则 + 行号（既有） | A1 / A2 / A3 / A10 / A15① / A18 | A18 需在语法树上读 schema 默认 token，故实际横跨两通道 |
| 工程 | `pnpm check:repo` / `pnpm check:standards` / `pnpm check:all` | 判定入口与负例复验入口 | 不新增步骤 |

## File Structure Plan

### Directory Structure

```
scripts/
├── check-standards.mjs        # S5 消息尾部形态断言（A1）、S6 对应条款列（A2）
├── check-repo.mjs             # config 段（A9/A10/A18）、docs 段（A15①）
└── lib/
    ├── clauses.mjs            # clauseBlocks() 作废过滤（A2 的解析前提）
    ├── cfg-ast.mjs            # 出口形态（A4）、间接出境（A4）、跨函数捕获（A5）、schema 默认 token（A18 的比对源）
    └── src-scan.mjs           # 路由工厂调用形态（A3）、多声明符切分（A17）
docs/
├── 门禁规范.md                # §1 归属表中 CFG-3 / CFG-5 / DOC-6 / RS-4 行的口径与承载描述
└── standards/
    ├── 1-host-配置与设置.md    # CFG-3 正文与判定方式（A6）、CFG-5 判定方式（A18）
    └── 1-common-注释与文档.md  # DOC-6 判定方式句（A16）
```

### Modified Files

| 文件 | 改什么、为什么 | 承载需求 |
|------|----------------|----------|
| `scripts/check-standards.mjs` | S5 消息循环加尾部括注形态断言（编号必须在句末 `（R-…）` 内、括注集合与命中集合逐字比对）；S6 加「规则表 `row.clause` ∈ 生效条款集合」一支 | 1、2 |
| `scripts/lib/clauses.mjs` | `clauseBlocks()` 按条目内的「状态：已作废」标注过滤，`clauseIds` 集合随之收窄 | 2 |
| `scripts/lib/src-scan.mjs` | `countActionDefinitions('routes')` 加第三支：工厂调用的实参里出现路径字面量即计数（与既有两支按路径值去重）；~~`valueExportNames()` 的具名声明分支按顶层逗号切声明符~~（2026-12-07 偏差：改由 `scripts/check-repo.mjs` 的 `facadeValueExports()` 按 TS 语法树读导出名，`src-scan.mjs` 的 `valueExportNames()` 已删——见本节末的偏差注记） | 3、9 |
| `scripts/lib/cfg-ast.mjs` | `isSinkCall()` 认可选链成员链（`ctx.logger?.warn`）；`secretEgressHits()` 加赋值/解构/字面量拼装的派生绑定追踪；`computeEscape()` / `isCaptured()` 加跨函数参数流；新增 schema `.default(...)` token 读取原语供 A18 比对 | 4、5、10 |
| `scripts/check-repo.mjs` | `checkNamespaceLiterals()` 加 AST 出现计数（`src/**`，每包 ≤1）；`checkDefaultConfigMisuse()` 加 `apply` 内 `ConfigSchema(defaultConfig)` / `config ?? defaultConfig` 一支；`checkSecondDefault()` 加读值锚点与同源放行；`checkSourceDocs()` 注释循环把「首段是包短名」并入形态违规分支 | 6、7、8、10 |
| `docs/standards/1-host-配置与设置.md` | CFG-3 正文改行为句 + 不判清单 + 事件句降级；CFG-5 判定方式扩到 `config.<f>` / `cfg.<f>` 锚点与同源放行；CFG-3/-4/-5/-6 四条判定方式行与负例复验行回填实测依据 | 4、6、7、10、11 |
| `docs/standards/1-common-注释与文档.md` | DOC-6 判定方式补「行号供人读，判定只到文件级」；判定方式与负例复验行回填 A15① 的实测依据 | 8、11 |
| `docs/standards/1-common-规则集承载.md` | `R-1-CM-RS-4` 判定方式行补句末括注形态、负例复验行追加 A1 读数；`R-1-CM-RS-2` 判定方式行补对应条款列与作废过滤、负例复验行追加 A2 读数 | 1、2 |
| `docs/standards/2-common-插件包骨架.md` | `R-2-CM-PKG-7` 判定方式行补「位置参数式工厂调用」计数口径，负例复验行追加 A3 读数 | 3 |
| `docs/standards/1-common-命名与目录.md` | `R-1-CM-NAME-5` 判定方式行补「多声明符全量读名」，负例复验行追加 A17 读数 | 9 |
| `docs/门禁规范.md` | §1 归属表四行承载描述列的同步：`R-1-CM-RS-`（S5 句末括注形态、S6 对应条款列）、`R-1-CM-NAME-`（NAME-5 一行多声明符改为要判）、`R-1-HS-CFG-`（CFG-3 跨函数捕获与正向面不判、CFG-4 出现计数、CFG-5 组合入口与回退扩面、CFG-6 出口形态与间接出境）、`R-1-CM-DOC-6`（首段包短名并入违规、行号不判）。「已落地」状态列一律不改 | 1、2、4、5、6、7、8、9、10、11 |
| `packages/**`（3 行 ×2 笔） | 仅存量清理：A9 的三处类型键改 `[NS]: XxxKey`，A15① 的三处注释路径改仓根全路径；各一笔独立提交 | 6、8 |

## System Flows

### 判据补齐后的判定链（以 A18 为例，覆盖「同源放行」）

```mermaid
flowchart TD
  A["扫描 config 段的每个源文件行"] --> B{"该行出现 config./cfg. 的读值？"}
  B -- 否 --> Z1["不进判定面"]
  B -- 是 --> C{"字段名 f 在本包 schema 内？"}
  C -- 否，且 f 不是可经无实参调用链解析的字段 --> Z2["不进判定面（如 cost-panel 的 timezone 不是本包 schema 字段）"]
  C -- 是 --> D{"紧跟 ?? 或 || ？"}
  D -- 否 --> Z3["不进判定面"]
  D -- 是 --> E["取回退 token（可折行，最多 MAX_FOLD 行）"]
  E --> F{"token 是字面量？"}
  F -- 否 --> G1["报「回退值不是字面量，判定无法执行（解析不出回退值）」"]
  F -- 是 --> H["读 schema 该字段 .default(...) 的 token"]
  H --> I{"与该字段默认 token 逐字相同？"}
  I -- 是 --> J["放行：同一真源，不算第二处默认值"]
  I -- 否 --> G2["报「字段 f 在 schema 外再写回退字面量」"]
  H -- 读不到默认值 --> G1
```

流程层面的决策（不逐步复述细节）：

- **放行只在「逐字相同」时成立**。逐字比较取的是源码 token 文本，不是求值结果——`'2900'` 与 `2900` 不同源，会报红。宁可报红让人改写法，也不引入求值层（会带来类型推断，超出 `cfg-ast.mjs` 的边界）。
- **读不到默认值一律按「判定无法执行」**，不按放行：`门禁规范.md` §2 的「判不了按失败计」。
- **字段名的来源是锚点集合，不是正则全匹配**：只认本包 schema 里声明的字段，`config.timezone` 这类不属于本包 schema 的字段不进判定面，避免扩面时把非默认值语义的兜底误判成第二真源。

### A4 的三条间接出境路径与出口形态

```mermaid
flowchart LR
  S["role('secret') 声明的凭据标识符"] --> P1["路径1：const mid = cfg.apiKey"]
  S --> P2["路径2：const { apiKey: renamed } = cfg"]
  S --> P3["路径3：{ key: cfg.apiKey } / [cfg.apiKey] 字面量拼装"]
  P1 --> B["派生绑定集合（一次或多次赋值跳）"]
  P2 --> B
  P3 --> B
  B --> SINK["出海口调用：实参子树含派生绑定"]
  X["可选链出口 ctx.logger?.warn / ctx.logger?.error"] --> SINK
  SINK --> E["报「凭据经 … 出境」"]
```

流程决策：

- **出口形态先补，再补数据流**。`isSinkCall()` 目前只认 `logger.` / `console.` 前缀的成员链与 `SINK_NAMES` 的末段名，`ctx.logger?.warn` 的链路是 `PropertyAccessChain`，`warn` 不在 `SINK_NAMES` 里，整条调用不进判定面。顺序上必须先扩出口，否则新数据流算出的命中点落在一个不被认作出海口的调用上，判据从建成起就带同一漏洞。
- **派生绑定只追同文件、单函数体内可达的赋值链**，跨文件与跨函数不追（A5 单独承接跨函数参数流）。追不到的形态（如 `JSON.parse(JSON.stringify(x))` 之后）按现状不判，并保持「不产生静默命中」——不报也不放宽。
- **既有 masked 投影口放行不改**：落盘前的 `body.includes('apiKey')` 拒写守卫属实现内部，判据不认它；判据只认「出海口实参是否含凭据或其派生绑定」，该落盘口本就以脱敏后的 body 为实参，天然零命中。

### A5 的跨函数参数流

```mermaid
flowchart TD
  A["const values = readConfigValues(cfg)"] --> B["调用点：交给他人持有（实参位置）"]
  B --> C{"被调函数是同文件可解析的声明？"}
  C -- 否 --> D["按现状：语句级止步（不追）"]
  C -- 是 --> E["把形参映射为「快照」标记，进被调函数体"]
  E --> F{"被调函数体内是否注册长期监听 / 缓存 / 返回闭包？"}
  F -- 是 --> G["报「快照经参数交给 <fn> 后被长期持有」"]
  F -- 否 --> H["不报"]
  A --> I["ctx.effect(() => …, () => { 读 values })"]
  I --> J["disposer 闭包读快照 → 报「快照被常驻监听闭包复用」"]
```

流程决策：

- **只做单跳参数映射**：快照作为实参传进同文件可解析的函数后，在被调函数体内按「快照」标记继续判寿命。两跳以上按「判定无法执行」不追也不报——避免把工具做成调用图分析器。
- **disposer 面的落地形态取决于宿主契约**：`ctx.effect` 的第二个实参（disposer）何时执行，由宿主决定；本 spec 的判据只判「disposer 闭包体内读快照」这一静态事实，判定方式行里注明该事实与运行期语义的对应关系，不声称覆盖两个实参的时序。
- **回归保护**：全仓当前只有 1 个 `readConfigValues(` 调用点（惰性 getter 形态），落地后零命中；负例复验用临时构造的双形态文件验证。

### 负例复验的统一流程

```mermaid
sequenceDiagram
  participant M as 维护者
  participant F as 源文件（临时改坏）
  participant G as 门禁段
  participant C as 承载条款
  M->>F: 注入负例（把合规形态改成违规形态）
  M->>G: 跑对应段（check:repo config / check:standards）
  G-->>M: 命中 1 条，条目含条款编号 + 路径:行 + 改法
  M->>F: 还原（git checkout -- <path>）
  M->>G: 重跑同一段
  G-->>M: 零命中，退出码 0
  M->>C: 把两次读数写进 **负例复验** 行，判定方式行补实测依据
```

流程决策：**复验记录只写一处**——承载条款的 `**负例复验**` 行；不在 `docs/todo/**` 与 `tasks.md` 里另存一份读数（同一事实不存两份），`task-back/` 只存命令原始输出（`.log`，不入版本库）。

## Requirements Traceability

| 需求 | 验收标准 | 组件 | 接口 / 落点 | 流程 |
|------|----------|------|-------------|------|
| 1（A1） | 1.1–1.4 | S5 消息形态断言 | `check-standards.mjs` S5 消息循环（`:257-280`） | 句末括注集合 ⇄ 全文命中集合 |
| 2（A2） | 2.1–2.4 | `clauseBlocks()` 作废过滤 + S6 对应条款列 | `clauses.mjs:159-186`、`check-standards.mjs:396-435` | 生效集合收窄 → 登记行比对 |
| 3（A3） | 3.1–3.4 | `countActionDefinitions('routes')` | `src-scan.mjs:221-259` | 三形态计数 → 去重 |
| 4（A4） | 4.1–4.5 | `isSinkCall()` + `secretEgressHits()` | `cfg-ast.mjs:66-75`、`:649-690` | 出口形态 → 派生绑定 → 实参命中 |
| 5（A5） | 5.1–5.4 | `computeEscape()` / `isCaptured()` | `cfg-ast.mjs:722-741`、`:868-956` | 单跳参数映射 + disposer 闭包 |
| 6（A9） | 6.1–6.4 | `checkNamespaceLiterals()` | `check-repo.mjs:1236-1252` | AST 字面量计数 → 逐处条目 |
| 7（A10） | 7.1–7.3 | `checkDefaultConfigMisuse()` | `check-repo.mjs:1329-1335` | `apply` 体内组合入口 |
| 8（A15①） | 8.1–8.4 | `checkSourceDocs()` 注释循环 | `check-repo.mjs:3263-3271`、`:3459-3476` | token 首段分类 → 形态违规 |
| 9（A17） | 9.1–9.4 | `facadeValueExports()`（原计划 `valueExportNames()`，已删） | `scripts/check-repo.mjs` | 语法树读全部声明符 → 白名单比对；绑定模式 / `export =` / 星号再导出 / 语法错误按「判不了」报 |
| 10（A18） | 10.1–10.5 | `checkSecondDefault()` + schema 默认 token | `check-repo.mjs:1297-1316`、`cfg-ast.mjs` 新增原语 | 读值锚点 → 回退 token → 同源比对 |
| 11（A6/A16） | 11.1–11.5 | CFG-3 / DOC-6 条款文本 | `1-host-配置与设置.md:36-42`、`1-common-注释与文档.md:62-68` | 正文改写 + 判定方式补句 |
| 12（收口） | 12.1–12.5 | 负例复验与提交边界 | 全部承载条款的 `**负例复验**` / `**判定方式**` 行 | 改坏 → 命中 → 还原 → 零命中 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
|------|-----------|------|----------|----------|------|
| S5 消息形态断言 | 维护层 | 条款编号必须在句末括注内 | 1 | `messagesByRule`、`clauseIds` | 条目 |
| 作废过滤 + S6 列 | 维护层 | 作废不进集合、登记列指生效条款 | 2 | `clauseBlocks`、`registryRows` | 条目 |
| 路由工厂计数 | 工程形态 | 位置参数式路由计得到 | 3 | `ts` 语法树 | 计数 |
| 出口形态（可选链成员链） | 语法树原语 | 凭据经日志出口出门即报，`?.` 与 `.` 一视同仁 | 4 | `ts`、`SINK_NAMES` | 条目 |
| 间接出境数据流（派生绑定） | 语法树原语 | 中间变量、解构重命名、字面量拼装都追到出口 | 4 | `ts`、出口形态原语 | 条目 |
| 跨函数快照捕获 | 语法树原语 | 快照交给他人持有即报 | 5 | `ts`、函数体索引 | 条目 |
| 命名空间出现计数 | 工程形态 | 每包 ≤1 处承载 | 6 | `ts`、`cordis.patch.yml` | 条目 |
| `defaultConfig` 组合入口 | 工程形态 | `apply` 内套用即报 | 7 | 行文本 + schema 常量 | 条目 |
| 注释路径首段分类 | 工程形态 | 包短名形态按违规报 | 8 | `COMMENT_PATH`、包清单 | 条目 |
| 多声明符切分 | 工程形态 | 全部声明符名都读出 | 9 | `facadeValueExports()`（TS 语法树；原计划「正则 + 顶层逗号」已作废，见 `§valueExportNames() 的多声明符切分` 的偏差注记） | 集合 |
| 回退同源放行 | 工程形态 + 语法树 | 回退与 schema 默认同源则放行 | 10 | schema 字段名与 `.default` token | 条目 |
| `R-1-HS-CFG-3` 正文改行为句 | 条款面 | 正文与判定面同宽（不判形态写进不判清单） | 11 | `1-host-配置与设置.md` | 文字 |
| `R-1-CM-DOC-6` 判定方式补句 | 条款面 | 行号只供人读，判定到文件级 | 11 | `1-common-注释与文档.md` | 文字 |

### 维护层判据面（`scripts/check-standards.mjs`）

#### S5 消息形态断言

| 字段 | 细节 |
|-------|--------|
| Intent | 把「消息里出现过条款编号」收紧为「条款编号写在句末的 `（R-…）` 括注内，且括注集合与全文命中集合一致」 |
| Requirements | 1.1, 1.2, 1.3, 1.4 |

**Responsibilities & Constraints**

- 只在既有 S5 消息循环内加断言，不新建段、不新建条款编号常量（沿用 `NO_RULE_CLAUSE = 'R-1-CM-RS-4'`）。
- 「位置」的判法：取消息文本末尾的括注段（`（…）` 或 `(…)`，允许尾部空白与句末标点），其内容必须整体由 `RULE_CLAUSE` 命中；命中集合与该括注内的编号集合逐字相等。
- 不含编号的消息维持既有条目（`未带条款编号`），不重复报位置与括注——两条互斥，先判「有没有编号」再判形态。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ]  ← 均为条目契约。

```js
// 返回该消息的括注形态判定结果；null 表示不含编号（交给既有条目）
function tailAnnotationOf(text) {
  // { ids: string[], closers: string[] } —— 句末括注内的编号集合与括注字符
}
```

- 前置条件：`messagesByRule` 已解析出消息（既有前置检查保证非空）。
- 后置条件：每条无编号消息只产出一条条目；每条有编号消息至多产出一条形态条目 + N 条「集合外编号」条目。
- 不变量：句式文本不改写、不改格式化，只读。

**Implementation Notes**

- 集成：插入点在既有 `ids.length === 0` 分支之后、`clauseIds.has(id)` 循环之前。
- 校验：负例格式为「把句末 `（R-1-CM-RS-1）` 删掉、编号挪到句中」，期望命中 1 条。
- 风险：消息里出现成对的半角括号（如 `（默认：` 混用）会把括注段截错。判据只在**文末**取一次括注，且要求括注内容非空，不回溯括号配对——避免把「句中有括号」误判成「句末括注」。

#### `clauseBlocks()` 作废过滤与 S6 对应条款列

| 字段 | 细节 |
|-------|--------|
| Intent | 让「状态：已作废」的条目退出编号集合，并让规则登记表的「对应条款」列参与判定 |
| Requirements | 2.1, 2.2, 2.3, 2.4 |

**Responsibilities & Constraints**

- `clauseBlocks()` 在切块之后按条目内是否出现「**状态：已作废**」标注标记 `retired`；解析器不删条目，退出生效集合由调用方做。标记只影响 `clauseIds` 集合与 S5/S6 的比对，**不影响**条款条目的其他解析面（编号区间统计、族计数）。
- 作废标注的识别形态与 `规范维护.md` §2.6 一致：须**另起一行**、行首为 `**状态：已作废**`（允许行首缩进与无序列表符 `-` / `*`，加粗可在「已作废」后收尾，也可把原因写进加粗内）。原因与替代项的格式不作要求；行内含关键词却不符合行首形态的记一条形态违规（同一行多处关键词只记一条），由 `check-standards` 报出、条目按未作废处理。关键词按宽松形态匹配（原因塞进加粗内、`已 作废`、缺「已」或「状态」、用换行把标注拆开都算），判定面只认两支：「加粗片段以『作废』结尾」（`**…作废**`、`**…作废＊＊`；关键词允许夹空白，「作废」与收尾之间只允许**非文字字符**——标点、符号、空白与紧随的原因括注，个数与顺序不限（括注内嵌套层级不限，只要不跨加粗收尾、不写 `*`；原因写了什么不参与判定），但不许再出现汉字 / 字母 / 数字）；这一条是显式承诺、不是漏判：「作废」后再出现汉字 / 字母 / 数字即按正文句处理（`**本条款已作废了**`、`**本条款已作废，原因：无**`、`**本条款已作废（原因：无**` 都不进判定面，与 `**本条款已作废 备注：等 v0.12 再删**` 同一机制，不另设白名单）；未收尾的加粗按行判，关键字落在后续行时首行片段里没有「作废」，同样不报——那是没写完的加粗，不是标注。另一支是「『状态：』后接『作废』」——中间不限字符、不设长度上界，也**不要求「作废」之后紧跟什么**；唯一排除的是「状态：」与「作废」之间出现句读（全角 `，。；、：！？` 与半角 `,;:!?`）：那表示「状态：」已经说完、`作废` 属于下一句（`状态：现行，作废后不再分配` 靠这一条不进判定面）。关键词本身允许夹空白（`作[空白]废`），「状态」允许夹空白或被 `*` / `**` 包住（`状 态：`、`**状态**：`），「已 / 被 / 经」这类前缀夹在中间也照认——空白含空格、制表符、NBSP 与全角空格。带「状态：」却没加粗的裸写一律进判定面（一律报形态违规、不按作废处理，不会静默）；行首开的加粗若同一行内没有 `**` / `＊＊` 收尾、片段里又有「作废」，同样报形态违规（没写完的加粗）；**不带「状态：」**的加粗片段若「作废」后紧跟替代项（`；替代：…`、`，替代见 …`），按正文句处理、不进判定面；带「状态：」的按第二支判（替代项不豁免）；写在有序列表符、`+`、blockquote 上的标注不是合法形态，同样报形态违规；「原因：…」与「替代：…」的内容（含是否写出）不参与机械判定，由 `规范维护.md` §2.8 的定期巡检覆盖。两支都不设长度上界，也都跨段内换行（匹配前按段抹平换行，断在关键字或锚点内部也算，空行即断段，只含空白字符（空格、制表符、NBSP、全角空格）的行同样算空行）。同义写法（「已废弃」「已移除」等）不在判定面，只认「作废」二字；围栏代码块（三反引号与波浪线 `~~~` 两种围栏，须同种围栏闭合）内的标注不参与识别（示例代码豁免）；HTML 注释（`<!-- … -->`，含跨行）同样不是正文，注释里的标注既不生效、也不报形态（未闭合的 `<!--` 同样按注释处理，其后内容一律不计入判定面）；`<!-->` 与 `<!--->` 是 HTML 的完整空注释（abrupt close），不算未闭合，其后正文照常进判定面；引述括注（`「…」` 与反引号片段，含跨行）内的标注不计入判定面，但跨行引述把行内合法标注整条盖住时报形态违规；行首缩进不限长度（4 个空格在渲染上是代码块，判定按文本）。标注的位置按四段判：写在**条款标题行**、或写在**非条款二级标题上方**（块尾紧跟 `## 规则集登记` 这类标题），报形态违规、按未作废处理；**紧邻下一条款标题**（标注与下一个 `## R-…` 标题之间只隔空行）时按本块作废，另报「归属不确定」（Markdown 里它属于本块，作者常写给下一条款，两种读法差一条条款的生效状态）；文件**最后一条款**的作废标注写在条目末尾、其后没有标题，是合法位置、不作报；写在**条款块之外**（文件顶部、非条款小节内）的标注不属于任何条款，不作废任何条目，报「无法归属」且文案不点名任何条款；三级及以下标题（`### `）不切块，其内的标注按所在条款的块内标注处理（写「作废说明」小节时先看它挂在哪条之下）。
- S6 加一支：只对内置组（`group === 'builtin'`）的「对应条款」列判「是否在生效条款集合内」；第三方表没有条款列（`clause` 恒为 `null`）、本地插件表的列名是「条款」、不在本支判定面；该列为空的行不承载条款、不报；条款集合解析到 0 条时本支整体跳过——零集合由 S3 / S4 各报一条，本支不再逐行放大。

**Contracts**

```js
// clauses.mjs：readClauses() → { clauses, retiredFormIssues }
// clauses：全量条款记录，带 retired: boolean；生效编号集合由调用方过滤得出
// retiredFormIssues：[{ id?, file, line, kind }]，kind 为 form（形态写歪或位置越界）、ambiguous（与下一条款标题之间只隔空行、归属不确定）、orphan（写在条款块之外、无主，不带 id）
```

- 前置条件：条款文件已按 `## R-` 切成块。
- 后置条件：`clauseIds` 由 `clauses` 的 `retired` 过滤得出，S5 与 S6 共用一个集合（不各建一份）。
- 不变量：作废条目不得从 `clauses` 中删除——删除会让编号区间统计失真。

**Implementation Notes**

- 集成：S6 的登记面等集与状态比对在既有 `registryRows` 循环内；「对应条款」列的比对放在该分支之外（只依赖条款集合与登记表），作废标注的形态违规在同一段单独成支、不依赖配置启用面。
- 校验：负例为「把某行规则的对应条款改成 `R-1-CM-RS-9`（不存在）」，期望命中 1 条并点名该编号；形态面负例为「在 `**条款**` 行尾追加标注」与六种裸写变体，各期望恰 1 条形态违规，引述括注零命中。
- 风险：143 条现状里作废 0 条、错指向 0 行，判据上线当天零命中；若日后真作废条款，作废条目与登记行要同批改，否则会连续报红——这是预期的判定力，不是误报。

### 路由与门面判据面（`scripts/lib/src-scan.mjs`）

#### `countActionDefinitions('routes')` 的位置参数分支

| 字段 | 细节 |
|-------|--------|
| Intent | 工厂调用形态的路由（`route(path, handler)`）与对象字面量形态同等计数 |
| Requirements | 3.1, 3.2, 3.3, 3.4 |

**Responsibilities & Constraints**

- 新增第三支：扫 calls，实参里出现**路径字面量**（以 `/` 起首的字符串字面量）即计一条，路径值取该字面量。
- **去重口径**：三支共用「路径值 → 计数」的集合，同一路径在数组形态与工厂形态各出现一次时只计一次（按路径值去重），避免清单数组与工厂调用双写时重复计数。
- 只对 `face === 'routes'` 生效；`actions` / `events` 不受影响（那两面的路径语义不同，重算表未列）。
- 判定面限定：调用出现在既有 `ExportAndActionScan` 的扫描范围内即可，不额外要求调用名是 `route`——实参里的路径字面量是判据，不是函数名。**这条与「不搞逐条白名单」同源**：不枚举工厂函数名。

**Contracts**

```js
/**
 * @param {'routes'|'actions'|'events'} face
 * @param {string} text - 面文件全文
 * @returns {number} 动作定义条数（三形态去重后）
 */
export function countActionDefinitions(face, text)
```

- 前置条件：`text` 是单个面文件的全文。
- 后置条件：返回值只增不减（相对现状），既有两份形态的计数不变。
- 不变量：不产出条目——计数由 faces 段的 `R-2-CM-PKG-7` 消费（`单个动作文件出现 N 个动作定义`）。

**Implementation Notes**

- 集成：与既有两支并列，计数出口不变（`checkActionFaceFiles()` 只读返回值）。
- 校验：负例为「在已有一条数组形态路由的文件里再加一条 `route('/probe', handler)`」，期望命中 `单个动作文件出现 2 个动作定义`。
- 风险：把「对象字面量里带 `path` 键」的清单对象与「实参路径字面量」重在一起时可能双计——去重按路径值处理；路径值取不到（模板串、变量）时不计，也不报（无法确定是否同一路由，报出来是猜测）。

#### `valueExportNames()` 的多声明符切分

> **偏差注记（2026-12-07，落地时）**：本节原计划在 `valueExportNames()` 内按**顶层逗号**切声明符，
> 实测不可行——纯文本上，一句多声明符里的 `1<2`、`{}` 后除号、正则字面量、oxfmt 折行后的泛型实参
> 与「逗号是声明符分隔符」不可区分，切分器会在 `ok: true` 时静默吞掉第二个声明符（`export const
> inject = 1<2, probeSecret = 2>1` → `faces` RC=0）。落地改为在 `scripts/check-repo.mjs` 新增
> `facadeValueExports()`，用 `ts.createSourceFile` 按语法树读：`export const|let|var` 取声明列表每个
> 声明符、`export default` 的值形态记 `default`、`export import x = …` 取 `x`、`export { a as b }` 取
> `b`、`./version.ts` 来源另收一套（需求 9.4）；绑定模式、`export =`、星号再导出、入口语法错误按「判不了按失败计」
> 报 `R-1-CM-NAME-5`。`valueExportNames()` 与 `orderedNames()` 随之删除，下方契约块与「按顶层逗号」
> 的实现要求**作废**（保留原文供追溯）。

| 字段 | 细节 |
|-------|--------|
| Intent | `export const A = 1, B = 2` 的每个声明符名都进导出集合 |
| Requirements | 9.1, 9.2, 9.3, 9.4 |

**Responsibilities & Constraints**

- 具名声明分支按**顶层逗号**切声明符：以 `=` 为界取左侧标识符，跳过嵌套括号 / 字符串 / 泛型角括号内的逗号。
- 切分失败（括号不配对、字符串未闭合）时按「判定无法执行」返回，由段层报失败条目——不得退回「只取首个」（那是本 spec 要修的静默旁路）。
- `star` 与 `export type` 的既有口径不变。

**Contracts**

```js
/**
 * @param {string} text - `src/index.ts` 全文
 * @returns {{ values: string[], star: boolean, unresolvable?: string }}
 */
export function valueExportNames(text)
```

- 前置条件：`text` 是包入口全文。
- 后置条件：`values` 含全部具名值导出的标识符，顺序按出现顺序。
- 不变量：段层 `checkFacadeWhitelist()` 的调用形态不变（仍解构 `{ values, star }`），新增字段默认可选。

**Implementation Notes**

- 集成：`R-1-CM-NAME-5` 的「白名单外的值符号」条目自动覆盖多声明符的第二个名字。
- 校验：负例为「在非共享包入口写 `export const name = 'x', extra = 1`」，期望命中 `包入口导出了白名单外的值符号 extra`。
- 风险：`export const a = () => ({ x: 1 }), b = 2` 这类值里含逗号的形态，必须靠括号深度跳过；正则单栈实现即可，不引入解析器——但深度计数必须覆盖 `()[]{}` 与字符串 / 模板串。

### 配置数据流判据面（`scripts/lib/cfg-ast.mjs`）

#### `isSinkCall()` 的出口形态（先补）

| 字段 | 细节 |
|-------|--------|
| Intent | `ctx.logger?.warn(…)`、`ctx.logger?.error(…)` 这类可选链出海口进入判定面 |
| Requirements | 4.3 |

**Responsibilities & Constraints**

- 现状：`isSinkCall()` 认三种形态——`SINK_NAMES` 的末段名、`logger.` 前缀的成员链、`console.` 前缀的成员链；可选链（`PropertyAccessChain` / `ElementAccessChain`）不在其中，`warn` 也不在 `SINK_NAMES` 里。
- 改法：把「成员链」判定提取成「扁平化链式访问 → 取前缀与末段名」的公共原语，`?.` 与 `.` 一视同仁；`SINK_NAMES` 追加日志助手名（`warn` / `error` / `info` / `debug`），使 `ctx.logger?.warn` 与 `ctx.logger.warn` 同结果。
- 不把所有 `?.warn` 都认成出口：判定顺序为——① 链上出现 `logger` / `console` 段即算出口，方法名不限（`console.log` 的末段 `log` 不在 `SINK_NAMES` 内也算）；② 没有这两段时 `warn` / `error` / `info` / `debug` 四名单独出现一律不算（`q?.warn` / `res.error` 不误报）；③ 其余 `SINK_NAMES` 项按原语义。判据是「出口形态」而不是「任何函数调用」。
- `ctx.logger?.warn` 的实参若是脱敏后的字符串（既有落盘口的做法），仍零命中。

**Contracts**

```js
/**
 * @param {import('typescript').CallExpression} call
 * @param {import('typescript').SourceFile} sourceFile
 * @returns {boolean} 是否为出海口调用
 */
function isSinkCall(call, sourceFile)
```

- 前置条件：`call` 来自当前单文件解析结果。
- 后置条件：对同一条调用，可选链与非可选链形态返回相同结论。
- 不变量：签名不变、调用方不变（`secretEgressHits` 唯一调用点）。

**Implementation Notes**

- 集成：**这是 A4 的第一步**，必须先落，再改数据流——否则数据流算出的命中点会落在一个不被认作出海口的调用上。
- 校验：负例为「在 cost-panel 里写 `ctx.logger?.warn(cfg.apiKey)`」，期望命中「凭据 … 出境」类条目。
- 风险：`SINK_NAMES` 追加 `info` / `debug` 会扩大既有判定面。重算表影子扫描给出的存量是 0（唯一日志出口无凭据实参），故扩面当天仍绿；若日后出现误判，按「出口形态」原语调整而不是给单条路径开例外。

#### `secretEgressHits()` 的间接出境数据流

| 字段 | 细节 |
|-------|--------|
| Intent | 凭据经中间变量、解构重命名、结构化拼装后出境也被判到 |
| Requirements | 4.1, 4.2, 4.4, 4.5 |

**Responsibilities & Constraints**

- 三种写法各一条追踪路径，统一收敛到「派生绑定集合」再判出口实参：
  1. `const mid = cfg.apiKey` → `mid` 进集合（初始化为凭据读取的标识符声明）。
  2. `const { apiKey: renamed } = cfg` → `renamed` 进集合（解构绑定，重命名属性名取右侧键）。
  3. `{ key: cfg.apiKey }` / `[cfg.apiKey]` → 整个字面量的父级声明名进集合（结构化拼装：对象 / 数组字面量里出现凭据即污染承载名）。
- 传递闭包只在**同一函数体内**收齐一遍（单遍遍历、判定在收齐后统一做，不迭代到不动点以上，最多 `MAX_FLOW_HOPS` 跳，超跳且派生名最终落到出口时按「判定无法执行」报）。
- 信封键（`detail` / `message`）的既有判定保持不变，不重复报：同一命中点只出一条条目（出境优先于信封）。
- 放行口径不变：出海口实参子树里既无凭据标识符、也无派生绑定时不报。

**Contracts**

```js
/**
 * @param {import('typescript').SourceFile} sourceFile
 * @param {Set<string>} secretNames - 本文件内 `role('secret')` 声明的凭据标识符
 * @returns {{ line: number, detail: string }[]} 出境命中
 */
export function secretEgressHits(sourceFile, secretNames)
```

- 前置条件：`sourceFile` 由 `ts.createSourceFile` 得到；`secretNames` 为空时直接返回空集（不扫）。
- 后置条件：命中条目数 ≥ 0，每条含行号与「经哪条路径」的说明（人读）。
- 不变量：不新增导出面、不改段层调用点。

**Implementation Notes**

- 集成：派生绑定集合在既有 `forEachChild` 遍历里一次性收集（先收集声明、再判出口），不做两趟全树遍历以降成本。
- 校验：三条负例各一例——中间变量、解构重命名、对象字面量拼装，均以 `ctx.logger?.warn(…)` 为出口，顺带覆盖出口形态；还原后零命中。
- 风险：派生名在同一函数体内一次性收齐后再判出口——声明晚于出口的写法同样命中，判定面不等同于语句顺序的可见性；这是工具边界，不声称覆盖控制流可达性，跨函数与跨文件不追（参数流归 CFG-3 的快照面）。

#### `computeEscape()` / `isCaptured()` 的跨函数捕获

| 字段 | 细节 |
|-------|--------|
| Intent | 快照作为实参交给另一函数持有、或由 disposer 闭包读取时也判到 |
| Requirements | 5.1, 5.2, 5.3, 5.4 |

**Responsibilities & Constraints**

- 新增「参数映射」一跳：快照标识符出现在实参位置时，找同文件可解析的被调函数声明，把对应形参标记为「快照」并进入函数体继续判寿命（注册监听 / 缓存 / 返回闭包）。
- 被调函数不可解析（跨文件、动态取值、方法调用）时按现状语句级止步——**不报**，但也不当作已判：条目消息里不出现「已检查」，判定方式行注明「跨文件不追」。
- disposer 面：`ctx.effect(…, () => { … })` 的第二个实参体内读快照 → 报「快照被常驻监听闭包复用」；`ctx.effect(() => { … })` 的第一个实参是 effect 体，属当次消费、不判（只有第二实参 disposer 进判定面）。
- 跳数上限 `MAX_CALL_HOPS = 1`：只做单跳映射，避免把工具做成调用图分析器；超跳不追。

**Contracts**

```js
/**
 * @param {import('typescript').Node} declaration - 快照的变量声明
 * @param {Set<string>} targets - 需要判定的目标集合
 * @param {object} analyzer - 单文件分析上下文（函数体索引、形参映射）
 * @param {Set<string>} visited - 已访问节点（防环）
 */
function isCaptured(declaration, targets, analyzer, visited = new Set())
```

- 前置条件：声明属于当前单文件；`analyzer` 已建立函数声明索引。
- 后置条件：返回 `true` 时调用方产出「被长期持有」条目，并带行号。
- 不变量：签名不变；`visited` 语义不变（防环，不用于跳数计数），跳数另用 `MAX_CALL_HOPS`。

**Implementation Notes**

- 集成：`computeEscape()` 在「实参位置」分支里先查被调函数，查到则进函数体，查不到保持现状。
- 校验：负例为「`const values = readConfigValues(cfg)` + `register(values)` 内 `setInterval(() => values.x, 1e3)`」，期望命中「快照经参数交给 register 后被长期持有」；disposer 负例单独一例。
- 风险：形参映射依赖「实参下标 ⇄ 形参下标」的静态对应，剩余参数与解构形参需明确处理（解构形参按整体标记，不拆字段——拆字段会引入字段级数据流，超出工具边界）。

### 配置单一真源判据面（`scripts/check-repo.mjs` 的 `config` 段）

#### `checkNamespaceLiterals()` 的出现计数

| 字段 | 细节 |
|-------|--------|
| Intent | 同一命名空间字面量在一个包里出现两次即报——「全包单一常量」变成可判事实 |
| Requirements | 6.1, 6.2, 6.3, 6.4 |

**Responsibilities & Constraints**

- 值比对与计数：值比对覆盖 `src/**` 全部同形字面量（`StringLiteral` 节点，位置不限——函数体、默认导出、类属性里的错误值同样报）；出现计数只认独立取值位（承载位）的 `const` 初值（剥掉括号 / 断言 / `satisfies` / 非空断言等透明包装后，父节点是 `const` 变量声明的初值）。拼接、模板串、数组字面量、调用实参里的同值片段是片段而非承载处，不计数；这类写法落在模块级 `const` 语句上时由初值形态那一支报「判定无法执行」。`let` / `var` 的初值不计数（它们的值字面量照旧参与值比对）。`declare module` 里的接口键写成计算属性名 `[NS]: XxxKey` 时，其引用的是常量而不是又一个字面量，天然不计——这正是 A9 的存量改法。
- 排除面：注释内的同值字面量（语法树里注释不是 `StringLiteral` 节点，天然不计）；`tests/**` 不在 `srcFiles(pkg)` 面内，天然不计。
- 条目形态：出现次数 > 1 时**每处一条**，消息含总数与「不得多处承载」的改法；次数 ≤ 1 时零条目。值比对（与 patch 条目 `id` 是否一致）的既有条目不变。

**Contracts**

```js
/**
 * @param {{ dir: string }} pkg - 包描述（`dir` 为 `dsh-<短名>`）
 * @param {string} dir - `packages/<dir>`
 * @returns {void}
 */
function checkNamespaceLiterals(pkg, dir)
```

- 前置条件：`cordis.patch.yml` 的条目 `id` 已解析（缺失时按既有条目报）。
- 后置条件：每包至多 1 处同值字面量时零条目。
- 不变量：`CFG_NAMESPACE` 条款编号与既有两条消息文案不变。

**Implementation Notes**

- 集成：计数与「初值是否是单一字符串字面量」两件事在同一次 AST 遍历（`collectNamespaceHits()`）里完成，互不短路：同一 `VariableStatement` 判为「非字面量初值」不影响其子树内字面量的计数，反之亦然。原按行跑的 `checkNamespaceExpression()` 已并入该遍历、不再单设函数；消息文案与条目形态不变。
- 校验：负例为「在某包 `src/shared/config.ts` 里再写一个同值字符串常量」，期望命中 2 条（每处一条）；三处接口键改写后存量清零。
- 风险：语法树遍历成本高于行文本。`srcFiles(pkg)` 已限定 `src/**`，单包文件数在数十量级，实测可接受；若变慢，按包缓存解析结果而不是退回行文本。

#### `checkDefaultConfigMisuse()` 的组合入口

| 字段 | 细节 |
|-------|--------|
| Intent | `apply` 内 `ConfigSchema(defaultConfig)` 与 `config ?? defaultConfig` 也判 |
| Requirements | 7.1, 7.2, 7.3 |

**Responsibilities & Constraints**

- 新增一支：在 `apply` 的函数体内出现 `ConfigSchema(defaultConfig)` / `ConfigSchema({ ...defaultConfig })` / `config ?? defaultConfig` / `config || defaultConfig` 形态即报。
- 既有两支（成员读取 `defaultConfig.x`、展开 `…defaultConfig`）不变，且与新增支按行去重——同一行只出一条。
- 判定面以「行在 `apply` 体内」为前提：沿既有 `apply` 函数体的行区间判定，区间外出现 `defaultConfig` 不报（那是模块级导出，合法）。

**Contracts**

```js
/**
 * @param {string} path - 当前文件
 * @param {readonly string[]} lines - 代码行
 * @param {number} index - 当前行下标
 */
function checkDefaultConfigMisuse(path, lines, index)
```

- 前置条件：`index` 落在 `apply` 体内（由调用方保证）。
- 后置条件：命中即一条，消息为「`defaultConfig` 被当作默认值直接取用（未流入 schema 解析）」的第三种形态文案。
- 不变量：函数签名不变。

**Implementation Notes**

- 集成：三个分支共用一个函数，按语句文本先判形态再产出条目。
- 校验：负例为「在 `dsh-session-notification` 的 `apply` 内写 `const cfg = ConfigSchema(defaultConfig)`」，期望命中 1 条。
- 风险：`ConfigSchema(defaultConfig)` 与 `…defaultConfig` 可能同一行命中——去重后只报一条，避免「一处违规两条条目」。

#### `checkSecondDefault()` 的读值锚点与同源放行（A18）

| 字段 | 细节 |
|-------|--------|
| Intent | 回退面从「`readConfigValues(…)` 链」扩到「`config.<f>` / `cfg.<f>` + `??` / `||`」，并与 schema 默认 token 做同源比对 |
| Requirements | 10.1, 10.2, 10.3, 10.4, 10.5 |

**Responsibilities & Constraints**

- **读值锚点**：`config.<f>` 或 `cfg.<f>`，`f` ∈ 本包 schema 声明的字段名集合；允许经**无实参调用链**（`config.<f>.trim() || …`）后接 `??` / `||`。字段名集合由既有的 schema 字段名解析给出，不新写一份字段清单。
- **回退 token**：与现状一致，可折行，最多 `MAX_FOLD` 行；取 `??` / `||` 右侧直到语句结束（或下一个 `??` / `||`）。折叠面在共享的 `statementEnd()` 之外再折**续接行**：续行以 `.` / `?.` / `[` / `(` / `||` / `&&` / `??` / `?` 与算术 / 比较运算符起首时视为同一表达式（这些字符不能起新语句）；空行与整行注释都是空白、不打断续接，边界只看下一行首个 token 能否续接，扫描距离受 `MAX_FOLD` 物理行数限制；`??` 收行、token 整体写下一行不在续接面内。
- **同源放行**：回退 token 与 schema 该字段 `.default(...)` 的**源码 token 逐字相同** → 放行（同一真源，不算第二处默认值）。token 读取由 `cfg-ast.mjs` 的新增原语给出：`defaultTokensOf(schemaText, fieldName) → string[]`（一个字段可能有多个 `…Form` / `…Plain` 片各自的 default，取并集）。
- **两类条目**，互斥产出（2026-12-07 偏差：原三分法的「schema 默认读不到」一支收敛——读不出默认 token 的字段归入「无默认」支，中性空值族放行，不再单独报；2026-12-07 整改二：豁免面的形状判据由「前缀 + 否定前瞻」收成**整形状匹配**——只有恰好 `[]` / `{}` 且尾部无任何续接才放行，`[]?.concat(x)` / `[] + ['a']` 等以容器起首的表达式按回退字面量报，`f([])` / `([]).slice(0)` 按判定无法执行报）：
  1. 「字段 `<f>` 在 schema 外再写回退字面量」——token 能解析成带内容的字面量或以容器起首的表达式（`[].concat(…)`、`[]?.concat(x)`、`[] + ['a']`）且与默认 token 不同，或该字段读不出默认 token 却是这类回退。
  2. 「判定无法执行（解析不出回退值）」——token 读不成字面量（命名常量、首字符不是 `[` / `{` 的调用如 `f([])` / `([]).slice(0)`，以及有默认 token 的字段回落写成容器），保持现状文案。
- **判定面边界**：只认本包 schema 字段名。`config.timezone`（cost-panel 的既有回退）不属 schema 字段，不进判定面——扩面不等于全字段通吃。

**Contracts**

```js
/**
 * @param {string} path
 * @param {readonly string[]} lines
 * @param {number} index
 * @param {readonly string[]} fieldNames - 本包 schema 字段名
 * @returns {void}
 */
function checkSecondDefault(path, lines, index, fieldNames)

// cfg-ast.mjs 新增（只读原语，不导出到段层以外）
/**
 * @param {string} schemaSource - 本包 schema 文件全文
 * @param {string} fieldName
 * @returns {string[]} 该字段 `.default(...)` 的实参源码 token（去重，按出现顺序）
 */
export function defaultTokensOf(schemaSource, fieldName)
```

- 前置条件：`fieldNames` 非空（为空时既有前置检查已报「判定无法执行」）；schema 文件可读。
- 后置条件：命中一条即返回，不重复报同一字段的多个形态。
- 不变量：`readConfigValues(…)` 链的既有判定完全不改——新增锚点是**并集**，不是替换。

**Implementation Notes**

- 集成：入口条件从「当前行含 `readConfigValues(`」改为「当前行含 `readConfigValues(` **或** `config.<f>` / `cfg.<f>`」；后续逻辑共用。
- 校验：三条负例——① `config.dirName.trim() || 'worktree'`（与默认不同 → 报字面量）；② `config.dirName.trim() || FALLBACK`（非字面量 → 报无法执行）；③ 保持 `|| DEFAULT_DIR_NAME`（同源 → 放行，作为**正**例，验收时必须是零条目）。
- 风险：**「逐字相同」比对依赖 token 文本**，`DEFAULT_DIR_NAME` 与 `'worktree'` 不同源会报红——这是有意为之（同一真源指同一个常量/字面量，不是同一个值）。若某处确实「值相同但写法不同」，正确答案是把回退改成引用同一常量，而不是给该处开例外（`规范维护.md` §2.2 禁逐条白名单）。

### 注释路径判据面（`check-repo.mjs` 的 `docs` 段）

#### `checkSourceDocs()`：首段是包短名

| 字段 | 细节 |
|-------|--------|
| Intent | `dsh-<包>/src/…` 这类跨包短名路径按形态违规报出，不再静默跳过 |
| Requirements | 8.1, 8.2, 8.3, 8.4 |

**Responsibilities & Constraints**

- token 首段分类新增一支：首段命中 `^dsh-[a-z0-9-]+$` 且该包目录真实存在于 `packages/` 下 → 形态违规（「注释里的仓内路径须基于仓根写全路径」），并给出改写后的期望路径 `packages/<token>`。
- 该支必须排在「静默跳过」兜底之前；首段是 `dsh-` 但目录不存在时同样按形态违规报（拼错的包名也是违规范畴，报形态而不是报不存在）。
- **判定面只覆盖以已知文件扩展名收尾的路径 token**（沿用 `COMMENT_PATH` 的取法）：单独的包名（`dsh-<包>`）、`@scope/…` 与目录引用都不是文件引用，不进判定面——否则会把「见 dsh-figma-mcp」这类非路径写法误报成路径违规。
- 「不判」清单一律不变：含 `...`、`@scope/…`、`dist/`、`lib/`、`node_modules/`、工具链固定文件名、包内零命中或重名的裸文件名。

**Contracts**

```js
/** @returns {void} 段函数，无返回值 */
function checkSourceDocs(pkg)
```

- 前置条件：包已列在 `packages/` 下；注释 token 已按 `COMMENT_PATH` 取出。
- 后置条件：3 处存量改写后零命中；`UP ` 引用面完全不受影响。
- 不变量：②③ 两支（仓根形态 / 包根形态）的消息文案不变，新支复用同一文案。

**Implementation Notes**

- 集成：在既有 `PATH_ANCHORS_PKG` / `PATH_ANCHORS_ROOT` / `PATH_SKIP_HEADS` 三组常量旁新增 `PATH_ANCHORS_PKG_NAME` 常量。
- 校验：负例为「在某 `src/**` 注释里写 `见 dsh-figma-mcp/src/index.ts`」，期望命中「注释里的仓内路径须基于仓根写全路径：dsh-figma-mcp/src/index.ts」。
- 风险：包短名与「裸文件名」判定面可能重叠（`dsh-x.ts` 这类文件名不存在于本仓，无需处理）；`dsh-` 前缀也可能出现在非路径语境，判据只对以已知扩展名收尾的 token 生效，天然收窄。

### 条款口径（`docs/standards/**`）

#### `R-1-HS-CFG-3`：正文改行为句（A6）

| 字段 | 细节 |
|-------|--------|
| Intent | 条款要求「现取、不缓存整份快照」这一行为，不再指定唯一入口 |
| Requirements | 11.1, 11.2, 11.3 |

- 正文改为行为句：读取当前值要么当次现取、要么每次调用重新快照，禁止在 `apply` 期缓存整份配置快照并在其后长期复用。原口径「读取当前值一律经 `readConfigValues()`」以括注保留（`规范维护.md` §2.4 的追溯刻度）。
- 判定方式加「不判」清单：**是否经该入口读值不判**——现取形态不可枚举（`.get()` 直读、惰性箭头、函数体内当次读均合法），且该入口只存在于 `dsh-cost-panel`；判定面只有禁止面（绑定寿命与捕获）。
- 原第三句「值变更由 volatile 事件触发重读」降级为说明句（不作要求）：`dsh-git-worktree` 读的是非 volatile 字段，无需订阅。
- `docs/门禁规范.md` §1 的 CFG-3 行已按「正向面不判」收窄，本次只把正文与判定方式对上，判据零改动。

#### `R-1-CM-DOC-6`：判定方式补「行号不判」（A16）

| 字段 | 细节 |
|-------|--------|
| Intent | 把「行号供人读」写进判定方式，消除行号面的悬空 |
| Requirements | 11.4, 11.5 |

- 判定方式的「不判」清单追加一句：注释里的行号供人读，判定只到文件级（口径来源 `docs/standards/2-common-能力降级.md:58`）。
- 条文面不动：DOC-6 的四面（机器绝对路径 / 仓根解析 / 包根形态 / `UP` 形态）一个不改，③ 行号面与 ④ 语义面都不建判据。
- 负例复验行保持现状有效（四面各一例已复核）。

## Data Models

### 判定条目模型

判定器只产出一种外部可见结构：**失败条目**。本 spec 不改其形状，只增加产出点。

| 字段 | 类型 | 说明 |
|------|------|------|
| `clause` | `R-<层>-<端>-<族>-<序号>` | 承载条款编号；由段层注入，解析工具不知道编号 |
| `path` | 仓根相对路径 | 条目位置 |
| `line` | `number \| undefined` | 人读用；`undefined` 时按文件级定位 |
| `message` | `string` | 违规描述 + 改法；「判定无法执行」类必须以该字样起首后半句给改法 |

不变量：同一违规点不得产出两条条目（A10 的形态重叠、A4 的出境与信封重叠均按「一条」收敛）。

### A18 同源比对的数据形状

```ts
type SchemaDefaultLookup = {
  fieldName: string
  /** 该字段在 schema 里各 `.default(...)` 的实参源码 token（去重、按出现顺序） */
  tokens: string[]
}

type FallbackToken =
  | { kind: 'literal'; text: string }        // 字面量（数字/字符串/布尔/null）
  | { kind: 'expression'; text: string }     // 命名常量、调用、模板串
  | { kind: 'unresolved'; reason: string }   // 折行超限、语句边界不明

type SecondDefaultVerdict =
  | { kind: 'pass-same-source' }             // token 与默认逐字相同 → 放行
  | { kind: 'fail-second-literal'; message: string }
  | { kind: 'fail-unresolvable'; message: string }
```

判定表（与 `checkSecondDefault` 的两类条目一一对应）：

| `FallbackToken.kind` | 读得出默认 token 且逐字相同 | 读不出默认 token | 结论 |
|---|---|---|---|
| `literal` | 是 | — | 放行 |
| `literal` | 否 | — | 报「schema 外再写回退字面量」 |
| `literal` | — | 是 | 中性空值族（形状恰好 `[]` / `{}`，含透明包装）放行；带内容字面量或以容器起首的表达式报「schema 外再写回退字面量」 |
| `expression` | — | — | 报「判定无法执行（解析不出回退值）」 |
| `unresolved` | — | — | 报「判定无法执行（解析不出回退值）」 |

## Error Handling

### Error Strategy

本 spec 的判定面治的正是「不报」这一类错误，所以错误策略只有一条主线：**判不了必须报**，且报出时告诉人怎么改。

### Error Categories and Responses

- **形态无法识别**（AST 解析失败、声明形态解析不出）→ 条目消息 `… 判定无法执行：<诊断>`，带改法。既有先例：CFG-2 的「展开项无法静态解析为同文件的 z.object 声明」。
- **值取不到**（回退 token 非字面量、多声明符切不出）→ 同上，`判定无法执行` 起首。
- **前置解析为空**（归属表 0 行、规则库 0 条消息、条款集合为空）→ 报「无从判定」，直接失败；这类条目由既有前置检查承接，本 spec 沿用不重建。
- **本 spec 自身引入的风险**：扩面后可能出现「合规但报红」。处置口径是先判断是「判据写窄」还是「条款写宽」——判据写窄就改判据，条款写宽就按 `规范维护.md` §2.4 改条款；**不给单条路径开例外**（§2.2 禁逐条白名单）。

### Monitoring

无新增监控。判定结果仍由 `pnpm check:all` 的退出码与报告落盘体现；负例复验的命令原始输出落 `task-back/*.log`（不入版本库），读数回填条款的负例复验行。

## Testing Strategy

本 spec 的测试面是**门禁自测**（判据的负例复验），不是单测套件。每条判据一例，配方固定为「改坏 → 命中 → 还原 → 零命中」。单包 `pnpm test` 与本 spec 无直接关系（不改 `packages/**`），但收口仍读一次全量证据。

### 负例复验配方（逐条）

| 编号 | 改坏点 | 期望命中 | 还原验证 |
|------|--------|----------|----------|
| A1 | 本地规则库某条消息：删掉句末 `（R-…）`，把编号挪到句中 | `消息未在句末以（R-…）括注声明条款编号` | `check:standards` 零命中 |
| A2 | 某行规则的「对应条款」列改成 `R-1-CM-RS-9`（不存在） | `「对应条款」列指向 … 不在生效条款集合内` | 同上 |
| A3 | 已有一条数组形态路由的面文件里加 `route('/probe', handler)` | `单个动作文件出现 2 个动作定义` | `check:repo faces` 零命中 |
| A4 | cost-panel 里写 `const mid = cfg.apiKey` + `ctx.logger?.warn(mid)` | `凭据 … 经 … 出境` | `check:repo config` 零命中 |
| A5 | `const values = readConfigValues(cfg)` + `register(values)` 内 `setInterval(() => values.x)` | `快照 … 被长期持有` | 同上 |
| A6/A16 | 无负例（不建判据） | — | 条款文字比对 + `check:standards` 零命中 |
| A9 | 某包 `src/shared/config.ts` 再写一个同值命名空间常量 | `命名空间「…」在本包出现 2 次` | `check:repo config` 零命中 |
| A10 | 某包 `apply` 内写 `ConfigSchema(defaultConfig)` | `defaultConfig 被当作默认值直接取用` | 同上 |
| A15① | 某 `src/**` 注释写 `见 dsh-figma-mcp/src/index.ts` | `注释里的仓内路径须基于仓根写全路径` | `check:repo docs` 零命中 |
| A17 | 非共享包入口写 `export const name = 'x', extra = 1` | `包入口导出了白名单外的值符号 extra` | `check:repo faces` 零命中 |
| A18 | ① `|| 'worktree'`（异源字面量）→ 报字面量；② `|| FALLBACK` → 报无法执行；③ 保持 `|| DEFAULT_DIR_NAME` → 零条目 | 见左 | 三例各自还原 |

### 回归与收口

- 每条判据落地后跑**本段**（不是全量）：`node scripts/check-repo.mjs config` / `docs` / `faces`、`node scripts/check-standards.mjs`。
- 全量门 `pnpm check:all` 只在收口跑一次（V1 读同一份证据），且容忍已知红点 `R-1-CM-RT-14`（`BRIDGE_VERSION`）——按重算表 §4-6 用 `--no-verify` 提交并在说明里写明。
- 「零命中」一律以退出码 0 + 无 `R-` 条目为准；不以「看起来没红」判过。

### Security Considerations

A4 的判定面本身就是安全面（凭据出境）。本 spec 只扩判定器，不读取、不落盘任何凭据值：条目消息只带文件、行号与「经哪条路径」的路径名，不带实参文本。

### Performance & Scalability

语法树通道新增三个使用者（A9 的计数、A17 的切分在 `src-scan.mjs`、A18 的默认 token 读取）。判定面限定在 `src/**` 与包入口单文件，仓内规模在数十文件/包量级；`check:repo` 的既有段已是同一量级，不引入额外全仓遍历。若实测变慢，按包缓存 `SourceFile` 而不是退回行文本（退回会重新引入本 spec 要修的静默旁路）。

### Migration Strategy

无需迁移：无数据、无配置、无版本变化。存量只有两笔 6 行代码改写（A9 的 3 处类型键、A15① 的 3 处注释路径），各自一笔独立提交，先改存量再落对应判据——顺序反了会让门禁在中间状态变红。


