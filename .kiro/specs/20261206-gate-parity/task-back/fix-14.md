---
STATUS: READY_FOR_REVIEW
TASK: 10（复评整改 · 处置 review-15 的 B-1 + 两处 Suggestion）
RC: 0
EVIDENCE: task-back/fix-14.log（§1 RED / §2 隔离复现 / §3 GREEN / §4 命令读数）
FILES_CHANGED: scripts/check-repo.mjs, docs/standards/1-host-配置与设置.md, docs/门禁规范.md, .kiro/specs/20261206-gate-parity/design.md, .kiro/specs/20261206-gate-parity/requirements.md, .kiro/specs/20261206-gate-parity/task-back/probes/a18-anchor.mjs, .kiro/specs/20261206-gate-parity/task-back/fix-13.md, .kiro/specs/20261206-gate-parity/task-back/fix-14.md
---

## 阻断处置（B-1：整行注释使折行续接面静默 0 条）

**根因**：`checkHostConfigFace()` 交给 CFG-5 的是 `codeLines(text)` 的产物，整行注释在进 `fallbackStatementEnd()` 之前已被抹成空串；旧循环 `if (lines[cursor].trim() === '') break` 因此在注释行 break，`COMMENT_LINE` 永远等不到 `//` / `/*` / `*` 起首的行。同一表达式在注释后接 `.` 时经共享 `statementEnd()` 的 `nextCodeLine()` 折进去（X2）、接 `?.` / `[` / `||` 就断（N9/X5/X6），读数同形不同判。

**修法（按 ASI 口径，不留实现补丁）**：空行与整行注释在 JS 里都是空白，不构成语句边界。调用侧把原文行一并传下去（`codeLines()` 与 `raw.split('\n')` 行数恒等），`fallbackStatementEnd()` 用**原文行**判空行、用**代码行**判整行注释：

- 原文行去空白为空 → 空行，继续；
- 代码行去空白为空（原文非空）→ 整行注释（含跨行块注释内部行，`*` 起首只是其中一种）→ 继续；
- 否则代码行首个 token 命中 `FALLBACK_CONTINUATION` 才继续，不命中即边界。

这样 `/*c*/ ?.concat(x)` 这种「注释后接代码」的代码行非空，不会被误当整行注释（X3 仍 1 条）；块注释内部不以 `*` 起首的行也按空白处理（N10）。扫描距离仍是 `MAX_FOLD`，按物理行计、空行与注释行都计入。`COMMENT_LINE` 随之删除（不再有可达用途，不留死常量）。`??` 收行、token 整体写下一行的「判定无法执行」口径（探针 20 / B20）一字未动。

## 口径

- 续接面边界只有一个：**下一行首个 token 能否续接**（`FALLBACK_CONTINUATION` 不命中，且不是空白 / 注释）。
- 空行、整行注释（`//`、`/* … */` 单行与跨行、块注释续行的 `*` 起首行）都不打断续接。
- `MAX_FOLD` 按物理行计，空行与注释行也计入（不因透明化而无界扫描）。
- `??` / `||` 收行、回退 token 整体写下一行的情形仍在续接面之外（锚点行没有 token → 「判定无法执行」）。

## 改动清单（逐文件逐行）

| 文件 | 行 | 改动 |
| --- | --- | --- |
| `scripts/check-repo.mjs` | `1516-1518`（删除） | 删除死常量 `COMMENT_LINE` 及其注释 |
| `scripts/check-repo.mjs` | `1516-1550` | `fallbackStatementEnd()` 的 JSDoc 改为 ASI 口径并补 `rawLines` 说明；函数（`:1534`）新增 `rawLines` 形参，边界循环改为「原文空行 / 代码行为空 → 继续；首个 token 不能续接 → 停」 |
| `scripts/check-repo.mjs` | `1578`、`1584`、`1586` | `checkSecondDefault()` 的 JSDoc 补 `rawLines` 一行；签名新增 `rawLines` 形参；内部 `fallbackStatementEnd()` 透传 |
| `scripts/check-repo.mjs` | `1901-1905` | 调用侧改为 `const text = readText(...)` → `codeLines(text)` / `text.split('\n')`，逐行判定传 `rawLines` |
| `docs/standards/1-host-配置与设置.md` | `60` | 判据句「空行即语句边界」改为「空行与整行注释都是空白、不打断续接（边界只看下一行首个 token，距离受 `MAX_FOLD` 物理行数限制）」 |
| `docs/门禁规范.md` | `23` | 同上口径替换 `R-1-HS-CFG-5` 回退面里的「空行为语句边界」 |
| `.kiro/specs/20261206-gate-parity/design.md` | `613` | A18 续接面同口径替换「空行为语句边界、纯注释行跳过」 |
| `.kiro/specs/20261206-gate-parity/requirements.md` | `155` | 需求 10.4 同口径替换「空行与…续行是新语句」 |
| `.kiro/specs/20261206-gate-parity/task-back/fix-13.md` | `13`、`17`、`26` | 判据段、实测段、Suggestion 引文三处旧口径就地改写 |
| `.kiro/specs/20261206-gate-parity/task-back/fix-13.md` | `51-60` | 文件末尾追加「fix-14 追补」小节（本轮改了哪些落点） |
| `.kiro/specs/20261206-gate-parity/task-back/probes/a18-anchor.mjs` | 全文 `695` 行 | 扩为 65 例：B 族 16、F 族 5、R 族 5、M 族 19、N 族 10、X 族 8、I 族 2；末行输出 `RV=<失败例数>` |
| `.kiro/specs/20261206-gate-parity/task-back/fix-14.md` | 新文件 | 本回执 |
| `.kiro/specs/20261206-gate-parity/task-back/fix-14.log` | 新文件 | 证据日志（`*.log` 在 `.gitignore` 内，不入库，与 `fix-13.log` 同例；`EVIDENCE` 指向本机复跑产物） |

**动 `scripts/` 与 `docs/standards/` 之外文件的理由**：`design.md` / `requirements.md` / `门禁规范.md` / `1-host` 都把「空行为语句边界、纯注释行跳过」写成了判据句（review-15 的 Suggestion 点名了这四份）；只改代码与 `design.md` 会让同一事实新旧并存，规则面自相矛盾。改动均是在原句内替换该分句，未改条款编号、未改标题、未增删条目。`fix-13.md` 按下发要求就地改写判据段并追加追补小节，未删原有段落。

## 探针矩阵读数（a18-anchor，65 例）

改动前（RED）：`失败 6 条 / 共 65 条`，`RV=6` —— N9、N10、X5、X6、X10、I1 六例期望 1 条实得 0 条，其余 59 例与期望一致。
改动后（GREEN）：`失败 0 条 / 共 65 条`，`RV=0`。

| 族 | 例数 | 覆盖 | 期望 | 改动前 | 改动后 |
| --- | --- | --- | --- | --- | --- |
| B 既有基线 | 16 | 同源放行、异源字面量、命名常量、透明包装、行末 `??`、`.default()` 空实参 | 混合 | 全 OK | 全 OK |
| F 折行续接（review-15 F1–F5） | 5 | `?? []` ⏎ `?.concat(items)` / `?? { }` ⏎ `?.merge(extra)` / `[0]` / `(x)` / `|| []` | 各 1V | 各 1V | 各 1V |
| R 反向对照 | 5 | 折行后 `const` / `doThing()`；空行后 `const`；`//` / `/* */` 后新语句 | 各 0 | 各 0 | 各 0 |
| M 同行矩阵 | 19 | review-15 的 19 例单行写法（含 `[]?.concat`、`[] + ['a']`、`[].concat`、裸 `[]` / `{ }`、`dirName ?? []`、`f([])`、`([]).slice(0)`、`as` / `satisfies`、`[] done`、读值链） | 与基线同读数 | 全 OK | 全 OK |
| N 续接面边界 | 10 | 多行折行、断言折行（`as` / `satisfies` 起首不续接）、`[0]` ⏎ `.length`、`+`、三元、括号折行、N9/N10 注释隔开 | N9/N10 各 1V，其余按设计 | N9/N10 **0**（FAIL） | 全 OK |
| X 空行 / 注释透明性 | 8 | X1 空行 + `.concat`、X2 注释 + `.concat`、X3 注释与续行同行、X5/X6 注释 + 下标 / `||`、X8/X9 容器分派、X10 空行 + 注释 + `?.concat` | X1/X2/X3/X5/X6/X9/X10 各 1V、X8 1U | X5/X6/X10 **0**（FAIL） | 全 OK |
| I 隔离复现 | 2 | I1 `apply` 体 `?? []` ⏎ 整行块注释 ⏎ `?.concat(extra)`；I2 删注释行 | 各 1V | I1 **0**（FAIL）、I2 1V | 各 1V |

**说明**：review-15 反向对照里的「空行分隔后 `?.concat(x)`」在 ASI 口径下不是反向（空行不打断续接），已按期望重列为 X1 = 1V；R 族第 3 例相应换成「空行之后接新语句」（仍 0）。`X4` 与 `M7` 是同一形态（有默认 token 的字段回落写成容器），在探针里合并为 `M7/X4` 一例。

## 隔离复现前后对照

`apply` 体内三行 ctx：

```ts
const instances = config.configProviders ?? []
/* 兼容旧快照，先并上追加项 */
  ?.concat(extra)
```

| 形态 | 改动前 | 改动后 |
| --- | --- | --- |
| 带整行块注释（I1） | **0 条** | **1 条「字段 configProviders 在 schema 外再写回退字面量」** |
| 删掉注释行、其余一字不改（I2） | 1 条 | 1 条（同消息） |

## 命令读数（原始输出见 `task-back/fix-14.log`）

| 命令 | RC | 读数 |
| --- | --- | --- |
| `pnpm check:repo config` | 0 | 扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1）；CFG-5 零条目 |
| `pnpm check:repo docs` | 0 | 扫描 1 段 / 9 包 |
| `pnpm check:repo faces` | 0 | 扫描 1 段 / 9 包 |
| `pnpm check:repo barrel` | 0 | 扫描 1 段 / 9 包 |
| `pnpm check:standards` | 0 | 19 个族登记、143 条条款、31 条规则登记 / 31 条启用 |
| `npx oxfmt --check scripts` | 0 | 21 files 全合规 |
| 探针 `a18-anchor` | 0 | 失败 0 条 / 共 65 条（`RV=0`） |
| 探针 `a15-doc-path` / `a10-compose` / `a5-cross-fn` | 0 / 0 / 0 | 0/19、0/6、0/14 |
| 探针 `a5-cache-gap` | 0 | 零命中 4 条 / 共 4 条 |
| `pnpm check:repo`（全量） | 1 | 唯一基线 `R-1-CM-RT-14`（`packages/dsh-figma-mcp/src/shared/config.ts`），本笔未触碰 |

## 未覆盖与风险

- **注释内嵌续接只按物理行透明**：`/*c*/ ?.concat(x)` 同行形态已覆盖（X3），但「注释与续接 token 跨行交错」的极端写法（如 `?` 与 `.` 被注释切开）仍按首个代码 token 判，不做 token 级重排——与本轮口径一致，未扩面。
- **`statementEnd()` 未动**：其 `nextCodeLine()` 仍跳过代码空行（含注释行），因此 `.` 起首的续接在注释/空行后依旧折进（X1/X2）；这是共享面既有行为，本轮只在 `fallbackStatementEnd()` 对齐同一 ASI 口径，未改共享函数。若后续要把两层合并，需单独立项。
- **`MAX_FOLD` 内多段续接**：黑盒只覆盖两段（N5）；三段以上续接依赖同一循环，未单列探针。
- **同行分号后语句并入形状**（review-15 FYI，既有基线）：`?? []; foo()` 的读数不在本笔范围，未改。
- **未改** `tasks.md`、`review-15.md`、`packages/**`、`scripts/lib/**`；未新增条款编号。

## 提交

单一笔：`fix(20261206-gate-parity): 折行续接面按 ASI 抹平空行与注释，收口注释行漏判`。全量 `check:repo` 仍因基线 `R-1-CM-RT-14`（提交前即红、非本 spec 引入）返回 RC=1，pre-commit 全量门禁必拦，按 `docs/规范维护.md` §6.4 用 `git commit --no-verify`，原因与承接写进提交正文；不推送。
