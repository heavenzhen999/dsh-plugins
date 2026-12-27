# 设计文档

## Overview

**Purpose**：把存量 8 个插件包按上游 `20261216-directory-structure-rules` 已收口的目录规则机械迁移到位，使整仓门禁回到全绿，同时不改变运行期行为、功能语义、版本号或规则文本。

**Users**：仓库维护者、规则评审者与后续功能 spec 的开发者。

**Impact**：8 个插件包的 `src/` Node 面进入 `src/host/{behaviors,tools,commands,routes}/` 且面内平铺；`tests/` 镜像为 `tests/host/<面>/` 与 `tests/client/<类别>/`；7 份包级 `.gitignore` 删除；包内与仓库级活文档的旧路径引用同步为迁移后的真实路径与行号。上游规则判据与条款是验收依据，本 spec 不修改它们。

### Goals
- 8 个插件包全部满足上游规则 spec 的目录判据，`node scripts/check-repo.mjs` 判定零违规，`pnpm check:all` 9/9 通过。
- 迁移是纯机械搬迁：行为、导出签名、配置语义、用例总数与锁定依赖不变。
- 按包分批、可独立验证、可定位到具体包与具体面；批末活文档不残留旧 Node 面路径。
- 规则面（判据、条款）与冻结结构面（`src/client/**`、`src/shared/**` 的位置/职责、共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec 产物）保持不动；`4.1` 允许的路径文本同步是唯一例外。

### Non-Goals
- 不新增功能、不修缺陷、不改 UI 或运行期逻辑、不改版本号与 lockstep 文件。
- 不重新定义测试替身，不迁移 `tests/stubs/**`。
- 不修改规则条文、判据算法、门禁与维护文档的规则内容（`7.2`）。
- 不在 `scripts/` 新增迁移脚本、辅助代码或持久化测试文件：迁移用既有工具与一次性核对命令完成，验证证据只落 `task-back/` 文档。

## Boundary Commitments

### This Spec Owns
- 8 个插件包（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`）的 Node 面源码、测试与路径引用的搬迁与改写。
- 8 包 `src/**`（含 `src/index.ts` 的转出说明符与 `src/client/**`、`src/shared/**` 中的旧路径注释文本）、`cordis.patch.yml`、`tests/**` 的路径引用同步；不改变这些面的位置、职责与逻辑。
- 这 8 个包的包根 `.gitignore` 删除与删除前根 `.gitignore` 覆盖核对。
- 迁移后的活文档引用同步：8 包 `README.md`、`cordis.patch.yml`、`packages/dsh-plugin-shared/README.md`、`docs/limits/cost-panel.md`、`docs/limits/git-worktree.md`、`docs/standards/2-common-能力降级.md` 降级点登记表、`docs/standards/1-common-规则集承载.md` 规则取证条目、`docs/standards/2-client-配置页形态.md` 立据核查段落。
- 迁移批次划分、每批验证与最终门禁/测试收口证据（落于 `.kiro/specs/20261216-directory-structure-migration/task-back/`）。

### Out of Boundary
- 规则面：`scripts/**` 判据实现、`docs/standards/**` 中的条款语义与判定方式、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`；条款语义或判据缺口报告给上游 `20261216-directory-structure-rules`，不在此 spec 内修改。
- 结构不迁：`src/client/**`、`src/shared/**`、`src/index.ts`、`src/version.ts` 的目录位置、职责与逻辑；共享库 `dsh-plugin-shared` 的源码结构；`tests/stubs/**`。
- 冻结面：`docs/plans/**`、历史 spec 的规格产物、`.kiro/steering/**`、`docs/todo/**` 中的旧路径文本。
- 版本面：版本号、lockstep 文件、`docs/limits` 的版本与限制描述语义（仅路径同步允许）、发布产物。
- 运行期行为：不改逻辑、导出签名、配置语义、文案、UI 屏级结构。

### Allowed Dependencies
- 上游规则 spec `20261216-directory-structure-rules` 的已生效判据与条款（布局模型、包根白名单、镜像与替身表、路径引用检查）。
- 仓库既有工具链：`git mv`、`pnpm`、每个包的 `test`（`vitest run`）与 `typecheck`（`tsc --noEmit`）、`pnpm check:all`（`scripts/lib/gates.mjs` 的 9 项）、`pnpm -r typecheck`。
- 根 `.gitignore` 对 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 的覆盖。
- 依赖约束：不得引入新的外部库、不得改 `scripts/**`、不得越过 `packages/**` 与白名单活文档的文件面；8 个插件包之间无相对 import（只依赖共享库包名导入，共享库源码不动）。

### Revalidation Triggers
- 上游规则 spec 的布局、包根白名单、测试镜像/替身口径或条款编号发生变化。
- 新增插件包或包根出现新的允许/禁止条目。
- 某个包的公共导出契约或 `src/index.ts` 转出集合变化。
- 根 `.gitignore` 覆盖条目减少，或活文档引用规则变化。
- 迁移过程中出现需修改 `src/client/**`、`src/shared/**` 或共享库源码的断点。

## Architecture

### Existing Architecture Analysis
- 仓库为 pnpm workspace，8 个插件包共享 `@heavenzhen999/dsh-*` 命名与统一脚本（`test = vitest run`、`typecheck = tsc --noEmit`），共享库 `dsh-plugin-shared` 不在搬迁范围。
- 插件包 Node 侧面目前在 `src/<面>/` 下（含 13 个二级目录），测试在 `tests/<面>/` 下，根级 spec 与 `tests/stubs/` 并存。
- 包间没有相对 import（8 包之间互不相对引用），所以按包分批不会因源码解析互相打断；只有仓库级文档引用跨包共享。
- 上游规则判据已落地：`src/` 顶层只允许 `host/`、`client/`、`shared/` 与根文件；Node 面四个目录面内平铺；`tests/` 顶层只允许 `host/`、`client/`、`shared/`、`stubs/` 与合法留根 spec；包根禁止 `.gitignore`。

### Architecture Pattern & Boundary Map

```mermaid
flowchart LR
  U[上游规则 spec<br/>条款与判据] --> M[迁移执行<br/>PathMap + 按包批次]
  M --> S[8 包 src Node 面<br/>src/host/ 且平铺]
  M --> T[8 包 tests<br/>tests/host/ 且平铺]
  M --> D[活文档引用<br/>包 README / 共享库 README / limits / 3 份标准文档]
  M --> G[包级 .gitignore<br/>删除]
  S --> V[批次验证<br/>包 typecheck + test + check-repo 该包零命中]
  T --> V
  D --> V
  G --> V
  V --> F[收口验证<br/>pnpm check:all 9/9 + 用例数一致 + 路径面审计]
```

**Architecture Integration**：
- 选定模式：映射表驱动的机械搬迁流程（不新增运行期组件或代码文件）。
- 领域/功能边界：迁移执行只改文件位置与路径引用文本；规则的判定归上游 spec；运行期行为归各包既有实现且不改。
- 保留的既有模式：相对 import 带显式扩展名（如 `.ts`）、`@module` 由 `src/` 相对路径派生、模块根再导出 `Config`、测试引用 `src/` 用相对路径并带 `.ts`。
- 新组件理由：无新增运行期组件；下文的 C1–C5 是流程与验证职责的划分，不落成代码文件。
- Steering 符合度：就地改写、不新增并行文档、最小实现、无多余抽象、提交按批次边界。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 源码与测试 | 既有 TypeScript + Vitest（仓库现有版本） | 搬迁对象与验证 | 不改依赖与 lockfile |
| 仓库工具链 | `pnpm`、`git mv`、`oxlint`/`oxfmt`、`tsc` | 搬迁、格式、类型与门禁 | 使用仓库既有脚本 |
| 门禁 | `scripts/check-repo.mjs`、`scripts/lib/gates.mjs`、`pnpm check:all` | 验收判据与 9 项全量门禁 | 规则面不改 |

## File Structure Plan

### Directory Structure

迁移后 8 个插件包统一为下列形状（`<面>` ∈ `{behaviors,tools,commands,routes}` 中该包实际存在的面）：

```text
packages/dsh-<pkg>/
├── src/
│   ├── index.ts                    # 保持原位；仅转出说明符改 ./host/...，注释路径同步
│   ├── version.ts                  # 保持原位
│   ├── host/
│   │   ├── behaviors/              # 插件包必备；面内仅文件（config.ts 等）
│   │   ├── tools/                  # 按包存在；面内仅文件
│   │   ├── commands/               # 按包存在；面内仅文件
│   │   └── routes/                 # 按包存在；面内仅文件
│   ├── client/                     # 保持原位与结构；仅旧路径注释文本同步
│   └── shared/                     # 保持原位与结构；仅旧路径注释文本同步
└── tests/
    ├── host/
    │   ├── behaviors/              # 镜像 src/host/behaviors；面内仅文件
    │   ├── tools/                  # 按包存在
    │   ├── commands/               # 按包存在
    │   └── routes/                 # 按包存在
    ├── client/                     # 保持原位与结构
    ├── shared/                     # 保持原位与结构
    ├── stubs/                      # 保持原位与内容
    └── *.spec.ts(x)                # 根级 spec/辅助按规则留根，位置不变
```

**二级目录拍平映射（`src` 与 `tests` 同规则；tests 侧只有列出的包存在对应二级目录）**：

| 包 | src 二级目录 → 新位置 | tests 二级目录 → 新位置 |
| --- | --- | --- |
| `dsh-cost-panel` | `src/behaviors/balance/`、`src/behaviors/usage/` → `src/host/behaviors/`；`src/routes/shared/` → `src/host/routes/`；`src/tools/shared/` → `src/host/tools/` | `tests/behaviors/{balance,usage}/` → `tests/host/behaviors/`；`tests/routes/shared/` → `tests/host/routes/` |
| `dsh-git-worktree` | `src/behaviors/core/` → `src/host/behaviors/`；`src/tools/shared/` → `src/host/tools/`；`src/routes/shared/` → `src/host/routes/` | `tests/behaviors/core/` → `tests/host/behaviors/`（tests 无 tools/routes 二级目录） |
| `dsh-open-in-editor` | `src/behaviors/core/` → `src/host/behaviors/`；`src/routes/shared/` → `src/host/routes/` | 无（仅整面迁移） |
| `dsh-figma-mcp` | `src/tools/shared/` → `src/host/tools/`；`src/routes/shared/` → `src/host/routes/` | `tests/tools/shared/` → `tests/host/tools/` |
| `dsh-open-design-mcp` | `src/routes/shared/` → `src/host/routes/` | 无（仅整面迁移） |
| `dsh-prompt-hub` | `src/routes/shared/` → `src/host/routes/` | 无（仅整面迁移） |
| `dsh-session-notification` | 无二级目录（仅整面 `src/<面>/` → `src/host/<面>/`） | 无二级目录（仅整面 `tests/<面>/` → `tests/host/<面>/`） |
| `dsh-ui-plus` | 无二级目录（仅整面迁移） | 无二级目录（仅整面迁移） |

- 所有面目录整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`；`src/index.ts`、`src/version.ts`、`src/client/`、`src/shared/`、`tests/client/`、`tests/shared/`、`tests/stubs/` 与根级 spec/辅助位置不变。
- 不新增任何仓库代码、脚本或测试辅助文件；验证与回执证据只新增在 `.kiro/specs/20261216-directory-structure-migration/task-back/`。`scripts/**` 不修改。
- 验证证据落点（C5）：`task-back/verify-baseline.md`（迁移前基线）、`task-back/verify-batch-<n>-<pkg>.md`（批内验证）、`task-back/verify-full.md`（收口全量门禁与比对）、`task-back/impl-*.md` / `review-*.md`（任务/评审回执）；均为文档证据，不承载可执行代码。

### Modified Files

| 文件 / 文件组 | 改动职责 | 需求来源 |
| --- | --- | --- |
| `packages/dsh-<8 个插件包>/src/<面>/**` | 用 `git mv` 迁入 `src/host/<面>/` 并拍平 13 个二级目录中的 40 个文件；保持文件内容逻辑不变，仅同步相对 import、Node 面 `@module` 标签与路径注释文本 | 1.1–1.4, 2.1–2.3, 4.1, 4.9 |
| `packages/dsh-<8 个插件包>/src/index.ts` | 仅 Node 面转出说明符由 `./<面>/...` 改为 `./host/<面>/...`（共 56 条），转出集合不变；路径注释文本同步 | 1.3, 4.1 |
| `packages/dsh-<8 个插件包>/src/client/**`、`src/shared/**` | **仅**注释中旧 Node 面路径文本同步为迁移后的真实路径；目录位置、职责、结构、导出与逻辑不变 | 4.1, 7.3 |
| `packages/dsh-<8 个插件包>/tests/<面>/**` | 用 `git mv` 迁入 `tests/host/<面>/` 并拍平测试二级目录；相对 import、`new URL(...)` 字符串与测试内路径断言按新位置重算；测试 `@module` 注释同步 | 3.1–3.4, 4.1 |
| `packages/dsh-<8 个插件包>/package.json`、`vitest.config.ts`、`tsdown.config.ts`、`tsconfig*.json` | **不改**；核对无指向旧路径的配置引用 | 7.1, 6.3 |
| 7 份包级 `.gitignore`：`packages/{dsh-cost-panel,dsh-figma-mcp,dsh-git-worktree,dsh-open-in-editor,dsh-prompt-hub,dsh-session-notification,dsh-ui-plus}/.gitignore` | 删除；删除前核对根 `.gitignore` 覆盖其原有条目 | 5.1–5.3 |
| `packages/dsh-open-design-mcp/cordis.patch.yml` | 注释中旧 `src/behaviors/config.ts` 路径同步为 `src/host/behaviors/config.ts` | 4.1 |
| `packages/{dsh-cost-panel,dsh-figma-mcp,dsh-open-design-mcp,dsh-prompt-hub,dsh-session-notification,dsh-ui-plus}/README.md` | README 中指向旧 Node 面路径的活引用同步为迁移后的真实路径（含拍平后文件名） | 4.2 |
| `packages/dsh-plugin-shared/README.md` | API 对照表中指向各插件包源码的路径同步为迁移后的真实路径；共享库源码本身不动 | 4.3 |
| `docs/limits/cost-panel.md`、`docs/limits/git-worktree.md` | 仅旧 Node 面路径同步为迁移后的真实路径；版本号与限制描述不变 | 4.4 |
| `docs/standards/2-common-能力降级.md` | 仅降级点登记表中的代码位置与用例路径同步为迁移后真实路径与行号（约 13 行） | 4.5 |
| `docs/standards/1-common-规则集承载.md` | 仅规则取证条目中的源码位置同步为迁移后真实路径与行号（3 行） | 4.6 |
| `docs/standards/2-client-配置页形态.md` | 仅立据核查段落中的源码位置同步为迁移后真实路径与行号（1 行） | 4.7 |
| 冻结与不改面：共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec 产物、`.kiro/steering/**`、`docs/todo/**`、版本与 lockstep 文件、`scripts/**`、`AGENTS.md` | 全部不动；`src/client/**`、`src/shared/**` 除 4.1 路径注释文本外不计入改动面；批末以白名单审计确认 | 7.2–7.4, 4.8 |
| `.kiro/specs/20261216-directory-structure-migration/task-back/**` | 迁移验证证据与回执文档（`verify-baseline.md`、`verify-batch-*.md`、`verify-full.md`、`impl-*.md`、`review-*.md` 等）；不承载可执行代码 | 6.1–6.3, 8.1 |

## System Flows

**F1：单包批次迁移流程。**

```mermaid
flowchart TD
  A[批前快照: 包测试与 typecheck 基线、git 状态] --> B[构建 PathMap: 旧面路径 → 新面路径（含拍平）]
  B --> C[git mv 整面迁入 src/host 与 tests/host；git mv 拍平二级目录]
  C --> D{拍平遇同名冲突?}
  D -- 是 --> E[按语义重命名，记录旧→新映射并停下回报待确认]
  D -- 否 --> F[按 PathMap 重写相对 import / URL 字符串 / 路径字符串 / @module]
  F --> G[改写该包相关的活文档引用（包 README、cordis、共享库 README、limits、三份标准文档该包条目）]
  G --> H[批内验证: 包 typecheck + 包 test + 仓库相对引用可解析 + check-repo 该包零命中 + 旧路径残留扫描]
  H --> I{全部通过?}
  I -- 否 --> J[本批内修复路径/引用，不越界；必要时停下回报]
  I -- 是 --> K[提交本批（所有批次 --no-verify，提交首行合规）]
  K --> L{还有下一包?}
  L -- 是 --> A
  L -- 否 --> M[收口: 在最终提交状态跑一次 pnpm check:all 9/9、用例数比对、白名单与路径面审计、证据落盘]
```

流程规则：
- **PathMap 是唯一事实源**：`oldPath → newPath` 的映射按面迁移与拍平确定；根文件、`client/`、`shared/`、`stubs/` 不移动（恒等映射）。
- **相对说明符重算**：对每个相对 import / `import()` / `new URL(..., import.meta.url)` 字符串，按旧 importer 位置解析出目标仓库路径 → 查 PathMap → 从新 importer 位置计算相对路径；保留扩展名与查询段，保证目标在新位置真实存在；解析不到或目标不存在即停，不猜。
- **字符串与文档路径按映射匹配**：仓库相对路径与包相对路径按 PathMap 的文件前缀替换（含 `:行号` 与 `:起-止` 后缀原样保留），并保留拍平后的真实文件名；`path:line` 引用在迁移后核对行号仍指向同一符号；无法在映射中命中的旧 Node 面路径在批末扫描中报出并停下核对。
- **模块标签**：Node 面源文件 `@module` 按新相对路径派生（`<包名>/host/<面>/<模块>`，面根 `index.ts` 省略尾段）；测试文件 `@module` 注释随测试路径同步；`client/`、`shared/`、`src/index.ts`、`version.ts` 标签保持。
- **批次顺序**：`dsh-ui-plus` → `dsh-session-notification` → `dsh-open-design-mcp` → `dsh-open-in-editor` → `dsh-figma-mcp` → `dsh-git-worktree` → `dsh-prompt-hub` → `dsh-cost-panel`（由小到大；各包无相互相对依赖）。
- **提交与验证**：每批结束提交该包源码、测试、包级文档与该包对应的仓库级活文档引用，并随批提交该批的实现/评审/批内验证 `task-back/*.md` 证据；提交首行必须符合 `check:git` 的 `<type>(<scope>): <subject>` 形态且不超过 72 字符（`check:git` 只检查 HEAD，收口全量时会对 HEAD 校验）。前 7 批因整仓存在未迁包报红、pre-commit 钩子会跑全量 `pnpm check:all`，按 `docs/规范维护.md` §6.4 与既有中间态惯例使用 `--no-verify` 并在提交说明登记剩余批次与承接关系；第 8 批为避免与收口全量重复并让收口时 `check:git` 校验最终 HEAD，也统一使用 `--no-verify`，因此所有批次均以 `--no-verify` 提交、提交首行统一合规；全部批次提交完成后，在最终迁移提交（最后一包批次）的提交状态运行一次 `node scripts/check-repo.mjs` 与 `pnpm check:all`（9 项），把所检 HEAD 与结果写入 `task-back/verify-full.md`，随后以单独的收口证据提交收录该证据与 spec 产物（仅 `.kiro/specs/` 下文档、不改代码/规则/包文件，使用 `--no-verify` 且提交首行合规），证据在当前代码状态不重跑全量。

**F2：引用改写决策（PathMap 查询）。**

```mermaid
flowchart TD
  S[遇到旧 Node 面路径或相对说明符] --> Q{它属于冻结/历史证据?}
  Q -- 是 --> X[保持不动，不参与改写]
  Q -- 否 --> R{是相对说明符?}
  R -- 是 --> R1[按旧 importer 解析目标 → 查 PathMap → 从新位置重算相对路径]
  R -- 否 --> R2[按文件前缀查 PathMap，保留行号后缀]
  R1 --> C{目标在映射中或本来不移动?}
  R2 --> C
  C -- 是 --> W[写入新路径/新说明符]
  C -- 否 --> Z[停下并在批末残留扫描中报出，不猜]
```

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 四 Node 面位于 `src/host/` 且 behaviors 必备 | C1 源码迁移 | PathMap；整面 `git mv` 迁移 | F1 |
| 1.2 | `src/` 一级仅三目录两文件，无旧面、`src/host/` 无根文件 | C1、C5 验证 | PathMap；check-repo 该包零命中 | F1、收口 |
| 1.3 | `src/index.ts` 转出改 `./host/...` 且集合不变 | C1 | 相对说明符重算；转出集合前后比对 | F1 |
| 1.4 | 搬迁保留 git 历史 | C1、C5 | 仅 `git mv`，不删建同路径；`git diff -M` / `git log --follow` 核对 | F1、收口 |
| 2.1 | 面内仅文件、≤6 段路径 | C1 | PathMap 拍平映射；旧路径扫描 | F1 |
| 2.2 | 拍平保持文件名、引用可解析 | C1 | 相对说明符重算契约 | F1 |
| 2.3 | 同名冲突按语义重命名、不覆盖 | C1 | 冲突检测与停止回报规则 | F1 决策点 D |
| 3.1 | tests 镜像 `tests/host/<面>`、一级允许项 | C2 测试迁移 | PathMap 测试面映射 | F1 |
| 3.2 | 测试随源码迁入对应镜像且引用指向新路径 | C2 | 相对说明符重算 | F1 |
| 3.3 | 测试字符串/夹具/仓根路径同步 | C2 | 路径字符串映射 | F1、F2 |
| 3.4 | 可按规则留根的测试保持原位 | C2 | 根级 spec/辅助恒等映射 | F1 |
| 4.1 | `src/**` 注释、`cordis.patch.yml` 路径指向真实路径 | C3 引用同步 | 路径字符串映射 + 旧路径残留扫描（含 client/shared 注释） | F1、F2 |
| 4.2 | 8 包 README 无旧路径活引用 | C3 | 同上，按包 README 清单 | F1、F2 |
| 4.3 | 共享库 README API 表路径同步 | C3 | 同上 | F1、F2 |
| 4.4 | `docs/limits` 两份路径同步且版本/限制不变 | C3、C5 | 路径字符串映射 + diff 白名单审计 | F1、F2 |
| 4.5 | 能力降级降级点登记表真实路径与行号 | C3、C5 | 路径与行号映射；行号迁移后逐条核对目标符号 | F1 |
| 4.6 | 规则集承载取证条目真实路径与行号 | C3、C5 | 同上 | F1 |
| 4.7 | 配置页形态立据核查真实路径与行号 | C3、C5 | 同上 | F1 |
| 4.8 | 带日期证据/括注/冻结面保持不动 | C3、C5 | 冻结路径集与 diff 审计 | F2、收口 |
| 4.9 | Node 面模块标签带 `host/<面>` 段；其余保持 | C1 | `expectedModule` 派生规则 | F1 |
| 5.1 | 8 包包根无 `.gitignore` | C4 忽略清理 | `git rm` 7 份包级文件 | F1 |
| 5.2 | 根 `.gitignore` 已覆盖删除条目的语义 | C4 | 根 `.gitignore` 条目核对 + 忽略校验 | F1 |
| 5.3 | 生成目录不进入迁移提交 | C4、C5 | 暂存白名单与 `lib/`/`node_modules/` 排除 | 收口 |
| 6.1 | `pnpm check:all` 全过且 `check-repo` 零违规 | C5 批次与收口验证 | 门禁 9 项与 `check-repo` 输出 | 收口 |
| 6.2 | 8 包测试与类型检查通过，用例总数与迁移前一致 | C5 | 迁移前基线与收口计数比对 | F1、收口 |
| 6.3 | 锁文件与依赖声明不变 | C5 | diff 白名单与变更面审计 | 收口 |
| 7.1 | 运行期逻辑/导出签名/配置语义不变 | C5、C3 | 仅路径与注释改动；包测试与 diff 审计 | 全部 |
| 7.2 | 不改规则条文、判据算法、门禁/维护规则内容 | C5 | 变更面白名单：`scripts/**` 与规则文本零改动 | 全部 |
| 7.3 | 不改冻结结构面与历史规格（路径文本同步例外） | C5 | 冻结路径清单审计（client/shared 仅允许 4.1 注释文本） | 收口 |
| 7.4 | 不改版本号与 lockstep | C5 | diff 白名单 | 收口 |
| 7.5 | 判据缺陷停下回报上游 | Error Handling | 停止条件与回报协议 | F1 |
| 8.1 | 每批结束该包测试与类型检查通过 | C5 | 批次验证命令与结果 | F1 |
| 8.2 | 批内修复断点；冻结面断点停下回报 | C2、C5 | 仓库相对引用可解析扫描；Error Handling | F1 |
| 8.3 | 批末该包与对应文档无旧路径活引用 | C3、C5 | 旧路径残留扫描（区分冻结例外） | F1、F2 |

## Components and Interfaces

| 组件 | 文件 / 范围 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 SourceMigration | 8 包 `src/**`、`src/index.ts`、`cordis.patch.yml` | Node 面整体迁入 `src/host/`、拍平、同步源码引用与模块标签 | 1.1–1.4, 2.1–2.3, 4.1, 4.9 | PathMap（P0）、上游布局判据（P0） | PathMap 映射、相对说明符重算 |
| C2 TestMirrorMigration | 8 包 `tests/**` | 测试镜像迁入 `tests/host/`、拍平、同步测试引用与断言/标签 | 3.1–3.4, 8.2 | PathMap（P0）、C1 源码路径（P0） | 相对说明符重算 |
| C3 LiveReferenceSync | 包 README、共享库 README、`docs/limits`、三份标准文档 | 活文档旧路径与行号引用同步 | 4.1–4.8 | PathMap（P0）、引用的目标文件存在性（P0） | 路径字符串映射与行号校准 |
| C4 IgnoreCleanup | 7 份包级 `.gitignore` | 删除包级忽略文件并核对根覆盖 | 5.1–5.3 | 根 `.gitignore`（P0） | 覆盖条目核对 |
| C5 BatchVerification | 批次验证、收口证据与审计（落 `task-back/**`） | 批内验证、提交边界、收口全量与白名单审计 | 1.2, 4.4–4.7, 5.3, 6.1–6.3, 7.1–7.4, 8.1–8.3 | 仓库工具链（P0）、各批结果（P0） | 验证命令与证据格式 |

### Mapping 契约

```ts
/** 单个仓库相对路径的迁移映射；未移动的文件不出现在映射中（按恒等处理）。 */
interface PathMapEntry {
  /** 迁移前仓库相对路径，POSIX 分隔符，如 packages/dsh-cost-panel/src/behaviors/balance/account.ts */
  oldPath: string
  /** 迁移后仓库相对路径，如 packages/dsh-cost-panel/src/host/behaviors/account.ts */
  newPath: string
  /** moved=true 表示发生搬迁（整面或拍平）。 */
  moved: boolean
}
type PathMap = ReadonlyMap<string, PathMapEntry>
```

- 前置条件：映射由该包的现有 `src/` 与 `tests/` 布局枚举生成，所有 `oldPath` 在迁移前存在、所有 `newPath` 在迁移后存在且互不重复。
- 后置条件：迁移后每个旧面路径若仍出现在活引用中，要么经映射改写为新路径，要么在批末残留清单中作为可解释项（冻结/历史证据）出现；不可解释项使批次失败。
- 不变量：恒等路径（`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**`、根级 spec/辅助）不被映射改写位置；`src/client/**`、`src/shared/**`、`src/index.ts` 的注释路径文本仍按 4.1 同步，位置与逻辑不动。

### 引用同步契约

| 场景 | 输入 | 输出 | 失败处理 |
| --- | --- | --- | --- |
| 相对说明符（`import`/`from`/`import()`/`new URL(..., import.meta.url)`） | 旧 importer 路径、说明符 | 映射后目标路径、从新 importer 重算的相对说明符；扩展名与查询段保留 | 目标不在映射且不恒等、或新位置不存在 → 停止并在批内报告 |
| 仓库/包相对路径字符串（注释、README、登记表、立据段落） | 含路径的文本与行号后缀（`:行` / `:起-止`） | 映射后的新路径，行号后缀保留；`path:line` 引用行号按迁移后文件核对仍指向同一符号 | 路径在映射中且目标不存在 → 停止；不命中映射的旧面路径 → 批末残留清单 |
| `@module` 标签 | 新相对路径（Node 面源码/测试） | `<包名>/host/<面>/<模块>` 或对应新路径的标签；`client`/`shared`/根模块不变 | 与按新路径计算的期望值不符 → 停止 |
| 冻结/历史路径文本 | 带日期记录、原口径括注、冻结面路径 | 原样保留 | 若扫描命中且清单位置不匹配 → 停下人工核对 |

### PathMap 分批映射表（执行时按当前仓库枚举生成）

| 批次 | 包 | 迁移内容 |
| --- | --- | --- |
| 1 | `dsh-ui-plus` | 整面 `src/<面>` → `src/host/<面>`；`tests/<面>` → `tests/host/<面>`；无二级目录 |
| 2 | `dsh-session-notification` | 同批次 1；无二级目录 |
| 3 | `dsh-open-design-mcp` | 整面迁移 + `src/routes/shared/` 拍平 |
| 4 | `dsh-open-in-editor` | 整面迁移 + `behaviors/core`、`routes/shared` 拍平 |
| 5 | `dsh-figma-mcp` | 整面迁移 + `tools/shared`、`routes/shared` 与 `tests/tools/shared/` 拍平 |
| 6 | `dsh-git-worktree` | 整面迁移 + `behaviors/core`、`tools/shared`、`routes/shared` 拍平；`tests/behaviors/core/` 拍平 |
| 7 | `dsh-prompt-hub` | 整面迁移 + `routes/shared` 拍平 |
| 8 | `dsh-cost-panel` | 整面迁移 + `behaviors/{balance,usage}`、`routes/shared`、`tools/shared` 拍平；`tests/behaviors/{balance,usage}/`、`tests/routes/shared/` 拍平 |

> 表中面目录与二级目录按各包实际存在；`commands`、`tools`、`routes` 是否存在以批次开始时 `git ls-files` 的存量事实为准，不凭表臆造。

### 约束与实现说明（各组件共用）
- 全部搬迁使用 `git mv`，不删除重建；批内仅允许路径/引用/注释文本改动，不得改逻辑或格式化无关行；`src/client/**`、`src/shared/**`、`src/index.ts` 只允许 4.1 的路径注释文本（`src/index.ts` 另有 1.3 的转出说明符）。
- 批内不引入新代码/脚本/测试辅助文件；不使用 `git add -A`；提交只含该批声明的文件路径（含包内文件、白名单活文档与该批 `task-back/*.md` 证据）；收口全量证据 `verify-full.md` 在各迁移批次提交完成后产生，随单独的收口证据提交收录（提交前先有全量证据，且收口提交不改任何代码/规则/包文件）。
- 无跨包相对 import 事实下，批内修复断点若只能落在 `src/client/**`、`src/shared/**` 或共享库源码，按 8.2 停止回报，不越界修改。
- 迁移不新增持久化测试脚本；验证使用仓库既有命令与只读扫描，临时核对命令不入库。

## Error Handling

### Error Strategy
迁移遵循「停下并回报，不猜、不越界、不弱化判据」：任何无法通过映射解释的旧路径、无法解析的引用、不在映射中的目标、同名冲突、判据缺口或冻结面断点都作为停止条件。

### Error Categories and Responses

| 类别 | 触发条件 | 响应 | 归属 |
| --- | --- | --- | --- |
| 映射冲突 | 拍平目标位置已有同名文件 | 停止本包批次；按语义提出重命名并记录旧→新映射，待人工确认后继续 | LOCAL |
| 不可解析引用 | 相对说明符解析不到新旧目标；字符串路径目标不存在 | 停止该批，列出文件与位置清单；修复路径后才继续 | LOCAL |
| 残留旧路径 | 批末扫描发现不在冻结例外清单中的旧 Node 面路径 | 批内修复；若属新增未知引用，停下核对再改 | LOCAL |
| 判据缺口 | 上游规则判据对合法迁移报红、或需要修改 `scripts/**` 才能通过 | 停止并回报 `20261216-directory-structure-rules`，不在本 spec 改判据 | UPSTREAM |
| 冻结面断点 | 只有改 `src/client/**`、`src/shared/**` 的结构/逻辑、共享库源码或历史 spec/plans 才能解析 | 停止并回报，交由上游/人工裁决 | UPSTREAM |
| 批末验证失败 | 包 typecheck/test 失败或该包 check-repo 仍有旧布局命中 | 先按路径修复，不归因逻辑；仍失败则停下报告 | LOCAL |
| 收口门禁失败 | `pnpm check:all` 非 9/9 或 `check-repo` 非零违规 | 不弱化判据；定位剩余旧布局或外部项并按需求边界处理 | LOCAL/UPSTREAM |

### Monitoring
验证结果与批末证据落盘到该 spec 的 `task-back/`（首行 RC 与失败清单、末行退出码的形态）；每批失败清单保留到修复后对照，不删除失败记录以掩盖历史。

## Testing Strategy

无新增持久化测试文件；行为不变由各包既有测试与类型检查守护，规则符合性由 `node scripts/check-repo.mjs` 和收口 `pnpm check:all` 守护。迁移前先记录 8 包各自的测试与类型检查基线（包级命令与用例数，结果落盘），作为「用例总数与迁移前一致」的对照。

| 验证面 | 命令 / 方法 | 通过判据 | 对应需求 |
| --- | --- | --- | --- |
| 包内正确性 | `pnpm -C packages/<pkg> typecheck`、`pnpm -C packages/<pkg> test`（全包运行，过滤参数无效） | RC=0；测试文件数与用例数与迁移前该包基线一致 | 6.2, 7.1, 8.1 |
| 仓库可解析性（跨批） | 批末对 8 包全部相对 import 做只读解析扫描，确认每个说明符目标存在；比对 `src/index.ts` 转出集合与迁移前一致；共享库源码未动 | 无未解析说明符、无转出集合差异；其他包与共享面未被本批打断 | 8.2, 1.3 |
| 单包规则符合性 | `node scripts/check-repo.mjs` 输出中不应出现 `packages/<pkg>/` 的旧布局/新规则命中；该包所有条款计数归零（其余未迁包红不算本批失败） | 该包相关命中为零 | 1.1, 1.2, 2.1, 3.1, 8.1 |
| 旧路径残留 | 对该包 `src/`、`tests/`、`README.md`、`cordis.patch.yml` 与仓库级白名单文档中该包引用做旧 Node 面路径正则扫描；命中项只能落在冻结清单或历史证据清单 | 无未解释命中 | 3.3, 4.1–4.7, 8.2, 8.3 |
| 结构与深度 | 目录枚举确认 `src/host/<面>/` 与 `tests/host/<面>/` 内只有文件、无旧面目录；最大深度 ≤6 | 符合布局 | 1.1, 1.2, 2.1, 3.1 |
| `@module` 与相对引用 | 按新路径计算期望标签并扫描源码；包 `typecheck` 与测试覆盖相对解析 | 全部匹配；`src/index.ts` 转出集合与迁移前逐项相同 | 1.3, 2.2, 3.2, 4.9 |
| 历史可追溯 | `git log --follow -- <新路径>` 抽查改名历史；`git diff -M` 识别搬迁与仅路径行改动 | 搬迁无删除-重建；改名历史可达迁移前提交 | 1.4, 7.1 |
| 行号与路径引用可核对 | 对三份标准文档的活引用逐条检查 `路径:行号` 指向的目标符号（读目标文件对应行确认）；对包 README / limits / 共享库 README 检查路径存在 | 目标文件存在、行号仍指向同一符号；版本与限制描述文本不变 | 4.3–4.7 |
| 包级 `.gitignore` | 删除前核对根 `.gitignore` 覆盖 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`；删除后用忽略查询确认代表性路径仍被根规则忽略；`git status` 无生成产物混入 | 7 份删除，无新跟踪产物 | 5.1–5.3 |
| 收口全量门禁 | 全部批次提交完成后在最终提交状态运行一次 `node scripts/check-repo.mjs` 与 `pnpm check:all`（9 项，含 lint/fmt/check:standards/check:gate/check:git/typecheck/test/build） | `check-repo` 零违规；`pnpm check:all` 9/9 通过；锁定证据供后续校验复用 | 6.1, 6.2 |
| 不变面与行为审计 | 迁移前后 `git diff -M` 审阅：移动文件仅路径/注释差异；`scripts/**`、`AGENTS.md`、规则条文、`src/client/**`、`src/shared/**`（仅 4.1 注释文本）、共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec 产物、`.kiro/steering/**`、`docs/todo/**`、`package.json`/锁文件、版本文件零改动；白名单例外仅 6 份包 README、共享库 README、两份 limits、三份标准文档的指定活引用行、`src/**` 的 4.1 路径注释文本与 `src/index.ts` 转出说明符 | 审计清单无越界；无逻辑改动；测试数量一致 | 4.8, 7.1–7.4 |
| 运行时冒烟 | 不适用：只迁目录与路径/注释，不改运行期行为与构建产物逻辑；`pnpm check:all` 中的 `build` 与包测试覆盖构建可编译性 | 记为不适用并说明理由 | 7.1 |

验证节奏：批内最小验证（包 typecheck/test + 仓库相对引用可解析 + 该包 check-repo 归零 + 残留扫描）→ 每批一次；全量 `pnpm check:all` 只在最终提交状态跑一次，后续校验环节复用同一份落盘证据，不重复跑。

## Optional Sections

### Migration Strategy

```mermaid
flowchart LR
  P0[批前基线<br/>8 包 test/typecheck 计数、check:repo 存量统计] --> B1[批次 1–2<br/>无二级目录小包]
  B1 --> B2[批次 3–7<br/>含 1–3 个二级目录]
  B2 --> B3[批次 8<br/>成本最高的 dsh-cost-panel]
  B3 --> C[收口: 最终提交状态跑一次全量门禁 + 用例数比对 + 白名单审计 + 证据落盘]
```

- 阶段拆分：批前基线（记录测试与门禁读数）→ 8 个包批次（每批：PathMap → `git mv` → 引用/文档同步 → 批内验证 → 提交）→ 收口（全量门禁、对比、审计、证据）。
- 回滚触发条件：某批发现断点落在冻结面、判据缺口或结构性错误时停止该批并回报；已提交的前序批次不因后续批次失败而回退，单独评估。
- 校验检查点：每批四个检查点（包 typecheck、包 test、仓库相对引用可解析、该包 check-repo 零命中）加残留扫描；收口一个全量检查点（`check-repo` 零违规 + `pnpm check:all` 9/9 + 用例数一致 + 白名单审计）。
- 提交边界：每批一个提交，只含该包源码、测试、包级文档、该包对应的仓库级活文档活引用与该批的 `task-back/*.md` 证据；所有批次统一使用 `--no-verify`（前 7 批因中间态必红，第 8 批为避免与收口全量重复并保留最终 HEAD 的 `check:git` 校验），按 `docs/规范维护.md` §6.4 在提交说明登记；提交首行统一 `<type>(<scope>): <subject>` ≤72 字符。8 个迁移批次全部提交后，在最终迁移提交状态跑一次 `node scripts/check-repo.mjs` 与 `pnpm check:all`，把所检 HEAD 与 RC/结论写入 `verify-full.md`；随后以单独的收口证据提交（`--no-verify`，仅 `.kiro/specs/**` 下证据与 spec 元数据/任务清单，不改代码/规则/包文件）收录证据，证据记录所检 HEAD 且代码状态未变，故不重跑全量。

## Supporting References (Optional)
- 存量勘察与决策记录见 `research.md`。
- 上游规则与判据契约见 `.kiro/specs/20261216-directory-structure-rules/design.md` 与 `scripts/check-repo.mjs`；本设计不重复其实现细节。
