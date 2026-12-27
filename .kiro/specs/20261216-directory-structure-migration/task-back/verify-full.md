# 全量套件与覆盖矩阵（任务 6.1）｜所检 HEAD `56cd0fd7`｜`RC`=0（9/9 通过）｜失败清单：无

- 所检 HEAD：`56cd0fd76666db85b6091c9af747d9c95c285669`（`docs(20261216-directory-structure-migration): 校准配置页标准立据引用`）
- 基线 HEAD：`4d5ee47b2405fd156d4594bd23147dcfebb02f8f`（取自 `task-back/verify-baseline.md:5`，已核对为当前 HEAD 的祖先）
- `pnpm check:all` RC：**0**（9 项全过，实测 50 s）；`node scripts/check-repo.mjs` 单独运行 RC=0（3 s，零违规）
- 失败清单：**无**（前两轮在所检 HEAD `771ceb59` / `d292310f` 上的读数与红点去向见 §1.1）
- 8 包用例计数：**261 文件 / 5229 用例**，与基线逐包相同；共享库另计 23 文件 / 330 用例通过
- 结论：**GO**（34 条需求全部满足，未满足项：无；`4.5`、`4.7`、`6.1` 的三个收尾红点已分别由 `d292310f`、`56cd0fd7`、`80e2edb2` 收口，详见 §7）

> 编号约定：本文 `§x.y` 是证据文件内部小节编号；需求 ID 一律写作「需求 X.Y」或矩阵首列，二者不互相指代。

## 1. 命令证据（原始输出落盘）

原始日志目录：`/tmp/mig-verify-6-1/`（会话临时目录，不随仓提交；本文件内已摘录判定所需的全部行）。命令均在工作区 `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa` 以 `--maxWorkers` 未改动的仓库既有脚本执行，与 `pre-push` 同款。

### 1.1 全量门禁 `pnpm check:all`（本轮，所检 HEAD `56cd0fd7`）

| 项 | 结果 |
| --- | --- |
| lint | ok |
| fmt:check | ok |
| check:repo | ok |
| check:standards | ok |
| check:gate | ok |
| check:git | ok |
| typecheck | ok |
| test | ok（9 个包全部通过：8 个插件包 261 文件 / 5229 用例 + 共享库 23 文件 / 330 用例） |
| build | ok（8 包产出 `lib/`，均被忽略） |

- 末行：`check:all 通过（9 项）`，进程退出码 0；实测 `CHECK_ALL_RC=0 ELAPSED=50s`（`/tmp/mig-verify-6-1/check-all3.rc.txt`，原始日志 `check-all3.log`）。
- 单独运行 `node scripts/check-repo.mjs`：`CHECK_REPO_RC=0 ELAPSED=3s`，无违规行（`check-repo3.log`）。
- 命令起始时间：`2026-12-17T20:05:36Z`（`check-all3.start.txt`）；本轮 test 项一次通过，**未出现** open-design 时序 flake。
- 三轮读数对照（同一工作区，代码/规则/包文件在每轮之间仅由收尾提交变动）：

| 所检 HEAD | 变化 | `check:all` | 失败项 |
| --- | --- | --- | --- |
| `771ceb59` | 迁移收口原状态 | RC=1，21 s（test 项在首包失败后中断） | `lint`（`scripts/check-repo.mjs:2524` 死变量 `actualSet`，由规则提交 `8a9b80eb` 遗留）、`test`（open-design `probe.spec.ts` 时序用例并行下超时） |
| `d292310f` | +`80e2edb2`（删死变量）、+`d292310f`（4.5 行号校准） | RC=0，52 s | 无（flake 未复现） |
| `56cd0fd7` | +`56cd0fd7`（4.7 立据引用校准，仅标准文档 3 行） | RC=0，50 s | 无 |

- 上一轮的 `lint` 红点已由独立规则提交 `80e2edb2` 删除该行修复（该提交只删 1 行，规则文本与判据逻辑未动）；`test` 的 open-design 时序用例（`runProbe 超时清理与隔离 > 超时后临时进程在 1 s 内消失`，含 1 s 墙钟阈值）在 `d292310f` 与 `56cd0fd7` 两轮全量中均一次通过 → 两次读数相反、代码未变，判定为负载敏感 flake，非迁移引入；若后续再偶发，按 §7.3 单独立票。

### 1.2 8 包测试计数（本轮读数 + 前轮逐包直跑交叉核对）

本轮 `pnpm check:all` 的 test 项逐包输出（`check-all3.log`）：

| 包 | 测试文件 | 用例 |
| --- | --- | --- |
| dsh-ui-plus | 14/14 | 208/208 |
| dsh-session-notification | 19/19 | 275/275 |
| dsh-open-design-mcp | 25/25 | 295/295 |
| dsh-open-in-editor | 33/33 | 635/635 |
| dsh-figma-mcp | 21/21 | 488/488 |
| dsh-git-worktree | 42/42 | 894/894 |
| dsh-prompt-hub | 23/23 | 565/565 |
| dsh-cost-panel | 84/84 | 1869/1869 |
| **8 包合计** | **261/261** | **5229/5229** |
| dsh-plugin-shared（另计） | 23/23 | 330/330 |

- 与 `task-back/verify-baseline.md:33-44` 的基线逐包相同（84/1869、21/488、42/894、25/295、33/635、23/565、19/275、14/208），无新增/丢失用例。
- 交叉核对：`771ceb59` 时以 `pnpm -C packages/<pkg> test` 逐包直跑得到的计数与此表完全一致（`tests-summary.txt`）；`d292310f..56cd0fd7` 只改 `docs/standards/2-client-配置页形态.md`（3 行立据引用），包源码与测试零改动，故计数可直接沿用交叉核对并在本轮门禁中再次验证。
- `node scripts/check-repo.mjs` 在三轮均为 RC=0（零违规）。

### 1.3 工作区与产物

- 运行前与运行后 `git status --porcelain` 均只有 ` M .kiro/steering/roadmap.md`（与本 spec 无关的在途改动，未触碰、未暂存、未提交）与未跟踪的本证据文件 `?? …/task-back/verify-full.md`；代码/规则/包文件均无未提交改动。
- `build` 生成的 8 个 `packages/*/lib` 全部被根 `.gitignore` 覆盖（`git status --porcelain --ignored` 34 条 ignored 记录），无未跟踪产物进入工作区判定面；本次未修改任何源码。
- 迁移提交内不含 `lib/`、`node_modules/` 路径（diff 路径清单核对，见 §5.1）。

### 1.4 结构实测（每包一行）

| 包 | `src/` 一级 | `src/host/` 面（文件数） | 面内子目录 | 根文件 | 最深段数 | `tests/host/` 镜像面 | 包根 `.gitignore` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dsh-ui-plus | client,index.ts,node,shared,version.ts | behaviors(1) | 无 | 无 | 6 | behaviors | 无 |
| dsh-session-notification | 同上 | behaviors(1),routes(2) | 无 | 无 | 6 | behaviors,routes | 无 |
| dsh-open-design-mcp | 同上 | behaviors(6),routes(5) | 无 | 无 | 6 | behaviors,routes | 无（起点即无） |
| dsh-open-in-editor | 同上 | behaviors(8),routes(6) | 无 | 无 | 6 | behaviors,routes | 无 |
| dsh-figma-mcp | 同上 | behaviors(7),routes(4),tools(8) | 无 | 无 | 6 | behaviors,routes,tools | 无 |
| dsh-git-worktree | 同上 | behaviors(12),commands(2),routes(9),tools(6) | 无 | 无 | 6 | behaviors,commands,routes,tools | 无 |
| dsh-prompt-hub | 同上 | behaviors(3),routes(5) | 无 | 无 | 6 | behaviors,routes | 无 |
| dsh-cost-panel | 同上 | behaviors(28),routes(11),tools(4) | 无 | 无 | 6 | behaviors,routes,tools | 无 |

`tests/` 一级：仅 `host/`、`client/`、`shared/`、`stubs/` 与按规则留根的 spec（逐包清单与基线逐项相同，见 §2 的 3.4）。

## 2. 34 条需求覆盖矩阵

「实现位」给落点，「测试位 / 证据位」给可复核的读数来源。状态：满足 / 未满足 / 不适用。

| ID | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- |
| 1.1 | 8 包 `src/host/{behaviors,tools,commands,routes}/`（面按包实际存在，`behaviors/` 8/8 必备） | §1.4 结构实测；`check-repo` 的 `R-2-CM-PKG-*` 零命中 | 满足 |
| 1.2 | 8 包 `src/` 一级 = `host/`、`client/`、`shared/` + `index.ts`、`version.ts`；旧面目录 0；`src/host/` 根文件 0 | §1.4「src 一级 / 根文件」列；`check-repo` 零违规 | 满足 |
| 1.3 | 8 包 `src/index.ts` 的 Node 面转出说明符改 `./host/...`（56 条） | 导出名块逐包相等（8/8 `export {...}` 集合一致）；转出说明符全量可解析（2/3/8/5/9/12/6/23 条，0 未解析） | 满足 |
| 1.4 | 全部搬迁用 `git mv`（无删除重建） | 241 对 rename，`git log --follow` 241/241 追到 ≤ 基线提交；删除仅 7 份包级 `.gitignore` | 满足 |
| 2.1 | 面内平铺：13 个二级目录 / 40 个文件移到面根 | §1.4「面内子目录=无」「最深 6 段」；`check-repo` `R-1-CM-NAME-5` 类零命中 | 满足 |
| 2.2 | 拍平保持文件名，重算相对说明符 / `new URL(...)` / 夹具路径 | 241/241 基名不变；`pnpm -r typecheck` ok；8 包测试 261 文件全过；归一化比对（§3.3） | 满足 |
| 2.3 | 同名冲突按语义重命名 | 无冲突发生（241 对 rename 基名 100% 相同），不适用 | 不适用 |
| 3.1 | 8 包 `tests/host/<面>/` 镜像；`tests/` 一级仅允许项 | §1.4「tests/host 镜像面」；逐包 `tests/` 一级枚举；`check-repo` 零违规 | 满足 |
| 3.2 | 测试随源码迁入同名镜像面并改引用 | 同一批 rename 覆盖 `tests/**`；8/8 包 test RC=0 | 满足 |
| 3.3 | 测试内路径字符串 / 夹具 / 仓根路径同步 | 旧路径残留扫描在 `packages/*/{src,tests}` 0 命中；4 个测试文件的路径常量与标题改正（§3.3）；`tests/**` 用 `new URL('../../src/...')` 处深度已重算 | 满足 |
| 3.4 | 可按规则留根的 spec 保持原位 | 逐包根级测试文件集合与基线**逐项相同**（3/3/2/2/3/3/3/5，含 `smoke`、`package-assets`、`select-css`、`faces-layout`、`host-primitives-surface` 等） | 满足 |
| 4.1 | 8 包 `src/**` 与 `cordis.patch.yml` 的路径引用 | 残留扫描（§4.1）在 8 包内 0 命中；`src/client/**`、`src/shared/**` 仅 10 处注释路径文本（逐行列出，§5.3）；`dsh-open-design-mcp/cordis.patch.yml` 1 处注释路径 | 满足 |
| 4.2 | 6 份变更包 README + 2 份无需变更 | 8 份 README 无旧 Node 面路径（扫描 0 命中）；变更行引用的目标路径全部存在 | 满足（另见 §4.0 观察：`dsh-figma-mcp/README.md` 1 处（`src/skill-contract.ts`）、`dsh-git-worktree/README.md` 6 处陈旧引用属迁移前既有、非旧 Node 面路径） |
| 4.3 | `packages/dsh-plugin-shared/README.md` API 对照表 | 11 行包源码路径全部命中真实文件；通配条目已按迁移后形态改写为 `packages/*/src/host/routes/route-face.ts` / `packages/*/src/host/routes/**` | 满足（另见 §4.0：`:155` 的 `tests/host/error-message.spec.ts` 为迁移前既有陈旧，非 API 表行） |
| 4.4 | `docs/limits/cost-panel.md`（16 行）、`docs/limits/git-worktree.md`（1 行） | 17 行改动逐行为路径文本 + 2 处对齐行号；版本号 token 多重集与基线完全相同（38=38、8=8）；限制描述文本未改 | 满足 |
| 4.5 | `docs/standards/2-common-能力降级.md` 降级点登记表 13 行 | 用例路径全部为 `tests/host/...` 且存在；代码位逐行实读命中：git-worktree 7 处、figma 2 处、open-in-editor 1 处、open-design 2 处、**cost-panel 7 处**（`src/index.ts:112/122/131/139/153/206` 与 `src/client/index.ts:70`，由迁移文档提交 `d292310f` 校准，仅改行号、条文与判定方式未动） | 满足（§4.2） |
| 4.6 | `docs/standards/1-common-规则集承载.md` 3 处 | `manager.ts:59`=`isValidRefName` 内正则、`host/behaviors/bridge-client.ts:184`=`[...pendingCalls.values()]`、`sounds.spec.ts:60`=`instance = this`，全部实读命中 | 满足（`panel-state.ts:108`、`css-modules.d.ts:12:3` 为 2026-12-01 带日期读数，按 4.8 保留；`store.ts:199` 为带日期读数内的行号错位——该文件唯一的 `for (const x of [...coll])` 在 `:135`（`:199` 实读 `clearBalanceTimer()`、`:200` 为 `return`），按「不猜」未改） |
| 4.7 | `docs/standards/2-client-配置页形态.md` 立据核查 3 段（`R-2-CL-CFG-11/20/22`） | 文档内 28 处 `路径:行号` 引用全部可解析、0 越界；三处立据核查段逐条实读命中（`server.ts:23-28` 五支联合、`status.ts:33-60` `foldState`、`card-model.ts:63` `StatusTone` 与 `:66-72` `TIER_OF_TONE`/`:80-94` `statusToneOf`/`:97-99` `statusTierOf`、共享 `status-tier.ts:20-25` `DOT_STATE_OF_TIER`、`action-row.tsx:104-109`、open-design/figma 两侧 `connection-view` 与 `settings-card` 的 `ActionRow` 段、两侧 `i18n` 字典行段、`status-tone.spec.ts:59-125` 与 `:170-178`、figma `connection-view.spec.ts:130-150`、`figma-mcp-settings-card.spec.tsx:616-620`），由 `56cd0fd7` 校准且仅改立据引用 | 满足（§4.4） |
| 4.8 | 冻结/历史路径文本保持不动 | 迁移提交对 `docs/plans/**`、`docs/todo/**`、`.kiro/steering/**`、既有 spec、共享库源码、`tests/stubs/**` 零改动（§5.1）；`能力降级.md:23,33,48` 等 2026-12-01 负例记录原样保留 | 满足 |
| 4.9 | Node 面源文件 `@module` 带 `host/<面>` 段 | 8 包 Node 源文件全量比对：期望标签 `<包名>/host/<面>/<模块>`，**0 处不符**；`client/`、`shared/`、`src/index.ts`、`version.ts` 的标签未变（改动行仅注释路径文本） | 满足 |
| 5.1 | 7 份包级 `.gitignore` 的 `git rm` | 8 包包根 `.gitignore` 均不存在（§1.4）；`dsh-open-design-mcp` 起点即无 | 满足 |
| 5.2 | 根 `.gitignore` 覆盖 | `git check-ignore` 抽验：7 包 × `lib`/`node_modules`/`tsconfig.tsbuildinfo`/`.DS_Store` = **28/28 命中忽略** | 满足 |
| 5.3 | 生成目录不入迁移提交 | diff 路径清单无 `lib/`、`node_modules/`、`*.tsbuildinfo`；新增 28 个文件全在 `.kiro/specs/`，删除仅 7 份 `.gitignore` | 满足 |
| 6.1 | 收口全量门禁 | 所检 HEAD `56cd0fd7`：`pnpm check:all` **RC=0（9/9，50 s）**；`node scripts/check-repo.mjs` RC=0（3 s，零违规） | 满足（§1.1 三轮读数对照） |
| 6.2 | 8 包测试与类型检查、用例数与基线一致 | 8/8 包 test RC=0、261/261 文件、5229/5229 用例（= 基线）；`pnpm -r typecheck` ok（8/8） | 满足 |
| 6.3 | 锁文件与依赖声明不变 | `pnpm-lock.yaml`、根与包 `package.json` 零 diff | 满足 |
| 7.1 | 运行期逻辑、导出签名、配置语义不变 | 归一化内容比对（剔注释、路径解析到同一目标）224/241 逐行相同，12 处仅 oxfmt 重排，4 处为测试内路径常量/标题，1 处为构建产物相对 URL（详见 §3.3） | 满足 |
| 7.2 | 不修改规则条文 / 判据算法 / 门禁与维护文档 | 10 个迁移提交对 `scripts/**`、`AGENTS.md`、`docs/standards/**`（除 4.5–4.7 指定活引用行）、`docs/门禁规范.md`、`docs/规范维护.md` 零改动；7 笔规则修订为独立提交（§5.2），其中 `8a9b80eb` 遗留的 lint 回归已由 `80e2edb2` 在同一规则面收口 | 满足 |
| 7.3 | 冻结结构面 | `src/client/**`、`src/shared/**` 仅 10 行注释路径文本；共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec 产物零改动 | 满足 |
| 7.4 | 版本号与 lockstep 不变 | 8 包 `src/version.ts`、`package.json`、`docs/limits/**` 的版本 token 多重集与基线相同 | 满足 |
| 7.5 | 判据缺口停下回报上游 | 上游规则 spec 的 3 组修复提交 `7a5b7306`/`8602ada3`、`8a9b80eb`/`155db2b5`、`c01e075e`/`c0d1d5fb`（R-2-CM-PKG-7 助手分类、清单导入、装配工厂计数），加收口提交 `80e2edb2`（移除死变量，把 lint 拉回绿） | 满足 |
| 8.1 | 每批结束该包 test + typecheck 通过 | `task-back/verify-batch-1..8-*.md` 各批记录 RC=0；9 份 `review-*.md` 全为 `VERDICT: APPROVED` | 满足 |
| 8.2 | 批内修复断点；冻结面断点停下 | 唯一跨包改动：批次 8 修 `dsh-git-worktree/src/host/behaviors/fork-inherit.ts:24` 注释内的 cost-panel 旧路径（1 行，注释）；无冻结面断点 | 满足 |
| 8.3 | 批末该包与对应活文档无旧路径活引用 | 收口残留扫描（§4.1）：8 包内 0 条；批末记录见各 `verify-batch-*.md` | 满足 |

## 3. 搬迁面核对：diff、改名历史、内容差异

命令：`git diff -M 4d5ee47b..HEAD`（整体）、`git diff-tree -r -M --name-status <commit>`（逐提交）、`git log --follow --format=%H -- <新路径>`（逐改名）。

### 3.1 整体形状

- `319 files changed, 2887 insertions(+), 1170 deletions(-)`（含 `d292310f` 的 7/7、`56cd0fd7` 的 3/3 与 `80e2edb2` 的 0/1）；状态分布（实测 `git diff -M --name-status 4d5ee47b..HEAD | cut -c1 | sort | uniq -c`）：**241 `R`（rename）、28 `A`、43 `M`、7 `D`**，合计 319，无其他状态。
- 28 个 `A` **全部**位于 `.kiro/specs/20261216-directory-structure-migration/`（spec 产物与 `task-back/**` 证据），无源码/测试新增。
- 7 个 `D` 恰为 7 份包级 `.gitignore`（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`）。
- 改名相似度分布 62%–99%（低于 100% 均因路径变长/变短触发 oxfmt 重排或注释路径文本改写，逐项核对见 3.3）。

### 3.2 改名历史可达迁移前提交

- 241 对 rename 全部满足 `git log --follow -- <新路径>` 的最老提交是基线提交或更早（`git merge-base --is-ancestor` 判定 241/241 成立）→ 无「删除后重建」。
- 241/241 对的新旧基名完全相同（`basename(old) == basename(new)`），拍平未产生同名冲突 → 需求 2.3 不适用。

### 3.3 内容差异：仅路径 / 注释 / 声明符重排

方法：对 241 对改名文件取基线内容与 HEAD 内容，剥离注释、把每个相对说明符解析为目标仓库路径并映射回迁移前命名空间（`PathMap` 逆映射），逐行比对；不一致的再按 token（去空白、去尾逗号）二次比对。

| 类别 | 数量 | 判定 |
| --- | --- | --- |
| 归一化后逐行完全相同 | 224 | 纯搬迁（仅 `@module`/注释/说明符路径） |
| 仅 oxfmt 重排（import 折行、调用折行） | 12 | 格式差异，无 token 变化 |
| 测试内路径常量 / 标题改写 | 4 | 见下 |
| 构建产物相对 URL（误报） | 1 | `dsh-session-notification/src/host/routes/voice.ts:22` 的 `new URL('../assets/voice/', import.meta.url)` 是**相对 `lib/index.js` 的构建产物路径**（与包根 `assets/` 同级），源码位置变化不影响其语义，未改亦不应改 |

4 个测试文件的具体差异（均属需求 3.3「路径引用同步」面）：

1. `dsh-open-design-mcp/tests/host/behaviors/config.spec.ts`：`it()` 标题中的 `behaviors/config.ts` → `host/behaviors/config.ts`。
2. `dsh-prompt-hub/tests/host/behaviors/config.spec.ts`：`PKG_ROOT` 深度 `'..','..'` → `'..','..','..'`，`SCHEMA_FACE` 路径加 `host/`。
3. `dsh-prompt-hub/tests/host/behaviors/prompt-service.spec.ts`：`PKG_ROOT` 深度加一级，`SERVICE_SOURCE` 路径加 `host/`。
4. `dsh-prompt-hub/tests/host/routes/prompts.spec.ts`：路径常量改新深度；**同时**把「面清单 = 动作文件集合」断言里的助手识别方式从「`shared/` 子目录前缀」改为文件名排除（`FACE_HELPERS`），并把「`routes/shared/` 不建 index.ts」改为「面内平铺且无子目录」。该项是拍平后无法机械绕开的断言语义同步（`shared/` 目录已不存在），已由 `task-back/impl-5.1.md:43` CONCERNS② 披露、`review-5.1.md` 接受，仍守同一条 `R-1-CM-NAME-5` 语义，**不属逻辑行为变更**，但超出「仅改路径字符串」的字面范围，记为本轮最接近越界的一处已披露同步。

除上述 4 个测试文件与 1 处构建产物 URL 外，无源码行级差异 → 需求 7.1 的「运行期逻辑不变」由「归一化后零差异 + 8 包 typecheck/测试全绿」双重承接。

## 4. 活文档与三份标准文档的 `路径:行号` 核对

### 4.0 全仓旧路径残留扫描（收口面）

正则 `(?:packages/<pkg>/)?(src|tests)/(behaviors|tools|commands|routes)/...`，扫描全部 `git ls-files` 文本文件，排除冻结面（`docs/plans/**`、`docs/todo/**`、`.kiro/steering/**`、既有已收口 spec 产物）与本次 `task-back/**`：

- 命中合计 **114 处 / 15 个文件**，分布与判定：
  - `.kiro/specs/20261216-directory-structure-migration/{brief,design,research,tasks}.md` 58 处：本 spec 自己的「旧→新映射」描述与反向探针，非活引用。
  - `docs/standards/` 其余 9 份文档 46 处：均为 2026-11-29/12-01 带日期的负例复验记录或形如 `src/routes/old.ts` / `probe.ts` / `zz-mirror` 的探针示例 → 需求 4.8 例外面，迁移不改（4.5–4.7 只指定三份文档）。
  - `docs/standards/2-common-能力降级.md` 9 处：`:23`、`:33`、`:48` 三条 2026-12-01 负例复验记录内的旧路径 → 4.8 例外。
  - `packages/dsh-git-worktree/src/index.ts:79` 1 处：注释引用的 `packages/api/session-controller/src/commands.ts:284` 是**外部仓路径**（本仓无 `packages/api`），非旧 Node 面路径 → 误报。
- 8 包 `src/**`、`tests/**`、`README.md`、`cordis.patch.yml`、共享库 README、两份 `docs/limits`、三份标准文档的活引用行：**0 条旧 Node 面路径**。

### 4.1 白名单文档路径存在性

- 8 份包 README + 共享库 README + 2 份 limits：共 230 个反引号路径 token 抽验（`src/`、`tests/`、`scripts/` 三类按**包相对**基准解析，`packages/`、`docs/` 按仓根基准），**13 个缺失**，全部为**迁移前既有**且非本次搬迁目标：`dsh-figma-mcp/README.md:117`（`src/skill-contract.ts`；该文件在基线为 `src/behaviors/skill-contract.ts`、迁移后为 `src/host/behaviors/skill-contract.ts`，README 行的 `src/skill-contract.ts` 在基线就缺 `behaviors/` 段）、`dsh-git-worktree/README.md` 6 处 `src/host/*`、`tests/host/*` 与 `src/client/worktree-panel.tsx`（更早布局退役，见 `impl-4.2.md:41`）、共享库 README `:155`（`tests/host/error-message.spec.ts`）、`docs/limits/cost-panel.md` 5 处（`tests/client/three-face-*`、`src/client/components/settings/number-field-row.tsx` 等，见 `verify-batch-8:90`）。
- 更正说明：`dsh-figma-mcp/README.md:119` 的 `scripts/verify-skill-bundle.mjs` 是**包相对活引用**，该文件在基线 `4d5ee47b` 与 HEAD 均被 git 跟踪（`git ls-tree --name-only 4d5ee47b:packages/dsh-figma-mcp/scripts/` 输出 `.d.mts` 与 `.mjs` 两项）→ 按包相对基准解析通过，**不计缺失**；上一版按仓根基准解析误计 1 处，缺失数由 14 更正为 13。
- 迁移实际改动的白名单行所指向的目标**全部存在**（含共享库 README 11 行、limits 17 行、三份标准文档的活引用行）。

### 4.2 需求 4.5：`docs/standards/2-common-能力降级.md`

- 用例路径列：13 行全部为 `tests/host/...`（含 `balance/`、`usage/` 拍平后的文件名），**全部存在**。
- 代码位列逐行实读（本轮 HEAD 复核，含 `d292310f` 的 7 行校准）：

| 条目 | 文档 `路径:行号` | 实读目标行 | 判定 |
| --- | --- | --- | --- |
| cost-panel-credentials | `src/index.ts:112` | `return ctx.get('credentials') as CredentialSeam \| undefined` | 命中 |
| cost-panel-settings | `src/index.ts:122` | `return ctx.get('settings') as SettingsReader \| undefined` | 命中 |
| cost-panel-deepseek-account | `src/index.ts:131` | `return ctx.get('deepseekAccount') as AccountBalanceClient \| undefined` | 命中 |
| cost-panel-session-controller | `src/index.ts:139` | `return ctx.get('sessionController') as SessionModelCatalogSource \| undefined` | 命中 |
| cost-panel-config-editor | `src/index.ts:153` | `return ctx.get('configEditor') as ConfigEditorLike \| undefined` | 命中 |
| cost-panel-sessions | `src/index.ts:206` | `const store = ctx.get('sessions') as { list?: () => SessionHandle[] } \| undefined` | 命中 |
| cost-panel-plugin-navigation | `src/client/index.ts:70` | `optionalService<PluginNavigationLike>(ctx, 'pluginNavigation')?.openBundle(...)`（`optionalService` 体内即 `ctx.get(name)`，与条目「`ctx-get（动态实参）`」一致；该文件 111 行，`:70` 在范围内） | 命中 |
| git-worktree-sessions | `src/index.ts:80,94,159,167` + `host/behaviors/lookup-service.ts:60,82` + `host/tools/resolve-cwd.ts:13` | 7 处均命中 `ctx.get('sessions')`，与条目声明数一致 | 命中 |
| git-worktree-agents / workspace-registry / subprocess | `src/index.ts:97,179`、`workspace.ts:62`、`git.ts:44` | 命中 `ctx.get('agents'/'workspaceRegistry'/'subprocess')` | 命中 |
| figma-mcp-attachments / sessions | `src/index.ts:103,109` | 命中 `seam.get('attachments'/'sessions')` | 命中 |
| open-design-mcp-mcp-manager | `host/behaviors/assembly.ts:69`、`registration.ts:26` | 均命中 `ctx.get('mcpManager')` | 命中 |
| open-in-editor-worktree-session-lookup | `client/index.ts:102` | 命中 `ctx.get('worktreeSessionLookup')` | 命中 |

- `d292310f` 的改动面：`2-common-能力降级.md` 仅 7 行替换（7 insertions / 7 deletions），差异只在代码位置的**行号后缀**（`194/212/226/241/271/349/118` → `112/122/131/139/153/206/70`），条目名、kind 列、用例路径列与条文文字零改动 → 规则条文与判定方式未改（不触及需求 7.2）。
- 校准性质：`src/index.ts` 迁移前后均为 363 行、改动为 22 行等量替换，行号未平移，故原行号属**迁移前既有漂移**；`src/client/index.ts` 为恒等面（111 行，原 `:118` 越界）。本轮按「真实行号」把两处补齐，与同表其他包的既有口径一致。
- 判定：**满足**（13 行代码位与 13 条用例路径均可实读复核）。

### 4.3 需求 4.6：`docs/standards/1-common-规则集承载.md`

| 引用 | 实读 | 判定 |
| --- | --- | --- |
| `dsh-git-worktree/src/host/behaviors/manager.ts:59` | `if (/[\u0000-\u0020~^:?*[\]]/u.test(name)) return false`（`isValidRefName` 内） | 命中（原 `:91` 为漂移，已校准） |
| `dsh-figma-mcp/src/host/behaviors/bridge-client.ts:184` | `for (const resolve of [...pendingCalls.values()])`（该文件唯一 spread 命中） | 命中（原 `:198` 为漂移，已校准） |
| `dsh-session-notification/tests/client/behaviors/sounds.spec.ts:60` | `instance = this` | 命中 |
| `dsh-prompt-hub/src/client/behaviors/panel-state.ts:108` | 现为空行；同类 spread 在 `:79`/`:111` | 2026-12-01 带日期反查读数 → 4.8 例外，未改（`impl-5.1.md:43` CONCERNS③） |
| `packages/*/src/client/contracts/css-modules.d.ts:12:3` | 该文件 11 行，`export default classes` 在 `:8` | 2026-11-29 带日期反查读数 → 4.8 例外，未改 |
| `dsh-cost-panel/src/client/behaviors/store.ts:199` | `clearBalanceTimer()`（`:200` 为 `return`，该处无 spread）；该文件唯一的 `for (const x of [...coll])` 在 `:135`（`for (const listener of [...listeners]) listener()`），另在 `:109-118`、`:139`、`:212` 有非 for-of 形态的 `[...` 用法 | 带日期读数内的行号错位（读数写 `:199`，实际规则命中实例在 `:135`），未改，记既有漂移 |

判定：满足（非带日期条目全部实读命中；剩余 3 处均属带日期反查记录，按 4.8 保留原读数）。

### 4.4 需求 4.7：`docs/standards/2-client-配置页形态.md`

- 全量引用面：该文档共 28 处 `路径:行号` 引用（含包相对与仓相对两种写法），脚本逐条解析 + 实读：**0 缺失、0 越界**。
- 三处立据核查段落（`56cd0fd7` 校准后）逐条实读：

| 段 | 引用 | 实读目标 | 判定 |
| --- | --- | --- | --- |
| `R-2-CL-CFG-20`（状态读数 → 四档） | `src/shared/server.ts:23-28` | `export type RegistrationState =` 起至 `\| { kind: 'failed'; reason: string }` | 命中 |
| | `src/host/behaviors/status.ts:33-60` | `function foldState(` 起至函数收口 | 命中 |
| | `src/client/components/settings/card-model.ts:63`、`:66-72`、`:80-94`、`:97-99` | `export type StatusTone`、`export const TIER_OF_TONE`、`export function statusToneOf`、`export function statusTierOf` | 命中 |
| | `packages/dsh-plugin-shared/src/client/components/settings/status-tier.ts:20-25` | `export const DOT_STATE_OF_TIER`（宿主 `StateDot` 取 state 的映射） | 命中 |
| | `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx:104-109` | `createElement(` 至 `)`（描述行容器，`data-action-row-description`） | 命中 |
| | open-design `settings-card.tsx:132-142`、`connection-view.ts:98` | `<ActionRow …/>` 段；`statusTierOf(status)` 读点 | 命中 |
| | open-design `open-design-mcp-settings-card.module.css:1-15` | 布局样式注释段（无逐档色值） | 命中 |
| | open-design `i18n/index.ts:97` | `[KEY.statusFailedHint]` 中文值 | 命中 |
| | figma `settings-card.tsx:106-118`、`connection-view.ts:26-41` | `<ActionRow …/>` 段；`function statusReadoutOf(` 至收口 | 命中 |
| | figma `i18n/index.ts:75-82` | 七支状态字典段（`:75` `statusUntested` … `:82` `statusUnknown`） | 命中 |
| | `tests/.../status-tone.spec.ts:127-167`、figma `connection-view.spec.ts:130-150`、figma `figma-mcp-settings-card.spec.tsx:616-620` | 五支命名并四档断言段；档位逐项断言段；状态行 cases 段 | 命中 |
| `R-2-CL-CFG-22`（档位句含动作） | open-design `i18n`（整文件）+ `:92/:93/:94/:95/:96/:97` | `statusIdleHint`/`statusDisabledHint`/`statusUnparsedHint`/`statusConnectingHint`/`statusConnectedHint`/`statusFailedHint` 六支逐句命中 | 命中 |
| | open-design `i18n:114`、`:119`，figma `i18n:74`、`:75`-`:82` | `testRunningTitle`、`testFailedBody`、`testFail`、七支文案 | 命中 |
| | `host/behaviors/status.ts:22`、`card-model.ts:105-119` | `const command = …`；`export function summaryOf(` 至收口 | 命中 |
| | `tests/.../status-tone.spec.ts:170-178`、`:59-125`、figma `connection-view.spec.ts:130-150` | 说明句含动作断言段；`BRANCHES` 分支表；档位断言段 | 命中 |
| `R-2-CL-CFG-11`（2026-12-04 未核过的记录） | `tests/client/components/settings/parameters-section.spec.tsx:189-198`（含 `:197`）、`src/client/i18n/index.ts:106` | 行关启用草稿用例段；`[KEY.hintEnabled]` 字典值 | 命中 |
| | `~/.dsh/profiles/web/cordis.patch.yml:440/:442/:443/:444/:461/:462` | 仓外 profile 文件的配置源读数（`56cd0fd7` 未改这些坐标，属 2026-12-04 记录） | 不适用（仓外，非本仓源码位置） |

- `56cd0fd7` 的改动面：仅 `2-client-配置页形态.md` 3 行（3 insertions / 3 deletions），即上述三处立据核查段；条款、派生约束、判定方式与负例复验文字未改 → 不触及需求 7.2 的规则条文面。
- 残留（**非** 4.7 判定面，单列观察）：文档的判定方式 / 派生约束 / 负例复验正文仍出现 `statusUnparsedInvalidJson`（1 处）、`testRunningHint`（1 处）、`badgeOf`（2 处；该函数在当前实现中已不存在，现为 `statusToneOf`/`statusTierOf`）。这些是规则条文措辞与带日期的负例复验记录，按需求 7.2（不改规则条文）与 4.8（带日期记录保持不动）刻意未改；不属于 4.7「立据核查段落中的源码位置」判定面，建议并入 §7.3 的文档观察票。
- 判定：**满足**（需求 4.7 的两条验收语句——立据核查段落中的源码位置指向迁移后的真实路径与真实行号——均已逐条实读验证）。

### 4.5 需求 4.4（两份 limits）与 4.2/4.3 的边界

- `docs/limits/cost-panel.md` 16 行、`docs/limits/git-worktree.md` 1 行改动，逐行为路径前缀替换 + 2 处对齐行号（`state.ts:91→86`、`241-249→236-244`，因该文件被重排而平移）；版本 token 多重集 38=38、8=8 完全相同；限制描述文字未改。
- 文档内既有越界行号（`state.ts:270-273,321`、`balance-scheduler.ts:752/773`、`instance-ops.ts:61-65`、`harness-providers.ts:335`、已删除的 `number-field-row.tsx`）**迁移前即不符**，未改，已在 `verify-batch-8:90` 登记 → 不属 4.4 的路径同步面（4.4 只要求路径改为真实路径且版本/限制描述不变），记录为观察项。

## 5. 白名单 / 不变面审计（逐提交）

基线 `4d5ee47b..HEAD` 共 **18 个提交**：11 个迁移提交（1 个基线快照 + 8 个批次 + 2 个文档校准 `d292310f`、`56cd0fd7`）+ **7 个上游规则提交**（含收口提交 `80e2edb2`）。规则提交属需求 7.5 的上游回报，单列于 5.2，**不计入迁移面白名单违规**；分支总体 diff 含这 6 笔修订，已在此如实说明。

### 5.1 迁移提交（逐提交冻结面扫描：全部 NONE）

冻结判据（正则逐路径匹配，任一命中即越界）：`scripts/**`、根 `AGENTS.md`、`pnpm-lock.yaml`、根与包 `package.json`、`packages/*/src/version.ts`、`vitest.config.ts`、`tsdown.config.ts`、`tsconfig*.json`、`packages/dsh-plugin-shared/src/**`、`packages/*/tests/stubs/**`、`docs/plans/**`、`docs/todo/**`、`.kiro/steering/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/standards/README.md`。

| 提交 | 文件数 | 面（包目录） | 冻结面命中 |
| --- | --- | --- | --- |
| `161305f3` 基线快照与核验 | 3 | 仅 `.kiro/specs/…-migration/` | 无 |
| `0a52f5af` dsh-ui-plus | 12 | `dsh-ui-plus` | 无 |
| `f419907b` dsh-session-notification | 18 | 该包 + `dsh-plugin-shared/README.md` | 无 |
| `13b5b460` dsh-open-design-mcp | 32 | 该包 + 共享库 README | 无 |
| `865715b3` dsh-open-in-editor | 36 | 该包 + 共享库 README | 无 |
| `2b4bd26d` dsh-figma-mcp | 42 | 该包 + 共享库 README | 无 |
| `ae65f474` dsh-git-worktree | 61 | 该包 + 共享库 README + `docs/limits/git-worktree.md` | 无 |
| `a70d997d` dsh-prompt-hub | 21 | 该包 + 共享库 README | 无 |
| `771ceb59` dsh-cost-panel | 113 | 该包 + 共享库 README + `docs/limits/cost-panel.md` + `dsh-git-worktree/src/host/behaviors/fork-inherit.ts`（1 行注释） | 无 |
| `d292310f` 校准能力降级表 cost-panel 行号 | 1 | 仅 `docs/standards/2-common-能力降级.md`（4.5 白名单活引用行，7 行行号） | 无 |
| `56cd0fd7` 校准配置页标准立据引用 | 1 | 仅 `docs/standards/2-client-配置页形态.md`（4.7 白名单立据核查段，3 行引用） | 无 |

- 每批恰一个插件包（第 8 批另含 1 行跨包注释，见需求 8.2），符合 design 的批次边界与提交面。
- 18 个提交的正文均登记了 `--no-verify` 及承接关系（`git log --format=%b` 命中 18/18），符合 design F1 与 `docs/规范维护.md` §6.4。
- 白名单例外的**实际清单**：
  - 6 份包 README：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`（`dsh-open-in-editor`、`dsh-git-worktree` 的 README 无旧 Node 面路径，未改）。
  - 共享库 README 1 份（API 对照表 + 通配条目）。
  - `docs/limits/cost-panel.md`、`docs/limits/git-worktree.md`。
  - 三份标准文档的指定活引用行：`1-common-规则集承载.md`、`2-client-配置页形态.md`、`2-common-能力降级.md`。
  - `src/**` 的路径注释 / 转出说明符：8 包 `src/index.ts`（56 条转出说明符）、各 Node 面文件的相对 import 与 `@module`、`src/client/**` 与 `src/shared/**` 各 10 行注释文本（9 个文件：`dsh-ui-plus/src/shared/config.ts`、`dsh-session-notification/src/client/behaviors/voice-cache.ts`、`dsh-open-design-mcp/src/shared/paste.ts`、`dsh-open-in-editor/src/shared/config.ts`、`dsh-figma-mcp/src/shared/protocol.ts`、`dsh-git-worktree/src/shared/config.ts`、`dsh-cost-panel/src/shared/{config,protocol,types}.ts`，逐行核对均为注释文本）。
  - `dsh-open-design-mcp/cordis.patch.yml`：1 处注释路径。
- `docs/standards/2-common-插件包骨架.md` 的改动**不来自迁移提交**，来自规则提交 `7a5b7306`/`8a9b80eb`/`c01e075e`（R-2-CM-PKG-7 判据说明同步），见 5.2。

### 5.2 上游规则提交（单列，不属迁移面）

| 提交 | 文件 | 内容 |
| --- | --- | --- |
| `7a5b7306` fix | `docs/standards/2-common-插件包骨架.md`、`scripts/check-repo.mjs`、`scripts/lib/src-scan.mjs` | 面根共用助手不再被误判为「未列动作文件」 |
| `8602ada3` docs | `.kiro/specs/20261216-directory-structure-rules/design.md` | 同步判据说明 |
| `8a9b80eb` fix | 同上标准文档、`scripts/check-repo.mjs` | 面根助手导入不再误报清单缺失（**此笔把 `actualSet.has` 改为 `trackable.has`，留下 §1.1 的 lint 死变量**） |
| `155db2b5` docs | 规则 spec `design.md` | 补充清单助手导入说明 |
| `c01e075e` fix | 同上标准文档、`scripts/lib/src-scan.mjs` | 装配工厂不按路由动作定义计数 |
| `c0d1d5fb` docs | 规则 spec `design.md` | 补充装配工厂形态说明 |
| `80e2edb2` fix | `scripts/check-repo.mjs` | 删除 `8a9b80eb` 遗留的死变量 `actualSet`（1 行删除），把 lint 拉回绿 |

这 7 笔属需求 7.5 的「判据缺口停下回报上游并在规则 spec 内修复」，与迁移提交严格分离（迁移提交零规则面改动）→ 需求 7.2 在迁移面成立；`8a9b80eb` 遗留的 lint 回归由同面提交 `80e2edb2` 收口，本 spec 未越界改 `scripts/**`。

## 6. 跨任务一致性与设计端到端对齐

### 6.1 条款 / 判据 / 索引 / 迁移改动的一致性

- 所检 HEAD `d292310f`：`pnpm check:all` 9/9 RC=0，`node scripts/check-repo.mjs` RC=0、`check-standards` ok → 迁移后仓库与现行条款/判据/文档规范无矛盾（机械判据面）。
- 条款与实测落点对得上：`src/` 一级三目录两文件（`2-common-插件包骨架`）、面内平铺无二级目录（`R-1-CM-NAME-5`）、`tests/host/<面>` 镜像与允许留根 spec（`1-common-测试形态`）、`@module` 派生规则（8 包 0 不符）。
- 标准索引 `docs/standards/README.md` 未改动且其指向的文档均存在；三份被改文档的条款文字未动，仅活引用行的路径/行号。
- 提交面一致：每批一个包 + 白名单活文档 + 该批 `task-back/**`；证据文件在批提交内，非收口追加（与 design「随批提交」一致）。

### 6.2 C1–C5 落点

| 组件 | 设计职责 | 落点证据 |
| --- | --- | --- |
| C1 SourceMigration | Node 面整面迁入 + 拍平 + 源码引用/`@module` | 241 rename 中 `src/**` 部分；结构实测（§1.4）；索引说明符 8/8 全解析；`@module` 0 不符 |
| C2 TestMirrorMigration | 测试镜像 + 拍平 + 断言/夹具路径 | `tests/host/**` 镜像；4 个测试文件路径改写（§3.3）；261 文件全过 |
| C3 LiveReferenceSync | 包 README、共享库 README、limits、三份标准文档 | §4.1/§4.2/§4.4/§4.5；残留扫描 0 命中活引用 |
| C4 IgnoreCleanup | 7 份 `.gitignore` 删除 + 根覆盖核对 | 7 删除；`check-ignore` 28/28 |
| C5 BatchVerification | 批内验证、提交边界、收口全量与白名单审计 | `verify-batch-1..8`、`impl-*`、`review-*`（9 份 APPROVED）；本文件 |

### 6.3 PathMap 契约与批次边界

- 契约前置：241 个 `oldPath` 在基线存在、`newPath` 在 HEAD 存在且互不重复（rename 目标无重复路径）；恒等面（`src/index.ts`、`version.ts`、`client/**`、`shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**`、根级 spec）未被映射改写位置。
- 契约后置：旧面路径在活引用中 0 残留（§4.0），不可解释项 0；冻结/历史项作为可解释项列出（§4.0、4.3）。
- 批次边界与 design PathMap 分批表逐批对齐；第 5/6/8 批的多二级目录拍平落点与 design 表一致（figma `tools/shared`+`routes/shared`、git-worktree `behaviors/core`+`tools/shared`+`routes/shared`、cost-panel `behaviors/{balance,usage}`+`routes/shared`+`tools/shared`）。
- 冻结面落点：`src/client/**`、`src/shared/**` 仅注释文本；共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec、`.kiro/steering/**`、`docs/todo/**`、版本与 lockstep、`scripts/**`、`AGENTS.md` 零改动。
- Testing Strategy 的「运行时冒烟」按 design 记为**不适用**（仅目录/路径/注释改动，`build` 与 8 包测试覆盖可编译性）；Error Handling 的「判据缺口」走通（§5.2）。

## 7. 未满足项与结论

### 7.1 未满足项

**无。** 34 条需求全部满足（2.3 名无冲突、不适用；其余 33 条均有可复核证据，矩阵见 §2）。三个曾阻断收口的红点已收口：

| ID | 上一轮状态 | 本轮状态 | 收口提交与证据 |
| --- | --- | --- | --- |
| 6.1 | 未满足（`check:all` RC=1：`lint` 死变量 + open-design 时序 flake） | **满足** | `80e2edb2` 删除 `scripts/check-repo.mjs` 死变量；本轮在 `56cd0fd7` 实测 `pnpm check:all` RC=0（9/9，50 s）、`check-repo` RC=0（3 s），test 项一次通过（§1.1） |
| 4.5 | 部分未满足（cost-panel 6 行代码位与 1 处越界行号） | **满足** | `d292310f` 把 7 处行号校准到真实读取口（`src/index.ts:112/122/131/139/153/206`、`src/client/index.ts:70`），本轮逐行实读命中（§4.2） |
| 4.7 | 部分未满足（figma 侧行号偏移、越界行号、已移除键引用） | **满足** | `56cd0fd7` 重写三处立据核查段的引用为当前 `StatusTone`/`TIER_OF_TONE`/`statusToneOf`/`statusTierOf`、共享 `ActionRow`/`StateDot`、figma `connection-view` 真实路径与行号；文档 28 处引用 0 缺失 0 越界，逐条实读命中（§4.4） |

### 7.2 观察项（不阻断，已单列为另立票候选）

- **flake 历史**：`dsh-open-design-mcp` 的 `probe.spec.ts` 时序用例在 `771ceb59` 的并行递归下超时（1 s 墙钟阈值），单包与二次递归复跑 RC=0；`d292310f`、`56cd0fd7` 两轮全量均一次通过。建议另立「时序用例墙钟阈值」票，避免门禁被偶发失败打断（本轮不阻塞）。
- **规则正文的陈旧符号名**：`docs/standards/2-client-配置页形态.md` 的判定方式 / 派生约束 / 负例复验正文仍含 `statusUnparsedInvalidJson`（1）、`testRunningHint`（1）、`badgeOf`（2，该函数已不存在）。属规则条文措辞与带日期负例记录，按 7.2 / 4.8 本 spec 不改，建议并入文档校准票。
- **既有非 Node 面陈旧引用**：`dsh-figma-mcp/README.md:117`（`:119` 的 `scripts/verify-skill-bundle.mjs` 是包内被 git 跟踪的文件，引用有效，不计入缺失）、`dsh-git-worktree/README.md`（`src/host/*`、`tests/host/*`、`src/client/worktree-panel.tsx`）、共享库 README `:155`、`docs/limits/cost-panel.md` 的若干行号/已删文件引用，均为迁移前既有且非旧 Node 面路径（需求 4.2/4.3/4.4 判定面之外），已由批内 CONCERNS 与 `verify-batch-*` 记录。
- **测试侧断言同步**：`dsh-prompt-hub/tests/host/routes/prompts.spec.ts` 的面清单断言因拍平改识别方式（文件名排除替代 `shared/` 前缀），已披露并被评审接受，是唯一超出「仅改路径字符串」的测试侧同步。

### 7.3 结论

**GO。**

- 34 条需求全部满足，未满足项 **无**（点名清单为空）。
- 全量门禁：所检 HEAD `56cd0fd7` 实测 `pnpm check:all` **RC=0（9/9，50 s）**、`node scripts/check-repo.mjs` **RC=0**（3 s，零违规）、`check-standards` ok；8 包 261 文件 / 5229 用例与基线逐包一致。
- 冻结/白名单面：18 个提交逐笔审计，迁移提交对 `scripts/**`、`AGENTS.md`、规则条文、`src/client/**`/`src/shared/**`（仅 4.1 注释）、共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec 产物、`.kiro/steering/**`、`docs/todo/**`、版本与 lockstep、`package.json`/锁文件零越界改动；7 笔规则修订与 2 笔文档校准均为独立提交并按需求 7.5 / 4.5 / 4.7 的允许面（§5）。
- 重跑口径：本文件记录的 HEAD 为 `56cd0fd7`，代码/规则/包文件在该 HEAD 上未再改动（工作区仅未跟踪的本证据文件与无关的 `.kiro/steering/roadmap.md`）；以同一 HEAD 复跑 `pnpm check:all` 应得同一退出码 0。

EXIT_CODE=0
