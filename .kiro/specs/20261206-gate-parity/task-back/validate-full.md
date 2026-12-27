RC=1 ｜ 失败清单=check:repo：packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14（版本常量只允许从 src/version.ts 导出）——基线红点，非本 spec 引入；base 25cda692 同红

# 任务 15 全量验证证据（V1 / V2 / V3 共用）

> 用例：`FEATURE_GO`。本文件是本 spec 唯一一份特性级全量证据：`pnpm check:all` 只跑了一次，15.1 / 15.2 / 15.3 与逐任务评审读的都是这一份，不各跑一次。
> 首行给 `RC=` 与失败清单；末行为退出码。附录 A 是 `pnpm check:all` 的原始 stdout+stderr，未删改（唯一附加是每步前后的执行器打印）。

## 0 元信息与新鲜度

| 项 | 读数 |
| --- | --- |
| 证据产生前 HEAD | `60653580c31261cdc2f8eefd4761a7b85a96463a` |
| 证据产生后 HEAD | `60653580c31261cdc2f8eefd4761a7b85a96463a`（一致） |
| 命令 | `pnpm check:all`（`node scripts/check-all.mjs`；`STEPS` 9 项：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build） |
| RC | `1`（9 项中 8 项 `ok`，仅 `check:repo` FAIL） |
| 失败清单 | 1 处：`packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（基线红点，见 §2） |
| 证据产生后工作区 | 仅本期要写的证据/簿记文件（`task-back/validate-full.md`、`task-back/validate-15.md`、`tasks.md` 勾选）与 8 份既有未跟踪评审回执（`review-9.md` … `review-16.md`）；`packages/**`、`scripts/**`、`docs/standards/**` 零改动 |
| 全量运行次数 | **1 次**（本 spec 生命周期内） |

## 1 全量套件结果（15.2 要件一）

| 步骤 | 结果 | 原样输出行号（附录 A） |
| --- | --- | --- |
| lint / check:standards / check:gate / check:git / typecheck / test / build | 各 `ok` | L1137–L1145 汇总；分步头 L153（lint）、L166（standards）、L169、L172、L174、L195、L909 |
| fmt:check | `ok` | L1138 |
| check:repo | `FAIL`（RC=1，唯一 1 处） | L161–L163；失败条目 L162 |

- 汇总读数：L1147 `check:all 失败（1/9 项）`；末行 L1150 `# exit: 1`。
- `check:standards` 摘要（L166）：`19 个族登记、143 条条款、31 条规则登记 / 31 条启用`。
- `check:gate`（L169）：`9 个步骤`；`check:git`（L172）：最近提交「refactor(20261206-gate-parity): 收掉冗余形参，门禁表补折行扫描距离子句」。

## 2 基线红点 R-1-CM-RT-14（单列，非本 spec 引入）

- 位置：`packages/dsh-figma-mcp/src/shared/config.ts` 的 `BRIDGE_VERSION`（版本常量不在 `src/version.ts`）。
- 非本 spec 引入：本 spec 窗口对该文件 **0 笔提交**——`git log --oneline 25cda692..HEAD -- packages/dsh-figma-mcp/src/shared/config.ts | wc -l` = `0`（换行数 0，无提交）。
- 在 base `25cda692` 上同样红（不改工作区，用独立 git worktree 副本）：
  - 命令：`git worktree add --detach /tmp/gp-base-wt 25cda692` → `cd /tmp/gp-base-wt && node scripts/check-repo.mjs`（`node_modules` 软链到本 worktree）
  - 读数：`RC=1`，唯一 1 处，路径与消息与 HEAD 逐字相同。
  - 副本原样输出（4 行）：

```text
packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出
check:repo失败（1 处）
BASE_RC=1
```

- 结论：该红点为**提交前即红**的基线缺陷，不是本 spec 引入，也不在本 spec 的修复范围（`requirements.md:12` 列为范围外）；全量结论按「唯一红点=基线」判。

## 3 需求覆盖矩阵（12 条，实现位 + 验证位）

> 实现位为 HEAD 行号；验证位优先给承载条款的 `**负例复验**` 行（同一事实只存一处），再给探针/评审回执。探针读数为本次复核的新鲜读数（命令见 §6）。

| # | 需求 | 实现位（代码/条款） | 验证位（负例复验 / 探针 / 回执） | 结论 |
| --- | --- | --- | --- | --- |
| 1 | A1 本地规则消息位置与括注 | `scripts/check-standards.mjs:273` `tailAnnotationOf()`；`:316-330` S5 形态断言（`:325` 条目） | `docs/standards/1-common-规则集承载.md:49` 负例（句末括注删除 → 1 条）；`:47` 实测 31 条零命中；回执 `review-2.md` | 满足 |
| 2 | A2 作废过滤与「对应条款」列 | `scripts/lib/clauses.mjs:601` `clauseBlocks()`（`retired` 标记）；`:608` `retiredFormIssues`；`scripts/check-standards.mjs:512-535` S6 | `1-common-规则集承载.md:26`/`:28-29` 负例（错指向、作废中、形态四段、2080 格矩阵）；`task-back/impl-6.log` | 满足 |
| 3 | A3 位置参数式工厂路由 | `scripts/lib/src-scan.mjs:179` `countActionDefinitions()` 第三支 | `docs/standards/2-common-插件包骨架.md:119`（判定方式）/`:121`（`route('/probe', handler)` 读数 2、去重、还原零命中）；回执 `review-3.md` | 满足 |
| 4 | A4 凭据间接出境与出口形态 | `scripts/lib/cfg-ast.mjs:74` `SINK_NAMES`；`:930` `isSinkCall()`；`:766` `secretEgressHits()`；`:116` `MAX_FLOW_HOPS = 3` | `docs/standards/1-host-配置与设置.md:70`/`:72`（三例派生 + hop4 + `ctx.emit` 反例）；回执 `review-4.md` | 满足 |
| 5 | A5 配置快照跨函数捕获 | `scripts/lib/cfg-ast.mjs:1014` `snapshotHits()`；`:1173` `isCaptured()`；`:1207` `parameterHandoff()`；`:1451` `sameFileFunction()`；`:1503` `escapesToDeferred()` | `1-host-配置与设置.md:40`/`:42` 四例；探针 `a5-cross-fn.mjs` 14/14、`a5-cache-gap.mjs` 4/4；回执 `review-8.md`（APPROVED） | 满足 |
| 6 | A9 命名空间字面量出现计数 | `scripts/check-repo.mjs:1264` `checkNamespaceLiterals()`；`:1316` `collectNamespaceHits()` | `1-host-配置与设置.md:50`/`:52`（出现计数两处命中后还原、三面拆分）；回执 `review-5.md` | 满足 |
| 7 | A10 `apply` 期 `defaultConfig` 组合入口 | `scripts/check-repo.mjs:1772` `checkDefaultConfigMisuse()` | `1-host-配置与设置.md:60`/`:62`（`ConfigSchema(defaultConfig)` 1 条、四形态、反向）；探针 `a10-compose.mjs` 6/6；回执 `review-9.md`（经 `review-10` 整改） | 满足 |
| 8 | A15① 注释跨包短名路径 | `scripts/check-repo.mjs:3804` `PATH_ANCHORS_PKG_NAME`；`:3942` `checkSourceDocs()`；`:4021` 新支 | `docs/standards/1-common-注释与文档.md:66`/`:68`；探针 `a15-doc-path.mjs` 19/19；回执 `review-11.md`（APPROVED） | 满足 |
| 9 | A17 一句多声明符 | `scripts/check-repo.mjs:2280` `facadeValueExports()`（TS 语法树；原 `valueExportNames()` 已删） | `docs/standards/1-common-命名与目录.md:74`/`:76`；探针 `name5-multi.mjs` 23/23 | 满足（无最终评审回执，见 §7-2） |
| 10 | A18 读值锚点与同源放行 | `scripts/check-repo.mjs:1581` `checkSecondDefault()`；`scripts/lib/cfg-ast.mjs:495` `defaultTokensOf()` | `1-host-配置与设置.md:60`/`:62`（A18 三例 + A′ 中性空值族 + 折行/注释）；探针 `a18-anchor.mjs` 65/65；回执 `review-16.md`（APPROVED） | 满足 |
| 11 | 条款口径 CFG-3 / DOC-6 | `docs/standards/1-host-配置与设置.md:36-42`（正文行为句 + 不判清单）；`docs/standards/1-common-注释与文档.md:62-68`（行号不判） | 条款口径无负例（`tasks.md:149` 已声明）；`check:standards` 零新增（L166）；提交 `684a7288` + `133628b9`；回执 `review-13.md`（经整改，无最终 APPROVED，见 §7-2） | 满足 |
| 12 | 收口口径 | 负例复验回填（§3 各行条款行）；提交边界 `92f4395c` / `b044024e`；全量证据即本文件 | `task-back/closeout.md`（13/13 追到重算表、任务级未追到 0）；本文件 §1/§4/§5；`check:standards` 143 条 = base 143 条 | 满足 |

**未满足需求：0 / 12。** 没有「列了但未做」的条目；需求 12.5 的「零新增红」按 §2 的基线口径解释（唯一红点在 base 同红）。

## 4 跨任务一致性核对（判据 × 三处表述）

> 三处 = 条款的 `**判定方式**` 行 / `docs/门禁规范.md` §1 归属表对应行 / `scripts/**` 代码实现。逐条判据一行；「同宽」= 判定范围一致，措辞详略不同不算矛盾。

| 判据 | 条款判定方式行 | 门禁规范 §1 | 代码实现 | 对齐结论 |
| --- | --- | --- | --- | --- |
| A1 / `R-1-CM-RS-4` | `1-common-规则集承载.md:47`：句末 `（R-…）` 括注、括注集合与全文命中集合逐字相等 | `门禁规范.md:21` 的 `R-1-CM-RS-` 行 | `check-standards.mjs:273` + `:316-330` | 同宽；归属表行多写「括注内容不止编号也算」，属细化不扩面 |
| A2 / `R-1-CM-RS-2` | `1-common-规则集承载.md:26`：对应条款列 ∈ 生效集合、作废退出集合、位置形态四段 | `门禁规范.md:21` 同行 | `clauses.mjs:601` + `check-standards.mjs:512-535` | 同宽；归属表行把两支形态与四段位置写全，判定面相同 |
| A3 / `R-2-CM-PKG-7` | `2-common-插件包骨架.md:119`：三形态、位置参数式工厂、按路径值去重 | `门禁规范.md:28` | `src-scan.mjs:179` | 同宽；归属表行补「单独 `/` 不算」细目 |
| A4 / `R-1-HS-CFG-6` | `1-host-配置与设置.md:70`：`?.` 与 `.` 同判、`logger`/`console` 段即出口、四名单不单独算、派生 3 跳 | `门禁规范.md:23` | `cfg-ast.mjs:74` / `:930` / `:766` | 同宽；三处都写 3 跳与超跳「判定无法执行」 |
| A5 / `R-1-HS-CFG-3` | `1-host-配置与设置.md:40`：参数映射单跳（`MAX_CALL_HOPS=1`）、disposer 第二实参、effect 第一实参/内联实参/跨文件/两跳不判 | `门禁规范.md:23` | `cfg-ast.mjs:1014` / `:1173` / `:1207` / `:1451` / `:1503` | 同宽；三处不判面逐项相同。**设计文档一处残留见 §7-1**，不在三处之内 |
| A9 / `R-1-HS-CFG-4` | `1-host-配置与设置.md:50`：承载位 `const` 初值每包 ≤1、每处一条、值比对全位置 | `门禁规范.md:23` | `check-repo.mjs:1264` / `:1316` | 同宽；归属表行补「注释/`tests` 天然不计」 |
| A10 / `R-1-HS-CFG-5` | `1-host-配置与设置.md:60`：组合入口只在 `apply` 体内、成员读取/对象展开不限位置、按行去重 | `门禁规范.md:23` | `check-repo.mjs:1772` | 同宽；三处消息后缀与去重口径一致 |
| A15① / `R-1-CM-DOC-6` | `1-common-注释与文档.md:66`：首段包短名并入形态违规、给出 `packages/<token>` 期望、只判扩展名结尾 token | `门禁规范.md:18` | `check-repo.mjs:3804` / `:3942` / `:4021` | 同宽；不判清单三处相同 |
| A17 / `R-1-CM-NAME-5` | `1-common-命名与目录.md:74`：按 TS 语法树读值导出名、多声明符全部读出、四类读不出按失败 | `门禁规范.md:16` | `check-repo.mjs:2280` | 同宽；归属表行同步「一句多声明符全量取名」 |
| A18 / `R-1-HS-CFG-5` | `1-host-配置与设置.md:60`：锚点并集、同源 token 逐字放行、中性空值族、`MAX_FOLD` 物理行 | `门禁规范.md:23` | `check-repo.mjs:1581` + `cfg-ast.mjs:495` | 同宽；`MAX_FOLD` 距离子句已在 `60653580` 补进归属表（review-16 Suggestion 2 已处置） |
| 条款口径 CFG-3 | `1-host-配置与设置.md:38`（行为句 + 原口径括注）、`:40`（正向面不判） | `门禁规范.md:23` | 判据零改动（`684a7288` 只改条款与归属表；`config` 段无 diff） | 同宽；说明句明写「不构成要求」 |
| 条款口径 DOC-6 | `1-common-注释与文档.md:64`（四面不动）、`:66`（「判定只到文件级」） | `门禁规范.md:18` | `checkSourceDocs()` 无行号判定（只判文件级） | 同宽；③④ 不建判据 |

## 5 设计端到端对齐（15.1 第四项）

**计数实测**：`design.md` 的 `Components and Interfaces` 组件表 **13 行**（`:263-275`）；逐组件小节 **13 个**（`#### ` 标题在 `:279`、`:311`、`:344`、`:379`、`:424`、`:459`、`:497`、`:535`、`:569`、`:603`、`:653`、`:686`、`:698`）。**13 = 13**，一一对应。

| # | 组件（表行） | 小节 | 代码落点 | 结论 |
| --- | --- | --- | --- | --- |
| 1 | S5 消息形态断言 | `:279` | `check-standards.mjs:273` / `:316-330` | 已落地 |
| 2 | 作废过滤 + S6 列 | `:311` | `clauses.mjs:601` / `:608`；`check-standards.mjs:512-535` | 已落地 |
| 3 | 路由工厂计数 | `:344` | `src-scan.mjs:179` | 已落地 |
| 4 | 出口形态（可选链成员链） | `:424` | `cfg-ast.mjs:74` / `:930` | 已落地（任务 4 组件 ①） |
| 5 | 间接出境数据流（派生绑定） | `:459` | `cfg-ast.mjs:766` / `:116` | 已落地（任务 4 组件 ②） |
| 6 | 跨函数快照捕获 | `:497` | `cfg-ast.mjs:1014` / `:1173` / `:1207` / `:1451` / `:1503` | 已落地 |
| 7 | 命名空间出现计数 | `:535` | `check-repo.mjs:1264` / `:1316` | 已落地 |
| 8 | `defaultConfig` 组合入口 | `:569` | `check-repo.mjs:1772` | 已落地 |
| 9 | 多声明符切分 | `:379` | `check-repo.mjs:2280` `facadeValueExports()` | 已落地；设计 `:381-389` 有偏差注记（原 `valueExportNames()` 作废），实现按注记 |
| 10 | 回退同源放行 | `:603` | `check-repo.mjs:1581` + `cfg-ast.mjs:495` | 已落地 |
| 11 | 注释路径首段分类 | `:653` | `check-repo.mjs:3804` / `:3942` / `:4021` | 已落地 |
| 12 | `R-1-HS-CFG-3` 正文改行为句 | `:686` | `1-host-配置与设置.md:36-42` | 已落地 |
| 13 | `R-1-CM-DOC-6` 判定方式补句 | `:698` | `1-common-注释与文档.md:62-68` | 已落地 |

**任务 4 按两条可观察完成行分别核**：

- 组件 ①「出口形态」：`isSinkCall()`（`cfg-ast.mjs:930`）把成员链扁平化、`?.` 与 `.` 同结果，`SINK_NAMES`（`:74`）收 `warn`/`error`/`info`/`debug` 且要求链上有 `logger`/`console` 段。实测记录在 `1-host-配置与设置.md:70`/`:72`：`ctx.logger?.warn(cfg.apiKey)` 命中 1 条，`ctx.emit('tick', cfg.apiKey)` 0 条。
- 组件 ②「派生绑定」：`secretEgressHits()`（`cfg-ast.mjs:766`）在同一函数体内单遍收齐派生名（中间变量 / 解构重命名 / 字面量拼装），`MAX_FLOW_HOPS=3`，跨函数不追。实测记录同条款 `:72`：三例各 1 条并带行号，hop4 报「判定无法执行」，还原后零命中。

**无设计外新增面**：`git -c core.quotePath=false diff --name-status 25cda692..HEAD` 共 20 个非簿记文件；`--diff-filter=A` 的非簿记新增为 **0**。其中 `scripts/**` 5 个文件与 `design.md` 的 File Structure Plan（`check-standards.mjs`、`check-repo.mjs`、`lib/clauses.mjs`、`lib/cfg-ast.mjs`、`lib/src-scan.mjs`）逐一相同；`packages/**` 5 个文件 = 任务 1 与任务 11 的两笔存量清理（各 3 行）；其余为设计 Modified Files 表列出的条款/门禁文件，外加 4 个该表未列但可追重算表的簿记面（`docs/规范维护.md` 1 行 + `docs/todo/**` 3 个文件的追加结论，见 `closeout.md` §六 #1/#2）。没有新组件、新判据、新脚本文件或新条款编号（`## R-` 集合 base 143 = HEAD 143）。

## 6 证据落盘与复核（15.3）

- **首行/末行**：首行 `RC=1 ｜ 失败清单=…`；末行为 `# exit: 1`。
- **`check:standards` 计数**：19 个族 / 143 条条款 / 31 条规则登记 / 31 条启用（L166）。
- **`check:repo` 段数与包数**：`SEGMENTS` 登记 **23 段**（`scripts/check-repo.mjs:5179-5203`，无参数时全部执行）；包数 **9**（插件包 8 + 源码直出共享库 1）。段级复跑读数：`node scripts/check-repo.mjs config docs faces` → `check:repo通过（扫描 3 段 / 9 包（插件包 8 + 源码直出共享库 1））`，RC=0。
- **逐条款计数**：143 条条款（0 作废）；12 条需求；13 条交付任务 + 3 条收尾；组件 13。
- **同一份证据**：V1（15.1）全量套件与覆盖矩阵、V2（15.2）完成断言、V3（15.3）落盘复核读的都是本文件；`pnpm check:all` **只跑了一次**。逐任务评审（`review-*.md`）读的是各自段的既有证据，也没有各跑一次全量；其 RC 读数与 L162 的基线红点一致（如 `review-16.md` 的「全量 check-repo RC=1，唯一 1 处为基线」）。
- **路径写回**：本节同批把 `<路径> ｜ RC=<n> ｜ 失败清单=<…>` 写进 `tasks.md` 末「验证证据」节；按该路径复跑同一命令得到相同退出码 `1`（代码未变，见 §0 新鲜度）。

## 完成断言

**用例：`FEATURE_GO`；结论：`GO`；未满足需求 ID：无（0 / 12）。**

| # | 要件 | 一线证据（命令 + 读数 + 本文件行号） | 结论 |
| --- | --- | --- | --- |
| 1 | 全量套件结果 | `pnpm check:all` → RC=1，8/9 `ok`，唯一 FAIL 为基线 `R-1-CM-RT-14`（L162–L163、L1137–L1147、L1150） | 满足 |
| 2 | 判据负例复验命中记录 | 9 条承载条款的 `**负例复验**` 行（§3 各行）+ 本次探针复跑：`a18-anchor` 65/65、`a5-cross-fn` 14/14、`a5-cache-gap` 4/4、`a10-compose` 6/6、`a15-doc-path` 19/19、`name5-multi` 23/23，均 RC=0 | 满足 |
| 3 | 需求覆盖矩阵 | §3 的 12 行逐条给实现位与验证位，未满足 0 条 | 满足 |
| 4 | 跨任务集成 | §4 的 12 行三处表述同宽，无矛盾；`closeout.md` 13/13 任务追到重算表、任务级未追到 0 | 满足 |
| 5 | 设计对齐 | §5 组件表 13 行 = 小节 13 个，13/13 有代码落点；任务 4 的 ①/② 分别核；非簿记新增文件 0 | 满足 |

**新鲜度**：证据产生前后 `git rev-parse HEAD` 均为 `60653580c31261cdc2f8eefd4761a7b85a96463a`；证据产生后 `git status --porcelain` 除本期证据/簿记文件与 8 份既有未跟踪回执外无实现改动——满足「证据产生之后代码零改动」。本结论不拿「门禁通过」代替其余四个要件：要件 2–5 各自有独立的一线读数。

## 发现与风险

1. **设计文档一处残留（非阻断）**：`design.md:508` 写「`ctx.effect(() => { … })` 的第一个实参是 effect 体，同样按闭包判」，与 `tasks.md:94`（2026-12-07 定稿：第一实参属当次消费、不判）、条款 `1-host-配置与设置.md:40`、`门禁规范.md:23` 及 `cfg-ast.mjs` 的 `escapesToDeferred()` 实现不一致。四处执行口径一致，仅设计文档未随定稿回改；按纪律只记不改，实现面无扩大或缩小。
2. **逐任务评审回执不齐（非阻断，流程面）**：`task-back/` 无 `review-6.md` / `review-7.md`，任务 6（A2）、任务 7（A17）没有评审回执；任务 11（存量清理②）与任务 13（条款口径）有整改但无最终 APPROVED（`review-13` 为 CHANGES_REQUESTED，`review-14` 之后无回评）。这些任务的验证位落到条款负例复验 + `impl-*.log` + 探针，判据结论不受影响，但「逐任务评审齐备」不能声称。
3. **条款负例计数漂移（文书面）**：`1-common-注释与文档.md:68` 记 `a15-doc-path` 17 例，实测探针已 19 例（19/19 通过，`review-16.md` 也读 19）。属追加例数未回填，判定面与结论不变。
4. **全量失败输出不含段数**：`check:repo` 失败时只打印条目数，不打印「扫描 N 段 / 9 包」；段数与包数取自 `SEGMENTS` 常量（23 段）与段级复跑（9 包），已在本文件 §6 注明来源。
5. **提交需 `--no-verify`**：pre-commit 跑同一份全量，会被基线 `R-1-CM-RT-14` 拦下；按 `docs/规范维护.md` §6.4 用 `git commit --no-verify`，并在提交说明写明原因与承接（基线红点、非本 spec 引入）。

## 附录 A 全量输出（原样；`pnpm check:all`）

<!-- RAW-BEGIN -->
```text
$ node scripts/check-all.mjs

=== lint ===

=== fmt:check ===
Checking formatting...

All matched files use the correct format.
Finished in 106ms on 719 files using 12 threads.

=== check:repo ===
packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出
check:repo失败（1 处）

=== check:standards ===
check:standards通过（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）

=== check:gate ===
check:gate通过（9 个步骤）

=== check:git ===
check:git通过（最近提交「refactor(20261206-gate-parity): 收掉冗余形参，门禁表补折行扫描距离子句」）

=== typecheck ===
Scope: 9 of 10 workspace projects
packages/dsh-plugin-shared typecheck$ tsc --noEmit
packages/dsh-plugin-shared typecheck: Done
packages/dsh-figma-mcp typecheck$ tsc --noEmit
packages/dsh-cost-panel typecheck$ tsc --noEmit
packages/dsh-git-worktree typecheck$ tsc --noEmit
packages/dsh-open-design-mcp typecheck$ tsc --noEmit
packages/dsh-figma-mcp typecheck: Done
packages/dsh-open-in-editor typecheck$ tsc --noEmit
packages/dsh-open-design-mcp typecheck: Done
packages/dsh-prompt-hub typecheck$ tsc --noEmit
packages/dsh-cost-panel typecheck: Done
packages/dsh-session-notification typecheck$ tsc --noEmit
packages/dsh-git-worktree typecheck: Done
packages/dsh-ui-plus typecheck$ tsc --noEmit
packages/dsh-prompt-hub typecheck: Done
packages/dsh-open-in-editor typecheck: Done
packages/dsh-ui-plus typecheck: Done
packages/dsh-session-notification typecheck: Done

=== test ===
Scope: 9 of 10 workspace projects
packages/dsh-plugin-shared test$ vitest run
packages/dsh-plugin-shared test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-plugin-shared test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-plugin-shared test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-plugin-shared test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-plugin-shared test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-plugin-shared
packages/dsh-plugin-shared test:  ✓ tests/client/shell-css-consistency.spec.ts (4 tests) 37ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/config-field-specs.spec.ts (35 tests) 5ms
packages/dsh-plugin-shared test:  ✓ tests/host/loopback.spec.ts (13 tests) 3ms
packages/dsh-plugin-shared test:  ✓ tests/host/http.spec.ts (10 tests) 4ms
packages/dsh-plugin-shared test:  ✓ tests/client/contracts/slot-names.spec.ts (11 tests) 4ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/shell-text.spec.ts (3 tests) 3ms
packages/dsh-plugin-shared test:  ✓ tests/client/behaviors/plugins-config-slot.spec.ts (8 tests) 7ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/status-tier.spec.ts (4 tests) 6ms
packages/dsh-plugin-shared test:  ✓ tests/version.spec.ts (7 tests) 4ms
packages/dsh-plugin-shared test:  ✓ tests/client/behaviors/menu-cell.spec.ts (10 tests) 16ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/settings-reset-button.spec.tsx (5 tests) 17ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/boolean-only-settings-card.spec.tsx (7 tests) 27ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/base/setting-row.spec.tsx (7 tests) 31ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/base/select.spec.tsx (10 tests) 73ms
packages/dsh-plugin-shared test:  ✓ tests/host/text.spec.ts (6 tests) 2ms
packages/dsh-plugin-shared test:  ✓ tests/host/dsh-home.spec.ts (5 tests) 3ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/settings-field-row.spec.tsx (67 tests) 74ms
packages/dsh-plugin-shared test:  ✓ tests/divider-rules.spec.ts (2 tests) 2ms
packages/dsh-plugin-shared test:  ✓ tests/host/error-message.spec.ts (7 tests) 3ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/plugin-config-page.spec.tsx (28 tests) 58ms
packages/dsh-plugin-shared test:  Test Files  20 passed (20)
packages/dsh-plugin-shared test:       Tests  249 passed (249)
packages/dsh-plugin-shared test:    Start at  17:02:48
packages/dsh-plugin-shared test:    Duration  895ms (transform 1.37s, setup 0ms, import 2.06s, tests 381ms, environment 3.19s)
packages/dsh-plugin-shared test: Done
packages/dsh-figma-mcp test$ vitest run
packages/dsh-open-design-mcp test$ vitest run
packages/dsh-cost-panel test$ vitest run
packages/dsh-git-worktree test$ vitest run
packages/dsh-open-design-mcp test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-open-design-mcp test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-open-design-mcp test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-cost-panel test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-cost-panel test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-cost-panel test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-open-design-mcp test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-figma-mcp test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-figma-mcp test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-figma-mcp test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-git-worktree test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-git-worktree test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-git-worktree test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-cost-panel test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-figma-mcp test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-git-worktree test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-figma-mcp test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-figma-mcp
packages/dsh-cost-panel test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-cost-panel
packages/dsh-open-design-mcp test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-design-mcp
packages/dsh-git-worktree test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree
packages/dsh-figma-mcp test:  ✓ tests/behaviors/skill-contract.spec.ts (9 tests) 3ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/skill.spec.ts (14 tests) 11ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/probe.spec.ts (10 tests) 60ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/probe.spec.ts (10 tests) 33ms
packages/dsh-figma-mcp test:  ✓ tests/tools/skill-bundle.spec.ts (12 tests) 16ms
packages/dsh-figma-mcp test:  ✓ tests/tools/shared/tool-map.spec.ts (195 tests) 34ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/bridge-client.spec.ts (20 tests) 186ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/probe-result-css.spec.ts (19 tests) 3ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/config.spec.ts (14 tests) 6ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/mount.spec.ts (16 tests) 13ms
packages/dsh-open-design-mcp test: stdout | tests/client/i18n/copy-audit.spec.ts > 文案字典命中率（需求 11.1） > 分子 = 分母：59 / 59 条能在包字典 zh 逐条查到，en 侧同样齐备
packages/dsh-open-design-mcp test: [copy-audit] dsh-open-design-mcp 字典命中率 59/59（键 59 / 字面量 0）
packages/dsh-open-design-mcp test: stdout | tests/client/i18n/copy-audit.spec.ts > 无拼句（需求 11.3） > 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
packages/dsh-open-design-mcp test: [copy-audit] dsh-open-design-mcp 拼句命中 1 条（存量期望 1 / 新增 0）
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/copy-audit.spec.ts (21 tests) 7ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/session-port.spec.ts (26 tests) 7ms
packages/dsh-figma-mcp test:  ✓ tests/client/i18n/locales.spec.ts (6 tests) 8ms
packages/dsh-figma-mcp test:  ✓ tests/shared/protocol.spec.ts (11 tests) 11ms
packages/dsh-figma-mcp test:  ✓ tests/version.spec.ts (3 tests) 7ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/cross-component.spec.ts (4 tests) 17ms
packages/dsh-figma-mcp test:  ✓ tests/routes/index.spec.ts (10 tests) 12ms
packages/dsh-open-design-mcp test:  ✓ tests/routes/index.spec.ts (23 tests) 74ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/card-api.spec.ts (4 tests) 3ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/figma-mcp-fields.spec.ts (12 tests) 4ms
packages/dsh-figma-mcp test:  ✓ tests/bundle-entry-id.spec.ts (3 tests) 2ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/assembly.spec.ts (21 tests) 8ms
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > · 工具定义常驻成本预算（≤ 16,384 字节） > 5 个工具的 parameters 字节数总和在上限内（实测值打印）
packages/dsh-figma-mcp test: [S7] 5 个 facade 工具 parameters 合计 6677 字节（上限 16384）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > · 工具定义常驻成本预算（≤ 16,384 字节） > 注入负例：给一个参数追加超长 description 后，同一断言 FAIL 并打印超限字节数
packages/dsh-figma-mcp test: [S7 负例] baseline=6677（单工具 191）inflated=26694（上限 16384）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数说明 · 只保留三类硬约束（1.2、6.4） > 白名单外参数不带 description，也不含任何中文说明
packages/dsh-figma-mcp test: [2.1] 白名单外违规点 0 个（示例：）；声明合计 6958 字符
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 预算测量契约 · measureToolDeclarations > 瘦身后合计低于改动前基线 10,123（实测值与 7,000 收口门一并打印）
packages/dsh-figma-mcp test: [2.1] 5 个工具声明合计 6958 字符（基线 10123，距 7,000 收口门 -42）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 工具说明去重 · 前置语只保留一处（1.1、2.2） > PREREQUISITE 在 5 个工具 description 中出现次数 ≤ 1
packages/dsh-figma-mcp test: [2.2] 前置语出现 1 次（figma_status），5 个工具说明合计 226 字符
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 工具说明去重 · 前置语只保留一处（1.1、2.2） > 前置语只留一处后：5 个工具说明合计 ≤ 240 字符（自设门），每句仍非空且互不相同（用途可区分）
packages/dsh-figma-mcp test: [2.2] 5 个工具说明合计 226 字符（自设门上界 240）
packages/dsh-figma-mcp test: [2.2] 5 个工具声明合计 6958 字符（硬界 7,000，由 2.3 断言）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4） > 每个工具的参数属性集合与 1.2 基线名单逐项相等（无新增、无删除、无改名）
packages/dsh-figma-mcp test: [2.3] 参数属性集合逐项比对通过：5 个工具合计 95 项、去重并集 86 个（1.2 基线 95 / 86）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4） > kind 取值集合与 1.2 基线一致：编辑 74 / 读取 31 / 删除 8，且与 tool-map 常量逐字相同
packages/dsh-figma-mcp test: [2.3] figma_edit kind 取值 74 个（1.2 基线 74）
packages/dsh-figma-mcp test: [2.3] figma_read kind 取值 31 个（1.2 基线 31）
packages/dsh-figma-mcp test: [2.3] figma_delete kind 取值 8 个（1.2 基线 8）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4） > 5 个工具声明合计 ≤ 7,000 字符——需求 1.1 的硬界
packages/dsh-figma-mcp test: [2.3] 5 个工具声明合计 6958 字符（硬界 7000，余量 42）
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/card-model.spec.ts (13 tests) 4ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/status-tone.spec.ts (8 tests) 9ms
packages/dsh-figma-mcp test:  ✓ tests/tools/index.spec.ts (22 tests) 94ms
packages/dsh-figma-mcp test:  ✓ tests/tools/tool-registry.spec.ts (67 tests) 152ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/autodetect.spec.ts (25 tests) 16ms
packages/dsh-git-worktree test:  ✓ tests/tools/output-schema.spec.ts (3 tests) 1673ms
packages/dsh-git-worktree test:      ✓ registerTools 注册 3 个工具且不抛错（回归：createdBy 不得为 {}）  1671ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/register.spec.ts (4 tests) 6ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/registration.spec.ts (11 tests) 8ms
packages/dsh-open-design-mcp test:  ✓ tests/shared/contracts.spec.ts (16 tests) 6ms
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/locales.spec.ts (6 tests) 8ms
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/parse-preview.spec.tsx (8 tests) 170ms
packages/dsh-open-design-mcp test:  ✓ tests/shared/paste.spec.ts (14 tests) 4ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/draft-invalid-route.spec.ts (3 tests) 19ms
packages/dsh-open-design-mcp test:  ✓ tests/client/client-index.spec.ts (7 tests) 117ms
packages/dsh-git-worktree test: stderr | tests/client/components/panels/manager-modal.spec.tsx > WorktreeManagerModal > 加载成功 list：repo 名 + 逐行渲染（name/path/tag/操作按钮 per 操作表）
packages/dsh-git-worktree test: Warning: Received `true` for a non-boolean attribute `active`.
packages/dsh-git-worktree test: If you want to write it to the DOM, pass a string instead: active="true" or active={value.toString()}.
packages/dsh-git-worktree test:     at span
packages/dsh-git-worktree test:     at Pill (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/tests/stubs/ui-primitives.ts:304:17)
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at td
packages/dsh-git-worktree test:     at tr
packages/dsh-git-worktree test:     at tbody
packages/dsh-git-worktree test:     at table
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at Modal (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/tests/stubs/ui-primitives.ts:237:18)
packages/dsh-git-worktree test:     at WorktreeManagerModal (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:177:10)
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/status.spec.ts (10 tests) 3ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/config.spec.ts (12 tests) 5ms
packages/dsh-open-design-mcp test:  ✓ tests/version.spec.ts (5 tests) 3ms
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/card-api.spec.ts (4 tests) 4ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/register.spec.tsx (10 tests) 858ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/probe-result.spec.tsx (16 tests) 971ms
packages/dsh-open-design-mcp test:      ✓ 测试入口点一次发唯一一次 POST /test 并进入进行中  421ms
packages/dsh-open-design-mcp test:      ✓ 测试入口与状态段都经 t 取词：换一份字典两处同时变  329ms
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/config-page-keys.spec.ts (5 tests) 52ms
packages/dsh-git-worktree test:  ✓ tests/client/components/badge/badge.spec.tsx (32 tests) 912ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/parameters-section.spec.tsx (17 tests) 1207ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/figma-mcp-settings-card.spec.tsx (29 tests) 1056ms
packages/dsh-figma-mcp test:  Test Files  20 passed (20)
packages/dsh-figma-mcp test:       Tests  487 passed (487)
packages/dsh-figma-mcp test:    Start at  17:02:49
packages/dsh-figma-mcp test:    Duration  4.24s (transform 13.16s, setup 0ms, import 16.62s, tests 1.69s, environment 801ms)
packages/dsh-figma-mcp test: Done
packages/dsh-open-in-editor test$ vitest run
packages/dsh-git-worktree test:  ✓ tests/client/components/base/components.spec.tsx (35 tests) 1185ms
packages/dsh-git-worktree test:      ✓ trigger 是唯一 role=combobox（closed），带 testid 与 opt-in 类  341ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/settings-card.spec.tsx (35 tests) 1413ms
packages/dsh-open-design-mcp test:  Test Files  25 passed (25)
packages/dsh-open-design-mcp test:       Tests  323 passed (323)
packages/dsh-open-design-mcp test:    Start at  17:02:49
packages/dsh-open-design-mcp test:    Duration  4.39s (transform 12.89s, setup 0ms, import 19.19s, tests 5.02s, environment 5.01s)
packages/dsh-open-design-mcp test: Done
packages/dsh-prompt-hub test$ vitest run
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/worktree-list.spec.ts (27 tests) 2934ms
packages/dsh-git-worktree test:      ✓ 新建分支 — 主 worktree 第一，第二条 branch 完整 ref  581ms
packages/dsh-git-worktree test:      ✓ detached — detached=true、branch=null  378ms
packages/dsh-git-worktree test:      ✓ locked 带 reason — locked=true（宽容：不校验 reason 内容）  339ms
packages/dsh-git-worktree test:      ✓ locked 无 reason — locked=true  394ms
packages/dsh-git-worktree test:      ✓ prunable — 删 checkout 目录后条目 prunable 匹配（宽容断言）  428ms
packages/dsh-git-worktree test:      ✓ 顺序 — linked worktree 内执行，主 worktree 仍第一  395ms
packages/dsh-git-worktree test:      ✓ decorate 真实输出 — 受管前缀命中 managed=true，普通 linked managed=false  411ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/scaffold.spec.ts (16 tests) 3189ms
packages/dsh-cost-panel test:        ✓ name is cost-panel  3175ms
packages/dsh-git-worktree test:  ✓ tests/client/components/menu/fork-entry-menu.spec.tsx (23 tests) 1212ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/discovery-convergence.spec.ts (2 tests) 3077ms
packages/dsh-cost-panel test:      ✓ R1 装配面只构造一个探针实例，调度器取数不另建第二个来源  3043ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/credential-chain.spec.ts (12 tests) 2294ms
packages/dsh-cost-panel test:      ✓ B1：自定义 ref 经 credentials 解析 → 余额请求带 Bearer <解析值>，明文不进响应/日志  2254ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/channel-members-e2e.spec.ts (3 tests) 1910ms
packages/dsh-cost-panel test:      ✓ 候选与不可选互斥且互补；建实例后首轮取数只打两条候选通道，读数与阈值各自落到自己的实例上  1886ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/instances-integration.spec.ts (10 tests) 3122ms
packages/dsh-cost-panel test:      ✓ 创建：响应回声新实例，随后 /state 出现同一实例，旧实例逐字节不变  3062ms
packages/dsh-cost-panel test:  ✓ tests/client/client-inject.spec.ts (12 tests) 2025ms
packages/dsh-cost-panel test:      ✓ G1 正向: inject 精确等于 W6 接线后 apply 与槽注册帮助函数消费的服务集合  1803ms
packages/dsh-open-in-editor test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-open-in-editor test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-open-in-editor test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-open-in-editor test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/add-provider-dialog.spec.tsx (25 tests) 1220ms
packages/dsh-cost-panel test:      ✓ C1 三项未齐的每一档：确认钮 `disabled` 为真且点击不交回任何选择  481ms
packages/dsh-prompt-hub test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-prompt-hub test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-prompt-hub test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-prompt-hub test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test:  ✓ tests/behaviors/apply.spec.ts (14 tests) 2616ms
packages/dsh-cost-panel test:      ✓ 提交新 warnThreshold → /state 的 cardConfig 立即变化  2285ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/config-provider-card.spec.tsx (32 tests) 943ms
packages/dsh-open-in-editor test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-in-editor
packages/dsh-git-worktree test:  ✓ tests/client/client-index.spec.ts (66 tests) 1177ms
packages/dsh-git-worktree test:  ✓ tests/client/components/settings/settings-register.spec.tsx (11 tests) 591ms
packages/dsh-git-worktree test:      ✓ 缺 configForms 时仍注册（fail-open）：页面按字段默认值成页，不早退  333ms
packages/dsh-prompt-hub test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub
packages/dsh-git-worktree test:  ✓ tests/client/legacy-menu.spec.tsx (20 tests) 1364ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/fork-inherit.spec.ts (16 tests) 438ms
packages/dsh-git-worktree test:  ✓ tests/tools/index.spec.ts (5 tests) 213ms
packages/dsh-git-worktree test:  ✓ tests/client/components/panels/manager-modal.spec.tsx (56 tests) 3106ms
packages/dsh-cost-panel test:  ✓ tests/three-face-consistency.spec.tsx (14 tests) 1403ms
packages/dsh-cost-panel test:      ✓ D5 同 provider 下新增与删除：各一次刷新三面同步加减，其余实例逐字不变  376ms
packages/dsh-git-worktree test:  ✓ tests/routes/index.spec.ts (72 tests) 3119ms
packages/dsh-git-worktree test:      ✓ manager.list 与 porcelain 交叉一致，dirty 随改动翻转，未托管并入  1085ms
packages/dsh-git-worktree test:      ✓ /admin/remove（body 无 createdBy）+ 同 path 两条绑定记录 → 该 path 记录清零、checkout 拆除一次  1914ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/git.spec.ts (6 tests) 829ms
packages/dsh-git-worktree test:  ✓ tests/client/components/menu/fork-entry-actions.spec.ts (25 tests) 473ms
packages/dsh-git-worktree test:      ✓ worktree 模式开启 + 模式切到「复用」+ worktree menu 选中该 worktree  419ms
packages/dsh-git-worktree test:  ✓ tests/tools/worktree-list.spec.ts (2 tests) 175ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/icons.spec.ts (26 tests) 307ms
packages/dsh-git-worktree test:  ✓ tests/tools/worktree-status.spec.ts (3 tests) 44ms
packages/dsh-git-worktree test:  ✓ tests/client/components/panels/panel.spec.tsx (22 tests) 834ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/for-each-ref.spec.ts (6 tests) 851ms
packages/dsh-git-worktree test:      ✓ 当前分支首字符 *，非当前为空格；每行恰 3 NUL 字段  842ms
packages/dsh-prompt-hub test:  ✓ tests/behaviors/prompt-service.spec.ts (23 tests) 196ms
packages/dsh-git-worktree test:  ✓ tests/tools/worktree-create.spec.ts (3 tests) 21ms
packages/dsh-prompt-hub test:  ✓ tests/routes/prompts.spec.ts (30 tests) 252ms
packages/dsh-git-worktree test:  ✓ tests/client/behaviors/worktree-store.spec.ts (12 tests) 4ms
packages/dsh-git-worktree test:  ✓ tests/client/legacy-hero-arming.spec.tsx (12 tests) 309ms
packages/dsh-git-worktree test:  ✓ tests/client/i18n/locales.spec.ts (17 tests) 17ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/index.spec.ts (48 tests) 145ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/management-view.spec.ts (22 tests) 10ms
packages/dsh-open-in-editor test:  ✓ tests/routes/icons.spec.ts (24 tests) 11ms
packages/dsh-open-in-editor test:  ✓ tests/shared/editor-catalog.spec.ts (46 tests) 43ms
packages/dsh-git-worktree test:  ✓ tests/commands/worktree.spec.ts (73 tests) 80ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/settings.spec.tsx (54 tests) 3313ms
packages/dsh-cost-panel test:      ✓ W6 行内两态：成功 role=status「已更新」；失败 role=alert「更新失败」且不冒泡成异常  310ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/instance-strip-card.spec.tsx (33 tests) 553ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/lookup-service.spec.ts (18 tests) 38ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/delete-chain.spec.tsx (4 tests) 704ms
packages/dsh-cost-panel test:      ✓ D1 两条删首条：剩余恰为 1，存活实例的 quota 与三面读数逐字不变，且删除自身触发一次重读  307ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/clip-action.spec.ts (17 tests) 84ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/runtime-surface.spec.tsx (6 tests) 440ms
packages/dsh-git-worktree test:  ✓ tests/shared/protocol.spec.ts (33 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/strip-cover.spec.tsx (5 tests) 464ms
packages/dsh-prompt-hub test: stderr | tests/client/components/panels/entry-form.spec.tsx > 条目表单 · 标签录入 > 按逗号或空格拆分、去首尾空白并去重后交给保存
packages/dsh-prompt-hub test: Warning: An update to EntryForm inside a test was not wrapped in act(...).
packages/dsh-prompt-hub test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-prompt-hub test: act(() => {
packages/dsh-prompt-hub test:   /* fire events that update state */
packages/dsh-prompt-hub test: });
packages/dsh-prompt-hub test: /* assert on the output */
packages/dsh-prompt-hub test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-prompt-hub test:     at EntryForm (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/entry-form.tsx:107:10)
packages/dsh-open-in-editor test:  ✓ tests/routes/editors.spec.ts (25 tests) 66ms
packages/dsh-prompt-hub test: stderr | tests/client/components/panels/entry-form.spec.tsx > 条目表单 · 标签录入 > 空段只被丢弃：不留空标签、不报错，重复项去重
packages/dsh-prompt-hub test: Warning: An update to EntryForm inside a test was not wrapped in act(...).
packages/dsh-prompt-hub test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-prompt-hub test: act(() => {
packages/dsh-prompt-hub test:   /* fire events that update state */
packages/dsh-prompt-hub test: });
packages/dsh-prompt-hub test: /* assert on the output */
packages/dsh-prompt-hub test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-prompt-hub test:     at EntryForm (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/entry-form.tsx:107:10)
packages/dsh-prompt-hub test:  ✓ tests/client/behaviors/api.spec.ts (26 tests) 41ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/entry-form.spec.tsx (23 tests) 310ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/repo-root.spec.ts (9 tests) 10ms
packages/dsh-git-worktree test:  ✓ tests/select-css.spec.ts (3 tests) 2ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/workspace.spec.ts (17 tests) 6ms
packages/dsh-prompt-hub test:  ✓ tests/behaviors/store.spec.ts (24 tests) 1342ms
packages/dsh-prompt-hub test:  ✓ tests/client/i18n/locales.spec.ts (215 tests) 90ms
packages/dsh-cost-panel test:  ✓ tests/tools/residual-scan.spec.ts (18 tests) 3204ms
packages/dsh-cost-panel test:      ✓ 现行语境零命中，且已下线说明至少保留一处  1290ms
packages/dsh-cost-panel test:      ✓ 零命中不是靠删说明换来的：README 两处 + limits 一处的已下线说明都还在  577ms
packages/dsh-cost-panel test:      ✓ 命中分类成立：每一处旧名都在已下线语境里（没有一条落在现行语境）  305ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/config.spec.ts (8 tests) 16ms
packages/dsh-git-worktree test:  ✓ tests/commands/index.spec.ts (2 tests) 8ms
packages/dsh-git-worktree test:  ✓ tests/client/components/settings/worktree-fields.spec.ts (16 tests) 13ms
packages/dsh-cost-panel test:  ✓ tests/recovery-three-face.spec.tsx (5 tests) 632ms
packages/dsh-cost-panel test:      ✓ C1 只靠一次轮询恢复：三面同时脱离损坏态，且恢复路径没有任何写请求  450ms
packages/dsh-prompt-hub test:  ✓ tests/faces-layout.spec.ts (6 tests) 50ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/icon.spec.tsx (15 tests) 451ms
packages/dsh-git-worktree test:  ✓ tests/client/behaviors/ledger.spec.ts (8 tests) 2ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/add-instance-chain.spec.tsx (2 tests) 1105ms
packages/dsh-cost-panel test:      ✓ N1 确认后列表长度恰加一，新卡落在卡片序列末位，卡面名与落库名逐字相同  816ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/editors-core.spec.ts (20 tests) 602ms
packages/dsh-open-in-editor test:      ✓ 未注入时三项都落在真实系统能力上：读真文件、跑真子进程、取真实主目录  392ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config.spec.ts (49 tests) 94ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/sidebar-strip-panel.spec.tsx (31 tests) 991ms
packages/dsh-cost-panel test:      ✓ A1 多实例：可访问名里带「第 n / 总 m」，且它就在按钮内（进按钮名）  369ms
packages/dsh-git-worktree test:  ✓ tests/client/i18n/error-message.spec.ts (7 tests) 3ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/editors-api.spec.ts (22 tests) 40ms
packages/dsh-git-worktree test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-git-worktree test:  ✓ tests/client/components/settings/switches.spec.ts (7 tests) 9ms
packages/dsh-git-worktree test:  ✓ tests/client/behaviors/session-lookup.spec.ts (31 tests) 23ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/settings/fields.spec.ts (5 tests) 3ms
packages/dsh-prompt-hub test:  ✓ tests/shared/prompt-entry.spec.ts (29 tests) 35ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/instance-dialog.spec.tsx (32 tests) 368ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/cache.spec.ts (14 tests) 239ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/locales.spec.ts (592 tests) 27ms
packages/dsh-prompt-hub test:  ✓ tests/client/behaviors/panel-state.spec.ts (13 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/routes/instances.spec.ts (39 tests) 88ms
packages/dsh-open-in-editor test:  ✓ tests/routes/open-editor.spec.ts (36 tests) 25ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/route-panel.spec.tsx (20 tests) 1571ms
packages/dsh-cost-panel test:      ✓ R6 所选实例无候选模型：说明该事实并禁用确认，点击不发写请求  479ms
packages/dsh-cost-panel test:  ✓ tests/routes/route-integration.spec.ts (4 tests) 50ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/settings/register-render.spec.ts (8 tests) 31ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/settings/prompt-hub-settings-card.spec.tsx (8 tests) 73ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/prompt-hub-panel.spec.tsx (53 tests) 951ms
packages/dsh-cost-panel test:  ✓ tests/routes/route.spec.ts (42 tests) 57ms
packages/dsh-cost-panel test:  ✓ tests/routes/index.spec.ts (25 tests) 97ms
packages/dsh-prompt-hub test:  ✓ tests/client/behaviors/panel-anchor.spec.ts (5 tests) 12ms
packages/dsh-prompt-hub test:  ✓ tests/version.spec.ts (1 test) 4ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/balance.spec.ts (59 tests) 216ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/amr-config.spec.ts (41 tests) 43ms
packages/dsh-open-in-editor test:  ✓ tests/client/i18n/locales.spec.ts (16 tests) 12ms
packages/dsh-prompt-hub test:  ✓ tests/behaviors/config.spec.ts (9 tests) 14ms
packages/dsh-cost-panel test:  ✓ tests/tools/session-usage.spec.ts (17 tests) 17ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 非空草稿点「覆盖」先要确认，确认前不写草稿
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/prompt-hub-launcher.spec.tsx (13 tests) 249ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 非空草稿点「覆盖」先要确认，确认前不写草稿
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 非空草稿点「覆盖」先要确认，确认前不写草稿
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 追加时草稿非空则以换行分隔（需求 3.1）
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 追加时草稿非空则以换行分隔（需求 3.1）
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 追加时草稿非空则以换行分隔（需求 3.1）
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/visible-editors.spec.ts (16 tests) 10ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 剪藏、枚举、首屏与删除的接线 > 首屏 refresh 与剪藏浮标 + 提示面都挂上，剪藏走同一条 create 通道
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-open-in-editor test:  ✓ tests/client/components/settings/settings-card.spec.tsx (8 tests) 313ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 剪藏、枚举、首屏与删除的接线 > 提示面组件渲染一条可读提示：成功走 status，错误走 alert，截断作为补充行
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:  ✓ tests/client/index.spec.ts (17 tests) 252ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/scheduler.spec.ts (28 tests) 211ms
packages/dsh-open-in-editor test:  ✓ tests/client/behaviors/session-path.spec.ts (23 tests) 15ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/service.spec.ts (6 tests) 17ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/filter.spec.ts (18 tests) 5ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/clip-action.spec.tsx (17 tests) 348ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/pricing.spec.ts (11 tests) 76ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/locator.spec.ts (28 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-provider-candidates.spec.ts (10 tests) 52ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/workspace-menu/workspace-dom.spec.ts (26 tests) 29ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/store.spec.ts (31 tests) 158ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-followup-integration.spec.ts (2 tests) 99ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-provider-unavailable.spec.ts (9 tests) 111ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config-providers-migration-matrix.spec.ts (20 tests) 12ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-instance-broken.spec.ts (5 tests) 163ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/quota.spec.ts (38 tests) 9ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/windows-registry.spec.ts (15 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/channel-label-display.spec.tsx (9 tests) 355ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/desktop-entries.spec.ts (25 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-instances.spec.ts (11 tests) 73ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/editor-locator.spec.ts (27 tests) 13ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/route-api.spec.ts (15 tests) 7ms
packages/dsh-open-in-editor test:  ✓ tests/routes/index.spec.ts (8 tests) 35ms
packages/dsh-open-in-editor test:  ✓ tests/shared/protocol.spec.ts (25 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/shared/protocol-instances.spec.ts (11 tests) 92ms
packages/dsh-cost-panel test:  ✓ tests/routes/instance-views-equivalence.spec.ts (2 tests) 54ms
packages/dsh-prompt-hub test:  ✓ tests/client/smoke.spec.ts (1 test) 8ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/api.spec.ts (18 tests) 44ms
packages/dsh-prompt-hub test:  Test Files  22 passed (22)
packages/dsh-prompt-hub test:       Tests  561 passed (561)
packages/dsh-prompt-hub test:    Start at  17:02:55
packages/dsh-prompt-hub test:    Duration  5.45s (transform 15.93s, setup 0ms, import 21.46s, tests 4.35s, environment 9.26s)
packages/dsh-cost-panel test:  ✓ tests/behaviors/usage/usage.spec.ts (9 tests) 11ms
packages/dsh-prompt-hub test: Done
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/tokens.spec.ts (10 tests) 26ms
packages/dsh-session-notification test$ vitest run
packages/dsh-cost-panel test:  ✓ tests/behaviors/scheduler-recovery.spec.ts (3 tests) 21ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/scheduler-instances.spec.ts (12 tests) 36ms
packages/dsh-open-in-editor test:  ✓ tests/smoke.spec.ts (2 tests) 3498ms
packages/dsh-open-in-editor test:      ✓ apply is callable; dictionaries register even without settings surface (fail-open)  2360ms
packages/dsh-open-in-editor test:      ✓ apply is callable and validates config shape  1137ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/index.spec.ts (8 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/tools/cost-route-pick.spec.ts (22 tests) 133ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/usage/usage-index.spec.ts (26 tests) 33ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/settings/open-in-editor-fields.spec.ts (13 tests) 25ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/app-labels.spec.ts (11 tests) 30ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/command-code.spec.ts (16 tests) 8ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/service-face.spec.tsx (20 tests) 1384ms
packages/dsh-open-in-editor test:      ✓ 只传四 props（无 `t`）→ 编辑器名称为可读文案，且**不含 locale key 原文**  389ms
packages/dsh-open-in-editor test:      ✓ 工作区行图标与另两处同形（同一 `EditorIcon` 取值，非另造图形）  309ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/config.spec.ts (8 tests) 5ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/register.spec.ts (10 tests) 3ms
packages/dsh-open-in-editor test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-open-in-editor test:  ✓ tests/client/i18n/error-message.spec.ts (10 tests) 3ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/credentials.spec.ts (20 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-credential-follow.spec.tsx (2 tests) 206ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/account.spec.ts (6 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/channel-identity.spec.ts (13 tests) 8ms
packages/dsh-open-in-editor test:  ✓ tests/client/client-index.spec.ts (20 tests) 34ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route.spec.ts (65 tests) 13ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/open-in-app-menu.spec.tsx (52 tests) 1658ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/harness-providers.spec.ts (55 tests) 10ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route-store.spec.ts (14 tests) 12ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route-model.spec.ts (26 tests) 9ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route-config.spec.ts (43 tests) 60ms
packages/dsh-session-notification test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-session-notification test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-session-notification test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-session-notification test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test:  ✓ tests/host-primitives-surface.spec.tsx (2 tests) 66ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config-providers-migration.spec.ts (10 tests) 7ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/workspace-menu.spec.tsx (51 tests) 2033ms
packages/dsh-open-in-editor test:  Test Files  32 passed (32)
packages/dsh-open-in-editor test:       Tests  645 passed (645)
packages/dsh-open-in-editor test:    Start at  17:02:55
packages/dsh-open-in-editor test:    Duration  6.40s (transform 25.86s, setup 0ms, import 32.86s, tests 10.70s, environment 8.71s)
packages/dsh-session-notification test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-session-notification
packages/dsh-open-in-editor test: Done
packages/dsh-ui-plus test$ vitest run
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/open-design.spec.ts (34 tests) 14ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/provider-credential-source.spec.ts (28 tests) 45ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/pricing-table.spec.ts (16 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/shared/types.spec.ts (15 tests) 25ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/credentials-by-channel.spec.ts (10 tests) 18ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/instances-locales.spec.ts (29 tests) 11ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/instance-broken.spec.ts (6 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/route-locales.spec.ts (25 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/usage/rollup.spec.ts (11 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config-write.spec.ts (9 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/routes/refresh-instances.spec.ts (3 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/routes/shared/instance-label.spec.ts (15 tests) 5ms
packages/dsh-session-notification test:  ✓ tests/package-assets.spec.ts (4 tests) 13ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/billing-base.spec.ts (14 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/provider-unavailable.spec.ts (6 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/readout-status-copy.spec.ts (7 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/readout-instance.spec.ts (6 tests) 3ms
packages/dsh-cost-panel test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/config-page-keys.spec.ts (5 tests) 3ms
packages/dsh-ui-plus test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-ui-plus test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-ui-plus test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-ui-plus test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test: stdout | tests/client/i18n/copy-audit.spec.ts > 文案字典命中率（需求 11.1） > 分子 = 分母：94 / 94 条能在包字典 zh 逐条查到，en 侧同样齐备
packages/dsh-cost-panel test: [copy-audit] dsh-cost-panel 字典命中率 94/94（键 94 / 字面量 0）
packages/dsh-cost-panel test: stdout | tests/client/i18n/copy-audit.spec.ts > 无拼句（需求 11.3） > 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
packages/dsh-cost-panel test: [copy-audit] dsh-cost-panel 拼句命中 0 条（存量期望 0 / 新增 0）
packages/dsh-cost-panel test:  ✓ tests/client/i18n/copy-audit.spec.ts (21 tests) 7ms
packages/dsh-ui-plus test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus
packages/dsh-cost-panel test:  Test Files  83 passed (83)
packages/dsh-cost-panel test:       Tests  2069 passed (2069)
packages/dsh-cost-panel test:    Start at  17:02:49
packages/dsh-cost-panel test:    Duration  12.39s (transform 37.71s, setup 0ms, import 46.42s, tests 38.44s, environment 17.38s)
packages/dsh-session-notification test:  ✓ tests/client/behaviors/engine.spec.ts (41 tests) 44ms
packages/dsh-cost-panel test: Done
packages/dsh-session-notification test:  ✓ tests/behaviors/config.spec.ts (16 tests) 7ms
packages/dsh-session-notification test:  ✓ tests/behaviors/scaffold.spec.ts (8 tests) 766ms
packages/dsh-session-notification test:        ✓ name is session-notification  764ms
packages/dsh-ui-plus test:  ✓ tests/client/components/badge/provider-display.spec.ts (11 tests) 7ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/custom-audio.spec.ts (21 tests) 24ms
packages/dsh-session-notification test:  ✓ tests/routes/host-entry.spec.ts (5 tests) 62ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/sounds.spec.ts (29 tests) 634ms
packages/dsh-session-notification test:        ✓ play 前无 ctx；play 后创建 1 次，重复 play 不重复建  511ms
packages/dsh-ui-plus test:  ✓ tests/behaviors/config.spec.ts (13 tests) 7ms
packages/dsh-ui-plus test:  ✓ tests/stubs/ui-primitives.spec.ts (9 tests) 92ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/ui-plus-fields.spec.ts (17 tests) 18ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/status-frame.spec.ts (20 tests) 4ms
packages/dsh-session-notification test:  ✓ tests/routes/voice.spec.ts (18 tests) 363ms
packages/dsh-session-notification test:      ✓ apply 注册得到的 handler → 6 组合全 200 + audio/mpeg + content-length + 包内真实字节  317ms
packages/dsh-session-notification test:  ✓ tests/version.spec.ts (3 tests) 3ms
packages/dsh-session-notification test:  ✓ tests/client/index.spec.ts (1 test) 2ms
packages/dsh-ui-plus test:  ✓ tests/stubs/model-catalog.spec.ts (7 tests) 7ms
packages/dsh-ui-plus test:  ✓ tests/stubs/segmented-control.spec.tsx (11 tests) 38ms
packages/dsh-ui-plus test:  ✓ tests/client/behaviors/styles.spec.ts (19 tests) 13ms
packages/dsh-session-notification test:  ✓ tests/client/i18n/config-page-keys.spec.ts (5 tests) 5ms
packages/dsh-ui-plus test:  ✓ tests/client/components/badge/contracts.spec.ts (30 tests) 5ms
packages/dsh-session-notification test:  ✓ tests/client/alpha2-compat.spec.ts (6 tests) 1375ms
packages/dsh-session-notification test:      ✓ A1 alpha.2 形态: 只有 sessionStatus 时 apply 成功激活（旧代码在此抛 TypeError）  1353ms
packages/dsh-ui-plus test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-session-notification test:  ✓ tests/client/client-inject.spec.ts (17 tests) 91ms
packages/dsh-session-notification test: stdout | tests/client/i18n/copy-audit.spec.ts > 文案字典命中率（需求 11.1） > 分子 = 分母：25 / 25 条能在包字典 zh 逐条查到，en 侧同样齐备
packages/dsh-session-notification test: [copy-audit] dsh-session-notification 字典命中率 25/25（键 25 / 字面量 0）
packages/dsh-session-notification test: stdout | tests/client/i18n/copy-audit.spec.ts > 无拼句（需求 11.3） > 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
packages/dsh-session-notification test: [copy-audit] dsh-session-notification 拼句命中 0 条（存量期望 0 / 新增 0）
packages/dsh-session-notification test:  ✓ tests/client/behaviors/e2e-resolution.spec.ts (5 tests) 1156ms
packages/dsh-session-notification test:      ✓ P1 有上传音频 → 播上传音频、不发语音请求（需求 3.4）  1087ms
packages/dsh-session-notification test:  ✓ tests/client/i18n/copy-audit.spec.ts (21 tests) 10ms
packages/dsh-ui-plus test:  ✓ tests/client/i18n/locales.spec.ts (17 tests) 5ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/register-render.spec.ts (8 tests) 30ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/ui-plus-settings-card.spec.tsx (14 tests) 70ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/register.spec.ts (7 tests) 68ms
packages/dsh-ui-plus test: stderr | tests/client/components/badge/model-badge.spec.tsx > ModelBadge：会话切换 > 复制成功后切会话回到默认态，不残留对勾与播报
packages/dsh-ui-plus test: Warning: An update to ModelBadge inside a test was not wrapped in act(...).
packages/dsh-ui-plus test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-ui-plus test: act(() => {
packages/dsh-ui-plus test:   /* fire events that update state */
packages/dsh-ui-plus test: });
packages/dsh-ui-plus test: /* assert on the output */
packages/dsh-ui-plus test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-ui-plus test:     at ModelBadge (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/src/client/components/badge/model-badge.tsx:104:10)
packages/dsh-ui-plus test:  ✓ tests/client/components/badge/model-badge.spec.tsx (32 tests) 131ms
packages/dsh-ui-plus test: stderr | tests/smoke.spec.ts > 入口模型徽章门控与目录注入（4.1） > 入口把目录读取器与目录变化订阅器接到徽章上：按会话取值，目录晚到即自愈（需求 1.1）
packages/dsh-ui-plus test: Warning: An update to ModelBadge inside a test was not wrapped in act(...).
packages/dsh-ui-plus test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-ui-plus test: act(() => {
packages/dsh-ui-plus test:   /* fire events that update state */
packages/dsh-ui-plus test: });
packages/dsh-ui-plus test: /* assert on the output */
packages/dsh-ui-plus test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-ui-plus test:     at ModelBadge (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/src/client/components/badge/model-badge.tsx:104:10)
packages/dsh-ui-plus test:     at ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/src/client/index.ts:222:23
packages/dsh-ui-plus test:  ✓ tests/smoke.spec.ts (24 tests) 58ms
packages/dsh-ui-plus test:  Test Files  15 passed (15)
packages/dsh-ui-plus test:       Tests  222 passed (222)
packages/dsh-ui-plus test:    Start at  17:03:02
packages/dsh-ui-plus test:    Duration  1.31s (transform 3.51s, setup 0ms, import 4.50s, tests 552ms, environment 3.87s)
packages/dsh-ui-plus test: Done
packages/dsh-session-notification test:  ✓ tests/client/behaviors/e2e-playback.spec.ts (15 tests) 1329ms
packages/dsh-session-notification test:      ✓ E1 运行转空闲 → 恰好一次 play(completed, { volume })（含类别与配置音量）  1086ms
packages/dsh-session-notification test:  ✓ tests/client/components/settings/settings.spec.tsx (26 tests) 317ms
packages/dsh-session-notification test:  Test Files  18 passed (18)
packages/dsh-session-notification test:       Tests  261 passed (261)
packages/dsh-session-notification test:    Start at  17:03:01
packages/dsh-session-notification test:    Duration  2.35s (transform 9.14s, setup 0ms, import 7.49s, tests 6.20s, environment 502ms)
packages/dsh-session-notification test: Done
packages/dsh-git-worktree test:  ✓ tests/behaviors/smoke.spec.ts (14 tests) 12805ms
packages/dsh-git-worktree test:      ✓ create → list → status → finish → bringBack (MAIN_DIRTY reject → success) → carry → remove (IN_USE / NOT_OWNER / --force) → prune  2320ms
packages/dsh-git-worktree test:      ✓ create "manifest" → INVALID_NAME (no checkout or manifest side effects)  518ms
packages/dsh-git-worktree test:      ✓ create "manifest.json" → INVALID_NAME (no side effects)  835ms
packages/dsh-git-worktree test:      ✓ checkout path is under .dsh/worktree/  1611ms
packages/dsh-git-worktree test:      ✓ .gitignore is idempotent (second create does not duplicate /.dsh)  1640ms
packages/dsh-git-worktree test:      ✓ list 与 git worktree list --porcelain 交叉一致，dirty 随改动翻转  1366ms
packages/dsh-git-worktree test:      ✓ POST worktrees handler 直调：返回 WorktreeListResult，与 mgr.list 一致  791ms
packages/dsh-git-worktree test:      ✓ POST branches handler 直调：返回分支列表，current/checkedOut 与 git 交叉一致  869ms
packages/dsh-git-worktree test:      ✓ /manage 分类一致：main/healthy/unmanaged/stale/orphan rows 与 porcelain/mgr.list 交叉一致  1379ms
packages/dsh-git-worktree test:      ✓ /admin/prune 整仓清理：stale+ghost → prune → porcelain 无 prunable + manifest 幽灵清 + 二次调用幂等（0 动作）  488ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/manager.spec.ts (120 tests) 36446ms
packages/dsh-git-worktree test:      ✓ main+feature 分支：current 恰 1、checkedOut 含主分支与 checkout 分支、排序字节序  601ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: ""  336ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "/"  303ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a/"  301ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a b"  363ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a\tb"  790ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a~b"  899ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a^b"  514ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a:b"  524ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a?b"  658ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a*b"  441ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a[b"  319ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "manifest"  398ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "manifest.json"  362ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "foo."  505ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a."  302ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: ".dsh"  365ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "x"  710ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "feature/login"  780ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "refactor/logging"  867ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "v1.2.3"  364ms
packages/dsh-git-worktree test:      ✓ two consecutive creates → /.dsh line exactly 1  349ms
packages/dsh-git-worktree test:      ✓ has foo.dsh.bak / .dshrc → unchanged (loose semantics negative)  347ms
packages/dsh-git-worktree test:      ✓ full lifecycle: create → list → status → finish → bringBack → remove → prune  735ms
packages/dsh-git-worktree test:      ✓ bringBack rejects when main workspace is dirty (MAIN_DIRTY)  391ms
packages/dsh-git-worktree test:      ✓ 同 path 两条记录：/worktrees 仍逐条返回（badge 依赖），/manage 去重为 1 行（v0.8.0 01）  344ms
packages/dsh-git-worktree test:      ✓ throws LOCK_TIMEOUT when lock is held  5162ms
packages/dsh-git-worktree test:      ✓ main-root：主行(isMain/main) + 受管 healthy + 外部未受管 unmanaged，命名空间/清单标志齐全  322ms
packages/dsh-git-worktree test:      ✓ worktree-root：linked worktree 根调用 → state worktree-root，rows 与主根调用一致  408ms
packages/dsh-git-worktree test:      ✓ locked：git worktree lock 后 → status locked-overlay + locked true  313ms
packages/dsh-git-worktree test:      ✓ 与 manager.list 交叉一致：healthy 行 name/path/branch 对齐 list 输出  327ms
packages/dsh-git-worktree test:      ✓ createdAt 缺失视为最晚 → 返回缺 createdAt 那条（compareByCreatedAt 既有口径）  348ms
packages/dsh-git-worktree test:  Test Files  40 passed (40)
packages/dsh-git-worktree test:       Tests  913 passed (913)
packages/dsh-git-worktree test:    Start at  17:02:49
packages/dsh-git-worktree test:    Duration  38.80s (transform 20.29s, setup 0ms, import 28.76s, tests 71.11s, environment 10.29s)
packages/dsh-git-worktree test: Done

=== build ===
Scope: 9 of 10 workspace projects
packages/dsh-cost-panel build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-figma-mcp build$ tsc -p tsconfig.build.json && tsdown && node scripts/verify-skill-bundle.mjs
packages/dsh-open-design-mcp build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-git-worktree build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-figma-mcp build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-figma-mcp build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-figma-mcp/tsdown.config.ts
packages/dsh-figma-mcp build: (node:20457) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=2b4a43e7-a29a-4664-be05-795d93bc1460 is not specified and it doesn't parse as CommonJS.
packages/dsh-figma-mcp build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-figma-mcp build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-figma-mcp build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] entry: src/index.ts
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] target: es2024
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] tsconfig: tsconfig.json
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] entry: src/client/index.ts
packages/dsh-figma-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] target: node22.19.0
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] tsconfig: tsconfig.json
packages/dsh-figma-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-figma-mcp build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-figma-mcp build: ℹ Build start
packages/dsh-figma-mcp build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-figma-mcp build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-figma-mcp build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] [ESM] lib/index.js  82.62 kB │ gzip: 27.41 kB
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] [ESM] 1 files, total: 82.62 kB
packages/dsh-figma-mcp build: ✔ [@heavenzhen999/dsh-figma-mcp] Build complete in 58ms
packages/dsh-open-design-mcp build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] [CJS] lib/client.js       98.00 kB │ gzip: 32.78 kB
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] [CJS] lib/client.js.map  176.13 kB │ gzip: 56.17 kB
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] [CJS] 2 files, total: 274.13 kB
packages/dsh-figma-mcp build: ✔ [@heavenzhen999/dsh-figma-mcp/client] Build complete in 64ms
packages/dsh-open-design-mcp build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-design-mcp/tsdown.config.ts
packages/dsh-open-design-mcp build: (node:20466) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=1919f9a7-77d5-4def-9ad4-a88d2b0956f1 is not specified and it doesn't parse as CommonJS.
packages/dsh-open-design-mcp build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-open-design-mcp build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-open-design-mcp build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] entry: src/index.ts
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] target: es2024
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] tsconfig: tsconfig.json
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] entry: src/client/index.ts
packages/dsh-open-design-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-figma-mcp build: [verify-skill-bundle] 通过：SKILL.md 已随包、files 覆盖、产物侧路径指回包根
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] target: node22.19.0
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] tsconfig: tsconfig.json
packages/dsh-open-design-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-design-mcp build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-open-design-mcp build: ℹ Build start
packages/dsh-open-design-mcp build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-open-design-mcp build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-open-design-mcp build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-figma-mcp build: Done
packages/dsh-open-in-editor build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] [ESM] lib/index.js  53.25 kB │ gzip: 19.91 kB
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] [ESM] 1 files, total: 53.25 kB
packages/dsh-open-design-mcp build: ✔ [@heavenzhen999/dsh-open-design-mcp] Build complete in 24ms
packages/dsh-git-worktree build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] [CJS] lib/client.js      127.33 kB │ gzip: 41.26 kB
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] [CJS] lib/client.js.map  226.92 kB │ gzip: 71.18 kB
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] [CJS] 2 files, total: 354.25 kB
packages/dsh-open-design-mcp build: ✔ [@heavenzhen999/dsh-open-design-mcp/client] Build complete in 37ms
packages/dsh-open-design-mcp build: Done
packages/dsh-prompt-hub build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-git-worktree build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/tsdown.config.ts
packages/dsh-git-worktree build: (node:20474) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=343c53b2-2df8-487d-b569-4ea3c43b4275 is not specified and it doesn't parse as CommonJS.
packages/dsh-git-worktree build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-git-worktree build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-git-worktree build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] entry: src/index.ts
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] target: es2024
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] tsconfig: tsconfig.json
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] entry: src/client/index.ts
packages/dsh-git-worktree build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] target: node22.19.0
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] tsconfig: tsconfig.json
packages/dsh-git-worktree build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-git-worktree build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-git-worktree build: ℹ Build start
packages/dsh-git-worktree build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-git-worktree build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-git-worktree build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] [ESM] lib/index.js  107.26 kB │ gzip: 31.73 kB
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] [ESM] 1 files, total: 107.26 kB
packages/dsh-git-worktree build: ✔ [@heavenzhen999/dsh-git-worktree] Build complete in 31ms
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] [CJS] lib/client.js      236.26 kB │ gzip:  71.77 kB
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] [CJS] lib/client.js.map  410.45 kB │ gzip: 122.48 kB
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] [CJS] 2 files, total: 646.71 kB
packages/dsh-git-worktree build: ✔ [@heavenzhen999/dsh-git-worktree/client] Build complete in 45ms
packages/dsh-git-worktree build: Done
packages/dsh-session-notification build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-cost-panel build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-cost-panel build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-cost-panel/tsdown.config.ts
packages/dsh-cost-panel build: (node:20517) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=1350dfca-dc9b-4bd8-a118-56e24ee12133 is not specified and it doesn't parse as CommonJS.
packages/dsh-cost-panel build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-cost-panel build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-cost-panel build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] entry: src/index.ts
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] target: es2024
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] tsconfig: tsconfig.json
packages/dsh-cost-panel build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] entry: src/client/index.ts
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] target: node22.19.0
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] tsconfig: tsconfig.json
packages/dsh-cost-panel build: ℹ Build start
packages/dsh-cost-panel build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-cost-panel build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-cost-panel build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-cost-panel build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-cost-panel build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] [ESM] lib/index.js  265.45 kB │ gzip: 85.89 kB
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] [ESM] 1 files, total: 265.45 kB
packages/dsh-cost-panel build: ✔ [@heavenzhen999/dsh-cost-panel] Build complete in 50ms
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] [CJS] lib/client.js      294.55 kB │ gzip:  91.29 kB
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] [CJS] lib/client.js.map  543.07 kB │ gzip: 165.75 kB
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] [CJS] 2 files, total: 837.62 kB
packages/dsh-cost-panel build: ✔ [@heavenzhen999/dsh-cost-panel/client] Build complete in 71ms
packages/dsh-cost-panel build: Done
packages/dsh-ui-plus build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-prompt-hub build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-session-notification build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-open-in-editor build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-prompt-hub build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/tsdown.config.ts
packages/dsh-prompt-hub build: (node:20576) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=cac62c6f-cb40-47fb-886f-3900946f2acc is not specified and it doesn't parse as CommonJS.
packages/dsh-prompt-hub build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-prompt-hub build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-prompt-hub build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] entry: src/index.ts
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] target: es2024
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] tsconfig: tsconfig.json
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] entry: src/client/index.ts
packages/dsh-prompt-hub build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] target: node22.19.0
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] tsconfig: tsconfig.json
packages/dsh-prompt-hub build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-prompt-hub build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-prompt-hub build: ℹ Build start
packages/dsh-prompt-hub build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-prompt-hub build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-prompt-hub build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-session-notification build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-session-notification/tsdown.config.ts
packages/dsh-session-notification build: (node:20577) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=a4861b3c-b446-4a0f-b821-ba4af9b36cb6 is not specified and it doesn't parse as CommonJS.
packages/dsh-session-notification build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-session-notification build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-session-notification build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] entry: src/client/index.ts
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] target: node22.19.0
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] tsconfig: tsconfig.json
packages/dsh-session-notification build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-session-notification build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] entry: src/index.ts
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] target: es2024
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] tsconfig: tsconfig.json
packages/dsh-session-notification build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-session-notification build: ℹ Build start
packages/dsh-session-notification build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-session-notification build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-session-notification build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] [ESM] lib/index.js  46.22 kB │ gzip: 17.31 kB
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] [ESM] 1 files, total: 46.22 kB
packages/dsh-prompt-hub build: ✔ [@heavenzhen999/dsh-prompt-hub] Build complete in 21ms
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] [ESM] lib/index.js  13.01 kB │ gzip: 5.80 kB
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] [ESM] 1 files, total: 13.01 kB
packages/dsh-session-notification build: ✔ [@heavenzhen999/dsh-session-notification] Build complete in 19ms
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] [CJS] lib/client.js      118.12 kB │ gzip: 40.08 kB
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] [CJS] lib/client.js.map  226.22 kB │ gzip: 72.17 kB
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] [CJS] 2 files, total: 344.34 kB
packages/dsh-session-notification build: ✔ [@heavenzhen999/dsh-session-notification/client] Build complete in 29ms
packages/dsh-open-in-editor build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-in-editor/tsdown.config.ts
packages/dsh-open-in-editor build: (node:20592) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=38b5e423-e3bb-4d30-afdf-0237b377b949 is not specified and it doesn't parse as CommonJS.
packages/dsh-open-in-editor build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-open-in-editor build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-open-in-editor build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] entry: src/index.ts
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] target: es2024
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] tsconfig: tsconfig.json
packages/dsh-open-in-editor build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] entry: src/client/index.ts
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] [CJS] lib/client.js      186.52 kB │ gzip:  59.61 kB
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] [CJS] lib/client.js.map  351.79 kB │ gzip: 111.20 kB
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] [CJS] 2 files, total: 538.30 kB
packages/dsh-prompt-hub build: ✔ [@heavenzhen999/dsh-prompt-hub/client] Build complete in 40ms
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] target: node22.19.0
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] tsconfig: tsconfig.json
packages/dsh-open-in-editor build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-in-editor build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-open-in-editor build: ℹ Build start
packages/dsh-open-in-editor build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-open-in-editor build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-open-in-editor build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-session-notification build: Done
packages/dsh-prompt-hub build: Done
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] [ESM] lib/index.js  92.66 kB │ gzip: 30.90 kB
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] [ESM] 1 files, total: 92.66 kB
packages/dsh-open-in-editor build: ✔ [@heavenzhen999/dsh-open-in-editor] Build complete in 24ms
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] [CJS] lib/client.js      185.87 kB │ gzip:  59.59 kB
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] [CJS] lib/client.js.map  333.49 kB │ gzip: 102.52 kB
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] [CJS] 2 files, total: 519.37 kB
packages/dsh-open-in-editor build: ✔ [@heavenzhen999/dsh-open-in-editor/client] Build complete in 34ms
packages/dsh-open-in-editor build: Done
packages/dsh-ui-plus build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-ui-plus build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/tsdown.config.ts
packages/dsh-ui-plus build: (node:20600) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=1d7e7e76-0178-444e-bb74-b696e7503f56 is not specified and it doesn't parse as CommonJS.
packages/dsh-ui-plus build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-ui-plus build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-ui-plus build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] entry: src/index.ts
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] target: es2024
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] tsconfig: tsconfig.json
packages/dsh-ui-plus build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] entry: src/client/index.ts
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] target: node22.19.0
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] tsconfig: tsconfig.json
packages/dsh-ui-plus build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-ui-plus build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-ui-plus build: ℹ Build start
packages/dsh-ui-plus build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-ui-plus build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-ui-plus build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] [ESM] lib/index.js  3.92 kB │ gzip: 2.10 kB
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] [ESM] 1 files, total: 3.92 kB
packages/dsh-ui-plus build: ✔ [@heavenzhen999/dsh-ui-plus] Build complete in 13ms
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] [CJS] lib/client.js      108.64 kB │ gzip: 37.69 kB
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] [CJS] lib/client.js.map  197.88 kB │ gzip: 64.18 kB
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] [CJS] 2 files, total: 306.52 kB
packages/dsh-ui-plus build: ✔ [@heavenzhen999/dsh-ui-plus/client] Build complete in 26ms
packages/dsh-ui-plus build: Done

ok   lint
ok   fmt:check
FAIL check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 失败（1/9 项）
[ELIFECYCLE] Command failed with exit code 1.

# exit: 1
```

# exit: 1

## 追补全量（两处文字订正后重跑）

按 15.2「证据产生之后代码有改动则重跑后再判」，本笔对两处事实偏差做订正后重跑全量：

- `design.md:508`：effect 第一实参原写「同样按闭包判」，与 `tasks.md:94`、`R-1-HS-CFG-3` 判定方式行、门禁表、实现四处口径相反（只第二实参 disposer 进判定面）——改为「属当次消费、不判（只有第二实参 disposer 进判定面）」。
- `docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-6` **负例复验**行：探针例数由 17 改为实测的 19。

重跑 `pnpm check:all`（HEAD `101c004b`）读数与主证据一致：9 项中 8 项 ok，唯一 FAIL 仍是 `check:repo` 的基线 `R-1-CM-RT-14`；`check:standards` ok（19 族 / 143 条 / 31 登记）、`check:gate` / `check:git` / `typecheck` / `test` / `build` / `fmt:check` 全 ok。结论不变：`GO`（`FEATURE_GO`，未满足需求 0/12）。

```text
$ node scripts/check-all.mjs

=== lint ===

=== fmt:check ===
Checking formatting...

All matched files use the correct format.
Finished in 38ms on 719 files using 12 threads.

=== check:repo ===
packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出
check:repo失败（1 处）

=== check:standards ===
check:standards通过（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）

=== check:gate ===
check:gate通过（9 个步骤）

=== check:git ===
check:git通过（最近提交「chore(20261206-gate-parity): 任务 15 收尾 — 全量证据、完成断言与证据落盘」）

=== typecheck ===
Scope: 9 of 10 workspace projects
packages/dsh-plugin-shared typecheck$ tsc --noEmit
packages/dsh-plugin-shared typecheck: Done
packages/dsh-open-design-mcp typecheck$ tsc --noEmit
packages/dsh-figma-mcp typecheck$ tsc --noEmit
packages/dsh-git-worktree typecheck$ tsc --noEmit
packages/dsh-cost-panel typecheck$ tsc --noEmit
packages/dsh-open-design-mcp typecheck: Done
packages/dsh-open-in-editor typecheck$ tsc --noEmit
packages/dsh-figma-mcp typecheck: Done
packages/dsh-prompt-hub typecheck$ tsc --noEmit
packages/dsh-git-worktree typecheck: Done
packages/dsh-session-notification typecheck$ tsc --noEmit
packages/dsh-cost-panel typecheck: Done
packages/dsh-ui-plus typecheck$ tsc --noEmit
packages/dsh-open-in-editor typecheck: Done
packages/dsh-session-notification typecheck: Done
packages/dsh-prompt-hub typecheck: Done
packages/dsh-ui-plus typecheck: Done

=== test ===
Scope: 9 of 10 workspace projects
packages/dsh-plugin-shared test$ vitest run
packages/dsh-plugin-shared test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-plugin-shared test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-plugin-shared test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-plugin-shared test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-plugin-shared test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-plugin-shared
packages/dsh-plugin-shared test:  ✓ tests/client/shell-css-consistency.spec.ts (4 tests) 24ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/config-field-specs.spec.ts (35 tests) 15ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/status-tier.spec.ts (4 tests) 4ms
packages/dsh-plugin-shared test:  ✓ tests/client/contracts/slot-names.spec.ts (11 tests) 2ms
packages/dsh-plugin-shared test:  ✓ tests/version.spec.ts (7 tests) 4ms
packages/dsh-plugin-shared test:  ✓ tests/host/http.spec.ts (10 tests) 5ms
packages/dsh-plugin-shared test:  ✓ tests/client/behaviors/plugins-config-slot.spec.ts (8 tests) 8ms
packages/dsh-plugin-shared test:  ✓ tests/client/behaviors/menu-cell.spec.ts (10 tests) 14ms
packages/dsh-plugin-shared test:  ✓ tests/host/dsh-home.spec.ts (5 tests) 2ms
packages/dsh-plugin-shared test:  ✓ tests/host/loopback.spec.ts (13 tests) 4ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/settings-reset-button.spec.tsx (5 tests) 20ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/base/setting-row.spec.tsx (7 tests) 27ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/base/select.spec.tsx (10 tests) 62ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/boolean-only-settings-card.spec.tsx (7 tests) 32ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/shell-text.spec.ts (3 tests) 3ms
packages/dsh-plugin-shared test:  ✓ tests/host/error-message.spec.ts (7 tests) 2ms
packages/dsh-plugin-shared test:  ✓ tests/host/text.spec.ts (6 tests) 3ms
packages/dsh-plugin-shared test:  ✓ tests/divider-rules.spec.ts (2 tests) 2ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/settings-field-row.spec.tsx (67 tests) 67ms
packages/dsh-plugin-shared test:  ✓ tests/client/components/settings/plugin-config-page.spec.tsx (28 tests) 50ms
packages/dsh-plugin-shared test:  Test Files  20 passed (20)
packages/dsh-plugin-shared test:       Tests  249 passed (249)
packages/dsh-plugin-shared test:    Start at  17:16:00
packages/dsh-plugin-shared test:    Duration  886ms (transform 1.19s, setup 0ms, import 1.90s, tests 350ms, environment 3.24s)
packages/dsh-plugin-shared test: Done
packages/dsh-figma-mcp test$ vitest run
packages/dsh-cost-panel test$ vitest run
packages/dsh-git-worktree test$ vitest run
packages/dsh-open-design-mcp test$ vitest run
packages/dsh-open-design-mcp test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-open-design-mcp test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-open-design-mcp test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-git-worktree test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-git-worktree test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-git-worktree test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-open-design-mcp test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-cost-panel test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-cost-panel test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-figma-mcp test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-figma-mcp test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-figma-mcp test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-git-worktree test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-figma-mcp test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-open-design-mcp test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-design-mcp
packages/dsh-git-worktree test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree
packages/dsh-cost-panel test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-cost-panel
packages/dsh-figma-mcp test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-figma-mcp
packages/dsh-figma-mcp test:  ✓ tests/shared/protocol.spec.ts (11 tests) 15ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/mount.spec.ts (16 tests) 7ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/probe.spec.ts (10 tests) 63ms
packages/dsh-figma-mcp test:  ✓ tests/tools/shared/tool-map.spec.ts (195 tests) 110ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/skill.spec.ts (14 tests) 180ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/probe.spec.ts (10 tests) 93ms
packages/dsh-figma-mcp test:  ✓ tests/tools/skill-bundle.spec.ts (12 tests) 8ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/bridge-client.spec.ts (20 tests) 182ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/config.spec.ts (14 tests) 14ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/session-port.spec.ts (26 tests) 7ms
packages/dsh-figma-mcp test:  ✓ tests/client/i18n/locales.spec.ts (6 tests) 7ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/autodetect.spec.ts (25 tests) 10ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/cross-component.spec.ts (4 tests) 18ms
packages/dsh-figma-mcp test:  ✓ tests/version.spec.ts (3 tests) 28ms
packages/dsh-open-design-mcp test:  ✓ tests/routes/index.spec.ts (23 tests) 109ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/card-api.spec.ts (4 tests) 23ms
packages/dsh-cost-panel test:  ✓ tests/tools/residual-scan.spec.ts (18 tests) 1164ms
packages/dsh-cost-panel test:      ✓ 现行语境零命中，且已下线说明至少保留一处  405ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/figma-mcp-fields.spec.ts (12 tests) 7ms
packages/dsh-figma-mcp test:  ✓ tests/routes/index.spec.ts (10 tests) 9ms
packages/dsh-figma-mcp test:  ✓ tests/behaviors/skill-contract.spec.ts (9 tests) 8ms
packages/dsh-figma-mcp test:  ✓ tests/bundle-entry-id.spec.ts (3 tests) 5ms
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/config-page-keys.spec.ts (5 tests) 4ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/draft-invalid-route.spec.ts (3 tests) 9ms
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > · 工具定义常驻成本预算（≤ 16,384 字节） > 5 个工具的 parameters 字节数总和在上限内（实测值打印）
packages/dsh-figma-mcp test: [S7] 5 个 facade 工具 parameters 合计 6677 字节（上限 16384）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > · 工具定义常驻成本预算（≤ 16,384 字节） > 注入负例：给一个参数追加超长 description 后，同一断言 FAIL 并打印超限字节数
packages/dsh-figma-mcp test: [S7 负例] baseline=6677（单工具 191）inflated=26694（上限 16384）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数说明 · 只保留三类硬约束（1.2、6.4） > 白名单外参数不带 description，也不含任何中文说明
packages/dsh-figma-mcp test: [2.1] 白名单外违规点 0 个（示例：）；声明合计 6958 字符
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 预算测量契约 · measureToolDeclarations > 瘦身后合计低于改动前基线 10,123（实测值与 7,000 收口门一并打印）
packages/dsh-figma-mcp test: [2.1] 5 个工具声明合计 6958 字符（基线 10123，距 7,000 收口门 -42）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 工具说明去重 · 前置语只保留一处（1.1、2.2） > PREREQUISITE 在 5 个工具 description 中出现次数 ≤ 1
packages/dsh-figma-mcp test: [2.2] 前置语出现 1 次（figma_status），5 个工具说明合计 226 字符
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 工具说明去重 · 前置语只保留一处（1.1、2.2） > 前置语只留一处后：5 个工具说明合计 ≤ 240 字符（自设门），每句仍非空且互不相同（用途可区分）
packages/dsh-figma-mcp test: [2.2] 5 个工具说明合计 226 字符（自设门上界 240）
packages/dsh-figma-mcp test: [2.2] 5 个工具声明合计 6958 字符（硬界 7,000，由 2.3 断言）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4） > 每个工具的参数属性集合与 1.2 基线名单逐项相等（无新增、无删除、无改名）
packages/dsh-figma-mcp test: [2.3] 参数属性集合逐项比对通过：5 个工具合计 95 项、去重并集 86 个（1.2 基线 95 / 86）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4） > kind 取值集合与 1.2 基线一致：编辑 74 / 读取 31 / 删除 8，且与 tool-map 常量逐字相同
packages/dsh-figma-mcp test: [2.3] figma_edit kind 取值 74 个（1.2 基线 74）
packages/dsh-figma-mcp test: [2.3] figma_read kind 取值 31 个（1.2 基线 31）
packages/dsh-figma-mcp test: [2.3] figma_delete kind 取值 8 个（1.2 基线 8）
packages/dsh-figma-mcp test: stdout | tests/tools/tool-registry.spec.ts > 参数回归断言 · 与 1.2 基线逐项比对（1.2、6.1、6.4） > 5 个工具声明合计 ≤ 7,000 字符——需求 1.1 的硬界
packages/dsh-figma-mcp test: [2.3] 5 个工具声明合计 6958 字符（硬界 7000，余量 42）
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/registration.spec.ts (11 tests) 6ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/status-tone.spec.ts (8 tests) 8ms
packages/dsh-figma-mcp test:  ✓ tests/tools/index.spec.ts (22 tests) 114ms
packages/dsh-figma-mcp test:  ✓ tests/tools/tool-registry.spec.ts (67 tests) 226ms
packages/dsh-git-worktree test:  ✓ tests/tools/output-schema.spec.ts (3 tests) 1285ms
packages/dsh-git-worktree test:      ✓ registerTools 注册 3 个工具且不抛错（回归：createdBy 不得为 {}）  1283ms
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/locales.spec.ts (6 tests) 75ms
packages/dsh-open-design-mcp test:  ✓ tests/client/client-index.spec.ts (7 tests) 14ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/register.spec.ts (4 tests) 7ms
packages/dsh-git-worktree test: stderr | tests/client/components/panels/manager-modal.spec.tsx > WorktreeManagerModal > 加载成功 list：repo 名 + 逐行渲染（name/path/tag/操作按钮 per 操作表）
packages/dsh-git-worktree test: Warning: Received `true` for a non-boolean attribute `active`.
packages/dsh-git-worktree test: If you want to write it to the DOM, pass a string instead: active="true" or active={value.toString()}.
packages/dsh-git-worktree test:     at span
packages/dsh-git-worktree test:     at Pill (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/tests/stubs/ui-primitives.ts:304:17)
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at td
packages/dsh-git-worktree test:     at tr
packages/dsh-git-worktree test:     at tbody
packages/dsh-git-worktree test:     at table
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at div
packages/dsh-git-worktree test:     at Modal (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/tests/stubs/ui-primitives.ts:237:18)
packages/dsh-git-worktree test:     at WorktreeManagerModal (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:177:10)
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/assembly.spec.ts (21 tests) 8ms
packages/dsh-open-design-mcp test:  ✓ tests/shared/contracts.spec.ts (16 tests) 8ms
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test: Error: Uncaught [Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.]
packages/dsh-git-worktree test:     at reportException (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/helpers/runtime-script-errors.js:66:24)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:353:9)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:104:17)
packages/dsh-git-worktree test:     at HTMLUnknownElement.dispatchEvent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventTarget.js:241:34)
packages/dsh-git-worktree test:     at Object.invokeGuardedCallbackDev (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4213:16)
packages/dsh-git-worktree test:     at invokeGuardedCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4277:31)
packages/dsh-git-worktree test:     at beginWork$1 (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:27490:7)
packages/dsh-git-worktree test:     at performUnitOfWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:26599:12) Error: Objects are not valid as a React child (found: object with keys {nope}). If you meant to render a collection of children, use an array instead.
packages/dsh-git-worktree test:     at throwOnInvalidObjectType (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:13123:9)
packages/dsh-git-worktree test:     at reconcileChildFibers (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:14064:7)
packages/dsh-git-worktree test:     at reconcileChildren (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19186:28)
packages/dsh-git-worktree test:     at updateHostComponent (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:19953:3)
packages/dsh-git-worktree test:     at beginWork (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:21657:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callCallback (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/react-dom@18.3.1_react@18.3.1/node_modules/react-dom/cjs/react-dom.development.js:4164:14)
packages/dsh-git-worktree test:     at HTMLUnknownElement.callTheUserObjectsOperation (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/generated/EventListener.js:26:30)
packages/dsh-git-worktree test:     at innerInvokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:350:25)
packages/dsh-git-worktree test:     at invokeEventListeners (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:286:3)
packages/dsh-git-worktree test:     at HTMLUnknownElementImpl._dispatch (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/node_modules/.pnpm/jsdom@26.0.0_supports-color@7.1.0/node_modules/jsdom/lib/jsdom/living/events/EventTarget-impl.js:233:9)
packages/dsh-open-design-mcp test:  ✓ tests/shared/paste.spec.ts (14 tests) 5ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/card-api.spec.ts (4 tests) 4ms
packages/dsh-git-worktree test:  ✓ tests/client/components/badge/badge.spec.tsx (32 tests) 573ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/for-each-ref.spec.ts (6 tests) 562ms
packages/dsh-git-worktree test:      ✓ 当前分支首字符 *，非当前为空格；每行恰 3 NUL 字段  559ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/config.spec.ts (12 tests) 4ms
packages/dsh-open-design-mcp test:  ✓ tests/behaviors/status.spec.ts (10 tests) 5ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/probe-result-css.spec.ts (19 tests) 49ms
packages/dsh-open-design-mcp test:  ✓ tests/version.spec.ts (5 tests) 6ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/card-model.spec.ts (13 tests) 8ms
packages/dsh-open-design-mcp test: stdout | tests/client/i18n/copy-audit.spec.ts > 文案字典命中率（需求 11.1） > 分子 = 分母：59 / 59 条能在包字典 zh 逐条查到，en 侧同样齐备
packages/dsh-open-design-mcp test: [copy-audit] dsh-open-design-mcp 字典命中率 59/59（键 59 / 字面量 0）
packages/dsh-open-design-mcp test: stdout | tests/client/i18n/copy-audit.spec.ts > 无拼句（需求 11.3） > 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
packages/dsh-open-design-mcp test: [copy-audit] dsh-open-design-mcp 拼句命中 1 条（存量期望 1 / 新增 0）
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/parse-preview.spec.tsx (8 tests) 457ms
packages/dsh-figma-mcp test:  ✓ tests/client/components/settings/figma-mcp-settings-card.spec.tsx (29 tests) 691ms
packages/dsh-figma-mcp test:  Test Files  20 passed (20)
packages/dsh-figma-mcp test:       Tests  487 passed (487)
packages/dsh-figma-mcp test:    Start at  17:16:01
packages/dsh-figma-mcp test:    Duration  4.02s (transform 10.42s, setup 0ms, import 14.37s, tests 1.71s, environment 1.06s)
packages/dsh-git-worktree test:  ✓ tests/client/components/base/components.spec.tsx (35 tests) 929ms
packages/dsh-open-design-mcp test:  ✓ tests/client/i18n/copy-audit.spec.ts (21 tests) 79ms
packages/dsh-figma-mcp test: Done
packages/dsh-open-in-editor test$ vitest run
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/register.spec.tsx (10 tests) 735ms
packages/dsh-open-design-mcp test:      ✓ 页面框架文案走包字典：en 下底部保存键显示 Save（不落共享包的中文兜底）  395ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/git.spec.ts (6 tests) 276ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/probe-result.spec.tsx (16 tests) 942ms
packages/dsh-open-design-mcp test:      ✓ 测试入口点一次发唯一一次 POST /test 并进入进行中  414ms
packages/dsh-git-worktree test:  ✓ tests/client/components/menu/fork-entry-menu.spec.tsx (23 tests) 1284ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/parameters-section.spec.tsx (17 tests) 1008ms
packages/dsh-open-design-mcp test:      ✓ 点「恢复默认」只复位草稿：编辑区回空、actions.reset 收到字段名，不写配置  320ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/worktree-list.spec.ts (27 tests) 2986ms
packages/dsh-git-worktree test:      ✓ 新建分支 — 主 worktree 第一，第二条 branch 完整 ref  397ms
packages/dsh-git-worktree test:      ✓ detached — detached=true、branch=null  394ms
packages/dsh-git-worktree test:      ✓ locked 带 reason — locked=true（宽容：不校验 reason 内容）  403ms
packages/dsh-git-worktree test:      ✓ locked 无 reason — locked=true  410ms
packages/dsh-git-worktree test:      ✓ prunable — 删 checkout 目录后条目 prunable 匹配（宽容断言）  491ms
packages/dsh-git-worktree test:      ✓ 顺序 — linked worktree 内执行，主 worktree 仍第一  409ms
packages/dsh-git-worktree test:      ✓ decorate 真实输出 — 受管前缀命中 managed=true，普通 linked managed=false  477ms
packages/dsh-open-in-editor test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-open-in-editor test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-open-in-editor test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-open-in-editor test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-open-in-editor test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-in-editor
packages/dsh-cost-panel test:  ✓ tests/client/client-inject.spec.ts (12 tests) 2079ms
packages/dsh-cost-panel test:      ✓ G1 正向: inject 精确等于 W6 接线后 apply 与槽注册帮助函数消费的服务集合  1863ms
packages/dsh-git-worktree test:  ✓ tests/client/client-index.spec.ts (66 tests) 1186ms
packages/dsh-open-design-mcp test:  ✓ tests/client/components/settings/settings-card.spec.tsx (35 tests) 1611ms
packages/dsh-open-design-mcp test:      ✓ 测试按钮与状态展示分两行：按钮在验证段自己的行里，状态展示在状态段  387ms
packages/dsh-open-design-mcp test:  Test Files  25 passed (25)
packages/dsh-open-design-mcp test:       Tests  323 passed (323)
packages/dsh-open-design-mcp test:    Start at  17:16:01
packages/dsh-open-design-mcp test:    Duration  5.17s (transform 15.40s, setup 0ms, import 23.53s, tests 5.27s, environment 4.96s)
packages/dsh-cost-panel test:  ✓ tests/behaviors/scaffold.spec.ts (16 tests) 4003ms
packages/dsh-cost-panel test:        ✓ name is cost-panel  4000ms
packages/dsh-open-design-mcp test: Done
packages/dsh-prompt-hub test$ vitest run
packages/dsh-cost-panel test:  ✓ tests/behaviors/discovery-convergence.spec.ts (2 tests) 3510ms
packages/dsh-cost-panel test:      ✓ R1 装配面只构造一个探针实例，调度器取数不另建第二个来源  3481ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/fork-inherit.spec.ts (16 tests) 599ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/channel-members-e2e.spec.ts (3 tests) 2291ms
packages/dsh-cost-panel test:      ✓ 候选与不可选互斥且互补；建实例后首轮取数只打两条候选通道，读数与阈值各自落到自己的实例上  2224ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/instances-integration.spec.ts (10 tests) 3618ms
packages/dsh-cost-panel test:      ✓ 创建：响应回声新实例，随后 /state 出现同一实例，旧实例逐字节不变  3502ms
packages/dsh-git-worktree test:  ✓ tests/routes/index.spec.ts (72 tests) 2298ms
packages/dsh-git-worktree test:      ✓ manager.list 与 porcelain 交叉一致，dirty 随改动翻转，未托管并入  1112ms
packages/dsh-git-worktree test:      ✓ /admin/remove（body 无 createdBy）+ 同 path 两条绑定记录 → 该 path 记录清零、checkout 拆除一次  1152ms
packages/dsh-git-worktree test:  ✓ tests/client/legacy-menu.spec.tsx (20 tests) 1522ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/credential-chain.spec.ts (12 tests) 3248ms
packages/dsh-cost-panel test:      ✓ B1：自定义 ref 经 credentials 解析 → 余额请求带 Bearer <解析值>，明文不进响应/日志  2913ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/apply.spec.ts (14 tests) 3253ms
packages/dsh-cost-panel test:      ✓ 提交新 warnThreshold → /state 的 cardConfig 立即变化  2738ms
packages/dsh-open-in-editor test:  ✓ tests/shared/editor-catalog.spec.ts (46 tests) 47ms
packages/dsh-git-worktree test:  ✓ tests/tools/index.spec.ts (5 tests) 78ms
packages/dsh-git-worktree test:  ✓ tests/client/components/panels/manager-modal.spec.tsx (56 tests) 2788ms
packages/dsh-git-worktree test:      ✓ hint：kind:hint reason:not-git → 非 git 提示卡 + 关闭按钮关弹窗  466ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/route-panel.spec.tsx (20 tests) 1375ms
packages/dsh-cost-panel test:      ✓ R6 所选实例无候选模型：说明该事实并禁用确认，点击不发写请求  329ms
packages/dsh-cost-panel test:      ✓ R6b 新增落队尾并关窗：四步齐备的载荷只含四项  405ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/editors-api.spec.ts (22 tests) 81ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/icons.spec.ts (26 tests) 201ms
packages/dsh-git-worktree test:  ✓ tests/tools/worktree-list.spec.ts (2 tests) 147ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/add-provider-dialog.spec.tsx (25 tests) 1457ms
packages/dsh-cost-panel test:      ✓ C1 三项未齐的每一档：确认钮 `disabled` 为真且点击不交回任何选择  320ms
packages/dsh-git-worktree test:  ✓ tests/commands/worktree.spec.ts (73 tests) 206ms
packages/dsh-prompt-hub test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-prompt-hub test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-prompt-hub test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-prompt-hub test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-git-worktree test:  ✓ tests/client/components/panels/panel.spec.tsx (22 tests) 1068ms
packages/dsh-git-worktree test:      ✓ 1. OFF 态：仅主 Switch，无 segmented/combobox/input  358ms
packages/dsh-git-worktree test:  ✓ tests/tools/worktree-status.spec.ts (3 tests) 9ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/lookup-service.spec.ts (18 tests) 10ms
packages/dsh-git-worktree test:  ✓ tests/client/components/settings/settings-register.spec.tsx (11 tests) 803ms
packages/dsh-git-worktree test:      ✓ 缺 configForms 时仍注册（fail-open）：页面按字段默认值成页，不早退  499ms
packages/dsh-prompt-hub test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub
packages/dsh-git-worktree test:  ✓ tests/behaviors/index.spec.ts (48 tests) 238ms
packages/dsh-git-worktree test:  ✓ tests/client/components/menu/fork-entry-actions.spec.ts (25 tests) 701ms
packages/dsh-git-worktree test:      ✓ worktree 模式开启 + 模式切到「复用」+ worktree menu 选中该 worktree  689ms
packages/dsh-git-worktree test:  ✓ tests/tools/worktree-create.spec.ts (3 tests) 116ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/repo-root.spec.ts (9 tests) 2ms
packages/dsh-cost-panel test:  ✓ tests/three-face-consistency.spec.tsx (14 tests) 1495ms
packages/dsh-git-worktree test:  ✓ tests/client/i18n/locales.spec.ts (17 tests) 70ms
packages/dsh-git-worktree test:  ✓ tests/client/legacy-hero-arming.spec.tsx (12 tests) 518ms
packages/dsh-open-in-editor test:  ✓ tests/routes/editors.spec.ts (25 tests) 25ms
packages/dsh-git-worktree test:  ✓ tests/client/components/settings/worktree-fields.spec.ts (16 tests) 9ms
packages/dsh-prompt-hub test:  ✓ tests/client/i18n/locales.spec.ts (215 tests) 80ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/config.spec.ts (8 tests) 18ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/core/management-view.spec.ts (22 tests) 66ms
packages/dsh-git-worktree test:  ✓ tests/select-css.spec.ts (3 tests) 3ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/app-labels.spec.ts (11 tests) 32ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/editors-core.spec.ts (20 tests) 485ms
packages/dsh-git-worktree test:  ✓ tests/commands/index.spec.ts (2 tests) 4ms
packages/dsh-git-worktree test:  ✓ tests/client/components/settings/switches.spec.ts (7 tests) 13ms
packages/dsh-open-in-editor test:  ✓ tests/routes/index.spec.ts (8 tests) 51ms
packages/dsh-git-worktree test:  ✓ tests/client/i18n/error-message.spec.ts (7 tests) 54ms
packages/dsh-prompt-hub test:  ✓ tests/behaviors/prompt-service.spec.ts (23 tests) 136ms
packages/dsh-git-worktree test:  ✓ tests/client/behaviors/worktree-store.spec.ts (12 tests) 8ms
packages/dsh-git-worktree test:  ✓ tests/shared/protocol.spec.ts (33 tests) 50ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/workspace.spec.ts (17 tests) 6ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/icon.spec.tsx (15 tests) 299ms
packages/dsh-prompt-hub test:  ✓ tests/faces-layout.spec.ts (6 tests) 18ms
packages/dsh-git-worktree test:  ✓ tests/client/behaviors/ledger.spec.ts (8 tests) 2ms
packages/dsh-prompt-hub test:  ✓ tests/routes/prompts.spec.ts (30 tests) 78ms
packages/dsh-git-worktree test:  ✓ tests/version.spec.ts (3 tests) 5ms
packages/dsh-git-worktree test:  ✓ tests/client/behaviors/session-lookup.spec.ts (31 tests) 98ms
packages/dsh-cost-panel test:  ✓ tests/recovery-three-face.spec.tsx (5 tests) 687ms
packages/dsh-cost-panel test:      ✓ C1 只靠一次轮询恢复：三面同时脱离损坏态，且恢复路径没有任何写请求  394ms
packages/dsh-prompt-hub test:  ✓ tests/behaviors/store.spec.ts (24 tests) 677ms
packages/dsh-open-in-editor test:  ✓ tests/routes/open-editor.spec.ts (36 tests) 24ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/clip-action.spec.ts (17 tests) 34ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/sidebar-strip-panel.spec.tsx (31 tests) 757ms
packages/dsh-prompt-hub test:  ✓ tests/shared/prompt-entry.spec.ts (29 tests) 6ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/settings/open-in-editor-fields.spec.ts (13 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/instance-strip-card.spec.tsx (33 tests) 692ms
packages/dsh-prompt-hub test:  ✓ tests/client/behaviors/api.spec.ts (26 tests) 82ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/add-instance-chain.spec.tsx (2 tests) 1045ms
packages/dsh-cost-panel test:      ✓ N1 确认后列表长度恰加一，新卡落在卡片序列末位，卡面名与落库名逐字相同  772ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/delete-chain.spec.tsx (4 tests) 791ms
packages/dsh-cost-panel test:      ✓ D1 两条删首条：剩余恰为 1，存活实例的 quota 与三面读数逐字不变，且删除自身触发一次重读  456ms
packages/dsh-prompt-hub test: stderr | tests/client/components/panels/entry-form.spec.tsx > 条目表单 · 标签录入 > 按逗号或空格拆分、去首尾空白并去重后交给保存
packages/dsh-prompt-hub test: Warning: An update to EntryForm inside a test was not wrapped in act(...).
packages/dsh-prompt-hub test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-prompt-hub test: act(() => {
packages/dsh-prompt-hub test:   /* fire events that update state */
packages/dsh-prompt-hub test: });
packages/dsh-prompt-hub test: /* assert on the output */
packages/dsh-prompt-hub test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-prompt-hub test:     at EntryForm (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/entry-form.tsx:107:10)
packages/dsh-prompt-hub test: stderr | tests/client/components/panels/entry-form.spec.tsx > 条目表单 · 标签录入 > 空段只被丢弃：不留空标签、不报错，重复项去重
packages/dsh-prompt-hub test: Warning: An update to EntryForm inside a test was not wrapped in act(...).
packages/dsh-prompt-hub test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-prompt-hub test: act(() => {
packages/dsh-prompt-hub test:   /* fire events that update state */
packages/dsh-prompt-hub test: });
packages/dsh-prompt-hub test: /* assert on the output */
packages/dsh-prompt-hub test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-prompt-hub test:     at EntryForm (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/entry-form.tsx:107:10)
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/runtime-surface.spec.tsx (6 tests) 490ms
packages/dsh-cost-panel test:      ✓ H1 侧栏条按钮与空态按钮的命中区读数 = 设计变量 250×48，且两轴都不小于 24  462ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/strip-cover.spec.tsx (5 tests) 710ms
packages/dsh-cost-panel test:      ✓ G1 0 / 1 / 2 / 5 个实例：计算高度恒为 `--dcp-card-h`，且条内结构只有一份  557ms
packages/dsh-cost-panel test:  ✓ tests/client/components/panels/instance-dialog.spec.tsx (32 tests) 751ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/workspace-menu/workspace-dom.spec.ts (26 tests) 35ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/editor-locator.spec.ts (27 tests) 25ms
packages/dsh-open-in-editor test:  ✓ tests/client/i18n/locales.spec.ts (16 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/balance.spec.ts (59 tests) 30ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/entry-form.spec.tsx (23 tests) 507ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/scheduler.spec.ts (28 tests) 87ms
packages/dsh-prompt-hub test:  ✓ tests/client/behaviors/panel-state.spec.ts (13 tests) 13ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/cache.spec.ts (14 tests) 189ms
packages/dsh-prompt-hub test:  ✓ tests/behaviors/config.spec.ts (9 tests) 3ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/config-provider-card.spec.tsx (32 tests) 1409ms
packages/dsh-cost-panel test:      ✓ C13 卡内按钮闭集 = 删除 + 各行复位（不含保存 / 放弃 / 确认 / 取消）  383ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/settings.spec.tsx (54 tests) 3828ms
packages/dsh-cost-panel test:      ✓ R1 字段齐：刷新频率字段行（下拉）+ 立即刷新；卡内无第二枚保存键  305ms
packages/dsh-cost-panel test:      ✓ W6 行内两态：成功 role=status「已更新」；失败 role=alert「更新失败」且不冒泡成异常  301ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-instance-broken.spec.ts (5 tests) 140ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/settings/settings-card.spec.tsx (8 tests) 808ms
packages/dsh-open-in-editor test:  ✓ tests/routes/icons.spec.ts (24 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/client/channel-label-display.spec.tsx (9 tests) 116ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/settings/prompt-hub-settings-card.spec.tsx (8 tests) 44ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-provider-unavailable.spec.ts (9 tests) 93ms
packages/dsh-cost-panel test:  ✓ tests/tools/cost-route-pick.spec.ts (22 tests) 31ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/locator.spec.ts (28 tests) 8ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/settings/register-render.spec.ts (8 tests) 62ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/visible-editors.spec.ts (16 tests) 24ms
packages/dsh-prompt-hub test:  ✓ tests/version.spec.ts (1 test) 1ms
packages/dsh-cost-panel test:  ✓ tests/shared/protocol-instances.spec.ts (11 tests) 35ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-followup-integration.spec.ts (2 tests) 162ms
packages/dsh-open-in-editor test:  ✓ tests/client/client-index.spec.ts (20 tests) 23ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config.spec.ts (49 tests) 112ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/service.spec.ts (6 tests) 175ms
packages/dsh-cost-panel test:  ✓ tests/routes/index.spec.ts (25 tests) 77ms
packages/dsh-prompt-hub test:  ✓ tests/client/behaviors/panel-anchor.spec.ts (5 tests) 118ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/pricing.spec.ts (11 tests) 28ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/prompt-hub-launcher.spec.tsx (13 tests) 299ms
packages/dsh-open-in-editor test:  ✓ tests/smoke.spec.ts (2 tests) 3251ms
packages/dsh-open-in-editor test:      ✓ apply is callable; dictionaries register even without settings surface (fail-open)  2377ms
packages/dsh-open-in-editor test:      ✓ apply is callable and validates config shape  872ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/settings/fields.spec.ts (5 tests) 14ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/prompt-hub-panel.spec.tsx (53 tests) 1368ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/desktop-entries.spec.ts (25 tests) 24ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 非空草稿点「覆盖」先要确认，确认前不写草稿
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/clip-action.spec.tsx (17 tests) 461ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 非空草稿点「覆盖」先要确认，确认前不写草稿
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 非空草稿点「覆盖」先要确认，确认前不写草稿
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 追加时草稿非空则以换行分隔（需求 3.1）
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:     at PromptHubPanel (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:252:10)
packages/dsh-prompt-hub test:     at PromptHubLauncher (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx:139:10)
packages/dsh-prompt-hub test:     at component (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/src/client/components/panels/register.ts:45:22)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 追加时草稿非空则以换行分隔（需求 3.1）
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 草稿读面：插入与覆盖读到当前草稿 > 追加时草稿非空则以换行分隔（需求 3.1）
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-cost-panel test:  ✓ tests/routes/instances.spec.ts (39 tests) 50ms
packages/dsh-open-in-editor test:  ✓ tests/shared/protocol.spec.ts (25 tests) 66ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 剪藏、枚举、首屏与删除的接线 > 首屏 refresh 与剪藏浮标 + 提示面都挂上，剪藏走同一条 create 通道
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-open-in-editor test:  ✓ tests/behaviors/windows-registry.spec.ts (15 tests) 8ms
packages/dsh-open-in-editor test:  ✓ tests/client/behaviors/session-path.spec.ts (23 tests) 50ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/config.spec.ts (8 tests) 6ms
packages/dsh-prompt-hub test: stderr | tests/client/index.spec.ts > 装配面 · 剪藏、枚举、首屏与删除的接线 > 提示面组件渲染一条可读提示：成功走 status，错误走 alert，截断作为补充行
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test: Warning: The current testing environment is not configured to support act(...)
packages/dsh-prompt-hub test:  ✓ tests/client/index.spec.ts (17 tests) 635ms
packages/dsh-prompt-hub test:      ✓ 非空草稿点「覆盖」先要确认，确认前不写草稿  495ms
packages/dsh-open-in-editor test:  ✓ tests/behaviors/index.spec.ts (8 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route-config.spec.ts (43 tests) 8ms
packages/dsh-open-in-editor test:  ✓ tests/client/i18n/error-message.spec.ts (10 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-instances.spec.ts (11 tests) 31ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/store.spec.ts (31 tests) 39ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/service-face.spec.tsx (20 tests) 1306ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/register.spec.ts (10 tests) 3ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/provider-credential-source.spec.ts (28 tests) 15ms
packages/dsh-cost-panel test:  ✓ tests/routes/route.spec.ts (42 tests) 47ms
packages/dsh-prompt-hub test:  ✓ tests/client/components/panels/filter.spec.ts (18 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/routes/instance-views-equivalence.spec.ts (2 tests) 62ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/api.spec.ts (18 tests) 9ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-provider-candidates.spec.ts (10 tests) 125ms
packages/dsh-cost-panel test:  ✓ tests/routes/route-integration.spec.ts (4 tests) 24ms
packages/dsh-prompt-hub test:  ✓ tests/client/smoke.spec.ts (1 test) 5ms
packages/dsh-prompt-hub test:  Test Files  22 passed (22)
packages/dsh-prompt-hub test:       Tests  561 passed (561)
packages/dsh-prompt-hub test:    Start at  17:16:08
packages/dsh-prompt-hub test:    Duration  4.60s (transform 12.17s, setup 0ms, import 18.10s, tests 4.65s, environment 11.09s)
packages/dsh-open-in-editor test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/open-in-app-menu.spec.tsx (52 tests) 1852ms
packages/dsh-open-in-editor test:      ✓ 渲染 split button；开卡片后为「名册行 → 分隔线 → 复制目录行」，无任何自定义命令行  403ms
packages/dsh-prompt-hub test: Done
packages/dsh-session-notification test$ vitest run
packages/dsh-cost-panel test:  ✓ tests/behaviors/usage/usage-index.spec.ts (26 tests) 16ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/amr-config.spec.ts (41 tests) 32ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/tokens.spec.ts (10 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/shared/types.spec.ts (15 tests) 7ms
packages/dsh-open-in-editor test:  ✓ tests/client/components/menu/workspace-menu.spec.tsx (51 tests) 2172ms
packages/dsh-open-in-editor test:  Test Files  32 passed (32)
packages/dsh-open-in-editor test:       Tests  645 passed (645)
packages/dsh-open-in-editor test:    Start at  17:16:06
packages/dsh-open-in-editor test:    Duration  6.52s (transform 22.58s, setup 0ms, import 31.57s, tests 11.11s, environment 9.90s)
packages/dsh-cost-panel test:  ✓ tests/client/i18n/locales.spec.ts (592 tests) 99ms
packages/dsh-open-in-editor test: Done
packages/dsh-ui-plus test$ vitest run
packages/dsh-cost-panel test:  ✓ tests/behaviors/scheduler-instances.spec.ts (12 tests) 29ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/scheduler-recovery.spec.ts (3 tests) 40ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/credentials-by-channel.spec.ts (10 tests) 29ms
packages/dsh-cost-panel test:  ✓ tests/tools/session-usage.spec.ts (17 tests) 22ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route.spec.ts (65 tests) 9ms
packages/dsh-cost-panel test:  ✓ tests/routes/state-credential-follow.spec.tsx (2 tests) 141ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/open-design.spec.ts (34 tests) 15ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route-store.spec.ts (14 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config-providers-migration-matrix.spec.ts (20 tests) 13ms
packages/dsh-cost-panel test:  ✓ tests/host-primitives-surface.spec.tsx (2 tests) 212ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/quota.spec.ts (38 tests) 9ms
packages/dsh-session-notification test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-session-notification test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-session-notification test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-session-notification test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-cost-panel test:  ✓ tests/behaviors/usage/usage.spec.ts (9 tests) 24ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/command-code.spec.ts (16 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/instances-locales.spec.ts (29 tests) 101ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/account.spec.ts (6 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/route-model.spec.ts (26 tests) 8ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/harness-providers.spec.ts (55 tests) 136ms
packages/dsh-session-notification test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-session-notification
packages/dsh-cost-panel test:  ✓ tests/behaviors/channel-identity.spec.ts (13 tests) 4ms
packages/dsh-ui-plus test: (!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
packages/dsh-ui-plus test:   - ESM syntax in a file loaded as CommonJS (../../scripts/lib/vitest.base.ts:17:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
packages/dsh-ui-plus test: Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
packages/dsh-ui-plus test: The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.
packages/dsh-ui-plus test:  RUN  v4.1.11 ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus
packages/dsh-cost-panel test:  ✓ tests/behaviors/usage/rollup.spec.ts (11 tests) 5ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/route-api.spec.ts (15 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/credentials.spec.ts (20 tests) 9ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config-providers-migration.spec.ts (10 tests) 7ms
packages/dsh-cost-panel test:  ✓ tests/routes/shared/instance-label.spec.ts (15 tests) 3ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/instance-broken.spec.ts (6 tests) 12ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/config-write.spec.ts (9 tests) 49ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/pricing-table.spec.ts (16 tests) 167ms
packages/dsh-cost-panel test:  ✓ tests/routes/refresh-instances.spec.ts (3 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/route-locales.spec.ts (25 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/components/settings/readout-instance.spec.ts (6 tests) 4ms
packages/dsh-ui-plus test:  ✓ tests/client/components/badge/provider-display.spec.ts (11 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/readout-status-copy.spec.ts (7 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/behaviors/provider-unavailable.spec.ts (6 tests) 5ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/ui-plus-fields.spec.ts (17 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/behaviors/balance/billing-base.spec.ts (14 tests) 4ms
packages/dsh-cost-panel test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-ui-plus test:  ✓ tests/behaviors/config.spec.ts (13 tests) 4ms
packages/dsh-ui-plus test:  ✓ tests/stubs/ui-primitives.spec.ts (9 tests) 6ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/config-page-keys.spec.ts (5 tests) 3ms
packages/dsh-cost-panel test: stdout | tests/client/i18n/copy-audit.spec.ts > 文案字典命中率（需求 11.1） > 分子 = 分母：94 / 94 条能在包字典 zh 逐条查到，en 侧同样齐备
packages/dsh-cost-panel test: [copy-audit] dsh-cost-panel 字典命中率 94/94（键 94 / 字面量 0）
packages/dsh-cost-panel test: stdout | tests/client/i18n/copy-audit.spec.ts > 无拼句（需求 11.3） > 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
packages/dsh-cost-panel test: [copy-audit] dsh-cost-panel 拼句命中 0 条（存量期望 0 / 新增 0）
packages/dsh-session-notification test:  ✓ tests/client/behaviors/engine.spec.ts (41 tests) 63ms
packages/dsh-cost-panel test:  ✓ tests/client/i18n/copy-audit.spec.ts (21 tests) 63ms
packages/dsh-cost-panel test:  Test Files  83 passed (83)
packages/dsh-cost-panel test:       Tests  2069 passed (2069)
packages/dsh-cost-panel test:    Start at  17:16:01
packages/dsh-cost-panel test:    Duration  13.13s (transform 39.23s, setup 0ms, import 46.69s, tests 41.49s, environment 19.18s)
packages/dsh-cost-panel test: Done
packages/dsh-ui-plus test:  ✓ tests/stubs/model-catalog.spec.ts (7 tests) 30ms
packages/dsh-session-notification test:  ✓ tests/behaviors/scaffold.spec.ts (8 tests) 561ms
packages/dsh-session-notification test:        ✓ name is session-notification  559ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/custom-audio.spec.ts (21 tests) 31ms
packages/dsh-session-notification test:  ✓ tests/routes/host-entry.spec.ts (5 tests) 113ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/sounds.spec.ts (29 tests) 562ms
packages/dsh-session-notification test:        ✓ play 前无 ctx；play 后创建 1 次，重复 play 不重复建  366ms
packages/dsh-session-notification test:  ✓ tests/routes/voice.spec.ts (18 tests) 295ms
packages/dsh-session-notification test:  ✓ tests/package-assets.spec.ts (4 tests) 19ms
packages/dsh-ui-plus test:  ✓ tests/client/components/badge/contracts.spec.ts (30 tests) 12ms
packages/dsh-ui-plus test:  ✓ tests/version.spec.ts (3 tests) 3ms
packages/dsh-ui-plus test:  ✓ tests/stubs/segmented-control.spec.tsx (11 tests) 34ms
packages/dsh-session-notification test:  ✓ tests/behaviors/config.spec.ts (16 tests) 10ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/status-frame.spec.ts (20 tests) 4ms
packages/dsh-session-notification test:  ✓ tests/version.spec.ts (3 tests) 2ms
packages/dsh-ui-plus test:  ✓ tests/client/behaviors/styles.spec.ts (19 tests) 13ms
packages/dsh-session-notification test:  ✓ tests/client/index.spec.ts (1 test) 5ms
packages/dsh-session-notification test:  ✓ tests/client/i18n/config-page-keys.spec.ts (5 tests) 3ms
packages/dsh-ui-plus test:  ✓ tests/client/i18n/locales.spec.ts (17 tests) 7ms
packages/dsh-session-notification test:  ✓ tests/client/alpha2-compat.spec.ts (6 tests) 972ms
packages/dsh-session-notification test:      ✓ A1 alpha.2 形态: 只有 sessionStatus 时 apply 成功激活（旧代码在此抛 TypeError）  949ms
packages/dsh-session-notification test:  ✓ tests/client/client-inject.spec.ts (17 tests) 98ms
packages/dsh-session-notification test:  ✓ tests/client/behaviors/e2e-resolution.spec.ts (5 tests) 861ms
packages/dsh-session-notification test:      ✓ P1 有上传音频 → 播上传音频、不发语音请求（需求 3.4）  769ms
packages/dsh-session-notification test: stdout | tests/client/i18n/copy-audit.spec.ts > 文案字典命中率（需求 11.1） > 分子 = 分母：25 / 25 条能在包字典 zh 逐条查到，en 侧同样齐备
packages/dsh-session-notification test: [copy-audit] dsh-session-notification 字典命中率 25/25（键 25 / 字面量 0）
packages/dsh-session-notification test: stdout | tests/client/i18n/copy-audit.spec.ts > 无拼句（需求 11.3） > 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
packages/dsh-session-notification test: [copy-audit] dsh-session-notification 拼句命中 0 条（存量期望 0 / 新增 0）
packages/dsh-session-notification test:  ✓ tests/client/i18n/copy-audit.spec.ts (21 tests) 9ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/register-render.spec.ts (8 tests) 29ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/ui-plus-settings-card.spec.tsx (14 tests) 56ms
packages/dsh-ui-plus test: stderr | tests/client/components/badge/model-badge.spec.tsx > ModelBadge：会话切换 > 复制成功后切会话回到默认态，不残留对勾与播报
packages/dsh-ui-plus test: Warning: An update to ModelBadge inside a test was not wrapped in act(...).
packages/dsh-ui-plus test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-ui-plus test: act(() => {
packages/dsh-ui-plus test:   /* fire events that update state */
packages/dsh-ui-plus test: });
packages/dsh-ui-plus test: /* assert on the output */
packages/dsh-ui-plus test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-ui-plus test:     at ModelBadge (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/src/client/components/badge/model-badge.tsx:104:10)
packages/dsh-ui-plus test:  ✓ tests/client/components/badge/model-badge.spec.tsx (32 tests) 104ms
packages/dsh-ui-plus test:  ✓ tests/client/components/settings/register.spec.ts (7 tests) 53ms
packages/dsh-ui-plus test: stderr | tests/smoke.spec.ts > 入口模型徽章门控与目录注入（4.1） > 入口把目录读取器与目录变化订阅器接到徽章上：按会话取值，目录晚到即自愈（需求 1.1）
packages/dsh-ui-plus test: Warning: An update to ModelBadge inside a test was not wrapped in act(...).
packages/dsh-ui-plus test: When testing, code that causes React state updates should be wrapped into act(...):
packages/dsh-ui-plus test: act(() => {
packages/dsh-ui-plus test:   /* fire events that update state */
packages/dsh-ui-plus test: });
packages/dsh-ui-plus test: /* assert on the output */
packages/dsh-ui-plus test: This ensures that you're testing the behavior the user would see in the browser. Learn more at https://reactjs.org/link/wrap-tests-with-act
packages/dsh-ui-plus test:     at ModelBadge (~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/src/client/components/badge/model-badge.tsx:104:10)
packages/dsh-ui-plus test:     at ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/src/client/index.ts:222:23
packages/dsh-ui-plus test:  ✓ tests/smoke.spec.ts (24 tests) 39ms
packages/dsh-ui-plus test:  Test Files  15 passed (15)
packages/dsh-ui-plus test:       Tests  222 passed (222)
packages/dsh-ui-plus test:    Start at  17:16:13
packages/dsh-ui-plus test:    Duration  1.70s (transform 3.10s, setup 0ms, import 4.40s, tests 400ms, environment 5.80s)
packages/dsh-ui-plus test: Done
packages/dsh-session-notification test:  ✓ tests/client/behaviors/e2e-playback.spec.ts (15 tests) 1001ms
packages/dsh-session-notification test:      ✓ E1 运行转空闲 → 恰好一次 play(completed, { volume })（含类别与配置音量）  769ms
packages/dsh-session-notification test:  ✓ tests/client/components/settings/settings.spec.tsx (26 tests) 331ms
packages/dsh-session-notification test:  Test Files  18 passed (18)
packages/dsh-session-notification test:       Tests  261 passed (261)
packages/dsh-session-notification test:    Start at  17:16:13
packages/dsh-session-notification test:    Duration  2.41s (transform 9.50s, setup 0ms, import 9.97s, tests 4.94s, environment 861ms)
packages/dsh-session-notification test: Done
packages/dsh-git-worktree test:  ✓ tests/behaviors/smoke.spec.ts (14 tests) 12651ms
packages/dsh-git-worktree test:      ✓ create → list → status → finish → bringBack (MAIN_DIRTY reject → success) → carry → remove (IN_USE / NOT_OWNER / --force) → prune  2497ms
packages/dsh-git-worktree test:      ✓ create "manifest" → INVALID_NAME (no checkout or manifest side effects)  417ms
packages/dsh-git-worktree test:      ✓ create "manifest.json" → INVALID_NAME (no side effects)  573ms
packages/dsh-git-worktree test:      ✓ checkout path is under .dsh/worktree/  979ms
packages/dsh-git-worktree test:      ✓ .gitignore is idempotent (second create does not duplicate /.dsh)  1663ms
packages/dsh-git-worktree test:      ✓ list 与 git worktree list --porcelain 交叉一致，dirty 随改动翻转  1210ms
packages/dsh-git-worktree test:      ✓ POST worktrees handler 直调：返回 WorktreeListResult，与 mgr.list 一致  1050ms
packages/dsh-git-worktree test:      ✓ POST branches handler 直调：返回分支列表，current/checkedOut 与 git 交叉一致  536ms
packages/dsh-git-worktree test:      ✓ /manage 分类一致：main/healthy/unmanaged/stale/orphan rows 与 porcelain/mgr.list 交叉一致  1203ms
packages/dsh-git-worktree test:      ✓ /admin/remove 真实删除（managed）：checkout 目录消失 + manifest 清 + porcelain 无残留  742ms
packages/dsh-git-worktree test:      ✓ /admin/remove 主 checkout 禁删负例：kind=main → 400 missing-fields，仓库零副作用  631ms
packages/dsh-git-worktree test:      ✓ /admin/prune 整仓清理：stale+ghost → prune → porcelain 无 prunable + manifest 幽灵清 + 二次调用幂等（0 动作）  677ms
packages/dsh-git-worktree test:  ✓ tests/behaviors/manager.spec.ts (120 tests) 38709ms
packages/dsh-git-worktree test:      ✓ main+feature 分支：current 恰 1、checkedOut 含主分支与 checkout 分支、排序字节序  674ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: ""  302ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "/a"  314ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a\\b"  319ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a..b"  303ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a\tb"  353ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a~b"  501ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a^b"  346ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a:b"  522ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a?b"  349ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a*b"  533ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a[b"  484ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "manifest"  427ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "manifest.json"  328ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "foo."  392ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: "a."  364ms
packages/dsh-git-worktree test:      ✓ rejects illegal name: ".dsh"  341ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "x"  783ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "feature/login"  706ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "refactor/logging"  583ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "v1.2.3"  665ms
packages/dsh-git-worktree test:      ✓ accepts valid name: "my_branch-2"  672ms
packages/dsh-git-worktree test:      ✓ create manifest → INVALID_NAME  346ms
packages/dsh-git-worktree test:      ✓ v1.2.3 still valid (R5 non-regression)  374ms
packages/dsh-git-worktree test:      ✓ already has comment line with .dsh → unchanged (loose semantics)  315ms
packages/dsh-git-worktree test:      ✓ has node_modules/\n → appends /.dsh\n  338ms
packages/dsh-git-worktree test:      ✓ two consecutive creates → /.dsh line exactly 1  472ms
packages/dsh-git-worktree test:      ✓ has dist/ + *.log → appends /.dsh\n  303ms
packages/dsh-git-worktree test:      ✓ has foo.dsh.bak / .dshrc → unchanged (loose semantics negative)  451ms
packages/dsh-git-worktree test:      ✓ full lifecycle: create → list → status → finish → bringBack → remove → prune  768ms
packages/dsh-git-worktree test:      ✓ bringBack rejects when main workspace is dirty (MAIN_DIRTY)  374ms
packages/dsh-git-worktree test:      ✓ 带 createdBy=A：仅解绑 A（目录/分支/porcelain 仍在），B 再删才物理拆除  328ms
packages/dsh-git-worktree test:      ✓ 不带 createdBy（命令面兼容语义）：解绑同 name 下 createdAt 最早一条  303ms
packages/dsh-git-worktree test:      ✓ 同 path 两条记录：/worktrees 仍逐条返回（badge 依赖），/manage 去重为 1 行（v0.8.0 01）  386ms
packages/dsh-git-worktree test:      ✓ clearGhostRecord scope='bindings-of-path'（v0.8.0 01）：同 path 两条 ghost 一次清光（忽略 createdBy）  354ms
packages/dsh-git-worktree test:      ✓ two concurrent creates of same name: exactly one succeeds  365ms
packages/dsh-git-worktree test:      ✓ throws LOCK_TIMEOUT when lock is held  5218ms
packages/dsh-git-worktree test:      ✓ main-root：主行(isMain/main) + 受管 healthy + 外部未受管 unmanaged，命名空间/清单标志齐全  359ms
packages/dsh-git-worktree test:      ✓ worktree-root：linked worktree 根调用 → state worktree-root，rows 与主根调用一致  413ms
packages/dsh-git-worktree test:      ✓ ghost：rm -rf checkout + git prune 后 manifest 仍在 → status ghost  303ms
packages/dsh-git-worktree test:      ✓ locked：git worktree lock 后 → status locked-overlay + locked true  337ms
packages/dsh-git-worktree test:      ✓ 与 manager.list 交叉一致：healthy 行 name/path/branch 对齐 list 输出  365ms
packages/dsh-git-worktree test:      ✓ 评审 F3：manifest 有记录的受管路径以 kind=external 发送 → INVALID_INPUT（锁内 manifest 交叉重验，防跨 kind 绕过 managed 语义）  360ms
packages/dsh-git-worktree test:      ✓ stale：checkout 已 rm 未 prune → mgr.prune 真 git prune 登出 + manifest 清 + 幂等  307ms
packages/dsh-git-worktree test:      ✓ createdAt 缺失视为最晚 → 返回缺 createdAt 那条（compareByCreatedAt 既有口径）  326ms
packages/dsh-git-worktree test:      ✓ B7b: createdAt 并列（同值）→ 保留 manifest 原序在前者  344ms
packages/dsh-git-worktree test:  Test Files  40 passed (40)
packages/dsh-git-worktree test:       Tests  913 passed (913)
packages/dsh-git-worktree test:    Start at  17:16:01
packages/dsh-git-worktree test:    Duration  40.57s (transform 15.90s, setup 0ms, import 24.94s, tests 71.95s, environment 11.12s)
packages/dsh-git-worktree test: Done

=== build ===
Scope: 9 of 10 workspace projects
packages/dsh-figma-mcp build$ tsc -p tsconfig.build.json && tsdown && node scripts/verify-skill-bundle.mjs
packages/dsh-open-design-mcp build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-cost-panel build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-git-worktree build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-figma-mcp build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-figma-mcp build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-figma-mcp/tsdown.config.ts
packages/dsh-figma-mcp build: (node:59096) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=87228a58-eae2-41da-b9c1-b2797ae76cf9 is not specified and it doesn't parse as CommonJS.
packages/dsh-figma-mcp build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-figma-mcp build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-figma-mcp build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] entry: src/index.ts
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] target: es2024
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] tsconfig: tsconfig.json
packages/dsh-figma-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] entry: src/client/index.ts
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] target: node22.19.0
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] tsconfig: tsconfig.json
packages/dsh-figma-mcp build: ℹ Build start
packages/dsh-figma-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-figma-mcp build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-figma-mcp build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-figma-mcp build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-figma-mcp build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] [ESM] lib/index.js  82.62 kB │ gzip: 27.41 kB
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp] [ESM] 1 files, total: 82.62 kB
packages/dsh-figma-mcp build: ✔ [@heavenzhen999/dsh-figma-mcp] Build complete in 81ms
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] [CJS] lib/client.js       98.00 kB │ gzip: 32.78 kB
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] [CJS] lib/client.js.map  176.13 kB │ gzip: 56.17 kB
packages/dsh-figma-mcp build: ℹ [@heavenzhen999/dsh-figma-mcp/client] [CJS] 2 files, total: 274.13 kB
packages/dsh-figma-mcp build: ✔ [@heavenzhen999/dsh-figma-mcp/client] Build complete in 86ms
packages/dsh-figma-mcp build: [verify-skill-bundle] 通过：SKILL.md 已随包、files 覆盖、产物侧路径指回包根
packages/dsh-figma-mcp build: Done
packages/dsh-open-in-editor build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-git-worktree build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-git-worktree build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-git-worktree/tsdown.config.ts
packages/dsh-git-worktree build: (node:59105) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=bcdfc476-e4bc-4dad-8ece-bdafc6d3fc2e is not specified and it doesn't parse as CommonJS.
packages/dsh-git-worktree build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-git-worktree build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-git-worktree build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] entry: src/index.ts
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] target: es2024
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] tsconfig: tsconfig.json
packages/dsh-git-worktree build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] entry: src/client/index.ts
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] target: node22.19.0
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] tsconfig: tsconfig.json
packages/dsh-git-worktree build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-git-worktree build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-git-worktree build: ℹ Build start
packages/dsh-git-worktree build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-git-worktree build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-git-worktree build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] [ESM] lib/index.js  107.26 kB │ gzip: 31.73 kB
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree] [ESM] 1 files, total: 107.26 kB
packages/dsh-git-worktree build: ✔ [@heavenzhen999/dsh-git-worktree] Build complete in 44ms
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] [CJS] lib/client.js      236.26 kB │ gzip:  71.77 kB
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] [CJS] lib/client.js.map  410.45 kB │ gzip: 122.48 kB
packages/dsh-git-worktree build: ℹ [@heavenzhen999/dsh-git-worktree/client] [CJS] 2 files, total: 646.71 kB
packages/dsh-git-worktree build: ✔ [@heavenzhen999/dsh-git-worktree/client] Build complete in 69ms
packages/dsh-git-worktree build: Done
packages/dsh-prompt-hub build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-cost-panel build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-cost-panel build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-cost-panel/tsdown.config.ts
packages/dsh-cost-panel build: (node:59134) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=d0a0e813-732a-4e7f-b3f8-576b0ab93f25 is not specified and it doesn't parse as CommonJS.
packages/dsh-cost-panel build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-cost-panel build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-cost-panel build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] entry: src/index.ts
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] target: es2024
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] tsconfig: tsconfig.json
packages/dsh-cost-panel build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] entry: src/client/index.ts
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] target: node22.19.0
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] tsconfig: tsconfig.json
packages/dsh-cost-panel build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-cost-panel build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-cost-panel build: ℹ Build start
packages/dsh-cost-panel build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-cost-panel build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-cost-panel build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-open-design-mcp build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] [ESM] lib/index.js  265.45 kB │ gzip: 85.89 kB
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel] [ESM] 1 files, total: 265.45 kB
packages/dsh-cost-panel build: ✔ [@heavenzhen999/dsh-cost-panel] Build complete in 63ms
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] [CJS] lib/client.js      294.55 kB │ gzip:  91.29 kB
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] [CJS] lib/client.js.map  543.07 kB │ gzip: 165.75 kB
packages/dsh-cost-panel build: ℹ [@heavenzhen999/dsh-cost-panel/client] [CJS] 2 files, total: 837.62 kB
packages/dsh-cost-panel build: ✔ [@heavenzhen999/dsh-cost-panel/client] Build complete in 95ms
packages/dsh-open-design-mcp build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-design-mcp/tsdown.config.ts
packages/dsh-open-design-mcp build: (node:59156) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=6315aa13-346b-4c92-a426-f1240951ae10 is not specified and it doesn't parse as CommonJS.
packages/dsh-open-design-mcp build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-open-design-mcp build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-open-design-mcp build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] entry: src/index.ts
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] target: es2024
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] tsconfig: tsconfig.json
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] entry: src/client/index.ts
packages/dsh-open-design-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] target: node22.19.0
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] tsconfig: tsconfig.json
packages/dsh-open-design-mcp build: ℹ Build start
packages/dsh-open-design-mcp build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-design-mcp build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-open-design-mcp build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-open-design-mcp build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-open-design-mcp build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-cost-panel build: Done
packages/dsh-session-notification build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] [ESM] lib/index.js  53.25 kB │ gzip: 19.91 kB
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp] [ESM] 1 files, total: 53.25 kB
packages/dsh-open-design-mcp build: ✔ [@heavenzhen999/dsh-open-design-mcp] Build complete in 35ms
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] [CJS] lib/client.js      127.33 kB │ gzip: 41.26 kB
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] [CJS] lib/client.js.map  226.92 kB │ gzip: 71.18 kB
packages/dsh-open-design-mcp build: ℹ [@heavenzhen999/dsh-open-design-mcp/client] [CJS] 2 files, total: 354.25 kB
packages/dsh-open-design-mcp build: ✔ [@heavenzhen999/dsh-open-design-mcp/client] Build complete in 66ms
packages/dsh-open-design-mcp build: Done
packages/dsh-ui-plus build$ tsc -p tsconfig.build.json && tsdown
packages/dsh-open-in-editor build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-prompt-hub build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-open-in-editor build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-open-in-editor/tsdown.config.ts
packages/dsh-open-in-editor build: (node:59215) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=388832f4-7170-460c-b915-69cc8a42ee03 is not specified and it doesn't parse as CommonJS.
packages/dsh-open-in-editor build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-open-in-editor build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-open-in-editor build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] entry: src/index.ts
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] target: es2024
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] tsconfig: tsconfig.json
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] entry: src/client/index.ts
packages/dsh-open-in-editor build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] target: node22.19.0
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] tsconfig: tsconfig.json
packages/dsh-open-in-editor build: ℹ Build start
packages/dsh-open-in-editor build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-open-in-editor build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-open-in-editor build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-open-in-editor build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-open-in-editor build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-session-notification build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-prompt-hub build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-prompt-hub/tsdown.config.ts
packages/dsh-prompt-hub build: (node:59223) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=b5b82eec-9bc6-475a-bccd-7e4002897095 is not specified and it doesn't parse as CommonJS.
packages/dsh-prompt-hub build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-prompt-hub build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-prompt-hub build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] entry: src/index.ts
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] target: es2024
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] tsconfig: tsconfig.json
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] entry: src/client/index.ts
packages/dsh-prompt-hub build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] target: node22.19.0
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] tsconfig: tsconfig.json
packages/dsh-prompt-hub build: ℹ Build start
packages/dsh-prompt-hub build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-prompt-hub build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-prompt-hub build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-prompt-hub build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-prompt-hub build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-ui-plus build: ℹ tsdown v0.22.2 powered by rolldown v1.1.5
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] [ESM] lib/index.js  92.66 kB │ gzip: 30.90 kB
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor] [ESM] 1 files, total: 92.66 kB
packages/dsh-open-in-editor build: ✔ [@heavenzhen999/dsh-open-in-editor] Build complete in 42ms
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] [CJS] lib/client.js      185.87 kB │ gzip:  59.59 kB
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] [CJS] lib/client.js.map  333.49 kB │ gzip: 102.52 kB
packages/dsh-open-in-editor build: ℹ [@heavenzhen999/dsh-open-in-editor/client] [CJS] 2 files, total: 519.37 kB
packages/dsh-open-in-editor build: ✔ [@heavenzhen999/dsh-open-in-editor/client] Build complete in 58ms
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] [ESM] lib/index.js  46.22 kB │ gzip: 17.31 kB
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub] [ESM] 1 files, total: 46.22 kB
packages/dsh-prompt-hub build: ✔ [@heavenzhen999/dsh-prompt-hub] Build complete in 31ms
packages/dsh-open-in-editor build: Done
packages/dsh-session-notification build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-session-notification/tsdown.config.ts
packages/dsh-session-notification build: (node:59231) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=0233aff9-9505-42f2-aeac-f81a4617b22a is not specified and it doesn't parse as CommonJS.
packages/dsh-session-notification build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-session-notification build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-session-notification build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] entry: src/index.ts
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] target: es2024
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] tsconfig: tsconfig.json
packages/dsh-session-notification build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] entry: src/client/index.ts
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] target: node22.19.0
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] tsconfig: tsconfig.json
packages/dsh-session-notification build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-session-notification build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] [CJS] lib/client.js      186.52 kB │ gzip:  59.61 kB
packages/dsh-session-notification build: ℹ Build start
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] [CJS] lib/client.js.map  351.79 kB │ gzip: 111.20 kB
packages/dsh-prompt-hub build: ℹ [@heavenzhen999/dsh-prompt-hub/client] [CJS] 2 files, total: 538.30 kB
packages/dsh-prompt-hub build: ✔ [@heavenzhen999/dsh-prompt-hub/client] Build complete in 49ms
packages/dsh-session-notification build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-session-notification build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-session-notification build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-prompt-hub build: Done
packages/dsh-ui-plus build: ℹ config file: ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/packages/dsh-ui-plus/tsdown.config.ts
packages/dsh-ui-plus build: (node:59239) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file://~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/scripts/lib/tsdown.base.ts?no-cache=9bb145cb-ca7f-4bb7-8488-f6c84bd76099 is not specified and it doesn't parse as CommonJS.
packages/dsh-ui-plus build: Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
packages/dsh-ui-plus build: To eliminate this warning, add "type": "module" to ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-fd04b131/package.json.
packages/dsh-ui-plus build: (Use `node --trace-warnings ...` to show where the warning was created)
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] entry: src/index.ts
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] target: es2024
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] tsconfig: tsconfig.json
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] entry: src/client/index.ts
packages/dsh-ui-plus build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] target: node22.19.0
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] tsconfig: tsconfig.json
packages/dsh-ui-plus build:  WARN  `external` is deprecated. Use `deps.neverBundle` instead.
packages/dsh-ui-plus build:  WARN  `noExternal` is deprecated. Use `deps.alwaysBundle` instead.
packages/dsh-ui-plus build: ℹ Build start
packages/dsh-ui-plus build:  WARN  We recommend using the ESM format instead of CommonJS.
packages/dsh-ui-plus build: The ESM format is compatible with modern platforms and runtimes, and most new libraries are now distributed only in ESM format.
packages/dsh-ui-plus build: Learn more at https://nodejs.org/en/learn/modules/publishing-a-package#how-did-we-get-here
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] [ESM] lib/index.js  13.01 kB │ gzip: 5.80 kB
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification] [ESM] 1 files, total: 13.01 kB
packages/dsh-session-notification build: ✔ [@heavenzhen999/dsh-session-notification] Build complete in 20ms
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] [CJS] lib/client.js      118.12 kB │ gzip: 40.08 kB
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] [CJS] lib/client.js.map  226.22 kB │ gzip: 72.17 kB
packages/dsh-session-notification build: ℹ [@heavenzhen999/dsh-session-notification/client] [CJS] 2 files, total: 344.34 kB
packages/dsh-session-notification build: ✔ [@heavenzhen999/dsh-session-notification/client] Build complete in 29ms
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] [ESM] lib/index.js  3.92 kB │ gzip: 2.10 kB
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus] [ESM] 1 files, total: 3.92 kB
packages/dsh-ui-plus build: ✔ [@heavenzhen999/dsh-ui-plus] Build complete in 14ms
packages/dsh-session-notification build: Done
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] [CJS] lib/client.js      108.64 kB │ gzip: 37.69 kB
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] [CJS] lib/client.js.map  197.88 kB │ gzip: 64.18 kB
packages/dsh-ui-plus build: ℹ [@heavenzhen999/dsh-ui-plus/client] [CJS] 2 files, total: 306.52 kB
packages/dsh-ui-plus build: ✔ [@heavenzhen999/dsh-ui-plus/client] Build complete in 27ms
packages/dsh-ui-plus build: Done

ok   lint
ok   fmt:check
FAIL check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 失败（1/9 项）
[ELIFECYCLE] Command failed with exit code 1.
EXIT=1
```

# exit: 1
