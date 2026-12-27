---
STATUS: DONE
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 三处改动

> 本节与下一节是第一轮记录；其中 6 / 5 / 6 的计数已被末节「计数重校」按代码真值改写为 8 / 7 / 8 / 8（见该节的逐行表），此处保留过程以免丢掉根因。

### 1. `docs/limits/ui-plus.md:29` — 聚合共处 6 → 5

- 改前：`- 本包现与其他 6 个插件包（\`dsh-cost-panel\` / \`dsh-figma-mcp\` / \`dsh-git-worktree\` / \`dsh-open-in-editor\` / \`dsh-session-notification\` / \`dsh-whale-on-desk\`）在**同一个聚合 Tab「Heaven 插件」**内共存；…`
- 改后：`- 本包现与其他 5 个插件包（\`dsh-cost-panel\` / \`dsh-figma-mcp\` / \`dsh-git-worktree\` / \`dsh-open-in-editor\` / \`dsh-session-notification\`）在**同一个聚合 Tab「Heaven 插件」**内共存；…`
- 枚举项数：改前 6 项 → 改后 5 项（删 `dsh-whale-on-desk`，其余五项原序不动）
- 核对方式：`sed -n '29p' docs/limits/ui-plus.md` 取行；python 正则 `其他 (\d+) 个插件包` 与括号内 `` `dsh-[a-z-]+` `` 计数双读，得 **5 = 5**（计数词与枚举项数一致）

### 2. `docs/limits/plugin-shared.md:33` — 共享消费方 7 → 6

- 改前：`- **消费方为 7 个插件包**：\`dsh-cost-panel\` / \`dsh-figma-mcp\` / \`dsh-git-worktree\` / \`dsh-open-in-editor\` / \`dsh-session-notification\` / \`dsh-ui-plus\` / \`dsh-whale-on-desk\`；…`
- 改后：`- **消费方为 6 个插件包**：\`dsh-cost-panel\` / \`dsh-figma-mcp\` / \`dsh-git-worktree\` / \`dsh-open-in-editor\` / \`dsh-session-notification\` / \`dsh-ui-plus\`；…`
- 枚举项数：改前 7 项 → 改后 6 项（删 `dsh-whale-on-desk`，其余六项原序不动）
- 核对方式：`sed -n '33p' docs/limits/plugin-shared.md` 取行；python 正则 `消费方为 (\d+) 个插件包` 与「：…；」区间内的 `` `dsh-[a-z-]+` `` 计数双读，得 **6 = 6**

### 3. `docs/规范维护.md:323` — 变更记录去标识化（§7.3 最小消歧与迁移记录，`R-1-CM-TEST-8` 与 `R-1-CM-TEST-7` 口径消歧行）

- 改前（该行括号内）：`（实测 \`dsh-whale-on-desk/tests/index.spec.ts\` 被误报）`
- 改后（该行括号内）：`（实测某个包的 \`tests/index.spec.ts\` 被误报）`
- 判定事实保留：`TEST-7` 写明「`src/shared/` 与 `src/version.ts` 不计入归属判定」、`TEST-8` 留根判据漏了这句、判定器把只 import `shared` 的 spec 判为「单一半区」并要求下沉、`TEST-8` 正文补同口径且 `check-repo.mjs` 半区统计排除 `shared`、属 §2.5 最小消歧 —— 全部逐字未动，只去掉了包名前缀（`dsh-whale-on-desk/`）。
- 核对方式：`git diff -- docs/规范维护.md` 为单行 1 删 1 增；`grep -In 'tests/index.spec.ts' docs/规范维护.md` 仍命中该行（design 4.5 验收判据）；`grep -rIn -i 'whale' docs/规范维护.md` 零命中。

## 三处口径一致性核对（6 / 5 / 6，已被末节「计数重校」取代为 8 / 7 / 8 / 8）

| 口径 | 落点 | 计数词读数 | 枚举项数 | 命令 |
| --- | --- | --- | --- | --- |
| 根 README 设卡包数 | `README.md:122` | **6** 个画设置卡的插件包 | **6** 项（cost-panel / figma-mcp / git-worktree / open-in-editor / session-notification / ui-plus） | `sed -n '122p' README.md` + 括号内计数；含 whale 为 0 |
| 聚合共处 | `docs/limits/ui-plus.md:29` | 其他 **5** 个插件包 | **5** 项 | `sed -n '29p'` + 括号内计数 |
| 共享消费方 | `docs/limits/plugin-shared.md:33` | **6** 个插件包 | **6** 项 | `sed -n '33p'` + 「：…；」区间计数 |

- 三处互不矛盾：README 6 个「画设置卡」包 = ui-plus 自身之外的 5 个共处包 + ui-plus 自己的卡 → 6 与 5 不是同一集合，不折算（同 tasks.md:8 的口径提醒）。
- 根 README 已是 6（由 2.3 承接，本次未改）：`grep -n '个画设置卡' README.md` → `122:**适用对象**：本仓 6 个画设置卡的插件包（…6 项…）`。
- 实际包数对照：`ls -d packages/dsh-*` = 9 个（含 `dsh-plugin-shared`），非 shared 包 8 个；`PLUGINS_SETTINGS_CARD_ORDER` 现 8 键，故「画设置卡」6 指本档 §适用对象定义的那 6 个（其余包不复述本节）。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.3
- TASK_BRIEF: 两份 limits 的消费方计数改为删包后取值（聚合共处 6→5、共享消费方 7→6）并同步删枚举项；核对根 README 设卡包数已是 6、三处口径 6/5/6 互不矛盾；`docs/规范维护.md` 那条变更记录保留判定事实、去除该包名与其文件名。边界 C6，只动 `docs/limits/ui-plus.md`、`docs/limits/plugin-shared.md`、`docs/规范维护.md`。
- FILES_CHANGED:
  - `docs/limits/ui-plus.md`（1 行改）
  - `docs/limits/plugin-shared.md`（1 行改）
  - `docs/规范维护.md`（1 行改）
  - 回执与证据：`.kiro/specs/20261202-remove-whale-on-desk/task-back/impl-4.3.md`、`impl-4.3.log`（`*.log` 被 `.gitignore:15` 排除，不入库；关键读数已抄入本回执）
- REQUIREMENTS_CHECKED: 4.4, 4.5
  - 4.4：「画设置卡 6、聚合设置共处 5、共享消费方 6」→ 实测 6 / 5 / 6，各项计数词与枚举项数自洽（见表）
  - 4.5：该行含 `tests/index.spec.ts`、不含包名；判定事实与结论未改
- DESIGN_CHECKED: design.md 需求-验收映射第 226–227 行（4.4 判据「三处计数 = 6 / 5 / 6」、4.5 判据「该行含 `tests/index.spec.ts` 不含包名」）、第 245 行 C6 组件行（limits 计数 + 变更记录去标识化，无外部依赖，文本面）。
- RED_PHASE_OUTPUT: 不适用（计数与去标识化，无测试可先行）
- TESTS_RUN:
  - `grep -rIn -i 'whale' docs/limits docs/规范维护.md` → 零输出，`RC=1`（grep 语义 = 零命中）
  - `git status --porcelain -- docs/limits docs/规范维护.md` → 恰好 3 个文件（`M docs/limits/plugin-shared.md`、`M docs/limits/ui-plus.md`、`M "docs/规范维护.md"`）
  - `pnpm check:standards` → `RC=0`（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）
  - `pnpm check:all` → `RC=0`（9 项全 ok：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
  - 证据自证：日志内 worktree 绝对路径命中 64 处、主检出路径 0 处，证明两条门禁均在本 worktree 执行
- CONCERNS:
  1. **变更记录保留裸相对路径 `tests/index.spec.ts`，未连文件名一并去掉**（与派单里「去掉包名与文件名」的字面要求有别）。理由：`requirements.md` 4.5 要求该记录「保留『某包 `tests/index.spec.ts` 被误报』这一判定事实」，`design.md:227` 的 4.5 验收判据是「该行**含**『tests/index.spec.ts』不含包名」——两者都要求保留该相对路径。已按 spec 执行（去包名前缀，保留通用相对路径）；若评审要求彻底去掉该路径，则 design 4.5 的验收判据须同步修订，否则该项必判不通过。**【lead 已裁定：此条我判得对，照 spec 保留无需改动】**
  2. **`docs/limits/plugin-shared.md:32` 的「9 包共用一条 Tab」未随删包调整**：HEAD 实际非 shared 包 8 个（`packages/dsh-*` 共 9 个，含 `dsh-plugin-shared`），该 9 是 c95a29a7 时代写下的（当时 10 个包 / 非 shared 9 个）。它不属 requirements 4.4 点名的三处计数，也不在 4.3 改法范围内，上一轮按边界未动、登记待裁决。**【lead 追加裁定：不再按边界外处置，本轮就地取证。取证结论 = 共用一条 Tab 的包是 8（注册点 8 处、席位键表 1:1、seat spec 硬断言 8），不是 6；按裁定第 2 条「不是 6 就停下报我」停止改动，`:32` 仍为 9 未改，等裁。取证命令、读数、历史链条与 A/B/C 选项见本回执末节「追加：第四处计数…」。】**
  3. **一次操作事故（已自证影响为零）**：首次跑 `pnpm check:all` 时漏传 workdir，命令落到主检出 `~/Workspaces/heaven_workspace/dsh-plugins` 执行（`scripts/lib/repo.mjs` 的 `REPO_ROOT = resolve(process.cwd())`，依赖调用 cwd），因此那次读数与本次改动无关、已作废。主检出副作用仅限被忽略的 `logs/*.log` 与各包 `lib/` 构建产物；`git -C <主检出> status --porcelain` 为空，无跟踪文件改动。证据日志已在 worktree 内整份重新生成（旧内容被覆盖），最终 RC 均取自重跑结果。**【lead 已核实无害：主检出 `git status --porcelain` 与 `git diff HEAD` 均为空，只有被忽略的 `lib/` 与 `logs/`；本条如实保留，不美化；后续凡调 `scripts/**` 一律显式传 workdir，因为 `REPO_ROOT = resolve(process.cwd())`】**
  4. 本任务未触碰 `README.md`、`docs/standards/**`、`历史计划归档`、`packages/**`、`scripts/**` 与 lockfile，也未做任何 `git add/commit/restore/checkout --`。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 无

## 追加：第四处计数（`docs/limits/plugin-shared.md:32`）的取证与裁定执行

### 裁定理由（lead 2026-12-02 追加）

需求 4.4 的实质是「计数应当等于实际包数」，验收标准里列出的 6 / 5 / 6 是当时枚举到的陈旧点，不是封闭清单。`:32` 的「9 包共用一条 Tab」是第四处同类陈旧，且与本轮刚改完的 `:33` 同节、与 `docs/limits/ui-plus.md:29` 在同一契约上互相矛盾，留着会让 5.1 的跨任务一致性核对判红。裁定要求先按「实际有几『包』在聚合 Tab「Heaven 插件」内共用一条」取证（以客户端是否真的注册聚合设置卡 / 进入宿主席位为准，不以 `packages/` 下非 shared 目录数这种粗口径为准）；真值为 6 才改，若取证结果不是 6 则立刻停下报告，不得改写成 6 迁就另外两处。

### 取证（本轮只跑 grep / git / 只读 node 统计，未跑 `check:all`、`check:standards`）

1. **注册点枚举**：`grep -rn "registerPluginsSettingsCard(" packages/*/src` 命中 **9 行** = 8 个调用点 + `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` 内的函数定义 1 行（去掉该行即 8 个调用点），分属 8 个包（每包一份 `settings/register*.ts` 或 `src/client/index.ts`）：cost-panel / figma-mcp / git-worktree / open-design-mcp / open-in-editor / prompt-hub / session-notification / ui-plus。
2. **同一容器**：8 个注册点全部传 `tab: PluginsSettingsTab`（共享容器的同一个引用），即同一条 Tab，不是各包自建页。
3. **席位键表 1:1**：`PLUGINS_SETTINGS_CARD_ORDER` 恰 8 键（git-worktree 10 / open-in-editor 20 / session-notification 30 / ui-plus 60 / cost-panel 70 / figma-mcp 80 / open-design-mcp 90 / prompt-hub 100），键集按 `dsh-` 归一后与 `packages/dsh-*`（排除 `dsh-plugin-shared`）的 8 个目录逐项相等。
4. **硬断言**：`packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts:392` 断言「order 表恰为 8 个 plugin-short」；`:428-440` 断言座位短名归一后的键集等于 `packages/dsh-*` 排除共享包且 `toHaveLength(8)`。契约层面只允许「一包一张卡」。
5. **安装面**：8 个非 shared 包均带 `dsh.bundle`（`scripts/smoke.mjs` 的 `discoverPlugins()` 会把它们全部挂进 profile），不存在「注册了却不会被安装」的包。
6. **历史语义锚点**：`c95a29a7` 时两处口径一致 —— `docs/limits/ui-plus.md` 写「本包现与其他 **8** 个插件包」（本包 + 8 = 9），`docs/limits/plugin-shared.md:32` 写「**9** 包共用一条 Tab」。两处当时都数 Tab 乘客。

**读数结论：共用一条 Tab 的包 = 8**（不是 6）。这个 8 不是「目录数粗口径」的重复：它由「注册调用点」与「席位键表 1:1」两条独立证据得出，seat spec 又把「一包一卡」钉成不变量。

### 最终改前改后

- `docs/limits/plugin-shared.md:32`：**未改**（9 → 9）。按裁定的第 2 条停止，等裁。
- 本轮只追加本回执，未动任何 `docs/` 文件（`git status --porcelain -- docs/limits docs/规范维护.md` 仍是上一轮那 3 个文件）。

### 三处口径 + 这一处的自洽核对

| 位置 | 现文读数 | 该句语义 | 代码真值 | 自洽 |
| --- | --- | --- | --- | --- |
| `README.md:122` | 6 个画设置卡的插件包 | 「画设置卡」按注册口径 | 8 个包各注册一张卡 | 否 |
| `docs/limits/ui-plus.md:29` | 其他 5 个插件包 | Tab 乘客（本包 + 其他） | 其他 7（共 8） | 否 |
| `docs/limits/plugin-shared.md:33` | 消费方为 6 个插件包 | 共享 CSS/组件消费方 | 8 个非 shared 包都在 `package.json` 依赖 shared | 待裁 |
| `docs/limits/plugin-shared.md:32` | 9 包共用一条 Tab | Tab 乘客 | 8 | 否 |

- 现存的 6 / 5 / 6 彼此自洽，但它们描述的是「共享卡壳迁移集」那 6 个包（fecb353f 迁移的 6 包），不是「Tab 乘客集合」（8 包）。两套语义在 `docs/limits/plugin-shared.md` §共存与冲突结论 的同一节里混用，这是第四处陈旧的根因，不是单点笔误。
- 历史链条（可复核）：`c95a29a7`「9 包 / 其他 8」→ `4753f450` 删 think-zh-expand 与 subsession-plus（ui-plus 8→7→6、README 8→7，`:32` 的 9 没动）→ 期间新增 open-design-mcp（`49d2ae35`，2026-11-21）与 prompt-hub（`9506fe6a`，2026-11-23）入 Tab，三处均未补记 → `3d6550c6` 删 whale（README 7→6；本轮 plugin-shared 消费方 7→6、ui-plus 6→5）。净算 9 − 2 − 1 + 2 = **8**。

### 待裁（不代选）

- **A｜以「Tab 乘客」为准**：`:32` = 8、`ui-plus.md:29` = 「其他 7」、`README.md:122` = 8（或改写为「共享卡壳子集」并明说范围）。改动面 3 处、跨 2 个文件，且推翻需求 4.4 的 6 / 5 / 6。
- **B｜以「共享卡壳迁移集」为准**：保留 6 / 5 / 6，但把 `:32` 从「N 包共用一条 Tab」改成不冒充乘客数的表述（例如「其中 6 个包自持共享卡壳」）。改动面 1 处，`6 / 5 / 6` 不动。
- **C｜原样不动**：不可取。`:32` 与 `:29` 会继续在同一契约上互相矛盾，5.1 的一致性核对仍会判红。

我未在 A/B/C 之间自行选择，按裁定第 2 条停下等判。

## 计数重校（用户裁定 A：按代码真值全改）

2026-12-02 用户裁定：按代码真值全改，四个口径一次对齐。本节是 4.3 的收尾，不是新任务。

### 1. 四处证据读数（只读命令复核）

1. **注册点 = 8 个包**：`grep -rn "registerPluginsSettingsCard(" packages/*/src` 命中 **9 行** = 8 个调用点 + `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` 内的函数定义 1 行（`| grep -v 'behaviors/plugins-settings-seat.ts'` 后即 8 行），分属 8 个包 —— `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`；8 处调用点都传 `tab: PluginsSettingsTab`（同一个容器引用）。
2. **座位表 8 键 / 删包前 9 键**：
   - `git show 283671a4^:packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` → 9 键：`git-worktree 10 / open-in-editor 20 / session-notification 30 / whale-on-desk 50 / ui-plus 60 / cost-panel 70 / figma-mcp 80 / open-design-mcp 90 / prompt-hub 100`。
   - 当前 `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:64` 起 → 8 键（同上去掉 `whale-on-desk`）。
   - 键集按 `dsh-` 归一后与 `packages/dsh-*` 排除 `dsh-plugin-shared` 的目录集逐项相等（只读 node 比对输出 `键集 == 目录集 ? true`）。
3. **8 个包依赖 scope 包名 `@heavenzhen999/dsh-plugin-shared`**：按 `dependencies` / `devDependencies` / `peerDependencies` 精确统计（不误计共享包自身的 `name` 字段）→ 8 个，即上列 8 个包；删包前为 9（`git show 283671a4^:packages/dsh-whale-on-desk/package.json` 第 50 行 `"@heavenzhen999/dsh-plugin-shared": "workspace:*"`）。
4. **座位用例 `toHaveLength(8)` 的行号**：`packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts:405`（order 表恰 8 个 plugin-short）与 `:439`（座位键集 == 包目录集，长度 8）。

附带独立证据：`packages/dsh-plugin-shared/README.md:62` 的 `PLUGINS_SETTINGS_CARD_ORDER` 消费方列已列全 8 个包（含 `dsh-open-design-mcp`、`dsh-prompt-hub`），与该表口径一致，无需改。

### 2. 第一轮为什么按 6 改（根因，如实记录）

第一轮我按派单与 spec 执行：`requirements.md` 需求 4.4 写「画设置卡 6、聚合设置共处 5、共享消费方 6」，`design.md` 4.4 验收行写「三处计数 = 6 / 5 / 6」，`tasks.md` 4.3 写「三处口径 6 / 5 / 6」——于是我把 `ui-plus.md` 的 6 改成 5、`plugin-shared.md` 的 7 改成 6，README 的 6 当作既成事实只做核对。

README 那个 6 不是随手写的数：它是 **2.3 已通过评审并落库的取值**（`git show a299f8f4:README.md` = 「6 个画设置卡的插件包」+ 6 项枚举，评审记录见 `review-2.3.md`）。所以本次计数重校推翻的是一次**已通过评审的落值**，不是未审的计划稿——`tasks.md` 4.3 条目因此写明「2.3 已评审落库的 6 已被本次计数重校推翻」，后来者应把它读成评审链上的一次纠偏，而不是「又数错一次」。

**spec 的那组数本身来自陈旧文档**：它对应 `fecb353f` 迁移时的 6 包集；`open-design-mcp`（2026-11-21 `49d2ae35`）与 `prompt-hub`（2026-11-23 `9506fe6a`）之后进入聚合 Tab 却无人补记，删包时又只按「6 − 1」算，基数从一开始就不是 9。教训：**计数一律按 `PLUGINS_SETTINGS_CARD_ORDER` 键集与真实依赖取，不用文档里的既有枚举反推**。

### 3. 改前 → 改后（逐文件逐行）

| 文件:行 | 改前 | 改后 |
| --- | --- | --- |
| `README.md:122` | 6 个画设置卡的插件包（枚举 6 项） | **8** 个（枚举 8 项，补 `dsh-open-design-mcp`、`dsh-prompt-hub`，保持字母序） |
| `docs/limits/ui-plus.md:29` | 其他 5 个插件包（枚举 5 项） | **其他 7 个**（枚举 7 项，补同两项） |
| `docs/limits/plugin-shared.md:32` | 9 包共用一条 Tab | **8 包**共用一条 Tab |
| `docs/limits/plugin-shared.md:33` | 消费方为 6 个插件包（枚举 6 项） | **消费方为 8 个**（枚举 8 项，补同两项） |
| `.kiro/specs/…/requirements.md:42` | 需求 3.1「计数应当等于 6」 | 需求 3.1「计数应当等于 **8**」 |
| `.kiro/specs/…/requirements.md:55` | 需求 4.4「画设置卡 6、聚合设置共处 5、共享消费方 6」 | 需求 4.4「画设置卡 **8**、聚合设置共处 **7**、共享消费方 **8**、共用一条 Tab 的包 **8**」＋四个口径的定义句（画设置卡 = `PLUGINS_SETTINGS_CARD_ORDER` 键集排除 shared；聚合设置共处 = ui-plus 之外的同 Tab 包 = 画设置卡 − 1；共享消费方 = 依赖共享库的包；共用 Tab = 乘客总数含 ui-plus） |
| `.kiro/specs/…/design.md:31` | 计数（7 → 6） | 计数（**9 → 8**） |
| `.kiro/specs/…/design.md:34` | ui-plus（6 → 5）、plugin-shared（7 → 6） | ui-plus（**8 → 7**）、plugin-shared（**9 → 8**） |
| `.kiro/specs/…/design.md:156` | 「7 个画设置卡的插件包」→ 6 并删枚举项 | 「**9** 个画设置卡的插件包」→ **8** 并补枚举项（两项） |
| `.kiro/specs/…/design.md:168` | 「与其他 6 个插件包」→ 5，删枚举项 | 「与其他 **8** 个插件包」→ **7**，补枚举项 |
| `.kiro/specs/…/design.md:169` | 「消费方为 7 个插件包」→ 6，删枚举项 | 「消费方为 **9** 个插件包」→ **8**、「9 包共用一条 Tab」→ **8**，补枚举项 |
| `.kiro/specs/…/design.md:220` | 计数为 6；`grep -c '7 个画设置卡' README.md`=0 | 计数为 **8**；`grep -c '8 个画设置卡的插件包' README.md`=1 且 `grep -c '9 个画设置卡' README.md`=0 |
| `.kiro/specs/…/design.md:226` | 三处计数 = 6 / 5 / 6 | **四处**计数 = **8 / 7 / 8 / 8** |
| `.kiro/specs/…/tasks.md:31` | 计数按该节自己的枚举口径取数（现 7 项，删该项后为 6），删枚举项 | 计数按座位表口径取数（**9 → 8**），补齐枚举项（补两项） |
| `.kiro/specs/…/tasks.md:33` | 该计数**不**按目录数取数：目录 10（删包后 9），与该节枚举口径不是同一集合，照抄会写错 | 该计数按注册进聚合 Tab 的卡取数（`PLUGINS_SETTINGS_CARD_ORDER` 键集：删包前 **9**、删包后 **8**）；与「非 shared 目录数」当前同值，但口径是座位表，不得用目录数反推 |
| `.kiro/specs/…/tasks.md:96` | 两处（聚合共处 6→5、共享消费方 7→6），删枚举项 | 三处（聚合共处 **8→7**、共享消费方 **9→8**、共用一条 Tab **9→8**），补齐枚举项 |
| `.kiro/specs/…/tasks.md:97` | 设卡包数已是 6，三处 6 / 5 / 6 | 设卡包数已是 **8**，四处 **8 / 7 / 8 / 8** |
| `.kiro/specs/…/tasks.md:99` | 与根 README 的 6 不矛盾（三处 6 / 5 / 6） | 与根 README 的 **8** 不矛盾（四处 **8 / 7 / 8 / 8**） |

改前改后对比只在 design 的沿革表里保留（`9 → 8` 这类），活文档正文只留真值，无新旧并存。

### 4. 收尾自查

- **旧数零命中**：对 `README.md`、`docs/limits`、`docs/standards`、`docs/规范维护.md`、`packages/*/README.md` 逐个扫 `6 个画设置卡` / `7 个画设置卡` / `9 个画设置卡` / `5 个插件包` / `6 个插件包` / `9 个插件包` / `9 包共用` / `三处 6` / `三处计数` / `三处口径` → **零命中**。
- **新读数**：`grep -c '8 个画设置卡的插件包' README.md`=1；`其他 7 个插件包`（ui-plus）；`8 包共用一条 Tab`；`消费方为 8 个插件包`（plugin-shared）。
- **口径自洽**：画设置卡 8 = 座位表 8 键 = 共享消费方 8；聚合设置共处 7 = 8 − ui-plus 自己；共用一条 Tab 8 = 乘客总数。
- **门禁**：`pnpm check:all`（worktree 内，显式传 workdir）→ **RC=0**，9 项全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），日志见 `task-back/impl-4.3.log`。
- **改动面**：`README.md`、`docs/limits/plugin-shared.md`、`docs/limits/ui-plus.md`、`.kiro/specs/20261202-remove-whale-on-desk/{requirements,design,tasks}.md`（`docs/规范维护.md` 为前一轮改动）；未碰 `packages/**`、`docs/standards/**`（工作区里那 3 个 standards 文件属 4.1）。

### CONCERNS

- `brief.md:25` / `:38` 仍写「计数改 6」「计数改 5」：那是本 spec 的原初请求快照（时间性读数），不在本轮指定的改动面，未改；若要一并重写，得连 4.4 与 design 的历史列一起改。
- `tasks.md:8` 的「现 7 项 / 现 9 键 / 6 项 / 7 项」是规划时点的文档值快照（当时 README 确实列 7 项），保留原值，不当作真值陈述。
- 超出点名清单一项：顺手改了 `tasks.md:33` 那条与真值相反的取数规则（原文断言「不按目录数取数…照抄会写错」），属同一事实面，已就地改写。
- 「8」与「`packages/` 下非 shared 目录数」当前同值，但取数口径已改到座位表；将来若出现「有目录无卡」或「有卡无目录」，两者会分叉，`plugins-settings-seat.spec.ts:439` 的断言会先红。
- 第一轮按 6 / 5 / 6 落的 3 处已被本轮就地覆盖（README 6→8、ui-plus 5→7、plugin-shared 6→8），仓库里不再有旧值残留。

STATUS: DONE

## 复核整改 D1–D4

依 `review-4.md`（`STATUS: CHANGES_REQUESTED`）与 controller 2026-12-02 的裁定执行。本轮只动文本面；`packages/**` 未碰，`docs/limits/**` 与 `docs/规范维护.md` 的正文未回退（仍是 8 / 7 / 8）。下文的行号是**改后位置**。

### D1（阻断）· design 的 C3 提交面改成三面

| 位置 | 改前 | 改后 |
| --- | --- | --- |
| `design.md:201`（时序图） | `C3 规则面（standards/limits/规范维护）` | `C3 规则面 + 计数重校 + spec 面` |
| `design.md:207`（流程层决策） | 「顺序只由『一次提交只装规则修改』决定」 | 「一次提交只装一类改动」，并补两句理由：README 计数行与两份 limits 是同一条计数事实，拆开会让先后两个提交各带一半错值；本 spec 文本与回执须同批入库，否则已入库的 spec 仍是 6 / 5 / 6 |
| `design.md:220`（3.1 行） | 提交列 `C1 提交` | `C3 提交`（计数 8 由 C3 落地） |
| `design.md:233`（6.2 行） | `git show --stat C3` 只含规则面路径 | 只含「规则面 + 计数重校面 + 本 spec 面」路径 |
| `design.md:242`（C3 组件） | 「包表行与计数、消费方单元格」 | 「根 `README.md` 的计数行（包表行已在 C1 落地）、共享 README 的消费方单元格」 |
| `design.md:300` | C3（规则面） | C3（规则面 + 计数重校面 + 本 spec 面） |
| `design.md:302` | 单行禁止清单（含 `.kiro/specs/**`、根 `README.md`） | 三面定义：① 规则面 = `docs/standards/**`(3) + `docs/limits/**`(2) + `docs/规范维护.md`；② 计数重校面 = 根 `README.md` 仅第 122 行计数行；③ 本 spec 面 = `.kiro/specs/20261202-remove-whale-on-desk/` 的 `requirements.md` / `design.md` / `tasks.md` / `task-back/**` + `.kiro/steering/roadmap.md` |
| `design.md:303` | —（原禁止面里的 `packages/**`、`历史计划归档`、`.kiro/specs/**`、`docs/todo/**`、根 `README.md`） | 禁止面收窄为 `packages/**`、`历史计划归档`、`docs/todo/**`（`.kiro/specs/**` 由「只允许本 spec 目录」这条正面清单约束） |
| `design.md:304` | — | 新增「三面同批落地的理由」 |
| `design.md:305` | — | 新增日志说明：`.kiro/specs/**/logs/` 被 `.git/info/exclude` 的 `logs/` 规则排除、不入库，证据以 `task-back/**` 回执正文读数为准 |
| `design.md:351`（收尾验收 2） | 只含规则面路径 | 只含三面路径 |
| `design.md:360`（迁移图） | `C[C3 规则面]` | `C[C3 规则面+计数重校+spec面]` |

自查：`grep -n "不得包含\|只含规则面\|不含包目录、历史面" design.md tasks.md` → 唯一命中 `design.md:303`（新的禁止面，语义与新三面定义一致），无旧句残留。

### D2（应修）· tasks 的两处事实与授权

- `tasks.md:97`：改前「确认根 README 的设卡包数已是 8（由 2.3 承接）」→ 改后「把根 README 的设卡包数改为 8（2.3 已评审落库的 6 已被本次计数重校推翻），README 的这处改动随 4.4 的 C3 提交落地」。
- `tasks.md:100`：改前 `_Boundary: C6_` → 改后 `_Boundary: C6 + 根 \`README.md\` 的计数行（2026-12-02 裁定）_`（README 的编辑从此有任务主）。
- 事实依据：`git show a299f8f4:README.md` → 「本仓 6 个画设置卡的插件包」+ 6 项枚举 ⇒ 2.3 落库的是 **6**，8 是 4.3 重校产出；原句「已是 8」不成立。

### D3（应修）· 本 spec 目录显式写进提交面

- `tasks.md:105`：允许路径集改为三面逐类列出（规则面 / 计数重校面 / 本 spec 面 = 本 spec 的 `requirements.md` / `design.md` / `tasks.md` / `task-back/**` + `.kiro/steering/roadmap.md`），并写明不含 `packages/**`、`历史计划归档`、`docs/todo/**`。
- `tasks.md:106`（新增）：「`.kiro/specs/**/logs/` 被 `.git/info/exclude` 的 `logs/` 规则排除，日志不入库；证据以 `task-back/**` 回执正文里的读数为准」。
- `tasks.md:107`（原理由段扩写）：补「2.3 落库的是 6（`git show a299f8f4:README.md` 可查）」与「本 spec 面不随之入库，已入库的 spec 仍是 6 / 5 / 6，与落库的 8 / 7 / 8 / 8 矛盾」。
- `tasks.md:108`：可观察完成「上述两面」→「上述三面」。
- `design.md:302/:305` 同步写清（见 D1 表）。

### D4（应修）· 两条负例栏的日期按「分半日期」修正

- `docs/standards/1-client-locales与样式.md:28`：改前「已复核——2026-12-01：删 `dsh-cost-panel` …；删 `dsh-ui-plus` …」→ 改后「已复核——2026-12-01：删 `dsh-cost-panel` …；**2026-12-02**：删 `dsh-ui-plus` …」。读数：该行日期序列 = `2026-12-01`、`2026-12-02`（cost-panel 半 12-01、改写后的 ui-plus 半 12-02）。
- `docs/standards/2-common-插件包骨架.md:131`：改前「已复核——2026-12-01：`dsh-session-notification` …；`dsh-open-in-editor` …」→ 改后「已复核——**2026-12-02**：`dsh-session-notification` …；**2026-12-01**：`dsh-open-in-editor` …」。读数：该行日期序列 = `2026-12-02`、`2026-12-01`（session-notification 半 12-02、open-in-editor 半 12-01，按裁定与仓库先例 `1-common-工程基线.md:88` 的分半写法）。
- **没有重新注入**：12-02 的实跑证据引 `task-back/impl-4.2.md` 的 B、D 两条——B：`R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel`、RC=1、还原 RC=0；D：`R-2-CM-PKG-8`（一次合并报两处）+ 连带 `R-1-CM-RT-4`、RC=1、还原 RC=0。栏内消息与那份证据逐字一致，本次只补日期。
- 只动这两行的日期，条款编号、判据、消息文本零改动。

### 四条建议项（D5 / D7 / D10 / D11）

- **D5**：带引号的「旧值」逐条用 `git show` 核对后改为文件真实文本——
  ```
  git show 3d6550c6^:README.md            → 本仓 7 个画设置卡
  git show a299f8f4:README.md             → 本仓 6 个画设置卡
  git show a299f8f4:…/ui-plus.md          → 其他 6 个插件包
  git show a299f8f4:…/plugin-shared.md    → 9 包共用一条 Tab ／ 消费方为 7 个插件包
  ```
  `design.md:31` / `:34` 的箭头改标「计数真值 9 → 8」「计数真值 8 → 7 / 9 → 8」，不再与文件字面值混用；`:156` 引号改回「7 个画设置卡的插件包」并注「该引号值是文件当时的陈旧值（座席真值 9）：C1 按删项落 6，C3 计数重校为 8」；`:168` 改回「与其他 6 个插件包」→ 7（注：已陈旧，真值 8；C1 曾落 5）；`:169` 改回「消费方为 7 个插件包」→ 8（已陈旧，真值 9；C1 曾落 6）、「9 包共用一条 Tab」→ 8（字面成立）。
- **D7**：本回执「命中 8 处」→「命中 **9 行** = 8 个调用点 + `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` 内的函数定义 1 行（`| grep -v 'behaviors/plugins-settings-seat.ts'` 后即 8 行）」，两处（§1 与末节注册点）都已改。
- **D10**：`requirements.md:55` 开头「当读者查看两份 limits 的消费方描述时」→「当读者查看根 `README.md` 与两份 limits 的计数描述时」（「画设置卡 8」那处落在 README）。
- **D11**：本回执 §2 补明——README 的 6 是 **2.3 已通过评审并落库**的取值（`git show a299f8f4:README.md` = 6 项枚举；评审见 `review-2.3.md`），本次是对**已通过评审落值的推翻**，不是普通改动；`tasks.md:97` 也按此写明。

### D8 登记（不改条款）

`task-back/known-residuals.md` 新增一节「活文档缺口清单（复核 `review-4.md` D8 登记，2026-12-02）」：记 `R-1-CM-RT-4` 的负例栏缺 `client: false` 分支（`docs/standards/1-common-工程基线.md:48` 只验「未使用共享 tsdown 工厂」），并记可选补法（RT-4 负例栏补分支；其次在 PKG-8 复验行加半句）。按裁定未改条款。

### D6 未做（按裁定），据实报告

- `brief.md`：原初请求快照，保持原值（复核 D6 亦判可保留）。
- `tasks.md:35`（2.3 的可观察完成「计数为 6 且枚举项数为 6」）：未改。**据实报告：它不是文档值快照，而是 2.3 的判据陈述**——「当时文档确实是 6」这层快照含义只对 brief 成立，对 tasks:35 不成立；本轮按「别自行改」的裁定保持原样，是否补「已被 4.3 重校推翻」的指针请裁。

### 收工自查

- `grep -n "不得包含\|只含规则面\|不含包目录、历史面" design.md tasks.md` → 仅 `design.md:303`，与新三面定义一致。
- D4 两行日期读数：`1-client-locales…:28` = 12-01 / 12-02；`2-common-插件包骨架…:131` = 12-02 / 12-01。
- `grep -rIn -i whale docs/limits docs/规范维护.md` → 零命中（RC=1）。
- `pnpm check:all`（worktree 内、显式 workdir）→ **RC=0**，9 项全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）；日志 `task-back/impl-4.3.log`（`*.log` 被 `.gitignore:15` 排除，不入库）。
- 本轮改动面：`design.md`、`tasks.md`、`requirements.md`、`docs/standards/1-client-locales与样式.md`、`docs/standards/2-common-插件包骨架.md`（仅日期）、`task-back/impl-4.3.md`、`task-back/known-residuals.md`。未碰 `packages/**`；`docs/limits/**` 与 `docs/规范维护.md` 正文未回退。

STATUS: DONE
