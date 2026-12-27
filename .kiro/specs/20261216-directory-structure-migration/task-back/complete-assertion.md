# 完成断言（任务 6.2）｜所检 HEAD `56cd0fd7`｜证据时刻 2026-12-18T04:06:29+08:00（全量）／04:20+08:00（本次轻量复核）｜断言 **`FEATURE_GO`**

## 0. 断言与口径

- 断言结论：**`FEATURE_GO`**（本 feature 可交付）。不是 `GO` 简写，也不是以「测试通过」代替其余要件——§2 五个要件逐项各附一线证据位。
- 所检 HEAD：`56cd0fd76666db85b6091c9af747d9c95c285669`（`docs(20261216-directory-structure-migration): 校准配置页标准立据引用`，提交时刻 `2026-12-18T04:05:18+08:00`）。
- 证据复用口径：全量读数为任务 6.1 在**同一 HEAD** 上的新鲜结果，起始 `2026-12-17T20:05:36Z`（＝`2026-12-18T04:05:36+08:00`，晚于 HEAD 提交 18 s），RC 落盘时刻 `04:06:29`。依据 `design.md:339`「全量 `pnpm check:all` 只在最终提交状态跑一次，后续校验环节复用同一份落盘证据，不重复跑」。本任务**未重跑** `pnpm check:all`，也未重跑任何全量测试。
- 任务 6.3 的口径（`tasks.md:113-118`）：只做收口证据提交（收录 `task-back/**` 与 spec 产物、`--no-verify`、不改代码/规则/包），**不重跑全量**；因此本断言不因 6.3 的提交动作而失效，其有效期由 §1 的只读新鲜性核验维持。

## 1. 新鲜性核验（只读命令；证据产生后代码零改动）

| 核验项 | 命令 | 结果 |
| --- | --- | --- |
| HEAD 之后是否有提交 | `git rev-list --count 56cd0fd7..HEAD` | **0**（HEAD 即 `56cd0fd7`） |
| 代码/规则/包/锁定面是否有未提交改动 | `git status --porcelain -- packages scripts docs/standards docs/limits package.json pnpm-lock.yaml AGENTS.md docs/plans` | **空**（零命中） |
| steering 面的既有改动（不属迁移面） | `git status --porcelain -- .kiro/steering` | ` M .kiro/steering/roadmap.md`（`+21` 行）——自基线 `4d5ee47b` 开工时即存在（`verify-baseline.md:24`：「开工前仅预存 ` M .kiro/steering/roadmap.md`（非本任务产生）」），与本 spec 无关，**不是 6.1 证据产生后的新增改动**，本任务未动未提交 |
| 工作区全部改动面 | `git diff --name-only HEAD` | 仅两处**文档**：`.kiro/specs/20261216-directory-structure-migration/tasks.md` 与 `.kiro/steering/roadmap.md`（后者属基线既有改动，见上一行） |
| 其中 `tasks.md` 的差异性质 | `git diff -U0 -- .kiro/specs/…/tasks.md` | 5 行，全部是 `- [ ]` → `- [x]`（2、3、4、5、6.1 勾选），**无内容改写**。6.2 / 6.3 两行未勾（由控制器在收口时翻） |
| 其中 `roadmap.md` 的差异性质 | `git diff --stat -- .kiro/steering/roadmap.md` | `+21` 行（只增不删）；性质与来源同上一行（基线既有，`verify-baseline.md:24`），本任务未动、未提交 |
| 未跟踪文件 | `git status --porcelain` | 仅 `task-back/**` 下的证据文档（`verify-full.md`、`review-6.1.md`、本文件，及随评审落盘的 `review-6.2.md`）——纯 spec 证据 |
| 时间序自检 | 见下表 | HEAD 提交 < 全量起始 < 全量 RC < 证据文件落盘 < `review-6.1` < 本文件 |
| 机械面现时复核 | `node scripts/check-repo.mjs`（**仓根**执行） | **RC=0**，单行输出 `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`；日志 `/tmp/mig-verify-6-2-checkrepo.log`；整改后 `04:24:18` 复跑同得 RC=0（`/tmp/mig-verify-6-2b-checkrepo.log`） |

时间序（+0800）：

| 时刻 | 事件 |
| --- | --- |
| `04:05:18` | HEAD `56cd0fd7` 提交 |
| `04:05:36` | `pnpm check:all` 起始（`/tmp/mig-verify-6-1/check-all3.start.txt`） |
| `04:06:29` | RC 落盘 `CHECK_ALL_RC=0 ELAPSED=50s | CHECK_REPO_RC=0 ELAPSED=3s`（`check-all3.rc.txt`） |
| `04:16:22` | `task-back/verify-full.md` 落盘 |
| `04:17:38` | `task-back/review-6.1.md` 落盘 |
| `04:19–04:21` | 本任务：只读新鲜性核验 + `check-repo` 复核（RC=0）+ 本文件生成 |
| `04:24:18` | 评审整改后按 §5 复跑只读命令并落盘实测（§5.1），结论不变 |

结论：全量读数产生于 HEAD 之后，其后代码/规则/包/锁定面零改动 → **读数对当前工作区代码状态新鲜**，无需重跑。

> 用法注意（不影响结论）：`node scripts/check-repo.mjs` 按 cwd 解析仓根。从 `.kiro/specs/<spec>/` 子目录执行会 RC=1（`Node.js v24.22.2` 报错栈），在仓根执行 RC=0；本文件记录的 RC=0 均为仓根执行。

## 2. 要件逐项核对（`tasks.md:109` 五项）

| 要件 | 判据 | 一线证据 | 结论 |
| --- | --- | --- | --- |
| 全量套件结果 | `pnpm check:all` 9 项全过、`check-repo` 零违规 | `verify-full.md:18-28`（逐项 ok 表）、`verify-full.md:30`（末行 `check:all 通过（9 项）`）、`verify-full.md:31`（`check-repo` RC=0）、`check-all3.rc.txt` | 满足 |
| 运行时冒烟 | 按 design 记为不适用（本次仅目录与路径/注释改动；`build` 与包测试覆盖可编译性） | `design.md:337`（表格原行 + 通过判据「记为不适用并说明理由」）、`verify-full.md:324`、`verify-full.md:28`（build ok） | **不适用（有设计授权）** |
| 需求覆盖 | 34 条需求全部满足，未满足项点名 | `verify-full.md:85-125`（34 行矩阵，逐条状态）、`verify-full.md:328-330`（未满足项：无） | 满足 34/34 |
| 跨任务集成 | 8 批次 transfer/引用/共享文档/规则修订与全量门禁一致，各批评审 APPROVED，`check-repo` 0 违规 | `verify-full.md:122`、`verify-full.md:252-297`、本次 `rg '^- VERDICT: (?!APPROVED)'` 0 命中（10 份评审） | 满足 |
| 设计对齐 | C1–C5、PathMap 契约、批次边界、冻结面落位均有落点 | `verify-full.md:301-324`（§6.1–§6.3）、`design.md:241-299` | 满足 |

### 2.1 全量套件结果

- `pnpm check:all`：**RC=0，9/9 通过，实测 50 s**。九项逐项为 `lint`、`fmt:check`、`check:repo`、`check:standards`、`check:gate`、`check:git`、`typecheck`、`test`、`build`，全部 `ok`（`verify-full.md:18-28` 表）；末行 `check:all 通过（9 项）`，进程退出码 0（`verify-full.md:30`；原始日志 `/tmp/mig-verify-6-1/check-all3.log`）。
- `node scripts/check-repo.mjs` 单独运行：**RC=0，3 s，零违规行**（`verify-full.md:31`；三轮 RC=0 另见 `:62`）；本任务 `04:20` 在仓根复核同为 **RC=0**（§1 表末行，日志 `/tmp/mig-verify-6-2-checkrepo.log`）。
- 8 包测试：**261/261 文件、5229/5229 用例**通过，逐包计数与 `verify-baseline.md:33-44` 完全相同（`verify-full.md:47-58` 对照表：84/1869、21/488、42/894、25/295、33/635、23/565、19/275、14/208）；共享库另计 23/23 文件、330/330 用例；`pnpm -r typecheck` ok（8/8，`verify-full.md:115`）。
- 读数历史与归属：`771ceb59` 上 RC=1（`lint` 死变量 + open-design 时序用例超时），`d292310f`、`56cd0fd7` 两轮 RC=0 且 test 项一次通过；两轮同为 RC=0、期间无相关代码改动 → 该时序用例判定为负载敏感 flake，非迁移引入（`verify-full.md:33-41` 三轮读数表；flake 判定在 `:41`，观察项另见 `:340`）。
- 结论：全量要件由 HEAD 上的真实门禁读数支撑，非推断。

### 2.2 运行时冒烟（记为不适用，附设计原文依据）

- 设计原文（`design.md:337`，Testing Strategy 表「运行时冒烟」行）：「**不适用：只迁目录与路径/注释，不改运行期行为与构建产物逻辑；`pnpm check:all` 中的 `build` 与包测试覆盖构建可编译性**」，通过判据「记为不适用并说明理由」，对应需求 `7.1`。
- 任务原文（`tasks.md:109`）同样要求「运行时冒烟（按 design 记为不适用：本次仅目录与路径/注释改动，由 `build` 与包测试覆盖可编译性）」——记录不适用是**被要求的结果**，不是缺口。
- 两项替代覆盖均已实测：`build` 项 ok（8 包产出 `lib/`，均被忽略，`verify-full.md:28`）；包测试 261 文件全过（§2.1）。行为不变另有逐文件等价性证据：归一化内容比对 224/241 逐行相同，12 处仅 oxfmt 重排、4 处为测试内路径常量/标题、1 处为构建产物相对 URL（`verify-full.md:117`）。
- 结论：**不适用**成立，且不产生「缺证据」——本要件的证据形态就是 design 的豁免行 + 替代覆盖实测。

### 2.3 需求覆盖（34/34，未满足 0）

- 矩阵：`verify-full.md:85-125`，34 行逐条给「实现位 / 测试位·证据位 / 状态」。
- 状态汇总：**满足 33 条 + 不适用 1 条（2.3）+ 未满足 0 条**。`2.3`（同名冲突按语义重命名）之所以是「不适用」而非「未满足」：241 对 rename 基名 100% 相同，冲突未发生，条款的触发条件未出现（`verify-full.md:97`）。
- 三个曾阻断收口的红点已逐个收口并附提交：`6.1`（`80e2edb2` + 本轮 RC=0）、`4.5`（`d292310f` 校准 cost-panel 7 处行号）、`4.7`（`56cd0fd7` 重写三处立据核查引用）（`verify-full.md:332-336`）。
- 条数自洽：需求 1（4）+ 2（3）+ 3（4）+ 4（9）+ 5（3）+ 6（3）+ 7（5）+ 8（3）= **34**，与 `requirements.md` 各需求下验收标准条数逐个相加一致。
- 结论：`tasks.md:107` 的「34 条验收标准全满足」成立，未满足需求 ID 清单为空（§3）。

### 2.4 跨任务集成

- 批次移交与批内验收：8 批（2.1、2.2、3.1、3.2、4.1、4.2、5.1、5.2）+ 任务 1 基线 + 任务 6.1，逐批证据 `task-back/verify-batch-1..8-*.md` 与 `impl-*.md`，各批记录包级 `typecheck`/`test` RC=0（`verify-full.md:122`）。
- 评审一致性：`task-back/review-*.md` 共 **10 份**（`review-1`、`review-2.1`、`review-2.2`、`review-3.1`、`review-3.2`、`review-4.1`、`review-4.2`、`review-5.1`、`review-5.2`、`review-6.1`），逐份 `- VERDICT: APPROVED`；本次用 `rg '^- VERDICT: (?!APPROVED)'` 反查 **0 命中**（即无 REJECTED/PENDING 残留）。份数口径：`verify-full.md:122` 记「9 份 `VERDICT: APPROVED`」，差的那 1 份是 `review-6.1.md`——其落盘 `04:17:38` 晚于 `verify-full.md` 的 `04:16:22`，撰写时尚未存在；总评审数以实测 **10 份**为准。
- 引用与 transfer 一致性：241 对 rename、`git log --follow` **241/241** 追到 ≤ 基线提交（`verify-full.md:94`、`verify-full.md:137`）；`@module` 8 包 **0 处不符**（`verify-full.md:110`）；旧 Node 面路径在活引用中 **0 未解释命中**（`verify-full.md:164-174`）；`src/index.ts` 转出集合逐包相等、说明符全解析（`verify-full.md:93`）。
- 共享文档与规则修订：每批携带白名单活文档（包 README / 共享库 README / 两份 limits / 三份标准文档指定行），10 个迁移提交对 `scripts/**`、`AGENTS.md`、规则条文零改动；7 笔规则修订 + 2 笔文档校准为**独立提交**（`verify-full.md:285-297`、`verify-full.md:299-307`），与迁移面不混装。
- 与全量门禁一致：同一 HEAD 上 `check:all` 9/9 RC=0、`check:standards` ok → 迁移结果与现行条款/判据/索引无矛盾（`verify-full.md:301-306`）。
- 计数口径：8 包 **261 文件 / 5229 用例**（以 `verify-full.md:47-58` 为准；不采用任何其它近似数）。
- 结论：8 批次 + 6.1 的产物、评审与全量门禁三方一致。

### 2.5 设计对齐

- **C1–C5 落点**：`verify-full.md:308-316` 逐组件给证据位（C1 结构实测与 `@module` 0 不符、C2 `tests/host/**` 镜像 + 261 文件、C3 §4.1–§4.5、C4 7 份 `.gitignore` 删除 + `check-ignore` 28/28、C5 批内验证与收口审计）；职责定义在 `design.md:243-249`。
- **PathMap 契约**：契约定义 `design.md:251-299`（含 `PathMapEntry` 与分批映射表）；落实核对 `verify-full.md:318-322`——前置 241 个 `oldPath` 在基线存在、`newPath` 在 HEAD 存在且互不重复，恒等面（`src/index.ts`、`version.ts`、`client/**`、`shared/**`、`tests/{client,shared,stubs}/**`、根级 spec）未被改位；后置旧面路径 0 残留。
- **批次边界**：`verify-full.md:322` 与 `design.md` 分批映射表逐批对齐，第 5/6/8 批的多二级目录拍平落点一致（figma `tools/shared`+`routes/shared`、git-worktree `behaviors/core`+`tools/shared`+`routes/shared`、cost-panel `behaviors/{balance,usage}`+`routes/shared`+`tools/shared`）。
- **冻结面落位**：`design.md:91-157`（File Structure Plan，证据落点 C5 见 `design.md:136`）；`verify-full.md:252-297` 对 18 个提交逐笔做冻结面扫描，迁移提交全部 `NONE`，`src/client/**`、`src/shared/**` 仅 10 行注释文本，共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec、`.kiro/steering/**`、`docs/todo/**`、版本与 lockstep、`package.json`/锁文件零改动。
- **设计约束「无新增持久化测试文件」**（`design.md:322`）：满足——新增 28 个文件全在 `.kiro/specs/`，删除仅 7 份 `.gitignore`（`verify-full.md:113`）。
- **Testing Strategy 的运行时冒烟**：`design.md:337` 明文「记为不适用并说明理由」，本文件 §2.2 已按要求说明理由（`verify-full.md:324` 同口径）。
- 结论：设计四要素（组件、契约、批次、冻结面）与实现落点一一对应，无悬空设计条目。

## 3. 未满足需求 ID 清单

**空。** 34 条需求全部满足（`2.3` 为条款触发条件未出现的不适用，不是未满足）；点名清单为空（`verify-full.md:330`）。

## 4. 断言

**`FEATURE_GO`——本 feature 可交付。**

| 要件 | 证据是否齐备 |
| --- | --- |
| 全量套件结果 | 齐备（HEAD `56cd0fd7` 上 `check:all` RC=0 9/9 + `check-repo` RC=0 + 261/5229 与基线一致） |
| 运行时冒烟 | 齐备（`design.md:337` 明文不适用 + `build`/包测试替代覆盖实测） |
| 需求覆盖 | 齐备（34/34 矩阵，未满足 0） |
| 跨任务集成 | 齐备（8 批 + 6.1，10 份评审 APPROVED，`check-repo` 0 违规） |
| 设计对齐 | 齐备（C1–C5、PathMap、批次边界、冻结面均有落点） |

五要件齐备且未满足需求为空 → 按 `tasks.md:107` 落 `FEATURE_GO`；若任一要件缺证据则应落 `MANUAL_VERIFY_REQUIRED` 并点名缺项（本任务不触发）。

## 5. 复核指引（复跑不改结论）

- 新鲜性：`git rev-parse HEAD`（应为 `56cd0fd7…`）、`git rev-list --count 56cd0fd7..HEAD`（应为 `0`）、`git status --porcelain -- packages scripts docs/standards docs/limits package.json pnpm-lock.yaml AGENTS.md docs/plans`（应为空）；`git status --porcelain -- .kiro/steering`（应为且仅为 ` M .kiro/steering/roadmap.md`，即基线既有项，见 §1 第 3 行）。
- 机械面：在**仓根**执行 `node scripts/check-repo.mjs`，应得 RC=0。
- 全量：如需重跑，`pnpm check:all` 须在同一 HEAD、同一工作区执行，应得同一退出码 0（`design.md:339` 规定默认复用不重跑；`tasks.md:116` 明确 6.3 不重跑）。
- 失效条件（`tasks.md:108`「新鲜证据：证据产生之后代码无改动」）：以 6.1 证据产生时刻 `04:06:29` 为基线，若其后、6.3 收口提交前在 `packages/**`、`scripts/**`、`docs/standards/**`、`docs/limits/**`、`package.json`、`pnpm-lock.yaml`、`AGENTS.md`、`.kiro/steering/**` 任一处**新出现**改动，本断言即失效，须重跑全量后再判。基线既有的 ` M .kiro/steering/roadmap.md`（`verify-baseline.md:24`，开工前即存在、与本 spec 无关）不属新增改动，不触发失效。

### 5.1 整改后实测（2026-12-18T04:24:18+08:00，HEAD `56cd0fd7`）

| 命令 | 实测输出 |
| --- | --- |
| `git rev-parse HEAD` | `56cd0fd76666db85b6091c9af747d9c95c285669` |
| `git rev-list --count 56cd0fd7..HEAD` | `0` |
| `git status --porcelain -- packages scripts docs/standards docs/limits package.json pnpm-lock.yaml AGENTS.md docs/plans` | 空（零命中） |
| `git status --porcelain -- .kiro/steering` | ` M .kiro/steering/roadmap.md` |
| `git diff --stat -- .kiro/steering/roadmap.md` | `1 file changed, 21 insertions(+)` |
| `node scripts/check-repo.mjs`（仓根） | `CHECK_REPO_RC=0`，输出 `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

ASSERTION=FEATURE_GO
EXIT_CODE=0
