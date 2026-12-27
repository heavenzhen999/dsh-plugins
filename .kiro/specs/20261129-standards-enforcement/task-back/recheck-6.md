STATUS: BLOCKED
RECHECK: 6
RC: 0

# recheck-6 · `20261129-standards-enforcement` 第 7 次定向复检（末轮）

复检对象：`fix-7.md`（HEAD `341d8aa3`，`fix(standards-enforcement): 成员访问写入口进判定面，补登三族静默跳过`）。
立场：只采信本 worktree 的自测输出。全部注入都在真实仓库文件上做，锚点断言「恰好命中 1 次」才动手，跑完逐字节还原并断言 `git status --porcelain --untracked-files=no -- <文件>` 为空（下面每条都打印 `restore-clean=yes`）。收尾 `git diff` 为空。

结论：**①③⑤ 三块都不过**，故 BLOCKED。

- ①：成对探针 13 例全部与 fix-7 声称一致，但**反向验出一条 fix-7 新引入的误报**——成员访问形态按「末段属性名」认，`draft.commit('dirName', …)` / `queue.commitPath([...'apiKey'], …)` 这类与配置无关的对象写调用在**干净仓库**上直接判红（不需要注入任何缺陷），且对 `apiKey` 这种「刻意不标 volatile 的凭据字段」给出「补 `.volatile()`」的反向改法。
- ③：三处登记的任务号（4.3 / 4.13）真实存在、现状 RC 与回执一致；但 `inventory.md` 的**同一条登记面自相矛盾**：CFG-5 行被未转义的 `||` 拆成 8 列（表头 6 列）、§4 缺口汇总（49 / 波次 2=0）与逐行实数（54 / 波次 2=2）不符、CFG-2/3/6 的缺口列空着而 §12.2 各登记了缺口。
- ⑤：三条款「负例复验」消息逐字全部命中（CFG-2 / CFG-3 ×3 / CFG-6），但沉淀下来的过时断言有 5 条（TYPE-3、TYPE-9、§4 汇总、5 处「归属表记已落地」、归属表 NAME-5 的「faces 段待补」），双重说法 5 处。

## 0 环境、基准与注入纪律

- worktree：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4`；HEAD `341d8aa358efc5d224cff92f9107aa81b15687bf`；`node v24.22.2`；`node_modules` 就位。
- 判定命令：`node scripts/check-repo.mjs config`（`faces` 抽查用 `node scripts/check-repo.mjs faces`）、`node scripts/check-git.mjs`。
- 基准（未注入）：RC=0，`check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`；`check:git通过（最近提交「fix(standards-enforcement): 成员访问写入口进判定面，补登三族静默跳过」）`。
- 注入器：`/tmp` 下的临时脚本（不入仓），多文件同时注入 → 跑判据 → 逐字节还原 → 还原后断言干净。本文出现的每条 `==== <标签> RC=… restore-clean=yes` 都是该脚本的原样打印。

## 1 ① 成员访问写入口：成对 / 负例 / 反向

### 1.1 成对矩阵（合法 0 / 同形态违规 1，逐条复跑）

| # | 注入（设置卡 + `behaviors/config.ts`） | 期望 | 实际 RC | 当次输出（逐字） |
| --- | --- | --- | --- | --- |
| A1 | `commit('birthday', …)` → `props.commit('birthday', …)` | 0 | **0** | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| A2 | A1 + 撤 `birthday` 的 `.volatile()` | 1 | **1** | `R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\`，宿主不把它投影进表单` / `check:repo失败（1 处）` |
| B1 | `commitPath(CORNER_PATH, next)` → `props.commitPath(CORNER_PATH, next)` | 0 | **0** | `check:repo通过（…）` |
| B2 | B1 + 撤 `defaultPosition` 整节点 `.volatile()` | 1（`corner`） | **1** | `R-1-HS-CFG-2: 设置卡写入字段 corner 缺 \`.volatile()\`，宿主不把它投影进表单` / `check:repo失败（1 处）` |
| C1 | 模块层加 `obj`（自有 `commit`/`commitPath`）+ `obj.commit('birthday', …)` | 0 | **0** | `check:repo通过（…）` |
| C2 | C1 + 撤 `birthday` 的 `.volatile()` | 1 | **1** | 与 A2 同串（`…birthday 缺 \`.volatile()\`…`） |
| D1 | `a.b.commitPath(CORNER_PATH, next)` | 0 | **0** | `check:repo通过（…）` |
| D2 | D1 + 撤树 volatile | 1（`corner`） | **1** | 与 B2 同串（`…corner 缺 \`.volatile()\`…`） |

改前的读数未复跑（fix-7 已记账，本轮不采信、也不依赖）。

### 1.2 本地同名函数负例（fix-7 §1 的 E1 / E2）

| # | 注入 | 期望 | 实际 RC |
| --- | --- | --- | --- |
| E1 | 模块层 `function commit(field, value) {}` + `commit('birthday', '01-01')` + 撤 `birthday` volatile | 0（剔除只作用于标识符形态） | **0**，`check:repo通过（…）` |
| E2 | 同 E1 + `props.commit('birthday', …)` | 1（成员访问仍判） | **1**，`…birthday 缺 \`.volatile()\`…` / `check:repo失败（1 处）` |

结论：fix-7 §1 的「剔除只作用于标识符形态」成立。

### 1.3 运行时路径（成员访问面）

| # | 注入 | 期望 | 实际 RC | 输出 |
| --- | --- | --- | --- | --- |
| F1 | `props.commitPath([String(anchor.corner)], next)` + 撤树 volatile | 1（判不了） | **1** | `R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）` |

### 1.4 反向验：**新误报，存在**（P0）

方法：不动 schema、不撤任何 `.volatile()`，只在 `src/client/**` 加一段**合法**代码——一个自带 `commit` / `commitPath` 方法的普通对象（与宿主壳无关），然后跑判据。若 RC=1，说明判据把「任何 `x.commit(<schema 字段名>)`」都当成了设置卡写入。

| # | 注入（合法代码，含 schema 缺陷=否） | 期望 | 实际 RC | 当次输出（逐字） |
| --- | --- | --- | --- | --- |
| R1 | `worktree-settings-card.tsx` 模块层 `const draft = { commit(field, value) {…} }` + `draft.commit('dirName', 'probe-1')` | 0 | **1** | `packages/dsh-git-worktree/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 dirName 缺 \`.volatile()\`，宿主不把它投影进表单` / `check:repo失败（1 处）` |
| R2 | 同上，改 `draft.commitPath(['dirName'], 'probe-1')` | 0 | **1** | 同 R1 消息（`…dirName 缺 \`.volatile()\`…`） |
| R3 | `cost-panel-settings-card.tsx` 模块层 `const queue = { commitPath(…) {…} }` + `queue.commitPath(['providers','deepseek','apiKey'], 'sk-probe')` | 0 | **1** | `packages/dsh-cost-panel/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 apiKey 缺 \`.volatile()\`，宿主不把它投影进表单` / `check:repo失败（1 处）` |
| R4 | 非设置卡文件 `git-worktree/src/client/behaviors/worktree-store.ts` 加 `draft.commit('dirName', …)` | 0 | **1** | 同 R1 消息 |

三条要点：

1. **不是「除非有缺陷才误报」**：这四条注入本身不构成任何违规（`dirName` 在本包 schema 里**刻意不标 volatile**——卡只写四个布尔；`apiKey` 是 `role('secret')` 且包内注释逐字写明「两者**不标 volatile**：不进设置表单」）。判据把「合法且刻意」的写法判成缺标。触发条件是字段名与某个**非 volatile** 的 schema 字段重合（volatile 字段不报：R4 里同一段代码的 `draft.commit('showSessionBadge', false)` 没有报），所以命中面恰好落在 `dirName` / `apiKey` / `baseUrl` 这类「刻意不标 volatile」的字段上——也是改法最有害的那一类。
2. **改法是反的**：R3 的消息要求给 `apiKey` 补 `.volatile()`；照做就是把凭据字段投影进设置表单。这与包内的明文约定相反——`packages/dsh-cost-panel/src/behaviors/config.ts:110` 逐字写「两者**不标 volatile**：不进设置表单（卡已无输入框），只作透传字段」，`apiKey` 还带 `role('secret')`；也与 CFG-2 正文「进程级常量（路径段、上限、内部开关）不得 volatile」的反向断言同向。
3. **面不止设置卡**：`scripts/check-repo.mjs:806` 的遍历条件是 `if (!path.includes('/src/client/')) continue`，所以 `src/client/**` 任意文件里的 `x.commit('某个 schema 字段名')` 都会判红（R4 落在 `behaviors/` 的状态机文件上）。任何未来的 `store.commit('dirName', …)` / `draft.commit('apiKey', …)`（字段名与某个非 volatile 的 schema 字段重合）都会让整仓变红，而那段代码完全合法。

成因：`scripts/lib/cfg-ast.mjs:482-490` 的 `writeEntryOf` 对成员访问形态只取末段属性名、**不看接收者**。fix-7 的 JSDoc 与本轮 §12.2 只登记了「本地同名函数剔除」与「门面函数判红」两项代价，**没有登记这条**（§12.2:225 的「现状」段列的是 `props.commit` / `obj.commit` / `a.b.commit` 同形同读数与本地同名函数，未提无关接收者）。

## 2 ② 两条纪律：写进去了，但两处口径没对齐

### 2.1 两段措辞在文件里（逐字，`docs/门禁规范.md`）

第 68 行（纪律 2）：

> **判不了按失败计**：判据无法从源码静态解析出判定对象时（路径、字段名、schema 节点、导出形态、配置键等），必须产出一条失败条目，消息写明「判定无法执行」并给出可解析的改法，不得静默放行。「不猜」只约束结论——不按首段猜字段、不把查不到的键当作违规——不等于把判不了的形态当作合规。唯一例外是条款正文已把该形态排除出判定面，且缺口在 `docs/todo/` 与归属表的状态列登记。

第 70 行（纪律 1）：

> **负例要求**：每条判据落地时必须做过**成对**复核——同一份真实仓库文件上，先跑「合法形态」（该形态在仓库里成立，或注入一处合法写法）确认退出码 0，再跑「同形态违规」（只改被判定属性，如撤掉目标字段的 `.volatile()`）确认退出码 1；两例的注入对象都是真实仓库里的临时改动，不另建样例、副本或夹具，复核后逐字节还原。只给单方向、尤其是只给退出码 0 的，不构成复验通过：退出码 0 无法区分「判对了这个形态」与「这个形态根本没进入判定」。复核结论写进对应条款的「负例复验」，行形态与状态词按 `规范维护.md` §1.4-4，本档不复述。**判据类型决定这一行的长短**：机械判据只写单行实证，不留注入配方与核对步骤；人工判据保留可重放的核对步骤。复核发现断言没覆盖条款写明的判据时，本表状态改「部分落地」并把缺口登到 `docs/todo/`，不得按已落地计。

两段与 `fix-7.md:78 / 82` 的引文**逐字一致**（程序比对 `verbatim-in-doc=True`）。

### 2.2 旧口径残留搜索（`不猜` / `静默` / `判不了` / `放行`）

范围：`docs/门禁规范.md`、`docs/standards/1-host-配置与设置.md`、`docs/todo/20261026-规范落地差距.md`、`inventory.md`、`tasks.md`。

- `不猜`：**1 处**，即第 68 行本身；没有第二套说法。
- `判不了`：门禁规范 36 / 68 两处（36 是「按 §2 的『判不了按失败计』产出失败条目」的**指针**，68 是规则本体，不冲突）。
- `放行`：门禁规范 23 / 68 两处，语义一致（都指「不得静默放行」）。
- `静默`：门禁规范 23 / 66 / 68 与 todo §12.2 若干行，均为「不得静默吞掉 / 不得静默放行」的正面口径，**未发现旧口径（「判不出就不报」）残留**。

结论：**旧口径没有残留在 `docs/门禁规范.md` 内**。

### 2.3 冲突：同一门槛在 `规范维护.md` §1.4-4 里有第二套定义

`docs/规范维护.md:70`（§1.4-4）定义 `已复核——<日期>：<消息段>` 为「真跑过『注入 → 失败 → 恢复 → 通过』并抄下失败时的消息段」——**单方向**（违规红 + 还原绿）。纪律 1 要求「成对」（同形态合法 0 + 同形态违规 1）并明写「只给单方向…不构成复验通过」，同时又把行形态/状态词授权给 §1.4-4。于是同一个「已复核」在两份维护层文档里门槛不同，而 fix-7 的改动面只有 `docs/门禁规范.md`（`git show --stat 341d8aa3` 无 `规范维护.md`）。两条条款的现有「负例复验」行也只抄了违规方向消息段（按其字面读 = §1.4-4 的定义）。**P1**：须择一并互相指向。

### 2.4 纪律 2 的「唯一例外」

例外条件两条（条款正文排除 + `docs/todo/` 与归属表状态列登记）**都是作者可单方完成的文档动作**，没有「结构上不可判」「必须有承接任务号」之类的硬约束——单看文本，任何将来的静默面都可以靠「条款写一句排除 + todo 记一行」合法化。这条属**过宽**（P2）。

更具体的问题：**例外在今天就已被使用，却连它自己的两个条件都不满足**——fix-7 登记的三族（CFG-4 拼接命名空间值、CFG-5 命名常量回退值、NAME-5 解构式导出）在 `docs/todo` §12.2 有行（227 / 228 / 229），但

- 条款正文**没有**把这些形态排除出判定面（CFG-5 正文逐字点名「含 apply 兜底常量」；NAME-5 的判定方式写「机械判定」并落在 `faces` 段）；
- 归属表的状态列**没有**登记它们（`git show 341d8aa3 -- docs/门禁规范.md` 对第 23 行只改了「成员访问形态」与「解析不出的形态按 §2 的失败条目处理」，缺口清单未加这三条）。

按第 68 行的字面，这三族现在就该产出失败条目（仓库应 RC=1），实际都是 RC=0（见 §3.2）。即：**纪律 2 写入当天，就与仓库现状不自洽**。

## 3 ③ 登记核对（逐条，不抽查）

### 3.1 条目、任务号、归属

| 事实 | §12.2（`docs/todo/…规范落地差距.md`） | `inventory.md` | `tasks.md` | 一致 |
| --- | --- | --- | --- | --- |
| CFG-4 拼接命名空间值 | L227，有行 | L150，缺口非空、波次 3 | 4.13（L231，标题逐字含「CFG-4 / CFG-5，2 条」） | 是 |
| CFG-5 命名常量回退值 | L228，有行 | L151，缺口非空、波次 3 | 4.13（L231） | 内容一致，但行本身坏（见 3.3-a） |
| NAME-5 解构式导出 | L229，有行 | L86，缺口非空、波次 3 | 4.3（L158，L160 有专门 bullet） | 是 |
| CFG-2 成员访问面 | L225，有行（记「已判」） | L148，差异列记 fix-7 | — （§12.2 自述「4.13 只承接 CFG-4 / CFG-5」，无任务） | 自我一致 |
| CFG-2 门面函数面 | L226，有行（记「不修，成本」） | L148 未提 | 无 | 登记与回执一致 |

任务号 4.3 / 4.13 都真实存在，波次归属（3）与 `inventory.md` §0 的「波次 3 = HS-CFG 的静默面」定义相符。

### 3.2 现状 RC（逐条实测，不采信回执）

| # | 注入 | 登记值 | 实测 RC | 输出（逐字） |
| --- | --- | --- | --- | --- |
| CFG-4 | `packages/dsh-cost-panel/src/client/i18n/index.ts:25` 改 `export const NS = ['heavenzhen999', 'dsh-cost-panel-WRONG'].join('-')` | 0 | **0** | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| CFG-4 对照 | 同包 `cordis.patch.yml` 的 `- id:` 置空串 | 1 | **1**（2 处） | `packages/dsh-cost-panel/src/client/i18n/index.ts:25: R-1-HS-CFG-4: 缺 cordis.patch.yml 的条目 id，命名空间无从比对` + `packages/dsh-cost-panel/src/client/index.ts:44: …` |
| CFG-5 | `src/index.ts` 模块层 `const PROBE_FALLBACK = 60000`，`apply` 内 `const probeMs = readConfigValues(cfg).refreshMs ?? PROBE_FALLBACK` | 0 | **0** | `check:repo通过（…）` |
| CFG-5 对照 | 同位置改 `?? 60000` | 1 | **1** | `packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量` |
| NAME-5 | `src/index.ts` 加 `export const { probeExtra } = { probeExtra: 1 }`（`node scripts/check-repo.mjs faces`） | 0 | **0** | `check:repo通过（…）` |
| NAME-5 对照 | 同位置改 `export * from './shared/config.ts'` | 1 | **1** | `packages/dsh-cost-panel/src/index.ts: R-1-CM-NAME-5: 包入口出现星号再导出，白名单无法静态核对` |

登记表的「现状 RC」六条全部与实测一致。

### 3.3 登记面自身的三处不一致（**P1**）

**a. `inventory.md:151`（CFG-5 行）已不是合法表格行。** 该行被未转义的 `||` 拆成 **8 列**（表头 6 列），缺口 / 波次 / 差异三列整体错位：

```
[0] R-1-HS-CFG-5
[1] 机械
[2] `config` 段
[3] 回退值写成命名常量（`?? PROBE_FALLBACK`）时静默通过；由波次 3 的 4.13 补「解析不出即失败条目」
[4] 3
[5] 同上：归属表记已落地（…）
[6] （空）
[7] ` 后只认字面量，回退值换成模块级常量实测 RC=0（…
```

全表 108 条在范围行中，6 列 106 行、8 列 2 行（`L81` GIT-2、`L151` CFG-5）。同行 `docs/todo` §12.2:228 写的是 `\|\|`（已转义），**同一批两种写法**。`L151` 的 `||` 是 fix-7 这次编辑加入的（`git show 341d8aa3 -- .kiro/…/inventory.md` 的 `+` 行可见）。

**b. `inventory.md` §4「缺口按波次汇总」与逐行实数不符。** 表里写：

```
| 1 | 5 | … |
| 2 | 0 | —（`R-1-HS-CFG-2`～`6` 的判据已在 3.2 补齐） |
| 3 | 30 | … |
| 4 | 14 | … |
| 合计 | 49 | 缺口列非空的条款数；其余 59 条无缺口（波次 2 的 5 条已补齐） |
```

逐行实数（脚本清点缺口列非空的行）：波次 1 = 5、**波次 2 = 2**（`R-1-CM-TYPE-3`、`R-1-CM-TYPE-9`）、**波次 3 = 33**（32 条 6 列行 + CFG-5）、波次 4 = 14、**合计 = 54**。fix-7 把 CFG-4 / CFG-5 从波次 2 改到 3 并给它们填了缺口，§4 未同步（这一处不是新病：本轮之前已是 52 vs 49，fix-7 又把它推到 54）。

**c. `缺口` 列的登记口径两种并存。** CFG-4 / CFG-5 的缺口写进了「缺口」列；CFG-2 / CFG-3 / CFG-6 的缺口（§12.2 共 7 行，其中 CFG-2 四行）却留空，只在「差异」列提一句。按本表自己的约定（`inventory.md:18`「空 = 该条无缺口」），CFG-2/3/6 被记成「无缺口」，于是它们的缺口既没有波次承接、也不进 §4 汇总。

## 4 ④ 回归（fix-5 / fix-6 / fix-7 已绿判定各抽 3 例）

| # | 注入 | 期望 | 实际 RC | 输出（逐字） |
| --- | --- | --- | --- | --- |
| CFG-2 深路径 | 撤 `defaultPosition` 树 volatile，卡片 `commitPath(CORNER_PATH, next)` | 1 | **1** | `…config.ts: R-1-HS-CFG-2: 设置卡写入字段 corner 缺 \`.volatile()\`…` |
| CFG-2 未解析 | 同上 + `commitPath([String(anchor.corner)], next)` | 1 | **1** | `R-1-HS-CFG-2: 写入路径无法静态解析，CFG-2 判定无法执行（请改写为字面量数组或模块级 const 数组）` |
| CFG-3 合法 | `apply` 内 `ctx.effect(() => { const probeValues = readConfigValues(cfg); void probeValues.refreshMs })` | 0 | **0** | `check:repo通过（…）` |
| CFG-3 违规 | `apply` 内 `const probeValues = readConfigValues(cfg)` + `setInterval(() => { void probeValues.refreshMs }, 1000)` | 1 | **1** | `packages/dsh-cost-panel/src/index.ts:155: R-1-HS-CFG-3: \`readConfigValues()\` 的快照被常驻监听闭包复用（现值应逐次现取）` |
| CFG-6 模板插值 | `ctx.logger.info(\`k=${cfg.providers.deepseek.apiKey}\`)` | 1 | **1** | `…index.ts:155: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` |
| CFG-6 分行 | `ctx.logger.info(\n 'probe',\n cfg.providers.deepseek.apiKey,\n)` | 1 | **1** | 同上一串 |

六例与 fix-5 / fix-6 / fix-7 声称的读数一致，没有被后几轮改回去。

## 5 ⑤ 积累核查

### 5.1 三条款「负例复验」逐字比对（先跑输出，再对串）

| 条款行 | 条款原文消息段 | 当次输出 | 结果 |
| --- | --- | --- | --- |
| `1-host-配置与设置.md:30`（CFG-2） | `R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 \`.volatile()\`，宿主不把它投影进表单` | 同左（`props.commit('birthday', …)` + 撤 volatile，RC=1） | **逐字一致** |
| `:40`（CFG-3 行 1） | `R-1-HS-CFG-3: \`readConfigValues()\` 的结果绑定为整份快照（现值应逐次现取）` | 同左（模块层 `const probeValues = readConfigValues({} as Config)`，`:29`） | **逐字一致** |
| `:40`（CFG-3 行 2） | `R-1-HS-CFG-3: \`readConfigValues()\` 的取值在模块层缓存（现值应逐次现取）` | 同左（模块层 `const { refreshMs: probeRefreshMs } = readConfigValues(…)`，`:29`） | **逐字一致** |
| `:40`（CFG-3 行 3） | `R-1-HS-CFG-3: \`readConfigValues()\` 的快照被常驻监听闭包复用（现值应逐次现取）` | 同左（`apply` 内绑定 + `ctx.on('probe', …)`，`:155`） | **逐字一致** |
| `:70`（CFG-6） | `R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` | 同左（`ctx.logger.info(\`k=${…apiKey}\`)`，`:155`） | **逐字一致** |

附加（同文件、非本轮三条款面，顺带核）：CFG-4 的 `命名空间「heavenzhen999-dsh-figma-bridge」与 patch 条目 id「heavenzhen999-dsh-figma-mcp」不一致`、CFG-5 的 `` `defaultConfig` 被当作默认值直接取用（未流入 schema 解析） `` 也都逐字命中。**CFG-1 的六条未复验**（不在本轮三条款面），此处不宣称通过。

### 5.2 过时断言（位置 + 原话 + 为什么不成立）

| # | 位置 | 原话 | 为什么不成立 |
| --- | --- | --- | --- |
| 1 | `inventory.md:122`（TYPE-3 缺口列） | 「编译开关未开，载体为空，判别力为零」 | 实测 `tsconfig.base.json:27` 有 `"verbatimModuleSyntax": true`（同文件 `:9` 注释写明 2026-11-29 开启）；同行的差异列自己已经写「已补开 `verbatimModuleSyntax`（`d9863dca`）」→ 缺口列未按 `inventory.md:229` 的回填约定清空 |
| 2 | `inventory.md:128`（TYPE-9 缺口列） | 「载体有效，但输出不带条款编号、§1.4-4 无对应抄法」 | 实测 `.oxlintrc.json:32-35` 四条内置规则 `no-var` / `eqeqeq` / `no-debugger` / `no-unused-vars` 均 `error`；同行差异列写「补第三族抄法（`6fced14d`）」→ 同上，缺口列未清 |
| 3 | `inventory.md` §4 汇总 | 「波次 2 缺口 0 条」「合计 49」 | 逐行实数 波次 2 = 2、合计 = 54（见 §3.3-b） |
| 4 | `inventory.md:148 / 149 / 150 / 151 / 152`（CFG-2/3/4/5/6 差异列） | 「归属表记 `R-1-HS-CFG-` 已落地」/「同上：归属表记已落地」 | 归属表该行自 `18715307`（fix-5）起就是「**部分落地**（判据面仍窄于条款正文：…）」；此后 fix-5 / fix-6 / fix-7 三轮都编辑过 `inventory.md` 仍未订正 |
| 5 | `docs/门禁规范.md:16` | 「`部分落地（NAME-5 的 \`faces\` 段待补）`」 | `faces` 段已实装并在跑：`scripts/check-repo.mjs:1180` `checkFacadeWhitelist()`，`export *` 注入 RC=1 报 `R-1-CM-NAME-5`；`inventory.md:86` 亦写「清点为已实现（`checkFacadeWhitelist` 按 `name`/`inject`/`apply`/`Config` 白名单判）」 |

顺带核过、**仍成立**的三条「已消除误报」断言（§12.1）：布尔面无代理（加 `probeInternalSwitch: z.boolean().default(false)` → RC=0）、CFG-5 行尾注释不算取用（加 `// …defaultConfig.refreshMs…` → RC=0）、CFG-6 日志正文提到字段名不算取用（`ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')` → RC=0）。

### 5.3 双重说法（同一事实两个说法）

| # | 位置 | 两处分别怎么说 | 该留哪一处 |
| --- | --- | --- | --- |
| 1 | `inventory.md:122 / 128` | 缺口列：TYPE-3「载体为空，判别力为零」、TYPE-9「输出不带条款编号」 ↔ 差异列：「已补开 `verbatimModuleSyntax`」「补第三族抄法」 | 留差异列（与实测一致），清空缺口列 |
| 2 | `inventory.md` §4 ↔ 同表缺口列 | §4：波次 2 = 0、合计 49 ↔ 逐行：波次 2 = 2、合计 54 | 留逐行实况，改 §4 |
| 3 | `inventory.md:148-152` ↔ `docs/门禁规范.md:23` | inventory：「归属表记已落地」↔ 归属表：「部分落地（判据面仍窄于条款正文…）」 | 留归属表（与实测一致），改 inventory |
| 4 | `docs/门禁规范.md:16` ↔ `inventory.md:86` | 归属表：「NAME-5 的 `faces` 段待补」↔ 清点表：「清点为已实现（`checkFacadeWhitelist`…）」 | 留清点表（段存在且真判），归属表改写为真实剩余缺口（解构式导出静默，4.3 承接） |
| 5 | `docs/门禁规范.md:70` ↔ `docs/规范维护.md:70`（§1.4-4） | 纪律 1：「成对复核，只给单方向不构成通过」↔ §1.4-4：`已复核` = 「注入 → 失败 → 恢复 → 通过」 | 两者须择一定义并互相指向（同一个门槛不能两套） |

另有一处**同一事实三处不同深度的登记**（不影响判定，但影响收口）：CFG-2 的缺口在 `docs/todo` §12.2 有 4 行（218 / 219 / 225 / 226）、在归属表状态列 0 行、在 `inventory.md` 缺口列 0 行。

## 6 收尾门禁与 git 状态

在 HEAD `341d8aa3`、工作树仅剩本目录未跟踪回执时：

```text
$ pnpm check:all
ok   lint
ok   fmt:check
ok   check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 通过（9 项）
RC=0

$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））
RC=0

$ node scripts/check-git.mjs
check:git通过（最近提交「fix(standards-enforcement): 成员访问写入口进判定面，补登三族静默跳过」）
RC=0
```

- `git diff`：空；`git status --porcelain --untracked-files=no`：空（本文件为未跟踪）。
- 未提交、未推送；`packages/**`、`scripts/**`、`docs/**` 零改动（全部注入已还原，逐例打印 `restore-clean=yes`）。
- 提醒：`check:all` RC=0 与 §1.4 的反向误报并存——判据的**误报方向**只有在设计反向探针时才会暴露，全量门禁的绿不覆盖它。

---

## 仍需整改

**P0**

1. `scripts/lib/cfg-ast.mjs:482-490` 的 `writeEntryOf` 对成员访问形态只取末段属性名、不看接收者，导致 `src/client/**` 内任何 `x.commit(<schema 字段名>)` / `x.commitPath([...])` 都被当设置卡写入：干净仓库上加一段无关对象的合法代码即 RC=1（本文 R1–R4；触发条件是字段名与某个非 volatile 的 schema 字段重合），且对 `apiKey` 这类刻意不标 volatile 的凭据字段给出「补 `.volatile()`」的反向改法（照做会把凭据投影进设置表单）。建议：收窄到「接收者来自 props 解构（`const { commit } = props` 同文件可见）或形参名为 `commit` / `commitPath` 的卡片接口」，或回到「只认标识符形态」并把成员访问面登记为缺口；无论走哪条，都要按纪律 2 在归属表状态列与 `docs/todo` 双处登记这条代价。

**P1**（与上一轮同类：登记面自相矛盾）

2. `inventory.md:151`（CFG-5 行）被未转义的 `||` 拆成 8 列，缺口 / 波次 / 差异错位；改成 `\|\|`（与 `docs/todo` §12.2:228 同写法）。
3. `inventory.md` §4 缺口汇总按逐行实数重算：波次 1 = 5、波次 2 = 2、波次 3 = 33、波次 4 = 14、合计 = 54。
4. `inventory.md:122 / 128` 的缺口列按回填约定清空（TYPE-3 / TYPE-9 已落地）。
5. `inventory.md:148-152` 的「归属表记已落地」改为「部分落地」并写清差异原因（该句自 fix-5 起即过时）。
6. `docs/门禁规范.md:16` 的「NAME-5 的 `faces` 段待补」改为真实剩余缺口（导出名解析只认正则可见形态 → 解构式导出静默，4.3 承接）。
7. `docs/门禁规范.md:23` 的 CFG 状态列补登 fix-7 的三条新缺口（CFG-4 命名空间值可解析、CFG-5 回退值可解析、NAME-5 导出形态），否则纪律 2 的「唯一例外」对这三族不成立。
8. `docs/规范维护.md` §1.4-4 的 `已复核` 定义与纪律 1 的「成对」对齐（择一为准并互相指向）。

**P2**

9. 纪律 2 的「唯一例外」两条都是文档自授动作，建议补硬条件：形态在结构上不可判（如需跨函数数据流 / 需类型信息）+ 在 `tasks.md` 有承接任务号。
10. CFG-2「本地同名函数剔除 → 标识符形态整片跳过」只登记、无承接任务号，`inventory.md` 缺口列为空（§12.2:225 自述「另立判据改造」），建议给个名义承接（否则纪律 2 的例外也立不住）。
11. `docs/todo` §12.1 的 fix-4 行写「整改后的口径：只取路径**首段**作写入目标字段」，与 fix-5 起的「按 schema 树走到底」并存于同一表且都用现在时措辞；建议在该行标注「后被 fix-5 取代」，避免被读成当前口径。
12. 五个 fix 提交（`96d890c7`…`341d8aa3`）都同批改 `docs/门禁规范.md` + `scripts/**` + spec 文档，与 `AGENTS.md`「一条 spec、一次提交只装规则修改（`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**` 与本文件）…不混在同一次提交里」的分面口径不一致——本 spec 自始如此，收口时需裁定 `scripts/**`（判据实现）算不算规则面。
