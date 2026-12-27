# 设计文档

## Overview

**Purpose**：本功能把 `docs/standards/` 的 143 条条款一次推成「判据类型自述」，并把在范围内的 107 条从「纸面判据」推到「可执行判据」；向规则维护者交付一条机器可判的判据链：条款自述判据类型 → 归属表给出承载行 → 载体产出带条款编号的报告行。

**Users**：规则维护者（改条款时要知道判定器跟没跟）、提交者（看到门禁报错时要知道违反了哪一条）、后续 spec 的作者（判定器体系是可扩展的段与规则注册表，不靠每次重新发明）。

**Impact**：改的是**条款的判定方式与判定器本身**，不改任何插件的运行期行为。改动之前，机械判据与人工判据混在同一个族里、`R-1-CM-RS-1` 不可能报出、判据力从未被真跑过；改动之后，判据类型逐条写在条款首句上、归属表可被机器核对、每条机械判据的判别力有一次实证记录。

### Goals

- 全部 143 条各自声明判据类型（`机械判定。` / `人工判定。`）：142 条存量 + 新增 `R-1-CM-RS-5`；在范围 107 条其余文字不动，范围外 35 条只补首句与负例复验行首状态词。
- 已落地族复核确认判据集合等于条款所述的集合；部分落地族的点名缺口补齐；待落地三族（`ROUTE` / `VIEW` / `DEGRADE`）从零建出可执行判据。
- 在范围 107 条与新增条款共 108 条的「负例复验」全部翻成 `已复核——<日期>：<消息段>`；机械判据收敛为单行实证。
- 范围内只保留一处「立据核查」（`R-2-CM-DEP-3`，人工判据）。
- 元规则层与登记层同口径：`规范维护.md` §1.4 / §2.2、`门禁规范.md` §1 / §2、`规则集承载.md` 三张表都与实际载体一致。
- 成功标准：`pnpm check:all` 仍 9 项、退出码 0；范围外两份主题文件只改首句与负例复验行首；工作区无残留。

### Non-Goals

- 判定器架构改造：判定根仍死绑 `process.cwd()`，文件清单仍来自 `git ls-files`，不引入可注入的根与清单替身。
- 判定器常驻测试（fixture / 假树 / `check:detectors`）：假树没有 tracked 文件时所有段返回零违规，全绿而零判别力。
- 新增 `pnpm check:all` 步骤、CI 编排变更、钩子变更。
- 任何业务功能、运行期行为、插件装配顺序的变更。
- 范围外 35 条（`2-client-配置页形态.md` 23 + `2-client-设计稿.md` 12）的判定器：它们暂判人工，判定器由后续独立工作承接。其条款正文、立据核查与登记行同样不在本 spec 内。
- 新增门禁以外的开发期脚本（注入助手、报告生成器）。

## Boundary Commitments

### This Spec Owns

- **判据类型口径**：`机械判定。` / `人工判定。` 两句的取值、位置（`**判定方式**：` 之后的第一句）与合法性判定。
- **判据链的元断言**：条款 → 判据类型 → 归属表承载行 → 载体编号的对应关系，由 `scripts/check-standards.mjs` 判定。该件是本 spec 定义的，别人不得另建第二份覆盖表。
- **判据类型的全覆盖断言**：由新增条款 `R-1-CM-RS-5` 承载，`check-standards.mjs` 的 S3 / S4 两组判据（首句存在与合法、机械判据不得有立据核查）。
- **新增条款自身**：`R-1-CM-RS-5` 的首句、负例复验与归属行，以及 `docs/standards/README.md` 的编号区间登记。
- **三个新判据面**：`check-repo.mjs` 的 `routes` / `views` / `degrade` 段，以及 9 条新 `dsh/*` 本地规则的判据边界、`packages` 段的一条包级判据。
- **载体名真源**：条款正文写的载体名必须与 `门禁规范.md` §1 的承载载体列一致；不一致时以段体系为准改条款（见 D7）。
- **降级点登记表**：`2-common-能力降级.md` 内的「降级点登记」节，是「哪些降级路径存在」的唯一登记面。
- **35 条范围外条款的两处文案**：判定方式首句与负例复验行首状态词，只此两处。
- **清点表**：`.kiro/specs/20261129-standards-enforcement/inventory.md`，143 条的判据类型、载体、缺口、波次。
- **相关欠账条目的关闭结论**：`docs/todo/` 里与本次同因的条目（路由面门禁落差、规范落地差距）由本 spec 追加结论收口。

### Out of Boundary

- 两份 client 主题文件的判定器（35 条暂判人工）；其条款正文、立据核查与 `门禁规范.md` §1 的 `R-2-CL-CFG-` / `R-2-CL-DESIGN-` 两行保持原状态。
- 判定器架构（判定根、文件清单来源、段注册机制以外的扩展点）。
- 判定器的常驻测试。
- 门禁项数、钩子装载、CI 编排。
- 插件源码的功能与形态改动。例外仅限风险 2 所述：新判据若在现存代码上命中，按「不改变对外行为的最小改动」消除，须逐处登记；改不了行为的按 spec 缺口上报。另一例外：DEGRADE-1 / 2 缺少 spec 覆盖时新增用例，属纯增量、不改对外行为，须逐处登记在清点表差异列。
- 把范围外 14 处立据核查转存 `docs/todo/`。

### Allowed Dependencies

- 上游既有判定器：`scripts/lib/repo.mjs`（`REPO_ROOT` / `trackableFiles` / `walk` / `readText` / `fileExists`）、`scripts/lib/report.mjs`（`report` / `formatEntry`）、`scripts/lib/gates.mjs`（`STEPS`，本次不改）。
- 上游既有段与规则：`check-repo.mjs` 的 18 段、`check-git.mjs`、`scripts/oxlint-plugin-dsh/index.mjs` 的 11 条规则、`.oxlintrc.json` 的启用面。
- 上游文档真源：`docs/门禁规范.md` §1（归属表）、`docs/规范维护.md` §1.4 / §2.2 / §2.3 / §2.4（口径与修订规则）。
- 上游引擎：Node 内置模块（`node:fs` / `node:path` / `node:child_process`，全部经 `scripts/lib/repo.mjs` 间接使用）；oxlint 的 ESLint 兼容插件 API。
- **不得引入的依赖**：任何新的运行时依赖、任何 Markdown 解析库（解析靠行级正则，与既有 `check-standards.mjs` / `check-repo.mjs` 同法）、任何测试替身框架。

### Revalidation Triggers

- 判据类型首句的形态变化（例如增加第三类判据、改成两段式写法）。
- `门禁规范.md` §1 表格列序或列名变化（元断言按列位解析）。
- 段注册机制变化（`SEGMENTS` 由字面量改为清单文件）。
- 35 条从人工判定改判真实类型时（届时补判定器、删立据核查、翻负例复验，并把 S3 的判定面从「首句存在」扩到「类型与载体等集」）。
- 降级点登记表列变化（`degrade` 段按列位解析）。
- 条款块固定前缀（`## R-` / `**条款**：` / `**判定方式**：` / `**负例复验**：` / `**立据核查**：`）的任何改动。

## Architecture

### Existing Architecture Analysis

- **两环耦合**：条款（`docs/standards/**`）与门禁（`oxlint` 规则、`tsc`、`check-*.mjs`、`vitest`）之间只有一条耦合通道——条款编号 ↔ 门禁落点，由 `门禁规范.md` §1 归属表登记。
- **段体系的既定形态**：`check-repo.mjs` 的段是无参函数，向模块级 `entries` 追加 `{ clause, file, message, line }`，收口只有一处 `report()`；CLI 按段名可选跑。新增判据一律照此，不开新输出通道。
- **元断言的既定形态**：`check-standards.mjs` 单文件、单次 `report()`，靠 `readText` + 行级正则解析文档。它当前只判结构（索引、前缀、序号、区间），不判内容。
- **取面纪律**：全仓扫描必须走 `trackableFiles()`（基于 `git ls-files`），不得走 `walk()`（跳点开头项、放行 gitignore 外的噪声）。git 不可用时 `listTrackableFiles` 抛错，不得降级为返空。
- **技术债与本次的关系**：`check-standards.mjs` 的 `add` 缺 `clause` 形参，是 `R-1-CM-RS-1` 空真的直接原因；`faces` 段对工厂装配式路由无判别力、`dsh(loopback-first)` 不存在，已登记在 `docs/todo/20261113-路由面门禁落差.md`。三者都在本次修掉，不新增欠账。

### Architecture Pattern & Boundary Map

选定模式：**「条款自述类型 + 注册表等集」**（同一事实只存一处，机器核对注册面与实现面）。

```mermaid
graph TB
  Clause[docs standards 条款] --> Judge[判定方式首句 机械或人工]
  Judge --> Owner[门禁规范 归属表行]
  Judge --> Manual[核对步骤与期望值]
  Owner --> Segment[check repo 段]
  Owner --> Rule[oxlint 本地规则]
  Owner --> Compiler[tsc 与 typecheck]
  Owner --> Spec[各包 spec 与 vitest]
  Segment --> Line[报告行 文件 条款编号 消息]
  Rule --> Line
  Compiler --> Line
  Spec --> Line
  Meta[check standards 元断言] --> Clause
  Meta --> Owner
  Registry[规则集承载 三表 与 降级点登记] --> Meta
```

**Architecture Integration**：

- **选定模式**：条款自述类型（决策 D1）+ 注册表等集（决策 D3 / D5）。泛化的依据是 `R-1-CM-RS-2` 已经证明「登记表 ⇄ 实现面等集」在本仓可机械判定（三张规则表 ⇄ `.oxlintrc.json`），把同一形状复用到「机械条款 ⇄ 归属行」与「降级点 ⇄ spec」上，不发明第二套机制。
- **领域/功能边界**：`check-standards.mjs` 判「规范与登记的一致性」（读文档、读配置、读规则源码），`check-repo.mjs` 判「代码形态」（读源码与测试），`oxlint` 判「单文件语法级结构」，`tsc` 判「类型面」，`vitest` 判「运行时行为」。一条条款由哪一个判，写在归属表，不在代码里分支。
- **保留的既有模式**：段函数 + 模块级 `entries` + 单点 `report()`；规则插件单文件 + `messages` 带条款编号；`trackableFiles` 取面；解析零行即报错。
- **新组件的理由**：`scripts/lib/clauses.mjs` 是因为 S3 / S4 / S5 三条判据需要同一份条款模型（含围栏跳过、块边界、三处固定前缀），且在 `check-standards.mjs` 内容易变成三段重复的行扫描；其余新能力都落在既有文件的既有扩展点上（`SEGMENTS`、`rules`、配置启用面）。
- **Steering 符合度**：一条 spec 装全套（`AGENTS.md` 规则面单独立项）；一次提交一个族（brief 约束）；不新增门禁步骤（需求 9.1）；报告行形态统一（`门禁规范.md` §2）。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 判定器运行时 | Node（仓根 `.nvmrc`）+ `.mjs` | `scripts/check-*.mjs`、`scripts/lib/*.mjs` | 不引入新依赖；解析用行级正则 |
| 静态规则 | oxlint + 本地插件 `dsh`（ESLint 兼容 API） | 10 条新规则的宿主 | 消息形态 `dsh(<规则名>): <消息>（<条款编号>）` |
| 类型判定 | `tsc`（根 base 固定开关） | `ROUTE-4` 满键映射、`VIEW-2` props 面 | 不新增编译开关 |
| 运行判定 | vitest（各包 `tests/**/*.spec.ts`） | `DEGRADE` 三族行为判据 | 不改测试框架、不加 setup |
| 文档面 | Markdown（`docs/standards/**`、`docs/*.md`） | 条款文案、归属表、登记表 | 均为手工编辑，无生成器 |

### 判据分配（族 → 载体）

17 个在范围族按波次分组。族内逐条载体由清点表给出；下表是本次要动的载体面，未列的载体表示本次只复核、不改。

| 族 | 条数 | 波次 | 既定载体 | 本次动作 |
| --- | --- | --- | --- | --- |
| `R-1-CM-RS-` | 4 + 新增 1 = 5 | 1 | `check-standards.mjs` 元断言 | 从零建（S3 / S4 / S5 / S6）；新增 `RS-5` 条款承载类型全覆盖 |
| `R-1-CM-TYPE-` | 9 | 2 | `tsc` + `dsh(no-any)` / `dsh(no-as-never)` / `dsh(no-default-export)` + `imports` 段 | 复核 |
| `R-1-CM-GIT-` | 2 | 2 | `check-git.mjs` | 复核 |
| `R-1-HS-CFG-` | 6 | 2 | `config` 段 | 复核 |
| `R-1-CM-RT-` | 15 | 3 | `package-json` / `config` / `root` / `scripts` / `halves` 段 | 补 `RT-2` 的 `exports` 分支；逐条清点余下 |
| `R-1-CM-NAME-` | 7 | 3 | 5 条命名规则 + `halves` / `barrel` / `faces` 段 | 补 `NAME-5` 的 `faces` 分支 |
| `R-1-CM-DOC-` | 8 | 3 | `dsh(no-change-history)` / `dsh(no-plan-coordinate)` + `docs` / `limits` / `coordinates` 段 | 补 `DOC-3/4/6/7` |
| `R-1-CM-TEST-` | 8 | 3 | `tests` 段 + 各包 `vitest` | 补 `TEST-2/3/4/5/6` |
| `R-1-HS-LIFE-` | 6 | 3 | `no-console`（`LIFE-6`）+ 4 条新 `dsh` 规则 + `packages` 段 | 六条判定方式全部重写；`LIFE-1`～`LIFE-4` 落 4 条新规则，`LIFE-5` 落 `packages` 段的包级判据 |
| `R-1-CL-SLOT-` | 7 | 3 | `slots` 段 + `vitest` | 补 `SLOT-2/3/7` |
| `R-1-CL-I18N-` | 6 | 3 | `locales` / `styles` 段 + `dsh(no-inline-style)` + `dsh(no-hardcoded-text)` | 补 `I18N-2/3`（`I18N-3` 需新增 `no-hardcoded-text`） |
| `R-2-CM-PKG-` | 8 | 3 | `packages` / `halves` / `faces` / `limits` 段 | 补 `PKG-4/5/7` |
| `R-2-CM-SHARE-` | 4 | 3 | `shared` 段 | 补 `SHARE-1/2/4` |
| `R-2-CM-DEP-` | 3 | 3 | `deps` / `shared` 段 + 人工核验 | `DEP-1/2` 复核；`DEP-3` 标人工 |
| `R-1-HS-ROUTE-` | 7 | 4 | 无 | `routes` 段 + `dsh(route-factory)` + `dsh(route-effect)` + `dsh(loopback-first)`；`ROUTE-1`～`ROUTE-6` 的判定方式同批重写 |
| `R-1-CL-VIEW-` | 4 | 4 | 无 | `views` 段 + `dsh(component-file-case)` + `dsh(no-react-fc)` |
| `R-2-CM-DEGRADE-` | 3 | 4 | 各包 `*.spec.ts` | `degrade` 段 + 降级点登记节 + spec 标记 |

**无载体条款的消解路径**（归属表未点名载体的条款按这条路径处理；`ROUTE-1`～`ROUTE-6` 与 `LIFE-1`～`LIFE-6` 已获授权，改走「重写判定方式」而不是这条路径）：只有两个去处——按判据形态在既有段或规则里补分支，或按 `规范维护.md` §2.2 改写为人工判据并给出核对步骤与期望值。**框架层条款不得走后者**（§2.2 明文禁止），只能补成静态可判形态。消解结果写进清点表的「缺口」列，不留待办。

## File Structure Plan

### Directory Structure

```
scripts/
├── check-repo.mjs              # 段体系：新增 routes / views / degrade / artifacts，补 6 段判据
├── check-standards.mjs          # 元断言：扩到 6 组判据（S1–S6），add 增 clause 形参
├── check-all.mjs               # 不改（9 项编排）
├── check-git.mjs               # 不改（GIT 族载体，仅复核）
├── oxlint-plugin-dsh/
│   └── index.mjs               # 本地规则库：11 → 21 条
└── lib/
    ├── repo.mjs                # 不改
    ├── report.mjs              # 不改
    ├── gates.mjs               # 不改
    ├── src-scan.mjs            # 不改（已被 halves / faces 复用）
    └── clauses.mjs             # 新增：条款与三张登记表的解析模型

docs/
├── 门禁规范.md                  # §1 归属表状态与载体、§2 负例要求
├── 规范维护.md                  # §1.4 判据类型口径、§2.2 首句准入
├── standards/
│   ├── README.md               # 改：`R-1-CM-RS-` 区间登记同步到 –5
│   ├── 1-common-规则集承载.md    # 三张规则表 + 静音账（降级点登记在下一份文件）
│   ├── 2-common-能力降级.md      # 新增「降级点登记」节 + 3 条文案
│   └── <其余 16 份主题文件>      # 143 条首句 + 108 条三处文案（负例复验 / 立据核查）

.oxlintrc.json                   # 启用 10 条新规则
.kiro/specs/20261129-standards-enforcement/
└── inventory.md                  # 新增：143 行清点表（六列，含差异列）
```

### Modified Files

- `scripts/check-standards.mjs` — `add(clause, file, message, line)` 签名；六组判据 S1–S6；解析零行即报错。
- `scripts/check-repo.mjs` — `SEGMENTS` 加 `routes` / `views` / `degrade` / `artifacts`；`package-json` / `tests` / `docs` / `slots` / `faces` / `packages` / `locales` / `shared` 八段补缺口判据。
- `scripts/oxlint-plugin-dsh/index.mjs` — 加 `route-factory`、`route-effect`、`loopback-first`、`effect-for-resources`、`no-wrapped-on`、`reentrant-apply`、`optional-service`、`component-file-case`、`no-react-fc`、`no-hardcoded-text`；一条规则只承载一条条款。
- `.oxlintrc.json` — 上述 10 条规则置 `error`。
- `docs/门禁规范.md` — §1 在范围 17 行状态列与承载载体列；§2 负例要求与 §1.4 对齐。
- `docs/规范维护.md` — §1.4 判据类型口径（机械判据不得有立据核查）；§2.2 首句二择一。
- `docs/standards/1-common-规则集承载.md` — 本地插件表 10 → 21 条（补 `no-inline-style` 与 10 条新规则）；静音账补 `ignorePatterns` 五项逐项；判定器状态说明改为已落地。
- `docs/standards/2-common-能力降级.md` — 新增「降级点登记」节；三条文案按判据类型改写。
- 其余 16 份主题文件 — 143 条的 `**判定方式**` 首句、107 条的 `**负例复验**` 状态词与收敛、范围内 13 处 `**立据核查**` 删除；`ROUTE-1`～`-6` 与 `LIFE-1`～`-6` 的判定方式按需求 7.6 / 7.7 重写，`ROUTE` / `VIEW` 的载体名按 D7 修正。
- 两份 client 主题文件 — 35 条的首句（暂判人工）与 `未复核——人工注入` 行首；其余不动。
- `docs/todo/20261113-路由面门禁落差.md`、`docs/todo/20261026-规范落地差距.md` — 条目末尾追加结论（不删除条目）。

## System Flows

```mermaid
graph LR
  Inject[注入一处违规] --> Run[跑单项门禁]
  Run --> Report{是否报出该条款编号}
  Report -->|否| Fix[修判据或收窄条款]
  Fix --> Inject
  Report -->|是| Revert[git checkout 恢复]
  Revert --> Zero[复跑确认零命中]
  Zero --> Backfill[回填负例复验]
```

**流程决策**：注入对象是**真实仓库里的临时改动**（不建 fixture）。判「报出」的判据有两条：编号出现在输出里、退出码为 1；两条都要满足。恢复用 `git checkout -- <路径>`，不用 stash（stash 会把同批其它族的在途改动卷进去）。回填只抄消息段，不抄工具行首前缀与位置列。

```mermaid
graph TB
  Meta[check standards] -->|解析| Std[docs standards 条款]
  Meta -->|解析| Own[门禁规范 归属表]
  Meta -->|解析| Reg[规则集承载 三表]
  Meta -->|读取| Cfg[oxlintrc 启用面]
  Meta -->|S5 前缀匹配| Cover{机械条款是否有归属行}
  Cover -->|否| E1[报 R-1-CM-RS-1]
  Meta -->|S6 等集| RegCmp{登记面是否等于启用面}
  RegCmp -->|否| E2[报 R-1-CM-RS-2 或 RS-3]
```

**流程决策**：元断言先做结构判定（S1 / S2，现已存在），再做内容判定（S3–S6）；每一组独立跑完再收口，不短路——短路会让一次提交只暴露一个错。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1, 1.2, 1.3, 1.4 | 逐条清点判据类型与缺口，产物留 spec 内 | C8 清点表 | 六列（含差异列） | 波次 1 |
| 2.1, 2.2, 2.3, 2.4 | 判据类型首句二择一，143 条全覆盖，缺失或非法即报 | C6 条款文案、C2 元断言 S3、`RS-5` 条款 | `ClauseRecord.type` | 判据链流程 |
| 3.1, 3.2, 3.3, 3.4, 3.5 | 负例复验翻为已复核形态并按类型收敛；35 条留人工注入形态 | C6 条款文案、复核流程 | `negativeStatus` | 复核流程 |
| 4.1, 4.2, 4.3, 4.4 | 机械判据不得有立据核查，只留 `DEP-3` 一处 | C2 元断言 S4、C6 条款文案 | `hasEvidence` | 判据链流程 |
| 5.1, 5.2, 5.3, 5.4 | 已落地族逐条复核并恢复原状 | 复核流程、C6 条款文案 | 无（过程） | 复核流程 |
| 6.1, 6.2, 6.3, 6.4 | 点名的缺口补齐到可执行，判据集合自检 | C3 段判据、C8 清点表 | 段函数接口 | 波次 3 |
| 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7 | 三族从零建判据并验判别力，`ROUTE` 与 `LIFE` 两族判定方式重写 | C3 `routes`/`views`/`degrade`/`packages`、C4 10 条规则、C5 启用面 | 规则 `messageId`、段判据 | 波次 4 + 复核流程 |
| 8.1, 8.2, 8.3, 8.4, 8.5 | 维护层与门禁层同口径、登记面与实现面等集 | C7 登记层、C2 元断言 S5/S6 | `OwnershipRow` / `RuleRegistryRow` | 判据链流程 |
| 9.1, 9.2, 9.3, 9.4 | 收口可核对：9 项、范围外只改首句与状态词、无残留、欠账关闭 | 全组件、`gates.mjs`（不改） | 无 | 波次 5 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 `scripts/lib/clauses.mjs` | 判定器基础设施 | 条款与三张登记表的解析模型 | 1, 2, 4, 8 | `repo.mjs`（P0）、`report.mjs`（P1） | Service |
| C2 `scripts/check-standards.mjs` | 元断言门禁 | 判据链的结构与内容判定 | 2, 4, 8 | C1（P0）、`门禁规范.md`（P0） | Service |
| C3 `scripts/check-repo.mjs` | 静态扫描门禁 | 代码形态判定，新增四段 | 6, 7 | C1（P1）、`src-scan.mjs`（P1） | Service |
| C4 `scripts/oxlint-plugin-dsh/index.mjs` | 静态规则插件 | 单文件语法级判据，新增 10 条 | 7 | oxlint 插件 API（P0） | Service |
| C5 `.oxlintrc.json` | 配置面 | 启用面与登记面等集的一端 | 7, 8 | C4（P0） | State |
| C6 `docs/standards/**` 17 份 | 条款面 | 143 条首句与 107 条三处文案 | 2, 3, 4, 5, 6, 7 | C7 口径（P1） | — |
| C7 `docs/门禁规范.md` / `docs/规范维护.md` / 规则集承载 | 维护层 | 口径与登记面 | 8 | C2（P1）、C5（P1） | — |
| C8 `inventory.md` | spec 产物 | 143 条清点与差异登记 | 1 | C6（P0） | — |

### 判定器基础设施

#### C1 `scripts/lib/clauses.mjs`

| 字段 | 细节 |
| --- | --- |
| Intent | 把条款文件与三张登记表解析成可判的记录，供 S3–S6 共用 |
| Requirements | 1.1, 2.1, 2.2, 4.1, 8.4, 8.5 |

**Responsibilities & Constraints**

- 只做解析，不做判定、不输出报告行、不 exit——判定留在 C2。
- 条款块边界：`## R-` 标题行起，到下一个二级标题（`## `）或文件末；非条款的二级标题同样断块，否则其后节里的 `**立据核查**` 会被归入上一条条款（任务 1.2 实现与评审确认，就地更正原口径）。块内跳过围栏代码块（``` 起止）后再找固定前缀行。
- 解析失败必须能表达「零结果」与「解析异常」两种：调用方据此报错，不得把零结果当通过。

**Dependencies**

- 入向：`repo.mjs` — `REPO_ROOT` / `readText` / `trackableFiles`（P0）
- 出向：无（纯函数模块，不 import `report.mjs`）
- 外部：无

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```ts
type JudgeType = '机械' | '人工'
type NegativeStatus = '已复核' | '未复核' | '缺失'

interface ClauseRecord {
  id: string // R-1-CM-TYPE-1
  file: string // docs/standards/1-common-类型与依赖.md（仓库根相对）
  line: number // 标题行号
  type: JudgeType | null // null = 首句缺失（范围外旧态）
  hasJudgeLine: boolean // **判定方式** 行是否存在
  hasEvidence: boolean // 块内是否有 **立据核查**
  negativeStatus: NegativeStatus
}

interface OwnershipRow {
  prefix: string // R-1-CM-RT-
  carriers: string // 承载载体列原文
  commands: string // 判定命令列原文
  status: string // 状态列原文
}

interface RuleRegistryRow {
  group: 'builtin' | 'thirdParty' | 'local'
  rule: string // no-any / dsh/no-any 归一为 no-any + group
  state: 'off' | 'warn' | 'error'
  clause: string | null // 对应条款编号；— 记为 null
}

interface DegradeRow {
  key: string // <pkg>-<capability>，kebab-case
  source: 'ctx-get' | 'other'
  code: string // 仓库根相对的代码位置，可含 :<行>
  spec: string // 仓库根相对的 spec 路径
}

function readClauses(): ClauseRecord[]
function readOwnership(): OwnershipRow[]
function readRuleRegistry(): RuleRegistryRow[]
function readIgnorePatterns(): string[] // 静音账里 ignorePatterns 的逐项
function readDegradeRegistry(): DegradeRow[]
```

- 前置条件：调用前 `REPO_ROOT` 是仓库根（沿用 `check-*.mjs` 的启动约定）。
- 后置条件：每条返回记录的 `file` 都是仓库根相对路径；行号从 1 起。
- 不变量：`readClauses()` 覆盖 `docs/standards/` 下全部 `[12]-*.md`；缺任何一条即为解析异常，由调用方报错。

**Implementation Notes**

- 集成：`check-standards.mjs` 与 `check-repo.mjs` 的 `degrade` 段共同 import；不新增第三方依赖。
- 校验：解析器自身不报错，返回空数组即视为调用方要报的异常信号。
- 风险：Markdown 表格列序变化会静默解析错位；用「解析到 0 行即报错」兜，并在 `Revalidation Triggers` 登记。

### 元断言门禁

#### C2 `scripts/check-standards.mjs`

| 字段 | 细节 |
| --- | --- |
| Intent | 判「规范与登记的一致性」：条款类型合法、机械条款有归属行、登记面等于实现面 |
| Requirements | 2.2, 4.2, 8.4, 8.5 |

**Responsibilities & Constraints**

- 六组判据，各自跑完、互不短路，共用一次 `report('check:standards', entries, detail)`。
- `add(clause, file, message, line)` 与 `check-repo.mjs` 同签名；`clause` 省略时报告行落 `-`。
- 任一组解析到零行，必须以该组自己的判据编号报错——这是本 spec 对「空真」的唯一防线。

**Dependencies**

- 入向：C1（P0）、`docs/门禁规范.md`（P0）、`docs/standards/1-common-规则集承载.md`（P0）、`.oxlintrc.json`（P0）
- 出向：无
- 外部：无

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

| 判据 | 判什么 | 报出编号 | 违规时的行 |
| --- | --- | --- | --- |
| S1 | 索引 §1 每行能定位到文件、文件头前缀一致、反向等集 | `-` | 索引文件或主题文件 |
| S2 | 条款标题前缀一致、序号连续、区间首末一致 | `-` | 主题文件或索引文件 |
| S3 | 每条条款的 `**判定方式**` 首句必须为 `机械判定。` 或 `人工判定。`；缺失与非法同罪，143 条无例外 | 违规条款编号，消息尾带 `（R-1-CM-RS-5）` | 该条款 `**判定方式**` 行 |
| S4 | 已标机械的条款块内不得出现 `**立据核查**` | 违规条款编号，消息尾带 `（R-1-CM-RS-5）` | 该条款 `**立据核查**` 行 |
| S5 | 已标机械的条款必须在归属表命中一行；本地规则 `messages` 必须带条款编号且该编号存在 | `R-1-CM-RS-1`（无归属行）/ `R-1-CM-RS-4`（编号无效） | 条款文件:标题行 / 规则源码行 |
| S6 | 三张规则表 ⇄ `.oxlintrc.json` 启用面等集且状态一致；`off`/`warn` 在静音账有登记；`ignorePatterns` 逐项在静音账出现 | `R-1-CM-RS-2`（等集）/ `R-1-CM-RS-3`（静音） | 规则集承载文件或 `.oxlintrc.json` |

- 前置条件：`门禁规范.md` §1 表格与 `规则集承载.md` 三表存在且带表头。
- 后置条件：`entries` 非空时退出码 1；空时输出一行摘要。
- 不变量：S3 对全部 143 条无条件生效（决策 D2；142 条存量 + 新增 `R-1-CM-RS-5`）；S4 / S5 对已标机械的条款生效。
- **承载条款编号放消息尾**：S3 / S4 违规的是「某条款自己没把类型声明对」，所以 `clause` 位放该条款编号，断言自身的承载条款 `R-1-CM-RS-5` 放在消息尾。否则 `RS-5` 这个编号永不出现，会重演 `RS-1` 的空真。

**Implementation Notes**

- 集成：与既有 S1 / S2 共用 `readText`；不得引入 Markdown 解析库。
- 校验：S5 的前缀匹配是 `clause.id.startsWith(row.prefix)`，不是族名相等——`R-1-CM-NAME-` 与 `R-1-CM-NAME-1` 靠前缀对齐。
- 风险：`RS-1` 的判据依赖归属表表格形态；表头缺失时报错而非跳过。
- 旧口径词视为「未加首句」：全仓 17 条条款的 `**判定方式**` 首段仍是 `人工核验`（旧口径），按逐字判别式会在波次 1 的中间态恒红；S3 把这组旧词（`机械核验` / `人工核验`）归入「未加首句」桶，最终由 6.1 的覆盖半边兜底。这是「豁免旧形态」而非放宽判别式：`机械算吧。` 之类非法形态仍报（任务 1.3 实现与评审确认）。

### 静态扫描门禁

#### C3 `scripts/check-repo.mjs`

| 字段 | 细节 |
| --- | --- |
| Intent | 判代码形态：新增 `routes` / `views` / `degrade` / `artifacts` 四段，补八段缺口 |
| Requirements | 6.1, 6.2, 6.4, 7.1, 7.2, 7.3, 7.4 |

**Responsibilities & Constraints**

- 段落表 `SEGMENTS` 由 18 项变为 22 项；每段仍是无参函数，只 `add`。
- 新段的取面：`routes` / `views` 用 `trackableFiles` 扫 `packages/*/src/**`；`degrade` 扫 `packages/*/src/**`、`packages/*/tests/**` 与 `2-common-能力降级.md` 的登记表；`artifacts` 读各包 `tsdown.config.ts` / `tsconfig*.json` 的 `outDir` 与 `git ls-files 'packages/*/lib/*'`。
- 判据集合自检（需求 6.3）：每条新判据落地前，把条款正文所述形态逐一映射到判据分支，映射缺口当场消解——补分支，或按 §2.3 把正文收窄到可判形态；不得登记待办。

**Dependencies**

- 入向：`lib/repo.mjs`（P0）、`lib/src-scan.mjs`（P1）、C1（P1，`degrade` 段读登记表）
- 出向：无
- 外部：`git` 可执行文件（经 `repo.mjs`，P0）

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

| 段 | 状态 | 判据 | 承载条款 |
| --- | --- | --- | --- |
| `routes` | 新增 | handler 内路径字面量；错误信封形状与状态映射的 `??` 兜底；手写流读取与手写响应；未转信封的抛出点 | ROUTE-2 / 4 / 5 / 7 |
| `views` | 新增 | 组件文件内请求构造与宿主全局访问；每文件对外组件数不等于 1 | VIEW-3 / 4 |
| `degrade` | 新增 | `ctx.get` 调用点必须有登记行；每登记行必须有带 `// degrade: <key>` 注释的 spec；`ctx-get` 行必须有对应调用点 | DEGRADE-3（机械判据）；DEGRADE-1 / 2 由各包测试覆盖，判人工 |
| `package-json` | 补 | RT-2 的 `exports`「多出键即违规」分支 | RT-2 |
| `tests` | 补 | 用例文件后缀、`tests/stubs/` 命名、禁 `.skip`/`.only`/`test.todo`、用例标题形态、隔离面 | TEST-2 / 3 / 4 / 5 / 6 |
| `docs` | 补 | 模块首部 JSDoc、导出符号 TSDoc、注释内仓内路径存在性、`TODO` 归属短名 | DOC-3 / 4 / 6 / 7 |
| `slots` | 补 | 同槽只注册一次并汇合于 `src/client/index.ts`、注册模块顶层无副作用、特性目录三类文件 | SLOT-2 / 3 / 7 |
| `faces` | 补 | NAME-5 的 `faces` 分支、PKG-7 动作面一动作一文件（含 `routes`） | NAME-5 / PKG-7 |
| `packages` | 补 | PKG-4 两处文档同批、PKG-5 纯 client 包最小形态；`export const inject` 存在且每项在包内以 `ctx.<name>` / `ctx.get('<name>')` / `ctx.inject(['<name>'])` 出现 | PKG-4 / 5、LIFE-5 |
| `locales` | 补 | `zh` 为 key 集真源、`en` 与其等集；组件内文案经注入的 `t()` | I18N-2 / 3 |
| `shared` | 补 | 跨包重复逻辑收进共享包、逐字镜像例外登记、新增导出同批使用方清单与 spec | SHARE-1 / 2 / 4 |
| `artifacts` | 新增 | `tsdown` / `tsc` 的 `outDir` 非包内 `lib/` 的产物目录集合为空；`git ls-files 'packages/*/lib/*'` 无输出 | RT-12 |

- **对外组件的判据定义**（`views` 段）：`packages/*/src/client/**/*.tsx` 内带 `export` 的函数声明或箭头函数常量，名字为 PascalCase 且函数体含 JSX 元素，计一个对外组件；`export` 的非组件符号（常量、类型、hook）不计。
- 前置条件：从仓库根启动（`REPO_ROOT = process.cwd()`）。
- 后置条件：每段只向 `entries` 追加；收口仍由 `report('check:repo', …)` 一处完成。
- 不变量：报告的 `clause` 必填；`file` / `line` 可缺。

**Implementation Notes**

- 集成：新段只加 `SEGMENTS` 字面量的一行，不改 CLI 解析与收口逻辑。
- 校验：`degrade` 段读登记表时，解析零行按 `R-2-CM-DEGRADE-2` 报错。
- 风险：`routes` / `views` 首跑可能出现存量违规，处置见「Error Handling」与风险 2。

### 本地规则插件

#### C4 `scripts/oxlint-plugin-dsh/index.mjs`

| 字段 | 细节 |
| --- | --- |
| Intent | 单文件语法级判据，新增 10 条规则承载 11 条条款 |
| Requirements | 7.1, 7.2 |

**Responsibilities & Constraints**

- 规则只做语法级判定；跨文件判据留给 `check-*.mjs`。
- 每条规则的消息以「（条款编号）」收尾；一条规则可带多个 `messageId`，分别对应不同条款。
- **一条规则只承载一条条款**：`RS-1` 要求「每条机械条款由一条具体规则承载」，两条条款共用一个规则名会让报告行看不出违反哪条。`ROUTE-1` 与 `ROUTE-6` 因此拆成 `route-factory` 与 `route-effect` 两条规则，不用双 `messageId` 跨条款。
- `route-factory` / `route-effect` 与 `effect-for-resources` 的判据面分界：前两条只判 `packages/*/src/routes/**`，后者判其余 `packages/*/src/**`；同一节点不重复报。

**Dependencies**

- 入向：无
- 出向：无
- 外部：oxlint 的 ESLint 兼容规则 API（P0）

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

| 规则 | `messageId` | 判据 | 条款 |
| --- | --- | --- | --- |
| `route-factory` | `ctxInFactory` | `routes/**` 的工厂函数体内出现 `ctx` 标识符引用（含 `ctx.webServer.register`），或模块顶层出现调用/注册副作用 | ROUTE-1 |
| `route-effect` | `notInEffect` | `routes/**` 内的 `ctx.webServer.register` 不在 `ctx.effect(` 回调内 | ROUTE-6 |
| `route-effect` | `noDisposer` | `ctx.effect` 回调未返回 disposer 函数 | ROUTE-6 |
| `loopback-first` | `notFirst` | 同一 handler 内 `readJsonBody` / header 或 body 读取出现在 `isLoopbackRequest` 之前 | ROUTE-3 |
| `effect-for-resources` | `noDisposer` | `routes/**` 以外的 `ctx.effect` 回调未返回 disposer | LIFE-1 |
| `component-file-case` | `fileName` | `.tsx` 文件名非 kebab-case | VIEW-1 |
| `component-file-case` | `exportName` | 导出的组件名非 PascalCase，或与文件名不同义 | VIEW-1 |
| `no-react-fc` | `reactFc` | 组件声明用 `React.FC` / `FC<…>` | VIEW-2 |
| `no-hardcoded-text` | `hardcodedText` | 组件与 client 模块内面向用户的中英文文案字面量（含拼接残片与占位值）；测试 fixture 字符串不判 | I18N-3 |
| `effect-for-resources` | `outsideEffect` | `setInterval` / `setTimeout` / `addEventListener` / `ctx.webServer.register` 写在模块顶层语句、或直接写在 `apply` 函数体内（中间不跨函数边界）且不在 `ctx.effect` 回调内；经辅助函数间接调用的定时器判不到（是否泄漏取决于谁在何处调用，语法层答不了） | LIFE-1 |
| `effect-for-resources` | `noReturn` | `ctx.effect` 的首个实参是块体函数（生成器除外）且本层没有任何带值的 `return`；只判有无带值 `return`，不校验返回值是否为 disposer（`return 1` 同样不报） | LIFE-1 |
| `no-wrapped-on` | `wrappedOn` | `ctx.on(` 调用出现在 `ctx.effect(` 回调的词法体内 | LIFE-2 |
| `reentrant-apply` | `moduleCollectionWrite` | `apply` 函数体内对模块级集合（数组 / `Map` / `Set` / 对象字面量）的写：`push(` / `add(` / `set(` / `delete(` / 索引赋值。两处边界：① 漏判侧——对模块级 `let` 的**重绑**（`routes = [...routes, r]` 这类纯标识符赋值）判不到，判据只认对集合的成员写；② 误报侧——幂等缓存写（`if (cache.has(k)) return; cache.set(k, v)`）同样会被报，判据不猜幂等语义 | LIFE-3 |
| `optional-service` | `inInject` | `ctx.get('<name>')` 的 name 出现在同文件 `export const inject` 数组里 | LIFE-4 |
| `optional-service` | `unsafeDeref` | `ctx.get(...)` 的结果直接成员访问（`.x` 而非 `?.x`），且中间没有收窄成含 `undefined` 的类型断言 | LIFE-4 |

- 前置条件：规则经 `.oxlintrc.json` 的 `jsPlugins` 装载。
- 后置条件：命中即 `context.report`，消息含条款编号。
- 不变量：规则的判定只看当前文件 AST，不做跨文件推断。

**Implementation Notes**

- 集成：新规则在插件 `rules` 对象追加；`.oxlintrc.json` 同批启用，否则 `check-standards` 的 S6 会报「登记而未启用」。
- 校验：`component-file-case` 的「同义」判为 `PascalCase(kebab-basename) === exportName`；不做模糊匹配。
- 风险：`loopback-first` 依赖既定的共享助手名；`isLoopbackRequest` 改名即失效，随 `Revalidation Triggers` 复核。
- 风险：`route-factory` 的「触达 `ctx`」按工厂函数体内任意 `ctx` 标识符引用计，含定义在工厂体内的嵌套 handler。判据成立的前提是「工厂只声明依赖面」——该前提成立时，合法 handler 拿不到 `ctx`；若出现合法用法，按判据集合自检处理（补例外或收窄条款正文），不加白名单。

### 配置面

#### C5 `.oxlintrc.json`

| 字段 | 细节 |
| --- | --- |
| Intent | 启用面：10 条新规则置 `error` |
| Requirements | 7.1, 7.2, 8.4 |

**Responsibilities & Constraints**

- 只加 9 个键，不改既有 9 条与 `ignorePatterns`（静音账已登记五项）。
- 启用面与 `规则集承载.md` 本地表必须同批同步，否则 S6 报错。

**Contracts**：State [x]

**State Management**

- 状态模型：`rules` 为 `规则名 → 'off' | 'warn' | 'error'` 的映射；`jsPlugins` 指向插件文件。
- 持久化与一致性：与登记表双向等集，由 S6 守。
- 并发策略：无。

### 条款面与维护层

#### C6 `docs/standards/**` 17 份主题文件

| 字段 | 细节 |
| --- | --- |
| Intent | 143 条首句与 107 条的三处文案：首句、负例复验、立据核查 |
| Requirements | 2.1, 2.4, 3.1, 3.3, 3.4, 4.1, 4.3, 5.1, 6.1, 7.1, 7.2, 7.3 |

**Responsibilities & Constraints**

- 三处改动互不牵连：加首句只做行内前缀插入；负例复验只改行首状态词与内容；立据核查只整段删除（机械判据）。
- 判据类型以条款自身写法为准（需求 1.4）；框架层条款若被写成人工判定，按 `规范维护.md` §2.2 消解（改写为静态可判形态或按 §2.4 降为业务层），不在清点表里保留例外。
- 载体名与归属表不一致时按 D7 改条款正文，并在清点表「差异」列登记。
- `ROUTE-1`～`-6` 与 `LIFE-1`～`-6` 的判定方式按需求 7.6 / 7.7 重写：判据只覆盖能静态判的形态，条款正文同步收窄到同一集合（例如 `LIFE-2` 收窄为「不得直接把 `ctx.on(` 写在 `ctx.effect` 回调体内」——经函数间接包裹的写法判不到，正文不得声称能判）。收窄前后的差异逐条登记。

**Implementation Notes**

- 集成：无代码依赖。
- 校验：每族改完按「删除首句后逐字节等于原文」复核；差异列登记所有非首句改动。
- 风险：批量改写的漂移，靠逐族提交与差异列控制。

#### C7 维护层三份文档

| 字段 | 细节 |
| --- | --- |
| Intent | 口径与登记面：归属表状态与载体、负例要求、判据类型口径、三张规则表 |
| Requirements | 8.1, 8.2, 8.3, 8.4 |

**Responsibilities & Constraints**

- `门禁规范.md` §1 在范围 17 行的状态列以「已落地」开头（可带括注），承载载体列与判定命令列改为实际载体；`R-2-CL-CFG-` / `R-2-CL-DESIGN-` 两行保持原状。
- `门禁规范.md` §2 的负例要求补「注入对象为真实仓库里的临时改动」与「机械判据只写单行实证」，与 §1.4 同一口径，不留双写。
- `规范维护.md` §1.4 第 4 条补判据类型口径；§2.2 补首句二择一。
- `规则集承载.md` 本地表补 `no-inline-style` 与 10 条新规则（10 → 21 条），标题里的条数同批改；静音账补 `ignorePatterns` 五项逐项。

**Implementation Notes**

- 集成：S5 / S6 直接解析这些表格，列位即接口。
- 校验：改完跑 `pnpm check:standards`，S5 / S6 零命中。
- 风险：表格列位变动会破坏解析；改列须与判据同批改。

#### C8 `inventory.md`

| 字段 | 细节 |
| --- | --- |
| Intent | 143 行的清点表（在范围 108 行含新增条款、范围外 35 行）：判据类型、现有载体、缺口、波次，外加差异列 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 6.2 |

**Responsibilities & Constraints**

- 六列：条款编号 / 判据类型 / 现有载体 / 缺口 / 波次 / 差异。
- 「缺口」列为空即表示该条无缺口；非空必须在同一 spec 内补齐（需求 6.2），不留登记待办。
- 与归属表登记状态不一致时以清点结果为准，差异写进「差异」列并写原因（需求 1.3）。

**Implementation Notes**

- 集成：清点表是波次 1 的产物，其后每族落地时回填「缺口」列的实际处置。
- 校验：收口时「缺口」列必须全空。
- 风险：清点表与条款文案不同步——靠「族内三件同批」控制。

## Data Models

### Domain Model

- **条款（Clause）**：聚合根。身份是编号；属性是判据类型、负例复验状态、是否有立据核查；不变量是「已标记机械 ⇒ 必须有归属行」「已标记机械 ⇒ 不得有立据核查」。
- **归属行（OwnershipRow）**：值对象。身份是编号前缀；不变量是「一个前缀只出现一次」。
- **规则登记行（RuleRegistryRow）**：值对象。身份是 `(group, rule)`；不变量是「与 `.oxlintrc.json` 启用面双向等集」。
- **降级点（DegradeRow）**：实体。身份是能力键；不变量是「键全局唯一」「`ctx-get` 行必须有调用点」「每行必须有带标记的 spec」。
- **清点行（InventoryRow）**：值对象。身份是条款编号；不变量是「覆盖 143 条」（在范围 107 条 + 新增 1 条六列全填，范围外 35 条只填类型与载体）。
- **领域事件**：无（纯静态判定，无运行时状态迁移）。

### Logical Data Model

- 条款与归属行是多对一：多条条款共享一个前缀（族），一条归属行覆盖该族全部条款。
- 条款与规则是多对多：`NAME-7` 由两条规则承载，`ROUTE-1` / `ROUTE-6` 由一条规则的两个 `messageId` 承载。
- 降级点与 spec 是一对一：每个能力键一条 spec 标记；一个 spec 文件可含多条标记。
- 标识符：条款编号、编号前缀、能力键；均为字符串，形态见下节。

**物理形态**：以上全部落在 Markdown 表格与条款块里，无数据库、无序列化格式。解析即读文本。

### Data Contracts & Integration

- **条款块契约**：`## <编号> · <标题>` + `**条款**：` + `**判定方式**：<机械判定。|人工判定。><其余原文>`（143 条一律必填首句）+ `**负例复验**：<已复核——<日期>：<消息段>|未复核——<配方>>` + 可选 `**立据核查**：`。
- **报告行契约**：`<文件>[:<行>]: <条款编号>: <消息>`；消息不重复编号与文件名；`clauses.mjs` 产出的行号直接用作报告行号。
- **规则消息契约**：`dsh(<规则名>): <消息>（<条款编号>）`。
- **标记契约**：spec 文件内的注释行 `// degrade: <能力键>`，紧贴覆盖该降级点的用例之上；能力键形态 `<包短名>-<能力>`，kebab-case。标记不进用例标题——`TEST-5` 判的是标题描述的形态，后缀标记会扰动它。

## Error Handling

### Error Strategy

- **解析零结果即报错**：任何解析（归属表、规则表、登记表、条款块）得到 0 条，都按该判据自己的编号报错，不得 `return` 空集。这是对「空真」的正面防线。
- **快失败、不吞异常**：`clauses.mjs` 不 `try/catch` 吞错；让异常上抛到 `check-all.mjs`，记该步 exit 1。
- **不存在条件式放行**：全覆盖断言下没有「不判」分支，143 条都要求首句存在且合法；35 条暂判人工，仍受 S3 约束。`**立据核查**` 只对已标机械的条款报（S4），人工判据的立据核查是合法形态。

### Error Categories and Responses

- **结构错误**（表格缺列 / 表头缺失 / 条款块缺 `**判定方式**` 行）：报错并给文件与行号；不猜测修复。
- **一致错误**（机械条款无归属行 / 启用未登记 / 静音未登记 / 降级点无 spec）：报错并给两侧位置，便于对照。
- **形态错误**（首句非法 / 机械判据带立据核查 / 行形态不合契约）：报违规条款编号；不提示改法（改法是条款的职责）。
- **环境错误**（git 不可用）：`listTrackableFiles` 抛错，整段失败并退出码 1；不得降级为「零违规」。
- **复核流程错误**（注入后未恢复）：`git status --porcelain` 非空即中断后续步骤；收口时按需求 9.3 判失败。

### Monitoring

无运行时监控。可观测面是两类落盘：

- `pnpm check:all` 的 `logs/<name>.log`（9 份，头部两行、末行回填退出码）。
- 每条条款的「负例复验」行——判定力是否被实证，只在这里留痕。

## Testing Strategy

本 spec 不建判定器常驻测试（Non-Goals）。验证由五类可重放动作构成，全部落在真仓库上：

- **判据负例（108 次：在范围 107 + 新增 RS-5）**：逐条注入一处真实违规 → 跑相关单项门禁 → 断言编号与退出码 → `git checkout --` 恢复 → 复跑零命中。证据抄进该条「负例复验」。
- **元判据负例（4 类）**：把一条条款首句改成非法值（`大概算机械。`）→ S3 报该条款编号、消息尾带 `（R-1-CM-RS-5）`；删掉一条条款的首句 → S3 报该条款编号（这一条在收口波次落断言后跑一次）；给一条机械判据加 `**立据核查**` → S4 报该条款编号；删掉归属表某行 → S5 报 `R-1-CM-RS-1`。四类各恢复后复跑零命中。
- **登记面负例（3 类）**：在 `.oxlintrc.json` 启用一条未登记规则 → S6 报 `R-1-CM-RS-2`；把某规则改 `off` 不登记静音账 → S6 报 `R-1-CM-RS-3`；本地规则消息去掉条款编号 → S5 报 `R-1-CM-RS-4`。
- **LIFE 面负例（4 类）**：在 `ctx.effect` 回调外写 `setInterval` → `effect-for-resources` 报 `LIFE-1`；把 `ctx.on(` 挪进 `ctx.effect` 回调体 → `no-wrapped-on` 报 `LIFE-2`；在 `apply` 内对模块级数组 `push` → `reentrant-apply` 报 `LIFE-3`；把 `ctx.get('x')` 的 `x` 写进 `export const inject` → `optional-service` 报 `LIFE-4`。四类各恢复后复跑零命中。
- **降级面负例（3 类）**：新增一处 `ctx.get('x')` 不登记 → `degrade` 段报 `R-2-CM-DEGRADE-2`；登记行的 spec 去掉 `// degrade: <key>` 注释 → 同编号报；登记一行 `ctx-get` 但代码无调用点 → 报「登记已失效」。
- **收口五项**：`pnpm check:all` 9 项、退出码 0；`git diff --name-only` 不含 `2-client-配置页形态.md` / `2-client-设计稿.md`；`git status --porcelain` 为空；范围内 `未复核` 计数为 0；范围内负例复验的行首全部为 `已复核——`（`grep -c` 两态计数之差为零）。

性能与负载：噪。判定器全量跑一次在 `check:all` 既有耗时内，不新增步骤，不设性能目标。

## Migration Strategy

五个波次，波内按族串行、族内三件同批（条款文案 + 判定器 + 登记行）。中间态的可判性由「断言分两步落」保证：S3 先落「有首句则合法」半边，覆盖半边（首句缺失即报）在收口波次落——否则波次 1 还没给 143 条加完首句就会红。

| 波次 | 内容 | 落地后门禁状态 |
| --- | --- | --- |
| 1 元规则 | C1、C2（S3 合法性半边、S4 / S5 / S6）、`RS-5` 条款、C7 口径、C8 清点表、35 条首句与状态词 | 绿。S3 只判已带首句的条款；S4 / S5 的判据集合为空集（0 条已标记）；S6 落地即判，需同批把 `no-inline-style` 登记进本地表 |
| 2 已落地族 | TYPE 9 / GIT 2 / HS-CFG 6：复核 + 三处文案 | 绿。标记后 S5 开始生效，17 条各有归属行 |
| 3 部分落地族 | RT 15 / NAME 7 / DOC 8 / TEST 8 / LIFE 6 / SLOT 7 / I18N 6 / PKG 8 / SHARE 4 / DEP 3：补缺口 + 三处文案 | 每族落地即绿；族内不得只改条款不改判据 |
| 4 待落地族 | ROUTE 7 / VIEW 4 / DEGRADE 3：三段 + 5 规则 + 三处文案 | 新判据首跑若命中存量违规，按风险 2 处置 |
| 5 收口 | S3 覆盖半边、归属表状态列、三张规则表、`docs/todo/` 条目结论、`check:all` | 绿。9 项、范围外只改首句与状态词、工作区干净 |

**回滚触发条件**：某族落地后出现无法在不改行为的前提下消除的存量违规——该族停在波次内，按 spec 缺口上报，不带红提交。

## Supporting References

- `docs/门禁规范.md` §1 / §2 —— 归属表与行形态的唯一真源（本设计不复制表格，只引用）。
- `docs/规范维护.md` §1.4 / §2.2 / §2.3 / §2.4 —— 文案口径与修订规则。
- `research.md` —— 判定器段机制、`RS-1` 空真证据、可判性调研与七条设计决策的完整理由。
