# 设计文档：spec-standard-types

## Overview

**Purpose**：把十个插件包与仓根两个脚本里的六类类型/语言形态逃逸（实测 314 处 / 82 个文件）与第七类相对导入扩展名债（`R-1-CM-TYPE-4`，实测 37 处 / 19 个文件）收敛到零，并让收敛过程本身**不改变任何运行时行为**。作者改签名时不再有「改了也不报错」的暗角；评审者看 diff 时只需确认「只动了类型写法与日志出口」。

**Users**：维护这十个插件包的作者与评审者。作者新增或修改实现时按本设计的判定阶梯判断「这处断言该不该存在、该怎么收窄」；评审者按断点层核对提交说明里的清单。

**Impact**：`pnpm lint` 的六条规则由 314 处降为 0；`pnpm check:repo` 的 `imports` 段由开工重采值（本轮 40；若上游 `structure` 已顺带改写 `usage.spec.ts` 那一行则为 39）降为 4 处（`R-1-CM-TYPE-4` 37 → 1：36 处源码相对导入改写、1 处 `.mjs` 构建脚本导入按例外登记；余下 3 处 `R-1-CM-TYPE-6` 归 `spec-standard-shared-surface`）；`as never` 从 179 处降为 0，其中约四分之一（19 文件 / 45 处）被证明是纯噪声、直接删除；默认导出 8 处删除且**引用点零改动**；`src/**` 内不再有 `console.*`，日志出口收敛为「`ctx.logger`（宿主侧）/ 由调用方注入（无 `ctx` 的模块）/ 缺省静默（客户端半区）」三条通道。十个包的 `typecheck` 与既有测试通过数在改造前后完全一致。

### Goals

- **六条读数归零**：`no-as-never` 179、`no-any` 101、`no-default-export` 8、`no-unused-vars` 16、`no-console` 8、`eqeqeq` 2。
- **第七类归零**：`imports` 段的 `R-1-CM-TYPE-4` 37 处 → 1（36 处改写 + 1 处 `.mjs` 脚本导入例外；该段读数 40 → 4），只改扩展名、不动符号与语句形态。那一处例外是全仓 `check:repo` 归零的最后一块，收尾报告必须点名。
- **判定可复制**：把「这处属于哪一类、允许哪些收窄手段、什么时候必须停手」写成带实测判据的阶梯，使十个包的改法一致、评审可核对。
- **断点可追溯**：每处被删的断言都记录「它原先遮住了哪个契约断点」，进提交说明。
- **不越界**：不改被依赖模块的公开签名（除候选表所列）、不改路径、不改注释文本（除需求 6.6 的最小事实修正）、不改配置与判据。
- **成功标准**：需求 1–8 的 48 条验收标准全部可复核；其中 1.1 / 2.1 / 3.1 / 4.1 / 5.1 / 6.1 / 6.2 / 6.9 / 7.4 / 8.1 / 8.2 用命令读数，其余用 diff、清单与候选表。

### Non-Goals

- 不追求「类型更严格」：不开启 `noUncheckedIndexedAccess` / `verbatimModuleSyntax` 等开关，不引入 `type-fest` / `zod` 一类新依赖。
- 不清理 `as unknown as` 存量（实测 300 处，含 1 处 `as unknown as never`）：它不在六条判定面内，本 spec 只保证「不新增」。
- 不补判定器：`R-1-CM-TYPE-2` 的 `check:repo` 断言等缺口属「补门禁」的独立工作（research F9）；`tests` 段的判别力缺口已由 `spec-standard-structure` 开工前的判定器修补解决，与本 spec 无关。
- 不改测试意图：只改类型写法与（3 个用例的）断言目标，不改用例覆盖。
- 不重构被删断言背后的实现逻辑（例如不把 `defineTool` 的 schema 体系重写）。

## Boundary Commitments

### This Spec Owns

- **82 个文件里六类逃逸的最终形态**：每处断言删/留/换成什么，每个 `any` 换成哪个具名面，每处 `console` 换成哪条通道。这是本 spec 唯一有裁决权的产物。
- **第七类（`R-1-CM-TYPE-4`）的 37 处扩展名归一**与它的例外清单（`.mjs` 脚本导入、非 TS 资源导入）：这是本 spec 在本轮评审中新增认领的判定面，`spec-standard-structure` 的 Out of Boundary 已改为指向本节。
- **判定阶梯本身**（本文件「处置判据」一节）：五类手法（A / M1 / M2 / M3 / M4）的判定顺序、允许的收窄手段、禁止项、停手条件。它同时是任务卡的执行口径与评审口径。
- **`any` 的三分落点判据**与四个断点层的命名（宿主服务面 / 平台组件 props 面 / Node HTTP 面 / 平台工具定义面），它们是提交说明里「断点记录」的固定词表。
- **`console` 三分处置的接线面**：`createWorktreeManager` 的可选 `warn`、`mountForkEntryMenu` 的可选 `onDiagnostic`、`HookContext.logger` / `SessionCacheContext.logger` 的可选性与 `cache-store` 默认 sink 的取值。
- **「需改公开签名」候选表**（本文件末节）：条目编号、断点、建议改法、兼容性论证。表的**内容**归本 spec，**批准**归作者。
- **批次划分与提交留痕**：九包批次 + 仓根脚本随所属批；每批的前 → 后读数与断点清单。

### Out of Boundary

- **删掉类型断言后若编译报错，改的是替身或调用点；不改被依赖模块的公开签名**。确需改签名时（实测仅 Node HTTP 面一类，3 个模块 / 53 处），单列进候选表交作者裁决；未获裁决前该批挂起，**不得改回 `as never`，也不得改用 `as unknown as`**。
- **文件路径**：属 `spec-standard-structure`。本 spec 的任务卡使用它的终态路径（两处搬移至 `tests/host/`），不改任何路径。
- **注释文本**：属 `spec-standard-comments`。唯一例外是需求 6.6 的最小事实修正（删断言使紧邻注释陈述相反时改那一句），清单进交付说明。
- **配置与编译开关**：属 `spec-standard-config-base`。本 spec 不碰任何 `tsconfig` / `tsdown` / `vitest` 配置。
- **判定器与条款文本**：不改 `.oxlintrc.json`、`scripts/oxlint-plugin-dsh/**`、`scripts/check-repo.mjs`、`docs/standards/**`；判据与实际判定器的偏差（research F9）只登记。
- **`tests/stubs/dsh-scope.ts` 的三份同名副本**：三个包各有一份同名同内容替身（`cost-panel` / `figma-mcp` / `git-worktree`），本 spec 只把各自的 `any[]` 换成 `unknown[]`（构造器参数只被丢弃），**不合并**这三份文件。这是**登记在案的已知例外**：合并需要动替身归属与各包 `vitest.config.ts` 的替身映射，而**无下游认领**（`spec-standard-shared-surface` 的判定面是 `slots` / `locales` / `imports` 三段，其任务清单不含这三个文件），故合并留作独立的后续工作，不在任何现有 spec 里。
- **`dsh-plugin-shared`**：零命中，不改。
- **全仓 `pnpm check:all` 全绿**：本 spec 只归零六条规则；`check:repo` 其余段与格式差异属其它 spec。

### Allowed Dependencies

- **上游判据**：`docs/standards/1-common-类型与依赖.md` 的 `R-1-CM-TYPE-1` / `TYPE-2` / `TYPE-8` / `TYPE-9`；`docs/standards/1-host-生命周期.md` 的 `R-1-HS-LIFE-6`；`docs/门禁规范.md` §2（断言形态）与 §4（落盘与退出码）。
- **上游 spec**：`spec-standard-config-base`（格式化基线、配置单一真源）、`spec-standard-structure`（终态路径）、`spec-standard-comments`（注释终态；本 spec 的基线在它之后重采）。
- **允许引用的既有实现**：仓内 31 处 `satisfies` 的写法（`dsh-cost-panel/src/host/balance-cache.ts`、`dsh-figma-mcp/src/host/tool-map.ts` 等）、`dsh-git-worktree/tests/stubs/dsh-scope.ts` 的最小替身范式。
- **允许的运行工具**：`pnpm exec oxlint --config .oxlintrc.json --format=unix`、`pnpm -C packages/<pkg> typecheck`、`pnpm -C packages/<pkg> test`、`pnpm -r typecheck`、`node scripts/check-repo.mjs <段>`、`git`、`grep`。**不跑 `pnpm install` / `pnpm build` / 全量 `pnpm test`**。
- **平台类型只读引用**：cordis `Context.logger`（必有成员）、`@deepseek-ai/dsh-tools` 的 `ParameterSchemaSpec` / `DefineToolOptions` / `ToolRunContext`、`node:http` 的 `IncomingMessage` / `ServerResponse`。**不升级任何平台包版本**。
- **依赖约束**：不得让改动跨出「类型写法 + 日志出口 + 3 个用例的断言目标」这三类；不得为消错而改业务逻辑、不得引入新依赖、不得开新编译开关。

### Revalidation Triggers

- **`R-1-CM-TYPE-2` 的 `check:repo` 断言落地**（新增判 `as never` 的段）→ 需求 1.1 的验收可从 lint 读数换成段读数，同时必须确认该段认「注释里出现 `as never` 字样」不算违规（实测 oxlint 的判定节点是 AST，注释不命中）。
- **`dsh(no-underscore-identifier)` 的匹配面扩到函数参数** → 需求 4.2 的 `_` 前缀策略失效（实测该规则当前不覆盖参数），未使用参数将只剩「改成 `unknown` 再丢弃」或「改调用点」两条路。
- **平台 `defineTool` 的泛型面变化**（`ParameterSchemaSpec` 形状或 `ExecuteToolOptions` 的 `execute` 签名）→ M3 的适配函数与 4 处断言同时失效。
- **平台 Node 面变化**（`ServerResponse` 增删成员）→ M4 候选表的「收窄处理面」论证需重算；若平台改为按结构面声明 handler，则候选表作废、53 处可直接清零。
- **cordis `Context.logger` 变成可选成员** → 需求 5.2 的「删回退分支」重新变成有风险动作。
- **客户端 runtime 新增 logger 服务** → 需求 5.4 与 S3 处置（`onDiagnostic`）可简化成与宿主侧同款。
- **`spec-standard-structure` 的搬移清单变化**（尤其 `tests/index.spec.ts` 两处）→ 任务卡路径失效，需重算。
- **`spec-standard-comments` 改动本 spec 82 个文件中的注释** → 行号全部漂移；每批开工前必须重采读数（需求 6.7）。

## Architecture

### Existing Architecture Analysis

当前形态不是「某处类型写错了」，而是**五类各自成型的既有惯例**，收敛时必须识别并沿用它们的正确部分：

| 现状惯例 | 位置样本 | 本次处置 |
| --- | --- | --- |
| 平台注入面「座位函数键名映射」 | `cost-panel` / `open-in-editor` / `session-notification` 三包 | 保留映射，把 `as never` 换成「具名 props + 单一收窄点」（M1） |
| 替身「按被调面写实时结构」 | `dsh-cost-panel/tests/host/tools.spec.ts`（`ToolDef` / `DepsStub` 具名接口） | 保留并推广（M2）；该文件的两处断言已被证明多余 |
| 平台工具定义「作者期 schema」 | `cost-panel/src/host/tools.ts`、`figma-mcp/src/host/tool-registry.ts` | 改为「定义处 `as const satisfies ParameterSchemaSpec` + 具名适配函数」（M3） |
| 日志「logger 可选 + console 回退」 | `git-worktree/src/host/{workspace,manager}.ts` | 回退分支删除；出口改由调用方提供（C9） |

**必须保持的集成点**：四个包的设置卡 props 键名（`scope` / `openInEditorSettings` / `notificationsSettings` / `subsessionSettings` + `t`）、所有 `export const inject` 数组、五个 `SlotMap` 槽名常量、`registerPluginsSettingsCard` 的注入面契约 `{ scope }`、`ctx.effect` 的 disposer 返回形态、`createVoiceHandler` / `registerRoutes` 的运行时行为。

**被绕过的技术债**：`defineTool` 的泛型推断在「schema 经中间函数透传」时会退化，这是 4 处平台工具面断言的根因；`assertSupportedJsonSchema` 一类运行时校验仍在原来的位置，不因本次改动而移动。

### Architecture Pattern & Boundary Map

本 spec 不引入新组件，只引入**处置口径与三个接线点**。口径决定「哪处归哪类」，接线点决定「日志出口去哪」。

```mermaid
graph TB
  subgraph 判定层
    Ladder[判定阶梯 A M1 M2 M3 M4]
    Cand[需改公开签名候选表]
  end
  subgraph 落点
    Src[src 9 文件 19 处]
    Tst[tests 40 文件 160 处]
    Cfg[default export 8]
    Lang[未使用 16 与 eqeqeq 2]
    Log[console 8]
  end
  subgraph 接线点
    Warn[createWorktreeManager warn]
    Diag[mountForkEntryMenu onDiagnostic]
    Sink[cache-store 默认 sink]
  end
  Ladder --> Src
  Ladder --> Tst
  Ladder --> Cfg
  Ladder --> Lang
  Ladder --> Log
  Src --> Cand
  Tst --> Cand
  Log --> Warn
  Log --> Diag
  Log --> Sink
```

**Architecture Integration**：

- **选定模式**：判定阶梯 + 三个最小接线点。不做「统一类型工具层」——那是新抽象，需求 2.5 明确禁止引入类型工具库。
- **领域边界**：`src/**` 归「生产面」（19 处，全部走 M1 / M3 / M4 / A），`tests/**` 归「替身面」（160 处，主要走 A / M2），两者手法不混用；`scripts/**` 只有 `no-unused-vars` 一项。
- **保留的既有模式**：结构视图 ctx、座位键名映射、`tests/stubs/` 的最小替身、`satisfies` 常量表。
- **新组件的理由**：只有一个「新组件」是真实存在的——`onDiagnostic` 回调（因为客户端半区没有 logger，若不注入就无法保留原有诊断线索）。其余都是既有代码的形态替换。
- **Steering 符合度**：`R-1-CM-TYPE-1/2/8/9` 与 `R-1-HS-LIFE-6` 是本次的直接判据；不引入任何新依赖、不改开关集，符合 roadmap 的「不新增条款、不改判据」。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 语言与编译 | TypeScript `~5.7.2`，`strict: true` | `satisfies` / 类型守卫 / 结构面收窄 | 版本不升不改；`strict` 已隐含 `useUnknownInCatchVariables` |
| 静态判定 | `oxlint ^1.89.0` + 本地插件 `scripts/oxlint-plugin-dsh`；`node scripts/check-repo.mjs imports` | 六条规则的唯一判定器；第七类 `TYPE-4` 由 `check-repo.mjs` 的 `imports` 段判（它无 `TYPE-1` / `TYPE-2` / `TYPE-8` / `TYPE-9` 段，见 research F9） | 两套判定器都只读、都不改 |
| 平台（宿主） | `@deepseek-ai/cordis@4.0.4` | `Context.logger`（必有）、`ctx.effect`、`ctx.on` | 只 `import type` |
| 平台（工具面） | `@deepseek-ai/dsh-tools@0.1.1-rc.2` | `defineTool` / `ParameterSchemaSpec` / `ToolRunContext` | M3 的适配目标 |
| 平台（客户端） | `@deepseek-ai/dsh-client-*@0.1.1-rc.2` | 座位面、槽面、`configForms` | **无 logger 服务**（research F8） |
| 运行时（Node） | `node:http` 的 `IncomingMessage` / `ServerResponse` | M4 的断点层 | 53 处替身的对照面 |
| 测试 | `vitest ^4.1.8` | 每批回归证据（恒跑全包） | 不新增测试宿主 |

## File Structure Plan

### Directory Structure

本 spec **不新建任何文件**，不改任何路径；82 个文件（六类）与 19 个文件（第七类 `TYPE-4`，与前者部分重叠）全部就地改形态。两处文件的**路径**由上游 `spec-standard-structure` 决定，本 spec 按终态写任务卡：

```text
packages/<pkg>/src/**        # 19 处 as never（9 文件）+ 8 处 any + 8 处 default export + 7 处未使用 + 8 处 console + 2 处 eqeqeq
                             # 另：TYPE-4 的 12 处 .js 相对导入（8 文件）只改扩展名
packages/<pkg>/tests/**      # 160 处 as never（40 文件）+ 93 处 any（9 文件）+ 5 处未使用
                             # 另：TYPE-4 的 25 处 .js 相对导入（11 文件）只改扩展名，逐文件落点见 C12 的落点表
├── stubs/dsh-scope.ts       # 三包同名副本：any[] → unknown[]（不合并，归属属 shared-surface）
├── host/index.spec.ts       # ← 终态路径（structure 搬移：figma-mcp 与 git-worktree 各一份）
└── <其余 spec 就地改>
scripts/
└── check-repo.mjs           # 未使用导入 1 处
```

### Modified Files

> **产物性组件无代码落点**：C1（判定阶梯）、C6（候选表）、C11（批次台账）是过程产物，落点是每批的提交说明与本文件，
> 不产生源文件；其余组件 C2–C5、C7–C10 与 C12 全部落在下表（及 C12 的落点表）列出的既有文件上，本 spec 不新建文件。

> 规则缩写：`AS`=`no-as-never`、`ANY`=`no-any`、`DEF`=`no-default-export`、`UNU`=`no-unused-vars`、`CON`=`no-console`、`EQ`=`eqeqeq`。六类合计 82 文件 / 314 处；第七类 `EXT`（`R-1-CM-TYPE-4`）另计 37 处 / 19 文件，落点见 C12 的落点表，不并入下表的分包处数。

#### `dsh-cost-panel`（11 文件 / 19 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `src/client/components/panels/anchor.ts` | UNU 1 | 参数 `margin` → `_margin` |
| `src/client/components/settings/cost-panel-settings-card.tsx` | DEF 1 | 删 `export default` 行（C7） |
| `src/client/components/settings/provider-panel.tsx` | EQ 1 | `!=` → `!==`（两侧均 `string \| undefined`，无需转换） |
| `src/client/components/settings/register.ts` | AS 2 | **M1**（已实测零断言：闭包捕获 `scope` + `isTranslate` 守卫） |
| `src/host/balance/http.ts` | UNU 1 | `catch (error)` 未使用 → 省略绑定 `catch {` |
| `src/host/tools.ts` | AS 2 | **M3**（`defineTool` 的 schema/handler 面） |
| `tests/client/client-inject.spec.ts` | AS 2 | M2（快照替身补具名字段，含 `Map` 值类型） |
| `tests/host/apply.spec.ts` | AS 4 | M2（`unknown` → 具名 `ToolDefinition` / `JsonSchemaNode` / `render` 签名） |
| `tests/host/harness-providers.spec.ts` | AS 2 | M2（`'zai'` 落 `PanelProviderId`；`() => {}` 落具名签名） |
| `tests/host/tools.spec.ts` | AS 2 | **A**（删后 typecheck 0 报错） |
| `tests/stubs/dsh-scope.ts` | ANY 1 | 构造器 `..._args: any[]` → `..._args: unknown[]` |

#### `dsh-figma-mcp`（8 文件 / 22 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `src/client/components/settings/figma-mcp-settings-card.tsx` | DEF 1 | 删默认导出 |
| `src/host/tool-registry.ts` | AS 2 | **M3**（`ParameterSchemaSpec` 适配 + `PRE_EXECUTE` 中间件具名面） |
| `tests/client/components/settings/register.spec.ts` | AS 3 | M2（快照补 `revision`） |
| `tests/host/routes.spec.ts` | AS 10 | **M4**（Node `ServerResponse` 面 → 候选表 CAND-2） |
| `tests/host/tool-registry.spec.ts` | AS 1 | **A** |
| `tests/host/index.spec.ts`（终态路径） | AS 1 | **A** |
| `tests/shared/protocol.spec.ts` | UNU 3 | 删 3 个未使用类型导入 |
| `tests/stubs/dsh-scope.ts` | ANY 1 | `any[]` → `unknown[]` |

#### `dsh-git-worktree`（20 文件 / 133 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `src/client/components/base/worktree-manager-modal.tsx` | EQ 1 | `==` → `===`（见 C8 的转换要求） |
| `src/client/fork-entry-menu.ts` | CON 2 | **S3**：`console.debug` → `opts.onDiagnostic?.(...)`，缺省静默。**下游 `spec-standard-shared-surface` 在同一文件另有改动**：`ctx.locale.bind('dsh-git-worktree')` 改 `ctx.locale.bind(NS)` 并 import `NS`（链 B，功能性断点）。分工：本 spec 只换日志出口，bind 目标归它 |
| `src/host/commands.ts` | ANY 6 | **类别 B 外部入口 4 处**（`invocation` / `agent.session` 具名结构面 + 逐字段收窄）+ **类别 C 2 处**（`ctx.commands` 具名服务面、`result.worktree` 具名结果面） |
| `src/host/manager.ts` | AS 1, CON 1, UNU 2 | AS→**A**；CON→**S2**（`createWorktreeManager({ warn? })` 注入）；UNU→`dirName: _dirName` + `sourceSessionId` 删除 |
| `src/host/tools.ts` | AS 3 | **A** |
| `src/host/workspace.ts` | CON 1 | **S2**（删 `console.warn` 回退，`HookContext.logger` 保持可选、缺失即静默） |
| `src/index.ts` | CON 1 | **S1**（直调 `ctx.logger.warn`） |
| `tests/client/badge.spec.tsx` | ANY 1 | C（投影字面量落具名投影类型） |
| `tests/client/client-index.spec.ts` | ANY 35, AS 3 | C（`apply(ctx as any)` → 具名替身面 + `satisfies`）+ M2（`retainedBy` 等字段） |
| `tests/client/fork-entry-actions.spec.ts` | AS 1 | **A** |
| `tests/client/legacy-menu.spec.tsx` | ANY 1 | C（`(gated.ctx as any).configForms` → 具名面） |
| `tests/client/session-lookup.spec.ts` | AS 1 | **M4 邻近**（`Context` → `WorktreeClientContext`，属本包具名面，M2） |
| `tests/client/components/settings/settings-register.spec.tsx` | AS 1, UNU 1 | M2（`unknown` → `ReactNode`）+ 删未使用变量 `cardMeta` |
| `tests/host/commands.spec.ts` | ANY 41 | C（`Record<string, any>` ×2 → 具名记录；`(def: any)` / `'cmd-test' as any` → 具名面） |
| `tests/host/manager.spec.ts` | ANY 1 | C |
| `tests/host/output-schema.spec.ts` | AS 2 | **A** |
| `tests/host/smoke.spec.ts` | AS 3 | **M4**（Node 面 → CAND-2） |
| `tests/host/tools.spec.ts` | AS 10 | **A** |
| `tests/host/index.spec.ts`（终态路径） | ANY 13 | C（`vi.fn((input: any)` / `let mockCtx: any` / `handler: any` → 具名面） |
| `tests/stubs/dsh-scope.ts` | ANY 1 | `any[]` → `unknown[]` |

#### `dsh-open-in-editor`（10 文件 / 40 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `src/client/index.ts` | AS 4 | **M1** ×2（设置卡座位 2 处 + 自建菜单槽 `register(meta, seat)` 2 处；meta/seat 均已有具名类型）。**下游 `spec-standard-shared-surface` 在同一文件另有改动**：删 `OPEN_IN_EDITOR_NS`、`LocaleNamespaceMap` 接口键改新 `NS`、`NATIVE_WS_ROW_MENU_SLOT` 的 re-export 改指共享包（链 A/B）。分工：本 spec 只做类型收窄，常量来源与命名空间归它 |
| `tests/client/client-index.spec.ts` | AS 1 | M2（ctx 替身具名面） |
| `tests/client/components/menu/service-face.spec.tsx` | AS 2 | **A** |
| `tests/client/components/menu/service.spec.ts` | AS 1 | **A** |
| `tests/client/session-path.spec.ts` | AS 3 | **A** |
| `tests/client/components/settings/settings-card.spec.tsx` | AS 20 | M2（`FakeScope` 补 `SettingsScopeFace` 成员；`mutateMock` / `translate` 用具名签名） |
| `tests/host/command-core.spec.ts` | AS 4 | M2（`42 as never` / `null as never` → 保持非法输入语义的具名面，见 M2 的「负面输入」子判据） |
| `tests/host/commands.spec.ts` | AS 2 | M2（`unknown` → `Context` 具名面；`Record<string, unknown>` 补命令定义成员） |
| `tests/host/open-list.spec.ts` | AS 2 | M2（ctx / 命令返回具名面） |
| `tests/smoke.spec.ts` | AS 1 | M2（ctx 替身具名面） |

#### `dsh-session-notification`（8 文件 / 50 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `src/client/index.ts` | AS 2 | **M1**（`NotificationsSection` props `{notificationsSettings, t}`） |
| `src/client/notifications-section.tsx` | DEF 1 | 删默认导出 |
| `src/host/host-events.ts` | UNU 1 | 参数 `approvalId` → `_approvalId` |
| `tests/client/alpha2-compat.spec.ts` | AS 1 | **A** |
| `tests/client/client-inject.spec.ts` | AS 2 | M2（ctx 替身具名面） |
| `tests/client/settings.spec.tsx` | AS 1 | M2（`createElement` 的 props 具名面） |
| `tests/host/host-events.spec.ts` | AS 2 | **A**（同时消掉全仓唯一一处 `as unknown as never`） |
| `tests/host/voice-endpoint.spec.ts` | AS 40 | **M4**（Node `IncomingMessage`/`ServerResponse` → CAND-1） |

#### `dsh-ui-plus`（4 文件 / 7 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `src/client/index.ts` | AS 1 | **A**（删后 typecheck 0 报错） |
| `src/client/components/settings/ui-plus-settings-card.tsx` | DEF 1 | 删默认导出 |
| `tests/client/components/settings/register.spec.ts` | AS 3 | **A** |
| `tests/smoke.spec.ts` | AS 2 | M2（`{effect, fiber}` 具名 ctx 面） |

#### 仓根 `scripts/`（2 文件 / 4 处）

| 文件 | 规则（处数） | 手法 |
| --- | --- | --- |
| `scripts/check-repo.mjs` | UNU 1 | 删未使用导入 `readJson` |

## System Flows

### 单处断言的处置流程（每处跑一遍）

```mermaid
graph TD
  Start[一处 as never] --> Del[删掉断言 跑该包 typecheck]
  Del -->|退出码 0| A[类 A 直接删除 记录断点: 无]
  Del -->|报错| Judge{报错里点名的目标类型是谁的}
  Judge -->|平台组件 props 或共享座位面| M1[M1 具名 props 加单一收窄点]
  Judge -->|平台 defineTool 的 schema 或 handler| M3[平台工具定义面适配]
  Judge -->|node http 的 IncomingMessage 或 ServerResponse| M4{能否改成具名断言}
  M4 -->|实测 TS2352 不能| Cand[进候选表 CAND 交裁决]
  Judge -->|本包具名接口 或 宿主 Context 或 React 面| M2[替身具名面 或 最小结构接口]
  M1 --> Verify[跑 typecheck 与 test]
  M2 --> Verify
  M3 --> Verify
  Verify -->|全绿| Done[写提交说明的断点与手法]
  Verify -->|仍有错| Stop[停手 进候选表 不得加回断言]
```

**流程层决策**：判据不看「文件在 src 还是 tests」，只看「删掉后报错点名的目标类型归谁」——这是唯一能让实施者在现场不凭感觉分类的判据。`M4` 的第一分支必须实跑（`res as ServerResponse` 实测 `TS2352`），不许凭印象断言「具名断言应该行」。

### 日志出口的三分流程

```mermaid
graph TD
  C[一处 console] --> Has{所在模块能拿到 ctx 吗}
  Has -->|能| S1[S1 直调 ctx.logger 删回退分支]
  Has -->|不能 但是宿主半区| S2[S2 出口由调用方注入 缺省 no-op]
  Has -->|客户端半区 无 logger 服务| S3[S3 注入 onDiagnostic 缺省静默]
  S1 --> Check{原回退分支被测试断言过吗}
  S2 --> Check
  S3 --> Check
  Check -->|是| Fix[改断言目标 保留用例与条数]
  Check -->|否| Keep[不动测试]
  Fix --> Log[提交说明登记出口变化]
  Keep --> Log
```

**实测受影响用例 3 个**：`dsh-git-worktree/tests/host/workspace.spec.ts` 的「⑧ logger 缺失时 console.warn 兜底」、`dsh-git-worktree/tests/client/fork-entry-menu.spec.tsx` 的 `F1b` 与 `F1c`（两处都 `vi.spyOn(console, 'debug')` 并断言调用次数）。三者的断言目标改为新出口（分别为「静默且不抛」、`onDiagnostic` 调用 1 次、`onDiagnostic` 被调用），用例与断言条数不变。

### 批次流水线

```mermaid
graph LR
  P[开工前重采该包六条读数] --> A1[先做 A 类 删断言]
  A1 --> M[再做 M 类 逐处判决]
  M --> L[最后做默认导出 未使用 eqeqeq]
  L --> G[console 批 单独一节]
  G --> V[typecheck 加 test 加 lint 三读数]
  V -->|读数只降不升| Commit[一包一提交]
  V -->|有升| Rollback[就地修到单调下降]
```

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 表 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | `no-as-never` 零命中 | C1 判定阶梯、C2 M1、C3 M2、C4 M3、C5 M4 | Modified Files 82 文件表 | 单处处置流程 |
| 1.2 | 删后零报错即删（19 文件 / 45 处） | C1（A 类） | A 类清单 | 流程首分支 |
| 1.3 | 报错先修替身/调用点 | C2 / C3 / C4 | M1/M2/M3 契约 | 流程中段 |
| 1.4 | 需改签名进候选表 | **C6 候选表** | CAND-1 / CAND-2 | 流程停手分支 |
| 1.5 | 断点写入提交说明 | C10 批次台账 | 断点词表（四层） | 批次流水线 |
| 1.6 | `as unknown as` 不增（基线 300） | C1 禁止项 | 反作弊断言 | 每批核对 |
| 1.7 | `src/**` 19 处清零且导出面不变 | C2 / C4 / C5 | src 9 文件表 | 流程 |
| 2.1 | `no-any` 零命中 | C7 三类落点 | any 分表 | — |
| 2.2 | catch 变量 → unknown | C7 类别 A | 实测 0 处的条件条款 | — |
| 2.3 | 外部数据入口校验后收窄 | C7 类别 B | `commands.ts` 具名面 | — |
| 2.4 | 其余 → 具体接口 | C7 类别 C | 5 形态分表 | — |
| 2.5 | 不引工具库/不开开关 | Boundary Out of Boundary | — | — |
| 2.6 | git-worktree 完成后 typecheck 0、测试数不变 | C10 | 批次台账 | 批次流水线 |
| 3.1 | `no-default-export` 零命中 | C8 | 8 行删除表 | — |
| 3.2 | 已有具名导出则只删默认导出行 | C8 | 引用点排查结论 | — |
| 3.3 | 仅默认导出者补具名并改引用 | C8 | 实测 0 处（条件条款） | — |
| 4.1 | `no-unused-vars` / `eqeqeq` 零命中 | C9 语言形态 | 16 + 2 处表 | — |
| 4.2 | 函数参数 `_` 前缀；catch 省略绑定 | C9 | F6 探针结论 | — |
| 4.3 | 变量/导入直接删 | C9 | F6 探针结论 | — |
| 4.4 | `==` 改 `===` 前先显式转换 | C9 | 2 处逐处说明 | — |
| 4.5 | 无效选项保留并登记（`dirName`） | C9 + C10 | 报告条目 | — |
| 5.1 | `no-console` 零命中 | C10 ConsoleSink | 7 文件 / 8 处表 | 日志三分流程 |
| 5.2 | 有 ctx 直调 `ctx.logger` | C10 S1 | 3 处 | 流程 |
| 5.3 | 无 ctx 由调用方提供出口 | C10 S2 | 3 处 + 2 个接线点 | 流程 |
| 5.4 | 客户端半区可注入且缺省静默 | C10 S3 | `ForkEntryMenuOptions.onDiagnostic?` | 流程 |
| 5.5 | 线索改由注入出口承载 | C10 | 三处诊断语义表 | 流程 |
| 5.6 | `tests/**` 与 `scripts/` 不属判定面 | C10 | 判定面声明 | — |
| 6.1 | typecheck 全绿 | C10 批次台账 | 三读数 | 批次流水线 |
| 6.2 | 测试通过数不变 | C10 | 三读数 | 批次流水线 |
| 6.3 | 不跑 install/build/全量 test | Allowed Dependencies | — | — |
| 6.4 | 不改判据与配置 | Boundary Out of Boundary | — | — |
| 6.5 | 用例与断言条数不变（3 个 console 用例除外） | C10 + 日志流程 | 3 个用例清单 | 日志三分流程 |
| 6.6 | 注释最小事实修正 | Boundary + C10 | 失真清单 | — |
| 6.7 | 基线开工前重采 | C10 | 重采命令 | 批次流水线 |
| 6.8 | 验收命令形态 ≤40 行带退出码 | Testing Strategy | 命令块 | — |
| 6.9 | 注释面非回归（两族计数不升） | C10 / C11 | `pnpm lint` 两族计数 | 收尾 |
| 7.1 | 九包批次 | C10 | 批次表 | 批次流水线 |
| 7.2 | 每批提交说明含读数与断点 | C10 | 断点词表 | 批次流水线 |
| 7.3 | 读数只降不升 | C10 | 单调下降门 | 批次流水线 |
| 7.4 | 每批三项只读核对 | Testing Strategy | 命令块 | — |
| 7.5 | 收尾六读数同时成立 | Testing Strategy | 收尾命令 | — |
| 7.6 | 用 structure 终态路径 | File Structure Plan | 2 处终态路径 | — |
| 8.1 | `R-1-CM-TYPE-4` 归零（余 1 处例外） | C12 | `check:repo` 的 `imports` 段 | 批次流水线 |
| 8.2 | `imports` 段读数 40 → 4 | C12 | 段读数 | 批次流水线 |
| 8.3 | 只改扩展名、不动符号与形态 | C12 边界 | diff 复核 | 每批 |
| 8.4 | 非 TS 模块按例外登记 | C12 例外清单 | 交付说明 | 每批 |
| 8.5 | 逐包 typecheck 0 + 测试数不变 | C12 / C11 | 三读数 | 每批 |
| 8.6 | 不新建/删除文件、不改路径 | C12 边界 | `git status` | 每批 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 DispositionLadder | 判定口径 | 五类手法的判据与禁止项 | 1, 2 | — | 文档 + 判据表 |
| C2 M1 CrossPackageSeam | client 生产面 | 注册点把 props 传给平台组件时的收窄 | 1.3, 1.7 | 平台组件 props 面（P0） | State |
| C3 M2 DoubleFace | tests | 替身的具名结构面 | 1.3 | 被测模块导出面（P0） | Service |
| C4 M3 PlatformToolFace | host 生产面 | 作者期 schema → 平台期 spec | 1.3, 1.7 | `dsh-tools` schema（P0） | Service |
| C5 M4 NodeHandlerFace | host 生产面 + tests | Node 处理面收窄（候选） | 1.3, 1.4 | `node:http`（P0） | Service |
| C6 SignatureCandidateTable | 交付物 | 需改公开签名的条目与论证 | 1.4 | 作者裁决（P0） | 文档 |
| C7 AnyLanding | 混合 | 三类 `any` 落点处置 | 2 | 宿主服务面（P1） | Service |
| C8 DefaultExportRemoval | 全仓 | 删除 8 行默认导出 | 3 | — | — |
| C9 LanguageForm | 全仓 | 未使用变量/参数与 `==` | 4 | `no-underscore-identifier`（P0） | — |
| C10 ConsoleSink | host + client | 日志出口三分与接线 | 5 | cordis `ctx.logger`（P0）、客户端无 logger（P0） | Service, State |
| C11 BatchLedger | 交付流程 | 批次、读数、断点台账 | 6, 7 | oxlint / tsc / vitest（P0） | Batch |
| C12 RelativeImportExt | 全仓（`src/**` + `tests/**`） | 第七类：相对导入的扩展名归一 | 8 | `check-repo` 的 `imports` 段（P0） | — |

### C1 DispositionLadder（判定口径）

| 字段 | 细节 |
| --- | --- |
| Intent | 每处逃逸归哪类、允许哪些收窄手段、何时停手 |
| Requirements | 1.2, 1.3, 1.6, 2.2–2.5 |

**Responsibilities & Constraints**

- 判据只看「删掉断言后 typecheck 报错点名的目标类型归谁」，不看文件位置。
- 收窄阶梯：① 零断言（结构匹配 / `satisfies` / 闭包捕获已具名值 / 类型守卫）→ ② 具名断言 `as <具名类型>`（单一适配函数内，附断点说明）→ ③ 停手进候选表。
- **禁止**：`as never`、`as unknown as X`、为消错改业务逻辑、为消错改编译开关。

| 手法 | 判据（实测可判定） | 允许的收窄 | 落点 |
| --- | --- | --- | --- |
| A 多余断言 | 删后该包 typecheck 退出码 0 | 无（直接删） | 19 文件 / 45 处 |
| M1 跨包值边界 | 报错为 `TS2769` 且位置在 `createElement(...)` / 槽 `register(...)` | 具名 props 面 + 闭包捕获 + 类型守卫；退路为单点具名断言 | 4 文件 / 10 处 |
| M2 替身面 | 报错点名为**本包**具名接口、宿主结构面或 React props | `satisfies` 具名面 / 最小结构接口 / 补成员 / 具名签名 | 21 文件 / 67 处 |
| M3 平台工具面 | 报错点名为 `ParameterSchemaSpec` / `ToolRunContext` / `defineTool` 的 handler | 定义处 `as const satisfies ParameterSchemaSpec` + 具名适配函数 | 2 文件 / 4 处 |
| M4 Node 面 | 报错点名为 `IncomingMessage` / `ServerResponse` | 无（`TS2352` 证明具名断言不可行）→ 候选表 | 3 文件 / 53 处 |

**Implementation Notes**：A 类的 45 处排每批最前（零风险先落）；M4 排在最后（要裁决）。

### C2 M1 CrossPackageSeam（跨包值边界）

| 字段 | 细节 |
| --- | --- |
| Intent | 注册点把槽位注入面转换成平台组件的具名 props |
| Requirements | 1.3, 1.7 |
| Contracts | State |

**Responsibilities & Constraints**

- 注入面（平台展开 `inject()` 的结果）与卡 props 之间的**键名映射仍留在注册点**（既有语义，不改）。
- 收窄只能发生在**一个**函数里；该函数之外不得出现断言。

##### Service Interface

```typescript
/** 槽位注入面：平台把 inject() 返回值整体展开为组件 props。本包只声明它真正消费的键。 */
interface SettingsCardSeatProps {
  t?: unknown
}

/** 具名守卫：平台注入的翻译函数与本包具名 props 之间的唯一收窄点。 */
function isTranslate(value: unknown): value is CostPanelSettingsCardProps['t'] {
  return typeof value === 'function'
}

/** 座位组件：scope 由注册点闭包捕获（注册点已有具名类型），t 经守卫收窄。 */
function CostPanelSettingsCardSeat(props: SettingsCardSeatProps): ReactNode {
  if (!isTranslate(props.t)) return null
  return createElement(CostPanelSettingsCard, { scope, api: deps.getApi(), t: props.t })
}
```

- **前置条件**：注册点已持有具名 `scope`（`configForms.get<T>(NS)` 的返回值）。
- **后置条件**：卡拿到的 props 全部具名；`createElement` 的重载选择由类型系统决定，无需断言。
- **不变量**：props 键名映射结果与改造前逐键相同（`openInEditorSettings` / `notificationsSettings` / `subsessionSettings` / `scope` + `t`）。
- **行为差异（显式决策）**：守卫失败时返回 `null`（不渲染）。原形态会带 `t=undefined` 渲染并在卡内崩；新形态 fail-closed。生产路径上 `t` 恒由槽位 `locale` 座位注入，不可达。

**Implementation Notes**

- 已实测：`dsh-cost-panel/src/client/components/settings/register.ts` 按此形态改完 `typecheck` 退出码 0（research F4）。
- `open-in-editor` 的第二处（自建菜单槽 `register(meta, seat)`）落点不同：`meta` 与 `seat` 都已有具名类型（`OpenInAppMenuSlotMeta` / `OpenInAppMenuSeatProps`），收窄点是「把它们显式喂给 `register` 的泛型位」；若平台泛型不可达，落单点具名断言（rung 2）。

### C3 M2 DoubleFace（测试替身面）

| 字段 | 细节 |
| --- | --- |
| Intent | 让替身与被调面之间的契约由编译器检查 |
| Requirements | 1.3 |

**Responsibilities & Constraints**

- 替身只声明**被测代码真正用到的成员**；不许把整个平台类型抄进测试。
- 子判据：① 目标面是本包导出的具名接口 → 替身直接声明为该类型（或 `satisfies`）；② 目标是宿主结构面（`Context` / `WorktreeClientContext`）→ 声明最小结构面并 `satisfies`；③ 目标是 React 组件 props → 用具名 props 类型；④ **负面输入用例**（如 `name: 42`）→ 不物化成非法类型，改用「具名面 + 运行时注入非法值」的形态（先按合法类型建立对象，再以 `Reflect.set` 之外的既有写法喂非法值；若不可行，落单点具名断言并注明这是负面输入）。

##### Service Interface

```typescript
/** 窄调用面：只声明被测函数真正读到的 ctx 成员。 */
interface ApplyCtxLike {
  effect(run: () => (() => void) | void, label?: string): () => void
  locale: { register(ns: string, dict: Readonly<Record<string, unknown>>): () => void }
}

const ctx = { effect, locale } satisfies ApplyCtxLike
apply(ctx)
```

- **前置条件**：被测函数的参数面可被结构面满足。
- **后置条件**：`as never` 消失且断言条数不变。
- **不变量**：替身驱动的用例覆盖与断言内容不变。

### C4 M3 PlatformToolFace（平台工具定义面）

| 字段 | 细节 |
| --- | --- |
| Intent | 把作者期 schema / handler 显式转成平台期类型 |
| Requirements | 1.3, 1.7 |

**Responsibilities & Constraints**

- 定义处的 `parameters` 与 `output` 以 `as const satisfies ParameterSchemaSpec` 固定字面量（保住 `const S` 推断）。
- 「作者期 → 平台期」的转换收在一个具名适配函数里；函数体允许**一处**具名断言（rung 2），并注明断点。

##### Service Interface

```typescript
/** 作者期 schema → 平台期 spec 的具名适配点（唯一允许收窄的位置）。 */
function toParameterSpec(authoring: ParameterSchema): ParameterSchemaSpec
```

- **前置条件**：`ParameterSchema` 的 `required: true` 与 `ParameterPropertySpec` 的 `required?: true` 语义一致（实测两者都存在该字段）。
- **后置条件**：`defineTool({ parameters: spec, output, execute })` 的 `S`/`O` 能被推断出，`execute` 的 `args` 不再是 `Record<string, unknown>`。
- **不变量**：运行时 schema 的 JSON 投影逐字不变（`parameterSchemaSpecToJsonSchema` 的输出必须与改造前 `assertSupportedJsonSchema` 通过的那份一致）。

**Implementation Notes**

- **风险最高的一类**：实施期第一个动作是 spike（只改一个工具定义，跑 typecheck + 该包 test），决定走「`satisfies` + 泛型透传」还是「具名适配函数」；两者都失败则进候选表。

### C5 M4 NodeHandlerFace（Node 处理面）

| 字段 | 细节 |
| --- | --- |
| Intent | 让 handler 的参数面等于它真正读写的成员，从而替身无需断言 |
| Requirements | 1.3, 1.4 |
| Contracts | Service |

##### Service Interface

```typescript
/** 处理器真正读取的请求面。 */
interface VoiceRequestLike {
  method?: string
  url?: string
}

/** 处理器真正写入的响应面。 */
interface VoiceResponseLike {
  writeHead(code: number, headers?: Record<string, string | number>): void
  end(chunk?: unknown): void
}

export function createVoiceHandler(opts?: VoiceEndpointOptions):
  (req: VoiceRequestLike, res: VoiceResponseLike) => Promise<void>
```

- **前置条件**：模块只用到这些成员（`voice-endpoint.ts` 实测只用 `method` / `url` / `writeHead` / `end`）。
- **后置条件**：53 处替身断言可整体删除。
- **不变量**：把该 handler 交给 `ctx.webServer.register`（期望 `(req: IncomingMessage, res: ServerResponse) => void`）仍然成立——参数位置逆变，`IncomingMessage` 是 `VoiceRequestLike` 的子类型，故实参兼容。
- **状态**：**待作者裁决**（C6 CAND-1 / CAND-2）。未获批准前该批挂起，不得改回 `as never`。

### C6 SignatureCandidateTable（需改公开签名候选表）

| 字段 | 细节 |
| --- | --- |
| Intent | 把唯一一类无法在「只改替身/调用点」范围内消解的断点交给作者 |
| Requirements | 1.4 |

##### 候选表（交作者裁决）

| 编号 | 模块 | 现签名 | 建议签名 | 触及处数 | 兼容性论证 | 备选方案 |
| --- | --- | --- | --- | --- | --- | --- |
| CAND-1 | `dsh-session-notification/src/host/voice-endpoint.ts` 的 `createVoiceHandler` | `(req: IncomingMessage, res: ServerResponse) => Promise<void>` | `(req: VoiceRequestLike, res: VoiceResponseLike) => Promise<void>` | 40 处（1 个 spec） | 参数逆变：`IncomingMessage`/`ServerResponse` 结构上满足入参面，平台注册处零改动；运行时零变化 | 测试改用真实 `IncomingMessage(new Socket())` / `ServerResponse(req)` + `vi.spyOn`，零 src 改动但装配面重写 |
| CAND-2 | `dsh-figma-mcp/src/host/routes.ts`、`dsh-git-worktree/src/host/routes.ts` 的路由 handler 面 | 各 `(req: IncomingMessage, res: ServerResponse) => Promise<void>` | 同上（各包一个具名 `*RequestLike` / `*ResponseLike`） | 13 处（2 个 spec） | 同上 | 同上 |
| CAND-3（已判定无需裁决） | `dsh-git-worktree/src/host/manager.ts` 的 `createWorktreeManager` | `{ git, dirName? }` | `{ git, dirName?, warn? }`（**可选**扩参） | 1 处 console | 可选参数，既有调用点与测试字面量零改动 | — |
| CAND-4（已判定无需裁决） | `dsh-git-worktree/src/client/fork-entry-menu.ts` 的 `mountForkEntryMenu` | `(opts: ForkEntryMenuOptions)` | 增可选 `onDiagnostic?` | 2 处 console | 可选字段，既有调用点零改动；3 个用例的断言目标随之改（需求 6.5） | — |

**停手条件**：若作者否决 CAND-1/CAND-2，则这两批**不提交**、需求 1.1 记为未达成并报告阻塞点；不得以 `as never` 或 `as unknown as` 恢复。

### C7 AnyLanding（`any` 三类落点）

| 字段 | 细节 |
| --- | --- |
| Intent | 按落点给出收窄方式，而不是一律换 `unknown` |
| Requirements | 2.1–2.6 |

| 类别 | 落点 | 处数 | 处置 | 样本 |
| --- | --- | --- | --- | --- |
| A | `catch` 变量 | **0** | 改 `unknown` 后收窄（条件条款） | 实测无；`http.ts:62` 属未使用 catch 参数 |
| B | 外部数据入口 | 4（1 文件） | 具名结构面 + 逐字段收窄 | `commands.ts`：`invocation`、`agent.session.header.cwd`、`agent.session.id` |
| C1 | 替身实参 `as any` | 80 | 具名替身面 + `satisfies` | `apply(ctx as any)`×35、`manager as any`、`gated.ctx as any` |
| C2 | 参数/字段 `any` 注解 | 11 | 具名签名或结构面 | `vi.fn((input: any)`、`let mockCtx: any`、`(def: any)` |
| C3 | `Record<string, any>` | 3 | `Record<string, <具名值类型>>` | `makeMockManager(overrides)`、`registeredHandlers` |
| C4 | 其它 `as any` | 3 | 具名服务面 / 具名结果面 | `(ctx as any).commands`、`result.worktree as any`、`payload as any` |

##### Service Interface

```typescript
/** 宿主注入的命令服务面（cordis Context 不携带注入服务属性，故自持结构面）。 */
interface CommandsServiceLike {
  register(definition: WorktreeCommandDefinition): () => void
}

/** 宿主传入的命令调用面（外部数据入口：只声明被读的字段，全部可选）。 */
interface CommandInvocationLike {
  rawInput: string
  agent?: {
    session?: {
      id?: string
      cwd?: string
      header?: { cwd?: string }
    }
  }
}
```

- **前置条件**：字段名与宿主实际投递的形状一致（以现有运行期代码的读取路径为准）。
- **后置条件**：`commands.ts` 的 6 处 `any` 消失，且 `handler` 的入参由具名结构面承接。
- **不变量**：字段缺失时的降级路径逐字不变（`??` 链与 `typeof === 'string'` 判断保留）。

### C8 DefaultExportRemoval

| 字段 | 细节 |
| --- | --- |
| Intent | 删掉 8 行默认导出 |
| Requirements | 3.1–3.3 |

- 8 处全部已有同名具名导出，且**零默认导入方**（research F7），故动作是「删该行」，不动引用点。
- 若实施期发现某处出现默认导入方（例如上游 comments 批次新增），改为「补具名 + 改引用点」（需求 3.3）。

### C9 LanguageForm（未使用变量与参数、`==`）

| 字段 | 细节 |
| --- | --- |
| Intent | 16 处未使用 + 2 处 `==` 清零，且不踩 `no-underscore-identifier` |
| Requirements | 4.1–4.5 |

| 落点 | 处数 | 形态 |
| --- | --- | --- |
| 未使用函数参数 | 3 | `margin` → `_margin`、`dirName` → `_dirName`（保留选项键）、`approvalId` → `_approvalId` |
| 未使用 catch 参数 | 1 | `catch (error)` → `catch {` |
| 未使用变量 | 4 | `sourceSessionId`、`S`、`cardMeta`、`lastBody`（删声明；不得 `_` 前缀） |
| 未使用局部（脚本） | 2 | `CELL`、`last`（删声明） |
| 未使用导入 | 6 | `readJson`、`FigmaMcpStatusResponse`/`FigmaMcpTestRequest`/`FigmaMcpTestResponse`、`registerPluginsSettingsCard`、`CatalogEntryLike` |
| `==` / `!=` | 2 | `provider-panel.tsx` 的 `!=`（两侧 `string \| undefined`，直接换 `!==`）；`worktree-manager-modal.tsx` 的 `==`（两侧为同一字面量联合或 `null`，换 `===` 前先确认不会把 `undefined` 分支行为从「相等」变「不等」，必要时先显式判 `=== null \|\| === undefined`） |

- **`dirName` 的额外登记**：实测该选项在 `createWorktree()` 内未被读取（`DIR_NAME` 常量硬编码），属真实缺陷；本 spec 只标注忽略并登记，不改行为（需求 4.5）。

### C10 ConsoleSink（日志出口三分）

| 字段 | 细节 |
| --- | --- |
| Intent | `src/**` 无 `console.*`，且每条被移除的日志有明确去向 |
| Requirements | 5.1–5.6 |
| Contracts | Service, State |

| 子情形 | 文件 | 处置 | 去向 |
| --- | --- | --- | --- |
| S1 有 ctx | `git-worktree/src/index.ts`（`warn` 闭包） | 直调 `ctx.logger.warn(msg, err)`，删「取不到就回退」 | cordis logger |
| S2 无 ctx（工厂/纯函数） | `git-worktree/src/host/manager.ts`（`create()` 内告警）、`git-worktree/src/host/workspace.ts`（`HookContext.logger` 可选） | 出口由调用方提供：`createWorktreeManager({ warn? })`（组合根 `index.ts:148` 接线）、`HookContext.logger?` 保留可选但删 console 回退（缺失即静默） | 组合根注入 |
| S3 客户端半区 | `git-worktree/src/client/fork-entry-menu.ts`（2 处 `console.debug`） | `ForkEntryMenuOptions.onDiagnostic?: (msg: string, detail?: unknown) => void`，缺省静默；组合根 `client/index.ts` 不接线 | 注入回调 |

**Responsibilities & Constraints**

- 客户端半区**不得**新增 console，也不得假装有 logger（平台 client runtime 无该服务，research F8）。
- S2 的「保留可选、缺失即静默」是刻意的：把 `logger` 变必填会让 `workspace.spec.ts` 里 15 处 `registerWorkspaceHooks({ get })` 字面量全部报错，等于用签名变更换读数——超出本 spec 边界。

**Implementation Notes**

- `cache-store` 的 console 回退在生产路径不可达（唯一调用方恒传 `warn`），故改默认值不改变生产行为。
- 3 个断言 console 的用例按「日志三分流程」改断言目标，用例数不变。

### C11 BatchLedger（批次与读数台账）

| 字段 | 细节 |
| --- | --- |
| Intent | 每批可核对、可回滚、读数单调 |
| Requirements | 6, 7 |
| Contracts | Batch |

| 批 | 包 | 处数 | 预估子提交 | 备注 |
| --- | --- | --- | --- | --- |
| T-B3 | `dsh-ui-plus` | 7 | 1 | 含 src A 类 1 处 |
| T-B4 | `dsh-cost-panel` | 19（+ `EXT` 13） | 3 | 含 M1 样板（已实测）与 **M3 spike**（本包 2 处，T-B5 复用其结论）；`EXT` 13 处 / 6 文件 |
| T-B5 | `dsh-figma-mcp` | 22（+ `EXT` 1） | 2 | 含 M3 推广（复用 T-B4 的 spike 结论）与 CAND-2；`EXT` 的唯一 1 处是 `.mjs` 脚本导入，只登记不改 |
| T-B7 | `dsh-open-in-editor` | 40 | 3 | 含 M1 第二形态（槽 register） |
| T-B8 | `dsh-session-notification` | 50 | 3 | 含 CAND-1（40 处集中一处） |
| T-B9 | `dsh-git-worktree` | 133（+ `EXT` 23） | 4 | 最大批：A 类 → `any`（99）→ console 与未使用 → AS 余项 → `EXT` 23 处 / 12 文件 |
| T-B9 附带 | `scripts/check-repo.mjs` | 4 | — | 不单独提交，随 T-B9 同一提交落地（与需求 7.1 的「随所属包批次处理」一致） |

**单调下降门**：每批提交前重采六条读数，任一规则上升即就地修，不提交。

**测试基线来源**：T-B0（任务 1.1）逐包跑 `pnpm -C packages/<pkg> test` 采集通过/跳过数，形成「包 → 通过数/跳过数」基线表；每批的「测试通过数与基线一致」只认这张表。

**挂起规则**：T-B5/T-B8/T-B9 各含一个 M4 子块；候选表裁决未到时该包**整批不提交**（改动留在工作区，不得压过后续批，也不得改回断言），未达成项进收尾报告。批次本身不并行——全仓单次读数是共享资源，并发会让单调下降门误判。

### C12 RelativeImportExt（第七类：相对导入扩展名归一）

| 字段 | 细节 |
| --- | --- |
| Intent | 把包内相对导入的 `.js` / 无扩展名形态归一为 `.ts` / `.tsx`，只改扩展名 |
| Requirements | 8.1–8.6 |
| Contracts | —（纯文本形态，无运行期接口） |

**判定（与 `check-repo.mjs` 的 `checkImports` 同口径，不另立判据）**

`parseImports()` 抽出文件里所有 `import … from '<specifier>'` / `export … from '<specifier>'` / 动态 `import('<specifier>')`；只有以 `.` 开头的 specifier 进本类判定：

| specifier 形态 | 判定 |
| --- | --- |
| 以 `.ts` / `.tsx` 结尾 | 合规 |
| 以 `.css` / `.json` / `.yml` / `.mp3` / `.png` / `.svg` 结尾 | 本条免判（非 TS 模块） |
| 其它（含 `.js`、`.mjs`、完全无扩展名） | `R-1-CM-TYPE-4` |

注意判定器**不抽** `vi.mock()` / `vi.doMock()` 的目标，也不看注释里的示例路径——这两处即使写着 `.js` 也不进读数，因此**不要顺手改**：改了不会让读数变化，却会让 mock 目标与真实 import 不一致。

**批量替换的边界（需求 8.3 / 8.6）**

1. **先枚举再改**：先 `grep` 出该包的命中行（`from '\..*\.js'` 与 `import('\..*\.js')` 两种形态），逐行确认目标真实文件存在（`ls` 对应 `.ts` / `.tsx`）。不做跨文件正则批量替换——本仓的 `.module.css` 字面量、注释里的示例路径都会被 `sed` 误伤。
2. **后缀按真实文件定**：`.js` → `.ts`；若磁盘上是 `.tsx`（客户端组件），写 `.tsx`。判据是磁盘文件名，不是原 `.js` 的猜测。
3. **只动扩展名**：符号列表、`type` 修饰、缩进、引号形态、动态 `import()` 的括号、行尾分号一律不动；语句位置不动（不合并、不排序、不拆行）。
4. **两种语句形态同法处理**：静态 `import … from` / `export … from` 与动态 `import()` 同属本判定面，逐处核。
5. **不碰 `.d.ts` / `.d.mts`**：把以 `.d.ts` 结尾的 specifier 改写成 `.ts` 会指向不存在的文件。
6. **改完整包三读数**：`pnpm -C packages/<pkg> typecheck`（`allowImportingTsExtensions` 已开；漏写扩展名会报 `TS2835` / `TS2307`）+ `pnpm -C packages/<pkg> test` + `node scripts/check-repo.mjs imports` 的该包条数。

**例外清单（不改，登记；需求 8.4）**

| 处 | 位置 | 为何不改 | 终态 |
| --- | --- | --- | --- |
| `.mjs` 构建脚本导入 | `dsh-figma-mcp/tests/skill-bundle.spec.ts:3` 的 `'../scripts/verify-skill-bundle.mjs'` | 目标是真实 `.mjs` 脚本（同目录有 `verify-skill-bundle.d.mts` 提供类型），改 `.ts` 会指向不存在的文件；而 `R-1-CM-RT-13` 又要求 `scripts/**` 的共享模块保持 `.mjs`——两条条款在这一处不可同时满足，属**条款边界冲突**，只能登记 | `R-1-CM-TYPE-4` 保留 1 处；`imports` 段终态因此是 1，不是 0 |
| 非 TS 资源导入 | `.module.css` / `.css` / `.json` / `.yml` / 音频与图片 | 判定器本就免判 | 无残余 |
| `vi.mock` 目标 | 各包 `tests/**` | 判定器不抽 | 无残余 |

> 关闭条件：由条款维护流程（`docs/规范维护.md` §2）为「测试导入 `scripts/**` 的 `.mjs` 模块」开一个免判形态，或把该脚本的纯函数搬到 TS 侧（那时 `R-1-CM-RT-13` 的判定面同时要改）。两条都不在本 spec、也不在任何现有 spec 的边界内，故本 spec 的验收口径是「36 处改写归零 + 1 处登记例外」，并在收尾报告里点名这一处是**全仓 `check:repo` 归零的最后一块**。

**文件落点（19 文件 / 37 处；路径均为上游 `spec-standard-structure` 的终态）**

| 包 | 文件 | 处数 |
| --- | --- | --- |
| `dsh-cost-panel`（13 处 / 6 文件） | `src/host/pricing-table.ts` | 1 |
| | `src/host/tools.ts` | 2 |
| | `tests/host/pricing-table.spec.ts` | 3 |
| | `tests/host/pricing.spec.ts` | 4 |
| | `tests/host/usage/usage-index.spec.ts` | 1 |
| | `tests/host/usage/usage.spec.ts` | 2（其中 1 处由上游 `structure` 的 S2 顺带改写，开工重采时可能只剩 1 处） |
| `dsh-figma-mcp`（1 处 / 1 文件） | `tests/skill-bundle.spec.ts` | 1（`.mjs` 脚本导入，例外） |
| `dsh-git-worktree`（23 处 / 12 文件） | `src/host/core/management-view.ts` | 2 |
| | `src/host/manager.ts` | 6 |
| | `src/host/workspace.ts` | 1 |
| | `tests/host/core/for-each-ref.spec.ts` | 2 |
| | `tests/host/core/management-view.spec.ts` | 1 |
| | `tests/host/core/repo-root.spec.ts` | 1 |
| | `tests/host/core/worktree-list.spec.ts` | 1 |
| | `tests/host/git.spec.ts` | 1 |
| | `tests/host/manager.spec.ts` | 2 |
| | `tests/host/routes.spec.ts` | 1 |
| | `tests/host/smoke.spec.ts` | 3 |
| | `tests/host/workspace.spec.ts` | 2 |

## Error Handling

### Error Strategy

- **删断言后编译报错**：先按报错修替身/调用点（M1/M2/M3）；无法修则停手进候选表（M4）。不得升级逃逸形态。
- **改完测试挂**：判定为「改到行为」，回滚该处并以更保守的形态重做（例如从「删断言」退到「具名断言」）。
- **读数不降**：先查是否踩了另一条规则（典型：`_` 前缀踩 `no-underscore-identifier`），再查是否改错文件。
- **基线漂移**（上游 comments 批次改过同文件）：以开工前重采值为准，不解释漂移原因、不回溯。

### Error Categories and Responses

| 类别 | 场景 | 响应 |
| --- | --- | --- |
| 可自解 | `TS2769` / `TS2345` / `TS2353` / `TS2739` / `TS2741`（目标为本包具名面） | 按 M1/M2 修替身或调用点 |
| 可自解（有风险） | `TS2322` 于 `defineTool` 面 | 先 spike；`satisfies` 不行落具名适配函数 |
| 需裁决 | `TS2352` 于 `IncomingMessage`/`ServerResponse` | 进 CAND-1/CAND-2，挂起该批 |
| 需上报 | 任何要求改平台包版本、开新编译开关、引入新依赖的改法 | 停下报告，不带入 |
| 需登记 | 注释因删断言而失真、`dirName` 选项无效 | 进交付说明，不夹带修复 |

### Monitoring

不涉及运行时监控。可观测面就是三条命令的读数（lint / typecheck / test）与每批提交说明里的台账。

## Testing Strategy

### 单元/包级（证明只改了类型写法）

- 每批改完跑 `pnpm -C packages/<pkg> test`，通过与跳过数与基线逐包比对（需求 6.2）。
- 反向证据：A 类文件（如 `dsh-git-worktree/tests/host/tools.spec.ts` 10 处）删除断言后，其用例仍须全绿——它们本来就断言在行为上。
- `dsh-cost-panel/tests/host/apply.spec.ts` 里「用真实 `ToolRuntime` 校验 schema」的用例不许删改：它是替身之外的第二证据。

### 集成（跨包契约仍在）

- `dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx`、`tests/index.spec.ts` 一类的「服务面形状」用例改完后仍须全绿（它们证明 M1 的键名映射没变）。
- 四个包的设置卡渲染用例（`settings-card.spec.tsx` / `settings.spec.tsx` / `register-render.spec.tsx`）改完后仍须全绿（M1 的 props 键名不变量）。

### E2E / 门禁（读数级）

```bash
# 仓库根：六条读数（只回条数）
pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts \
  | grep -E 'no-as-never|no-any|no-default-export|no-unused-vars|no-console|eqeqeq' \
  > /tmp/types6.txt; echo "EXIT=$?"; grep -c . /tmp/types6.txt
# 单包 typecheck（只回退出码）
pnpm -C packages/<pkg> typecheck > /tmp/tc-<pkg>.log 2>&1; echo "EXIT=$?"
# 反作弊：as unknown as 计数不增（基线 300，含 1 处 as unknown as never）
grep -rn 'as unknown as ' packages/ | wc -l
# 单包测试（只回尾部）
pnpm -C packages/<pkg> test > /tmp/test-<pkg>.log 2>&1; echo "EXIT=$?"; tail -5 /tmp/test-<pkg>.log
```

收尾除上面四条命令外，另加两条门禁：

1. **第七类读数（需求 8.1 / 8.2）**：`node scripts/check-repo.mjs imports` 的 `R-1-CM-TYPE-4` 由 37（开工重采）降到 1（唯一登记例外），该段由 40 降到 4。
2. **注释面非回归门（需求 6.9）**：`pnpm lint` 的 `dsh(no-plan-coordinate)` 与 `dsh(no-change-history)` 计数须与本 spec 开工值逐项相同（不上升）。理由：本 spec 在需求 6.6 的范围内会改动紧邻注释（删断言后那句事实），而注释两族的终态由上游 `spec-standard-comments` 定；这两族的归零不属本 spec，但把它们改坏属本 spec 的回归。判据是**计数相等**，不是「读数为 0」。

### 验收命令形态（`docs/门禁规范.md` §2 / §4 + roadmap Constraints）

- 输出 ≤ 40 行、必须带退出码；门禁类全文落盘、终端只回退出码与尾部。
- 规划期就把形态写进任务卡，执行期照抄，不现场发明。

## Migration Strategy

```mermaid
graph LR
  R[开工前重采基线与测试基线] --> TB1["T-B1 样板包"]
  TB1 --> TB3["T-B3 最小批"]
  TB3 --> TB4["T-B4 M1 加 M3 spike"]
  TB4 --> TB5["T-B5 到 T-B7 中批"]
  TB5 --> TB8["T-B8 CAND-1"]
  TB8 --> TB9["T-B9 最大批 含脚本"]
  TB9 --> F[收尾六读数与等价性]
```

- **阶段拆分**：先做「零风险 A 类」（T-B1–T-B3 覆盖 15 处），再进 M1（T-B4 已实测样板）与 M3 spike（T-B4 内做，T-B5 复用结论），M4 候选最晚（T-B8）。
- **回滚触发条件**：任一规则读数上升、任一包测试通过数变化、`typecheck` 出现非类型写法的报错。
- **校验检查点**：每批三项读数；T-B4 之后检查 M3 结论（T-B5 依赖它）；T-B8 之前必须拿到 CAND-1 裁决（任务 1.4 已把它前置）。

## Optional Sections

### Security Considerations

不涉及。唯一的接触面是日志出口：本次把日志从 stdout 收敛到 `ctx.logger`，方向上是**减少**未经管道的输出（`fork-entry-menu` 的 `console.debug` 会打印会话 id）。

### Risks

见 `research.md` 的「风险与缓解」。最大的两项：CAND-1/CAND-2 未获裁决（53 处无法清零）、M3 的泛型 spike 失败（4 处卡住）。

## Supporting References

- A 类 19 文件 / 45 处清单、逐文件 typecheck 报错样本：见本文件「Modified Files」与 `research.md` 的 F2 / F3。
- `any` 的 101 处落点分表：`research.md` F12。
- `console` 8 处的逐点去向：本文件 C10。
- 下划线前缀的探针结论、`as unknown as` 基线、`check:repo` 段缺口：`research.md` F6 / F9 / F11。
