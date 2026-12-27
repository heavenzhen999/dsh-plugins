---
STATUS: READY_FOR_REVIEW
TASK: 4
RC: 0
EVIDENCE: task-back/impl-4.log
---

## 变更摘要

1. 组件 ① 出口形态（`scripts/lib/cfg-ast.mjs`）：新增 `memberChain()`（`:862`）/ `stringLiteralKey()`（`:879`）公共原语，`isSinkCall()`（`:843`）改由它取段名与末段名，`?.` 与 `.` 同结果。判定顺序固定：**成员链上出现 `logger` / `console` 段即算出口，不看末段名**（`console.log` / `ctx.logger.trace` / `ctx.logger.fatal` / `ctx.logger.warn` 都算）；**没有这两段的 `warn` / `error` / `info` / `debug` 一律不算**（`q?.warn` / `res.error` / `q.info` / `q.debug` 不误报）；`SINK_NAMES`（`:72`）的其余名单按原语义，`ctx.emit` 不算。
2. 组件 ② 派生绑定（同文件）：新增 `MAX_FLOW_HOPS = 3`（`:114`）；`secretEgressHits()`（`:679`）按函数体分桶收集 `直接凭据 / 中间变量 / 解构重命名 / 对象、数组字面量拼装` 的派生名，出口判定延后到收集完（仍是单次全树遍历）；`collectDerivation()`（`:754`）/ `derivationOrigin()`（`:784`）/ `registerDerived()`（`:821`）实现，跨函数不追。**超跳不静默放行**：链在 `MAX_FLOW_HOPS` 处断开时，`overflowOrigin()`（`:810`）把断点下游的绑定名记为 `unresolved` 派生名，该名落到出口时报「凭据字段 … 出境判定无法执行（派生链超过 3 跳）」。
3. 消息透传：`scripts/check-repo.mjs`（`:1445`）对 `secretEgressHits()` 的命中优先用 `hit.message`，无则沿用既有的「进入日志 / 错误信封 / 落盘出口」文案。
4. 文档回填：`docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-6` 判定方式行就地改写两处措辞——出口形态改为「成员链含 `logger` / `console` 段即出口，不看末段名」，派生绑定把「按声明顺序」改为「同一函数体内先收齐派生名再判出口，声明晚于出口同样计入，不判控制流可达性」；负例复验行更新为 2026-12-07 读数。`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行承载列同步补「`logger` / `console` 段即出口」与「超跳且派生名落到出口时报判定无法执行」。`.kiro/specs/20261206-gate-parity/design.md`（`:484`）的风险 bullet 同步改为「派生名一次性收齐后再判出口，声明晚于出口同样命中，判定面不等同于语句顺序的可见性」，保留「不声称覆盖控制流可达性、跨函数与跨文件不追」的边界；`design.md:461` 补「超跳且派生名最终落到出口时」口径，条款判定方式行与 `docs/门禁规范.md` 的 CFG-6 承载描述同步这句（超跳但未落到出口不报）。
5. 验证：`pnpm check:repo config` 现状零命中 RC=0；`pnpm check:repo` 全量 RC=1，唯一红点为既有基线 `R-1-CM-RT-14`；`pnpm check:standards` / `pnpm lint` / `pnpm fmt:check` 均 RC=0。

## 整改复核（评审两轮 REJECTED）

| 评审项 | 处置 | 复核读数 |
|---|---|---|
| Critical：出口判定范围被收窄 | `isSinkCall()` 恢复「链上含 `logger` / `console` 段即出口」的 OR 分支，`SINK_NAMES` 降为附加命中 | `console.log(cfg.apiKey)` / `ctx.logger.trace(cfg.apiKey)` / `ctx.logger.fatal(cfg.apiKey)` 各 1 条（负例文件第 13 / 14 / 15 行）；`ctx.emit(cfg.apiKey)` 0 条（第 16 行） |
| Important：超跳静默停止追踪 | 采方案 ①：`overflowOrigin()` 记 `unresolved` 派生名，落出口报「判定无法执行（派生链超过 3 跳）」 | hop4 → 1 条（负例文件第 26 行）；hop4 但名字未到出口 → 0 条（不误报） |
| Suggestion：「按声明顺序」与实测不符 | 判定方式行就地改写为实际行为；不追加段落 | 声明晚于出口的探针仍命中 1 条 → 措辞改为「先收齐派生名再判出口，声明晚于出口同样计入」 |
| 复评第 2 轮：四个日志名成了无段约束的全局出海口 | `isSinkCall()` 加名单守卫：链上有 `logger` / `console` 段 → 出口；没有这两段时 `warn` / `error` / `info` / `debug` 一律不算 | 9 例：`console.log` / `ctx.logger.trace` / `ctx.logger.fatal` / `ctx.logger.warn` 各 1 条；`q?.warn` / `res.error` / `q.info` / `q.debug` / `ctx.emit` 各 0 条（负例文件第 15–18 行 4 条，第 19–23 行 0 条） |
| 复评第 2 轮：超跳口径补「落到出口时」 | `design.md:461`、条款判定方式行、`docs/门禁规范.md` 承载描述同步 | hop4 落到出口 → 1 条「判定无法执行」；hop4 未到出口 → 0 条 |

## 证据明细

**RED → GREEN 序列**（原始输出见 `task-back/impl-4.log`；第 9 节为整改复核读数）

| 阶段 | 改动 | 命令 | RC | 关键读数 |
|---|---|---|---|---|
| 基线 | 无 | `pnpm check:repo config` | 0 | 0 条 |
| RED（首轮） | 负例① 落 `packages/dsh-cost-panel/src/behaviors/__impl4-neg.ts` | `pnpm check:repo config` | 0 | 0 条（实现前不命中） |
| 出口形态 | 组件 ① | `pnpm check:repo config` | 1 | 首轮 2 条（第 9 / 11 行）；整改后负例文件第 13 / 14 / 15 行各 1 条，第 16 行 `ctx.emit` 0 条 |
| 派生绑定 | 组件 ② | `pnpm check:repo config` | 1 | 负例文件第 18 / 20 / 21 行各 1 条（中间变量 / 解构重命名 / 字面量拼装） |
| 超跳 | 组件 ② 整改 | `pnpm check:repo config` | 1 | 负例文件第 26 行 1 条「判定无法执行（派生链超过 3 跳）」 |
| 还原 | 删临时文件 | `pnpm check:repo config` | 0 | 0 条 |

**跳数与边界探针**（`node` 直调 `secretEgressHits`，2026-12-07 复跑）

| 形态 | 条数 | 说明 |
|---|---|---|
| direct `ctx.logger?.warn(cfg.apiKey)` | 1 | 可选链出口 |
| hop1 / hop2 / hop3 | 1 / 1 / 1 | 中间变量链 1–3 跳 |
| hop4 | 1 | 超跳，`secret-egress-unresolved`「判定无法执行」 |
| hop4 但名字未到出口 | 0 | 只在实际落出口时报，不误报 |
| `console.log` / `ctx.logger.trace` / `ctx.logger.fatal` / `ctx.logger.warn` | 1 / 1 / 1 / 1 | 链上含 `logger` / `console` 段即出口，方法名不限 |
| `q?.warn` / `res.error` / `q.info` / `q.debug` | 0 / 0 / 0 / 0 | 无 `logger` / `console` 段时四个日志名一律不算 |
| `ctx.emit(cfg.apiKey)` | 0 | 非日志/落盘成员 |
| 字符串正文提到字段名 | 0 | 字面量正文不是标识符节点 |
| 跨函数（`const k=…; const log=()=>ctx.logger?.warn(k)`） | 0 | 跨函数不追 |
| 声明晚于出口 | 1 | 派生名先收齐再判出口 |

**全量门禁**：`pnpm check:repo` RC=1，唯一红 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出`；`git stash` 掉本任务改动后同一红点仍在（`task-back/impl-4.log` 第 7 节），故零新增红。`pnpm check:standards` RC=0（19 族 / 143 条 / 31 规则），`pnpm lint` RC=0，`pnpm fmt:check` RC=0（719 文件）。

**需求落点**：4.1 / 4.2 由 `collectDerivation()` 三条路径承接（`:754-781`）；4.3 由 `isSinkCall()` + `memberChain()` 承接（`:843-882`）；4.4 由出口实参「既无凭据标识符、也无派生名即不报」承接（`:721-737`）；4.5 由既有 masked 投影放行口径不变承接（仓内真实落盘口 `balance-cache.ts:206` / `route-face.ts:182` 零命中）。

**改动文件**：`scripts/lib/cfg-ast.mjs`、`scripts/check-repo.mjs`（CFG-6 文案透传一处）、`docs/standards/1-host-配置与设置.md`（CFG-6 两行）、`docs/门禁规范.md`（§1 一行）、`.kiro/specs/20261206-gate-parity/design.md`（CFG-6 风险段一行）。

**CONCERNS**：`docs/todo/20261026-规范落地差距.md` §13.2 仍把「`R-1-HS-CFG-6` 的间接出境面」列为未闭合（该文件是上一份 spec 的收口账，按任务 14 收口，未动）。

## 复评第 3 轮整改（仅文档面，实现与读数未动）

| 项 | 落点 | 改动 |
|---|---|---|
| Important：判定方式行缺守卫半句 | `docs/standards/1-host-配置与设置.md:70` | 出口形态一句就地改写为与实现同序的 ①②③：① 链上出现 `logger` / `console` 段即出口、方法名不限；② 无这两段时 `warn` / `error` / `info` / `debug` 四名单独出现一律不算（`res.error(…)` 不误报，`ctx.emit(…)` 不算）；③ 其余 `SINK_NAMES` 项按原语义 |
| Important：门禁规范同向补半句 | `docs/门禁规范.md:23` | `R-1-HS-CFG-` 行括号内补「出现 `logger` / `console` 段即出口、方法名不限，没有这两段时 `warn` / `error` / `info` / `debug` 四名不算」 |
| Suggestion：design 字面残留 ① | `design.md:424` | 删「末段名必须在 `SINK_NAMES` 内，链上必须出现 `logger` 或 `console` 段」，改为按实现的判定顺序 ①②③（并注明 `console.log` 的末段 `log` 不在名单内也算） |
| Suggestion：design 字面残留 ② | `design.md:461` | 「按语句顺序展开一遍」→「收齐一遍（单遍遍历、判定在收齐后统一做）」，不再暗示可见性顺序 |

**复跑读数**（与第 3 轮一致，实现未动）：`console.log` / `ctx.logger.trace` / `ctx.logger.fatal` / `ctx.logger.warn` 各 1 条；`q?.warn` / `res.error` / `q.info` / `q.debug` / `ctx.emit` 各 0 条；hop4 落到出口 1 条、未到出口 0 条。`node scripts/check-repo.mjs config` RC=0；`pnpm check:standards` RC=0；`pnpm fmt:check` RC=0。

STATUS: READY_FOR_REVIEW
