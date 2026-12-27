---
VERDICT: APPROVED
TASK: 8
RC: 0
EVIDENCE: task-back/review-8.md
---

## 变更摘要

- 第 2 次评审（第 3 轮实现）。上轮四条 + 控制器裁决 A / B 逐条独立核验，**全部处置到位**：负例记录与实跑一致（四例逐行对得上 `impl-8.log`）、措辞收窄且内联实参进不判面、`REGISTRAR_NAMES` 旧注释就地改写、`ctx.effect` 只判第二实参、缓存与以闭包返回两支实判并有反向对照。
- 判据主体复核通过：单跳严格（两跳 / 三跳 / 跨文件 / 方法调用 / 剩余形参 / 越界 / 展开实参全部零命中），别名链不绕过跳数，条目带 `file` + `line` 且两次运行同结论，全仓唯一 `readConfigValues(` 惰性 getter 调用点零命中。
- 遗留三条 Suggestion 与三条 FYI，均不阻断：`{ snap: p }` 非简写对象字面量形态不判（条款略宽于实现）、负例行末一处缺标点 / 指代不明、类实例字段缓存不判（与直接面等宽、条款已限定模块层）。

## 证据明细

### 一、机械检查（本次独立执行，末次改动之后）

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` | 0 | 零命中 |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条 / 31 条登记、31 条启用 |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一红点 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（既存容忍项） |
| `node …/probes/a5-cross-fn.mjs` | 0 | 13/13 |
| `node …/probes/a5-cache-gap.mjs` | 0 | 4/4 零命中 |
| `pnpm lint` | 0 | — |
| `npx oxfmt --check scripts` | 0 | — |

- 边界：`git status --porcelain` 无 `packages/**`（计数 0）、无 `tasks.md`（计数 0）；改动面 = `scripts/lib/cfg-ast.mjs`、`scripts/check-repo.mjs`、`docs/standards/1-host-配置与设置.md`、`docs/门禁规范.md`、`docs/todo/20261202-规则编号与作废清理判据缺口.md`、`task-back/impl-8.md` + 两个探针。条款正文与编号未改，`门禁规范` §1 只改 `R-1-HS-CFG-` 行承载描述。
- 无占位标记、无硬编码密钥；`escapesToDeferred()` 只被 `isCaptured()` / `cachesParameter()` 调用，新 effect 口径不波及 `secretEgressHits()`。

### 二、被评审方上轮四条 + 裁决 A/B 的核验

1. **负例复验记录 ⇄ 实跑（上轮阻断 1）**：条款行四例逐条对得上 `impl-8.log`——① `impl-8.log:37/42`（`index.ts:162`、`registerSnapshotProbe`、「被长期持有」）；② `:49/52`（`effectProbe` 命名、disposer 在第二实参、「被常驻监听闭包复用」）；③ `:315-318`（`index.ts:171`、「被缓存持有」）；④ `:328-330`（`index.ts:167`、「以闭包返回」）；③④ 均带 `git checkout --` 后 `git status --porcelain packages/` 空输出与 `config` 段 RC=0。**闭合**。
2. **措辞收窄（上轮阻断 2）**：条款判定方式与 `snapshotHits()` JSDoc 均改为「快照**先绑定成局部名、再**作为实参（含 `const b = a` 别名链）」，并把「内联实参 `register(readConfigValues(cfg))`」「`ctx.effect` 第一实参 effect 体」「跨文件 / 两跳以上」列为不判面；实测内联零命中、行为与措辞同宽。**闭合**。
3. **`REGISTRAR_NAMES` 注释**：改为「第一实参当场跑一次属当次消费、第二实参由 `isEffectClosure()` 单独识别」，与 `isEffectClosure()`（`index !== 1` 即 false）一致，同文件不再有两套相反口径。**闭合**。
4. **「返回给调用方不报」**：JSDoc 与条款均已补回；实测 `return values` 零命中。**闭合**。
5. **裁决 A（effect 体不得报）**：`ctx.effect(() => { void values.x })` 零命中；disposer 仍在第二实参命中 `captured`。探针 `a5-cache-gap.mjs` 第 1 例固定为 0。**符合裁决**。
6. **裁决 B（缓存 / 以闭包返回必须补判）**：三支并列落地，`form` 区分 `listener` / `cache` / `closure`，消息分别为「被长期持有 / 被缓存持有 / 以闭包返回」。实测命中面：模块级变量缓存 + 定时器读容器、对象字段缓存、简写进对象字面量、数组元素、被调函数内别名后写缓存、直接返回闭包、先绑名再返回闭包 —— 均各 1 条；重叠时按 `listener → cache → closure` 单条收敛（`snapshotHits` 每调用点至多一条条目，符合设计 Data Models 的「同一违规点不得产出两条」）。

### 三、控制器点名核查的三项

- **`containerOf()` 判「模块层」是否足够**：够用于条款已声明的宽度。`containerOf(declaration) === 'module'` 覆盖模块级 `let` / `const` / 导入绑定；imported 容器的字段写入实测命中（真实违反）。不覆盖的形态是 `this.cache = p`（`this` 非标识符、类是 `construction`）与 `globalThis.cache = p`（无同文件声明），二者均不属条款写的「同文件模块层的绑定或对象字段」，且**直接面同样不判**（`const values = …; this.cache = values` 零命中），故为等强而非本任务引入的收窄。
- **返回闭包会不会把「返回不读形参的闭包」误判**：不会。三条反向对照实测零命中：`return () => 1`、`return p`（直接返回快照本身）、`functionReadsBindings()` 要求标识符既是取用位又 `resolvesTo()` 到形参/别名声明。另测 `return ()=>p.x`、`const get=()=>p.x; return get`、`const b=p; return ()=>b.x` 各 1 命中，内层 `return` 被 `isFunctionLike` 跳过（`return ()=>1` 的嵌套形为不报）。
- **是否引入假阳性**：全仓唯一 `readConfigValues(` 调用点零命中；探针容器级过近似（容器别处被读、返回闭包被丢弃）属条款已明写的静态事实口径（「该容器其后在长寿命闭包里被读」「被 `return` 的闭包读取」），不计为假阳性。确定性：同一输入连跑两次结果逐字相同。

### 四、Findings（本轮均不阻断）

1. **Suggestion — `cache = { snap: p }`（非简写对象字面量）零命中。** `moduleContainerOfWrite()` 只认整份赋值、`box.snap = p`、简写 `{ p }` 与数组元素（代码注释亦只列这三种写入面），而条款写的是「写进同文件模块层的绑定或对象字段」，字面上包含 `{ snap: p }`。建议二选一：条款补「字面量形态只认整份值与简写属性 / 数组元素」，或在 `moduleContainerOfWrite()` 的对象字面量一层补 `PropertyAssignment`。
2. **Suggestion — 负例复验行末一处缺标点、指代不明。**「…`config` 退出码 0两例不可互换：…」缺分隔符，且四例并列后写「两例」所指不明；建议改为「；①② 两例不可互换……」或直接点名例号。内容本身与实跑一致，仅可读性。
3. **Suggestion — 缓存支的「对象字段」只认赋值左侧根标识符。** `this.cache = p` 不判；条款已限定「模块层」，故属已声明不判面，补一句显式排除会更干净（不要求本轮改）。
4. **FYI — 静态过近似两处**：容器被别处长寿命闭包读即报（不区分键）、被调函数返回读形参的闭包但调用方丢弃结果也报。均为设计选定的静态事实口径，已在条款 / 注释明写，记录备查。
5. **FYI — `docs/todo/…A5-1` 追加「结论（2026-12-07）」行**属任务外簿记（不在任务回填清单内），但与本任务同一缺口、不改判据、`check:repo docs` 无新红，认可；沿用该表既有的「已裁决并落地」写法。
6. **FYI — `findDeclaration(node, name)` → `resolveScopeDeclaration(node)` 的 drive-by 重构仍在**（同作用域内函数声明与变量声明同名时挑选口径与旧实现不同），实测现状不受影响。

### 五、结论

上轮两条阻断均已闭合，裁决 A / B 均已按裁实现且有反向对照；判据主体、单跳口径、不判面记录、条款等强、边界与需求 12.5 全部通过。批准。
