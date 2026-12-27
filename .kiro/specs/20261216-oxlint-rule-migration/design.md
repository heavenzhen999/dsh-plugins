# 设计文档

## Overview

**Purpose**：为仓库规则维护者提供可定位、可核对的本地 oxlint 规则边界：`scripts/check-repo.mjs` 中可迁的静态检查进入 `scripts/oxlint-plugin-dsh`，每条规则独占一个以条款编号命名的文件，判定、配置、登记与条款文档保持一致。
**Users**：修改 `scripts/oxlint-plugin-dsh` 规则或门禁判据的开发者、阅读 `docs/standards` 的条款维护者、提交前运行 `pnpm check:all` 的提交者。
**Impact**：本地规则从单文件入口变为 46 个按条款编号命名的规则文件；`scripts/check-repo.mjs` 移除已迁检查、保留 22 个检查段与部分迁移条款的剩余半边；`scripts/check-standards.mjs` 按规则文件核对消息与登记。

### Goals

- 完整迁入 21 条可完整迁移条款，4 条部分迁移条款只迁可单文件判定的半边，未迁与剩余判据留在 `scripts/check-repo.mjs`。
- 46 条本地规则的规则名、文件名、配置启用面、登记表与条款消息保持一致。
- 保持现有条款语义、负例行为与 `pnpm check:all` 9 项门禁强度，不改变业务包、版本与发布面。

### Non-Goals

- 不新增条款、业务功能、依赖或对外发布字段，不修无关缺陷。
- 不把需要跨文件统计、目录遍历或全仓存在性信息的判据强行迁入规则。
- 不改动既有已收口 spec 产物、历史 `docs/plans/**`、包源码、测试、`docs/limits/**` 或设计稿。

## Boundary Commitments

### This Spec Owns

- `scripts/oxlint-plugin-dsh/` 的插件入口、46 个 `R-*.mjs` 规则文件、规则共享助手，以及 `.oxlintrc.json` 中本地规则的启用面。
- `scripts/check-repo.mjs` 中已迁检查的移除、4 条部分迁移条款剩余半边的保留、22 个检查段的行为，以及 `R-1-CM-RT-13` 的规则文件命名例外。
- `scripts/check-standards.mjs` 的拆分后规则文件读取、消息条款编号核对与登记/启用面等集核对。
- `docs/standards/1-common-规则集承载.md`、`docs/门禁规范.md` 与受影响条款文件的登记、归属、判定方式及负例复验说明。

### Out of Boundary

- 不改 `packages/**` 业务源码与测试、依赖版本、包版本号、`README.md`、`docs/limits/**`、`package.json` 的发布面与设计稿。
- 不改未迁检查段的判定口径，不改 4 条部分迁移条款剩余半边的语义；不借迁移放宽、加严或改写条款。
- 不把规则判定扩展为跨文件分析、文件系统遍历、网络请求或持久化行为；不新增条款编号。

### Allowed Dependencies

- 上游 `docs/standards/**` 的条款编号与现行条款文本；`scripts/lib/*` 既有纯判定助手（`src-scan`、`view-scan`、`cfg-ast`、`plan-coordinate`、`repo`、`clauses` 等）。
- 运行时使用仓库当前锁定的 Node.js ESM、oxlint `jsPlugins` 与 TypeScript 解析能力；不新增第三方依赖。
- 规则以 `process.cwd()` 推导仓库根并用 `toRepoPath` 归一化文件名，只读取当前文件的 AST/源码文本与仓库相对路径。

### Revalidation Triggers

- 条款编号新增、作废、重命名或合并，导致本地规则集合或 46 条基线变化。
- 规则消息模板、条款编号括注格式、规则登记表格式、`.oxlintrc.json` 启用面结构或 `check-standards` 核对口径变化。
- 某条款从完整迁移改为部分迁移、剩余半边变更，或 `scripts/check-repo.mjs` 段落边界调整。
- 引入新的规则依赖、跨文件判定，或修改 `oxlint-plugin-helpers.mjs` / `oxlint-plugin-text-helpers.mjs` 的无 IO 边界。

## Architecture

### Existing Architecture Analysis

`scripts/check-repo.mjs` 以分段函数承担目录、导入形态、路由、组件、注释、槽位、配置等静态检查，按命令行段名运行；`scripts/check-standards.mjs` 承担规范元断言 S1–S6；`.oxlintrc.json` 用 `jsPlugins` 加载本地插件，规则键为 `dsh/<规则名>`。改造前插件只有一个集合入口，规则名是旧 kebab 名。

仓库已有可沿用的模式：纯 ESM `.mjs` 脚本、`scripts/lib` 下的无 IO 判据模块、按仓库相对路径正则过滤判定面、规则消息以全角 `（R-…）` 收尾、本地规则在 `docs/standards/1-common-规则集承载.md` 登记、归属在 `docs/门禁规范.md` 汇总。`.kiro/steering` 仅有 `roadmap.md`，没有 `product.md` / `tech.md` / `structure.md`；本设计以现有脚本、条款文档与 `AGENTS.md` 约束为依据。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  Config[规则启用配置] --> Entry[插件入口]
  Entry --> Rules[单规则文件族]
  Rules --> Helpers[规则共享助手]
  Rules --> Lib[既有判据助手]
  Helpers --> Lib
  RepoScript[仓库检查脚本] --> Remainder[未迁与剩余半边]
  StandardsScript[规范元断言脚本] --> Rules
  StandardsScript --> Config
  StandardsScript --> Docs[规则文档与登记表]
  Gate[全量门禁入口] --> RepoScript
  Gate --> Config
  Gate --> StandardsScript
```

**Architecture Integration**：

- 选定模式：薄插件入口 + 一条款一规则文件 + 无 IO 共享助手；规则只做单文件 AST/文本判定并通过 `context.report` 报出违规。
- 领域/功能边界：规则文件拥有条款判定与消息模板；入口只负责导入注册；共享助手只提供无业务语义的判定工具；`check-repo` 拥有剩余半边与未迁段；`check-standards` 拥有元断言；文档层拥有登记、归属与判定方式。
- 保留既有模式：`jsPlugins` 加载、`dsh/<条款编号>` 配置键、`（R-…）` 消息括注、`check-repo` 的段名与退出码形态、全角中文消息。
- 依赖方向：PluginEntry 只依赖 RuleModules；RuleModules 直接依赖 RuleHelpers 与既有 `scripts/lib` 判定模块；RuleHelpers 只依赖既有 `scripts/lib` 纯助手；CheckRepo 与 CheckStandards 只读取各自校验对象。`Config` 与 `Docs` 是并列产物，由 CheckStandards 分别读取核对集合一致性，不存在文档生成配置的依赖。
- 新组件的理由：`oxlint-plugin-helpers.mjs` 与 `oxlint-plugin-text-helpers.mjs` 把原先分散在旧插件单体与 `check-repo` 的共享判定抽成可复用纯助手；单规则文件满足命名与独立定位要求；`check-standards` 的规则文件读取适配拆分后的消息定位。
- Steering 符合度：缺少核心 steering 文档时以现有门禁实现与条款体系为准；不新增外部模式或依赖。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
|-------|------------------|-----------------|-------|
| 规则插件 / CLI | 仓库现有 Node.js ESM、oxlint `jsPlugins` | 加载入口、运行 46 条规则并输出违规 | 不新增依赖与插件加载协议 |
| 判定支撑 | 仓库现有 `typescript` 解析与 `scripts/lib/*` | 提供 AST、文本解析、条款与仓库路径判定 | 复用既有助手，不改业务语义 |
| 文档 / 元断言 | Markdown 与 `scripts/check-*.mjs` | 登记规则、归属表、判定方式；校验集合与消息 | 由现有门禁命令核验 |

## File Structure Plan

### Directory Structure

```text
scripts/
├── oxlint-plugin-dsh/
│   ├── index.mjs                    # 仅导入并注册 46 条规则，导出 plugin.rules；不内联规则实现
│   └── R-*.mjs                      # 46 个单规则文件；文件名 = 导出规则名 = 条款编号
├── lib/
│   ├── oxlint-plugin-helpers.mjs    # 规则共享的路径、AST、组件与生命周期判定助手（无 IO）
│   ├── oxlint-plugin-text-helpers.mjs # 规则共享的文本解析与注释/文档块助手（无 IO）
│   ├── src-scan.mjs                 # 既有路由/面/样式注入判定的复用来源（不改）
│   ├── view-scan.mjs                # 既有组件形态判定的复用来源（仅同步注释路径）
│   ├── plan-coordinate.mjs          # 既有坐标判定的复用来源（仅同步注释路径）
│   ├── cfg-ast.mjs                  # 既有配置 schema 与快照 AST 判定（不改）
│   └── repo.mjs / clauses.mjs 等    # 既有仓库与条款读取助手（不改）
├── check-repo.mjs                   # 移除已迁检查；保留 22 个段与 4 条部分迁移条款的剩余半边
└── check-standards.mjs              # S5/S6：按规则文件读取消息、核对登记表与启用面等集
.oxlintrc.json                       # jsPlugins 指向入口；46 条 dsh/<条款编号> 规则为 error
docs/
├── 门禁规范.md                       # 归属表同步实际承载载体与判定命令
└── standards/
    ├── 1-common-规则集承载.md        # 本地规则登记表 46 行
    ├── 1-common-工程基线.md          # R-1-CM-RT-13 命名例外等
    ├── 1-common-类型与依赖.md        # TYPE 迁移态判定方式
    ├── 1-common-注释与文档.md        # DOC 完整迁移与剩余半边说明
    ├── 1-common-测试形态.md          # TEST 完整迁移与剩余半边说明
    ├── 1-common-命名与目录.md        # 旧规则名到条款编号的说明同步
    ├── 1-host-路由与端面.md          # ROUTE 全量迁入说明
    ├── 1-host-配置与设置.md          # CFG-1/2/3 迁入说明
    ├── 1-host-生命周期.md            # 旧规则名同步
    ├── 1-client-组件形态.md          # VIEW-3/4 迁入说明
    ├── 1-client-注册与槽位.md        # SLOT-1/3 与 SLOT-7 半边说明
    └── 1-client-locales与样式.md     # I18N-4 半边说明
```

46 个规则文件由三组构成：既有 21 条本地规则拆分（`R-1-CM-NAME-1/2/3/4/7`、`R-1-CM-TYPE-1/2/8`、`R-1-CM-DOC-1/2`、`R-1-HS-LIFE-1/2/3/4`、`R-1-HS-ROUTE-1/3/6`、`R-1-CL-VIEW-1/2`、`R-1-CL-I18N-3/5`），完整迁移 21 条（需求 1 所列），部分迁移 4 条（`R-1-CM-TEST-2`、`R-1-CM-DOC-6`、`R-1-CL-SLOT-7`、`R-1-CL-I18N-4`）。

组件 ↔ 文件映射：PluginEntry → `scripts/oxlint-plugin-dsh/index.mjs`；RuleModules → `scripts/oxlint-plugin-dsh/R-*.mjs`；RuleHelpers → `scripts/lib/oxlint-plugin-helpers.mjs`、`scripts/lib/oxlint-plugin-text-helpers.mjs`；CheckRepo → `scripts/check-repo.mjs`；CheckStandards → `scripts/check-standards.mjs`；RuleMetadata → `.oxlintrc.json`、`docs/standards/1-common-规则集承载.md`、`docs/门禁规范.md` 与受影响条款文件。

### Modified Files

- `scripts/oxlint-plugin-dsh/index.mjs` — 改为薄入口：导入并注册 46 条规则，导出 `plugin.rules`。
- `scripts/oxlint-plugin-dsh/R-*.mjs` — 46 个单规则文件，承载各条款的判定与消息；`R-1-CM-NAME-7.mjs` 在同一文件内合并两个检查面。
- `scripts/lib/oxlint-plugin-helpers.mjs`、`scripts/lib/oxlint-plugin-text-helpers.mjs` — 新增无 IO 共享助手；被规则模块复用。
- `scripts/check-repo.mjs` — 移除已迁检查与配置面已迁块，保留其余 22 个检查段、4 条部分迁移条款剩余半边，并在 `scripts` 段加入规则文件命名例外。
- `scripts/check-standards.mjs` — 规则文件枚举与消息定位改为按文件读取；零规则/零消息报错语义保持不变；核对登记表与启用面。
- `.oxlintrc.json` — 保留 `jsPlugins` 入口，本地规则启用面为 46 条 `dsh/<条款编号>`，级别 `error`。
- `docs/standards/1-common-规则集承载.md` — 本地规则登记表改为 46 条 `dsh/<条款编号>` 到条款编号的逐行映射。
- `docs/门禁规范.md` — 受影响规则族的载体与判定命令更新为 `pnpm lint` 与对应 `check-repo` 段的实际组合。
- 受影响条款文件 — `1-common-{类型与依赖,注释与文档,测试形态,命名与目录,工程基线}.md`、`1-host-{路由与端面,配置与设置,生命周期}.md`、`1-client-{组件形态,注册与槽位,locales与样式}.md`：同步判定方式、规则名与部分迁移剩余半边说明；`R-1-CM-RT-13` 写明命名例外。
- `scripts/lib/view-scan.mjs`、`scripts/lib/plan-coordinate.mjs` — 仅同步指向新规则文件的注释路径，不改变判定逻辑。

## System Flows

```mermaid
flowchart LR
  Input[待检文件或仓库状态] --> Need{判定所需信息}
  Need -->|单文件 AST 或文本| Rule[本地 oxlint 规则]
  Need -->|路径存在性 目录枚举 或 跨文件唯一性| Script[check-repo 剩余段]
  Rule --> Lint[oxlint lint]
  Script --> RepoCheck[check-repo 命令]
```

关键决策：4 条部分迁移条款没有隐式兜底执行器；单文件可判定的半边由规则报出，需要全仓信息的半边由 `scripts/check-repo.mjs` 对应段报出。两边的判定面在 Components 的矩阵中固定，迁移不得把同一违例同时匹配到两边。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
|-------|--------|--------------|--------------|--------|
| 1.1 | 21 条迁移规则由 oxlint 报出并保留条款编号 | RuleModules, PluginEntry | 规则模块契约、条款消息 | oxlint 加载并运行规则 |
| 1.2 | 迁移后零误报且保持原判定口径 | RuleModules, RuleHelpers | 规则模块契约 | 单文件 AST/文本判定 |
| 1.3 | 违例留在原条款编号 | RuleModules | 消息模板契约 | 规则报告 |
| 1.4 | `lint` 覆盖且脚本不重复报 | PluginEntry, CheckRepo | 配置启用契约、段契约 | 全量门禁 |
| 2.1 | TEST-2 按后缀与命名/目录拆分 | RuleModules, CheckRepo | 部分迁移分面表 | 规则与 `tests` 段各自判定 |
| 2.2 | DOC-6 按注释形态与存在性拆分 | RuleModules, CheckRepo | 部分迁移分面表 | 规则与 `docs` 段各自判定 |
| 2.3 | SLOT-7 按 `.tsx` 与目录拆分 | RuleModules, CheckRepo | 部分迁移分面表 | 规则与 `slots` 段各自判定 |
| 2.4 | I18N-4 按注入面与目录/文件拆分 | RuleModules, CheckRepo | 部分迁移分面表 | 规则与 `styles` 段各自判定 |
| 2.5 | 同一违例不重复报 | RuleModules, CheckRepo | 部分迁移分面表 | 双载体边界 |
| 3.1 | 一规则一文件，文件名与规则名一致 | PluginEntry, RuleModules | 文件与注册契约 | 入口注册 |
| 3.2 | 四类集合均为 46 条 | PluginEntry, RuleMetadata | 集合等集契约 | 五处一致性核对 |
| 3.3 | `R-1-CM-NAME-7` 合并两个检查面 | RuleModules | 规则模块契约 | 单规则文件运行 |
| 3.4 | `R-1-CM-RT-13` 规则文件命名例外 | CheckRepo, RuleMetadata | 脚本段例外契约 | 脚本命名检查 |
| 3.5 | 配置与登记无旧规则生效名 | RuleMetadata | 登记/配置契约 | 集合检查 |
| 4.1 | 消息句末带条款编号括注 | RuleModules, CheckStandards | 消息模板契约 | 规范元断言 |
| 4.2 | 配置 46 条本地规则均为 `error` | RuleMetadata | 启用面契约 | 配置读取 |
| 4.3 | 登记表 46 行与配置等集一致 | RuleMetadata, CheckStandards | 登记表契约 | S6 核对 |
| 4.4 | `check-standards` 按规则文件核对并可失败退出 | CheckStandards | 元断言契约 | S5/S6 读取规则文件 |
| 4.5 | 归属表与条款判定方式反映实际载体 | RuleMetadata, CheckRepo, CheckStandards | 文档同步契约 | 文档核对 |
| 4.6 | `R-1-CM-RT-13` 条款写明例外 | RuleMetadata, CheckRepo | 条款文档契约 | 条款阅读与脚本检查 |
| 5.1 | `pnpm check:all` 9 项通过 | PluginEntry, CheckRepo, CheckStandards | 门禁退出码契约 | 全量门禁 |
| 5.2 | 21+4 各判定面负例可验证 | RuleModules, CheckRepo | 临时探针验证契约 | 注入后复跑 |
| 5.3 | 无漏判、重复判或空判弱化 | RuleModules, CheckRepo, CheckStandards | 规则与元断言契约 | 负例与门禁 |
| 5.4 | 范围受限且不回归业务面 | RuleMetadata, CheckRepo | 边界文档与文件清单 | 变更面核对 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| PluginEntry | 插件装配 | 导入并注册 46 条规则模块，导出 `plugin.rules` | 1.1, 1.4, 3.1, 3.2, 4.2 | RuleModules（P0） | 模块导出契约 |
| RuleModules | 规则判定 | 一条款一文件，完成本条款判定并输出带条款编号的消息 | 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 4.1, 5.2, 5.3 | PluginEntry（P0）, RuleHelpers（P0） | 规则模块契约 |
| RuleHelpers | 判定支撑 | 提供无 IO、无状态单文件 AST/文本助手并复用既有 lib | 1.2, 2.1, 2.2, 2.3, 2.4, 3.3 | 既有 `scripts/lib/*`（P1） | 纯函数接口 |
| CheckRepo | 仓库静态门禁 | 保留 22 段与 4 条剩余半边，移除已迁检查并维持原输出/退出码 | 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.4, 4.5, 5.1, 5.3, 5.4 | 既有 `repo`/`src-scan` 等（P0） | 分段 CLI 契约 |
| CheckStandards | 规范元断言 | 按规则文件读取消息并核对条款编号、登记与启用面 | 4.1, 4.3, 4.4, 4.5, 5.1, 5.3 | RuleModules（P0）, RuleMetadata（P0） | S5/S6 断言契约 |
| RuleMetadata | 配置与文档 | 使配置启用面、登记表、归属表、条款判定方式一致 | 2.1, 2.2, 2.3, 2.4, 3.2, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.4 | CheckStandards（P0） | 三表等集契约 |

### 规则插件域

#### PluginEntry

| 字段 | 细节 |
|-------|--------|
| Intent | 作为唯一插件入口，只导入并注册 46 个规则模块 |
| Requirements | 1.1, 1.4, 3.1, 3.2, 4.2 |

**Responsibilities & Constraints**
- 导入 `R-*.mjs` 规则模块，以条款编号作为 `rules` 的键导出；不内联规则判定逻辑、不读取其它仓库文件。
- 入口注册清单与 `.oxlintrc.json` 的 46 条 `dsh/<条款编号>` 启用项保持同名同集合。

**Dependencies**
- 入向：`.oxlintrc.json` 经 `jsPlugins` 加载入口（P0）；出向：RuleModules 的 46 个模块（P0）；外部：oxlint JS 插件 API（P0，既有依赖）。

**Contracts**：API（插件模块导出）
- 默认导出对象含 `rules` 映射；键集合严格等于 46 个规则文件的 stem 与条款编号。
- 不写文件、不修改全局状态；模块导入不产生规则判定副作用。

**Implementation Notes**
- 入口只做装配；新增/删除规则需同步入口导入、`rules` 映射与登记表。

#### RuleModules

| 字段 | 细节 |
|-------|--------|
| Intent | 每条规则在自己的文件中完成单一或指定多面条款判定与消息报告 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 4.1, 5.2, 5.3 |

**Responsibilities & Constraints**
- 每个 `R-*.mjs` 默认导出一个规则模块；文件名、规则标识与条款编号逐字一致；同条款多个检查面合并在同一文件中。
- 规则只读当前文件的 AST/源码文本，用 `toRepoPath` 和既有仓库相对路径模式限定判定面；判定口径、消息语义与原条款保持一致，不引入漏判、重复判或空判弱化。
- 每条消息在句末带全角 `（R-…）` 条款编号括注；`R-1-CM-NAME-7.mjs` 同时覆盖下划线前缀与标识符大小写两个面。

**Dependencies**
- 入向：由 PluginEntry 注册（P0）；出向：RuleHelpers 的共享助手与既有 `scripts/lib` 纯判定模块（P0/P1）；外部：oxlint 规则上下文与 TypeScript AST 节点（P0，既有依赖）。

**Contracts**：State（规则模块契约）
- 规则模块导出形态为 `{ meta, create }`；`meta.messages` 记录消息模板，模板结尾为条款编号括注。
- `create(context)` 返回 AST 访问器；违规通过 `context.report` 以消息 ID 报出，不直接写标准输出、不落盘、不发起网络请求。
- 每个规则文件只依赖共享助手、既有判定模块与 oxlint 上下文，不依赖其它规则模块或入口。

**Implementation Notes**
- 判定形态复杂且已存在既有纯模块时直接复用（如配置 AST、路由形态、组件形态），避免在规则文件内复制一套实现。

#### RuleHelpers

| 字段 | 细节 |
|-------|--------|
| Intent | 为规则模块提供无 IO、无状态的路径/AST/文本判定能力 |
| Requirements | 1.2, 2.1, 2.2, 2.3, 2.4, 3.3 |

**Responsibilities & Constraints**
- `oxlint-plugin-helpers.mjs` 负责路径归一化、AST 遍历、组件/生命周期/路由判定等助手；`oxlint-plugin-text-helpers.mjs` 负责导入记录解析、注释剥离、文档块读取等纯文本助手。
- 助手不接受文件路径以外输入、不读文件、不读环境、不落盘；只做判定，不拼装规则消息。
- 既有 `src-scan`、`view-scan`、`cfg-ast`、`plan-coordinate` 的判定导出保持兼容复用，不改变语义。

**Dependencies**
- 入向：RuleModules（P0）；出向：既有 `scripts/lib` 模块（P1）；外部：无新增依赖。

**Contracts**：Service（纯函数接口）
- 每个导出的助手接受 AST/文本/节点/文件名，返回布尔值、命中列表、行号或结构化信息；无副作用。
- 助手不捕获规则特定上下文、不读取仓库真实文件内容；对 `toRepoPath` 之外的文件名保持可预测的透传或跳过语义。

**Implementation Notes**
- 新增助手须同时审查不引入跨文件 IO，且仅服务现有单文件判定边界。

### 仓库门禁域

#### CheckRepo

| 字段 | 细节 |
|-------|--------|
| Intent | 保留 `scripts/check-repo.mjs` 22 个检查段的职责与 4 条部分迁移条款的剩余半边 |
| Requirements | 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.4, 4.5, 5.1, 5.3, 5.4 |

**Responsibilities & Constraints**
- 移除已迁入规则的检查函数与配置面块，保留 `packages`、`package-json`、`config`、`root`、`scripts`、`barrel`、`halves`、`faces`、`styles`、`shared`、`deps`、`locales`、`slots`、`docs`、`todo`、`limits`、`tests`、`degrade`、`coordinates`、`artifacts`、`oxlintrc`、`spec` 共 22 段。
- 保留以下 4 条部分迁移条款的剩余半边，判定口径、消息与退出码不因迁移改变：

| 条款 | 本地 oxlint 规则判定面 | `scripts/check-repo.mjs` 剩余判定面 | 段 |
|-------|--------------------------|--------------------------------------|------|
| `R-1-CM-TEST-2` | 含用例调用但文件名非 `*.spec.ts` / `*.spec.tsx` 后缀 | `*.test.*` 命名与 `__tests__/` 目录 | `tests` |
| `R-1-CM-DOC-6` | 注释中的机器绝对路径、`UP` 裸引用、非仓根全路径写法 | 仓根路径存在性、包内裸文件名唯一性 | `docs` |
| `R-1-CL-SLOT-7` | `.tsx` 文件内出现槽注册调用 | `src/client/**` 下的 `styles/` 集中目录 | `slots` |
| `R-1-CL-I18N-4` | 同一花括号块内 `createElement('style')` 与 `textContent` 共现 | 非 `.module.css` 的 `.css` 文件与 `styles/` 目录 | `styles` |

- `scripts` 段只对路径匹配 `scripts/oxlint-plugin-dsh/R-*.mjs` 的单规则文件放行非 kebab-case 命名，不扩大到其它 `scripts/` 文件。

**Dependencies**
- 入向：既有 `scripts/lib/repo.mjs`、`scripts/lib/src-scan.mjs`、`scripts/lib/cfg-ast.mjs` 等仓库读取与判定模块（P0）；出向：无业务包修改（P1）。

**Contracts**：API（分段 CLI）
- 命令可接收段名子集或全量；违规输出保留 `<文件>: <条款编号>: <消息>` 的既有断言形态；全部通过退出码 0，存在违规退出码 1。
- 未迁段的输入范围、命中条件与消息不因本次改动变化；部分迁移条款的剩余半边仍由本脚本独立报出。

**Implementation Notes**
- 不新增检查段；若后续条款边界变化，先更新需求/设计中的分面表，再改脚本与规则。

#### CheckStandards

| 字段 | 细节 |
|-------|--------|
| Intent | 维护规范元断言，确保拆分后的规则消息、登记表与启用面一致 |
| Requirements | 4.1, 4.3, 4.4, 4.5, 5.1, 5.3 |

**Responsibilities & Constraints**
- 读取 `scripts/oxlint-plugin-dsh` 中除入口外的规则文件并按规则名定位源码行；对每条本地规则消息核对句末 `（R-…）` 括注与生效条款编号集合。
- 核对 `docs/standards/1-common-规则集承载.md` 的本地规则登记表、`.oxlintrc.json` 的启用面与 `docs/门禁规范.md`/条款文档的元数据集合；零规则、零消息和部分缺消息保持既有报出语义。
- 不写文件、不自动修复，只读校验并输出违规。

**Dependencies**
- 入向：本地插件 `scripts/oxlint-plugin-dsh/index.mjs`、规则文件与 `scripts/lib/clauses.mjs` 的条款/登记解析（P0）；出向：文件系统只读与标准报告行列输出（P1）。

**Contracts**：API（CLI 断言）
- 全部一致时退出码 0；规则文件缺失、消息缺括注、条款编号不在生效集合、登记与启用面不等集或级别不一致时以非零退出码结束。
- 报告位置优先指向对应规则文件源码行；规则文件缺失时回退入口定位并报错，不静默跳过。
- 消息的完整非空集合、括注形态与编号集合相等的判定沿用既有 S5 口径，不因拆分而放宽。

**Implementation Notes**
- 规则文件身份由文件名 stem 判定；入口文件与共享助手目录不按规则文件计入。

### 规则元数据与文档域

#### RuleMetadata

| 字段 | 细节 |
|-------|--------|
| Intent | 让规则配置、登记表、归属表与条款判定方式描述同一套规则及承载载体 |
| Requirements | 2.1, 2.2, 2.3, 2.4, 3.2, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.4 |

**Responsibilities & Constraints**
- `.oxlintrc.json` 的 `jsPlugins` 指向插件入口，本地规则启用面为 46 条 `dsh/<条款编号>` 且级别均为 `error`。
- `docs/standards/1-common-规则集承载.md` 的本地规则登记表为 46 行 `dsh/<条款编号>` 到条款编号的映射，不保留旧规则名作为生效名。
- `docs/门禁规范.md` 的族归属行与受影响条款的判定方式说明各自的本地规则、剩余 `check-repo` 段与命令；`R-1-CM-RT-13` 条款正文与判定方式写明 `scripts/oxlint-plugin-dsh/R-*.mjs` 命名例外；4 条部分迁移条款写明两面剩余判定面。

**Dependencies**
- 入向：`docs/standards/**` 条款编号体系与既有门禁约定（P0）；出向：CheckStandards 的登记/启用面/消息核对（P0）。

**Contracts**：State（配置与文档集合契约）
- 本地规则登记表、配置启用面、规则文件集合与入口导出集合为同一 46 条集合；配置级别为 `error`；旧规则名不得作为生效名出现在配置启用面或本地登记表。
- 规则消息模板的条款括注格式与登记映射的条款编号一致；所有受影响的条款判定方式写清载体或剩余半边。

**Implementation Notes**
- 规则改动与配置/登记/文档改动同属规则面，应在同一提交与同一 spec 内收口；不改历史 spec 与 `docs/plans/**`。

## Error Handling

### Error Strategy

规则违例由对应规则通过 `context.report` 报告，oxlint 以非零状态结束并输出 `dsh(<条款编号>)`；`scripts/check-repo.mjs` 的剩余半边按既有 `<文件>: <条款编号>: <消息>` 报告并返回 1。配置、登记或规则文件不一致时 `scripts/check-standards.mjs` 直接报错并退出非零，不静默放行。

### Error Categories and Responses

- **规则违例**：输入违反条款 → 对应规则按原条款编号报错；移除违规后复跑回到零命中。
- **元数据不一致**：规则文件缺失、消息缺 `（R-…）` 括注、编号不在生效集合、登记表/配置启用面不等集或级别错误 → `check-standards` 报出规则文件位置并返回非零退出码。
- **脚本剩余半边违例**：需要路径存在性、目录或跨文件信息 → `check-repo` 对应段报出，不交由规则猜测。
- **规格自身状态问题**：`spec.json` 与产物不自洽 → `check-repo` 的 `spec` 段报出，阶段推进前先修正。

### Monitoring

无运行时服务与持久化监控；验收以命令退出码、标准输出的违规行与 `pnpm check:all` 的 9 项结果为准。

## Testing Strategy

### 规则负例探针

- 对 21 条完整迁移条款与 4 条部分迁移条款的各判定面，使用临时源码探针注入对应违规，调用目标规则后断言输出含 `dsh(R-…)` 与对应消息片段，退出码为 1；探针结束后清理，不写入既有包测试。
- 对 `R-1-CM-TEST-2`、`R-1-CM-DOC-6`、`R-1-CL-SLOT-7`、`R-1-CL-I18N-4` 的两半分别验证：规则半边由 oxlint 报出，剩余半边由 `scripts/check-repo.mjs` 对应段报出；构造只落单面的输入时不得出现双载体重复报出。
- 对 `R-1-CM-NAME-7` 分别验证下划线前缀与标识符大小写两个检查面，并确认合并后的同一规则文件同时保持两个面的判定行为。

### 既有规则拆分回归

- 为既有 21 条本地规则准备统一负例集：每条规则至少一条能触发原规则的负例，`R-1-CM-NAME-7` 覆盖下划线前缀与标识符大小写两个面；在拆分后的单规则文件上运行 oxlint，断言每条仍以对应规则名与条款编号报出，且消息语义与命中形态未漂移。
- 用拆分前版本跑同一负例集的输出作为基线比对；无法取基线时使用固定的期望命中记录。不得仅以干净仓库 `pnpm lint` 零命中代替行为验证；任一既有规则无输出、空判或错误归类即阻止合入。

### 元数据与门禁验证

- 运行 `node scripts/check-standards.mjs`：核对 46 条本地规则、消息条款括注、登记表与启用面等集；用临时违规消息/规则缺失的受控验证确认其会报错并非零退出，验证后恢复。
- 运行 `node scripts/check-repo.mjs` 与 `pnpm lint`：确认剩余半边与未迁段保持原判定，迁移规则在干净仓库零误报，规则文件数、入口导出数、配置数、登记行数一致。
- 运行 `pnpm check:all`：确认 9 项全部通过并退出码 0；比较改动文件集合，确认不触及 `packages/**`、包版本号、`docs/limits/**` 与发布面。
- 4 条部分迁移条款与未迁段另用原负例形态复核，确保迁移未造成漏判、重复判或判定面改写。
