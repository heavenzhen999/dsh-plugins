# 设计文档：spec-standard-config-base

## Overview

**Purpose**：把十个插件包重复维护的编译开关、构建配置与测试配置收敛为仓库级单一真源，并一次性建立全仓格式化基线，使「改一处口径」与「看清一次改动」这两件事重新成立。

**Users**：维护本仓插件包的作者与评审者。作者改编译开关时只改根 `tsconfig.base.json`，改构建/测试预设时只改 `scripts/lib/` 下的工厂；评审者看 diff 时只看到语义变化，不再被排版噪声干扰。

**Impact**：`pnpm check:repo` 的 `config` 段由 30 处（`R-1-CM-RT-3` 11 / `RT-4` 9 / `RT-5` 10）降为 0；全量读数按**开工前重采**口径（本轮生成期实测 91 处 = `config` 30 / `imports` 40 / `tests` 11 / `halves` 4 / `deps` 1 / `locales` 2 / `slots` 3），`config` 归零后为 61 处。`pnpm fmt:check` 由 418 个不一致 / 567 个检查降为 0。产物形态、开关取值、工具链版本一概不变。

### Goals

- 编译开关只在根 `tsconfig.base.json` 声明一次，十个包的 `tsconfig.json` 只剩 `extends` 与 `include`。
- 九份 `tsdown.config.ts` 收敛为「一个包名参数」；十份 `vitest.config.ts` 收敛为「替身清单 + 编译链内联开关」。
- 全仓格式化以**一次独立提交**落地，此提交不含语义变化。
- `pnpm -r typecheck` / `pnpm -r test` / `pnpm -r build` 在改造前后等价（产物文件清单逐包相同、测试结果相同）。
- 成功标准：需求 1–6 的 28 条验收标准全部可复核，其中 6.1 / 6.2 用门禁读数比对。

### Non-Goals

- 不改任何编译开关的**取值**（`verbatimModuleSyntax` 等只搬位置，不增删不改值）。
- 不升级 `tsdown` / `vitest` / `lightningcss` / `vite-tsconfig-paths` / `typescript` 的版本。
- 不改包产物形态：`main` / `types` / `exports` / `files` 一律不动。
- 不收敛 `tsconfig.build.json`（见 Boundary Commitments）。
- 不重构任何 `src/**` / `tests/**` 代码；不给 `scripts/lib/*.ts` 新建测试宿主。
- 不改 `.oxlintrc.json` 的规则集、不改 `scripts/check-repo.mjs` 的判定逻辑、不改 `docs/standards/**`。

## Boundary Commitments

### This Spec Owns

- 根 `tsconfig.base.json` 的**内容与存在性**：它是 `R-1-CM-RT-6` 固定集编译开关的唯一声明点，也是十份包 `tsconfig.json` 的 `extends` 目标。
- 两个共享工厂的**契约**：`createPluginTsdownConfig` 与 `createPluginVitestConfig` 的入参形态、派生规则、以及它们搬运后必须逐字保留的不变量（banner / intro / footer / define 三键 / 平台种子表 / CSS 虚 id 方案 / 替身映射表）。工厂是 tsdown 与 vitest 配置的**唯一预设实现**。
- 十个包的 `tsconfig.json`、九个包的 `tsdown.config.ts`、十个包的 `vitest.config.ts` 的**实例参数**：每个包只声明自己的差异，预设一律引自真源。
- 全仓格式化基线的**提交边界**：一次独立提交，范围限定 `packages` 与 `scripts`（与 `pnpm fmt` 定义一致）。

### Out of Boundary

- **编译开关取值**：任何开关的增、删、改值都是条款变更（`R-1-CM-RT-6` 的流程），不属于本 spec。
- **`tsconfig.build.json` 的收敛**：它当前 9 份内容相同，但收敛它需要在仓库根新增第二个 tsconfig 文件，撞 `R-1-CM-RT-11` 的根白名单（只允许 `tsconfig.base.json`）。扩白名单属条款变更，本 spec 不做。
- **`R-1-CM-RT-6` 的门禁断言**：现在 `scripts/` 里没有任何 RT-6 断言（实测：`check-repo.mjs` 只断言 RT-3/4/5）。补断言属「补待落地门禁段」，roadmap 已划为另一批工作。本 spec 只保证「根 base 是唯一声明点」这一静态事实成立，不补判定器。
- **`pnpm check:all` 全绿**：本 spec 只归零 `config` 段与格式差异。仓库整体仍红（`lint` 599 处、`check:repo` 其余六段合计 61 处、以及后续四个 spec 各自的目标），让 `check:all` 全绿是整条 roadmap 的终点，不是本 spec 的。
- **`scripts/lib/*.ts` 的测试宿主**：现有测试宿主是各包 `vitest`（`pnpm -r test` 的执行单元），`scripts/` 没有任何测试入口。为它新建宿主属于扩张工具链与新增门禁面，本 spec 不做；工厂的正确性由「spike + 全量构建 + 全量测试 + 门禁」承载。
- **`dsh-figma-mcp` 纯度门名字错挂的「单独修复」**：`packages/dsh-figma-mcp/tsdown.config.ts` 的 `name` 错挂。本 spec 不提交一个「只改这行」的提交——该字符串随工厂派生一并消失；若把它写成独立修复提交，就等于在一个「只搬位置」的 spec 里夹带源码修复。
- **`verbatimModuleSyntax` 的补开**：`R-1-CM-RT-6` 条款要求它「一律开启」，但十个包现行 `tsconfig.json` 的 14 键中不含此项（实测全仓无任何 `tsconfig` 声明它）。补开属于**新增开关值**：会让 `pnpm -r typecheck` 新增 `import type` 类报错、改变报错集合，撞需求 1.4 与 Non-Goals。它与「补 `R-1-CM-RT-6` 判定器」同属条款落差批处理，需由独立一次改动（补开 + 修全仓 type-only 导入 + 补断言）落地；本 spec 只保证根 base 是十包**现存**固定集声明的唯一落点。

### Allowed Dependencies

- 上游判据：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-3` / `RT-4` / `RT-5` / `RT-6` / `RT-12` / `RT-13` / `RT-15`，以及 `docs/门禁规范.md` §2（断言形态）与 §3（执行节点）。
- **与 `R-1-CM-RT-13` 后缀条款的已登记偏差**：RT-13 要求 `scripts/`（含 `scripts/lib/`）下的共享模块为 kebab-case 且后缀 `.mjs`；本设计的两个工厂是 `.ts`。理由是工厂必须承载 `UserConfig` / `PluginTsdownOptions` 等显式类型（本 spec 的契约要求强类型、禁 `any`），`.mjs` 无法表达这些类型，为它补 `.d.mts` 会引入声明与实现双份维护面。RT-13 的判定器实际只 `walk(scripts, p => p.endsWith('.mjs'))`（research F6），故新建 `.ts` **不会**触发该段报错，`scripts` 段改造前后均为 0。该偏差属「不改判据、只登记」，改条款文本留待条款维护流程。
- 允许引用的既有实现：`scripts/lib/*.mjs` 的模块风格（文件头 JSDoc + 具名导出 + `@module` 标注）、`scripts/check-repo.mjs` 的 `config` 段判定口径、各包 `tests/stubs/` 的既有替身文件。
- 允许的运行工具：`tsdown@0.22.2`、`vitest@^4.1.8`、`vite-tsconfig-paths@^6.1.1`、`lightningcss@1.32.0`、`typescript@~5.7.2`（**版本不升不改**）。
- 依赖约束：新增依赖只允许进根 `devDependencies`（需求 6.4）；不得把平台包写进任何 `dependencies`（`R-1-CM-RT-9`）；两个工厂不得反向被 `packages/**` 的 `src/**` 引用（依赖方向：`packages/*/src` → 平台包；`packages/*/{tsdown,vitest}.config.ts` → `scripts/lib` → 工具包）。

### Revalidation Triggers

以下改动会迫使下游 spec 或调用方重新检查：

- **工厂入参形态变化**（增删参数、改派生规则）→ 十个包的调用点全部重新核对。
- **根 base 的开关集变化**（任何一项增删改值）→ 属条款变更，走 `docs/规范维护.md` §2，本 spec 的等价性结论失效。
- **新增或删除包** → `dsh-plugin-shared` 的判定靠 `listPackages()` 的 `isShared`，新包的 `tsdown.config.ts` 与 `vitest.config.ts` 是否必须存在由 `R-2-CM-PKG-2` 决定。
- **替身文件改名** → 工厂的替身映射表与路径约定（`tests/stubs/<name>.ts`）同时失效。
- **`pnpm fmt` 的作用域变化**（当前是 `packages scripts`）→ 格式化基线的「零差异」结论需重算。

## Architecture

### Existing Architecture Analysis

现状是**十份复制的声明式配置**（无任何继承与工厂），三类文件各自的重复度不同：

| 配置族 | 份数 | 实质差异 | 注释差异 |
| --- | --- | --- | --- |
| `tsconfig.json` | 10 | **零**（`compilerOptions` 14 键逐字相同，`include` 4 个 glob 逐字相同，`types` 全是 `["node"]`） | 4 种文案 |
| `tsconfig.build.json` | 9 | **零**（仅个别缺尾换行） | 无 |
| `tsdown.config.ts` | 9 | **零**（剥注释与包名字面量后逐字相同） | 5 种文案（中/英两套说法） |
| `vitest.config.ts` | 10 | 替身 alias 集合（0–4 项）+ 编译链内联开关 | 各有解释性注释 |

三条必须保持的既有集成点：

1. **闭包加载器契约**：客户端半区产物 `lib/client.js` 的 `banner` / `intro` / `footer` 三行是宿主 `__ModuleLoader__` 的接口，一字不能改。
2. **纯度门**：浏览器 bundle 中出现 `@deepseek-ai/` 且不在平台种子表的值 import 时必须构建期抛错。
3. **CSS Modules 编译链**：`.module.css` 经 `lightningcss`（`pattern: '[hash]_[local]'`）编译为类名映射并注入 `<style data-plugin>`。

被处理的技术债：`dsh-figma-mcp` 的纯度门名字错挂（复制粘贴）——它不是被「顺手修」，而是被「派生取代字面量」这条设计根除。

### Architecture Pattern & Boundary Map

选定模式：**单一声明点 + 薄工厂（thin factory）**。`tsconfig` 用语言原生 `extends`；`tsdown` / `vitest` 无官方共享预设机制，各建一个「常量集中 + 一次派生」的函数。工厂不引入抽象层、不持有状态、不做 I/O。

```mermaid
graph TB
    subgraph Truth [单一真源]
        RootBase[tsconfig.base.json]
        TsdownFactory[scripts lib tsdown.base.ts]
        VitestFactory[scripts lib vitest.base.ts]
    end
    subgraph Instances [包内实例]
        PkgTs[10 x tsconfig.json]
        PkgTsdown[9 x tsdown.config.ts]
        PkgVitest[10 x vitest.config.ts]
    end
    subgraph Tools [工具包 版本冻结]
        Tsdown
        Vitest
        Light[lightningcss]
        Paths[vite-tsconfig-paths]
    end
    PkgTs -->|extends| RootBase
    PkgTsdown -->|import packageName| TsdownFactory
    PkgVitest -->|import stubs inline| VitestFactory
    TsdownFactory --> Tsdown
    TsdownFactory --> Light
    VitestFactory --> Vitest
    VitestFactory --> Paths
```

**Architecture Integration**：

- **选定模式**：单一声明点 + 薄工厂。理由：三类配置的重复度都是「除一个/两个参数外逐字相同」，任何更重的抽象（插件生成器、配置 DSL、模板渲染）都超出所需。
- **领域/功能边界**：真源在 `scripts/lib/` 与仓库根；实例在 `packages/*/`。边界由「谁持有常量」划分——常量只在真源侧，实例侧只持有参数。
- **保留的既有模式**：`scripts/lib/*.mjs` 的文件头 JSDoc + `@module` + 具名导出风格；包内配置保持默认导出（`no-default-export` 对 `*.config.ts` 豁免，工厂本身则必须具名导出）。
- **新组件的理由**：`RootBase` 是 `R-1-CM-RT-3/6` 要求的产物；两个工厂是 `R-1-CM-RT-4/5` 明确指定的产物（判定器只认文本 token `tsdown.base` / `vitest.base`，实测见 research F5）。
- **Steering 符合度**：roadmap 的「格式化为全局一次性动作、单独提交」与「一个判定族一个提交」被 Structural Commit Plan 直接落实；「不新增条款、不改判据」被 Out of Boundary 落实。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 编译配置 | TypeScript `~5.7.2` | 根 base 的 14 个开关 | 版本不变；开关取值不变 |
| 构建 | `tsdown@0.22.2` | 两个半区产物 + CSS Modules 编译 | 版本不变 |
| 构建插件 | `lightningcss@1.32.0` | `.module.css` → 哈希类名 | 精确锁定，版本不变 |
| 测试 | `vitest@^4.1.8` | 测试环境与替身 alias | 版本不变 |
| 测试插件 | `vite-tsconfig-paths@^6.1.1` | `paths` 解析 | 版本不变 |
| 格式化 | `oxfmt@^0.74.0` | 全仓格式基线 | 配置 `.oxfmtrc.json` 不动 |
| 运行时 | Node（`.nvmrc`） | 配置加载器宿主 | 不改 |

无新增运行时依赖。唯一可能新增的依赖落在根 `devDependencies`，且仅在 spike 判定必要时（见 C7），版本与包内一致。

## File Structure Plan

### Directory Structure

```text
dsh-plugins/
├── tsconfig.base.json                    # 新增：编译开关固定集的唯一声明点（14 键）
├── package.json                          # 条件性修改：仅当 spike 需要根作用域依赖时加 devDependencies
├── scripts/
│   └── lib/
│       ├── tsdown.base.ts                # 新增：createPluginTsdownConfig + 双半区不变量
│       └── vitest.base.ts                # 新增：createPluginVitestConfig + 替身映射表
└── packages/
    ├── dsh-cost-panel/
    │   ├── tsconfig.json                 # 改：extends + include
    │   ├── tsconfig.build.json           # 不动
    │   ├── tsdown.config.ts              # 改：单行调用工厂
    │   └── vitest.config.ts              # 改：单行调用工厂（4 替身 + 内联）
    ├── dsh-figma-mcp/                    # 同上四文件（3 替身 + 内联；纯度门错挂随派生消失）
    ├── dsh-git-worktree/                 # 同上四文件（3 替身 + 内联）
    ├── dsh-open-in-editor/               # 同上四文件（1 替身）
    ├── dsh-plugin-shared/                # 只有 tsconfig.json + vitest.config.ts（1 替身，无 tsdown）
    ├── dsh-session-notification/         # 同上四文件（2 替身）
    └── dsh-ui-plus/                      # 同上四文件（1 替身）
```

> 十个包的四文件结构完全同构，故只对 `dsh-cost-panel` 展开；其余按括号内的参数差异套用同一模式。`dsh-plugin-shared` 少一个 `tsdown.config.ts`（源码直出，`R-2-CM-PKG-2` 禁止该文件）。

### Modified Files

- `tsconfig.base.json` — 新增。承载 `target` / `module` / `moduleResolution` / `allowImportingTsExtensions` / `jsx` / `lib` / `strict` / `noEmit` / `skipLibCheck` / `isolatedModules` / `esModuleInterop` / `forceConsistentCasingInFileNames` / `resolveJsonModule` / `types` 共 14 键，取值与现状逐字相同。
- `scripts/lib/tsdown.base.ts` — 新增。搬运九个包 `tsdown.config.ts` 的全部常量与插件实现，只留一个 `packageName` 入参。
- `scripts/lib/vitest.base.ts` — 新增。搬运十个包 `vitest.config.ts` 的共同不变量 + 替身映射表，暴露「替身清单」与「编译链内联」两个差异项。
- `packages/*/tsconfig.json` × 10 — 改为 `extends` + `include`；删除「Self-contained compiler settings」类注释（改造后该说法不再成立），理由集中进根 base 的文件头。
- `packages/*/tsdown.config.ts` × 9 — 改为调用工厂；包名字面量由 4 处降为 1 处（`packageName` 入参）。
- `packages/*/vitest.config.ts` × 10 — 改为调用工厂；`defineConfig` / `alias` 清单 / 替身 `fileURLToPath` 计算全部消失。
- `package.json`（根）— **条件性**：仅当 spike 证明配置加载器从根作用域解析裸 import 时，补 `lightningcss` / `vite-tsconfig-paths` / `tsdown` / `vitest` 到 `devDependencies`，版本与包内一致。

## System Flows

### 配置加载流程（工厂生效路径）

```mermaid
graph TB
    A[tsdown 或 vitest 启动] --> B[加载包内配置文件]
    B --> C{解析 scripts lib tsdown.base 或 vitest.base}
    C -->|内联进 bundle| D[按 scripts lib 作用域解析裸 import]
    C -->|外置保留| E[按包目录作用域解析裸 import]
    D --> F{依赖可解析}
    E --> F
    F -->|否| G[spike 失败 走 F2 补根 devDependencies]
    F -->|是| H[生成 lib 产物或测试环境]
```

关键决策：这条路径的解析起点由**加载器行为**决定，无法从文档确定，因此 spike（提交 B 的主体）必须先落到实处，且它是其后三个改造提交的唯一前置风险门。

### 提交切分流程

```mermaid
graph TB
    S0[基线采集] --> S1[提交 A 格式化 only]
    S1 --> S2[提交 B 两个工厂与 pilot 包]
    S2 --> S3[提交 C 根 base 与 10 包 tsconfig]
    S3 --> S4[提交 D 其余 8 包 tsdown]
    S4 --> S5[提交 E 其余 9 包 vitest]
    S5 --> S6[全量门禁与等价性复核]
```

关键决策：格式化排在最前。若排在末尾，提交 B/C/D/E 中的文件会被格式化提交二次触碰，「格式化提交只含排版」与「语义提交不被排版污染」两个性质同时被破坏。spike（提交 B）虽排在格式化之后，但它新建的两个工厂文件与改动的 pilot 配置按 oxfmt 风格书写，`fmt:check` 在其后的每个提交上都须保持零差异。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 根 base 存在并承载固定集开关 | C1 | `tsconfig.base.json` 内容契约 | — |
| 1.2 | 包 tsconfig 只 extends + 包级键 | C4 | 实例形态契约 | 提交 C |
| 1.3 | 不 extends 则 RT-3 报错 | C4 | 门禁 `config` 段 | 判定器负例（提交 C 之后） |
| 1.4 | typecheck 十包全绿 | C1, C4 | `tsc --noEmit` | 提交 C 验证 |
| 1.5 | build.json 仍链到包 tsconfig | C4 | 链式继承 | — |
| 2.1 | 工厂存在 | C2 | `createPluginTsdownConfig` | — |
| 2.2 | 包内只调用工厂传包名 | C5, C2 | 实例形态 + 入参 | 提交 B（pilot）+ 提交 D |
| 2.3 | RT-4 归零 | C5 | 门禁 `config` 段 | 提交 D 验证 |
| 2.4 | 自写则 RT-4 复现 | C5 | 门禁 `config` 段 | 判定器负例 |
| 2.5 | 包名只由一处派生 | C2 | 派生规则 | — |
| 3.1 | 工厂存在 | C3 | `createPluginVitestConfig` | — |
| 3.2 | 包内只调用工厂传差异项 | C6, C3 | 实例形态 + 入参 | 提交 B（pilot）+ 提交 E |
| 3.3 | RT-5 归零 | C6 | 门禁 `config` 段 | 提交 E 验证 |
| 3.4 | 替身变化只改包内入参 | C3 | 参数面边界 | — |
| 3.5 | 全量 test 失败数 0 | C6 | `pnpm -r test` | 提交 E 验证 |
| 4.1 | 产物文件清单逐包相同 | C5, C2 | 半区不变量 | 等价性复核（9 个产出包） |
| 4.2 | 测试结果集合相同 | C6 | `vitest run` | 等价性复核 |
| 4.3 | build 退出码 0 且产物落点不变 | C2 | `entryFileNames` + `outDir` 不变量 | 提交 B 验证 |
| 4.4 | 产物增删即回滚 | — | 回滚判据 | 等价性复核 |
| 5.1 | fmt:check 零差异 | — | `oxfmt --check packages scripts` | 提交 A |
| 5.2 | 格式化独立提交不含语义 | — | 提交边界 | 提交 A |
| 5.3 | 提交内只有 M 记录 | — | `git show --name-status` | 提交 A |
| 5.4 | 范围限 packages 与 scripts | — | `pnpm fmt` 定义 | 提交 A |
| 5.5 | 该提交上 typecheck 与 test 全绿 | — | 两道全量命令 | 提交 A 验证 |
| 6.1 | config 段归零、全量读数按开工前重采口径（本轮 91 → 61） | C1–C6 | `check:repo` | 全量门禁 |
| 6.2 | 其余段读数不涨 | C1–C6 | `check:repo` 分段比 | 全量门禁 |
| 6.3 | 不动判据与规则集 | — | 边界声明 | 全量门禁 |
| 6.4 | 新增依赖只进根 devDependencies | C7 | 依赖面 | spike |

> 「流程」列的提交编号以 `System Flows` → 「提交切分流程」为**唯一定义**：A 格式化 only、B 两个工厂与 pilot 包、C 根 base 与十包 `tsconfig.json`、D 其余 8 包 `tsdown.config.ts`、E 其余 9 包 `vitest.config.ts`。本表不得另立编号。

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 `RootTsConfigBase` | 仓库根 · 编译配置 | 编译开关的唯一声明点 | 1.1, 1.4, 6.1 | 无 | 配置契约 |
| C2 `TsdownFactory` | `scripts/lib` · 构建 | 双半区 tsdown 预设的唯一实现 | 2.1, 2.2, 2.5, 4.1, 4.3 | `tsdown`（P0）, `lightningcss`（P0） | Service Interface |
| C3 `VitestFactory` | `scripts/lib` · 测试 | vitest 预设与替身映射的唯一实现 | 3.1, 3.2, 3.4, 4.2 | `vitest/config`（P0）, `vite-tsconfig-paths`（P0） | Service Interface |
| C4 `PackageTsConfig` | `packages/*` | 实例：只留 `extends` + `include` | 1.2, 1.3, 1.4, 1.5 | C1（P0） | 配置契约 |
| C5 `PackageTsdownConfig` | `packages/*` | 实例：只留 `packageName` | 2.2, 2.3, 2.4 | C2（P0） | 配置契约 |
| C6 `PackageVitestConfig` | `packages/*` | 实例：只留替身清单与内联开关 | 3.2, 3.3, 3.5 | C3（P0） | 配置契约 |
| C7 `RootDevDependencies` | 仓库根 | 条件性：让工厂的裸 import 可解析 | 6.4 | npm registry（P1） | 依赖面 |

### 编译配置

#### C1 RootTsConfigBase

| 字段 | 细节 |
| --- | --- |
| Intent | 承载 `R-1-CM-RT-6` 固定集的**现存部分**（十包已声明的 7 项）与其余 7 个共用开关，作为十个包 `tsconfig.json` 的唯一 `extends` 目标 |
| Requirements | 1.1, 1.4, 6.1 |

**Responsibilities & Constraints**

- 是 14 个 `compilerOptions` 键的**唯一**声明处；键与取值必须与现状逐字相同（搬位置，不改值）。
- **不声明 `verbatimModuleSyntax`**：`R-1-CM-RT-6` 的固定集文本含该项（「一律开启」），但实测十个包现行的 14 键里从未声明过它（全仓 `grep` 只命中文档，无任何 `tsconfig` 含此键）。补开它会新增 `import type` 类报错（`TS1484` 等），改变 `pnpm -r typecheck` 的报错集合，正面撞需求 1.4 与 Non-Goals。故本 spec 对需求 1.1 的口径是「把十包**现存**固定集声明收敛到根 base」，不含补开该项；落差见 Out of Boundary 与 Risks #5。
- 不声明 `include` / `exclude` / `rootDir` / `outDir`：`include` 的路径按声明它的配置文件所在目录解析，放根 base 会指向仓库根的 `src/`（不存在），`tsc` 会报「无输入文件」。
- 不声明 `files` / `references`：本仓是 pnpm workspace + 各包独立 `tsc`，不使用 project references。

**配置契约**

```jsonc
{
  // 编译开关固定集（R-1-CM-RT-6）：只在此声明，包内 tsconfig.json 不得覆盖。
  // 类型解析走 devDependencies 里的 @deepseek-ai/* npm SDK，不经 DSH 源码 checkout。
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "jsx": "react-jsx",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "types": ["node"]
  }
}
```

- 前置条件：无。
- 后置条件：任一包 `tsconfig.json` 通过 `extends` 继承到的 `compilerOptions` 集合，等于改造前该包自写的 14 键集合。
- 不变量：`lib` 同时含 `DOM` 与 `DOM.Iterable`（客户端半区含 `.tsx`）；`types` 为 `["node"]`（host 半区用 `node:http` / `node:net` / `Buffer`，且十个包现状一致）。

**Implementation Notes**

- 集成：`packages/*/tsconfig.json` 用 `"extends": "../../tsconfig.base.json"`。
- 校验：`pnpm -r typecheck` 全绿；`pnpm check:repo` 的 `R-1-CM-RT-3` 归零。
- 风险：若某包曾在自写版里隐式依赖「文件相对路径」语义（如 `outDir` 相对包目录），继承后 `outDir` 仍在包内文件里声明（`tsconfig.build.json`），不受影响。

### 构建工厂

#### C2 TsdownFactory

| 字段 | 细节 |
| --- | --- |
| Intent | 双半区（node ESM + browser CJS 闭包）tsdown 预设的唯一实现，入参只有一个包名 |
| Requirements | 2.1, 2.2, 2.5, 4.1, 4.3 |

**Responsibilities & Constraints**

- 持有全部常量：平台种子表（7 项）、runtime 豁免、CSS 虚 id 前后缀、`lightningcss` 编译参数、纯度门逻辑、两个半区的字段集、闭包加载器三行。
- 由**一个** `packageName` 派生三个派生值，包内不得再写字面量：bundle 名（含 `/client` 后缀）、纯度门插件名、CSS Modules 作用域。
- 不读盘、不写盘、不读环境变量以外的一切外部状态（`process.env.NODE_ENV` 的读取语义与现状一致）。
- 不处理「无产物包」：`dsh-plugin-shared` 没有该文件，工厂不设 `shared` 模式。

**Dependencies**

- 入向：9 个包的 `tsdown.config.ts`（P0）。
- 出向：`tsdown`（`UserConfig` 类型，P0）、`lightningcss`（`transform`，P0）、`node:fs` / `node:fs/promises` / `node:path`（P0）。
- 外部：无网络、无服务。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
import type { UserConfig } from 'tsdown'

export interface PluginTsdownOptions {
  /** 包名（含 scope），与 package.json 的 name 逐字一致。 */
  readonly packageName: string
}

/**
 * 产出双半区 tsdown 配置：索引 0 为 node ESM 半区，索引 1 为 browser CJS 闭包半区。
 */
export function createPluginTsdownConfig(options: PluginTsdownOptions): UserConfig[]
```

- 前置条件：`packageName` 含 `/`（形如 `@scope/name`）。不含时抛错，不静默降级。
- **与 `R-1-CM-RT-4` 条款措辞的已登记偏差**：条款写「只调用工厂函数并传包名与入口（node / browser 双半区的包传双入口）」，本设计只收一个 `packageName`——两个入口路径（`src/index.ts` / `src/client/index.ts`）在九个包中逐字相同，故固定在工厂内作不变量，不入参。这是把条款的「入口」从参数面移除的收敛（比条款更严），不改条款文本；RT-4 判定器只认 `tsdown\.base` token（research F5），不受影响。
- 后置条件：返回长度恒为 2 的数组；两项 `clean` 均为 `false`（默认 `clean` 会清掉另一半区产物）；`outDir` 均为 `lib`；索引 1 的 `format` 为 `cjs`、`platform` 为 `browser`、`outputOptions.entryFileNames` 为 `client.js`。
- 不变量（逐字保留，不得改写）：`banner` / `intro` / `footer` 三行；`define` 的三个键（`process.env.NODE_ENV`、`import.meta.env.MODE`、`import.meta.env`）；`noExternal` 谓词（表外一律内联）；纯度门的 `@deepseek-ai/` 前缀判定与错误文案；`cssModules` 的 `pattern: '[hash]_[local]'`、`minify: true`、`cssExports` 的字典序排序、`tagId` 形态 `${packageName}/${basename}`；平台种子表 7 项与 `RUNTIME_EXEMPTION`。

##### 派生规则（消除重复字面量）

| 派生值 | 规则 | 改造前对应字面量 |
| --- | --- | --- |
| `packageName` | 入参原值 | `const ID = '@heavenzhen999/dsh-<pkg>'` |
| `shortName` | `packageName.slice(packageName.lastIndexOf('/') + 1)` | `'dsh-<pkg>'`（3 处） |
| node 半区 `name` | `packageName` | `name: ID` |
| client 半区 `name` | `` `${packageName}/client` `` | `` `${ID}/client` `` |
| 纯度门 `name` | `` `${shortName}:client-bundle-purity` `` | `'dsh-<pkg>:client-bundle-purity'` |
| CSS 作用域 | `shortName` | `cssModulesPlugin('dsh-<pkg>')` |

**Implementation Notes**

- 集成：包内文件形如 `import { createPluginTsdownConfig } from '../../scripts/lib/tsdown.base.ts'` 加 `export default createPluginTsdownConfig({ packageName: '@heavenzhen999/dsh-open-in-editor' })`（`*.config.ts` 文件名豁免 `no-default-export`，故默认导出保留）。**import 路径里的 `tsdown.base` 同时是 `R-1-CM-RT-4` 的判定 token**（research F5），不得改写成别的模块名或路径别名。
- 校验：spike 阶段逐包比对「派生出的包名」与「CSS Modules 作用域」同改造前该文件里的对应字面量全等（9/9）。纯度门名**不参与该比对**：`dsh-figma-mcp` 改造前错挂，改造后由派生纠正为本包 basename，差异是预期且被根除的缺陷类别。
- 风险：若加载器把工厂源码内联进 bundle，工厂的裸 import 会按 `scripts/lib/` 作用域解析 → 见 C7 与 spike 的依赖落点梯子。

### 测试工厂

#### C3 VitestFactory

| 字段 | 细节 |
| --- | --- |
| Intent | vitest 预设与替身映射表的唯一实现，入参是本包的替身清单与编译链内联开关 |
| Requirements | 3.1, 3.2, 3.4, 4.2 |

**Responsibilities & Constraints**

- 持有共同不变量：`plugins: [tsconfigPaths()]`、`test.environment: 'node'`、`test.include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx']`。
- 持有替身映射表（4 项）与替身路径约定 `tests/stubs/<stub>.ts`（相对调用方包根）。
- **不设** `environment` 参数：十个包全为 `node`，jsdom 由 49 个测试文件用 `// @vitest-environment jsdom` 文件头逐文件切换。
- **不设** `include` 参数：十个包的 `include` 逐字相同。
- 不做文件存在性检查：替身缺失时由 vitest 的解析失败暴露，错误信息里带工厂给出的绝对路径，足以定位。

**Dependencies**

- 入向：10 个包的 `vitest.config.ts`（P0）。
- 出向：`vitest/config`（`defineConfig`，P0）、`vite-tsconfig-paths`（P0）、`node:url`（P0）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
import type { UserConfig } from 'vitest/config'

/** 替身名 = tests/stubs/ 下的文件名（不含 .ts）。 */
export type PluginTestStub = 'ui-primitives' | 'dsh-host-webserver' | 'dsh-scope' | 'dsh-timeout'

export interface PluginVitestOptions {
  /** 调用方配置文件的 import.meta.url，用于定位该包的 tests/stubs/。 */
  readonly packageUrl: string
  /** 需要替换为替身的平台包；空数组表示不产出 resolve 键。 */
  readonly stubs: readonly PluginTestStub[]
  /** 是否强制 @deepseek-ai/(dsh-tools|dsh-llm|dsh-session) 走 Vite 管线。 */
  readonly inlineSchemaChain?: boolean
}

export function createPluginVitestConfig(options: PluginVitestOptions): UserConfig
```

- 前置条件：`packageUrl` 是调用方配置文件的 `import.meta.url`；`stubs` 的每一项都在映射表内。

> **`packageUrl` 是样板入参，不是第三个差异项**（消解需求 3.2 / `R-1-CM-RT-5` 的措辞张力）：需求 3.2 与条款把参数面定位为「替身集合 + 内联开关」，`packageUrl: import.meta.url` 的作用只是把「调用方包根」告知工厂——工厂位于 `scripts/lib/`，无法反推调用方包根，用 `process.cwd()` 在根目录执行时同样错位（见本节风险条）。十份实例里它的写法逐字相同，任何包的差异仍只落在 `stubs` / `inlineSchemaChain` 两项，故需求 3.4「替身变化只改包内入参」不受影响。条款写「传包名与入口」，本设计改传包根 URL：`vitest` 的包名参与点只有替身解析，入口由 `test.include` 固定，故不设 `packageName` 入参。
- 后置条件：`stubs` 为空时不产出 `resolve` 键；`inlineSchemaChain` 为真时产出 `test.server.deps.inline = [/@deepseek-ai\/(dsh-tools|dsh-llm|dsh-session)/]`，为假或省略时不产出该键。
- 不变量：`test.environment` 恒为 `'node'`；`test.include` 恒为两条 glob（`.tsx` 必须在，否则设置卡 spec 会被静默跳过）；`plugins` 恒含 `tsconfigPaths()`。

##### 替身映射表（工厂内建）

| `stub` | 替换的 specifier | 替身文件 |
| --- | --- | --- |
| `ui-primitives` | `@deepseek-ai/dsh-client-ui-primitives` | `tests/stubs/ui-primitives.ts` |
| `dsh-host-webserver` | `@deepseek-ai/dsh-host-webserver` | `tests/stubs/dsh-host-webserver.ts` |
| `dsh-scope` | `@deepseek-ai/dsh-scope` | `tests/stubs/dsh-scope.ts` |
| `dsh-timeout` | `@deepseek-ai/dsh-timeout` | `tests/stubs/dsh-timeout.ts` |

> `tests/stubs/fake-indexeddb.ts`（`dsh-session-notification`）不在表内：它没有被 alias，只被测试直接 import。

**Implementation Notes**

- 集成：包内文件形如 `import { createPluginVitestConfig } from '../../scripts/lib/vitest.base.ts'` 加 `export default createPluginVitestConfig({ packageUrl: import.meta.url, stubs: ['ui-primitives'] })`（`inlineSchemaChain` 为假时**省略该键**，不显式写 `false`，与现状 `dsh-open-in-editor` 等包的形态一致）。**import 路径里的 `vitest.base` 同时是 `R-1-CM-RT-5` 的判定 token**（research F5），不得改写成别的模块名或路径别名。
- 校验：逐包 `pnpm -C packages/<pkg> test` 的用例数/通过数与改造前相同（10 包）。
- 风险：替身路径用 `packageUrl` 而非 `process.cwd()`，避免根目录执行时解析到仓库根。

### 实例：包内配置

#### C4 PackageTsConfig（10 个）

| 字段 | 细节 |
| --- | --- |
| Intent | 只声明 `extends` 与 `include`，不出现 `compilerOptions` |
| Requirements | 1.2, 1.3, 1.4, 1.5 |

实例形态（10 个包逐字相同）：

```jsonc
{
  "extends": "../../tsconfig.base.json",
  "include": ["src/**/*.ts", "src/**/*.tsx", "tests/**/*.ts", "tests/**/*.tsx"]
}
```

- `include` 必须留包内：路径按声明它的配置文件目录解析。
- `tsconfig.build.json`（9 个，不动）继续 `extends: "./tsconfig.json"` 并覆盖 `noEmit` / `declaration` / `emitDeclarationOnly` / `rootDir` / `outDir`，因此链式继承到根 base（需求 1.5）。
- 删除旧注释（「Self-contained compiler settings…」等 4 种文案）：改造后「自包含」不再成立，理由已集中到 C1 文件头。

#### C5 PackageTsdownConfig（9 个）

| 字段 | 细节 |
| --- | --- |
| Intent | 只传包名 |
| Requirements | 2.2, 2.3, 2.4 |

实例形态：`import { createPluginTsdownConfig } from '../../scripts/lib/tsdown.base.ts'` + `export default createPluginTsdownConfig({ packageName: '@heavenzhen999/dsh-<pkg>' })`。import 行不得省略——`tsdown.base` 是 `R-1-CM-RT-4` 的判定 token。
`dsh-plugin-shared` 无此文件（源码直出，`R-2-CM-PKG-2` 禁止）。

#### C6 PackageVitestConfig（10 个）

| 字段 | 细节 |
| --- | --- |
| Intent | 只传替身清单与内联开关 |
| Requirements | 3.2, 3.3, 3.5 |

实例参数表（逐包，改造后必须与此表一致）：

| 包 | `stubs` | `inlineSchemaChain` |
| --- | --- | --- |
| `dsh-cost-panel` | `ui-primitives`, `dsh-host-webserver`, `dsh-scope`, `dsh-timeout` | `true` |
| `dsh-figma-mcp` | `ui-primitives`, `dsh-scope`, `dsh-timeout` | `true` |
| `dsh-git-worktree` | `ui-primitives`, `dsh-scope`, `dsh-timeout` | `true` |
| `dsh-open-in-editor` | `ui-primitives` | 省略（等价 `false`） |
| `dsh-plugin-shared` | `ui-primitives` | 省略 |
| `dsh-session-notification` | `ui-primitives`, `dsh-host-webserver` | 省略 |
| `dsh-ui-plus` | `ui-primitives` | 省略 |

#### C7 RootDevDependencies（条件性）

| 字段 | 细节 |
| --- | --- |
| Intent | 仅当配置加载器从根作用域解析裸 import 时，让工厂的依赖可解析 |
| Requirements | 6.4 |

依赖落点梯子（spike 按序验证，命中即停）：

| 阶 | 做法 | 触发条件 | 代价 |
| --- | --- | --- | --- |
| F1 | 工厂内静态 import，零依赖改动 | 加载器外置裸 import（按包目录解析）或内联且解析成功 | 无 |
| F2 | 根 `devDependencies` 补 `tsdown@0.22.2`、`vitest@^4.1.8`、`vite-tsconfig-paths@^6.1.1`、`lightningcss@1.32.0` | F1 失败 | 一次 `pnpm install`，锁文件更新；版本与包内一致，不得进任何 `dependencies` |

## Error Handling

### Error Strategy

工厂是构建期纯函数，错误一律**快速失败并指名入参**，不做静默降级（静默降级会让配置漂移重新变得不可见，正是本 spec 要消除的失效模式）。

### Error Categories and Responses

| 错误 | 触发 | 响应 |
| --- | --- | --- |
| `packageName` 不含 scope | 工厂前置条件 | 抛 `Error`，消息含「packageName 必须含 scope」与收到的值；构建立即失败 |
| `stubs` 含表外名字 | 工厂前置条件 | 抛 `Error`，消息列出允许的四个名字 |
| 替身文件不存在 | vitest 解析 alias 目标 | 由 vitest 报解析失败，错误里带工厂给出的绝对路径 |
| 工厂无法被加载（F1 失败） | 加载器作用域 | 走 F2；仍失败则停止并上报（不尝试第三种临时方案） |
| 产物清单出现增删 | 等价性复核 | 按需求 4.4 回滚该改动 |

### Monitoring

无运行时监控（构建期配置变更）。留痕方式沿用 `docs/门禁规范.md` §4：门禁类命令全文落 `logs/<命令名>.log`，提交说明里点名读数变化（`config` 段 30 → 0）。

## Testing Strategy

本 feature 的验证不依赖新增单测（C2/C3 无测试宿主，见 Out of Boundary），而依赖**门禁 + 全量构建/测试 + 读数比对**三类证据。每类都必须有改造前后的成对读数。

### 单元（工厂函数性质的替代证据）

- 9 个包的派生包名与 CSS Modules 作用域同改造前对应字面量全等（9/9）；纯度门名由派生得到本包 basename（`dsh-figma-mcp` 的错挂在此被纠正，属预期差异）——由 spike 任务逐包比对。
- 工厂返回的配置数组长度恒为 2、两半区 `clean` 均为 `false`——由构建产物落点（同一次 `lib/` 里同时存在 `index.js` 与 `client.js`）反向证明。

### 集成

1. **spike（pilot 包）**：`pnpm -C packages/dsh-open-in-editor build` 退出码 0，且 `lib/index.js` / `lib/client.js` / `lib/types/index.d.ts` 三者都在。
2. **9 包构建**：`pnpm -r build` 退出码 0；逐包产物文件清单与改造前基线相同。
3. **10 包测试**：`pnpm -r test` 退出码 0；逐包用例数与通过数与改造前相同。
4. **10 包类型检查**：`pnpm -r typecheck` 退出码 0。

### E2E / 门禁

1. `pnpm check:repo` 的 `config` 段由 30 处降为 0；全量读数由开工前重采值降为该值减 30（本轮 91 → 61，`SEGMENTS` 共 14 段，除 `config` 外的 13 段逐段读数不变）。
2. `pnpm fmt:check` 由 418 个不一致 / 567 个检查降为 0。
3. 判定器负例复演（`docs/门禁规范.md` §2）：分别在一个包上注入「不 extends」与「自写 tsdown 配置」，确认 `R-1-CM-RT-3` / `R-1-CM-RT-4` 各复现一处，再恢复。

> **退出码口径（执行期必须照此判，否则会误判为失败）**：`check-repo.mjs` 的判定是「有条目即退出码 1」。本 spec 完成后仓库仍剩 61 处其它六段的存量违规（按开工前重采值相应换算），因此 `pnpm check:repo` 的退出码**仍是 1**、`pnpm check:all` 也**仍是红**（还有 `lint` 的 599 处）。本 spec 的验收口径不是「退出码 0」，而是「`config` 段条目数为 0 + 其余 13 段条目数不增」。唯一要求退出码 0 的门禁是 `pnpm fmt:check`。

### 验收命令形态（`docs/门禁规范.md` §2 / §4 + roadmap Constraints）

- 每张任务卡的命令输出 ≤ 40 行，且必须带退出码。
- 门禁类命令全文落 `logs/`，终端只回退出码与尾部。

## Migration Strategy

```mermaid
graph TB
    A[采集基线] --> B[提交 A 格式化]
    B --> C[提交 B 工厂与 pilot]
    C --> D[提交 C 编译开关]
    D --> E[提交 D 八包构建]
    E --> F[提交 E 九包测试]
    F --> G[分项门禁与等价性复核]
    G --> H{读数达标}
    H -->|否| I[定位并回滚对应提交]
    H -->|是| J[收尾]
```

- 提交顺序与回滚点：每个提交独立可回滚；格式化提交回滚代价最高（影响其后全部提交），故它必须**最先**且单独验证通过后才继续。
- 校验检查点：每个提交后跑快档（`pnpm check:repo` + `pnpm fmt:check`）；全量验证点按需求逐项绑定——提交 A 后跑 `typecheck` + `test`（需求 5.5）、提交 B 后跑 pilot 包 `build` 与产物落点核对（需求 4.3）、提交 C 后跑 `typecheck`（需求 1.4）、提交 D 后跑 `build`（需求 4.1）、提交 E 后跑 `test`（需求 3.5）。
- PR 一律 merge commit，不 squash（`AGENTS.md`）。

## Optional Sections

### 格式化顺序的依据

若格式化排最后：提交 B/C/D 触碰的 29 个文件会同时被格式化提交二次触碰，「格式化提交只含排版」的判定（需求 5.2 / 5.3）与「语义提交不被排版污染」都失效。若排最前：其后三个提交的 diff 全为语义改动，且新写入的文件本就按格式化风格书写，`fmt:check` 自然保持零差异。

### Security Considerations

无认证、无敏感数据、无外部集成。唯一相关项：`define` 注入的 `process.env.NODE_ENV` / `import.meta.env.MODE` 取值语义不变（`dev` 保留 dev 分支，默认 `production`），不得因为搬进工厂而改变默认值。

### Open Questions / Risks

| # | 风险 | 影响 | 处置 |
| --- | --- | --- | --- |
| 1 | 配置加载器的裸 import 解析起点不确定 | 工厂可能加载失败 | spike 先行 + F1/F2 梯子（C7） |
| 2 | 格式化改变引号、拆行，可能触碰含特殊字符串的源码 | 产物字节不同（brief 已允许） | 等价性只比文件清单；语义由全量 test 承载 |
| 3 | `R-1-CM-RT-6` 无判定器 | 「包内无覆盖」只能靠静态事实保证 | 记入 research F5；不补断言（越界） |
| 4 | 工厂注释可能含计划坐标 | 触发 `dsh(no-plan-coordinate)` | 旧注释里的「见 03 票 §3.6」类引用随复制消除；工厂注释只写机制理由 |
| 5 | `R-1-CM-RT-6` 固定集含 `verbatimModuleSyntax`，而十包现行 `tsconfig.json` 从未声明它 | 需求 1.1 的「承载固定集**全部**声明」若按字面读则不满足；且 `typecheck` 全绿 ≠ 条款全绿 | 本 spec 的边界是「搬移现有声明」，不补开该项（补开会改报错集合，撞需求 1.4）；落差在 Out of Boundary 与 C1 显式登记，留给「补开 `verbatimModuleSyntax` + 补 RT-6 判定器」的独立改动。**执行期不得把该项当成遗漏偷偷补上** |
| 6 | 两个工厂是 `.ts`，而 `R-1-CM-RT-13` 条款文本要求 `scripts/` 下共享模块后缀 `.mjs` | 条款文本与实现形态不一致；若照条款改 `.mjs`，工厂失去类型（见 Allowed Dependencies 的偏差登记） | 保留 `.ts` 并登记偏差；RT-13 判定器只扫 `.mjs`，`scripts` 段改造前后均为 0，不影响本 spec 的零违规结论 |

## Supporting References

### 附 A · 十个 `tsconfig.json` 的 14 个开关键（改造前后必须逐字相同）

`target` `ES2022`；`module` `ESNext`；`moduleResolution` `bundler`；`allowImportingTsExtensions` `true`；`jsx` `react-jsx`；`lib` `["ES2022","DOM","DOM.Iterable"]`；`strict` `true`；`noEmit` `true`；`skipLibCheck` `true`；`isolatedModules` `true`；`esModuleInterop` `true`；`forceConsistentCasingInFileNames` `true`；`resolveJsonModule` `true`；`types` `["node"]`。

### 附 B · 九个 `tsdown.config.ts` 逐字相同的不变量清单

| # | 不变量 | 现值 |
| --- | --- | --- |
| 1 | 平台种子表 | `react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`@deepseek-ai/cordis`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-primitives`（7 项） |
| 2 | 浏览器运行时豁免 | `@deepseek-ai/dsh-client-runtime/client` |
| 3 | CSS 虚 id 前缀 / 后缀 | `'\0dsh-css:'` / `'.mjs'` |
| 4 | CSS 回退探测 | 产物路径含 `/lib/types/` 时回落到 `src/` 同名文件 |
| 5 | node 半区字段 | `entry {index:'src/index.ts'}`、`outDir 'lib'`、`format ['esm']`、`platform 'node'`、`target 'es2024'`、`fixedExtension false`、`dts false`、`clean false`、`external ['@deepseek-ai/cordis']` |
| 6 | client 半区字段 | `entry {client:'src/client/index.ts'}`、`outDir 'lib'`、`format 'cjs'`、`platform 'browser'`、`dts false`、`sourcemap true`、`clean false`、`external CLIENT_EXTERNALS` |
| 7 | define 三键 | `process.env.NODE_ENV`、`import.meta.env.MODE`、`import.meta.env`（值均为 `JSON.stringify(...)`） |
| 8 | noExternal 谓词 | 表内返回 `undefined`，表外返回 `true` |
| 9 | entryFileNames | `'client.js'` |
| 10 | 闭包加载器三行 | `banner` 含 `window.__ModuleLoader__.load({ id, factory: (require) => {`；`footer` 为 `return module.exports; } });`；`intro` 为 `var module = { exports: {} }; var exports = module.exports;` |
| 11 | 纯度门 | `@deepseek-ai/` 前缀且不在表内即 throw，错误文案含「cross-plugin value imports are forbidden」 |
| 12 | CSS Modules 编译 | `cssModules: { pattern: '[hash]_[local]' }`、`minify: true`、`cssExports` 按字典序排序、`tagId` = `${ID}/${basename}` |

### 附 C · 十个 `vitest.config.ts` 的差异矩阵

| 包 | `stubs` | `inlineSchemaChain` | 行数（改造前） |
| --- | --- | --- | --- |
| `dsh-cost-panel` | 4 项 | `true` | 43 |
| `dsh-figma-mcp` | 3 项（无 host-webserver） | `true` | 39 |
| `dsh-git-worktree` | 3 项（无 host-webserver） | `true` | 36 |
| `dsh-open-in-editor` | 1 项 | `false` | 21 |
| `dsh-plugin-shared` | 1 项 | `false` | 22 |
| `dsh-session-notification` | 2 项（ui-primitives + host-webserver） | `false` | 26 |
| `dsh-ui-plus` | 1 项 | `false` | 29 |

共同不变量：`plugins: [tsconfigPaths()]`；`test.environment: 'node'`；`test.include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx']`。
