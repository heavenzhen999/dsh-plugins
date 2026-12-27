---
VERDICT: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/review-2.3.md
ROUND: 3（第 2 轮整改复核）
---

## 结论摘要

1. **上一轮阻塞 F-4 消解**：`**/*.d.ts` 一行已拆两类对象、写明 10 个垫片属**有意放行**、条款列改挂 `R-1-CM-TYPE-8`、补收窄方向；每个数字我都重新实测（10 处命中、`8×:8:3` + `2×:12:3`、`292` 个产物 `.d.ts`、全仓 `.d.ts` 共 `302`）。
2. **三轮累计四条阻塞全部消解**：F-1（`**/lib/**` 覆盖面）、F-2（S3 判别式）、F-3（`coordinates` 三类宿主）、F-4（`**/*.d.ts` 无判定对象）——逐条对照代码与实测成立，无一条靠自报自证。
3. **控制器提的「第三例」判定：不属阻塞**。`**/lib/**` 的包内半侧在 `pnpm lint` 的**目录遍历**下确实被 `.gitignore` 的 `lib/` 先截走（移除该 glob 只加 8 个文件，全在 `scripts/lib/`），但它在**显式传参**下仍承担排除作用（glob 在时 `oxlint packages/dsh-cost-panel/lib/index.js` → `No files found`；glob 删掉后同一文件被 lint 并报 1 warning），而 `.gitignore` 对显式传参不生效。所以「其一是各包的 `lib/`」在效果空间成立，不是假陈述 → 写成 **S-8 交 6.3**（与 `**/node_modules/**`、`**/coverage/**` 同批补「与 `.gitignore` 重叠」一句）。
4. **反查表复跑（五行全跑，不只三行）**：基线 `643`；逐个删项后文件数 `643 / 651 / 643 / 643 / 653`；命中 `0 / 1 / 0 / 0 / 10`，与自报逐格吻合（`**/*.d.ts` 行写的 `639` 是 `packages` 单作用域读数，其余行是 `scripts packages` 的 `643`，差值 `+10` 一致，见 S-9）。
5. **边界与门禁干净**：仍 `+18/−4`、6 个 hunk、起点 `-64/-66/-70/-75,0 +76,5/-99,0 +105/-112 +118,9`；条款块 12–58 行、`.oxlintrc.json`、`scripts/**`、`docs/门禁规范.md` 零改动；自跑 `check:standards` RC=0（19 族 / 143 条）、`fmt:check` RC=0（740 文件）；`logs/task-2-3.log`（14:13:45 与 14:15:30 两段，晚于文档 14:13:34）`check:all` 9 项 ok、RC=0。
6. **交割**：无阻塞；7 条非阻塞建议见文末交接表（S-2/S-8 交 6.3、S-4 交 2.4、S-5 交 2.5/6.5，S-3/S-6/S-9 属流程与措辞）。

## 第 2 轮整改复核（本轮）

### F-4 · `**/*.d.ts` 一行

| 新句断言 | 我的实测 | 判定 |
| --- | --- | --- |
| 10 个手写垫片 `packages/*/src/client/contracts/css-modules.d.ts` | `git ls-files '*.d.ts'` = 10，全部在该路径；`find . -name '*.d.ts'` 排除 `packages` 下无命中 → 全仓 `.d.ts` 只分布在包内 | 属实 |
| 移除静音项后 10 个文件**各命中一条** `dsh(no-default-export)` | 临时配置（仓库根，跑完即删）删 `**/*.d.ts` → `10 problems`，全为 `dsh(no-default-export)`（`R-1-CM-TYPE-8`） | 属实 |
| 行号分布：8 个 `:8:3`，`dsh-plugin-shared` / `dsh-prompt-hub` 在 `:12:3` | 实测正是这 2 包 `:12:3`、其余 8 包（`cost-panel`/`figma-mcp`/`git-worktree`/`open-design-mcp`/`open-in-editor`/`session-notification`/`ui-plus`）`:8:3` | 属实 |
| 各包 `lib/`（含 `lib/types/`）下 `292` 个 `.d.ts` 构建产物 | `find packages -path '*/lib/*' -name '*.d.ts'` = 292 | 属实 |
| 本仓 `.d.ts` 全部即两类（手写 10 + 产物 292） | `find . -name '*.d.ts'`（去 `node_modules`）= 302 = 292 + 10 | 属实 |
| 文字描述与配置级别一致 | `.oxlintrc.json` 主 `rules` 含 `dsh/no-default-export: error`（无 override 面），故对 `src/client/contracts/*.d.ts` 天然生效 | 属实 |
| 缺垫片时 `typecheck` 会在 `import css from '…module.css'` 处报找不到模块 | **未逐字复核**（需临时删/改跟踪文件，超出评审只读）；形态与 TS2307 常识一致，且不影响本行结论 | 未复核，非阻塞 |
| 收窄方向「收窄为 `packages/*/lib/**/*.d.ts` 或对 `contracts/*.d.ts` 加 override」 | 两条均可实现目标（见 S-8：优先「收窄」，删掉整项会失去显式传参侧的产物保护） | 成立 |

### `**/lib/**` 行的本轮增补（1 处命中定性）

- 断言「背后有 1 处命中：`scripts/lib/plan-coordinate.mjs:10` 的 `R-1-CM-DOC-2`」→ 实测移除该 glob 后唯一命中就是 `scripts/lib/plan-coordinate.mjs:10:1`，`1 problem`。
- 断言「该文件是计划期坐标的形态真源，注释必须列出坐标样例」→ `plan-coordinate.mjs:2` 自陈「计划期坐标的形态真源（`R-1-CM-DOC-2`）」，`:10` 的注释列出 `00 §3.1`、`模块 06`、`任务 04`、`P-03`、`波 A`、`V3）`，与该模块 `PLAN_PATTERNS` 的判据一一对应。
- 定性「有意放行、不是违规、不入 `docs/todo/`」→ 与事实一致；`R-1-CM-RS-3` 只要求登记静音项 / 理由 / 对应条款，该命中现已在静音账内被点名并给出理由，**上一轮的 S-7（建议入 `docs/todo/`）随之关闭**。唯一残留：收窄 glob 后这处会开始被判，见 S-7′。

### 其余三行（声称未改）

`**/node_modules/**`、`**/coverage/**`、`docs/**` 三行正文与第 2 轮我核过的文本逐字相同（我按上一轮记下的原句比对），故第 2 轮的判定继续有效：`node_modules`（第三方产物）、`coverage`（`vitest` 产物）、`docs`（三类宿主 + `docs/` 内仅 `docs/limits/**`）三项理由均成立。

## F-5 判定：`**/lib/**` 的净作用域（控制器点名）

**结论：在目录遍历下净作用域确实只有 `scripts/lib/**`，但这不是假陈述，定为非阻塞（S-8 → 6.3）。**

证据链（不只靠反查差值）：

| # | 实测 | 含义 |
| --- | --- | --- |
| 1 | `git check-ignore -v packages/dsh-cost-panel/lib/index.js` → `packages/dsh-cost-panel/.gitignore:2:lib/`；根 `.gitignore:5` 也有 `lib/`，`:8` 用 `!scripts/lib/` 反向放行 | 包内 `lib/` 被 git 忽略；`scripts/lib/` 是**被显式豁免入库的源码**，两者在 git 层面就已分开 |
| 2 | `/tmp` 探针：目录里放 `keep.mjs` 与 `.gitignore` 里的 `skip.mjs`，`ignorePatterns: []` → `on 1 file` | **oxlint 的目录遍历尊重 `.gitignore`**（`--no-ignore` 只关 `.eslintignore` / `--ignore-pattern`，不关 `.gitignore`） |
| 3 | 删 `**/lib/**` → `scripts packages` 从 `643` 变 `651`（+8，仅 `scripts/lib/**`） | 包内 319 个产物（`find packages -path '*/lib/*' -type f` = 319）在遍历中根本没进过 oxlint → 包内半侧在遍历路径上由 `.gitignore` 先截走 |
| 4 | glob **在**时：`oxlint packages/dsh-cost-panel/lib/index.js` → `No files found to lint`；glob **删掉**后同一文件 → `Found 1 warning and 0 errors, on 1 file` | `ignorePatterns` 对**显式传参**生效，`.gitignore` 对显式传参**不生效** |
| 5 | `scripts/lib/repo.mjs` 显式传参（glob 删掉时）→ 被 lint（`on 1 file`） | 反向对照，排除「显式传参一律懒加载」的解释 |

判定理由：`**/lib/**` 的两类对象在**匹配**与**显式传参**两个空间都真实生效，只有「目录遍历」这一条路径上包内半侧被 `.gitignore` 先挡。登记面写「覆盖两类对象…其一是各包的 `lib/`」不构成假陈述，缺的是「遍历路径已被 `.gitignore` 先排除、净增作用域是 `scripts/lib/**`」这一层说明。它与 `**/node_modules/**`（移除 0 新增文件、0 命中）、`**/coverage/**`（工作区无该目录，`.gitignore:12` 另有覆盖）同属「静音项与 `.gitignore` 重叠」，是**三行共有的系统性话题**，不该只按一行开票。故按 S-8 交 6.3，与「静音项收口」同批。

## A 评审面与回执对账

| 检查项 | 实测 | 结论 |
| --- | --- | --- |
| `git status --porcelain` | `M docs/standards/1-common-规则集承载.md`、`M .kiro/specs/…/tasks.md`（控制器写的 3 行：2.5 的 glob 反查动作、6.2 的 `R-1-CM-RS-` 行对齐、6.3 的 S-2 承接，不评）、`?? task-back/impl-2.3.md`、`?? task-back/review-2.3.md` | 与本轮面一致 |
| `git diff --stat` | 2 files changed, 21 insertions(+), 4 deletions(-)；扣 `tasks.md` 的 +3，本票文档 **+18/−4** | 与票面一致 |
| `git diff -U0` hunk 数 / 起点 | 6 / `@@ -64 +64 @@`、`-66 +66`、`-70 +70`、`-75,0 +76,5`、`-99,0 +105`、`-112 +118,9` | 三轮累计未新增 hunk，起点与控制器给的期望逐字相同 |
| 条款块 | 无 hunk 落在 64 行之前，`## R-1-CM-RS-1`～`-5`（12–58 行）零改动 | PASS |
| 越界面 | `.oxlintrc.json`、`scripts/**`（含 `scripts/lib/plan-coordinate.mjs`）、`docs/门禁规范.md`、其它条款文件 `git diff` 全空 | PASS |
| 临时配置残留 | 评审探针用的 `.oxlintrc.review-*.json` 跑完即删，删后 `git status` 与上表逐行相同；仓库根无其它 `*.json` 残留 | PASS |
| 占位标记 `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中 | PASS |
| 静音表表形 | `3 列 × 5 行`（表头 + 分隔 + 5 数据行），无列数错位 | PASS |

## B 双向等集（自写探针）

| 面 | 启用侧 | 登记侧 | 差集 | 判定 |
| --- | --- | --- | --- | --- |
| `rules`（15）+ `overrides[*].rules`（5） | 20 | 20 | 两方向 `[]` | PASS |
| `ignorePatterns` | 5（`**/node_modules/**`、`**/lib/**`、`**/coverage/**`、`docs/**`、`**/*.d.ts`） | 5（首格逐项、同序） | 两方向 `[]` | PASS |
| 状态列一致（四列表 9 行） | `error` ×5（override）+ `off` ×2 + `warn`+选项 ×2 | 状态列逐条含级别与作用域 | 0 不一致 | PASS |
| `Correctness` 默认集条数 | `npx oxlint --rules` 首行 `## Correctness (272)` | 「272 条」 | 一致 | PASS |
| 「10 条全部 `error`」vs 表内 11 行 | 11 | 11 | 票面「不动标题里的条数，留给 6.3」 | 临时态（Q5、S-2 同批） |

## C 条款归属（原文核对）

| 规则 | 挂的条款 | 条款原文要点 | 判定 |
| --- | --- | --- | --- |
| `no-console`（override，仅 `packages/*/src/**`） | `R-1-HS-LIFE-6` | 「日志经 `ctx.logger`，`src/` 内禁 `console.*`」，判面 `packages/*/src/**` | 成立（条款侧规则名写作 `dsh(no-console)` → S-5） |
| `no-var` / `eqeqeq` / `no-debugger` / `no-unused-vars` | `R-1-CM-TYPE-9` | 标题四件事 + 负例逐条点名 | 成立 |
| `dsh/no-inline-style` | `R-1-CL-I18N-5` | 该文件明写载体即此规则 | 成立 |
| `dsh/no-default-export`（本轮新挂） | `R-1-CM-TYPE-8` | 条款正是「禁默认导出」，10 个垫片被判的形态与条款一致；「有意放行」的定性由 `**/*.d.ts` 静音项承载，未虚构条款 | 成立 |

## D 判定器状态段逐句核对（`scripts/check-standards.mjs`）

| 新段说法 | 代码实际 | 判定 |
| --- | --- | --- |
| 「现有五组判据（S1–S5）」 | 头注 `:5-13` 五组，代码 S1–S5 | 属实 |
| 「S1 索引双向等集与文件头前缀一致」 | `:48-92` 正向 + `:96-99` 反向 | 属实 |
| 「S2 条款前缀、区间与序号连续」 | `:74-90` 前缀集合 / 序号连续 / 首末与区间 | 属实（另含「区间首位」，概括省略） |
| S3 句（第 2 轮改后） | `:129-133` + 调用 `:182-186`；旧口径词 `:112`；「机械算吧。」仍在 `:133` 被判 | 属实 |
| 「S4 机械判据不带立据核查」 | `:190-193` | 属实 |
| 「S5 判 `R-1-CM-RS-1` 与 `R-1-CM-RS-4`」 | `:196-240` | 属实（`docs/门禁规范.md` §1 的 RS 行仍落后 → S-5） |
| 「`R-1-CM-RS-2/-3` 的元断言（S6）未落，由 2.4 承接」 | 代码无 S6；`tasks.md` 2.4 题名 | 属实 |

## E 静音账逐项核对（`R-1-CM-RS-3` 三要素 + 五行反查）

反查方法：同一份 `.oxlintrc.json` 副本，每次只删一个 `ignorePatterns` 项，跑 `scripts packages`，跑完删除；基线 `643 files / 0 problems`。

| 静音项 | 移除后文件数 | 移除后命中 | 理由与条款列是否成立 | 判定 |
| --- | --- | --- | --- | --- |
| `**/node_modules/**` | 643（+0） | 0 | 成立（第三方产物，非本仓源码）；与 `.gitignore:3` 重叠未写 → S-8 | PASS |
| `**/lib/**` | 651（+8，仅 `scripts/lib/**`） | 1（`scripts/lib/plan-coordinate.mjs:10:1`，`R-1-CM-DOC-2`） | 成立（8 个手写源码逐字对上；1 处命中已定性为有意放行并给出理由）；遍历侧净作用域未写 → S-8；收窄后该命中如何豁免未写 → S-7′ | PASS |
| `**/coverage/**` | 643（+0） | 0 | 成立（`vitest` 覆盖率产物）；与 `.gitignore:12` 重叠未写 → S-8 | PASS |
| `docs/**` | 643（+0）；单独扫 `docs` → `No files found to lint` | 0 | 成立（三类宿主 + `docs/` 内仅 `docs/limits/**`，与 `R-1-CM-DOC-2` 判定方式②、`门禁规范` DOC 行三处一致） | PASS |
| `**/*.d.ts` | 653（+10） | 10（全 `dsh(no-default-export)`，`8×:8:3` + `2×:12:3`） | 成立（两类对象、垫片有意放行、`R-1-CM-TYPE-8`、收窄方向齐备） | PASS |

## F 门禁（自跑 + 日志）

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `pnpm check:standards` | RC=0；`check:standards通过（19 个族登记、143 条条款）` | 现场自跑 |
| `pnpm fmt:check` | RC=0；`All matched files use the correct format.`（740 files） | 现场自跑 |
| `pnpm check:all` | 9 项 `ok`、`RC=0（实测退出码）` | `logs/task-2-3.log` 14:13:45 段与 14:15:30 段；日志 mtime 晚于文档 14:13:34 |
| hunk / diff | 6 hunk、`+18/−4`、起点与期望一致 | 现场 `git diff -U0` |
| 末态 | 2 项 `M`（本票文档 + 控制器 `tasks.md`）+ 2 项 `??`（两份回执），无复核残留 | 现场 `git status --porcelain` |

## 逐点判定（对控制器本轮 5 点）

| # | 核对点 | 判定 | 依据 |
| --- | --- | --- | --- |
| 1 | F-4 新句逐字对实测（10 包行列号、`639`/`629`、`0 warnings and 10 errors`） | **PASS** | 第 2 轮整改复核表；行号分布、`+10` 差值均实测吻合 |
| 2 | 反查表至少三行复跑（含 `**/lib/**`、`**/*.d.ts`） | **PASS**（我行全跑） | E 表：`643/643/651/643/643/653`，命中 `0/1/0/0/10` |
| 3 | 整改未过度（hunk 数 / 起点 / 条款块 / 四面包 / 无临时文件） | **PASS** | A 表 |
| 4 | 门禁复跑 + `git status` 末态 | **PASS** | F 表 |
| 5 | 若批准：四条阻塞是否全部消解 + 交接清单 | **全部消解**（F-1 / F-2 / F-3 / F-4）；交接见下表 | 本文件「结论摘要」+「交接清单」 |

## 边界与门禁

- **边界判定：WITHIN**。`_Boundary: C7, C5_`：C7 内只动 `1-common-规则集承载.md` 一份，改动全在 `## 规则集登记` 节；C5 `.oxlintrc.json` 一字节未动；启用面仍 20 条，未启用任何新规则；`scripts/**` 未动（`plan-coordinate.mjs` 的命中是登记，不是修改）。
- **条款块零改动**：`R-1-CM-RS-1`～`-5` 逐字未动，`R-1-CM-RS-5` 的负例复验（「机械算吧。」）仍指向非法形态。
- **门禁新鲜度**：文档最后改动 14:13:34 < 日志 14:13:45 / 14:15:30；自跑两项与日志一致。

## 可用性 / 风险

- **本票可收口**：四条阻塞均已由实测证伪原句或证成新句，不需要再开一轮；剩余 7 条都是本票改面之外的登记/措辞/流程项。
- **S-7′ 是本轮最需要注意的后续动作**：登记面已把 `scripts/lib/plan-coordinate.mjs:10` 定性为「有意放行」，但一旦按收窄方向把 `**/lib/**` 收窄为 `packages/*/lib/**`，这个文件就会开始被 `dsh/no-plan-coordinate` 判，而 `pnpm lint` 带 `--deny-warnings` → 门禁立刻红。6.3 收窄时必须同批选一条：给该文件加 override 放行、或把真源注释改写成不触发判据的写法（例如把样例放进 `.md` 文档、代码里只留 `PLAN_PATTERNS` 的说明）。这一点登记面没写，属建议而非本票缺陷。
- **S-8 若被搁置**：静音账会长期保留「包内 `lib/` 半侧在遍历路径上有效」的读法；不影响门禁，只影响「能不能删这项」的判断质量——实测答案是「不能删」：删了遍历无差，但显式传参会把 319 个产物拉进判定并报出 warning。

## 交接清单（给控制器）

| 项 | 类型 | 去向 |
| --- | --- | --- |
| S-2 `off`/`warn` 四行补「对应条款」列（四条写 `—`） | 非阻塞，已登记 | 6.3（`tasks.md:311`） |
| S-8 静音项与 `.gitignore` 的重叠统一登记（`**/lib/**` 包内半侧在遍历下被 `.gitignore` 先截走、`**/node_modules/**`、`**/coverage/**`；差异在显式传参 vs 目录遍历） | 非阻塞，建议句已给 | 6.3（与 S-2 同批） |
| S-7′ 收窄 `**/lib/**` 时同批处理 `scripts/lib/plan-coordinate.mjs:10` 的命中（override 或改写真源），否则 `--deny-warnings` 必红 | 非阻塞，收窄前置条件 | 6.3 / C5 收窄时 |
| S-4 S6 以「表格首列」为唯一 glob 入口，并用 `**/lib/**` 行做自检样本（理由单元格含 `scripts/lib/**`、`src/**`、`packages/*/lib/**` 等非配置 glob 字样） | 非阻塞，实现建议 | 2.4 |
| S-5 `docs/门禁规范.md` §1 的 `R-1-CM-RS-` 行补 S5 载体（判 `RS-1`/`RS-4`）、把「RS-4 待落地」改为「消息编号半边已由 S5 落地」 | 非阻塞，维护层落后 | 2.5 / 6.5 |
| S-3 回执 EVIDENCE 落 `{spec}/task-back/*.log` | 非阻塞，流程 | 下一张票的回执 |
| S-6 措辞三处：`**/lib/**` 的「`tsc` 的构建产物」宜写「JS 由 `tsdown` 打包、类型由 `tsc` 产出」；「不在任何规则判定面内」宜限定为「oxlint 规则判定面」；S3 句「不以二者开头」宜写「不以『机械』/『人工』开头」 | 非阻塞，措辞 | 6.3 顺手 |
| S-9 回执反查表两处读数作用域不同（`**/*.d.ts` 行 `639` 是 `packages` 单作用域 = `629 + 10`，其余行 `643` 是 `scripts packages`），表头未标注作用域；文档侧无误 | 非阻塞，回执可读性 | 本回执就地可改，不影响裁决 |
