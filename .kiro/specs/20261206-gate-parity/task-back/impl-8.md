---
STATUS: READY_FOR_REVIEW
TASK: 8
RC: 0
EVIDENCE: task-back/impl-8.log
---

## 变更摘要

第 3 轮（范围补齐）：把「缓存」与「以闭包返回」从登记改为**实判**，命中面由一支扩为三支。

1. `parameterHandoff()` 在形参映射进被调函数体后分三支判：`isCaptured()`（注册长期监听）→ `cachesParameter()`（缓存）→ `returnsClosureOf()`（以闭包返回），命中带 `form`，`kind` 仍是 `call-parameter`、`target` 仍是函数名。
2. 缓存支：形参或其别名被写入**同文件模块层的绑定或对象字段**（`cached = held`、`box.snap = held`、`box.snap = { held }`），且该容器其后在长寿命闭包里被读。
3. 返回闭包支：形参或其别名被 `return` 的闭包读取（`return () => held.x`、`const get = () => held.x; return get`）。
4. `check-repo.mjs` 的 `snapshotMessage()` 按 `form` 出三种消息：被长期持有 / 被缓存持有 / 以闭包返回。
5. 探针 `a5-cross-fn.mjs` 十三例（五命中、八不报，含三条反向对照与 effect 体 0 命中）；`a5-cache-gap.mjs` 期望改为只固定不判面四类。
6. 条款 `判定方式` 命中面改写为三支、不判面收为三项；`todo` 的 A5-1 原条目保留并追加结论；`cfg-ast.mjs` 注释与 JSDoc 同步。
7. 批准后 Minor 收口：`moduleContainerOfWrite()` 认全对象 / 数组字面量写入面（`cached = { snap: p }`、`cached = { p }`、`cached = [p]`），条款 `负例复验` 改成例①–例④ 四例标识并写明两组各自可独立照跑。

验收全 RC=0；现网仍零命中（全仓唯一 `readConfigValues(` 调用点是惰性 getter）。

## 证据明细

### 一、命中面三支的判定条件

| 支 | 判定条件 | `form` |
| --- | --- | --- |
| 注册长期监听 | 形参被常驻闭包捕获（`setInterval` 等注册、`ctx.effect` 的第二实参 disposer） | `listener` |
| 缓存 | 形参或其别名（`const b = held` 链）被写入同文件模块层的绑定或对象字段——`cached = p`、`box.snap = p`、`cached = { p }`、`cached = { snap: p }`、`cached = [p]`（字面量可多层嵌套），且该容器其后在长寿命闭包里被读 | `cache` |
| 以闭包返回 | 形参或其别名被被调函数体这一层的 `return` 的闭包读取 | `closure` |

- 「模块层」用既有 `containerOf()` 判（`module`）；对象字段取赋值左侧的根标识符（`box.snap = …` 看 `box`）。
- 写入面上溯按「引用 → 它的值槽 → 容器」逐层走：直赋、对象字段、对象 / 数组字面量（含 `PropertyAssignment` 与 `ShorthandPropertyAssignment`）。上溯到字面量后若不在赋值右侧（如 `fn({ snap: p })`、`const local = { snap: p }`）即止步，实测这两形态零命中（`impl-8.log` §11.1）。
- 「其后在长寿命闭包里被读」复用 `escapesToDeferred()`：只写不读、或写后只在被调函数体内当次读，都不算。
- 返回闭包只看本层 `return`（遍历时跳过内层 `FunctionLike`），支持先绑名再返回。
- 两支都只在**单跳映射之后**判（`MAX_CALL_HOPS = 1` 不变），跨文件与两跳以上仍不追。

### 二、消息按形态分支

`snapshotMessage()` 用 `CALL_PARAMETER_FORMS` 映射后缀：`cache` → 被缓存持有，`closure` → 以闭包返回，缺 `form` → 被长期持有。三种消息与条款 `负例复验` 的措辞一致。

### 三、探针十四例（`impl-8.log` §9.3、§11.2）

| 例 | 断言 | 实得 |
| --- | --- | --- |
| 1 参数映射单跳 | `call-parameter` / `register` / `listener` | 同 |
| 2 disposer 闭包读快照 | 1 条 `captured` | 同 |
| 3 effect 体读快照 | 0 | 0 |
| 4 当次消费 | 0 | 0 |
| 5 跨文件被调函数 | 0 | 0 |
| 6 两跳参数映射 | 0 | 0 |
| 7 缓存：模块层变量 | `cache` / `register` | 同 |
| 8 缓存：简写进对象字段 | `cache` / `register` | 同 |
| 9 返回闭包：直接 | `closure` / `makeReader` | 同 |
| 10 返回闭包：先绑名 | `closure` / `makeReader` | 同 |
| 11 缓存：字面量属性写入模块层绑定 | `cache` / `register` | 同 |
| 12 反向：只当次消费 | 0 | 0 |
| 13 反向：返回闭包不读形参 | 0 | 0 |
| 14 反向：缓存但只在体内当次读 | 0 | 0 |

### 四、三条反向对照读数（`impl-8.log` §9.2 逐行）

- 被调函数只当次消费 → 零命中。
- 返回闭包但不读形参（`return () => 1`）→ 零命中。
- 缓存但容器只在被调函数体内当次读（`cached = held; void cached.x`）→ 零命中。
- `ctx.effect` 的 effect 体仍 0 命中（上一轮裁决不变，例 3）。

### 五、条款 / 注释 / todo 同步

- 条款 `判定方式`：命中面写「快照先绑定成局部名、再作为实参交给同文件可解析的函数（含别名链）后，其形参在被调函数体内被留下时按单跳报」，三种留下形态并列；不判面只剩三项——effect 体（当次消费）、内联实参（先绑定再传才判）、跨文件与两跳以上（解析不出时语句级止步）。
- `负例复验`：两例照旧（参数读法、disposer 位置），末尾附注「另附缓存与返回闭包两例，见 `task-back/probes/a5-cross-fn.mjs` 第 7–10 例」。
- `cfg-ast.mjs`：`snapshotHits()` JSDoc 写三支与三项不判面；`parameterHandoff()` JSDoc 补「留下的形态分三支判」；`REGISTRAR_NAMES` / `isCaptured()` 的 effect 口径不变。
- `docs/todo/20261202-规则编号与作废清理判据缺口.md` 的 A5-1：原条目保留，末列追加「结论（2026-12-07）」——两支已补判、探针第 7–10 例各 1 命中、探针期望同步改，此后无待办动作。

### 六、验收读数（末次改动之后）

| 命令 | RC |
| --- | --- |
| `node .kiro/specs/20261206-gate-parity/task-back/probes/a5-cross-fn.mjs` | 0（14/14） |
| `node .kiro/specs/20261206-gate-parity/task-back/probes/a5-cache-gap.mjs` | 0（4/4 零命中） |
| `node scripts/check-repo.mjs config` | 0 |
| `pnpm check:repo config` | 0 |
| `node scripts/check-standards.mjs` | 0（19 族 / 143 条 / 31 条登记） |
| `npx oxfmt --check scripts` | 0 |
| `pnpm lint` | 0 |

### 七、端到端注入复验（`impl-8.log` §10）

临时改坏 `packages/dsh-cost-panel/src/index.ts` 各跑一次，逐次 `git checkout --` 还原，`git status --porcelain packages/` 空输出确认无残留：

| 例 | 注入 | 段层消息（RC=1） |
| --- | --- | --- |
| 缓存 | 模块层 `let cacheProbeHolder` + `holdConfigProbe(values) { cacheProbeHolder = values }` + `setInterval` 读该容器；`apply` 内 `const cacheProbeValues = readConfigValues(cfg)` + `holdConfigProbe(cacheProbeValues)` | `packages/dsh-cost-panel/src/index.ts:171: R-1-HS-CFG-3:` 后接「readConfigValues() 的快照经参数交给 holdConfigProbe 后被缓存持有（现值应逐次现取）」 |
| 返回闭包 | 模块层 `keepConfigProbe(values) { return () => values.refreshMs }`；`apply` 内 `const keepProbeValues = readConfigValues(cfg)` + `const keepProbeGet = keepConfigProbe(keepProbeValues)` + `keepProbeGet()` | 同上格式，第 167 行「快照经参数交给 keepConfigProbe 后以闭包返回」 |

两例还原后 `node scripts/check-repo.mjs config` 与 `pnpm check:repo config` 均 RC=0，`packages/` 零改动。
