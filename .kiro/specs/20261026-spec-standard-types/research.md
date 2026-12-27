# 调研与设计决策：spec-standard-types

## 概要

- **功能**：`spec-standard-types`
- **调研范围**：扩展（既有十个插件包的类型写法收敛），按 `design-discovery-light` 执行，全部结论来自本 worktree 实测
- **关键发现**：
  1. 六条规则的读数与 brief 一致（314 处），但**分布远比 brief 描述集中**：`dsh-git-worktree` 占 133 处（42%），`as never` 的 160 处测试命中里 40 处只在 `voice-endpoint.spec.ts` 一个文件。
  2. 逐文件实测「删掉 `as never` 后 typecheck 会怎样」：49 个文件里 **19 个文件 / 45 处零报错**——这批断言本来就是多余的，删除即可，不需要任何新类型面。
  3. 剩余 30 个文件 / 134 处的报错可分成四个断点层：跨包值边界（`createElement` 4 文件 / 10 处）、平台工具定义面（2 文件 / 4 处）、Node HTTP 面（3 文件 / 53 处）、宿主 `Context` 与 React 面（其余）。
  4. 跨包值边界这一类**可以做到零断言**（已用 `cost-panel/src/client/components/settings/register.ts` 实改实测：`typecheck` 退出码 0），手段是「注册点闭包捕获已有具名类型 + 一个 `typeof` 类型守卫」。
  5. 默认导出的 8 处**没有任何默认导入方**（逐个 grep 确认），因此改法不是「改具名导出 + 改引用点」，而是**直接删掉那一行**。
  6. 未使用变量**不能**用下划线前缀绕过：实测 `_unusedLocal` 会触发 `dsh(no-underscore-identifier)`（`R-1-CM-NAME-7`）；但**函数参数**用 `_` 前缀不触发任何规则（同一探针实测）。这条决定了需求 4.2 与 4.3 的分野。
  7. `console.*` 的 8 处里，宿主侧 6 处都写成「`ctx.logger?.warn` 取不到就回退 `console.warn`」，而 cordis 的 `Context.logger` 是**必有成员**（`logger: LoggerService`）；客户端半区 2 处（`fork-entry-menu.ts`）所在半区**根本没有 logger 服务**（平台 client runtime 类型零 `logger` 成员）。
  8. `check-repo.mjs` **没有** `R-1-CM-TYPE-2` 断言（12 个段里无一条判 `as never`），条款文本写的判定方式（`pnpm check:repo` 无 TYPE-2 报错）与实际判定器（`pnpm lint` 的 `dsh(no-as-never)`）不一致，验收只能用 lint 读数。

## 调研日志

### F1 · 六条规则的实测读数与分布

- **背景**：brief 给的 179/101/8/16/8/2 是上一轮读数，需验证是否漂移。
- **来源**：`pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts`（本 worktree，全量），退出码 1，643 个问题。
- **发现**：六条规则合计 **314 处 / 82 个文件**，与 brief 逐项一致（未漂移）。

| 规则 | 处数 | 文件数 | 包分布 |
| --- | --- | --- | --- |
| `no-as-never` | 179 | 49 | git-worktree 25/9、session-notification 48/6、open-in-editor 40/10、figma-mcp 17/5、cost-panel 14/6、ui-plus 6/3 |
| `no-any` | 101 | 10 | git-worktree 99/8（`src/host/commands.ts` 6 处，其余在 tests）、cost-panel 1/1、figma-mcp 1/1（后两处均为 `tests/stubs/dsh-scope.ts`） |
| `no-default-export` | 8 | 8 | 七个包各 1 |
| `no-unused-vars` | 16 | 11 | `src` 7/6、`tests` 5/3、`scripts` 4/2 |
| `no-console` | 8 | 7 | git-worktree 5/4 |
| `eqeqeq` | 2 | 2 | cost-panel 1、git-worktree 1 |

- **影响**：批次划分按包（九包 + 仓根脚本），最大批 `dsh-git-worktree`（133 处 / 20 文件）需要拆成多个子提交。

### F2 · 「删掉 `as never` 后编译会怎样」——逐文件实测

- **背景**：brief 要求「先实测再设计」，且不许凭猜测定手法。
- **方法**：对 49 个命中文件逐个执行「仅把该文件的 ` as never` 删掉 → `pnpm -C packages/<pkg> exec tsc --noEmit` → 记录报错 → 还原原文」。49 次 typecheck，全部还原后复跑 `pnpm -r typecheck` 十包退出码 0、lint 读数回到 314 处（证明探针净副作用为零）。
- **发现**：

| 类 | 文件数 | 处数 | 判据 |
| --- | --- | --- | --- |
| A「断言多余」 | **19** | **45** | 删后 typecheck 零报错 |
| B/C「契约真断」 | 30 | 134 | 删后报错，按断点层再分四类 |

  A 类清单（19 文件 / 45 处）：`cost-panel/tests/host/tools.spec.ts`(2)、`figma-mcp/tests/host/tool-registry.spec.ts`(1)、`figma-mcp/tests/index.spec.ts`(1)、`git-worktree/src/host/manager.ts`(1)、`git-worktree/src/host/tools.ts`(3)、`git-worktree/tests/client/fork-entry-actions.spec.ts`(1)、`git-worktree/tests/host/output-schema.spec.ts`(2)、`git-worktree/tests/host/tools.spec.ts`(10)、`open-in-editor/tests/client/components/menu/service-face.spec.tsx`(2)、`open-in-editor/tests/client/components/menu/service.spec.ts`(1)、`open-in-editor/tests/client/session-path.spec.ts`(3)、`session-notification/tests/client/alpha2-compat.spec.ts`(1)、`session-notification/tests/host/host-events.spec.ts`(2)、`ui-plus/src/client/index.ts`(1)、`ui-plus/tests/client/components/settings/register.spec.ts`(3)。

- **影响**：A 类不产生任何设计问题，只产生「删除」这个动作。它同时证明「179 处断言里约四分之一是纯噪声」，这是本 spec 最高性价比的部分，应当排在每批最前面（先做零风险的一半，再做要裁决的一半）。

### F3 · B/C 类的断点层（按报错的首条信息归类）

- **背景**：需要回答「这处属于哪类、走哪个手法」。
- **发现**：

| 断点层 | 文件数 | 处数 | 实测报错样本 |
| --- | --- | --- | --- |
| 跨包值边界（注册点把 props 传给平台/共享组件） | 4 | 10 | `TS2769 No overload matches this call`（`createElement`） |
| 平台工具定义面（`defineTool` 的 schema/handler） | 2 | 4 | `TS2322 ParameterSchema is not assignable to ParameterSchemaSpec`；`handler` 形参与返回不匹配 |
| Node HTTP 面（`IncomingMessage` / `ServerResponse`） | 3 | 53 | `TS2345 Argument of type '{ method, url }' is not assignable to parameter of type 'IncomingMessage'` |
| 宿主 `Context` / React 面 / 本包具名面 | 21 | 67 | `TS2345 unknown 不能赋给 Context`、`TS2322 FakeScope 不能赋给 SettingsScopeFace<…>`、`TS2353 'retainedBy' 不在类型里` 等 |

- **影响**：手法必须按层给，不能只给「两类」；Node HTTP 面这一类（53 处）是全 spec 最大单块风险，且它的两种解法都触及「改公开签名」这条硬约束。

### F4 · 跨包值边界可以做到零断言（已实测）

- **背景**：brief 要求「具名 props 类型 + 显式适配函数收窄」，需验证这条能否不带断言。
- **方法**：改 `packages/dsh-cost-panel/src/client/components/settings/register.ts` 的卡座位：删两个 `as never`，改为「注册点已有的 `scope`（`configForms.get<CostPanelSettings>(NS)`，具名类型 `SettingsScopeFace<CostPanelSettings>`）由闭包捕获」+「`t` 用具名守卫 `isTranslate(value: unknown): value is CostPanelSettingsCardProps['t']` 收窄」，跑 `pnpm -C packages/dsh-cost-panel typecheck`。
- **发现**：退出码 **0**（改前删断言会报 2 处 `TS2769`）。即：两个 `unknown` 键里，一个能靠闭包消掉，另一个能靠 `typeof === 'function'` 守卫消掉，**不需要任何 `as`**。
- **影响**：M1 手法定为「具名 props 面 + 单一收窄点」，并把「守卫收窄失败 → 不渲染（`null`）」写成显式决策：原实现会带着 `t=undefined` 渲染并在卡内崩，新形态 fail-closed，与 `R-1-HS-LIFE-4` 的 fail-open 取向一致但方向相反（渲染面不抛错、不产生半个卡）。

### F5 · Node HTTP 面：两种改法及其代价

- **背景**：53 处 `as never` 的替身面对 `IncomingMessage` / `ServerResponse`，而替身只实现 `method`/`url`/`writeHead`/`end` 四个成员。
- **发现**：
  - 直接 `res as ServerResponse` **编译不过**：实测 `TS2352 ... neither type sufficiently overlaps ... missing ... statusCode, statusMessage, strictContentLength, assignSocket, and 61 more`。因此「具名断言」这条退路对 Node 面不成立，只剩 `as unknown as`（brief 明令禁止）。
  - 解法一（推荐）：把被依赖模块的**处理函数参数面**收窄为它真正读写的结构面（`{ method?: string; url?: string }` / `{ writeHead(code, headers?): void; end(chunk?): void }`）。类型方向是「参数变成超类型」——`strictFunctionTypes` 下函数参数逆变，故把该 handler 交给平台（期望 `(req: IncomingMessage, res: ServerResponse) => void`）仍然成立，**所有调用点一行不改**。
  - 解法二：测试改用真实 Node 对象（`new IncomingMessage(new Socket())` / `new ServerResponse(req)`）+ `vi.spyOn` 捕获，零 src 改动但三个 spec 的装配面要重写，且 `end()` 会真的走 socket 逻辑。
- **影响**：两类都属「改公开签名」范畴，必须进候选表交作者裁决（需求 1.4）。设计默认推荐解法一，并给出兼容性论证。

### F6 · `no-unused-vars` 的下划线策略有前提

- **背景**：`R-1-CM-TYPE-9` ④ 允许用 `_` 前缀声明「有意忽略」，但同仓还有 `dsh(no-underscore-identifier)`（`R-1-CM-NAME-7`）。
- **方法**：在 `packages/dsh-cost-panel/src/` 下临时写一个探针文件（`export function f(_margin: number) {}` + `const _unusedLocal = 1`），跑 oxlint，然后删除探针。
- **发现**：`_margin`（函数参数）**零报错**；`_unusedLocal`（变量声明）报 `dsh(no-underscore-identifier)`。原因在该规则的实现：它只挂在 `VariableDeclarator` / `FunctionDeclaration` / `ClassDeclaration` / `PropertyDefinition` / `MethodDefinition`，**不含函数参数**。
- **影响**：未使用**参数** 3 处用 `_`；未使用**变量/导入** 12 处必须删除；`catch` 参数 1 处用省略绑定 `catch {`。

### F7 · 默认导出零引用点

- **背景**：brief 的做法写的是「默认导出改具名导出，同步改引用点」。
- **来源**：对 8 个模块逐个 `grep -rn "from '.*<module>.tsx'"` 并排除 `import {` / `import type {`。
- **发现**：8 个模块**全部**已有同名具名导出（`export function <Name>(...)` 在默认导出之前），且引用方**全部**是具名导入（含跨行 `} from`）。零默认导入方。
- **影响**：需求 3.2 的形态是「只删 `export default X` 这一行」，改动量 8 行，无引用点风险。

### F8 · 日志出口：宿主侧有 `ctx.logger`，客户端侧没有

- **来源**：cordis `lib/types/logger.d.ts` 与 `context.d.ts`（`logger: LoggerService`，含 `warn/info/error/debug` 与 `ctx.logger(name)`）；`@deepseek-ai/dsh-client-runtime` 的 `lib/types/**` 内 `logger` 零命中。
- **发现**：
  - 宿主侧 6 处的形态是「可选链 + `console` 回退」，而 `ctx.logger` 在 cordis 上**不是可选成员**——回退分支是冗余防御，删掉不改变任何可达行为（唯一变化是「logger 被替换成残缺对象」这一构造情形，此时改为静默而不是写 stdout，属期望方向）。
  - `cache-store.ts` 的 `options.warn ?? console.warn` 回退在生产路径**不可达**：唯一调用方 `src/index.ts:172` 恒传 `warn`。
  - 客户端 2 处（`fork-entry-menu.ts` 的 `console.debug`）所在半区拿不到任何 logger；其余 5 处宿主侧模块里，`host/manager.ts`（`createWorktree` 内告警）与 `host/workspace.ts`（`HookContext.logger` 可选）是**纯函数/工厂模块拿不到 ctx** 的真实样本。
- **影响**：需求 5.3 的落点是「出口由调用方提供」：`createWorktreeManager({ git, dirName, warn? })`、`registerWorkspaceHooks(ctx)` 的 `HookContext` 把 `logger` 变必填、`SessionCacheContext.logger` 变必填、`cache-store` 的默认 `warn` 改 no-op；客户端 2 处改为 `mountForkEntryMenu(opts.onDiagnostic?)` 且缺省静默。

### F9 · 判定器与条款文本的偏差

- **发现**：
  - `scripts/check-repo.mjs` 的 12 个段（packages / package-json / config / root / scripts / halves / imports / shared / deps / locales / slots / docs / limits / tests）**没有一条**判 `as never` 或 `any`；`R-1-CM-TYPE-2` 的「判定方式」写的是 `pnpm check:repo`，实际唯一判定器是 `pnpm lint` 的 `dsh(no-as-never)`。
  - `.oxlintrc.json` 的 `no-console` 覆盖面正是 `packages/*/src/**/*.{ts,tsx}`，与 `LIFE-6` 的判定面一致；`no-unused-vars`/`eqeqeq` 覆盖 `packages/*/{src,tests}/**` 与 `scripts/**/*.mjs`。
- **影响**：验收一律用 lint 读数，不用 `check:repo` 段读数；这不是本 spec 要修的判据（属「补判定器」的独立工作），登记即可。

### F10 · 上游三份 spec 的边界接触点

- **`spec-standard-structure`**：会 `git mv` 两份落在本 spec 命中清单里的文件——`packages/dsh-figma-mcp/tests/index.spec.ts`（1 处 A 类）与 `packages/dsh-git-worktree/tests/index.spec.ts`（13 处 `no-any`）都落 `tests/host/index.spec.ts`。本 spec 的任务卡一律写终态路径；搬移后这两个 spec 的相对 import 已由 structure 加一级，本 spec 不再改深度。
- **`spec-standard-comments`**：与本文命中 82 个文件高度重叠（它改注释、本 spec 改类型写法，同一批文件先后被触碰）。它先落地，故本 spec 的基线读数在**它完成后重采**（需求 6.7）。后果之一：有若干注释**描述的正是被删掉的断言**（如 `cost-panel/tests/host/apply.spec.ts` 里「`src/host/tools.ts` 尾部的 `as never` 又绕过 TS 形状检查 → 这条缝此前无自动证据」），删断言会让这句话失真 → 需求 6.6 允许最小事实修正，清单进交付说明。实测这类「注释里点名 `as never`/`any`」的位置可枚举（`grep -c 'as never'` 在注释行上的命中）。
- **`spec-standard-config-base`**：不改类型写法，但它把 `no-console`/`no-unused-vars` 的生效面通过 `tsconfig` 收口，只影响 `typecheck` 的等价性口径，不影响本 spec 判据。

### F11 · `as unknown as` 基线（防「换一种逃逸」）

- **来源**：`grep -rn "as unknown as " packages/ | wc -l` = **300**；其中 `as unknown as never` 恰好 1 处（`session-notification/tests/host/host-events.spec.ts`）——即「非 never 的 `as unknown as X`」是 299 处。
- **影响**：需求 1.6 用「不高于 300」作反作弊断言；该 1 处 `as unknown as never` 在 A 类里被删后自然消失，终态应为 299。

### F12 · `no-any` 的三类落点（按落点统计，非按规则）

- **发现**（101 处）：

| 落点 | 处数 | 样本 |
| --- | --- | --- |
| `catch` 变量 | **0** | `strict` 下 catch 变量已是 `unknown`（`http.ts:62` 那处是「catch 参数未使用」，属 `no-unused-vars`） |
| 外部数据入口 | 4（1 文件） | `git-worktree/src/host/commands.ts`：`invocation: any`、`(agent as any)?.session?.header?.cwd`×2、`(agent as any)?.session?.id` |
| 其余（替身实参 80 / 注解 11 / 记录类型 3 / 其它 3） | 97 | `apply(ctx as any)`×35、`Record<string, any>`×3、`'cmd-test' as any`、`(ctx as any).commands`、`result.worktree as any` |

- **影响**：需求 2.2 的「catch 类」实测为 0，写成条件条款而不是空任务；真正的工作量在「替身实参 80 处」与「宿主服务面 1 处」。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 一次性全仓替换 | 一把改完 82 文件再统一验证 | 总耗时段最短 | 无法定位「哪处断言在遮什么」；一批全红时回滚代价最大 | 否决：brief 要求逐处记录断点 |
| 按规则推进（先清 `as never` 再清 `any`） | 六条规则各一轮全仓扫描 | 每轮读数单调 | 同一文件被反复触碰 3–4 次，测试重跑成本翻倍 | 否决：与 roadmap「一个判定族一个提交」的按包口径冲突 |
| **按包推进 + 包内按类排序** | 一包一批，包内先 A 类（零风险）再 B/C 类；`scripts/` 随其所属批 | 每批可独立回滚；A 类先做可先拿到一半读数；断点清单天然按包归属 | `dsh-git-worktree` 133 处需拆子提交 | **采用**（与 roadmap 的四 spec 串行、按包提交口径一致） |

## 设计决策

### 决策 1：手法按「断点层」给，而不是按「源码/测试」给

- **背景**：brief 只给了两类（跨包值边界 / 测试替身），但实测显示 `src/**` 19 处里 5 处属「断言多余」、10 处属跨包值边界、4 处属平台工具定义面；`tests/**` 里 40 处也是「断言多余」。
- **考虑过的备选**：① 严格按 brief 两类，把 A 类硬塞进「替身」类；② 按源码/测试分两类。
- **选定**：按**断点层**给四类手法（A 多余断言 / M1 跨包值边界 / M2 测试替身面 / M3 平台工具面 / M4 Node 面），每类带判据与允许的收窄手段。
- **理由**：判据必须能让实施者在现场 30 秒内判断「这处归哪类」，否则任务卡会退化成「凭感觉改」。
- **取舍**：类多了一个，但每类的判据是**可编译验证的**（删断言 → 看报错文本），不依赖主观判断。
- **后续事项**：实施期若出现第五层（例如新引入的外部包类型），按同一判据新增一节并登记。

### 决策 2：允许「一处具名断言」作为退路，但禁止两种形态

- **背景**：`R-1-CM-TYPE-2` 的条款文本本身允许「具名类型别名或显式适配函数完成收窄」。
- **选定**：收窄阶梯 = ① 零断言（结构真的匹配 / `satisfies` 证明 / 闭包捕获已具名值）→ ② 具名断言（`as <具名类型>`，落在单一适配函数内，附一句断点说明）→ ③ 停手进候选表。**禁止** `as never` 与 `as unknown as X`。
- **理由**：brief 的「不许用 `as unknown as X` 绕过」把最强退路封了；若连具名断言也禁，Node 面这类就会卡死。阶梯把断言压缩到「一处、具名、可 grep」。
- **取舍**：`as NamedType` 仍是断言，但它的危害远小于 `never`：目标类型具名即意味着契约被写下来，改签名会让它报错。
- **后续事项**：每处 ② 都要在提交说明记录断点原因（需求 1.5）。

### 决策 3：Node HTTP 面走「收窄被依赖模块的处理面签名」并进候选表

- **背景**：53 处替身对 `IncomingMessage`/`ServerResponse`，实测 `res as ServerResponse` 编译不过（`TS2352`），`as unknown as` 被禁。
- **选定**：推荐把 `createVoiceHandler` / `registerRoutes` 一类模块的处理函数参数面收窄为「它真正读写的成员」的具名结构面；**因为触及公开签名，先列候选表交作者裁决**（需求 1.4）。
- **理由**：这是唯一同时满足「零 `never`」「零 `as unknown as`」「零新依赖」的改法，且参数方向是超类型，所有生产调用点无需改动（逆变兼容，已论证）。
- **取舍**：模块的导出签名变了（对外更宽），需要作者点头；测试侧 53 处断言一次清零。
- **后续事项**：裁决通过后，三份 spec（`voice-endpoint.spec.ts` 40 处、`figma-mcp/routes.spec.ts` 10 处、`git-worktree/smoke.spec.ts` 3 处）同批改；未通过则整批挂起，不得改回 `as never`。

### 决策 4：`console` 处置按「谁能拿到 `ctx`」三分，客户端半区单列

- **背景**：8 处 console 里 6 处宿主侧（其中 4 处是「有 ctx 但写了回退」、2 处是「拿不到 ctx 的工厂」），2 处客户端。
- **选定**：S1 有 `ctx` → 直调 `ctx.logger`、删回退；S2 无 `ctx` → 出口由调用方注入、缺省 no-op；S3 客户端半区 → 可注入诊断回调、缺省静默（平台无 logger 服务，不新增 console）。
- **理由**：`LIFE-6` 的判定面是静态的（`src/**` 无 `console.*`），三分的目的是让「删掉 console 之后线索去哪」有明确答案，而不是静默丢弃。
- **取舍**：`createWorktreeManager` 与 `mountForkEntryMenu` 的入参各多一个可选回调（向后兼容，测试字面量无需改）。
- **后续事项**：实施期确认 `workspace.ts` 的 `HookContext.logger` 变必填后，`registerWorkspaceHooks(ctx)` 的调用点仍只有 `index.ts` 一处（实测）。

## 风险与缓解

- **风险 1**：Node 面候选未获裁决 → 53 处无法清零，需求 1.1 不能达成。**缓解**：该批排在最后，先做其余 8 批（261 处）；候选表提供两套解法并附兼容性论证，把决策成本压到「二选一」。
- **风险 2**：`defineTool` 的泛型推断在「改成 `satisfies` + 泛型透传」后仍不匹配 → 平台工具面 4 处卡住。**缓解**：该批第一个任务就是 spike（只改一个工具定义、跑 typecheck、决定走 `satisfies` 还是具名适配函数）；spike 失败则进候选表。
- **风险 3**：`comments` 批次改注释后本 spec 基线漂移（读数变、行号变）。**缓解**：每批开工前重采该包读数，只认「开工前读数」（需求 6.7）。
- **风险 4**：删断言后测试仍绿但语义已变（替身不再校验参数形状）。**缓解**：A 类以外的每处都要跑该包 `test` 并与基线通过数比对（需求 6.2）；`apply.spec.ts` 里已有「真实 `ToolRuntime` 校验」用例作为替身之外的第二证据，不得删改。
- **风险 5**：`_` 前缀策略误用到变量上 → 触发 `no-underscore-identifier`，读数不降。**缓解**：需求 4.3 明写禁则，任务卡给出探针实测结论（F6）。

## 参考资料

- 判据原文：`docs/standards/1-common-类型与依赖.md` 的 `R-1-CM-TYPE-1` / `TYPE-2` / `TYPE-8` / `TYPE-9`；`docs/standards/1-host-生命周期.md` 的 `R-1-HS-LIFE-6`。
- 判定器：`.oxlintrc.json`（`dsh/*` 六条 + `no-console`/`no-unused-vars`/`eqeqeq` 的 overrides 面）、`scripts/oxlint-plugin-dsh/index.mjs`（`noAsNever` / `noAny` / `noDefaultExport` / `noUnderscoreIdentifier` 的实现）。
- 平台类型：`node_modules/.pnpm/@deepseek-ai+cordis@4.0.4/.../lib/types/{context,logger}.d.ts`；`@deepseek-ai+dsh-tools@0.1.1-rc.2` 的 `lib/types/schema.d.ts`（`ParameterSchemaSpec` / `DefineToolOptions` / `defineTool`）。
- 上游 spec：`spec-standard-structure/design.md` 附 A（搬移清单）、`spec-standard-comments/design.md` 的 Boundary Commitments、`spec-standard-config-base/design.md` 的 Out of Boundary。
- `AGENTS.md` 的工作区约定（`pnpm check:all`、PR merge commit、单包测试恒跑全包）。
