---
STATUS: READY_FOR_REVIEW
TASK: 10, 12（整改）
RC: 0
EVIDENCE: task-back/fix-11.log
---

## 变更摘要

- 四组同笔落盘：A′ 豁免补尾边界（阻断）、A′ 四例误报收口、条款口径两处收紧、A15① 两处误报收口。
- 阻断：`NEUTRAL_EMPTY_CONTAINER` 追加 `(?!\s*[.[(])`（`check-repo.mjs:1413`）；`?? [].concat(X)` / `?? [ ].concat(X)` / `?? {}.merge(x)` 各 1 条「在 schema 外再写回退字面量」。
- 误报：新增 `normalizeFallbackShape()`（`:1492`，剥成对外层括号 / 尾部 `!` / `as <类型>`）；`([])`、`(null)`、`null!` 三例 0 条；`??` 行末续写确认在既有折叠面之外，不扩面、条款写明边界（探针第 20 例锁 1 条）。
- 口径：`1-host-配置与设置.md:60`、`门禁规范.md:23`、`requirements.md:155` 改为「读不出默认 token 的字段」；`design.md:615/744/746/763`、`tasks.md:113` 三分法收敛为两分（design 侧带 2026-12-07 偏差注记）。
- A15①：`check-repo.mjs:3758` 仓名常量、`:3761` 段跳过集合、`:3963` 任一段命中即跳过、`:3972` 首段是仓名不进包短名支；条款 `1-common-注释与文档.md:66/68` 同步。
- 读数：探针 a18 21 例（RED 6 失败 → GREEN 0）、a15 17 例（RED 5 → GREEN 0）；端到端 3 锚点 0 条、`[].concat([])` 1 条、`([])` 0 条；各类门禁全绿，全量 `check-repo` 仅基线 `R-1-CM-RT-14`。

## 证据明细

### 一、阻断：豁免面按容器前缀匹配（已修）

- 落点：`scripts/check-repo.mjs:1413` 正则补尾边界；`1408-1412` 注释写明「空容器后紧跟成员访问 / 调用 / 下标不算空形状」。
- 实测（探针 14/15/16）：`?? [].concat(DEFAULTS)` / `?? [ ].concat(DEFAULTS)` / `?? {}.merge(extra)` 各 1 条「字段 configProviders 在 schema 外再写回退字面量」；RED 阶段三例均 0 条（`fix-11.log` §1）。
- 端到端：`route-domain.ts:246` 注入 `?? [].concat([])` → `config` RC=1、条目即上句；`git checkout --` 后 RC=0 且 `git status --porcelain packages/` 空。

### 二、A′ 误报收口

- 落点：`scripts/check-repo.mjs:1465`（`as <类型>` 后缀）、`1467-1480`（`wrapsWhole()`：外层括号须成对包住整体）、`1492-1503`（`normalizeFallbackShape()` 循环剥包装）、`1545`（判定前先归一，新增 `shape`）、`1588`（`isNeutralEmptyFallback(shape)`）。
- 实测：探针 17/18/19（`?? ([])` / `?? (null)` / `?? null!`）各 0 条（RED 阶段各 1 条；`null!` 的类别由「回退字面量」纠正为放行）。
- `??` 行末续写 `[]`：`statementEnd()`（`1123-1135`）只折「括号未闭合」与「下一行以 `.` 起首」，该形态确在折叠面之外——按任务要求不扩面；条款 `1-host-配置与设置.md:60` 写明「`??` 行末…token 读不出，按「判定无法执行（解析不出回退值）」报出」，探针第 20 例锁定 1 条，条款与实测同宽。

### 三、条款口径两处收紧

- 「无 `.default(...)`」→「读不出默认 token」：`docs/standards/1-host-配置与设置.md:60`、`docs/门禁规范.md:23`、`requirements.md:155`（10.4）；`requirements.md:156` 原口径括注里的同一术语同步。`.default()` 空实参与 helper 间接默认写进条款括号示例；探针第 21 例（`.default()` 空实参 + `?? []`）0 条，与条款同宽。
- 三分法 → 两分：`design.md:615`（条目数 + 2026-12-07 偏差注记）、`744`、`746-751`（判定表删「读不到默认」行，补「读不出默认 token → 中性空值族放行」）、`763`（错误分类删「schema 默认读不到」）；`tasks.md:113` 只改该处措辞，任务编号与其余任务未动。
- 放行面宽度同批写进条款：透明包装归一（`([])` / `null!`）、空容器后紧跟成员访问 / 调用 / 下标不算空形状（`[].concat(…)`）。

### 四、A15① 两处误报收口

- 落点：`scripts/check-repo.mjs:3758`（`REPO_NAME = 'dsh-plugins'`）、`3761`（`PATH_SKIP_SEGMENTS` = `dist` / `lib` / `node_modules` / `.git`）、`3963`（`local` 任一段命中即 `continue`）、`3972`（`anchor !== REPO_NAME` 才进包短名支）；文档 `1-common-注释与文档.md:66`（③ 与「不判」清单）、`68`（负例复验）。
- 实测：探针 13–17（`dsh-plugins/docs/standards/x.md`、`dsh-fixture/dist/index.ts`、`dsh-fixture/lib/index.ts`、`dsh-fixture/node_modules/x/index.ts`、`dsh-fixture/.git/index.ts`）各 0 条；RED 阶段后四例各 1 条（第 13 例 RED 时同样 1 条）。原 12 例全绿不回归。

### 验收读数表

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config`（三处锚点基线） | 0 | 通过、零条目 |
| `node scripts/check-repo.mjs docs config faces barrel` | 0 | 通过（4 段 / 9 包） |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一 1 处：`packages/dsh-figma-mcp/src/shared/config.ts` `R-1-CM-RT-14`（基线） |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条条款 / 31 条规则（未增删） |
| `npx oxfmt --check scripts` | 0 | 21 文件 |
| `pnpm lint` | 0 | 0 warning / 0 error |
| 探针 `a18-anchor.mjs` | 0 | 0 / 21 |
| 探针 `a15-doc-path.mjs` | 0 | 0 / 17 |
| 探针 `a10-compose` / `a5-cross-fn` / `a5-cache-gap` | 0 / 0 / 0 | 0/6、0/14、4/4 |

### 边界核对

- 改动面：9 文件（`scripts/check-repo.mjs`、两份 standards、`docs/门禁规范.md`、spec 的 requirements / design / tasks、两个探针）；无 `packages/**`、无任务编号与条款编号增删、条款标题未动（条款数仍 143）。
- 临时注入仅在 `packages/dsh-cost-panel/src/**` 两处，逐次 `git checkout --` 还原；末次 `git status --porcelain packages/` 空。
- 无新旧并存：五处表述逐句核对；`design.md` 仅保留「2026-12-07 偏差」注记（规定允许的追溯括注）。

### 与评审点名的差异说明

- **「存量 10 处」更正**：回执原文称 10 处 `configProviders ?? []` 全放行；实测文本 12 处（`packages/**/src`），落入 A′ 锚点面（接收者为字面名 `config` / `cfg`）的只有 3 处（`route-domain.ts:246`、`state.ts:323`、`balance-scheduler.ts:755`），其余为 `getConfig()` / `deps.getConfig()` 接收者、注释与 schema 文件。结论（三处零条目）不变。
- **design 三分法不止 `:751`**：实况 `615`（「三类条目」+ 第 3 条）、`744`（「三类条目一一对应」）、`746-751`（表行）、`763`（错误分类）同源；按「不留新旧并存」一并收口，不止点名处。
- **探针 21 例而非 19**：原 13 + 阻断 3 + 误报 4（含行末续写 1，按文档化边界锁 1 条）+ 两分 1 = 21；`a15` 17 例（原 12 + 仓名 1 + 嵌套 `dist` / `lib` / `node_modules` / `.git` 4）。
- **未落地的评审 Suggestion（不属本次任务点名）**：review-10 Suggestion 4（有默认字段容器回落的类别措辞）、review-11 Suggestion 3（探针补反引号 / 行号后缀两形态）；review-10 Suggestion 5 与本次「就地改写、不加新旧并存段」的指令冲突，按任务执行、未加 `R-1-HS-CFG-5′` 括注。
