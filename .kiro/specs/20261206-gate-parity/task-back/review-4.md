---
STATUS: DONE
TASK: 4
RC: 1
EVIDENCE: task-back/review-4.md
---

## 变更摘要

- VERDICT：**APPROVED**（末尾 `STATUS: PASS`）。
- 上轮三项：**Important 已解决**（判定方式行补齐四名守卫半句，语义与实现同向）；**Suggestion ① 已解决**（`design.md:424` 改为与实现同序的 ①②③，并显式说明 `console.log` 的末段 `log` 不在 `SINK_NAMES` 内也算）；**Suggestion ② 已解决**（`design.md:461` 的「按语句顺序展开一遍」改为「收齐一遍（单遍遍历、判定在收齐后统一做）」，与 `:484` 不再并存两种说法）。
- 本轮为纯文档整改：`scripts/lib/cfg-ast.mjs` 与 `scripts/check-repo.mjs` 与上轮逐行相同（`isSinkCall()` 判定顺序、`check-repo.mjs:1445` 透传均未动），改动只有三处文档 + 历史回执。
- 核验点：①判定方式行按实现同序写成 ①②③，守卫半句已补齐，`res.error` 判 0 条、`q?.warn` 判 0 条的语义未说反；②门禁规范承载描述与标准文件同向、无矛盾；③`design.md:424` 与 `console.log` 事实的冲突已消除，`:461` 与 `:484` 口径一致；④三处文档之外无「末段名必须在 `SINK_NAMES` 内」「按语句顺序展开」一类旧口径字面（仅残留于 task-back 历史回执，属追溯记录）；⑤自跑九例读数与本轮回执一致，还原后 `config` RC=0。
- 回归与门禁：`config` 段九例 RC=1（4 真出口 + 3 派生 + 1 声明晚于出口 + 1 超跳）；还原 RC=0；全量 `check:repo` RC=1 仅基线 `R-1-CM-RT-14`；`check:standards` RC=0；`oxfmt --check` 两脚本 RC=0。
- 非阻断遗留（维持前轮裁决）：`docs/todo/20261026-规范落地差距.md` 第 230 / 272 行仍把 `R-1-HS-CFG-6` 的间接出境面记为「仍判不到 / 未闭合」，与现状相反——该账归任务 14 收口，不在本任务文件面内。

## 证据明细

### 1 判定方式行与实现同序（`docs/standards/1-host-配置与设置.md:70`）

文档原文按序：「① 链上出现 `logger` / `console` 段即算出口，不看末段名（`console.log(…)` / `ctx.logger.trace(…)` 都算）；② 链上没有这两段时 `warn` / `error` / `info` / `debug` 四名单独出现一律不算出口（`res.error(…)` 不误报，`ctx.emit(…)` 不算）；③ 其余 `SINK_NAMES` 项（`writeFile` 等）按原语义判。」

对应 `isSinkCall()` 的实际顺序：`chain.segments` 含 `LOG_SINK_SEGMENTS` → `true`；否则 `LOG_METHOD_NAMES.has(name)` → `false`；否则 `SINK_NAMES` 名单 / 全文匹配。逐条同序、无说反：真出口（`console.log` / `logger.trace` / `logger.fatal` / `logger.warn`）判 1 条，非出口（`res.error` / `q?.warn` / `q.info` / `q.debug` / `ctx.emit`）判 0 条，`writeFile` / `JSON.stringify` 仍判 1 条。

### 2 门禁规范与标准同向（`docs/门禁规范.md:23`）

承载描述：「出口形态（成员链含可选链，`?.` 与 `.` 同结果；出现 `logger` / `console` 段即出口、方法名不限，没有这两段时 `warn` / `error` / `info` / `debug` 四名不算）与间接出境（同一函数体内最多 3 跳的派生绑定，超跳且派生名落到出口时报「判定无法执行」）」——与标准文件 ①②③ 及实现同向，未出现第二套判据；状态列已无「CFG-6 的间接出境不判」。

### 3 design 口径（`design.md:424` / `:461` / `:484`）

- `:424`：「不把所有 `?.warn` 都认成出口：判定顺序为——① 链上出现 `logger` / `console` 段即算出口，方法名不限（`console.log` 的末段 `log` 不在 `SINK_NAMES` 内也算）；② 没有这两段时四名单出现一律不算（`q?.warn` / `res.error` 不误报）；③ 其余 `SINK_NAMES` 项按原语义。」原「末段名必须在 `SINK_NAMES` 内」已删，与 `console.log` 事实的冲突消除。
- `:461`：「传递闭包只在**同一函数体内**收齐一遍（单遍遍历、判定在收齐后统一做，不迭代到不动点以上，最多 `MAX_FLOW_HOPS` 跳，超跳且派生名最终落到出口时按「判定无法执行」报）。」旧「按语句顺序展开一遍」已删。
- `:484`：派生名一次性收齐、声明晚于出口同样命中、不判控制流可达性、跨函数不追——与 `:461` 一致，无新旧并存。

### 4 全量旧口径字面自查

`grep -rn '按语句顺序\|末段名必须在' docs scripts .kiro/specs/20261206-gate-parity`：命中仅 `task-back/review-4.md`（前轮回执的历史引述）与 `task-back/impl-4.md`（整改表的旧文对照），**规范性文档与实现面零命中**。`design.md:484` 的「不等同于语句顺序的可见性」是本次新口径本身，不算残留。

### 5 九例回归（自跑，`node scripts/check-repo.mjs config`）

临时文件 `packages/dsh-cost-panel/src/behaviors/__review4-r4.ts`：`console.log` / `ctx.logger.trace` / `ctx.logger.fatal` / `ctx.logger?.warn` 各 1 条（第 2–5 行）；`ctx.emit` 与字面量正文 0 条（第 6、7 行）；中间变量 / 解构重命名 / 对象字面量各 1 条（第 11/13/14 行）；声明晚于出口 1 条（第 15 行）；跨函数 0 条（第 16/17 行）；hop4 1 条「凭据字段 apiKey 出境判定无法执行（派生链超过 3 跳，请把中间变量链收短）」（第 25 行）。合计 9 处、RC=1；删文件后 `config` RC=0、零命中，`git status --porcelain packages/` 空。与上一轮读数逐行相同，实现零改动可交叉证实。

### 6 门禁与规约

`node scripts/check-repo.mjs` RC=1，唯一红 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（基线，非本任务引入）；`node scripts/check-standards.mjs` RC=0（19 族 / 143 条 / 31 规则）；`npx oxfmt --check scripts/lib/cfg-ast.mjs scripts/check-repo.mjs` RC=0；三处改动文档与实现无 `TBD` / `FIXME` / `HACK` / `XXX` 新增。

### 7 边界与遗留

改动文件面：`scripts/lib/cfg-ast.mjs`、`scripts/check-repo.mjs`（1 行消息透传，既有文案逐字不变）、`docs/standards/1-host-配置与设置.md`（CFG-6 两行）、`docs/门禁规范.md`（§1 一行）、`design.md`（CFG-6 三行口径），均在 A4 边界内。遗留：`docs/todo` §13.2 的 CFG-6 未闭合行仍按旧结论登记（第 230 / 272 行），维持前轮裁决归任务 14 收口，届时补「已闭合（2026-12-06）」并登记残余边界（跨函数参数流归 CFG-3、超跳按「落到出口」口径）。

STATUS: PASS
