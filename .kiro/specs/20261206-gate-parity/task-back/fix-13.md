---
STATUS: READY_FOR_REVIEW
TASK: 10（整改）
RC: 0
EVIDENCE: task-back/fix-13.log
FILES_CHANGED: scripts/check-repo.mjs, docs/standards/1-host-配置与设置.md, docs/门禁规范.md, .kiro/specs/20261206-gate-parity/requirements.md, .kiro/specs/20261206-gate-parity/design.md, .kiro/specs/20261206-gate-parity/task-back/probes/a18-anchor.mjs, .kiro/specs/20261206-gate-parity/task-back/fix-13.md
---

## 阻断处置（续接面实现与影响面）

**实现（局部优先，共享面未动）**：`scripts/check-repo.mjs` 新增局部函数 `fallbackStatementEnd()`（`:1534`，常量 `FALLBACK_CONTINUATION` `:1514`、`COMMENT_LINE` `:1517`），只在 `checkSecondDefault()` 的读取处（`:1583`）替换原 `statementEnd()` 调用。共享的 `statementEnd()`（`:1123`）一行未改，`schemaConsts()` / `fieldBlock()` / `checkDefaultConfigMisuse()` 与其它各段判据零影响——影响面限 `config` 段的 CFG-5 回退 token 读取。

**判据**：在 `statementEnd()` 已折（括号未闭合、`.` 起首续行）之上，再折「不能起新语句」的续接行——行首为 `.` / `?.` / `[` / `(` / `&&` / `||` / `??` / `?` 与算术 / 比较运算符（`+ - * / % < > == === != !== <= >= & | ^`）时并入同一表达式；空行与整行注释（`//`、`/* … */` 单行与跨行、块注释续行的 `*` 起首行）都是空白，不打断续接——边界只看下一行首个 token 能否续接，扫描距离受 `MAX_FOLD` 物理行数限制（空行与注释行也计入）；以标识符 / 关键字起首的行是新语句。

**保留的既有边界**：`??` 收行、回退 token 整体写下一行（`??` 后换行写 `[]`）不在续接面内——锚点行没有 token，沿用探针 20 的「判定无法执行」口径；本轮只补「已读出的回退 token 之后」的续接，既有 28 例期望一格未动（零回归）。

**实测**：折行五例 `?? []` ⏎ `?.concat(x)` / `?? { }` ⏎ `?.merge(x)` / `?? []` ⏎ `[0]` / `?? []` ⏎ `(x)` / `?? []` ⏎ `|| []` 由各 0 → 各 1；同行既有矩阵（探针 22–28、真实仓三处裸 `?? []`）不变；反向对照（折行后 `const` / 调用新语句、空行 / 注释之后接新语句）各 0（空行或注释之后接续接行则不在此列，按同一表达式判）。真实仓 `route-domain.ts:246`：同行 `[]?.concat([])` → 1、折行 ⏎ `?.concat([])` → 1、折行 ⏎ `([].length)` → 1、既有 `.concat` 折行 → 1、折行后新语句 / 空行分隔 → 0；逐次 `git checkout --` 还原后 `config` RC=0、`git status --porcelain packages/` 空。

## Suggestion 处置

**S-1 类别名与分派不同宽，两处改准 + 同句同步**：
- `docs/standards/1-host-配置与设置.md:60`：删「以容器起首的调用」这类与分派不符的类别名，改为按剥透明包装后的**形状首字符**分派——首字符是 `[` / `{` 的（带内容容器、以及 `[].concat(…)` / `[]?.concat(x)` / `[] + ['a']` / `[] done` 这类空容器续接表达式）报「在 schema 外再写回退字面量」；首字符不是 `[` / `{` 的（命名常量、`f([])` / `([]).slice(0)` 这类调用）报「回退值不是字面量，判定无法执行」。
- `docs/门禁规范.md:23`：删「调用表达式按判定无法执行报」这一过宽表述，改为「首字符是 `[` / `{` 的表达式（含 `[].concat(…)` 这类成员调用）按回退字面量报，首字符不是 `[` / `{` 的调用与命名常量按判定无法执行报」。
- 按同一口径同步 `requirements.md:155`（需求 10.4）与 `design.md:613`（续接面）/ `:617`（条目 2 的类别名）；`design.md:750` 原文即「以容器起首的表达式」，与分派一致，未动。
- 代码侧 `checkSecondDefault()` 的 doc 注释同步同一分派语言（`scripts/check-repo.mjs:1565-1569`），避免注释与实现不同宽。
- **续接面写清**：`1-host:60` 与 `门禁规范:23` 都写明「回退表达式可折行：续行以成员访问 / 调用 / 下标 / 运算符起首即视为同一表达式；空行与整行注释都是空白、不打断续接，边界只看下一行首个 token 能否续接；扫描距离受 `MAX_FOLD` 物理行数限制、空行与注释行也计入」。

## 验收读数表

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` | 0 | 扫描 1 段 / 9 包 |
| `node scripts/check-repo.mjs docs` / `faces` / `barrel` | 0 / 0 / 0 | 各「扫描 1 段 / 9 包」 |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条 / 31 登记 / 31 启用 |
| `npx oxfmt --check scripts` | 0 | 21 files，格式全合规 |
| `pnpm lint`（oxlint `--deny-warnings`） | 0 | 零输出 |
| 探针 `a18-anchor` | 0 | 失败 0 条 / 共 35 条（RED 5 FAIL → GREEN 0/35） |
| 探针 `a15-doc-path` / `a10-compose` / `a5-cross-fn` | 0 / 0 / 0 | 0/19、0/6、0/14 |
| 探针 `a5-cache-gap` | 0 | 零命中 4 条 / 共 4 条 |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一 1 处基线 `R-1-CM-RT-14`（`packages/dsh-figma-mcp/src/shared/config.ts`） |

原始输出见 `task-back/fix-13.log`（§1 RED / §2 GREEN / §3 端到端 / §4 读数表）。

## 边界核对

- 未动 `tasks.md`、未动 `packages/**`（注入全部 `git checkout --` 还原，`git status --porcelain packages/` 空）；未新增判据面、条款编号未改（`git diff` 的 `^[-+]## R-` 计数 0）。
- 改动 7 文件：`scripts/check-repo.mjs`、`docs/standards/1-host-配置与设置.md`、`docs/门禁规范.md`、spec 的 `requirements.md` / `design.md`、探针 `a18-anchor.mjs`、本回执。`docs/` 仅 2 文件、4 行判据句（无标题行）。
- 共享面零回归的依据：`statementEnd()` 未改，其余探针（a15 / a10 / a5 两件）与四段 `check-repo` 全绿、全量只剩基线。
- 探针文件不在 `oxfmt --check scripts` 的判定面内；其既有格式差异（名称串里的转义单引号，30 行）在 HEAD 即存在，本轮未重排，新增七例按现格式书写。
- `--no-verify` 原因：全量 `check-repo` 存在基线失败 `R-1-CM-RT-14`（`packages/dsh-figma-mcp/src/shared/config.ts`，本笔未触碰，提交前即红），pre-commit 全量门禁必拦；按 `docs/规范维护.md` §6.4 用 `--no-verify`，理由与本读数写进提交正文。

## fix-14 追补

本轮按 ASI 口径收口 review-15 的 B-1：`fallbackStatementEnd()` 改用原文行判「空行 / 整行注释」，空行与整行注释不再打断续接（扫描距离仍受 `MAX_FOLD` 物理行数限制）；`COMMENT_LINE` 死常量随之删除。上文「判据」「实测」「续接面写清」三处的旧口径已就地改写，本轮同步的文档落点为：

- `scripts/check-repo.mjs:1517-1553` 一带 `fallbackStatementEnd()` 的 JSDoc：边界句改为 ASI 口径（空行与整行注释都是空白、不打断续接；边界只看下一行首个 token；`MAX_FOLD` 按物理行计）。
- `design.md:613`（A18 续接面）：同口径替换「空行为语句边界、纯注释行跳过」。
- `docs/standards/1-host-配置与设置.md:60`、`docs/门禁规范.md:23`、`requirements.md:155`：判据句同步为同一口径，避免规则面自相矛盾。
- 探针 `task-back/probes/a18-anchor.mjs` 扩到 65 例（F/R/M/N/X 族 + 隔离复现 I1/I2），末行输 `RV=<失败例数>`。
