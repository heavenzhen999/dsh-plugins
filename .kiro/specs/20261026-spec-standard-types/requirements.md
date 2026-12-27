# 需求文档

## 引言

本仓十个插件包在七个判定面上绕过了自己的类型系统与语言形态底线。实测读数（本 worktree 全量跑 `pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts`，643 个问题中命中本 feature 六条规则 314 处 / 82 个文件；第七类 `R-1-CM-TYPE-4` 不在 oxlint 面内，读 `node scripts/check-repo.mjs imports` 的 37 处 / 19 个文件）：

| 规则 | 处数 | 文件数 | 分布 |
| --- | --- | --- | --- |
| `dsh(no-as-never)` | 179 | 49 | `tests/**` 160 处 / 40 文件；`src/**` 19 处 / 9 文件 |
| `dsh(no-any)` | 101 | 10 | `dsh-git-worktree` 99 处，另两个包各 1 处（`tests/stubs/dsh-scope.ts`） |
| `dsh(no-default-export)` | 8 | 8 | 七个包各 1 处 |
| `eslint(no-unused-vars)` | 16 | 11 | `src/**` 7 处 / 6 文件；`tests/**` 5 处 / 3 文件；`scripts/` 4 处 / 2 文件 |
| `eslint(no-console)` | 8 | 7 | 全在 `src/**`：`dsh-git-worktree` 5 处 / 4 文件 |
| `eslint(eqeqeq)` | 2 | 2 | `dsh-cost-panel` 1 处、`dsh-git-worktree` 1 处 |
| `R-1-CM-TYPE-4`（第七类，`check:repo` 的 `imports` 段） | 37 | 19 | `dsh-git-worktree` 23、`dsh-cost-panel` 13、`dsh-figma-mcp` 1；`src/**` 12 处 / 8 文件、`tests/**` 25 处 / 11 文件 |

按包：`dsh-git-worktree` 133、`dsh-session-notification` 50、`dsh-open-in-editor` 40、`dsh-figma-mcp` 22、`dsh-cost-panel` 19、`dsh-ui-plus` 7、仓根 `scripts/` 4；`dsh-plugin-shared` 零命中。

第七类与六条 lint 规则不同：它由 `check:repo` 的 `imports` 段判，度量的是相对导入的扩展名形态（`.js` / 无扩展名 / `.mjs` 脚本导入），不改变任何类型面。它与前六类的共同点是「都是可机械判定、可逐包验证、且清零后不改变运行期行为」的形态债，故并入本 feature 统一归零。

`as never` 是这里最危险的一处：它把「改签名」变成不产生编译错误的动作，替身与实现之间的契约断裂后测试仍然绿。本 feature 要求作者与评审者拿到的是「类型写法归零、且归零过程不改任何运行时行为」：删掉断言后若出现编译错误，要按错误修替身或调用点，而不是加回断言，也不得以另一处逃逸形态代替。

## 边界上下文

- **范围内**：`packages/*/src/**` 与 `packages/*/tests/**` 的类型写法（`as never`、`any`、默认导出）、语言形态（未使用变量与导入、`==`）、`src/**` 内的 `console.*` 出口；仓根 `scripts/*.mjs` 的未使用变量；相对导入的扩展名形态（`R-1-CM-TYPE-4`，第七类）；按包分批的提交留痕。
- **范围外**：文件路径（`spec-standard-structure` 的范围）、注释文本（`spec-standard-comments` 的范围）、配置与编译开关（`spec-standard-config-base` 的范围）、`.oxlintrc.json` 与 `scripts/**` 的判定逻辑、`docs/standards/**`、`历史计划归档`；已存在的 300 处 `as unknown as` 形态（含 1 处 `as unknown as never`）不属本 feature 的判定面（只要求不新增）。
- **相邻期望**：上游 `spec-standard-comments` 先落地——本 feature 在它的注释终态上改类型写法，因此不重写注释；唯一的相邻承诺是：删断言若使紧邻注释陈述与现实相反，只改那一句的事实面，并把清单交回交接说明。下游 `spec-standard-shared-surface` 会往 `dsh-plugin-shared` 加常量与类型，故本 feature 必须把类型写法统一到「加新类型不会再触发逃逸」的状态。

## 需求

### 需求 1：类型断言零逃逸（`as never` 归零）

**目标：** 作为读代码的人与改签名的作者，我希望代码里不再用 `never` 压掉类型信息，以便替身与实现之间的契约一旦断裂就被编译器看到。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm lint` 时，`dsh(no-as-never)` 应当零命中（改造前 179 处 / 49 个文件）。
2. 当删掉某处 `as never` 后该包 `typecheck` 仍退出码 0 时，该断言应当被直接删除，不得为它补类型面（改造前实测 19 个文件 / 45 处属此类）。
3. 当删掉某处 `as never` 后该包 `typecheck` 报错时，该处应当先按错误修替身或调用点；修法不得引入新的 `never` 断言，也不得以 `as unknown as X` 代替。
4. 当某处的两种改法都要改被依赖模块的公开签名时，该处应当列入「需改公开签名」候选表，逐条写明断在哪一层、建议的签名改法与其兼容性论证，交作者裁决；未获裁决前不得改该签名。
5. 当一处 `as never` 被删除或替换后，被它遮蔽的契约断点应当在提交说明里逐处记录（宿主服务面 / 平台组件 props 面 / Node HTTP 面 / 平台工具定义面 / 内部模块入参）。
6. 本 feature 收尾时，全仓 `as unknown as` 形态的计数应当不高于基线 300 处（不得以换一种逃逸形态的方式让读数下降；其中 1 处 `as unknown as never` 属需求 1.1 的处置面，删后计数应为 299）。
7. 当本 feature 完成后，`src/**` 内的 19 处 `as never`（9 个文件）应当全部消失，且这些文件的对外导出面除第 4 条候选表所列之外一字不变。

### 需求 2：`any` 归零

**目标：** 作为读代码的人，我希望每个值都有具体类型或显式收窄点，以便类型报错指得出真正出错的位置。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm lint` 时，`dsh(no-any)` 应当零命中（改造前 101 处 / 10 个文件）。
2. 当一处 `any` 落在 `catch` 变量上时，应当改为 `unknown` 并在使用处收窄（改造前实测 0 处；`strict` 下 catch 变量已是 `unknown`，本条只约束新增代码）。
3. 当一处 `any` 落在外部数据入口上（宿主传入的命令调用面与其会话对象，改造前 4 处 / 1 个文件）时，应当先声明具名结构面，再逐字段收窄，不得把整块断言成目标类型。
4. 当一处 `any` 落在其余位置（改造前 97 处）时，应当替换为具体接口或最小结构面：按名索引的记录改为按具体值类型参数化、替身实参改为具名替身面、宿主服务访问改为具名服务面。
5. 如果某处 `any` 的替换需要新增类型工具库、开启新的编译开关或改 `tsconfig` 开关集，那么该处应当停下并报告，不得夹带。
6. 当 `dsh-git-worktree`（99 处 / 8 个文件）完成替换后，该包 `typecheck` 应当退出码 0，且其测试通过数与基线一致。

### 需求 3：默认导出归零

**目标：** 作为评审者，我希望每个模块只有具名导出，以便一次 grep 就能找到符号的出处。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm lint` 时，`dsh(no-default-export)` 应当零命中（改造前 8 处 / 8 个文件）。
2. 当某文件同时已有同名具名导出时（改造前 8 处全部属此类），应当只删除默认导出行，引用点一字不改。
3. 如果某文件只有默认导出而没有具名导出，那么应当补同名具名导出，并同步改写全部引用点。

### 需求 4：语言形态底线归零（未使用变量与 `==`）

**目标：** 作为评审者，我希望 diff 里不留死代码与隐式转换，以便每行改动都能说清目的。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm lint` 时，`eslint(no-unused-vars)`（改造前 16 处 / 11 文件）与 `eslint(eqeqeq)`（改造前 2 处 / 2 文件）应当零命中。
2. 当未使用的是函数参数时，应当以下划线前缀标注为有意忽略（改造前 3 处）；当未使用的是 `catch` 参数时，应当省略该绑定（改造前 1 处）。
3. 当未使用的是**变量或导入**时，应当删除该声明（改造前 12 处）；不得以下划线前缀保留，因为下划线开头的变量声明会被 `dsh(no-underscore-identifier)` 拦下（实测）。
4. 当 `==` / `!=` 两侧类型不同时，应当先做显式转换再改为 `===` / `!==`，不得直接替换而改变求值结果。
5. 如果某个未使用参数属于对外暴露的可选选项或既有接口实现（实测 1 处：工作树管理器的 `dirName` 选项），那么应当保留选项面、以下划线标注忽略，并把「该选项当前无效」登记进报告交作者裁决。

### 需求 5：`src/**` 内日志出口统一

**目标：** 作为运维者与排错的人，我希望插件源码里的日志只有一条出口，以便日志级别、字段与归属由宿主管控，而不是漏到进程的 stdout。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm lint` 时，`dsh(no-console)` 应当零命中（改造前 8 处 / 7 个文件）。
2. 当某处日志所在的模块能拿到宿主 `ctx` 时，该日志应当直接经 `ctx.logger` 输出，并删除「取不到 logger 就退回 console」的分支。
3. 当某处日志所在的模块拿不到 `ctx`（纯函数或工厂模块）时，该模块的日志出口应当由持有 `ctx` 的调用方提供，缺省不输出；该模块不得自行写 `console`。
4. 在客户端半区的情况下（实测平台 client runtime 类型无 logger 服务），该半区的诊断输出应当改为可注入回调且缺省静默，不得新增 console 形态。
5. 当移除一处 console 回退分支时，若该分支承载有诊断价值的线索，该线索应当改由注入出口承载；不得把语义静默丢弃。
6. 当 `tests/**` 与 `packages/*/scripts/` 内出现 `console.*` 时，不属本条判定面（本条只看 `src/**`）。

### 需求 6：非回归与边界纪律

**目标：** 作为仓库维护者，我希望这次改动可被证明「只动了类型写法」，以便按包回滚且不牵连行为。

#### 验收标准

1. 当本 feature 每改完一个包时，`pnpm -C packages/<pkg> typecheck` 应当退出码 0；收尾时 `pnpm -r typecheck` 应当退出码 0。
2. 当某包被本 feature 改动后，`pnpm -C packages/<pkg> test` 的通过与跳过数应当与基线一致；出现变化即说明改到了行为，应当回滚该处。
3. 本 feature 不应当执行 `pnpm install`、`pnpm build` 与全量 `pnpm test`；只读核对命令（`pnpm exec oxlint …`、`node scripts/check-repo.mjs <段>`、`pnpm -C packages/<pkg> typecheck`、`pnpm -C packages/<pkg> test`、`git`）可以跑。
4. 本 feature 不应当修改 `.oxlintrc.json`、`scripts/oxlint-plugin-dsh/**`、`scripts/check-repo.mjs` 的判定逻辑、`docs/standards/**`、`历史计划归档` 与任何 `tsconfig` 的开关集。
5. 本 feature 不应当改变测试用例数与断言条数，也不应当改变任何文件路径；当断言的**对象本身**就是被移除的 `console` 出口时，该断言的目标应当改为该出口的替代（注入回调或静默），并逐处列进交付说明（实测 3 个用例属此类）。
6. 如果删断言使紧邻注释的陈述与现实相反，那么只改那一句的事实面，并在交付说明里列清单；不得整段重写注释。
7. 当核对任何读数时，基线应当在本 feature 开工前重采；不得沿用规格生成期读数作为通过依据。
8. 当报告核对结果时，命令输出应当 ≤ 40 行并以退出码结尾；门禁类命令全文落盘，终端只回退出码与尾部。
9. 本 feature 会在需求 6.6 的范围内改动紧邻注释（注释终态由上游 `spec-standard-comments` 定），故收尾应当核一次注释面非回归：`pnpm lint` 的 `dsh(no-plan-coordinate)` 与 `dsh(no-change-history)` 计数应当与本 spec 开工值相同（不上升）；这两族的终态归零仍由 `spec-standard-comments` 负责，本 spec 只保证不把它们改坏。

### 需求 7：分批交付与读数核对

**目标：** 作为仓库维护者，我希望这批改动按包分开、每批有前后读数，以便审阅与回滚都局限在一个包内。

#### 验收标准

1. 当推进本 feature 时，应当按包分批，一个包一次提交，共九个包批次（`dsh-plugin-shared` 零命中，不设批次）；仓根两个脚本随其所属包批次处理；第七类 `TYPE-4` 的 37 处按包并入 `dsh-cost-panel`（13 处）、`dsh-figma-mcp`（1 处）、`dsh-git-worktree`（23 处）三个批次，不另开批次、不产生二次提交。
2. 当每批提交时，提交说明应当写明该批六条规则的读数变化（前 → 后）、该批处理掉的契约断点清单、以及进入「需改公开签名」候选表的条目编号。
3. 如果某批之后任一规则读数未下降或发生上升，那么该批不得提交，应当就地修到单调下降。
4. 当每批改完后，应当跑三项只读核对：`pnpm exec oxlint …` 的六条计数、该包 `pnpm -C packages/<pkg> typecheck` 退出码、该包 `pnpm -C packages/<pkg> test` 通过数。
5. 当本 feature 收尾时，需求 1.1、2.1、3.1、4.1、5.1、6.1、6.9、8.1 的终态应当同时成立；不得以其中一项通过代替其余项。
6. 当上游 `spec-standard-structure` 已搬移文件时，本 feature 的任务卡应当使用搬移后的终态路径（实测两处：`dsh-figma-mcp/tests/index.spec.ts`、`dsh-git-worktree/tests/index.spec.ts` 均落 `tests/host/`）；开工前重采读数时以终态路径为准。

### 需求 8：相对导入扩展名归一（第七类，`TYPE-4` 归零）

**目标：** 作为读代码的人与改模块路径的作者，我希望包内相对导入一律带 `.ts` / `.tsx` 扩展名，以便「模块真实文件」与「import 里的路径」永远对得上、不留一列假的 `.js` 指针。

#### 验收标准

1. 当本 feature 完成后运行 `node scripts/check-repo.mjs imports` 时，`R-1-CM-TYPE-4` 应当由改造前的 37 处（19 个文件）降为 **1 处**：36 处 `.js` / 缺扩展名的源码相对导入全部改为 `.ts` / `.tsx`；剩下那 1 处是 `dsh-figma-mcp/tests/skill-bundle.spec.ts` 导入 `.mjs` 构建脚本，按第 4 条登记为例外（它同时撞 `R-1-CM-RT-13` 对 `scripts/**` 的 `.mjs` 要求，两条条款在该处不可同时满足）。
2. 当本 feature 完成后运行 `node scripts/check-repo.mjs imports` 时，该段总读数应当为 **4**（开工前重采；本轮实测 40 → 4）：`R-1-CM-TYPE-6` 的 3 处（由 `spec-standard-shared-surface` 归零）+ 第 1 条那 1 处登记例外。该段不要求归零，归零的最后一块由条款维护流程解决。
3. 当把一处 `.js` 相对导入改写为 `.ts` / `.tsx` 时，只应改扩展名，不得改动被导入的符号名、导入语句形态（`import` / `export … from` / 动态 `import()`）与语句位置。
4. 如果相对导入指向的是**非 TS 模块**（`.mjs` 脚本、`.module.css` / `.css`、`.json`、`.yml`、`.mp3` / `.png` / `.svg` 资源），那么该处应当按例外处理：不改扩展名，登记进交付说明，并说明「改 `.ts` 会让解析指向不存在的文件」。
5. 当某处改写完成后，该包 `pnpm -C packages/<pkg> typecheck` 应当退出码 0，且该包 `pnpm -C packages/<pkg> test` 的通过与跳过数应当与基线一致。
6. 本 feature 不应当新建或删除任何文件、不应当改动任何路径；第七类的改动面只有扩展名。
