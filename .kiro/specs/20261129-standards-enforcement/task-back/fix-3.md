STATUS: DONE / TASK: fix-3 / RC: 0

# 波次 2 整改回执 · 任务 3.2 的判据（HS-CFG-2～6 / GIT-2）

## 0 落点、提交与边界

- 规则面提交：`96d890c7 fix(standards-enforcement): CFG/GIT 判据误报清零`
  （6 文件：`scripts/check-repo.mjs`、`scripts/check-git.mjs`、`docs/standards/1-host-配置与设置.md`
  的两条负例复验行、`docs/门禁规范.md` §1 的 GIT / HS-CFG 两行、`docs/规范维护.md` §1.4-4、
  `docs/todo/20261026-规范落地差距.md` §12）。
- spec 产物提交：`f22e8385 docs(standards-enforcement): 补登判据误判方向与整改提交`
  （`inventory.md` 的 8 行差异列：GIT-1、GIT-2、CFG-2～6、TYPE-2）。
- 两笔提交前各跑一次 `pnpm check:all`：`check:all 通过（9 项）`、RC=0；全部还原后独立复跑一次 RC=0。
- 边界核对：`packages/**` 零改动（`git diff --stat 32b8da8d 96d890c7 -- packages` 输出为空）；
  `docs/standards/1-common-类型与依赖.md` 零改动；`locales` 段零改动；条款的 `条款` 与
  `违规示例` 两行零改动；`docs/门禁规范.md` §2 末句按裁决保持原样未动；`R-1-CM-TYPE-` 行未动（维持「已落地」）。
- 判决口径：归属表状态词从严，`R-1-CM-GIT-` 与 `R-1-HS-CFG-` 两行改「部分落地」，括注写明未覆盖面
  与「误报已清零」，并指向 `docs/todo/20261026-规范落地差距.md` §12。

## 1 判据新口径（整改后）

| 条款 | 整改前的判据 | 整改后的判据 | 依据 |
| --- | --- | --- | --- |
| `R-1-HS-CFG-2` | ①任何无 `.volatile()` 的布尔字段即违规；②`src/client/**` 没出现过的 volatile 字段即违规（反向代理） | 只判「设置卡写入口能解析到字段名」的字段：`commit('<字段>'`、`commitPath([…, '<字段>'])`、`commit({ 字段: … })`。布尔类型不构成证据，client 出现字段名也不构成证据 | 条款禁的是「用户可编辑字段漏标」，设置卡写它就有据可查；布尔与 client 引用都不是「可编辑」的证明（内部开关是布尔；合法 volatile 字段可以完全不出现于 client） |
| `R-1-HS-CFG-3` | 任何 `const x = readConfigValues(…)` 收在行尾即违规 | 只判长寿命缓存：模块层（缩进 0）声明、赋给对象字段（`this.x = …`）、模块层解构；函数体内的逐次现取不判 | 条款禁的是「apply 期缓存并复用」，不是现取 |
| `R-1-HS-CFG-4` | 值 ⇄ 条目 id 比对 | 不变，只把行尾注释剥掉 | 条款的「单一常量」面判不动（见 §4） |
| `R-1-HS-CFG-5` | 行内出现 `defaultConfig.` 即判；回退字面量只判含 `readConfigValues(` 的同一行 | 先剥注释与字符串正文再判取用；回退字面量按整条语句判（可折行，窗口 ≤12 行） | 注释与字符串里的同名词不是取用；折行不改变语义 |
| `R-1-HS-CFG-6` | 凭据字段名与出海口标记同行共现即判；`role('secret')` 必须与字段名同行 | 先剥字符串正文，再判「引号外的字段标识符 + 出海口标记」；`role('secret')` 按字段块判（可跨行） | 日志正文提到字段名不是取用；拆行不改变声明语义 |
| `R-1-CM-GIT-2` | `prepare` 含字面子串 `git config core.hooksPath .githooks` | 判「把 `core.hooksPath` 赋成 `.githooks`」的形态：允许引号、`-C <dir>`、`key=value`、`./` 前缀 | 条款要求的是装载成立，不是某段字面写法 |

共性实现：所有行级判定跑在 `codeLines()`（剥注释、保留字符串）上；`defaultConfig` 与凭据类判定
另跑 `withoutStrings()`（剥字符串内容）；schema 字段按**缩进切块**，每个字段只判自己的声明链
（`.volatile()` / `.role('secret')` 落在续行时仍归本字段）。

## 2 P0 误报清零（先复现、再修、再复跑）

方法：把 `96d890c7^` 的两个脚本取到 `scripts/zz-old-check-repo.mjs` / `scripts/zz-old-check-git.mjs`
（跑完已删除），同一注入分别跑旧版与新版；注入都落在真实仓库文件上，跑完 `git checkout -- <文件>`。
下表「整改前」是旧脚本当次输出，「整改后」是当前 HEAD 的输出。

| # | 注入 | 整改前 | 整改后 |
| --- | --- | --- | --- |
| 1 | 追加 `probeInternalSwitch: z.boolean().default(false)`（进程级内部开关，不进表单） | RC=1：`R-1-HS-CFG-2: 布尔字段 probeInternalSwitch 缺 `.volatile()`，不进设置表单` | RC=0，判据输出为空 |
| 2 | `dsh-cost-panel/src/index.ts` 的 `apply` 体内加 `ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')` | RC=1：`R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` | RC=0，判据输出为空 |
| 3 | 同上位置加 `const values = readConfigValues(cfg)`（每次调用现取、仅本次使用） | RC=1：`R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）` | RC=0，判据输出为空 |
| 4 | 同上位置加 `const probeComment = 1 // 这里刻意不用 defaultConfig.refreshMs` | RC=1：`R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析）` | RC=0，判据输出为空 |
| 5a | 根 `package.json` 的 `prepare` 改 `git config core.hooksPath ".githooks" \|\| true` | RC=1：`` R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`） `` | RC=0，判据输出为空 |
| 5b | `prepare` 改 `git -C . config core.hooksPath .githooks` | RC=1：同上一条消息 | RC=0，判据输出为空 |

命令与复跑读数：

```
$ node scripts/zz-old-check-repo.mjs config   # 注入 1～4 的旧版读数，逐例 RC=1
$ node scripts/check-repo.mjs config          # 同一注入，逐例 RC=0（"check:repo通过（扫描 1 段 / 10 包…）"）
$ node scripts/zz-old-check-git.mjs           # 注入 5a/5b 的旧版读数，逐例 RC=1
$ pnpm check:git                              # 同一注入，逐例 RC=0（"check:git通过（最近提交「…」）"）
$ git checkout -- packages/dsh-cost-panel/src/index.ts
$ git status --porcelain                      # 除本次回执外无残留
```

反例仍成立（判据没有为了放行而放行）：`prepare` 改 `echo no-hooks` → RC=1，
`package.json: R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`）`；
`git config --unset core.hooksPath` → RC=1，`.git/config: R-1-CM-GIT-2: core.hooksPath 未装载（应为 .githooks）`。

## 3 三个误报隐患（同批处理）

| 隐患 | 注入 | 整改前 | 整改后 |
| --- | --- | --- | --- |
| `.volatile()` 只写在行尾注释里被当成已标 | `soundEnabled` 去掉 `.volatile()` 并补 `// 这里本该有 .volatile()` | RC=0，真实缺标逃逸 | RC=1：`R-1-HS-CFG-2: 设置卡写入字段 soundEnabled 缺 `.volatile()`，宿主不把它投影进表单` |
| `role('secret')` 拆行后整条 CFG-6 静默失效 | `dsh-cost-panel` 的 `apiKey` 拆成 `z` / `.string()` / `.role('secret')` 三行，并在 `apply` 体内加 `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | RC=0，凭据出境漏判 | RC=1：`R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` |
| `.volatile()` 归属错字段 | ①把 `defaultWidth` 改成六行链、`.volatile()` 在续行（合法）；②在此形态下把紧邻的同级字段 `birthday` 的 `.volatile()` 去掉 | ①RC=0 ②RC=1 且消息指向 `birthday` | ①RC=0 ②RC=1 且消息指向 `birthday`（归属按缩进切块，消息不会落到相邻字段名下） |

归属的**已知限制**（属漏判方向，登记 §12.2）：字段链首引用同文件的 schema 常量时，常量里内层字段的
`.volatile()` 会让外层字段也被算作已标（保守方向：漏判而非误报）；变量键写入（`commit(field, next)`）
不解析到具体字段名。

## 4 P1 漏判与登记（逐项结论）

| 项 | 结论 | 证据 |
| --- | --- | --- |
| `R-1-HS-CFG-2` 反向面（`apiKey` 标 volatile） | **修不动，已登记**。「进设置表单」没有静态真源；用「字段名是否在 `src/client/**` 出现过」代理，实义与「进程级常量」无关：既误报只被 host 消费的合法 volatile 字段，又对 client 出现过名字的字段永久失明。两个方向都不可信，故删除代理而不是留着误报 | `apiKey: z.string().role('secret').volatile()` → `node scripts/check-repo.mjs config` RC=0、零命中（整改前后一致）。登记见 §12.2，并写明反向断言所需真源：`cordis.patch.yml` 的 `config:` 键集与表单字段清单的差集 |
| `R-1-HS-CFG-3` 解构形态 | **已修** | 模块层 `const { refreshMs: probeMs } = readConfigValues(cfg)` → RC=1：```R-1-HS-CFG-3: `readConfigValues()` 的取值在模块层缓存（现值应逐次现取）``` |
| `R-1-HS-CFG-3` 成员赋值形态 | **已修** | `probeHolder.values = readConfigValues(cfg)` → RC=1：```R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）``` |
| `R-1-HS-CFG-3` 行尾注释形态 | **已修**（整改前因 `\s*$` 收尾而漏） | 模块层 `const probeWithComment = readConfigValues(cfg) // 现取一次` → RC=1，消息同上 |
| `R-1-HS-CFG-4` 单一常量面 | **判不动，已登记** | `dsh-session-notification` 有两处同值字面量（`src/client/index.ts` 的字典键与 `src/client/i18n/index.ts` 的 `NS`）；加「同值只许出现一次」即仓库判红，而合并常量属 `packages/**`、不在本 spec 面。登记 §12.2 |
| `R-1-HS-CFG-5` 回退值只判同一行 | **已扩到整条语句（可折行）** | `const probeMulti = readConfigValues(cfg)` + 下一行 `.refreshMs ?? 60000` → RC=1：`R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量`（同一条语句的模块层绑定另报 CFG-3，两条都是真命中） |
| `R-1-HS-CFG-5` 组合入口 `ConfigSchema(defaultConfig)` | **按硬约束保持不判，已登记因果** | 三包（`cost-panel` / `figma-mcp`，另 `session-notification`）现状即条款点名的违规形态；判据忠实 → 三包立刻判红 → 改包属功能面、不在本 spec 范围。故保持当前口径，并在 §12.2 把「判据忠实就必须另立项改包」这层因果写清 |
| `R-1-HS-CFG-6` 间接出境面 | **判不动，已登记** | `const probeKey = cfg.providers.deepseek.apiKey` + `ctx.logger.info('probe', JSON.stringify({ probeKey }))` → RC=0、零命中。登记 §12.2 |

## 5 P2 登记与措辞

1. **`docs/门禁规范.md` §1**：GIT 行与 HS-CFG 行的状态列由「已落地」改「部分落地」。
   GIT 行括注改回**封闭枚举**口径（`scope` 是包短名或 `repo` 的封闭枚举），并写明判据只校形态
   `[a-z0-9-]+`、不校枚举成员；HS-CFG 行括注写实整改后的判据面、未覆盖面与「误报面已清零」，
   并指向 `docs/todo/20261026-规范落地差距.md` §12。§2 末句（「复核发现断言没覆盖条款写明的判据时，
   本表状态改『部分落地』并把缺口登到 `docs/todo/`，不得按已落地计」）复核确认保持原样未动。
2. **`inventory.md`**：GIT/CFG 六行 + TYPE-2 两行的「差异」列补登**误判方向**（此前只登漏判方向）
   与本次整改提交 `96d890c7`；TYPE-2 行显式标注：载体名由 `pnpm check:repo` 改 `pnpm lint`
   （`dsh(no-as-never)`）是需求 2.4「其余文字逐字保留」的**唯一例外**、且非 ROUTE 族，
   依据是需求 5.4 与任务 3.1 的同款指示，不是顺手改的。
3. **`docs/规范维护.md` §1.4-4** 第三族定死抄法顺序为「标签 + 冒号 + 正文」，理由写进正文：
   与前两族 `<载体>: <消息>` 同形、逐字比对只有一种读法；实测 oxlint 把标签排在消息之后
   （`Unexpected var, use let or const instead. [Error/eslint(no-var)]`），`tsc` 本就把标签排在前面
   （`error TS1484: …`），排版差异属工具输出，不跟排版走。
4. **`docs/todo/20261026-规范落地差距.md` §12** 重写为两段：§12.1 误判方向（5 例，含整改前后读数与
   「已清零」结论，另记三处形态隐患）；§12.2 漏判方向（7 行：GIT-1 的 `scope` 枚举、CFG-2 的漏标面与
   反向面、CFG-3 正向面、CFG-4 单一常量、CFG-5 组合入口、CFG-6 间接出境），每行给出影响与建议。

## 6 负例复验行的重抄（按新输出）

| 条款 | 变化 | 当次输出 |
| --- | --- | --- |
| `R-1-HS-CFG-2` | 3 段 → 1 段：`布尔字段 enabled` 与 `字段 dirName` 两段随判据口径移除（前者源于被删的布尔面，后者源于被删的反向代理）；保留段重新跑出 | `R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单` |
| `R-1-HS-CFG-3` | 增加模块层解构一段 | `R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）；R-1-HS-CFG-3: `readConfigValues()` 的取值在模块层缓存（现值应逐次现取）` |
| `R-1-HS-CFG-1` / `-4` / `-5` / `-6`、`R-1-CM-GIT-1` / `-2` | 消息未变（逐条复跑确认），行文未动、日期保持 2026-11-29 | 见两份条款文件 |

抄法按 §1.4-4 三族：自封装脚本抄 `<条款编号>: <消息>`，不含位置列、不补条款编号、不带工具行首前缀。

## 7 门禁与收尾

- 提交 `96d890c7` 前：`pnpm check:all` → `ok lint / fmt:check / check:repo / check:standards / check:gate /
  check:git / typecheck / test / build` → `check:all 通过（9 项）`，RC=0。
- 提交 `f22e8385` 前：同上，9 项 ok / RC=0。
- 全部还原后独立复跑：`check:all 通过（9 项）`，RC=0。
- 单条读数：`pnpm check:git` → `check:git通过（最近提交「docs(standards-enforcement): 补登判据误判方向与整改提交」）`；
  `node scripts/check-repo.mjs config` → `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`；
  `pnpm check:standards` → `check:standards通过（19 个族登记、143 条条款、20 条规则登记 / 20 条启用）`。
- 收尾 `git status --porcelain` 只剩 `?? .kiro/specs/20261129-standards-enforcement/task-back/fix-3.md`。
- 口径说明：需求 8.3 要求「范围内族状态列全为已落地」，与 `docs/门禁规范.md` §2 末句冲突；
  本次按裁决从严记「部分落地」（§2 末句为准绳），需求 8.3 的那条被该裁决替换。

## 8 判断

**可重新评审。** 理由：5 例误报已逐例「旧版复现 → 新版归零」并留下同一注入的两版读数；
3 个形态隐患已从「逃逸」翻成「命中」；漏判面逐项给了「修好了 / 修不动 + 已登记」的结论，且所有
未覆盖面都写进 `docs/todo` §12.2 并让归属表状态落到「部分落地」；判据没有为了放绿而放宽
（反例 `echo no-hooks`、`git config --unset core.hooksPath`、缺标 volatile 均仍判红）；
`pnpm check:all` 两次提交前与收尾各一次均 9 项 ok；`packages/**`、TYPE 族条款文件与 `locales` 段零改动。
