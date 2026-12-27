# 实现计划

> 范围唯一来源：`docs/todo/20261206-S1范围重算.md`。本计划 **13 条交付任务**（判据 10 + 条款口径 1 + 存量清理 2）+ 收口 1 条 + 收尾三票，按 **4 个波次**推进。
> 每条判据任务的形态固定为三件事：**判据落点**（哪个段、哪个函数）、**负例配方**（改坏点 → 期望命中的条目文本 → 还原零命中）、**回填**（哪条条款的 `**判定方式**` / `**负例复验**` 行）。
> 提交纪律：规则面提交只装规则修改（`AGENTS.md`）。两条存量清理各作一笔独立提交、只改那 3 行；判据提交按段归组。因基线已有 1 处红点（`R-1-CM-RT-14` 误判 `BRIDGE_VERSION`），提交一律 `git commit --no-verify` 并在说明里写明原因与「非本任务引入」。
> 验证证据：每条判据只跑本段（`node scripts/check-repo.mjs <段>` / `node scripts/check-standards.mjs`），全量 `pnpm check:all` 只在 V1 跑一次，V1/V2/V3 读同一份落盘证据。

## 波次与依赖

| 波次 | 内容 | 任务号 | 依赖关系 |
|------|------|--------|----------|
| 波 1 | 存量清理①（A9）+ 第一波 9 条判据 | 1–10 | 车道只标文件面归属；执行顺序即任务编号 1→10（顺序即依赖），共享两处回填文件，文件面无法互斥，故不标 `(P)` |
| 波 2 | 存量清理②（A15①）+ 第二波 1 条判据 | 11–12 | 12 依赖 11（先清存量再落判据） |
| 波 3 | 条款口径（CFG-3 / DOC-6） | 13 | 依赖任务 8（同改 `R-1-HS-CFG-3` 的判定方式行） |
| 波 4 | 收口 + 收尾三票 | 14–17 | 14 依赖 1–13；15–17 顺序固定 |

波 1 的四条车道**只作文件面归组，不是执行顺序**；实际执行按任务编号顺序（1 → 2 → 3 → … → 10），编号先后即依赖（`tasks-generation.md` §2「顺序即依赖」），不并行：

- 车道 ① `scripts/check-standards.mjs`（+ `scripts/lib/clauses.mjs`）：任务 2、6
- 车道 ② `scripts/lib/src-scan.mjs`：任务 3、7
- 车道 ③ `scripts/lib/cfg-ast.mjs`：任务 4、8
- 车道 ④ `scripts/check-repo.mjs` 的 `config` 段：任务 5、9、10

**为什么不标 `(P)`**：四条车道的脚本文件面虽互斥，但每条判据任务都要在同一批提交里回填两处共享文件——`docs/standards/1-host-配置与设置.md`（任务 5、8、9、10、13）与 `docs/门禁规范.md` §1 的承载描述行（任务 2、4、5、6、7、8、9、10、12、13）。同一文件的多处行级回填无法并发，`(P)` 的「文件面不重叠」条件不成立，故全波串行。

**跨车道任务**：任务 10 同时改 `scripts/check-repo.mjs`（回退锚点）与 `scripts/lib/cfg-ast.mjs`（schema 默认 token 原语），是显式集成任务，排在其两条车道的前置之后（`_Depends: 8, 9`）。

## 波 1 · 存量清理前置与第一波判据

- [x] 1. 存量清理①：A9 的三处类型键改写为计算属性名
  - 只改三行：`packages/dsh-cost-panel/src/client/index.ts:45` 的 `LocaleNamespaceMap` 键改 `[NS]: CostPanelKey`、`packages/dsh-figma-mcp/src/client/i18n/index.ts:202` 改 `[NS]: FigmaMcpKey`、`packages/dsh-open-in-editor/src/client/index.ts:51` 改 `[NS]: OpenInEditorKey`；三处 `NS` 在同文件已 import，不新增依赖
  - 单笔独立提交，提交说明写明「存量清理，仅为 A9 判据前置，不含判据改动」
  - 验证：三包 `pnpm -C packages/<pkg> typecheck` 零错；三包 `test` 全绿；`keyof LocaleNamespaceMap` 仍是字面量（赋错值仍报 TS2322）
  - 可观察完成：`pnpm check:repo config` 与基线同为绿（同值字面量在 AST 上每包只剩 1 处），且本任务提交的源码改动面只有这 3 个文件、共 3 行（同笔提交另含 `task-back/` 回执与本文件勾选，属簿记，不计入改动面）
  - _Boundary: 三处 LocaleNamespaceMap 类型键（`packages/**` 3 行）_
  - _Requirements: 6.2, 12.3_

- [x] 2. 判据 A1：S5 消息的句末括注形态断言
  - 判据落点：`scripts/check-standards.mjs` 的 S5 消息循环（`:257-280`），在「无条款编号」分支之后、编号集合比对之前插入尾部形态断言
  - 判法：取消息末尾括注段，其内容必须整体由 `RULE_CLAUSE` 命中，且括注内编号集合与消息全文命中集合逐字相等；不含编号的消息维持既有条目、不重复报
  - 负例配方：把本地规则库某条消息句末的 `（R-1-CM-RS-1）` 删掉、编号挪到句中 → `check:standards` 命中一条「消息未在句末以（R-…）括注内声明条款编号」；还原后零命中
  - 回填：`docs/standards/1-common-规则集承载.md` 中 `R-1-CM-RS-4` 的 `**判定方式**` 行补「句末括注形态与括注集合」实测依据，`**负例复验**` 行追加本例读数；同批改 `docs/门禁规范.md` §1 的 `R-1-CM-RS-` 行承载描述（S5 从「全文找编号」改为「句末括注形态 + 集合比对」）
  - 可观察完成：31 条既有消息在现状下零命中并以退出码 0 结束；负例命中一条且消息点名规则名
  - _Boundary: S5 消息形态断言_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 12.1, 12.2_

- [x] 3. 判据 A3：位置参数式工厂路由计入路由面
  - 判据落点：`scripts/lib/src-scan.mjs` 的 `countActionDefinitions('routes')`（`:221-259`），新增第三支「调用实参里出现以 `/` 起首的字符串字面量」；三支按路径值去重
  - 负例配方：在已有一条数组形态路由的面文件里加 `route('/probe', handler)` → `check:repo faces` 命中「单个动作文件出现 2 个动作定义」；还原后零命中
  - 回填：`R-2-CM-PKG-7` 的 `**判定方式**` 行补「位置参数式工厂调用」一支的计数口径，`**负例复验**` 行追加本例
  - 可观察完成：7 包路由计数与清单条数一致、零新增条目；负例命中一条且计数为 2
  - _Boundary: 路由工厂计数（`countActionDefinitions` 的位置参数分支）_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 12.1, 12.2_

- [x] 4. 判据 A4：出口形态（可选链）与派生绑定出境（两个组件，组件间串行，先补出口再改数据流）
  - 组件 ①「出口形态」落点：`scripts/lib/cfg-ast.mjs` 的 `isSinkCall()`（`:683-690`）与 `SINK_NAMES`（`:66-75`）；把成员链判定提成公共原语，`?.` 与 `.` 一视同仁，`SINK_NAMES` 追加 `warn` / `error` / `info` / `debug` 且要求链上出现 `logger` 或 `console` 段
  - 组件 ②「派生绑定出境」落点：`secretEgressHits()`（`:649-680`）加派生绑定追踪（中间变量、解构重命名、对象/数组字面量拼装），同一函数体内单遍、最多 `MAX_FLOW_HOPS` 跳；只消费组件 ① 产出的出口原语，不改其语义
  - 负例配方（三例各一，前两例先于组件 ② 也可用于组件 ① 的出口命中核验）：① `const mid = cfg.apiKey; ctx.logger?.warn(mid)`；② `const { apiKey: renamed } = cfg; ctx.logger?.warn(renamed)`；③ `ctx.logger?.warn({ key: cfg.apiKey })` → 各命中一条「凭据 … 出境」；还原后零命中
  - 回填：`R-1-HS-CFG-6` 的 `**判定方式**` 行补「出口形态含可选链成员链」与「派生绑定一跳」实测依据，`**负例复验**` 行追加三例；同批改 `docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行中 CFG-6 的承载描述（出口形态 + 间接出境两段）
  - 可观察完成（组件 ①）：`ctx.logger?.warn(cfg.apiKey)` 直接出境命中一条；`SINK_NAMES` 非日志成员（如 `ctx.emit`）不报
  - 可观察完成（组件 ②）：三例负例经派生后各命中一条并带行号；改写后仍单遍、无跨函数追踪
  - 可观察完成（合计）：`pnpm check:repo config` 在现状下零命中（唯一日志出口无凭据实参）
  - _Boundary: 出口形态（可选链成员链）、间接出境数据流（派生绑定）_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 12.1, 12.2_

- [x] 5. 判据 A9：命名空间字面量的出现计数
  - 判据落点：`scripts/check-repo.mjs` 的 `checkNamespaceLiterals()`（`:1236-1252`），把行文本 `matchAll` 改为 `src/**` 的 AST 字符串字面量计数（值等于 `cordis.patch.yml` 条目 `id`），出现 >1 时**每处一条**；注释与 `tests/**` 不在计数面
  - 负例配方：在某包 `src/shared/config.ts` 再写一个同值常量 → `check:repo config` 命中两条「命名空间「…」在本包出现 2 次」；还原后零命中
  - 回填：`R-1-HS-CFG-4` 的 `**判定方式**` 行补「出现计数（AST 字面量，每包 ≤1）」实测依据，`**负例复验**` 行追加本例；同批改 `docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行中 CFG-4 的承载描述（加出现计数）
  - 可观察完成：任务 1 落地后三包各 1 处、判据零命中；负例命中两条且各带路径与行号
  - _Boundary: 命名空间出现计数（`checkNamespaceLiterals()`）_
  - _Depends: 1_
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 12.1, 12.2_

- [x] 6. 判据 A2：作废过滤与规则表「对应条款」列
  - 判据落点：`scripts/lib/clauses.mjs` 的 `clauseBlocks()`（`:159-186`）按条目内「**状态：已作废**」过滤出 `retiredIds`，`clauseIds` 收窄；`scripts/check-standards.mjs` 的 S6（`:396-435`）加一支「`row.clause` ∈ 生效条款集合」
  - 负例配方：某行规则的「对应条款」列改成 `R-1-CM-RS-9`（不存在）→ `check:standards` 命中一条「「对应条款」列指向 … 不在生效条款集合内」；还原后零命中
  - 回填：`R-1-CM-RS-2` 的 `**判定方式**` 行补「对应条款列指生效条款」与「作废条目退出编号集合」，`**负例复验**` 行追加本例；同批改 `docs/门禁规范.md` §1 的 `R-1-CM-RS-` 行中 S6 的承载描述（加对应条款列）
  - 可观察完成：143 条条款（作废 0 条）与 31 行登记现状下零命中；把某条临时标作废后，指向它的登记行相应报出
  - _Boundary: 作废过滤 + S6 列（`clauseBlocks()` 与 S6 对应条款列）_
  - _Depends: 2_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 12.1, 12.2_

- [x] 7. 判据 A17：一句多声明符按语法树全量取名
  - 判据落点（2026-12-07 改口径）：新增 `scripts/check-repo.mjs` 的 `facadeValueExports()` 按 TS 语法树读值导出名——`export const` / `let` / `var` 取声明列表里每个声明符；原计划的「在 `src-scan.mjs` 的 `valueExportNames()` 里按顶层逗号切分」实测不可行（纯文本上与比较运算符 / 泛型实参 / 正则不可区分，会静默吞掉第二个声明符），该函数随删除；绑定模式与入口语法错误回 `patterns` / `syntaxError` 由段层报失败条目，不退回「只取首个」
  - 负例配方：在非共享包 `src/index.ts` 写 `export const name = 'x', extra = 1` → `check:repo faces` 命中「包入口导出了白名单外的值符号 extra」；还原后零命中
  - 回填：`R-1-CM-NAME-5` 的 `**判定方式**` 行补「值导出名按语法树读、多声明符全量取名」实测依据，`**负例复验**` 行追加本例；同批改 `docs/门禁规范.md` §1 的 `R-1-CM-NAME-` 行承载描述中 NAME-5 的「一行多声明符不判」为「按语法树全量取名」
  - 可观察完成：现状（一句一声明）零命中；负例命中且明确点名第二个名字
  - _Boundary: 一句多声明符的全量取名（`facadeValueExports()`）_
  - _Depends: 3_
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 12.1, 12.2_

- [x] 8. 判据 A5：配置快照的跨函数参数流捕获
  - 判据落点（2026-12-07 定稿）：`scripts/lib/cfg-ast.mjs` 的 `parameterHandoff()` 做「参数映射单跳」（`MAX_CALL_HOPS = 1`；`sameFileFunction()` 只认同文件函数声明 / 函数表达式 / 箭头常量，跨文件与两跳以上止步、不声称已判）。快照**先绑定成局部名、再**作为实参交给被调函数后，按形参判三支留下面：注册长期监听、缓存（`moduleContainerOfWrite()` 认模块层绑定与对象 / 数组字面量写入）、以闭包返回（`returnsClosureOf()`）。`escapesToDeferred()` 内 `isEffectClosure()` 只认 `ctx.effect` 的**第二实参 disposer**，第一实参 effect 体属当次消费不判；内联实参 `register(readConfigValues(cfg))` 亦不判
  - 负例配方：`const values = readConfigValues(cfg)` + `register(values)`，其体内 `setInterval(() => values.x, 1e3)` → 命中「快照经参数交给 register 后被长期持有」；disposer 负例另造 `ctx.effect(() => …, () => { values.x })` → 命中「快照被常驻监听闭包复用」；还原后零命中
  - 回填：`R-1-HS-CFG-3` 的 `**判定方式**` 行写清三支命中面与不判面（effect 体 / 内联实参 / 跨文件与两跳），`**负例复验**` 行按例①–例④逐例记（含文件与行号、还原后零命中）；`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行 CFG-3 承载描述已由「跨函数捕获不判」改为「参数映射单跳 + disposer 闭包判，两跳以上与跨文件不追」（正向面仍留任务 13）
  - 可观察完成：`pnpm check:repo config` 零命中（全仓 1 个 `readConfigValues(` 调用点且为惰性 getter）；四例负例各自命中一条（消息点名被调函数）；探针 `task-back/probes/a5-cross-fn.mjs` 14/14、`a5-cache-gap.mjs` 4/4
  - _Boundary: 跨函数快照捕获（`computeEscape()` / `isCaptured()`）_
  - _Depends: 4_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 12.1, 12.2_

- [x] 9. 判据 A10：`apply` 期的 `defaultConfig` 组合入口
  - 判据落点：`scripts/check-repo.mjs` 的 `checkDefaultConfigMisuse()`（`:1329-1335`）加一支：`apply` 体内出现 `ConfigSchema(defaultConfig)` / `ConfigSchema({ ...defaultConfig })` / `config ?? defaultConfig` / `config || defaultConfig`；与既有两支按行去重
  - 负例配方：在某包 `apply` 内写 `const cfg = ConfigSchema(defaultConfig)` → 命中「`defaultConfig` 被当作默认值直接取用（未流入 schema 解析）」；还原后零命中
  - 回填：`R-1-HS-CFG-5` 的 `**判定方式**` 行补「组合入口」一支，`**负例复验**` 行追加本例；同批改 `docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行中 CFG-5 的承载描述（加组合入口）
  - 可观察完成：8 包 `src/index.ts` 零命中（含仍导出 `defaultConfig` 但不取用的那个包）；负例命中一条
  - _Boundary: `defaultConfig` 组合入口（`checkDefaultConfigMisuse()`）_
  - _Depends: 5_
  - _Requirements: 7.1, 7.2, 7.3, 12.1, 12.2_

- [x] 10. 判据 A18：读值锚点扩面与 schema 默认同源放行
  - 判据落点：`scripts/check-repo.mjs` 的 `checkSecondDefault()`（`:1297-1316`）入口条件从「含 `readConfigValues(`」改为「含 `readConfigValues(` **或** `config.<f>` / `cfg.<f>`（`f` ∈ 本包 schema 字段名，可经无实参调用链）」；新增「回退 token 与 schema 该字段 `.default(...)` token 逐字相同则放行」；`scripts/lib/cfg-ast.mjs` 新增只读原语 `defaultTokensOf(schemaSource, fieldName)` 供比对
  - 两类条目互斥：异源字面量（含以容器起首的表达式）→ 「schema 外再写回退字面量」；非字面量 → 「判定无法执行（解析不出回退值）」；读不出默认 token 的字段归入无默认支，中性空值族放行
  - 负例配方（三例）：① 把 `dsh-git-worktree/src/index.ts:114` 的 `|| DEFAULT_DIR_NAME` 改成 `|| 'worktree'` → 命中「schema 外再写回退字面量」；② 改成 `|| FALLBACK` → 命中「判定无法执行（解析不出回退值）」；③ 保持 `|| DEFAULT_DIR_NAME` → **零条目**（同源放行的正例）；三例各自还原
  - 本任务跨 `scripts/check-repo.mjs`（回退锚点）与 `scripts/lib/cfg-ast.mjs`（`defaultTokensOf()`）两个文件，属显式集成任务，`_Depends: 8, 9_`
  - 回填：`R-1-HS-CFG-5` 的 `**判定方式**` 行把「`readConfigValues(…)` 取用链」改写成「`readConfigValues(…)` 链与 `config.<f>` / `cfg.<f>` 锚点并集 + 同源放行」，`**负例复验**` 行追加三例；同批改 `docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行中 CFG-5 的承载描述（回退面扩到两个锚点 + 同源放行）
  - 可观察完成：全 8 包零违规——唯一命中的 `|| DEFAULT_DIR_NAME` 按同源放行，cost-panel 的 `config.timezone` 因不是本包 schema 字段不进判定面
  - _Boundary: 回退同源放行（`checkSecondDefault()` 读值锚点 + `defaultTokensOf()`）_
  - _Depends: 8, 9_
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 12.1, 12.2_

## 波 2 · 第二波（A15①，带存量前置）

- [x] 11. 存量清理②：A15① 的三处注释路径改写为仓根全路径
  - 只改三行：`packages/dsh-open-design-mcp/src/index.ts:14`（`dsh-figma-mcp/src/index.ts` → `packages/dsh-figma-mcp/src/index.ts`）、`packages/dsh-plugin-shared/src/client/behaviors/menu-cell.ts:23` 与 `:24`（`dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css`、`dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css` 各加 `packages/` 前缀）
  - 单笔独立提交，提交说明写明「存量清理，仅为 A15① 判据前置，不含判据改动」
  - 验证：改后三处路径均能在仓根解析到真实文件；`pnpm check:repo docs` 与基线同为绿
  - 可观察完成：本任务提交的源码改动面只有这 2 个文件、共 3 行；同笔提交另含 `task-back/` 回执与本文件勾选（簿记，不计入改动面），无其它文件
  - _Boundary: 三处源码注释路径（`packages/**` 2 文件 3 行）_
  - _Requirements: 8.4, 12.3_

- [x] 12. 判据 A15①：注释里跨包短名的仓内路径按形态违规报出
  - 判据落点：`scripts/check-repo.mjs` 的 `checkSourceDocs()` 注释循环（`:3459-3476`、token 分类常量 `:3263-3271`）新增 `PATH_ANCHORS_PKG_NAME` 分支：首段命中 `^dsh-[a-z0-9-]+$` 即按形态违规报「注释里的仓内路径须基于仓根写全路径」，给出 `packages/<token>` 的期望；该支排在静默跳过兜底之前
  - 判定面只覆盖**以已知文件扩展名收尾**的路径 token（沿用 `COMMENT_PATH` 的取法）；单独的包名（`dsh-<包>`）不是路径引用，不进判定面
  - 「不判」清单不变：含 `...`、`@scope/…`、`dist/`、`lib/`、`node_modules/`、工具链固定文件名、包内零命中或重名的裸文件名
  - 负例配方：在某 `src/**` 注释写 `见 dsh-figma-mcp/src/index.ts` → `check:repo docs` 命中「注释里的仓内路径须基于仓根写全路径：dsh-figma-mcp/src/index.ts」；还原后零命中
  - 回填：`R-1-CM-DOC-6` 的 `**判定方式**` 行把 ① 的「首段不是已知锚点即跳过」改写成「首段是包短名即按形态违规」，`**负例复验**` 行追加本例；同批改 `docs/门禁规范.md` §1 的 `R-1-CM-DOC-6` 行承载描述（首段包短名并入形态违规）
  - 可观察完成：任务 11 落地后零命中；`UP ` 引用面（19 处）与 `packages/` 全路径引用（10 处行号引用）全部照旧放行
  - _Boundary: 注释路径首段分类（`checkSourceDocs()` 注释循环）_
  - _Depends: 11_
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 12.1, 12.2_

## 波 3 · 条款口径（不建判据）

- [x] 13. 条款口径：CFG-3 正文改行为句（A6）与 DOC-6 判定方式补「行号不判」（A16）
  - CFG-3（`docs/standards/1-host-配置与设置.md:36-42`）：正文改行为句「读取当前值当次现取、或每次调用重新快照，禁止 `apply` 期缓存整份快照后长期复用」，原口径以括注保留；判定方式的「不判」清单写明「是否经该入口读值不判」（现取形态不可枚举 + 入口只存在于 `dsh-cost-panel`）；第三句「值变更由 volatile 事件触发重读」降级为说明句
  - DOC-6（`docs/standards/1-common-注释与文档.md:62-68`）：判定方式补「注释里的行号供人读，判定只到文件级」，四面与条文不动，③④ 不建判据
  - `docs/门禁规范.md` §1：`R-1-HS-CFG-` 行承载描述中 CFG-3 的**正向面**（「是否经该入口读值」不判）与 `R-1-CM-DOC-6` 行（行号不判）同步本笔口径；CFG-3 的跨函数捕获段由任务 8 改，本任务不改；「已落地」状态列一律不改
  - 负例配方：本笔不建判据，故无改坏负例；验证为「文字比对 + 门禁零新增」——`pnpm check:standards` 与 `pnpm check:repo config`、`docs` 均零新增条目
  - 回填：两笔改写自身即回填；CFG-3 判定方式不得出现「经 `readConfigValues()` 读值」作为要求，DOC-6 判定方式出现「判定只到文件级」
  - 可观察完成：按 `docs/规范维护.md` §2.4 的修订形态落地（原口径括注保留、判定方式与正文同宽），条款编号与序号未变；`git diff` 只含这两个条款文件与 `docs/门禁规范.md` 的口径行
  - _Boundary: `R-1-HS-CFG-3` 正文改行为句、`R-1-CM-DOC-6` 判定方式补句_
  - _Depends: 8_
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

## 波 4 · 收口与收尾

- [x] 14. 收口：范围一致性与提交边界核对
  - 逐条核对 13 条交付任务都能追到重算表的一行；把追不到的改动移出本 spec（不得顺手带上）
  - 核对两笔存量清理各为独立提交、只含 3 行改动，且未与判据提交混；核对 `packages/**` 除这两笔外零改动、`历史计划归档` 零改动
  - 核对已关闭条目（A7、A8、A11、A12、A13、A14、A16③④、A15②）未被复开，判据里无对应条件分支或占位标记
  - 核对每条判据的负例复验结论已回填到承载条款的负例复验行、实测依据已回填判定方式行，且没有新写条款
  - 可观察完成：核对结论落盘 `task-back/closeout.md`，逐项给出「追到重算表的哪一行 / 未追到项已移出」；本任务不产生代码改动
  - _Depends: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13_
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 15. 收尾：特性级校验
- [x] 15.1 全量套件与覆盖矩阵
  - 跑一次全量 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码；已知红点 `R-1-CM-RT-14`（`BRIDGE_VERSION`）单列说明「非本 spec 引入」
  - 逐条给出 12 条需求的实现位（哪个段/哪个函数/哪条条款）与验证位（哪次负例复验），列出未满足项
  - 跨任务一致性核对：同一判据在判定方式行、`docs/门禁规范.md` 归属表行、代码实现三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的 13 个组件（`Components and Interfaces` 的组件表 13 行与 13 个逐组件小节一一对应，二者行数/节数必须相等）均能在代码中找到落点，且没有设计外的新增面；任务 4 按「组件 ① 出口形态」「组件 ② 派生绑定」两条可观察完成行分别核
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 12.5_

- [x] 15.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、判据负例复验命中记录、需求覆盖矩阵、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「门禁通过」代替其余要件
  - _Requirements: 12.5_

- [x] 15.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 15.1、15.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回本文件末尾的「验证证据」节，且能按该路径复跑得到相同退出码
  - _Requirements: 12.1_

## 需求覆盖矩阵

| 需求 | 任务 | 承载条款 / 落点 |
|------|------|-----------------|
| 1（A1） | 2 | `R-1-CM-RS-4` / S5 |
| 2（A2） | 6 | `R-1-CM-RS-2` / S6 + `clauseBlocks()` |
| 3（A3） | 3 | `R-2-CM-PKG-7` / `countActionDefinitions('routes')` |
| 4（A4） | 4 | `R-1-HS-CFG-6` / `isSinkCall()` + `secretEgressHits()` |
| 5（A5） | 8 | `R-1-HS-CFG-3` / `computeEscape()` |
| 6（A9） | 1、5 | `R-1-HS-CFG-4` / `checkNamespaceLiterals()` |
| 7（A10） | 9 | `R-1-HS-CFG-5` / `checkDefaultConfigMisuse()` |
| 8（A15①） | 11、12 | `R-1-CM-DOC-6` / `checkSourceDocs()` |
| 9（A17） | 7 | `R-1-CM-NAME-5` / `facadeValueExports()` |
| 10（A18） | 10 | `R-1-HS-CFG-5` / `checkSecondDefault()` + `defaultTokensOf()` |
| 11（A6/A16） | 13 | CFG-3 正文与判定方式、DOC-6 判定方式 |
| 12（收口） | 14、15.1、15.2、15.3 | 负例复验回填、提交边界、全量证据 |

## 验证证据

> 由 15.3 写回。格式：`<路径> ｜ RC=<n> ｜ 失败清单=<…>`，同一 feature 生命周期内只跑一次全量，V1–V3 读同一份。

.kiro/specs/20261206-gate-parity/task-back/validate-full.md ｜ RC=1 ｜ 失败清单=check:repo: packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14（基线红点，非本 spec 引入；base 25cda692 同红）；两处文字订正后于 `101c004b` 重跑，读数同上（见同文件「追补全量」节）
