---
VERDICT: CHANGES_REQUESTED
TASK: 10, 12
RC: 0
EVIDENCE: task-back/review-12.md
---

## 变更摘要

- 独立核过、未采信回执：`7a53d001` 改 10 个文件（`scripts/check-repo.mjs`、两份 `docs/standards`、`docs/门禁规范.md`、spec 的 requirements / design / tasks、两份探针、回执 `fix-11.md`），`packages/**` 零改动，`tasks.md` 只动 `:113` 一行（1+/1−），条款标题零增删（143 条 / 31 规则不变）。
- 副本 `/tmp/rv32`（`git archive 7a53d001`，软链 worktree 的 `node_modules`）自建 25 例 config 仓 + 14 例 docs 仓，真跑 `node scripts/check-repo.mjs config|docs`。**前次阻断与 3 例误报全部按期望收口，RED 独立复现**（父提交 `0` → 本笔 `1`）。
- **阻断 1 条**：A′ 豁免面的尾边界仍是「容器前缀 − 三种续接（`. [ (`）」，不是整形状匹配——`?? []?.concat(x)`（成员访问的可选链写法）与 `?? [] + ['a']`（带字面量内容）实测各 **0 条静默放行**；而同笔写入的条款 `:60`、`门禁规范:23`、`requirements 10.4`、`design:615` 都声称「空容器后紧跟成员访问…整体不是空形状」「以容器起首的表达式报回退字面量」。两者不同宽（该缺口父提交同样存在，非本笔引入，属「钉死」未达标而非回归）。
- 其余三组全部落地：误报三例 0 条、行末续写 1 条「判定无法执行」与 `statementEnd()` 同宽；口径两处（「读不出默认 token」/ 两分）五处落点无新旧并存；A15① 两处误报收口 14 例全部一致。
- 机械读数：`config`/`docs`/`faces`/`barrel` RC=0，`check-standards` 143/31，`oxfmt --check scripts` RC=0（21 文件），`oxlint --deny-warnings` RC=0，探针 a18 21/21、a15 17/17、a10 6/6、a5-cross-fn 14/14、a5-cache-gap 4/4，全量 `check-repo` RC=1 仅基线 `R-1-CM-RT-14`。
- 另 3 条 Suggestion、4 条 FYI。

## 证据明细

目录：一、提交边界与卫生 `:21-31` ｜ 二、自建实例矩阵（config 25 例 / docs 14 例）`:33-51` ｜ 三、四组逐条核验 `:53-61` ｜ 四、机械读数 `:63-73` ｜ 五、阻断 / Suggestion / FYI `:75-93`

### 一、提交边界与卫生（命令表）

| 命令 | 读数 |
| --- | --- |
| `git show 7a53d001 --stat` | 10 文件 / +291 −43 |
| `git show 7a53d001 --numstat` | `packages/**` 0 行；`tasks.md` 1+/1− |
| `git show -- tasks.md` | 唯一 hunk 落在 `两类条目` 行（新文件 `:113`），任务编号与其余任务未动 |
| `git show -- docs/ \| grep -c '^[-+]## R-'` | 0（条款标题未改） |
| 占位符 / 密钥 grep（改动文件） | 0 / 0 |

回执无 `FILES_CHANGED` 前置字段；其「边界核对」写「9 文件」= stat 的 10 减去回执自身，口径可解释（FYI 1）。

### 二、自建实例矩阵（副本内真跑，逐例独立临时仓）

**config 段（25 例，字段 `configProviders` 无 schema 默认）** —— `父提交 → 本笔`：

| 例 | 父提交 | 本笔 | 判定 |
| --- | --- | --- | --- |
| `?? [].concat(DEFAULTS)` / `?? [ ].concat(DEFAULTS)` / `?? {}.merge(extra)` | 0 / 0 / 0 | 1 / 1 / 1「在 schema 外再写回退字面量」 | 阻断已收口（RED 独立复现） |
| `?? ([])` / `?? (null)` / `?? null!` | 1 / 1 / 1（`null!` 还是「回退字面量」） | 0 / 0 / 0 | 误报已收口 |
| `?? [].concat()`（空实参） / `?? [][0]` / `?? [ ] .concat(x)`（空白后成员访问） | 0 / 0 / 0 | 1 / 1 / 1「回退字面量」 | 一致 |
| `?? (( null ))` | 1 | 0 | 一致（多层括号归一） |
| `?? ([]) // 注释` | 1 | 0 | 一致（`codeLines()` 已剥行尾注释，归一后成对） |
| `?? /* c */ []` / `?? [] // 注释` / `?? null as never` / `?? [] as readonly string[]` / `?? { } as {}` / `?? [] satisfies readonly string[]` / `?? [] done` / `?? [] \|\| []`（8 例放行） | 0 | 0 | 一致 |
| `?? [{}]`（带内容容器） | 1「回退字面量」 | 1「回退字面量」 | 基线未变 |
| `?? ([]).slice(0)` | 1「判定无法执行」 | 1「判定无法执行」 | 报出但与条款类别不同宽（Suggestion 1） |
| 行末 `??` + 下一行 `[]` | 1「判定无法执行」 | 1「判定无法执行」 | 与条款 `:60` 边界同宽 |
| 有默认字段 `config.dirName ?? []` | 1「判定无法执行」 | 1「判定无法执行」 | 基线未变 |
| **`?? []?.concat(x)`** | **0** | **0** | **差异（Blocker）** |
| **`?? [] + ['a']`** | **0** | **0** | **差异（Blocker）** |

**docs 段（14 例，`packages/dsh-fixture/src/index.ts` 的一行注释）**：`dsh-plugins/docs/x.md` 0、`dsh-plugins/src/a.ts` 0、`dsh-x/dist/a.ts` 0、`dsh-x/lib/a.ts` 0、`dsh-x/node_modules/a.ts` 0、`dist/a.ts` 0、`foo/dsh-plugins/a.ts`（仓名作第二段）0、`./dsh-plugins/x.md` 0、`x/dsh-x/src/a.ts`（包短名作第二段）0；`dsh-x/src/a.ts` 1 且期望逐字为 `→ packages/dsh-x/src/a.ts`、`dsh-x/src/index.ts` 1、`dsh-fixture/src/index.ts` 1、`src/index.ts` 1（既有 ③ 支不回归）、`packages/dsh-x/src/a.ts` 1「不存在的路径」。**14/14 与预设期望一致**。

### 三、四组逐条核验

**1 阻断（A′ 尾边界）**：`NEUTRAL_EMPTY_CONTAINER`（`:1413`）= `/^(?:\[\s*\]|\{\s*\})(?!\s*[.[(])/`，三例各 1 条、消息类别正确；父提交三例 0 条（RED 由我独立取，非回执转述）。**但该构造是「前缀 + 排除三种续接」，不是「整形状匹配」**：`?.` 与二元运算符续接仍被当空形状（见第二节两行差异）。条款 `:60` 与 `门禁规范:23` 同笔写成「空容器后紧跟成员访问 / 调用 / 下标…整体不是空形状」「带内容的字面量或以容器起首的表达式…报出」——`[]?.concat(x)` 正是成员访问、`[] + ['a']` 正是以容器起首且带内容，实况与文本不同宽。

**2 误报收口**：`normalizeFallbackShape()`（`:1492-1503`）逐层剥「成对外层括号（`wrapsWhole()` 判整体）/ 尾部 `!` / 尾部 `as <类型>`」，`([])`、`(null)`、`null!` 各 0 条；`(( null ))`、`{ } as {}`、`[] as readonly string[]` 亦 0。`??` 行末续写：`statementEnd()`（`:1123-1135`）只折「括号未闭合」与「下一行以 `.` 起首」，`??` 后换行写 `[]` 确在折叠面之外，实测 1 条「判定无法执行（解析不出回退值）」，与条款 `:60` 写明的边界一致——属文档化而非扩面，成立。

**3 口径两处**：`1-host-配置与设置.md:60` 判据面已改为「**能否读出** schema 默认 token 两分」，并把 `.default()` 空实参、helper 间接默认、透明包装、空容器续接边界逐条写进同一句；`门禁规范.md:23` 同步（「读得出默认 token 按同源放行，读不出默认 token 只放行中性空值族…」）；`requirements.md:155`（10.4）与 `:156`（10.5 括注）同步。三分法→两分落在 `design.md:615`（带 2026-12-07 偏差注记）、`744`、`746-751`（表行删「读不到默认」、补「中性空值族放行」）、`763`（错误分类删一支）与 `tasks.md:113`。全文 grep「三分法 / 三类条目 / 无 `.default(...)` 的字段」只剩 design 的偏差括注与 dated 负例日志，**无新旧并存**；条款编号与总数未变（143 / 31）。

**4 A15① 两处误报**：`REPO_NAME`（`:3758`）在 `:3972` 二次判定使首段等于仓名不落包短名支；`PATH_SKIP_SEGMENTS`（`:3761`）在 `:3963` 按 `local.split('/')` 任一段命中即 `continue`。14 例矩阵全绿，含任务点名的 6 项与两处新增；条款 `1-common-注释与文档.md:66` 已写「首段是本仓仓名 `dsh-plugins` 时不是包短名」与「任一段是 `dist` / `lib` / `node_modules` / `.git` 的路径（首段与嵌套段都算）」，`:68` 负例行同步，与实况同宽。

### 四、机械读数（副本 `/tmp/rv32`，= 提交 `7a53d001`）

| 命令 | RC | 尾部读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` / `docs` / `faces` / `barrel` | 0 / 0 / 0 / 0 | 各「扫描 1 段 / 9 包」 |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条 / 31 规则登记、31 启用 |
| `oxfmt --check scripts` | 0 | 21 files |
| `oxlint --config .oxlintrc.json --deny-warnings packages scripts` | 0 | 0 行输出（等价 `pnpm lint`） |
| 探针 `a18-anchor` / `a15-doc-path` | 0 / 0 | 0/21、0/17 |
| 探针 `a10-compose` / `a5-cross-fn` / `a5-cache-gap` | 0 / 0 / 0 | 0/6、0/14、4/4 |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一 1 处：`packages/dsh-figma-mcp/src/shared/config.ts` `R-1-CM-RT-14`（基线） |

## 阻断

**Blocker 1（必须整改）**：A′ 豁免面仍是「容器前缀 − 三种续接」，未钉死在「恰好中性空值」上。

- 实证（副本内真跑，字段无 schema 默认）：`config.configProviders ?? []?.concat(x)` → **0 条**；`config.configProviders ?? [] + ['a']` → **0 条**。父提交同为 0，属既有缺口未收口，非本笔回归。
- 与文本的冲突：`1-host-配置与设置.md:60` 与 `scripts/check-repo.mjs:1410-1411` 的注释都写「空容器后紧跟成员访问 / 调用 / 下标…整体不是空形状」（`?.` 是可选链成员访问）、「带内容的字面量或**以容器起首的表达式**…报出」；`门禁规范.md:23`、`requirements.md:155`、`design.md:615` 同句。尾部前瞻只挡住 `.` `[` `(` 三个字符，字符串续接、二元运算符、可选链一律仍被当空形状——「豁免面钉死，不随时间扩大」在机械层面仍不成立。
- 修法（我在副本 `/tmp/rv33` 打补丁实测过，不是纸面推演，两处改动）：① 容器形态判据由「前缀 + 否定前瞻」改为**整形状匹配** `/^(?:\[\s*\]|\{\s*\})$/`（`shape` 已由 `normalizeFallbackShape()` 剥透明包装、`codeLines()` `:976` 已剥行尾注释、`normalizeFallbackToken()` 已去尾随 `;`/`,` 与不配平尾括号）；② `TYPE_ASSERTION`（`:1465`）由 `as` 扩到 `(?:as|satisfies)`，否则 `[] satisfies X` 会被整形状匹配误报。实测结果：`[]?.concat(x)` / `[] + ['a']` 由 0 变 1（本笔缺的两例收口）；`[]`、`{ }`、`([])`、`[] as never[]`、`[] satisfies X`、`f(config.x ?? [])`、`f(config.x ?? ([]))` 全 0；真实仓 `config` 段 RC=0（三处裸 `?? []` 仍放行）；我的 25 例矩阵只剩 `?? [] || []` 与 `?? [] done` 两例由 0 变 1——这两形态本身是「以容器起首的表达式」，按条款就该报出，不属误报。
- 若坚持保留前瞻式写法，则须把条款 / design / requirements 的措辞收窄到「紧跟 `.` `[` `(` 三种」，两者取其一，不留文本与判据不同宽。

## Suggestion

1. **`([]).slice(0)` 的类别与条款不一致**：实测 1 条「判定无法执行（解析不出回退值）」，而条款 `:60` / `design:615` 把「以容器起首的表达式」归「在 schema 外再写回退字面量」。根因是 `CONTAINER_LITERAL`（`:1416`）判在归一前的形状上，括号起首的容器表达式落到「非字面量」支。报出本身没漏，只是改法文案指向「写成字面量」而非「删掉容器回落」；若要同宽，需在容器起首判定前剥一次前导 `(`（Blocker 那两处补丁不足以改变这一例的类别，我实测过）。
2. **review-11 Suggestion 3 未采纳**（反引号包裹 `e01`、行号后缀 `e05` 两形态）：回执已注明不属本次点名面，但 `a15-doc-path.mjs` 17 例仍不覆盖 `PATH_TOKEN_CHAR` 的这两形态，改该常量时无回归网。
3. **review-10 Suggestion 4 未采纳**（有默认字段容器回落的消息类别）：`config.dirName ?? []` 实测 1 条「判定无法执行」，条款却把 `[{ id: 'x' }]` 叫「带内容的字面量」，仅文案差、不阻塞。

## FYI

1. 回执 `/task-back/fix-11.md` 无 `FILES_CHANGED` 前置字段；正文「9 文件」与 `--stat` 的 10 之差即回执自身，结论不受影响，建议下次回执补该字段以省一次比对。
2. `REPO_NAME` 硬编码 `'dsh-plugins'`：若将来出现同名包（`packages/dsh-plugins`），该包的跨包短名引用会被静默放过（本仓当前无此包）。
3. `PATH_SKIP_SEGMENTS` 按「任一段」跳过会把源码目录一并豁免——实测 `dsh-x/src/lib/a.ts`、`dsh-x/src/dist/a.ts` 均 0 条；本仓现无 `src/lib/**`，故当前零影响，条款已按「任一段」写明，属已知边界而非偏差。
4. 读数一律取 `7a53d001`（`git archive` 副本）。评审期间工作树 HEAD 已前进到 `684a7288`（并行文档提交：CFG-3 正文改行为句、DOC-6 判定补「注释行号不判」），`git diff 7a53d001 HEAD -- scripts` 为空、本报告引用的 CFG-5 `:60` / 门禁规范 `:23` 两句原文与 requirements 10.4、design `:615` 的「以容器起首的表达式」逐字未变，故 Blocker 在 HEAD 上同样成立。
5. 探针 a18 第 20 例把「行末 `??` 续写」固定为「1 条判定无法执行」是对既有折叠面（`:1123-1135`）的**文档化**，不是扩面；该结论与条款 `:60` 同宽，我独立复跑一致。
