# 特性级校验 · 全量套件与覆盖矩阵

> 校验者：V1 特性级校验子代理（只核对与取证，不改产品代码、不建提交）。
> 工作区：worktree `auto-cc3168e4`，分支 master，HEAD `57414c13`，开工前 `git status --porcelain` 为空。
> 基线提交：`6ee0085c`（= 本 spec 首条提交 `bd762764` 的父提交），用于「改动面」类核对。
> 本文件只写两处产物：本报告与 `logs/task-7-1-full-suite.log`；`docs/standards/**`、`scripts/**`、`packages/**`、`tasks.md` 零改动。

## 0 结论

- **结论：MANUAL_VERIFY_REQUIRED**
- **未满足需求 ID：5.4**（`R-1-CM-RT-8` 后半、`R-1-CM-RT-10`、`R-1-CM-RT-11` 三条的判据集合真包含于条款集合，未按 5.4「按部分落地处理并补齐缺口」处置，且三处残余面未进清点表 §4.1 与 `docs/todo/…规范落地差距.md` §13.2 的登记面）。
  - 另：**6.2 与 6.3 判为「形式满足、实质同源」**——6.2 的清点表「缺口」列 108/108 为空、6.3 的逐条自检在差异列有登记；但上述三处差额只以「留待裁决」字样留在差异列，未搬进任何残余面登记处，且这三条的「判据集合等于条款集合」自检不成立。是否算「留下登记待办」需父级裁决（见 §5.5）。
- 证据：`logs/task-7-1-full-suite.log` **RC=0**，末行 `退出码=0`，首行 `RC=0 失败清单：无`。
- 未满足项条数：**3 条条款级**（RT-8 后半 / RT-10 / RT-11），外加 3 处文档缺陷与 2 处证据链缺项（见 §5.3）。

## 1 全量套件

- 命令：`pnpm check:all`（清单真源 `scripts/lib/gates.mjs:14-26`，9 项；与 `pre-push` 同款）。
- 落盘：`.kiro/specs/20261129-standards-enforcement/logs/task-7-1-full-suite.log`（1024 行；首行给 RC 与失败清单，末行为退出码；中间是原始输出）。
- 首行：`RC=0 失败清单：无`；末行：`退出码=0`。
- 耗时：68.0 s（2026-12-02T01:21:45+08:00 → 01:22:53+08:00）。

9 项逐项结果（日志中 `ok` 行）：

| # | 步 | 结果 | 关键读数（日志行） |
| --- | --- | --- | --- |
| 1 | `lint` | ok | 无输出（零命中） |
| 2 | `fmt:check` | ok | `All matched files use the correct format.`（32ms / 756 文件） |
| 3 | `check:repo` | ok | `扫描 23 段 / 10 包（插件包 9 + 源码直出共享库 1）` |
| 4 | `check:standards` | ok | `19 个族登记、143 条条款、31 条规则登记 / 31 条启用` |
| 5 | `check:gate` | ok | `9 个步骤` |
| 6 | `check:git` | ok | `最近提交「docs(standards-enforcement): 6.5 回执归档与两项裁决」` |
| 7 | `typecheck` | ok | 10 包 `typecheck: Done` |
| 8 | `test` | ok | 10 包共 **273 个 Test Files / 5604 条 Tests** 全 passed |
| 9 | `build` | ok | 10 包 build 完成 |

末行：`check:all 通过（9 项）`。未单跑 `pnpm test`：`check:all` 的 `test` 步就是 `pnpm -r test`（`scripts/lib/gates.mjs:22`），单跑不会给出不同结论，故不再另存一份。

复跑命令：`pnpm check:all`（任意时刻；要求工作区干净）。

## 2 需求覆盖矩阵

编号按 `requirements.md` 原编号。实现位给可核对的文件:行或函数名；判据/测试位给可复跑的命令或单测。

| 需求 ID | 验收标准要点 | 实现位（文件:行 或 判据函数名） | 判据/测试位 | 状态 |
| --- | --- | --- | --- | --- |
| 1.1 | 143 条逐条覆盖；在范围六列、范围外三列 | `inventory.md:59-170`（§2，108 行六列）、`:172-217`（§3，35 行三列）、`:30-57`（§1 逐族计数自检） | 行数实测：在范围 108、范围外 35（逐段计数，命令见文末复现清单第 1 条） | 满足 |
| 1.2 | 清点表留在 spec 内，不写 `docs/standards/` | `.kiro/specs/20261129-standards-enforcement/inventory.md`（唯一副本） | `test ! -e docs/standards/inventory.md` → 成立；`grep -rl '判据清点表' docs/standards` 零命中 | 满足 |
| 1.3 | 与归属表不一致时以清点为准并记差异 | `inventory.md:20`（差异列三类口径）、`:63-170` 差异列（93 行非空） | 差异列计数：108 行中非空 93、空 15（空者无差异：6 条 TYPE、3 条 RT、DOC-1/2/5、NAME-6/HS-CFG-1、新增 RS-5）；`inventory.md` §2 的 `类型` 列与 `docs/门禁规范.md:13-33` 逐族比对，类型判定不一致处均写进差异列（如 `NAME-2`/`NAME-7` 的改判） | 满足 |
| 1.4 | 判据类型以条款自身写法为准，登记族内不一致 | `inventory.md:22-26`（定档规则：机械/人工/混合）、`:212-217`（范围外两族定档注：DESIGN-7～11 记人工） | 抽查：`R-2-CL-DESIGN-7`～`-11` 条款首句为 `人工判定。`，清点表记「人工」，差异注写明「静态比对但条款自身写人工核验」，与 1.4 一致 | 满足 |
| 2.1 | 143 条 `**判定方式**` 首句二择一，无一例外 | 条款面 19 份文件 143 行；`scripts/check-standards.mjs:111`（`LEGAL_SENTENCES`）、`:189-197`（S3 全覆盖分支） | 自建实测（逐块解析）：143/143 合法，机械 105 / 人工 38 / 非法 0；命令：`grep -rh '^\*\*判定方式\*\*：' docs/standards/1-*.md docs/standards/2-*.md \| wc -l` → 143 | 满足 |
| 2.2 | 缺失或非法首句时报出编号且 RC=1 | `scripts/check-standards.mjs:190-197`（`add(clause.id, …, （R-1-CM-RS-5）)`) | 本次注入实测：`1-common-GIT.md:16` 首句改「大概算机械。」→ `docs/standards/1-common-GIT.md:16: R-1-CM-GIT-1: 判定方式未写类型首句：首段「大概算机械。」不是「机械判定。」或「人工判定。」（R-1-CM-RS-5）`，`check:standards失败（1 处）` RC=1；撤销后零命中 | 满足 |
| 2.3 | 由 `R-1-CM-RS-5` 承载，同批落归属表与 README 区间 | `docs/standards/1-common-规则集承载.md:52-59`（RS-5 条款，判定方式写 S3/S4）；`docs/门禁规范.md:21`（RS 行写明 S3/S4 判 RS-5）；`docs/standards/README.md:29`（区间 `R-1-CM-RS-1` – `R-1-CM-RS-5`）；`scripts/check-standards.mjs:109`（`CARRIER`） | `grep -n 'R-1-CM-RS-5' docs/门禁规范.md docs/standards/README.md` 三处命中；`node scripts/check-standards.mjs` 零命中 | 满足 |
| 2.4 | 加首句时其余文字逐字保留；唯一例外 ROUTE-1～6 | 条款面批量改写；例外清单：ROUTE-1～7（需求 7.6）、LIFE-1～6（需求 7.7）、TYPE-2（需求 5.4 复核授权，见 `inventory.md:121`）、RS-4（任务 6.4 拆分，见 `inventory.md:132`） | 基线（`6ee0085c`）逐条比对：143 条中 59 条存在条款在首句之外有改动 + 新增 RS-5；差异列 93 行逐条登记（59 条全部有非空差异列；新增 RS-5 无旧态可差，差异列留空）；其余 84 条判定方式除首句外逐字相同 | 满足（59 ≠ 既有登记的「53 条」是行/条口径差，见 §3-C6） |
| 3.1 | 在范围 108 条负例复验行首为 `已复核——<日期>：<消息段>` | 条款面（108 条）；解析器 `scripts/lib/clauses.mjs:207`（`negativeStatus`） | `grep -rh '^\*\*负例复验\*\*：' docs/standards/1-*.md docs/standards/2-common-*.md \| grep -c '已复核——'` → 108 | 满足 |
| 3.2 | 在范围不残留 `未复核` | 同上 | 同命令 `grep -c '未复核'` → 0（17 个文件逐文件 0） | 满足 |
| 3.3 | 机械判据收敛为单行实证、无注入配方 | 条款面 105 条机械条款的负例行 | 自建逐块统计：机械条款负例行含「核对步骤」的 0 条；10 条单行较长（400～750 字，均为多组消息段并列，仍是一行实证） | 满足 |
| 3.4 | 人工判据保留可重放核对步骤 | 在范围人工 3 条：`R-2-CM-DEP-3`（`2-common-包间依赖矩阵.md:56-70`）、`R-2-CM-DEGRADE-1`（`2-common-能力降级.md:12-26`）、`R-2-CM-DEGRADE-3`（`:37-51`） | 三条负例行均含「人工注入：… 按核对步骤重放 / 核对步骤 2 跑 …」并给期望值；`sed -n` 抽读三条原文 | 满足 |
| 3.5 | 范围外 35 条行首 `未复核——人工注入` 并留原文步骤 | `docs/standards/2-client-配置页形态.md`（23）、`2-client-设计稿.md`（12） | `grep -rh '^\*\*负例复验\*\*：' docs/standards/2-client-*.md \| grep -c '未复核——人工注入'` → 35；与基线比对：25 行改动仅动状态词（20+5），10 行原本已是该形态 | 满足 |
| 4.1 | 机械判据条款内不得出现「立据核查」 | `scripts/check-standards.mjs:198-200`（S4：`clause.type === '机械' && evidence !== null`）；解析 `scripts/lib/clauses.mjs:207`（`hasEvidence`） | 条款面实测：机械条款 105 条中段标题命中 0；`grep -rc '^\*\*立据核查\*\*' docs/standards/1-*.md docs/standards/2-common-*.md` → 仅 `包间依赖矩阵.md:1` | 满足 |
| 4.2 | 出现时报出编号且 RC=1 | `scripts/check-standards.mjs:198-200`（消息尾 `（R-1-CM-RS-5）`） | 负例落盘：`.kiro/specs/20261129-standards-enforcement/logs/task-6-1-inject-evidence.log`（给机械条款加立据核查 → 报该条款 + RC=1）；判定分支与本次 §2.2 注入的 S3 同一条 `add` 结构 | 满足 |
| 4.3 | 在范围只保留一处 = `R-2-CM-DEP-3` | `docs/standards/2-common-包间依赖矩阵.md:70`（段标题行），所属条款标题 `:56` | `grep -rh '^\*\*立据核查\*\*' docs/standards/1-*.md docs/standards/2-common-*.md \| wc -l` → 1；基线 28 处 − HEAD 15 处 = 删 13 处，全在范围 | 满足 |
| 4.4 | 范围外 14 处保持原样 | `2-client-配置页形态.md` 13 处、`2-client-设计稿.md` 1 处 | `grep -c '^\*\*立据核查\*\*' docs/standards/2-client-*.md` → 13 / 1；与基线比对：这两份文件立据核查行零改动（§3-C2） | 满足 |
| 5.1 | 已落地族逐条注入一道违规并确认报出编号与消息段 | 108 条条款的负例行即设计指定的留痕面（`design.md:607-610`「可观测面…每条条款的负例复验行」） | 本次抽样复注入 8 例（跨 6 个载体）：S3→GIT-1、S5→RS-1、S6→RS-2、`tests`→TEST-4、`docs`→DOC-6、`degrade`→DEGRADE-2、`routes`→ROUTE-2、`views`→VIEW-4，全部 RC=1 且消息与条款记载逐字一致；其余 100 条以条款行内记载为间接证据（见 §5.4） | 满足（抽样 8/8，余为设计指定的间接留痕） |
| 5.2 | 复核后恢复原状，无残留 | — | 每例 `cp` 还原 + `diff -q` 逐字节一致 + `git status --porcelain` 空；收尾再确认一次 | 满足 |
| 5.3 | `pnpm check:all` RC=0 零命中 | — | `logs/task-7-1-full-suite.log` 首行 `RC=0`、末行 `退出码=0` | 满足 |
| 5.4 | 断言与条款原文不符时按部分落地并补齐缺口 | 缺口未补的三条：`R-1-CM-RT-8`（`1-common-工程基线.md:82-88`；实现有 `bundle.patch` 存在性 `scripts/check-repo.mjs:350`、`inject` 只含平台包 `:354`、`engines.dsh` 下限统一 `checkDshEngines:551-573` 三支，唯独缺条款第二半 `client.inject ⇄ devDependencies` 的双向集合一致）、`R-1-CM-RT-10`（`:102-108`；实现 `scripts/check-repo.mjs:368` 允许集含 `SKILL.md`）、`R-1-CM-RT-11`（`:112-118`；实现 `scripts/check-repo.mjs:1443/1445-1454`：`ROOT_ALLOWED_DIRS` 声明后 `void` 掉，未判一级目录） | 三条的差异列均写「留待裁决」（`inventory.md:96/98/99`），未搬进 `inventory.md §4.1` 或 `docs/todo/20261026-规范落地差距.md §13.2`（`grep -n 'RT-8\|RT-10\|RT-11' docs/todo/20261026-规范落地差距.md` 零命中） | **未满足** |
| 6.1 | 点名缺口（TEST-2/3/4/5/6、DOC-3/4/6/7、SLOT-2/3/7、PKG-4/5/7、SHARE-1/2/4、RT-2 exports、NAME-5 faces）逐条落断言 | `scripts/check-repo.mjs`：TEST-2 `checkForbiddenTestFileNames:3991-4019` 与 `checkTestCaseSuffix:4010`、TEST-3 `checkStubNames:4131-4184`、TEST-4 `checkDisabledMarkers:4024-4072`、TEST-5 `checkTestTitles:4073-4106`、TEST-6 `checkTestIsolation:4107-4130`；DOC-3 `:3370-3377`、DOC-4 `:3397-3401`、DOC-6 `:3410-3448`、DOC-7 `:3451-3453`；SLOT-2 `:2983-3016`、SLOT-3 `checkRegistrationModuleTopLevel:3029`、SLOT-7 `checkFeatureFiles:3155`；PKG-4 `:148-151`、PKG-5 `:171`、PKG-7 `:1724-1739`；SHARE-1 `:2059`、SHARE-2 `:2137-2181`、SHARE-4 `:2238-2279`；RT-2 `:303-344`；NAME-5 `:1805-1830` | 段落可单跑：`node scripts/check-repo.mjs tests docs slots packages faces shared package-json`；本次注入覆盖 TEST-4 / DOC-6 / DEGRADE-2 三个分支 | 满足 |
| 6.2 | 清点表范围内机械判据缺口同批补齐、不留登记待办 | `inventory.md:219-236`（§4 缺口收口记录 + §4.1 六条残余面） | 缺口列实测：108/108 为空；**但** RT-8/RT-10/RT-11 三处差额只留在差异列「留待裁决」，未被 §4.1 收录（见 §5.5） | 形式满足（实质同源未清，见 §5.5） |
| 6.3 | 新断言落地前自检判据集合等于条款集合，发现问题当场改 | 逐条落点与收窄记录：`inventory.md:63-170` 差异列 93 行（含 SLOT-2/5/6、TEST-7/8、CFG-2/4/5、ROUTE-5 的收窄理由与实测读数） | 抽查 6 条（TEST-7、DOC-6、PKG-3、LIFE-2、CFG-4、SLOT-2）三处对齐：条款正文 ↔ 实现分支 ↔ 差异列，6/6 一致（§3-C7） | 满足（抽查） |
| 6.4 | 报告行 `<文件>[:<行>]: <条款编号>: <消息>`，消息不重复编号与文件名 | `scripts/lib/report.mjs`（收口格式）；调用方 `scripts/check-repo.mjs` 的 `add(clause, file, message, line)` | 本次 8 例注入输出逐行核对：形如 `packages/dsh-cost-panel/src/routes/refresh.ts:61: R-1-HS-ROUTE-2: 路由路径字面量…`，无重复编号/文件名（8/8） | 满足 |
| 7.1 | `R-1-HS-ROUTE-` 7 条各有静态断言并报出编号 | `scripts/check-repo.mjs:3559-3611`（`routes` 段：ROUTE-2/4/5/7，`ROUTE_CLAUSE_BY_KIND:3564-3572`）+ `scripts/oxlint-plugin-dsh/index.mjs` 的 `route-factory`（ROUTE-1）、`loopback-first`（ROUTE-3）、`route-effect`（ROUTE-6） | `node scripts/check-repo.mjs routes`、`pnpm lint`；本次注入 ROUTE-2（`routes/refresh.ts` 加路径字面量）→ RC=1 且报 `R-1-HS-ROUTE-2`；条款负例行逐条记录其余消息段 | 满足 |
| 7.2 | `R-1-CL-VIEW-` 4 条各有静态断言并报出编号 | `scripts/check-repo.mjs:3613-3687`（`views` 段：VIEW-3/4，`VIEW_CLAUSE_BY_KIND:3618-3626`）+ `component-file-case`（VIEW-1）、`no-react-fc`（VIEW-2） | `node scripts/check-repo.mjs views`、`pnpm lint`；本次注入 VIEW-4（加第二个导出组件）→ `本文件对外组件数为 2（须恰为 1）：AddProviderDialog / ProbeSecondView71` RC=1 | 满足 |
| 7.3 | `R-2-CM-DEGRADE-` 3 条；机械/人工分工与缺覆盖补用例 | `scripts/check-repo.mjs:3770-3860`（`degrade` 段三向：读取口未登记 `:3804`、登记无调用点 `:3840`、缺 spec 标记 `:3853`，另零行 `:3794`）；`R-2-CM-DEGRADE-1`/`-3` 人工（`2-common-能力降级.md:12-26/37-51`） | `node scripts/check-repo.mjs degrade` 零命中；登记表 17 行 ⇄ `// degrade:` 标记 18 处 / 17 个键；本次注入未登记 `ctx.get('probeThing71')` → `R-2-CM-DEGRADE-2: 服务读取口 … 未登记（能力键 cost-panel-probe-thing71）` RC=1 | 满足 |
| 7.4 | 新断言落地时同批消除存量违规 | 消除记录：ROUTE-5 手写响应 14 处 → `writeJson`/`writeEmpty`/`writeBytes`（`inventory.md:144`）、VIEW-1/-4 7 处（`:76/:79`）、PKG-7 2 处（`:162`）、SHARE-1 3 组 12 处（`:167`） | `pnpm check:all` 9/9 绿即零命中；上述每处「消除」在差异列有等价性说明 | 满足 |
| 7.5 | 注入报编号 RC=1；恢复后 RC=0 零命中 | — | 本次 8 例全部 RC=1；每例撤销后单段复跑零命中，收尾 `check:all` RC=0 | 满足 |
| 7.6 | ROUTE-1～6 判定方式按实际载体重写，不引用不存在的脚本 | `1-host-路由与端面.md` 7 条判定方式；实现载体见 7.1 | `grep -rn 'check-routes.mjs' docs/standards/` → 0；7 条差异列逐条登记重写（`inventory.md:140-145`） | 满足 |
| 7.7 | LIFE-1～6 判定方式逐条重写并补齐规则 | `1-host-生命周期.md` 6 条；规则 `effect-for-resources`（LIFE-1）、`no-wrapped-on`（LIFE-2）、`reentrant-apply`（LIFE-3）、`optional-service`（LIFE-4）、`packages` 段（LIFE-5）、内置 `no-console`（LIFE-6） | 深查 LIFE-2：条款「`ctx.on(` 出现在 `ctx.effect` 回调词法体内（含嵌套函数）」↔ `scripts/oxlint-plugin-dsh/index.mjs:962-979`（`insideEffectCallback`）↔ 差异列 `inventory.md:135`，三处一致；`node --input-type=module -e 'import p from "./scripts/oxlint-plugin-dsh/index.mjs"; …'` → 22 条规则齐备 | 满足 |
| 8.1 | `规范维护.md` §1.4 写明机械只写负例、人工可选立据 | `docs/规范维护.md:65`（§1.4）、`:70`（第 4 条） | `sed -n '70p' docs/规范维护.md` 逐字含「`机械判定。` 的条款只写负例复验、不得有立据核查；`人工判定。` 的条款可选写立据核查」 | 满足 |
| 8.2 | `门禁规范.md` §2 负例要求与 §1.4 同口径，注入对象为真实仓库临时改动 | `docs/门禁规范.md:70` | 该行含「在真实仓库文件上做一次最小改动注入…复核后逐字节还原」「机械判据只写一行消息段，行形态见 `规范维护.md` §1.4-4」 | 满足 |
| 8.3 | 归属表在范围 17 行状态全「已落地」，载体与命令与实际重合 | `docs/门禁规范.md:13-33`（19 行：17 在范围 + 2 范围外） | `grep -c '部分落地\|待落地' docs/门禁规范.md` → 3，全部落在范围外两行（`:31` CFG、`:33` DESIGN）与 §2 正文（`:70`）；17 行首字均为「已落地」；载体落点存在性：19 行点名的段/规则 **0 缺失**（脚本比对 `SEGMENTS` 23 项、本地规则 22 条） | 满足 |
| 8.4 | `1-common-规则集承载.md` 三表与 `.oxlintrc.json` 实际启用逐条一致 | `scripts/check-standards.mjs:283-466`（S6：等集 `:397-443`、静音 `:442-444`）；三表 `1-common-规则集承载.md:68-119` | 独立计数：内置 7 + 第三方 2 + 本地 22 = **31**；`.oxlintrc.json` `rules` 26（22 error + 2 warn + 2 off）+ `overrides` 5 = **31**；`ignorePatterns` 5 项 ⇄ 静音账 9 行（4 条规则 + 5 个 ignorePatterns）；`node scripts/check-standards.mjs` 零命中；本次注入未登记规则 `no-empty` → `R-1-CM-RS-2: 规则 no-empty 已启用，但三张登记表未登记` RC=1 | 满足 |
| 8.5 | 机械判据条款无归属行时 `check:standards` 报 `R-1-CM-RS-1` RC=1 | `scripts/check-standards.mjs:207`（`NO_OWNERSHIP`）、`:222-230`（零行守卫 + 前缀 `startsWith` 匹配 + 逐条报） | 本次注入：删 `门禁规范.md` 的 `R-1-CM-GIT-` 行 → `docs/standards/1-common-GIT.md:12: R-1-CM-RS-1: 机械判据 R-1-CM-GIT-1 在归属表找不到前缀命中行`（另 GIT-2 1 条），`check:standards失败（2 处）` RC=1 | 满足 |
| 9.1 | `check:all` 仍 9 项、RC=0 | `scripts/lib/gates.mjs:14-26`（`STEPS` 9 项，本 spec 未改此文件） | `logs/task-7-1-full-suite.log`：9 个 `ok` 行、末行 `退出码=0`；`git diff --stat 6ee0085c HEAD -- scripts/lib/gates.mjs` 无差异 | 满足 |
| 9.2 | 范围外两份只改「判定方式首句」与「负例复验行首状态词」 | `2-client-配置页形态.md`、`2-client-设计稿.md` | 基线逐行分类（自建脚本）：判定方式行 23 + 12、负例复验行 20 + 5、其它行 **0**；判定方式去首句后与基线逐字相同；负例行去状态词后逐字相同 | 满足 |
| 9.3 | 工作区无复核残留 | — | 收尾 `git status --porcelain` 只剩本票两份产物：`?? .kiro/specs/20261129-standards-enforcement/task-back/validate-full.md`（未跟踪，待父级提交）；日志被 `.git/info/exclude` 的 `logs/` 规则忽略、不入库。产品代码、条款、`scripts/**` 零改动（注入探针均逐字节还原，含一次误建文件见 §5.3-D8） | 满足 |
| 9.4 | 相关 `docs/todo/` 条目关闭并追加结论、不删条目 | `docs/todo/20261026-规范落地差距.md:253-272`（§13 结论，2026-12-02）、`docs/todo/20261113-路由面门禁落差.md` 尾部两条结论、新增 `docs/todo/20261202-规则编号与作废清理判据缺口.md` | `grep -n '^## 13 结论' docs/todo/20261026-规范落地差距.md`、`tail -6 docs/todo/20261113-路由面门禁落差.md`；条目原文保留未删 | 满足 |

**矩阵统计**：41 个验收标准子项，满足 39、形式满足 1（6.2）、未满足 1（5.4）。

## 3 跨任务一致性

同一契约在「实现 / 测试 / 文档」三处的表述逐一比对。逐项给核对命令与结论。

**C1 归属表 ⇄ 清点表载体列 ⇄ 判据实际报出编号**
- 归属表 19 行点名的「`X` 段」与「`dsh(规则名)`」全部存在：脚本比对 `scripts/check-repo.mjs` 的 `SEGMENTS`（23 项）与 `scripts/oxlint-plugin-dsh/index.mjs` 的 22 条规则 → **0 缺失**。
- 清点表 143 行「现有载体」列的段名与规则名同样 **0 缺失**（逐行解析比对）。
- 实际报出编号：8 例注入覆盖 6 个载体，报出的编号与归属表该行登记一致（GIT 行→`R-1-CM-GIT-1`；TEST 行→`R-1-CM-TEST-4`；DOC 行→`R-1-CM-DOC-6`；ROUTE 行→`R-1-HS-ROUTE-2`；VIEW 行→`R-1-CL-VIEW-4`；DEGRADE 行→`R-2-CM-DEGRADE-2`）。
- 结论：一致。

**C2 `docs/standards/README.md` 区间行 ⇄ 各文件实际条款号**
- 独立重算（不依赖 `check-standards` 的 S1/S2）：README §1 共 19 行区间，逐行取 `## R-` 标题的首末编号比对 → **19/19 一致、缺登记 0**；目录下 19 份 `[12]-*.md` 全部登记。
- 结论：一致（S1/S2 亦零命中）。

**C3 `check-standards.mjs` 的 S1–S6 报出编号 ⇄ 对应条款的判定方式写法**
- `R-1-CM-RS-1` 条款（`规则集承载.md:12-18`）写「`pnpm check:standards` 无 `R-1-CM-RS-1` 报错」⇄ `check-standards.mjs:207/222-230`（归属行缺失）→ 一致（实测报 `R-1-CM-RS-1`）。
- `R-1-CM-RS-4`（`:42-50`）写「S5 判本条：消息缺编号或编号不在集合内」⇄ `:209/236-281`（规则消息编号核验）→ 一致。
- `R-1-CM-RS-2`/`-3`（`:22-40`）写「无 RS-2 / RS-3 报错」⇄ `:286-288`（`REGISTRY_MISMATCH` / `UNSILENCED`）→ 一致（实测报 `R-1-CM-RS-2`）。
- `R-1-CM-RS-5`（`:52-59`）写「首句二择一由 S3 判、机械判据不带立据核查由 S4 判，消息尾带 `（R-1-CM-RS-5）`」⇄ `:109`（`CARRIER`）+ `:190-200` → 一致（实测消息尾逐字为 `（R-1-CM-RS-5）`）。
- 结论：一致，无「条款说 A、判据做 B」。

**C4 六处 6.x 收口结论点名的文件与行 ⇄ 当前实际**
- **回执缺失（发现）**：`task-back/impl-6.1.md`、`impl-6.2.md`、`impl-6.3.md`、`impl-6.4.md` **均不存在**（`ls task-back/ | grep -E '6\.'` 只有 `impl-6.5.md`；6.1 只有 `logs/task-6-1-*.log`）。因此「6.x 回执点名的文件与行」只能用提交说明、`tasks.md` 6.x 正文与停检文档替代。
- 6.2（提交 `79645f0d`）：17 行状态全「已落地」⇄ 实测成立；RS 行写 S3/S4 判 RS-5、S5 判 RS-1/RS-4、S6 判 RS-2/RS-3 ⇄ `check-standards.mjs` 常量一致。
- 6.3（提交 `bc4a075d`）：三表 31 行 ⇄ 启用面 31 键成立；`unicorn/no-useless-spread` 的「28 处全为有意放行」⇄ 本次临时升 `error` 实测 **28** 命中（`src` 6 / `tests` 22），完全吻合；但 `tasks.md` 6.3 点名的「1 处真违规」路径 `packages/dsh-plugin-shared/tests/client/components/settings/settings-register.spec.tsx:365` **在 git 全历史中不存在**（`git log --all -- <path>` 空），属任务文本的失效路径（见 §5.3）。
- 6.4（提交 `93c6bfa0`）：RS-4 条款已拆清「编号存在 + 在集合内」半边（`规则集承载.md:42-50`）、形位缺口另登 `docs/todo/20261202-…md` 成立。
- 6.5（提交 `c7de0fb7`）：CHECK1（立据 1 处= DEP-3）⇄ 成立；CHECK3（`未复核` 归零、108/108）⇄ 成立；CHECK4（清点表缺口列清空）⇄ 成立；CHECK2 的「判定方式重写 66 / 53 条仅一般授权」是**行级**计数（本次 CL 级重算为 59 条条款，含新增 RS-5 共 60），两者不矛盾但口径不同（见 C6）。
- 结论：实质一致；**回执层缺 4 份**。

**C5 文件头「判定方式口径」行 ⇄ 实际载体（发现两处不符）**
- `docs/standards/1-common-注释与文档.md:7` 仍写 `scripts/check-docs.mjs`（不存在；实际载体 `scripts/check-repo.mjs` 的 `docs` 段）。
- `docs/standards/1-common-类型与依赖.md:7` 仍写 `scripts/check-imports.mjs`（不存在；实际载体 `imports` 段）。
- 6.5 的豁免面只点 5 份文件的头部行（`1-client-注册与槽位`、`1-client-组件形态`、`1-common-测试形态`、`1-host-生命周期`、`1-host-路由与端面`），这两份既不在豁免面也无残余登记（`grep -rn 'check-docs.mjs\|check-imports.mjs' docs/todo/` 零命中）。
- 结论：**不一致**（详见 §5.3-D4）。

**C6 条款判定方式重写条数 ⇄ 差异列登记**
- 基线逐条比对：60 条条款的判定方式在首句之外有改动，其中 1 条是新增 `R-1-CM-RS-5`（无需差异）；其余 **59 条全部在差异列有非空登记**（自动比对：60 条 changed 中差异列为空的只有新增 `R-1-CM-RS-5` 1 条）。
- 与「53 条仅一般授权」的关系：53/66 是 6.5 CHECK2 的**行级**计数（允许面 169 + 越界 108 的拆分口径），本次是**条款级**计数；13 条 ROUTE/LIFE、TYPE-2、RS-4 各有明文授权，其余按 `design.md:514-515` 的 C6/D7 一般授权。结论：口径不同、无新增越界，但数字不可互抄。

**C7 抽查 6 条「条款正文 · 判据实现 · 差异列登记」三者对齐**
- `R-1-CM-TEST-7`：正文三支（单面/多面/0 面）⇄ `checkTestAttribution`（`check-repo.mjs:4233-4259`，单面镜像逐段校验 `:4252-4256`、多面 (a)/(b) `:4238-4248`）⇄ 差异列（`inventory.md:118`）一致。
- `R-1-CM-DOC-6`：正文四面（机器绝对路径 / 仓根全路径 / 包根形态 / `UP` 前缀）⇄ `checkSourceDocs` 的 `add('R-1-CM-DOC-6', …)` 五处（`:3410/3420/3432/3437/3448`）⇄ 差异列（`:109`）一致。
- `R-2-CM-PKG-3`：正文两半（`src/client/` 二级目录 ⊆ 十二项、根文件 ⊆ `{index.ts}`）⇄ `:1631/1641` ⇄ 差异列（`:158`）一致。
- `R-1-HS-LIFE-2`：正文「`ctx.on(` 在 `ctx.effect` 回调词法体内（含嵌套）」⇄ `noWrappedOn`（`index.mjs:961-979`）⇄ 差异列（`:135`）一致。
- `R-1-HS-CFG-4`：正文「命名空间字面量 = 条目 id」+「常量初值须单一字面量」⇄ `checkNamespaceLiterals:1204` 与 `checkNamespaceExpression:1234`（`CFG_NAMESPACE` 常量 `:908`）⇄ 差异列（`:150`）一致。
- `R-1-CL-SLOT-2`：正文「同槽只注册一次 + 汇合于 `src/client/index.ts`」⇄ `:2993-3016`（`checkSlotRegistration` 表达式级计数 + 导入链可达）⇄ 差异列（`:70`）一致（差异列同时写明原「vitest 侧」表述已按实际载体收窄）。
- 结论：抽查 6/6 一致。

**C8 其余交叉点**
- `.oxlintrc.json` 启用键 31 ⇄ 归属表 RS-2 的「三组清单」⇄ 静音账 9 行（`1-common-规则集承载.md:122-125` 4 条规则 + `:132-136` 5 个 `ignorePatterns`）：S6 机械核对 + 本次独立计数一致。
- 降级点登记 17 行 ⇄ 测试标记 18 处/17 键 ⇄ 各包用例：`degrade` 段零命中，登记行与标记一一对应。
- `门禁规范.md` §1 与 §2：§2 负例要求引用「§1.4-4」的写法，§1.4 第 4 条存在且同名口径 → 无悬空引用。

## 4 设计端到端对齐

逐条找 `design.md` 的组件与契约落点（`design.md:237-248` 的 C1–C8、`:252-560` 各组件接口、`:625-637` Migration Strategy）。

| 设计项 | 设计声明 | 实际落点 | 判定 |
| --- | --- | --- | --- |
| C1 `scripts/lib/clauses.mjs` | 新增；`readClauses` / `readOwnership` / `readRuleRegistry` / `readIgnorePatterns` / `readDegradeRegistry`；`ClauseRecord` 七字段 | 文件 361 行；导出 `readClauses:207`、`readOwnership:239`、`readRuleRegistry:261`、`readIgnorePatterns:319`、`readDegradeRegistry:346`（另有 `readSilenceLedger:333`）；`ClauseRecord` 七字段逐字相符（`type` 二值 + `null`、`hasJudgeLine`、`hasEvidence`、`negativeStatus` 三态） | 落点齐；多一个 `readSilenceLedger`（S6 用），属实现细化 |
| C2 `scripts/check-standards.mjs` | 六组判据 S1–S6、`add(clause, file, message, line)`、零行即报 | S1/S2 `:44-104`、S3/S4 `:106-201`（`LEGAL_SENTENCES:111`、`CARRIER:109`）、S5 `:204-281`、S6 `:283-466`；`add` 签名 `:36`；零行守卫 `:180-183/222-223/384-394` | 落点齐；S3 覆盖半边与合法性半边同分支（`design.md:371` 的旧口径豁免已按 6.1 收口，消息里以词形区分） |
| C3 `scripts/check-repo.mjs` | `SEGMENTS` 18→**22**；新增 `routes`/`views`/`degrade`/`artifacts`；补 8 段 | `SEGMENTS:4589-4613` 实为 **23** 项（18 + `routes`/`views`/`degrade`/`artifacts` + `oxlintrc`）；四新段函数 `checkRoutes:3585`、`checkViews:3636`、`checkDegrade:3770`、`checkArtifacts:4528` | 落点齐；**段数 +1**（`oxlintrc` 段），已登记在 `inventory.md:82`（NAME-1 差异列） |
| C4 `scripts/oxlint-plugin-dsh/index.mjs` | 11→**21** 条，新增 10 条规则 | 实为 **22** 条（新增 11：`dir-name-case` 之外的 10 条 + `dir-name-case`）；10 条设计点名规则全部存在且启用 | 落点齐；**条数 +1**（`dir-name-case`，任务 4.3 新增），差异列 `inventory.md:83` 登记 |
| C5 `.oxlintrc.json` | 「只加 9 个键」，10 条新规则置 `error` | `rules` 15→26（+11：22 本地 error + 2 warn + 2 off）、`overrides` 5 不变 → 总键 31 | **键数 +2**（`no-inline-style` 与 `dir-name-case` 侧），登记于 `inventory.md:65/82/83` |
| C6 `docs/standards/**` | 143 条首句、107 条负例、范围内 13 处立据核查删除 | 143/143 首句；108 条负例（含新增 RS-5）；立据核查 28→15，在范围删 13、剩 1（DEP-3） | 落点齐（108 vs 107 是 RS-5 计入，与需求 3.1 的「108」一致） |
| C7 维护层三份 | `门禁规范.md` §1 状态/载体、§2 负例；`规范维护.md` §1.4/§2.2；`规则集承载.md` 三表 10→21、静音账五项 | §1 `门禁规范.md:13-33`；§2 `:70`；§1.4-4 `规范维护.md:70`；§2.2 `:120-137`；三表 `规则集承载.md:68-119`（7+2+22=31）；静音账 `:120-129` | 落点齐；三表条数为 22 而非 21（C4 同因） |
| C8 `inventory.md` | 143 行（108 六列 + 35 三列）、缺口列收口时全空 | 108+35=143；缺口列 108/108 空；差异列 93 行 | 落点齐；1 行（CFG-5）表格串列（见 §5.3-D6） |
| 契约：报告行 | `<文件>[:<行>]: <条款编号>: <消息>`，消息不重复编号/文件名 | `scripts/lib/report.mjs` + 8 例注入输出 | 一致 |
| 契约：规则消息 | `dsh(<规则名>): <消息>（<条款编号>）` | 22 条本地规则消息均带编号；S5 机械核验零命中 | 一致 |
| 契约：降级标记 | `// degrade: <key>`，键 `<包短名>-<能力>` | 17 个键、18 处标记，`degrade` 段零命中 | 一致 |
| 文件结构计划：`check-all.mjs` / `repo.mjs` / `report.mjs` / `gates.mjs` 「不改」 | 四份零改动 | 基线 `6ee0085c` → HEAD：四份 `git diff --stat` **无差异** | 一致 |
| 文件结构计划：`src-scan.mjs` 「不改」 | 零改动 | 实际 **+216 / −6**（`valueExportNames`、`destructuredExportLines` 等） | **偏差**；`inventory.md:86` 提及该文件的导出名解析，但未登记「设计声明不改」这一点 |
| 文件结构计划：`check-git.mjs` 「不改」 | 只复核 | 实际 **+27 / −2**（GIT-2 的 `core.hooksPath` 与 `prepare` 判据） | 偏差，已登记 `inventory.md:81` |
| Migration Strategy 五波次 | 波 1 元规则 → 波 2 已落地族 → 波 3 部分落地族 → 波 4 待落地族 → 波 5 收口 | 提交历史按波次成串：波 1（`1.x`）、波 2（`2.x`）、波 3（`3.x`/`4.x`）、波 4（`5.x`）、波 5（`6.x`）；64 条 `standards-enforcement` 提交 | 一致 |
| Testing Strategy：判据负例 108 次 | 逐条注入 → 断言 → 恢复 → 复跑 | 108 条负例行全部 `已复核——`；本次抽 8 例复跑一致 | 一致（余为行内间接留痕，见 §5.4） |
| Testing Strategy：元判据负例 4 类 / 登记面 3 类 | S3 非法、S3 缺首句、S4、S5 各一类；S6/S5 三类 | `logs/task-6-1-inject-{illegal,illegal-bold,missing,legacy,evidence}.log`、`task-6-1-s5-*.log`、`task-6-5-inject-rs{1,3,5}.log` 均在盘 | 一致 |
| Error Handling：解析零行即报 | 任一解析 0 行按该判据编号报 | `check-standards.mjs:180-183/222-223/384-394`；`check-repo.mjs` 段内 `add(... '判定无法执行')` 多例 | 一致 |

## 5 未满足项与残余面

### 5.1 未满足需求（1 条）

**5.4「断言与条款原文不符时按部分落地并补齐缺口」**——三条条款的判据集合真包含于条款集合，差额既未补齐也未把条款收窄，且未进入规范化的残余面登记处：

| 条款 | 条款要求（原文摘要） | 判据实际 | 差额登记处 |
| --- | --- | --- | --- |
| `R-1-CM-RT-8`（`1-common-工程基线.md:82`） | `bundle.patch` 存在、`engines.dsh` 下限统一、**`client.inject` ⇄ `devDependencies` 双向一致** | 前两支有判据（`:350` patch 存在、`:354` inject 只含平台包）；`engines` 支 `checkDshEngines:551-573`；**双向等集支无任何分支**；负例只记 engines 一条 | 仅 `inventory.md:96`「留待裁决」 |
| `R-1-CM-RT-10`（`:102`） | `files` 只允许 `lib` / `cordis.patch.yml` / `README.md`（+`assets`） | 允许集含 `SKILL.md`（`check-repo.mjs:368`），即判据放行条款禁止项 | 仅 `inventory.md:98`「留待条款侧裁决」 |
| `R-1-CM-RT-11`（`:112`） | 仓库根只允许 4 个目录（`packages/` `scripts/` `docs/` `.githooks/`） | `checkRoot`（`:1445-1454`）只判根级**文件**白名单与 4 个目录的存在性；`ROOT_ALLOWED_DIRS`（`:1443`）声明后被 `void`（`:1453`）丢弃；根下实际有已入库的 `design/`（17 个文件） | 仅 `inventory.md:99`「留待裁决」 |

这三条不是「判据面窄于条款正文」的既有六条残余面（`inventory.md §4.1` 只列 NAME-7 / DOC-3 / DOC-4 / DOC-8 / CFG-3 / CFG-6），也未被 `docs/todo/20261026-规范落地差距.md §13.2` 收录（`grep -n 'RT-8\|RT-10\|RT-11' docs/todo/…` 零命中）。按需求 5.4 与 6.2，它们应「补齐缺口」或「收窄正文」二者取一，现状是第三种状态（正文不变、判据不动、只在差异列写「留待裁决」）。

### 5.2 既有六条残余不判面的登记完整性（确认）

- `inventory.md:223-234` §4.1 六行齐备：`R-1-CM-NAME-7`（组件正面向/对象字面量方法键）、`R-1-CM-DOC-3`（`src/` 根文件 `@module`）、`R-1-CM-DOC-4`（不复述符号名/再导出）、`R-1-CM-DOC-8`（`docs/**` 裸路径）、`R-1-HS-CFG-3`（跨函数传递）、`R-1-HS-CFG-6`（间接出境）。
- `docs/todo/20261026-规范落地差距.md` §12（`:197-252`）与 §13.2（`:268-272`）逐条对得上；六条中 `NAME-7`、`DOC-8` 另在条款判定方式里写明不判面，`DOC-3`/`DOC-4`/`CFG-3`/`CFG-6` 只登记不写正文——这属设计允许的「登记式处置」（`design.md:514-515` 的正文收窄只对 ROUTE/LIFE 两族强制），不算矛盾。
- 范围外 35 条（`2-client-配置页形态.md` 23 + `2-client-设计稿.md` 12）与 `门禁规范.md:31/33` 两行的「待落地 / 人工核验」状态一致，未被本 spec 误改。
- 结论：这六条及 35 条的登记**完整**；缺口在 §5.1 的三条。

### 5.3 发现的问题（只记不修）

**代码缺陷**
- D1 `check-repo.mjs:1443` 的 `ROOT_ALLOWED_DIRS` 声明后 `void` 掉（`:1453`），一级目录白名单从未生效；根下已入库 `design/`（17 文件）是条款明确禁止的形态，当前判据看不到。属「死代码 + 假绿」，比单纯未覆盖更危险（读代码的人会以为判了）。
- D2 `check-repo.mjs:368` 的 `files` 允许集含 `SKILL.md`，与 `R-1-CM-RT-10` 条款正文相反（判据放行条款禁止项）。
- D3 `R-1-CM-RT-8` 的 `client.inject` 只判「出现的包必须是平台包」（`check-repo.mjs:354`），不判与 `devDependencies` 的双向集合一致（两个方向都漏），条款仍写「均视为违规」。

**文档缺陷**
- D4 两处文件头载体名指向不存在的脚本：`1-common-注释与文档.md:7`（`check-docs.mjs`）、`1-common-类型与依赖.md:7`（`check-imports.mjs`）；6.5 的 5 份豁免面未含这两份，也未登记残余。`docs/limits/figma-mcp.md:57` 与 `docs/规范维护.md:325` 的 `scripts/verify-skill-bundle.mjs` 是包内脚本（`packages/dsh-figma-mcp/scripts/`），不属此类。
- D5 `inventory.md:151`（CFG-5 行）含未转义的 `||`，GFM 渲染时该行被拆成 8 列（其余 107 行均为 6 列）；内容未丢，属渲染缺陷。
- D6 `tasks.md` 6.3 点名的 `packages/dsh-plugin-shared/tests/client/components/settings/settings-register.spec.tsx:365` 在 git 全历史中不存在（失效路径）。

**证据链缺陷**
- D7 `task-back/impl-6.1.md`、`impl-6.2.md`、`impl-6.3.md`、`impl-6.4.md` 四份回执缺失（仅 6.5 有），与 1.x–4.x 每票一份的惯例不一致；6.1 还有 `logs/task-6-1-*.log` 可代，6.2/6.3/6.4 只有提交说明。
- D8 本次注入探针时曾误建 `packages/dsh-cost-panel/src/behaviors/apply.ts`（该路径本不存在），已当场删除并确认 `git status --porcelain` 归零；记此一笔以证明 9.3 的收尾是「清理后为空」而非「从未产生」。

### 5.4 证据强度说明

- 108 条负例复验中，本轮**实测复跑 8 条**（覆盖 6 个载体），其余 100 条的「注入 → 失败 → 恢复」只有条款行内记载。`design.md:607-610` 明确把「每条条款的负例复验行」定为判定力的唯一留痕面，故这属**设计指定的证据形态**，不是缺件；但若父级要求 108 条逐条新鲜证据，须另起一轮注入（工作量大，本票未做）。
- 全量套件是新鲜证据：本报告成文前最后一条产品代码级操作是注入探针的还原，之后重跑 `check:all` 得 RC=0；报告与日志之间无代码改动。

### 5.5 结论判定理由

- 不是 **NO-GO**：全量套件 RC=0、9/9；9 个需求、41 个验收子项中 39 项满足、1 项形式满足，无「完全无落点」的验收标准。
- 不是 **GO**：需求 5.4 有 3 条条款级的实质未补齐（RT-8 后半 / RT-10 / RT-11），且其中 D1 是「白名单声明后丢弃」的死代码、仓库里已有该形态的存量（`design/`），按 5.4「按部分落地处理并补齐缺口」不能算完成；三条的登记位置也不合 6.2 的「不留登记待办」。
- 判 **MANUAL_VERIFY_REQUIRED**，缺的要件是下面三处各自的裁决（每处二选一，均改到本 spec 面外）：
  1. `R-1-CM-RT-11`：启用 `ROOT_ALLOWED_DIRS` 并处理已入库的 `design/`（删目录 / 移入 `docs/` / 在条款里加例外三途取一）；
  2. `R-1-CM-RT-10`：把 `SKILL.md` 写进条款的允许集，或从 `files` 移除（会改发布内容）；
  3. `R-1-CM-RT-8`：补 inject ⇄ devDependencies 判据（须同批改 12 份 `package.json` 与 lockfile，触运行期注入面），或把该半从条款正文收窄掉。
  另建议同批处置 D4（两处失效载体名）与 D5/D6（渲染与失效路径），并把三处残余补进 `inventory.md §4.1` 与 todo §13.2。

## 6 复核补充（2026-12-02，任务 7.2）

- §0 的三条未满足已全部闭合，本报告的结论由 `MANUAL_VERIFY_REQUIRED` 转为 `FEATURE_GO`；逐项处置见 `task-back/impl-7.2.md` §2：
  - `R-1-CM-RT-10`：条款 `files` 允许集补 `SKILL.md`（`a16d30d3` 内订正，判据未改）。
  - `R-1-CM-RT-8`：条款从「与 `devDependencies` 双向等集」改为两条可判面（包名面 + 客户端值导入面），集合关系两向写进不判面；唯一真漏（`dsh-open-in-editor` 缺 `client-ui-primitives`）单独一笔修 `6ecfae53`，规则面 `39671b66`。
  - `R-1-CM-RT-11`：白名单补 `.kiro/`、`design/`，`root` 段接上一级目录判据（`39671b66`）。
- §5.3 的六条发现：D4、D5 已在 `a16d30d3` 修；D6 是误判（`tasks.md` 6.3 写的是 `packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx`，文件存在，其 365 行的冗余 spread 已随 6.3 去掉）；D7 保留现状（不补写未发生的记录，理由见 `impl-7.2.md` §4）；D8 是取证操作留痕，无需处置。
- 全量复跑：`pnpm check:all` 九项 `ok`、退出码 0，HEAD `39671b66`，日志 `task-back/verify-7.3-full-suite.log`。

---

## 附录：复现命令清单（本报告每条结论的最小复跑）

```bash
# 全量套件（证据已落盘 logs/task-7-1-full-suite.log）
pnpm check:all

# 清点表行数（在范围 108 / 范围外 35）
sed -n '/^## 2 /,/^## 3 /p' .kiro/specs/20261129-standards-enforcement/inventory.md | grep -c '^| R-'
sed -n '/^## 3 /,/^## 4 /p' .kiro/specs/20261129-standards-enforcement/inventory.md | grep -c '^| R-'

# 条款与判据面
grep -rh '^\*\*判定方式\*\*：' docs/standards/[12]-*.md | wc -l          # 143
grep -rh '^\*\*负例复验\*\*：' docs/standards/1-*.md docs/standards/2-common-*.md | grep -c '已复核——'   # 108
grep -rh '^\*\*负例复验\*\*：' docs/standards/2-client-*.md | grep -c '未复核——人工注入'                  # 35
grep -c '^\*\*立据核查\*\*' docs/standards/2-common-包间依赖矩阵.md          # 1（段标题口径）
grep -c '^\*\*立据核查\*\*' docs/standards/2-client-配置页形态.md docs/standards/2-client-设计稿.md        # 13 / 1

# 归属表与清点表
grep -c '部分落地\|待落地' docs/门禁规范.md                                  # 3（全在范围外两行 + §2 正文）
grep -n 'check-docs.mjs\|check-imports.mjs' docs/standards/1-*.md            # 两处失效载体名（D4）

# 设计端到端
git diff --stat 6ee0085c HEAD -- scripts/lib/gates.mjs scripts/check-all.mjs scripts/lib/repo.mjs scripts/lib/report.mjs  # 全空
git diff --stat 6ee0085c HEAD -- scripts/lib/src-scan.mjs scripts/check-git.mjs                                          # +216 / +27

# 范围外改动面（首句 23+12、负例 20+5、其它 0）
git diff 6ee0085c..HEAD -- docs/standards/2-client-配置页形态.md docs/standards/2-client-设计稿.md

# 三表 ⇄ 启用面
node -e 'const p=require("./.oxlintrc.json");console.log(Object.keys(p.rules).length, (p.overrides||[]).reduce((n,o)=>n+Object.keys(o.rules).length,0))'  # 26 5
grep -c '^| `' docs/standards/1-common-规则集承载.md   # 三表 + 静音账 40 行（7+2+22+9）
```
