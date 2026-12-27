# 设计文档：spec-standard-structure

## Overview

**Purpose**：把本仓在目录形态上的四类偏差清零——深层 `index.ts` 充当聚合导出、`src/` 根堆了入口常量以外的业务模块、某个包的版本常量落在 client 半区、测试留在 `tests/` 根却只 import 一个半区——使「按名字找文件」重新成立：读者能从路径判断入口、调用方能一眼看到实现在哪个文件、`tests/` 的目录结构重新反映覆盖率落在哪一侧。

**Users**：维护这十个插件包的作者与评审者。作者新增模块时不再需要维护第二份导出清单；评审者看 diff 时能确认「只搬了位置、没改行为」，并按文件级回滚点逐一回退。

**Impact**：`pnpm check:repo` 的 `halves` 段由 4 处降为 0（`R-1-CM-NAME-5` 2 + `R-1-CM-RT-14` 2）、`deps` 段由 1 处降为 0（`R-2-CM-DEP-2`）、`tests` 段由 11 处降为 0（`R-1-CM-TEST-8` 11），`imports` 段因顺带改写一行 `.js` 相对导入由 40 降为 39；`tests/` 根的 spec 由 36 个降到 24 个且全部符合「跨两半区」或「零半区归属」两类。基线一律按**开工前重采**（本轮生成期实测：全量 91 = `config` 30 / `imports` 40 / `tests` 11 / `halves` 4 / `deps` 1 / `locales` 2 / `slots` 3）。运行时行为、产物形态、版本号取值一律不变。

### Goals

- 两个深层 barrel 按「删 barrel」与「下沉到具体文件名」两种处置分别清零，调用点全部改为直接 import 具体文件。
- `packages/dsh-figma-mcp/src/` 根只剩 `index.ts` 与 `version.ts`；技能提供方与技能契约同落 host 半区。
- `packages/dsh-open-in-editor/src/version.ts` 存在，`R-2-CM-DEP-2` 的五处 lockstep 点位同值。
- 13 个单半区 spec 下沉到对应半区目录，1 个版本测试按 `DEP-2` 点位 3 的形态迁到 `tests/` 根。
- 成功标准：需求 1–5 的 38 条验收标准全部可复核，其中 1.1 / 2.2 / 3.6 / 4.9 / 5.3 用门禁读数比对，4.7 / 5.7 用逐 spec 枚举表比对。

### Non-Goals

- 不改任何文件名与目录名的形态（改名属另一类问题）；不动 `src/client/` 二级目录的落点表（`R-2-CM-PKG-3`）。
- 不改 `tsconfig.base.json`、任一包的 `tsconfig.json` / `tsdown.config.ts` / `vitest.config.ts`（上游 `spec-standard-config-base` 的范围）。
- 不改 `docs/standards/**`、`scripts/check-repo.mjs` 的判定逻辑、`.oxlintrc.json` 规则集；不补任何「待落地」的门禁段。
- 不清理 `R-1-CM-TYPE-4`（37 处 `.js` 相对导入）：该判定面整体由 `spec-standard-types` 的需求 8（第七类判定面）接管，本 spec 只顺带改写其中被本 spec 触碰的那一行（`imports` 40 → 39）。
- 不修改 `历史计划归档` 与 `docs/limits/**` 的正文；不改任何版本号取值。

## Boundary Commitments

### This Spec Owns

- **两个深层目录的形态**：`packages/dsh-cost-panel/src/host/balance/` 与 `.../host/usage/` 不再有 `index.ts`；`usage/` 的读数装配入口以具体文件名（`install.ts`）存在。
- **`figma-mcp` 的 `src/` 根白名单**：根上只剩 `index.ts` 与 `version.ts`；`host/skill.ts` 与 `host/skill-contract.ts` 的落位与它们对外的契约。
- **`figma-mcp` 技能正文位置的归属**：从「技能模块自持相对深度」改为「入口模块注入绝对定位依据」。这是本 spec 唯一一处涉及代码形状的裁决（理由见 C3）。
- **`open-in-editor` 的版本常量出口**：`src/version.ts` 的存在与其内容；五处 lockstep 点位里第 2、3 两处的落点。
- **十个包 `tests/**` 中 14 个 spec 的目标路径**与它们的相对 import 改写清单（附 D 是权威表）。

### Out of Boundary

- **`tests` 段判据（已修补，本 spec 以它作主判据）**：`checkTests()` 的半区正则现在认 `(?:\.\./)+src/(client|host)/`，并把 `src/index.ts` 计为 host 半区、`src/shared/**` 与 `src/version.ts` 不计入归属，故该段对测试搬迁**有完整判别力**：现存 11 处 `R-1-CM-TEST-8` 全部落在本 spec 的搬迁清单内，终态 11 → 0。修补判定器本身属另一批工作（已完成），本 spec 不改它；需求 4.7 的四条规则重算 + 枚举表仍是搬迁正确性的证据，但「段读数归零」也进验收（需求 4.9 / 5.3）。
- **`R-2-CM-DEP-2` 标准文本的偏差**：条款实测依据写「`dsh-open-in-editor` 缺 `src/version.ts` 与 `tests/version.spec.ts`」，实测后者存在（在 `tests/client/`，research F5）。本 spec 按实况处置、不改条款文本；改条款走 `docs/规范维护.md` §2。
- **`TYPE-4` 的 37 处 `.js` 相对导入（含 1 处 `.mjs` 脚本导入）**：整族由 `spec-standard-types` 的需求 8（第七类判定面）认领并归零，本 spec 的边界只是「被本 spec 重写的那一行顺手写成合规扩展名」（`tests/host/usage/usage.spec.ts:15`），其余 36 处一律不动、也不在本 spec 的验收里。
- **`src/client/` 二级目录的合并或重命名**、**包的版本号升级**、**`历史计划归档` 的历史记录更新**：都不做。
- **`check:repo` 全绿**：本 spec 只归零 `halves` 与 `deps` 两段；仓库整体仍红（`config` 段属上游、`imports` / `locales` / `slots` 属后续 spec）。

### Allowed Dependencies

- 上游判据：`docs/standards/1-common-命名与目录.md` 的 `R-1-CM-NAME-5` / `NAME-6`、`1-common-工程基线.md` 的 `R-1-CM-RT-14`、`1-common-测试形态.md` 的 `R-1-CM-TEST-1` / `TEST-7` / `TEST-8`、`2-common-插件包骨架.md` 的 `R-2-CM-PKG-1` / `PKG-2`、`2-common-包间依赖矩阵.md` 的 `R-2-CM-DEP-2`。
- 允许引用的既有实现：九包的 `src/version.ts` 与 `tests/version.spec.ts` 模板（`dsh-cost-panel` 为范本）；`packages/dsh-plugin-shared` 导出的 `definePluginVersion` / `assertVersionMatchesPackageJson` / `pluginDisplayName`。
- 允许的运行工具：`git mv` / `git rm`、`node scripts/check-repo.mjs <段>`、`pnpm -r typecheck`、`pnpm -C packages/<pkg> test`、`pnpm -C packages/<pkg> build`。**不新增任何依赖、不升级任何工具链**。
- 依赖约束：本次改动不得让任何 `src/host/**` import `src/client/**`，也不得让 `src/client/**` import `src/host/**`（`R-1-CM-TYPE-6`）；`src/shared/**` 不得新增运行期逻辑（`R-2-CM-PKG-1`）；配置文件一律不碰。

### Revalidation Triggers

- **`tests` 段判据再次变动**（半区正则、`src/index.ts` 的归属口径或 `shared`/`version` 的豁免面被改）→ 附 D 的枚举表要按新判据重放，`tests` 段 11 → 0 的终态也要重算。
- **`src/` 新增半区目录**（走 `R-1-CM-NAME-6` 的条款变更）→ `halves` 段与附 D 的归属规则同时要重算。
- **`src/index.ts` / `lib/index.js` 的相对深度变化**（例如产物改到 `lib/host/index.js`）→ C3 的注入锚点失效，技能正文会读不到。
- **技能正文文件名或位置变化**（`SKILL.md` 改名、移入子目录）→ 注入点与 `resourceBase` 同时失效。
- **下游 spec 依赖路径稳定**：`spec-standard-comments` 与 `spec-standard-types` 以本 spec 结束后的路径为基线；本 spec 之后任何路径搬移都会让它们的任务卡失效。
- **`config-base` 的实施时点变化** → 终态读数基数变化（`config` 段的 30 处是否已归零），但本 spec 的增量结论（`halves` −4、`deps` −1、`imports` −1）不变。

## Architecture

### Existing Architecture Analysis

十个包统一按三半区组织（`src/host` / `src/client` / `src/shared`），`src/` 根只有 `index.ts` 与 `version.ts` 两个入口常量文件（`R-1-CM-RT-14`）。四类偏差是这套结构里的**局部塌陷**：

| 偏差 | 位置 | 现状形态 | 为什么破坏「按名字找文件」 |
| --- | --- | --- | --- |
| 深层 barrel | `dsh-cost-panel/src/host/{balance,usage}/index.ts` | 一个纯转发、一个含装配实现 | 调用方看到 `index.ts`，看不到真正实现在 `registry.ts` / 装配代码本身 |
| `src/` 根多余文件 | `dsh-figma-mcp/src/skill.ts`、`skill-contract.ts` | 351 行业务模块与两个入口常量并列 | 无法判断哪个文件是入口 |
| 版本常量落错半区 | `dsh-open-in-editor/src/client/plugin-meta.ts` | 入口级常量落在 client 半区 | 读者以为版本只服务浏览器侧；十包中唯一特例 |
| 测试留根 | 13 个 spec 在 `tests/` 根 | 只 import 单一半区 | `tests/` 根的目录结构不再反映覆盖率分布 |

三条必须保持的既有集成点：

1. **`ctx.skills.registerProvider` 契约**：技能 provider 的 `list` / `get` 形状与 `source: 'bundled'` / `rank: 600` 语义是宿主侧的接口，一字不能改。
2. **读数装配的三禁令**：`installUsageIndex` 不发网络请求、不注册 client/GUI 资源、不注册定时器、不落盘。
3. **版本 lockstep 五点位**：`package.json` 是唯一真源，其余四处必须与它同值（`R-2-CM-DEP-2`）。

被处理的技术债：`dsh-open-in-editor` 是十包里唯一把版本常量放 client 半区的包（F5），也是唯一把版本测试放 `tests/client/` 的包——这两处特例正是「读者必须记例外」的根源，本 spec 一并消除。`dsh-figma-mcp` 的技能正文路径（`new URL('../SKILL.md', import.meta.url)`）把「文件位于包根下一级」写成了隐式契约（F4），迁移会打断它，故一并显式化为注入。

### Architecture Pattern & Boundary Map

选定模式：**逐目录裁决 + 一类偏差一个提交**。每个偏差独立判定处置形态（删 / 下沉 / 迁半区 / 迁根），提交按「判定族」切分，任一处可单独回滚。

```mermaid
graph TB
    subgraph Src[源码形态]
        A1[balance 目录 删 barrel] --> A2[调用点改 import registry]
        B1[usage 目录 下沉 install.ts] --> B2[调用点按符号分文件 import]
        C1[skill.ts 迁 host] --> C2[入口注入正文锚点]
        C3[skill-contract.ts 迁 host]
        D1[plugin-meta.ts 迁 src version.ts] --> D2[设置卡与版本测试重指]
    end
    subgraph Tests[测试归属]
        E1[13 spec 下沉] --> E2[tests host 与 client]
        F1[版本测试迁 tests 根]
    end
    subgraph Verify[验证面]
        G1[halves 段 0]
        G2[deps 段 0]
        G3[typecheck 0]
        G4[逐 spec 枚举表]
    end
    A2 --> G1
    B2 --> G1
    C2 --> G1
    C3 --> G1
    D2 --> G2
    E2 --> G4
    F1 --> G4
    G1 --> G3
    G2 --> G3
    G3 --> G4
```

**Architecture Integration**：

- **选定模式**：逐目录裁决 + 一类偏差一个提交。理由：四类偏差的处置形态不同（删 / 下沉 / 迁半区 / 迁根），任何批量脚本化处理都会把「含实现的 barrel」与「纯 barrel」混为一类，或把「入口级常量」与「半区模块」混为一类。
- **领域/功能边界**：改动面全部落在 `packages/*/src/**` 与 `packages/*/tests/**`；`scripts/`、根配置、`docs/standards/` 零改动。提交边界即回滚边界。
- **保留的既有模式**：九包 `src/version.ts` 的「叶子模块 + `definePluginVersion`」形态；host 半区的 `node:` 内置模块用法；`tests/` 的「半区镜像 + feature 子目录继续下沉」布局；`tests/stubs/` 相对引用的写法。
- **新组件的理由**：`install.ts` 是「含实现的 barrel」唯一合法的落点（`index.ts` 被 `R-1-CM-NAME-5` 禁止）；`createSkillProvider(skillBodyUrl)` 的入参是「锚点归属」显式化的最小改动。
- **Steering 符合度**：roadmap 的「一个判定族一个提交」被提交序列 S1–S4 落实；「不新增条款、不改判据」被 Out of Boundary 落实；「验收命令 ≤40 行且带退出码」被 Testing Strategy 的命令形态落实。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 语言 / 编译 | TypeScript `~5.7.2`（不变） | 断链的权威判据（`pnpm -r typecheck`） | `allowImportingTsExtensions: true`，故相对导入写 `.ts` |
| 运行时 | Node（`.nvmrc`，不变） | `git mv`、`node scripts/check-repo.mjs` | 无新增依赖 |
| 测试 | `vitest`（不变） | 每包用例数与通过数的对照 | `-- <name>` 过滤不生效，恒跑全包 |
| 共享基建 | `@heavenzhen999/dsh-plugin-shared` | `definePluginVersion` / `assertVersionMatchesPackageJson` | 版本常量的既有工厂 |
| 构建 | `tsdown`（不变） | `lib/index.js` 的深度即技能正文锚点的依据 | 宿主半区单文件产物 |

无新增运行时依赖、无新增开发依赖、无工具链版本变更。

## File Structure Plan

### Directory Structure

```text
packages/dsh-cost-panel/src/host/
├── balance/
│   ├── adapter.ts / deepseek.ts / http.ts / opencode-go.ts / openrouter.ts / registry.ts   # 不动
│   └── index.ts                                   # 删除（纯 barrel，三组 export-from）
├── usage/
│   ├── event-source.ts / rollup.ts / usage-index.ts                                        # 不动
│   ├── index.ts                                   # git mv → install.ts，再删掉两组 re-export
│   └── install.ts                                 # 新增落点：装配入口 + 两个投影类型
├── balance-scheduler.ts                           # 改：import 目标 registry.ts
└── tools.ts                                       # 不动（本次不清理其 TYPE-4）

packages/dsh-cost-panel/src/index.ts               # 改：两处 import 拆分（balance / usage 三组符号）

packages/dsh-figma-mcp/src/
├── index.ts                                       # 改：host 半区 import + 注入技能正文锚点
├── version.ts                                     # 不动
└── host/
    ├── skill.ts                                   # 迁入：技能提供方（签名收 skillBodyUrl）
    └── skill-contract.ts                          # 迁入：契约镜像 + 形状断言（内容不变）

packages/dsh-open-in-editor/src/
├── version.ts                                     # 迁入：PLUGIN_NAME / PLUGIN_VERSION（内容不变）
└── client/
    ├── plugin-meta.ts                             # 迁出后删除
    └── settings/open-in-editor-settings-card.tsx  # 改：import 目标 ../../version.ts

packages/<pkg>/tests/
├── host/                                          # 11 个 spec 的新落点（目录均已存在）
├── client/                                        # 2 个 spec 的新落点（目录均已存在）
├── version.spec.ts                                # open-in-editor 由 tests/client/ 迁来
└── <留根 spec>                                    # 24 个：跨两半区或零半区归属（见附 D）
```

### Modified Files

**源码搬移（5 项，`git mv` 4 项 + `git rm` 1 项）**

| # | 原路径 | 目标路径 | 操作 |
| --- | --- | --- | --- |
| M1 | `packages/dsh-cost-panel/src/host/balance/index.ts` | — | `git rm`（纯 barrel，无内容需保留） |
| M2 | `packages/dsh-cost-panel/src/host/usage/index.ts` | `packages/dsh-cost-panel/src/host/usage/install.ts` | `git mv` 后删两组 re-export |
| M3 | `packages/dsh-figma-mcp/src/skill.ts` | `packages/dsh-figma-mcp/src/host/skill.ts` | `git mv` 后改造锚点 |
| M4 | `packages/dsh-figma-mcp/src/skill-contract.ts` | `packages/dsh-figma-mcp/src/host/skill-contract.ts` | `git mv`（内容不变） |
| M5 | `packages/dsh-open-in-editor/src/client/plugin-meta.ts` | `packages/dsh-open-in-editor/src/version.ts` | `git mv`（内容不变） |

**源码调用点改写（7 个文件）**

| 文件 | 改什么 |
| --- | --- |
| `packages/dsh-cost-panel/src/host/balance-scheduler.ts` | 5 个符号的 import 目标由 `./balance/index.ts` 改为 `./balance/registry.ts` |
| `packages/dsh-cost-panel/src/index.ts` | `createCredentialKeyResolver` 改指 `./host/balance/registry.ts`；原 `./host/usage/index.ts` 的一处 import 拆成三组（`install.ts` / `usage-index.ts`） |
| `packages/dsh-cost-panel/src/host/usage/install.ts` | 新落点内容：装配实现 + 两个接口；删掉转向 `usage-index.ts` / `event-source.ts` 的两组 re-export；相对导入写 `.ts` |
| `packages/dsh-figma-mcp/src/index.ts` | `./skill.ts` → `./host/skill.ts`、`./skill-contract.ts` → `./host/skill-contract.ts`；新增正文锚点常量并注入 `createSkillProvider` |
| `packages/dsh-figma-mcp/src/host/skill.ts` | 删除自持的 `SKILL_BODY_URL` / `SKILL_BODY_PATH` / `RESOURCE_BASE` 三常量，改由入参推导；`readRaw` / `parseOrThrow` 收路径参数 |
| `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx` | `'../plugin-meta.ts'` → `'../../version.ts'` |
| `packages/dsh-open-in-editor/src/version.ts` | 迁入的内容（`PLUGIN_NAME` / `PLUGIN_VERSION`），文件头注释沿用九包同款 |

**测试搬移与重指（14 搬移 + 17 个文件的 import 改写）**

搬移清单与归属重算见 **附 D**（权威表）。改写分两类：

1. 被搬移的 spec：所有相对 import 增加一级（`../src/...` → `../../src/...`、`./stubs/...` → `../stubs/...`），含**动态 `import()` 与 `vi.mock()` 的目标**——`packages/dsh-git-worktree/tests/index.spec.ts` 有 6 条 `vi.mock` 指向 host 半区，是本次最易漏改的一处。
2. 未被搬移但引用被删/被迁路径的 spec：
   - `packages/dsh-cost-panel/tests/host/scheduler.spec.ts`（`ChannelSpec` → `balance/registry.ts`）
   - `packages/dsh-cost-panel/tests/host/apply.spec.ts`（三个符号拆指 `usage/event-source.ts` 与 `usage/usage-index.ts`）
   - `packages/dsh-cost-panel/tests/host/usage/usage.spec.ts`（`installUsageIndex` → `usage/install.ts`；该行同时是本 spec 唯一触碰的 `TYPE-4`，改写时写 `.ts`）
   - `packages/dsh-figma-mcp/tests/skill.spec.ts`（提交 S3 时仍在 `tests/` 根：`../src/host/skill.ts` + 注入 `new URL('../SKILL.md', import.meta.url)`；提交 S5 迁入 `tests/host/` 后两处都加一级）
   - `packages/dsh-figma-mcp/tests/skill-contract.spec.ts`（迁入 `tests/host/` 后：`../src/host/skill-contract.ts`）
   - `packages/dsh-open-in-editor/tests/version.spec.ts`（迁到 `tests/` 根后：`../src/version.ts`）

## System Flows

### 技能正文锚点的两种布局

```mermaid
graph TB
    A[src/index.ts 或 lib/index.js<br/>均在包根下一级] -->|new URL ../SKILL.md import.meta.url| B[包根 SKILL.md 绝对 URL]
    B -->|入参| C[createSkillProvider skillBodyUrl]
    C --> D[fileURLToPath 得绝对路径]
    D --> E[list 的 locator = 入参 URL<br/>get 的 path = 绝对路径<br/>resourceBase = dirname path]
    F[src/host/skill.ts] -.->|不再自持相对深度| C
```

关键决策：锚点由**在源码与产物中深度相同**的模块给出（`src/index.ts` 与 `lib/index.js` 都是包根下一级），技能模块只消费、不推导。测试宿主在 `tests/host/` 里用 `new URL('../../SKILL.md', import.meta.url)` 给出同一文件。**迁移过程中的中间态要区分**：提交 S3 时该 spec 仍在 `tests/` 根，锚点写 `new URL('../SKILL.md', import.meta.url)`；提交 S5 把它搬进 `tests/host/` 后才变成 `'../../SKILL.md'`。深度与目录必须同步改，否则中间提交的 `test` 会 ENOENT。

### 提交切分与回滚点

```mermaid
graph TB
    S0[基线采集] --> S1[提交 S1 balance 删 barrel]
    S1 --> S2[提交 S2 usage 下沉 install]
    S2 --> S3[提交 S3 figma-mcp src 根收敛]
    S3 --> S4[提交 S4 open-in-editor 版本常量落位]
    S4 --> S5[提交 S5 测试归属下沉]
    S5 --> S6[收尾门禁与枚举表复核]
    S6 -->|读数或枚举不符| S5
```

关键决策：测试搬迁排在所有源码搬迁之后。理由有两条——① spec 的归属依赖源码最终路径（`figma-mcp` 的两个 spec 只有在 `skill*.ts` 进 host 后半区后才能算「单 host 半区」）；② 源码断链的红由 `typecheck` 暴露，测试断链的红由各包 `test` 暴露，先红后红不如先绿后绿，回滚点更清晰。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | `halves` 段 `NAME-5` 归零 | C1, C2 | 门禁 `halves` 段 | 提交 S1 + S2 |
| 1.2 | `balance/` 不再有 `index.ts` | C1 | 目录形态 | 提交 S1 |
| 1.3 | `usage/` 装配入口落具体文件名 | C2 | I2 | 提交 S2 |
| 1.4 | 调用方直接 import 具体文件 | C1 | 调用点清单 | 提交 S1 |
| 1.5 | 装配签名与行为不变 | C2 | I2 不变量 | 提交 S2 |
| 1.6 | 类型按符号所属文件分别 import | C2 | 三文件符号面 | 提交 S2 |
| 1.7 | 负例复演重现 `NAME-5` | C1, C2 | 门禁负例 | 提交 S2 末尾 |
| 2.1 | `src/` 根只剩两文件 | C3, C4 | 目录形态 | 提交 S3 |
| 2.2 | `halves` 段 `RT-14` 归零 | C3, C4 | 门禁 `halves` 段 | 提交 S3 |
| 2.3 | 技能提供方落 host 半区 | C3 | 半区归属 | 提交 S3 |
| 2.4 | 技能契约落 host 半区（不进 shared） | C4 | 半区归属 | 提交 S3 |
| 2.5 | 两种布局都读到包根 `SKILL.md` | C3 | I1 后置条件 | 提交 S3 |
| 2.6 | 技能模块不硬编码相对深度 | C3 | I1 前置条件 | 提交 S3 |
| 2.7 | provider 对外行为不变 | C3 | I1 不变量 | 提交 S3 |
| 2.8 | 负例复演重现 `RT-14` | C3, C4 | 门禁负例 | 提交 S3 末尾 |
| 3.1 | `src/version.ts` 存在且同值 | C5 | I3 | 提交 S4 |
| 3.2 | 常量落 `src/` 根 | C5 | 落点契约 | 提交 S4 |
| 3.3 | 设置卡取值不变 | C5 | I3 消费点 | 提交 S4 |
| 3.4 | 五处点位同值 | C5 | lockstep 表 | 提交 S4 |
| 3.5 | 版本测试三条断言仍在 | C5 | 点位 3 | 提交 S4 |
| 3.6 | `deps` 段 `DEP-2` 归零 | C5 | 门禁 `deps` 段 | 提交 S4 |
| 3.7 | README 与 limits 正文不变 | C5 | 边界声明 | 提交 S4 |
| 4.1 | 单半区 spec 落 `tests/<half>/` | C6 | 归属规则 1 | 提交 S5 |
| 4.2 | 单 client feature 落 `tests/client/<feature>/` | C6 | 归属规则 2 | 提交 S5 |
| 4.3 | 跨半区或零 `src/` 导入可留根 | C6 | 归属规则 3 | 提交 S5 |
| 4.4 | shared / version 不计入归属 | C6 | 归属规则 4 | 提交 S5 |
| 4.5 | 相对 import 同步改写、用例数不变 | C6 | 改写清单 | 提交 S5 |
| 4.6 | `tests/` 下无 `src/` 不存在的目录 | C6 | 目录形态 | 提交 S5 |
| 4.7 | 四条规则重算与实况一致（枚举表） | C6 | 附 D | 收尾复核 |
| 4.8 | spec 语义一字不变 | C6 | 搬移纪律 | 提交 S5 |
| 4.9 | `tests` 段 `TEST-8` 11 → 0 | C6 | 门禁 `tests` 段 | 提交 S5 |
| 5.1 | 搬移用 `git mv` | C1–C6 | 搬移纪律 | 全部提交 |
| 5.2 | 十包 `typecheck` 退出码 0 | C1–C6 | 断链判据 | 收尾复核 |
| 5.3 | `halves` / `deps` 归零且其余不涨 | C1–C5 | 分段读数 | 收尾复核 |
| 5.4 | 不碰配置与判据 | C1–C6 | 边界声明 | 全部提交 |
| 5.5 | 验收命令形态（≤40 行 + 退出码） | C1–C6 | 命令形态 | 全部任务 |
| 5.6 | 产物清单增删即回滚 | C3, C5 | 产物等价 | 提交 S3 + S4 |
| 5.7 | 归属表逐行一致 | C6 | 附 D | 收尾复核 |

> 「流程」列的提交编号以 `System Flows` → 「提交切分与回滚点」为**唯一定义**：S1 balance 删 barrel、S2 usage 下沉、S3 figma-mcp `src/` 根收敛、S4 open-in-editor 版本常量落位、S5 测试归属下沉。本表不得另立编号，也不得与上游 `spec-standard-config-base` 的 A–E 混用。

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 `BalanceBarrelRemoval` | `dsh-cost-panel` · host 半区 | 删纯 barrel，调用点改指 `registry.ts` | 1.1, 1.2, 1.4, 1.7 | 无 | 目录形态 |
| C2 `UsageInstallSink` | `dsh-cost-panel` · host 半区 | 把含实现的 barrel 下沉到 `install.ts` | 1.1, 1.3, 1.5, 1.6, 1.7 | 无 | Service Interface |
| C3 `SkillProviderRelocation` | `dsh-figma-mcp` · host 半区 | 技能提供方迁入 host，锚点改注入 | 2.1–2.3, 2.5–2.8 | `node:fs/promises`（P0） | Service Interface |
| C4 `SkillContractRelocation` | `dsh-figma-mcp` · host 半区 | 契约镜像与断言迁入 host | 2.1, 2.2, 2.4, 2.8 | 无 | 目录形态 |
| C5 `VersionConstantRelocation` | `dsh-open-in-editor` · `src/` 根 | 版本常量从 client 半区迁到入口常量位 | 3.1–3.7, 5.6 | `dsh-plugin-shared`（P0） | Service Interface |
| C6 `TestAttribution` | 十个包 · `tests/**` | 按 import 归属下沉 13 个 spec + 1 个点位 3 迁移 | 4.1–4.8, 5.1, 5.7 | C1–C5 的最终路径（P0） | 数据/清单契约（附 D） |

### 源码形态（`dsh-cost-panel`）

#### C1 BalanceBarrelRemoval

| 字段 | 细节 |
| --- | --- |
| Intent | 删除 `src/host/balance/index.ts`，把三个调用点改为直接 import `registry.ts` |
| Requirements | 1.1, 1.2, 1.4, 1.7 |

**Responsibilities & Constraints**

- 该文件是**纯 barrel**（三组 `export { ... } from`，零实现，实测 research F1），故处置为删除而非下沉；不得为了「保持入口稳定」再造一个转发文件。
- 删除后 `balance/` 目录只剩具体实现文件（`adapter.ts` / `deepseek.ts` / `http.ts` / `opencode-go.ts` / `openrouter.ts` / `registry.ts`）。
- 三个调用点所需符号**全部**来自 `registry.ts`（`fetchBalance` / `listChannels` / `ChannelSpec` / `FetchBalanceOptions` / `KeyResolver` / `createCredentialKeyResolver`），故改写目标唯一。
- 不改 `registry.ts` 的导出面；不新增聚合文件。

**Dependencies**

- 入向：`src/host/balance-scheduler.ts`、`src/index.ts`、`tests/host/scheduler.spec.ts`（P0）。
- 出向：无（`registry.ts` 及既有实现文件不动）。
- 外部：无。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ] — 目录形态契约，无运行期接口变化。

**Implementation Notes**

- 集成：三处 import 的 specifier 由 `./balance/index.ts` / `./host/balance/index.ts` / `../../src/host/balance/index.ts` 改为指向 `registry.ts` 的同级路径。
- 校验：`node scripts/check-repo.mjs halves` 对 `R-1-CM-NAME-5` 由 2 处降为 1 处（`usage/` 尚未处置）；`pnpm -C packages/dsh-cost-panel test` 用例数与通过数不变。
- 风险：漏改任一处会在 `typecheck` 报「找不到模块」——这正是本 spec 选 `typecheck` 作权威判据的原因。

#### C2 UsageInstallSink

| 字段 | 细节 |
| --- | --- |
| Intent | 把 `usage/index.ts` 的装配实现下沉到 `usage/install.ts`，并去掉两组转发导出 |
| Requirements | 1.1, 1.3, 1.5, 1.6, 1.7 |

**Responsibilities & Constraints**

- 该文件**不是纯 barrel**：90 行里含 `InstalledUsageIndex` / `UsageHostContext` 两个接口与 `installUsageIndex` 实现（订阅 `session/event`、`liveSessions` 拿不到时 try/catch 降级），故处置为 `git mv` 到 `install.ts` 而非删除（research F2）。
- 新文件只保留「装配」这一职责：删掉转向 `usage-index.ts` 的 import 与两组 `export { ... } from`（`usage-index.ts` 与 `event-source.ts` 的导出面由各自文件承担，调用方直接 import）。
- 装配函数的签名、返回值形状与三禁令（不发网络请求、不注册 client/GUI 资源、不注册定时器、不落盘）逐字保留。
- 新增相对导入写 `.ts`（`allowImportingTsExtensions: true` 已开；`.js` 形态属 `R-1-CM-TYPE-4`，本 spec 不新建违规行）。

**Dependencies**

- 入向：`src/index.ts`、`tests/host/apply.spec.ts`、`tests/host/usage/usage.spec.ts`（P0）。
- 出向：`./usage-index.ts` 的 `createUsageIndex` 与相关类型（P0）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
import type { SessionEventLike, SessionHandle, UsageIndex } from './usage-index.ts'

/** `installUsageIndex` 的返回值（形状不变）。 */
export interface InstalledUsageIndex {
  readonly index: UsageIndex
  /** 已订阅的事件名（恒定 `['session/event']`）。 */
  readonly subscriptions: string[]
}

/** 宿主 ctx 的宽松投影（组合根传入真实 cordis ctx；结构兼容）。 */
export interface UsageHostContext {
  on(event: 'session/event', handler: (session: SessionHandle, event: SessionEventLike) => void): unknown
  /** `ctx.sessions.list()` 等；拿不到就返回空数组（降级）。 */
  liveSessions?: () => SessionHandle[]
}

/** 装配读数核心：订阅 `session/event` + 回填 live 会话内存快照。 */
export function installUsageIndex(ctx: UsageHostContext): InstalledUsageIndex
```

- 前置条件：`ctx.on` 必给；`liveSessions` 可缺省。
- 后置条件：`subscriptions` 恒等于已订阅的事件名数组；`installUsageIndex` 不产生任何 I/O、定时器或 client 资源注册。
- 不变量：`liveSessions` 抛错时降级为空数组（装配不因宿主能力缺席而失败）。

**Implementation Notes**

- 集成：`src/index.ts` 的一处 import 拆成三组——`installUsageIndex` + `type UsageHostContext` 来自 `./host/usage/install.ts`；`type SessionEventLike` + `type SessionHandle` 来自 `./host/usage/usage-index.ts`；`apply.spec.ts` 的 `type SessionEventHandler` 来自 `./usage/event-source.ts`，另两个类型来自 `usage-index.ts`。
- 校验：`halves` 段 `R-1-CM-NAME-5` 归零；`pnpm -C packages/dsh-cost-panel test` 用例数与通过数不变。
- 风险：`usage.spec.ts` 用的是 `.js` 扩展名（`R-1-CM-TYPE-4`），改写该行时写 `.ts`，使 `imports` 段由 40 降为 39——这是本 spec 唯一的跨段读数变化，必须在提交说明里点名。

#### C3 SkillProviderRelocation

| 字段 | 细节 |
| --- | --- |
| Intent | 技能提供方迁入 `host/skill.ts`，正文位置由入口模块注入 |
| Requirements | 2.1, 2.2, 2.3, 2.5, 2.6, 2.7, 2.8 |

**Responsibilities & Constraints**

- 归 host 半区的判据：文件用 `node:fs/promises` / `node:path` / `node:url`，并向宿主 `ctx.skills.registerProvider` 注册能力（research F3）；client 半区零引用。
- **不再自持相对深度**：删除模块级的 `SKILL_BODY_URL` / `SKILL_BODY_PATH` / `RESOURCE_BASE`，改由入参 `skillBodyUrl` 推导。理由见 research F4：`new URL('../SKILL.md', import.meta.url)` 只在「文件位于包根下一级」时成立，而 `src/host/skill.ts` 是包根下两级，源码布局会解析到不存在的 `src/SKILL.md`。
- 注入点必须是「在源码与产物中深度相同」的模块：`src/index.ts` 与 `lib/index.js` 都在包根下一级。
- 对外行为逐字保留：`list` 恒单候选（`source: 'bundled'`、`rank: 600`、`locator` 为正文 URL）、`get` 返回剥离 frontmatter 的正文与 `path`、读不到文件时抛含绝对路径的错误、`resourceBase` 为 `{ kind: 'directory', path: dirname(path) }`。
- 不把该实现搬进 `src/shared/`（`src/shared/` 只放两侧共用的类型与常量）。

**Dependencies**

- 入向：`src/index.ts`（`createSkillProvider` 的唯一生产调用点）、`tests/host/skill.spec.ts`（P0）。
- 出向：`./skill-contract.ts`（同目录，迁移后不变）；`node:fs/promises` / `node:path` / `node:url`（P0）。
- 外部：包根 `SKILL.md`（P0，运行期读）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
/** 供 `ctx.skills.registerProvider` 使用的 provider。 */
export function createSkillProvider(skillBodyUrl: URL): SkillProviderLike
```

- 前置条件：`skillBodyUrl` 指向包根 `SKILL.md`，且由「与包根相对深度为 1」的模块给出（`src/index.ts` / `lib/index.js` 的 `new URL('../SKILL.md', import.meta.url)`）。
- 后置条件：`list` 候选的 `locator` 等于入参 URL；`get` 的 `path` 等于 `fileURLToPath(入参)`，`resourceBase` 等于 `{ kind: 'directory', path: dirname(path) }`；读不到文件时抛出的错误文案含该绝对路径与后果说明。
- 不变量：`SKILL_PROVIDER_NAME` 恒为 `'dsh-figma-mcp'`；`INVOCATION` 双侧可调用；`BUNDLED_SKILL_RANK` 恒为 600；frontmatter 解析规则（`>` 折叠 / `|` 保行 / 引号剥离 / BOM 容忍）不变。

**Implementation Notes**

- 集成：`src/index.ts` 新增 `const SKILL_BODY_URL = new URL('../SKILL.md', import.meta.url)` 并在 `registerProvider(() => createSkillProvider(SKILL_BODY_URL))` 注入；`readRaw(path)` / `parseOrThrow(path, raw)` 收路径参数。
- 既有守卫：`packages/dsh-figma-mcp/scripts/verify-skill-bundle.mjs` 已在 `pnpm -C packages/dsh-figma-mcp build` 末尾断言**产物侧**「`lib/index.js` 的 `../SKILL.md` 指回包根」。本改造不动产物侧，故该守卫必须保持通过；它没有**源码侧**的等价断言，这正是「测试宿主 ENOENT 只在测试里暴露」的原因——本 spec 不补脚本（补门禁属另一批工作），由 `tests/host/skill.spec.ts` 承载源码侧证据。
- 校验：`pnpm -C packages/dsh-figma-mcp test`（含 `tests/host/skill.spec.ts` 的三条 provider 行为断言）与 `pnpm -C packages/dsh-figma-mcp build` 退出码均为 0；产物侧三件（`lib/index.js` / `lib/client.js` / `lib/client.js.map`）与改造前相同。
- 风险：若把 `lib/index.js` 的相对深度当成源码深度用（或反之），两种布局必有一侧读不到 `SKILL.md`——测试宿主会直接 ENOENT 暴露。

#### C4 SkillContractRelocation

| 字段 | 细节 |
| --- | --- |
| Intent | 契约镜像与形状断言随技能提供方迁入 `host/`，内容不变 |
| Requirements | 2.1, 2.2, 2.4, 2.8 |

**Responsibilities & Constraints**

- 归 host 半区的判据与 C3 **不同**：该文件零 import，但含 `assertSkillCandidate` / `assertSkillDefinition` 两个运行期断言（不是「两侧共用的类型与常量」），且 client 侧零引用（research F3）。故不进 `src/shared/`。
- 内容逐字保留：类型镜像（`SkillSourceLike` / `SkillInvocationPolicyLike` / `SkillResourceBaseLike` / `SkillCandidateLike` / `SkillDefinitionLike` / `SkillProviderLike` / `SkillRegistryLike`）、`CONTRACT_REFERENCE`（含宿主版本锚点）、`SKILL_NAME_PATTERN` 与两个断言函数。
- 迁移后与 C3 同目录，故 C3 内对 `./skill-contract.ts` 的 import 不需要改。

**Dependencies**

- 入向：`src/host/skill.ts`、`src/index.ts`（`type SkillRegistryLike`）、`tests/host/skill-contract.spec.ts`（P0）。
- 出向：无（零 import 是有意设计：不把宿主 skill 包版本钉进安装树）。
- 外部：无。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ] — 纯类型与纯断言的目录形态迁移。

**Implementation Notes**

- 集成：`src/index.ts` 改为 `import type { SkillRegistryLike } from './host/skill-contract.ts'`；`tests/host/skill-contract.spec.ts` 改为 `from '../src/host/skill-contract.ts'`。
- 校验：`halves` 段 `RT-14` 归零；`tests/host/skill-contract.spec.ts` 全绿。
- 风险：有人以后以「零 import 就能进 shared」为由把它挪回 `src/shared/`——设计在此显式记录否决理由（运行期断言不是 shared 形态）。

### 版本常量落位（`dsh-open-in-editor`）

#### C5 VersionConstantRelocation

| 字段 | 细节 |
| --- | --- |
| Intent | 版本常量从 `src/client/plugin-meta.ts` 迁到 `src/version.ts`，五处 lockstep 点位齐全 |
| Requirements | 3.1–3.7, 5.6 |

**Responsibilities & Constraints**

- 落点判据：版本常量是**入口级常量**，不属任何半区（`R-1-CM-RT-14` 把 `src/version.ts` 与 `src/index.ts` 并列为根白名单）。
- 内容逐字保留：`PLUGIN_NAME = 'dsh-open-in-editor'`、`PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.9.1')`，文件头注释沿用九包同款（叶子模块、禁 import 本包其它模块、`src` 禁 import `package.json` 的理由）。
- 版本号**不变**（仍 `0.9.1`），故点位 1（`package.json`）、4（包 README 的 blockquote）、5（`docs/limits/open-in-editor.md` 的 blockquote）都不改内容；点位 2 迁移、点位 3 搬到 `tests/` 根并重指。
- 「client 代码 import `src/version.ts`」有既有先例（`dsh-cost-panel` 的设置卡），且浏览器半区纯度门只拦 `@deepseek-ai/` 前缀值导入，共享包的值导入不受影响。

**Dependencies**

- 入向：`src/client/components/settings/open-in-editor-settings-card.tsx`（展示名与版本号）、`tests/version.spec.ts`（点位 3）。
- 出向：`@heavenzhen999/dsh-plugin-shared` 的 `definePluginVersion`（P0）；测试侧 `assertVersionMatchesPackageJson`（P0）。
- 外部：无。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
/** 展示/校验用短名 = 包名去 scope（V2 断言目标）。 */
export const PLUGIN_NAME = 'dsh-open-in-editor'
/** 版本常量：工厂产出冻结对象 `{ name, version }`；消费一律走 `.version`。 */
export const PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.9.1')
```

- 前置条件：`package.json` 的 `version` 是唯一真源。
- 后置条件：`PLUGIN_VERSION.version === package.json.version`；`PLUGIN_NAME === package.json.name` 去 scope。
- 不变量：文件除共享包外不 import 本包任何模块（叶子模块，防环）。

##### lockstep 五点位

| # | 点位 | 本 spec 的动作 | 取值 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-open-in-editor/package.json` 的 `version` | 不动 | `0.9.1` |
| 2 | `packages/dsh-open-in-editor/src/version.ts` | `git mv` 自 `src/client/plugin-meta.ts` | `0.9.1` |
| 3 | `packages/dsh-open-in-editor/tests/version.spec.ts` | 自 `tests/client/version.spec.ts` 迁到 `tests/` 根，import 改指 `../src/version.ts` | 断言 `0.9.1` |
| 4 | `packages/dsh-open-in-editor/README.md` 的版本 blockquote（第 3 行） | 不动 | `v0.9.1` |
| 5 | `docs/limits/open-in-editor.md` 的版本 blockquote（第 3 行） | 不动 | `v0.9.1` |

**Implementation Notes**

- 集成：设置卡的 import 由 `'../plugin-meta.ts'` 改为 `'../../version.ts'`；版本测试迁根后 import 由 `'../../src/client/plugin-meta.ts'` 改为 `'../src/version.ts'`（`readFileSync` 的 `new URL('../../package.json', ...)` 因为从 `tests/client/` 到 `tests/` 深了一级而变成 `'../package.json'`）。
- 校验：`node scripts/check-repo.mjs deps` 的 `R-2-CM-DEP-2` 归零；`pnpm -C packages/dsh-open-in-editor test` 用例数与通过数不变；`pnpm -C packages/dsh-open-in-editor build` 退出码 0、运行期产物三件与改造前相同（声明镜像 `lib/types/client/plugin-meta.d.ts` 变为 `lib/types/version.d.ts`，属预期，见 Testing Strategy 的判据口径）。
- 风险：版本测试从 `tests/client/` 迁到 `tests/` 根后，它只 import `src/version.ts` → 属「零半区归属」，规则允许留根（需求 4.4）；不要因为「它原来在 client 目录」而误判成需要下沉。

### 测试归属（十个包）

#### C6 TestAttribution

| 字段 | 细节 |
| --- | --- |
| Intent | 按 `R-1-CM-TEST-7` 四条规则把 13 个 spec 下沉、把 1 个版本测试迁到 `tests/` 根 |
| Requirements | 4.1–4.8, 5.1, 5.7 |

**Responsibilities & Constraints**

- 归属只由 spec 的 **import** 决定，不按文件名猜；`src/shared/**` 与 `src/version.ts` 不计入归属；`src/index.ts` 计为 host 半区入口（与「只 import `src/client/index.ts` 的入口注入类落 `tests/client/` 根」对称）。
- 目标目录必须已存在或是 `tests/` 下的半区名（`R-1-CM-TEST-1`）；不得在 `tests/` 下新建 `src/` 里不存在的目录（`stubs/` 除外）。
- 搬移后 spec 的标题、断言、替身引用与用例语义一字不变；只改路径与相对 import（含动态 `import()` 与 `vi.mock()` 目标）。
- 目标路径不得与既有文件同名（附 D 已逐条核对，无冲突）。

**Dependencies**

- 入向：C3 / C5 的最终路径（P0）——`figma-mcp` 的两个 spec 与 `open-in-editor` 的版本测试的归属取决于源码最终落位；C1 / C2 的 import 稳定性（P0）——`cost-panel` 的 spec 与它们同包，先让包内引用稳定再做搬移，回滚点才干净。`session-notification` / `git-worktree` / `ui-plus` 的 `src/` 本 spec 未改动，不构成依赖。
- 出向：各包 `vitest`（P0）；`tests/stubs/**`（P1，只被 `cost-panel` 的一个 spec 引用）。
- 外部：无。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ] — 数据/清单契约（附 D 表）。

**Implementation Notes**

- 集成：`git mv` 后逐文件改写相对 import，层数 +1；`packages/dsh-git-worktree/tests/index.spec.ts` 的 6 条 `vi.mock` 是最易漏改处。
- 校验：每包 `pnpm -C packages/<pkg> test` 的用例数与通过数与搬移前相同；`node scripts/check-repo.mjs tests` 由 11 处降为 0（该段判定器已认 `(?:\.\./)+src/(client|host)/` 与 `src/index.ts` 的 host 归属，判别力完整），且不得出现新的 `R-1-CM-TEST-1`。
- 风险：搬迁漏改相对 import 时，`TEST-8` 不会自行报错（它只判「留根 + 单半区」），故段读数归零与附 D 的枚举表**两者都要**：前者证明没有漏搬，后者证明搬对了目录。

##### 归属判定表（权威清单见附 D）

判定口径（与 `R-1-CM-TEST-7` 逐条对应）：

| 序 | 条件 | 应落 |
| --- | --- | --- |
| 1 | 只 import 单一 `src/client/<feature>/` | `tests/client/<feature>/` |
| 2 | 只 import 单一半区（`host` 或 `client`），无 feature 子目录 | `tests/<half>/` |
| 3 | 只 import `src/client/index.ts`（入口注入类） | `tests/client/` 根 |
| 4 | import 横跨两个半区 | `tests/` 根 |
| 5 | 只 import `src/shared/**` / `src/version.ts` / 非 `src/` 目标（脚本、零 import、只读盘） | `tests/` 根 |

## Error Handling

### Error Strategy

本 feature 的错误一律是**构建期/加载期的断链**，不做运行期降级：搬移一旦漏改引用，`typecheck` 与各包 `test` 会立刻变红，这正是本 spec 选它们作权威判据的原因。任何「为了让它先跑起来」的临时兼容（保留转发 barrel、加路径别名、双份文件）都被禁止——它们会把本次要消除的形态重新引入。

### Error Categories and Responses

| 错误 | 触发 | 响应 |
| --- | --- | --- |
| 模块找不到（`TS2307`） | 漏改调用点或 import 层数 | 立即修该引用；`typecheck` 报错文件即待改清单 |
| 用例数与基线不符 | spec 被搬错目录（`vitest` 的 `include` 是 `tests/**/*.spec.ts(x)`，搬错会整包不计） | 核对附 D 的落点；用例数必须逐包相同 |
| 技能正文读不到（`ENOENT`） | 锚点仍由 `src/host/skill.ts` 自持相对深度 | 把锚点移到入口模块注入（C3 前置条件），不复用旧常量 |
| 产物清单出现增删 | 迁入的文件被额外打入产物或丢失 | 按需求 5.6 回滚该提交，不「顺手修」构建配置（属 `config-base`） |
| `git mv` 目标已存在 | 目标路径与既有文件重名 | 停止并上报；本 spec 的附 D 已核对无冲突，出现冲突说明仓库已被别处改动 |
| 门禁读数与预期不符 | 分段读数与附 E 的预期表不一致 | 先核对是否 `config-base` 尚未实施；不得以「改判据」的方式对齐读数 |

### Monitoring

无运行时监控（本 feature 不改运行时路径）。留痕沿用 `docs/门禁规范.md` §2 / §4：门禁类命令全文落 `logs/<命令名>.log`，终端只回退出码与尾部 10 行；提交说明点名读数变化（`halves` 4→0、`deps` 1→0、`tests` 11→0、`imports` 40→39）。

## Testing Strategy

本 feature 的验证不依赖新增单测（改动是路径与落点，不是新逻辑），而依赖**门禁读数 + 全量类型检查 + 逐包测试 + 枚举表**四类证据；每类都要有改造前后的成对读数。

### 单元（既有用例的等价证据）

- 各包既有用例**一条不改语义**：搬移只改相对 import，标题、断言、替身引用逐字保留（需求 4.8）。
- 技能 provider 的三条行为断言（单候选 / frontmatter 单一真相 / 正文剥离）在 `tests/host/skill.spec.ts` 上复跑通过——这是 C3「对外行为不变」的直接证据。
- 版本三点断言（V1 常量与 `package.json` 一致、V2 短名、V3 字面量回归）在 `tests/version.spec.ts` 上复跑通过——这是 C5 的证据。

### 集成

1. **逐包测试**：`pnpm -C packages/<pkg> test`（10 个包）退出码 0，逐包用例数与通过数与基线相同。
2. **逐包类型**：`pnpm -r typecheck` 退出码 0（断链的权威判据）。
3. **产物等价**：`pnpm -C packages/dsh-figma-mcp build` 与 `pnpm -C packages/dsh-open-in-editor build` 退出码 0，且运行期产物三件（`lib/index.js` / `lib/client.js` / `lib/client.js.map`）与改造前相同（需求 5.6）。

> **产物等价的判据口径（执行期必须照此判）**：`pnpm build` 的实际链条是 `tsc -p tsconfig.build.json && tsdown [&& node scripts/verify-skill-bundle.mjs]`，因此它还会产出 `lib/types/**`，而 `lib/types/**` 是**源码目录形态的声明镜像**——`skill.ts` 进 `host/` 后它变成 `lib/types/host/skill.d.ts`，`plugin-meta.ts` 变 `version.ts` 后它变成 `lib/types/version.d.ts`。这类「声明产物的路径镜像」是本次搬移的**预期结果**，不属于需求 5.6 所说的产物增删；需求 5.6 的判据是「运行期产物集合（`lib/index.js`、`lib/client.js`、`lib/client.js.map`）不增不删」。基线采集（任务 1.1）必须同时记录两者，并在提交说明里把声明镜像的变化点明。

### E2E / 门禁

1. `node scripts/check-repo.mjs halves` → `R-1-CM-NAME-5` 0 处、`R-1-CM-RT-14` 0 处（段内合计 0）。
2. `node scripts/check-repo.mjs deps` → `R-2-CM-DEP-2` 0 处。
3. 分段读数比对：14 段逐段与基线（附 E）对照，除 `halves` −4、`deps` −1、`tests` −11、`imports` −1 外其余不变。
4. **判定器负例复演**（`docs/门禁规范.md` §2）：在 `src/host/usage/` 下临时放回一个 `index.ts`、在 `src/` 根临时放一个 `bootstrap.ts`，确认 `R-1-CM-NAME-5` 与 `R-1-CM-RT-14` 各复现一处，随即删除恢复。
5. **归属枚举**（与 `tests` 段互证）：对 `packages/*/tests/*.spec.ts` 逐个打印它 import 的半区集合，与附 D 的期望表逐行比对；段读数负责「没有漏搬」，枚举表负责「搬对了目录」。

> **退出码口径（执行期必须照此判，否则会误判为失败）**：`check-repo.mjs` 的判定是「有条目即退出码 1」。本 spec 完成后仓库仍剩其它族的存量违规（`config` 段属上游、`imports` 的 `TYPE-4` / `TYPE-6` 与 `locales` / `slots` 属后续 spec），故 `node scripts/check-repo.mjs`（全量）的退出码**仍是 1**。本 spec 的验收口径是「`halves` 段与 `deps` 段条目数为 0 + 其余段条目数不增」，唯一要求退出码 0 的命令是 `pnpm -r typecheck` 与各包 `test`。

### 验收命令形态（`docs/门禁规范.md` §2 / §4 + roadmap Constraints）

- 每条命令的输出 ≤ 40 行，且必须带退出码（`... > logs/x.log 2>&1; echo "exit=$?" | tee -a logs/x.log`）。
- 门禁类（`check:repo` 各段、`typecheck`、`test`）全文落 `logs/`，终端只回退出码与尾部 10 行。
- 清单类（分段读数、归属枚举）只回条数或表体，全文落盘。

## Migration Strategy

```mermaid
graph TB
    A[采集基线 S0] --> B[提交 S1 balance 删 barrel]
    B --> C[提交 S2 usage 下沉 install]
    C --> D[提交 S3 figma-mcp src 根收敛]
    D --> E[提交 S4 open-in-editor 版本常量落位]
    E --> F[提交 S5 测试归属下沉]
    F --> G[收尾：分段门禁 + 全量 typecheck/test + 枚举表]
    G --> H{读数与枚举达标}
    H -->|否| I[定位并回滚对应提交]
    H -->|是| J[收尾]
```

- 提交顺序与回滚点：每个提交独立可回滚，且回滚粒度是「一个判定族」——S1/S2 各自归零 `NAME-5` 的一处；S3 归零 `RT-14` 两处；S4 归零 `DEP-2`；S5 只搬测试。
- 校验检查点：S1/S2 后跑 `halves` 段 + 该包 `test`；S3 后跑 `halves` 段 + 该包 `test` + `build`；S4 后跑 `deps` 段 + 该包 `test` + `build`；S5 后跑逐包 `test`；收尾跑全量 `typecheck` 与分段聚合。
- PR 一律 merge commit，不 squash（`AGENTS.md`）。
- **前置**：上游 `spec-standard-config-base` 已落地（格式化基线与配置单一真源）。若它尚未落地，本 feature 的搬移会与格式化 diff 混杂，且分段读数的基数不同（附 E 已给出两种基数的换算方式）。

## Optional Sections

### Security Considerations

无认证、无敏感数据、无外部集成。唯一相关项：技能正文路径的注入不改变「不向用户目录落盘副本」的既有安全取向（provider 只读包内文件）；版本常量迁移不引入任何 I/O。

### Risks

| # | 风险 | 依据 | 处置 |
| --- | --- | --- | --- |
| 1 | 把「`tests` 段归零」当成搬迁完成的唯一证据：段读数只证「没有留在 `tests/` 根的单半区 spec」，证不出「搬对了目录」 | 判定器口径（`R-1-CM-TEST-8` 只判留根 + 单半区） | 段读数（11 → 0）与附 D 枚举表双判据（需求 4.7 / 4.9 / 5.7）；任务卡写明两者各自证什么 |
| 2 | 技能正文锚点搬迁后测试宿主 ENOENT | research F4 | 锚点注入 + 两种布局各校验一次（需求 2.5） |
| 3 | `usage/index.ts` 被误当成纯 barrel 直接删，实现丢失 | research F2 | 处置 B（`git mv` 后再删 re-export）；`installUsageIndex` 行为三条不变量逐条核对 |
| 4 | 搬移漏改 `vi.mock` / 动态 `import()` | research F7 | 逐包 `test` 作断链判据；`git-worktree` 的 6 条 `vi.mock` 单列进任务卡 |
| 5 | `config-base` 未落地导致读数基数与 `typecheck` 红绿不同 | research F8 | 任务 1.1 采集 `typecheck` 报错集合与分段基线；终态判据写「不新增」而非绝对值 |
| 6 | 版本测试迁根后被误判成「引入新留根 spec」 | research F5 | 它只 import `src/version.ts` → 零半区归属，规则允许留根（需求 4.4） |
| 7 | 有人以「零 import」为由把 `skill-contract.ts` 挪进 `src/shared/` | research F3 | C4 显式记录否决理由；`R-2-CM-PKG-1` 的 shared 语义 |

## Supporting References

### 附 A · 源码搬移一览（`git mv` 4 项 + `git rm` 1 项）

| # | 原路径 | 目标路径 | 备注 |
| --- | --- | --- | --- |
| M1 | `packages/dsh-cost-panel/src/host/balance/index.ts` | — | `git rm`：纯 barrel，零实现 |
| M2 | `packages/dsh-cost-panel/src/host/usage/index.ts` | `packages/dsh-cost-panel/src/host/usage/install.ts` | `git mv` 后删掉两组 `export { ... } from` 与其 `import` |
| M3 | `packages/dsh-figma-mcp/src/skill.ts` | `packages/dsh-figma-mcp/src/host/skill.ts` | `git mv` 后改造锚点为注入 |
| M4 | `packages/dsh-figma-mcp/src/skill-contract.ts` | `packages/dsh-figma-mcp/src/host/skill-contract.ts` | `git mv`，内容不变 |
| M5 | `packages/dsh-open-in-editor/src/client/plugin-meta.ts` | `packages/dsh-open-in-editor/src/version.ts` | `git mv`，内容不变 |

### 附 B · `installUsageIndex` 的三条不变量（改造前后必须逐字相同）

| # | 不变量 | 现值 |
| --- | --- | --- |
| 1 | 订阅面 | 只订阅 `'session/event'`；`subscriptions` 数组收集已订阅事件名 |
| 2 | 降级 | `ctx.liveSessions` 缺省或抛错 → 返回空数组（`try/catch`；注释文本原样保留——注释里的计划坐标治理属 `spec-standard-comments`，本 spec 不改注释内容） |
| 3 | 禁令 | 不发网络请求、不注册 client/GUI 资源、不注册定时器、不落盘 |

### 附 C · 技能 provider 的对外行为（改造前后必须逐字相同）

| # | 行为 | 现值 |
| --- | --- | --- |
| 1 | `provider.name` | `'dsh-figma-mcp'`（`SKILL_PROVIDER_NAME`） |
| 2 | `list()` | 恒 1 个候选：`source: 'bundled'`、`rank: 600`、`locator` = 正文 URL、`invocation` 双侧可调用、`provider` 同上 |
| 3 | `get()` | `path` = 正文绝对路径、`content` = 剥离 frontmatter 的正文、`resourceBase` = `{ kind: 'directory', path: dirname(path) }` |
| 4 | 解析规则 | `---` 包裹的 frontmatter；`>` 折叠为单行、`|` 保留换行；容忍 BOM；`name` 须 kebab-case；缺 `name` / `description` 抛错并点名缺的键 |
| 5 | 读不到文件 | 抛错，消息含绝对路径与「技能不会出现在技能目录」的后果 |

### 附 D · 测试归属权威表（改造后必须与此表逐行一致）

> **枚举口径**：root spec 的半区集合由命令抽取，抽取必须同时识别三种形态——`../src/<half>/`（半区目录）、`../src/index.ts`（host 入口，计为 host）、`../src/shared/` 与 `../src/version.ts`（不计入归属）。只抽 `../src/(client|host)/` 会把「跨两半区」误判成单 client（如 `dsh-ui-plus/tests/smoke.spec.ts` 同时 import `client/*` 与 `src/index.ts`），也会把「只 import `src/index.ts`」误判成零归属。被搬移的 11 个 spec 的落点由 S5 提交的 `R` 记录核对，不进 root 枚举表。

**下沉到 `tests/host/`（9 个）**

| 包 | 原路径 | 目标路径 |
| --- | --- | --- |
| `dsh-cost-panel` | `tests/credential-chain.spec.ts` | `tests/host/credential-chain.spec.ts` |
| `dsh-cost-panel` | `tests/scaffold.spec.ts` | `tests/host/scaffold.spec.ts` |
| `dsh-figma-mcp` | `tests/index.spec.ts` | `tests/host/index.spec.ts` |
| `dsh-figma-mcp` | `tests/skill.spec.ts` | `tests/host/skill.spec.ts` |
| `dsh-figma-mcp` | `tests/skill-contract.spec.ts` | `tests/host/skill-contract.spec.ts` |
| `dsh-git-worktree` | `tests/index.spec.ts` | `tests/host/index.spec.ts` |
| `dsh-open-in-editor` | `tests/index.spec.ts` | `tests/host/index.spec.ts` |
| `dsh-session-notification` | `tests/scaffold.spec.ts` | `tests/host/scaffold.spec.ts` |

**按 `DEP-2` 点位 3 迁根（1 个）**

| 包 | 原路径 | 目标路径 |
| --- | --- | --- |
| `dsh-open-in-editor` | `tests/client/version.spec.ts` | `tests/version.spec.ts` |

**改造后留根的 18 个 spec（全部属「跨两半区」或「零半区归属」）**

| 包 | 留根 spec | 归类 |
| --- | --- | --- |
| `dsh-cost-panel` | `version.spec.ts` | 零半区（仅 `src/version.ts`） |
| `dsh-figma-mcp` | `bundle-entry-id.spec.ts` | 零半区（仅 `shared/config.ts`） |
| `dsh-figma-mcp` | `skill-bundle.spec.ts` | 零半区（import 脚本 `scripts/verify-skill-bundle.mjs`） |
| `dsh-figma-mcp` | `version.spec.ts` | 零半区 |
| `dsh-git-worktree` | `select-css.spec.ts` | 零半区（只读盘） |
| `dsh-git-worktree` | `version.spec.ts` | 零半区 |
| `dsh-open-in-editor` | `smoke.spec.ts` | 跨两半区（client + host） |
| `dsh-open-in-editor` | `version.spec.ts` | 零半区（本次迁入） |
| `dsh-plugin-shared` | `divider-rules.spec.ts` | 零半区（只读盘） |
| `dsh-plugin-shared` | `version.spec.ts` | 零半区 |
| `dsh-session-notification` | `package-assets.spec.ts` | 零半区（只读盘） |
| `dsh-session-notification` | `version.spec.ts` | 零半区 |
| `dsh-ui-plus` | `smoke.spec.ts` | 跨两半区（client + host） |
| `dsh-ui-plus` | `version.spec.ts` | 零半区 |

### 附 E · 分段读数基线与预期终态

**基线（开工前重采；下表为本轮生成期实测值——`config-base` 尚未实施时的口径）**

| 段 | 读数 | 段 | 读数 |
| --- | --- | --- | --- |
| `packages` | 0 | `imports` | 40（`TYPE-4` 37 + `TYPE-6` 3） |
| `package-json` | 0 | `shared` | 0 |
| `config` | 30（`RT-3` 11 + `RT-4` 9 + `RT-5` 10） | `deps` | 1（`DEP-2`） |
| `root` | 0 | `locales` | 2 |
| `scripts` | 0 | `slots` | 3 |
| `halves` | 4（`NAME-5` 2 + `RT-14` 2） | `docs` / `limits` | 0 / 0 |
| `tests` | 11（`TEST-8` 11，全部落在附 D 的搬迁清单内） | | |
| 合计 | **91** | | |

**预期终态（增量口径）**

| 段 | 变化 | 原因 |
| --- | --- | --- |
| `halves` | 4 → 0 | `balance/index.ts`、`usage/index.ts` 删除/下沉；`skill*.ts` 迁入 `host/` |
| `deps` | 1 → 0 | 新增 `dsh-open-in-editor/src/version.ts` |
| `tests` | 11 → 0 | 11 个单半区留根 spec 全部下沉到 `tests/host/` 或 `tests/client/`（附 D） |
| `imports` | 40 → 39 | `tests/host/usage/usage.spec.ts:15` 那一行由 `.js` 改写为 `.ts`（本 spec 唯一触碰的 `TYPE-4`；`TYPE-4` 整族归 `spec-standard-types` 需求 8，本 spec 之后的 `imports` 段终态由它决定） |
| 其余 10 段 | 不变 | 本 spec 不碰配置、包清单、脚本、文案命名空间、槽名常量、文档 |

> 全量读数一律按**开工前重采**判：本轮实测 91，本 spec 的减量为 `halves` −4、`deps` −1、`tests` −11、`imports` −1，故终态为 74（91 − 17）。若上游 `config-base` 已落地，则 `config` 段先归零（91 → 61），本 spec 终态相应为 44（61 − 17），增量结论不变。
