# 设计文档

## 1. Overview

**Purpose**：把 `scripts/check-repo.mjs` 的布局判定从「三半区」追到「五个交付面 + 一个共用目录」，让 commit `1c166db` 收口的条款重新获得可执行的判定力。

**Users**：规范维护者（读门禁读数）、下游 `20261101-spec-src-faces` 的实现者（把各段读数当迁移验收判据）。

**Impact**：`check:repo` 从 15 个段扩到 18 个段（新增 `barrel` / `faces` / `styles`），`halves` 与 `imports` 两个既有段按六面布局重写，`tests` 段的允许目录集合改为跟随 `src/` 实际目录，说明符抽取修成跨行安全，`vitest` 基座开放 `server.deps.inline` 追加口。迁移期 `check:repo` 必然红——红面是**预期集合**（见 §3.3），不是缺陷。

### 1.1 Goals

- 每条承载条款的判据都有可跑负例，负例能报出正确编号（验收核心）。
- 判定器不再依赖目录名 `host`、不再硬编码「半区」概念、不再有第二份说明符口径。
- 现状仓上的新判据读数可预测、可复核（§3.3 表），读数即下游迁移的工作量清单。
- 跨规格接缝（`vitest.base.ts` 的 inline 追加口）在本 spec 内先落地。

### 1.2 Non-Goals

- 不迁移 `packages/**` 内任何代码（`src/host/` 仍在原地）。
- 不改条款正文；只回填「实测依据」。
- 不补 `ROUTE` / `CFG` / `VIEW` / `DEGRADE` / `SURFACE` 段，不新增 `oxlint` 规则（含 `dsh(no-inline-style)` / `dsh(dir-name-case)`）。
- 不引入 JS/TS 解析器依赖（`acorn` / `ts-morph`），不改 `pnpm-lock.yaml`。
- 不改 `check-shared.mjs`（本仓 `check-shared` 相关判定已并入 `check-repo.mjs` 的 `shared` 段，`R-2-CM-SHARE-3` 不动）。

## 2. Boundary Commitments

### 2.1 This Spec Owns

- `scripts/check-repo.mjs` 的段集合与两个既有段的判据（`halves` / `imports`）、`tests` 段的一级目录来源。
- `scripts/lib/repo.mjs` 的 `parseImports`（说明符抽取的唯一实现）。
- 新增 `scripts/lib/src-scan.mjs`（纯判定助手：解析、归属、导出名、动作计数）。
- `scripts/lib/vitest.base.ts` 的 `createPluginVitestConfig` 选项面（新增 `inline`）。
- 五份条款文件里 8 个条款的「实测依据」正文：`1-common-命名与目录.md`（NAME-5 / NAME-6）、`1-common-类型与依赖.md`（TYPE-6）、`1-client-locales与样式.md`（I18N-4）、`2-common-插件包骨架.md`（PKG-1 / PKG-3 / PKG-7）、`1-common-测试形态.md`（TEST-1）。
- 验收命令形态与证据落盘路径：**基线段**落 `logs/spec-gate-faces-baseline.log`（全仓四段读数，用于与 §3.3 逐行比对），**负例段**落 `logs/spec-gate-faces-negative.log`（27 条构造违规的命中明细）。两段必须分开落盘——负例段含人为注入的违规，与基线同文件会让子项计数被污染。

### 2.2 Out of Boundary

- `packages/**` 下**既有**源码与配置的改写（含 `packages/*/vitest.config.ts`——本 spec 只提供能力，不动调用方）。负例所需的新增路径不属本条，见下条。
- `packages/**` 下既有文件的改写本身：负例只在该树下新增临时路径（新文件 / 新目录 / 临时探针包），由 `trap` 自清，绝不改既有文件（§7.4）。
- 条款正文（标题、编号、「条款」段、「判定方式」段）。
- `docs/门禁规范.md` §1 归属表的改写（段名偏差登记为遗留点，走规范变更流程）。
- `check-repo.mjs` 里未在本设计列出的段（`packages` / `package-json` / `config` / `root` / `scripts` / `shared` / `deps` / `locales` / `slots` / `docs` / `limits` / `coordinates`）。
- `R-1-CL-I18N-5` 的判据（`!important` 与静态行内样式对象）。
- `R-2-CM-SHARE-2` 的登记项更新。

### 2.3 Allowed Dependencies

- `scripts/lib/repo.mjs` 既有导出：`walk` / `srcFiles` / `testFiles` / `listPackages` / `readText` / `rel` / `fileExists` / `dirExists` / `REPO_ROOT` / `TS_FILE`。
- `scripts/lib/report.mjs` 的 `report`（入口）与 `formatEntry`（形态）。
- `node:fs` / `node:path`（`posix.normalize` / `posix.join` / `posix.dirname`）；不得引入第三方依赖。
- `docs/standards/**` 只读（回填除外）。
- `scripts/lib/gates.mjs` 的 `STEPS`：**只读不改**（段不进 `STEPS`）。

### 2.4 Revalidation Triggers

- `R-1-CM-NAME-6` / `R-2-CM-PKG-3` / `R-1-CM-NAME-5` 的目录枚举变化（五个面目录、落点表十二项）——`SrcLayoutPolicy` 的常量必须同批改，下游迁移的验收判据随之变。
- `parseImports` 的返回形态变化（`{ specifier, typeOnly, line }`）——三个新段与 `imports` 段全部依赖它。
- `createPluginVitestConfig` 的选项面变化——三个声明 `inlineSchemaChain: true` 的包（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree`）即受影响调用方。
- 包清单来源变化（`listPackages` 的 `isShared` 判定）——`SrcLayoutPolicy` 的共享库分支依赖它。
- `R-2-CM-SHARE-2` 的登记路径变化——`R-2-CM-PKG-3` 的根文件命中集合随之变（见 §8 遗留点）。

### 2.5 Boundary Decisions（brief 的四个裁决点）

| # | 裁决点 | 决定 | 核心理由 |
| --- | --- | --- | --- |
| 1 | 面 barrel 互引的判定粒度 | **真图分析**：把相对说明符 `posix.normalize(join(dirname(importer), specifier))` 解析成绝对路径，按 `packages/<pkg>/src/` 之后的第 1 段比面归属；不同面即报 | 条款判的是导入边的两端而不是路径字符串；仓内无 `paths` 别名、包间 `src` 直连被 `TYPE-5` 禁止，相对解析完备；字面匹配会漏 `../../client/index.ts` 与经中间文件转调 |
| 2 | 一动作一文件的判定面 | **判「每文件至多一个动作定义」+「面 `index.ts` 的动作文件集合 = 实际动作文件集合」**；不判文件名与动作 id 的 kebab 对应 | `PKG-7` 的「判定方式」已把判据收敛为这两项；三个面的 id 形态不一致（工具 `snake_case`、命令带命名空间前缀、路由取 `path` 末段），静态映射误判会打到合规文件；文件名 kebab 形态已由 `NAME-1` 覆盖 |
| 3 | `client/` 根白名单粒度 | **两个集合分别判**：根下直接**文件** ⊆ `{index.ts}`；根下直接**目录** ⊆ 落点表十二项。各自出条目，编号同为 `PKG-3` | 条款「判定方式」原文就是这两个集合；「根下不得有子目录（除二级语义目录）」是「二级目录 ⊆ 落点表」的推论，单列会对同一路径重复报同一编号 |
| 4 | 静态内联样式对象是否进 `styles` 段 | **不进**：`style={{ color: 'red' }}` 与 `style={styles.row}` 都不判。若要判（属 `I18N-5`）只能判前者：字面量静态可判，标识符引用需跨文件常量追踪 | `I18N-4` 的「判定方式」逐字把静态行内样式指派给 `pnpm lint` 的 `dsh(no-inline-style)`；该规则当前未落地，属 `I18N-5` 的判定器缺口，不在本 feature 范围 |

### 2.6 跨规格接缝（必须显式交接）

**接缝**：`scripts/lib/vitest.base.ts` 的 `test.server.deps.inline` 当前硬编码为 `[SCHEMA_CHAIN_INLINE]`，包内无法追加条目。

- **本 spec 交付**：`createPluginVitestConfig` 新增可选 `inline?: readonly (string | RegExp)[]`，产出 `[...(inlineSchemaChain ? [SCHEMA_CHAIN_INLINE] : []), ...inline]`；合并为空时不产出 `test.server` 键。
- **下游依赖**：`20261101-spec-src-faces` 的「CSS 归零」把 `.module.css` 从 `src/` 清出并让组件在同一 jsdom 用例里加载样式——没有这个追加口，`.module.css` 在 jsdom 用例里跑不起来，下游该批验收无法成立。
- **顺序约束**：本 spec 必须先落地该入口，下游才能在 `packages/*/vitest.config.ts` 传条目（本 spec 不动任何 `packages/**`）。

## 3. Architecture

### 3.1 Existing Architecture Analysis

- **模式**：单文件脚本 + 段函数 + `SEGMENTS` 表驱动的「扫描 → `add(clause, file, message, line)` → `report()`」管线。段之间互不调用，共享的是 `scripts/lib/repo.mjs` 的遍历与解析助手。
- **既有边界**：`scripts/lib/**` 是无状态纯函数层（`repo.mjs` / `report.mjs` / `plan-coordinate.mjs`），`scripts/check-*.mjs` 是入口层。本设计沿用这条边界，不新增第三层。
- **必须保持的集成点**：`report()` 的条目形态与退出码语义；`SEGMENTS` 的键名即段名（`node scripts/check-repo.mjs <段>` 是调试入口）；`STEPS` 不变。
- **技术债处理**：`HALVES` 常量被 `checkHalves` 与 `checkTests` 共用的耦合，在本设计里拆成两条独立来源（`SrcLayoutPolicy` 给 `halves` 用；`tests` 段直接读该包 `src/` 实际目录）。

### 3.2 Architecture Pattern & Boundary Map

```mermaid
graph TB
    Entry[check-repo 入口]
    Segments[段清单 SEGMENTS]
    Halves[halves 段]
    Barrel[barrel 段]
    Faces[faces 段]
    Styles[styles 段]
    Imports[imports 段]
    Tests[tests 段]
    Layout[SrcLayoutPolicy]
    Resolution[ImportResolution]
    Extraction[SpecifierExtraction]
    Repo[repo.mjs 遍历与读文件]
    Report[report.mjs 输出]

    Entry --> Segments
    Segments --> Halves
    Segments --> Barrel
    Segments --> Faces
    Segments --> Styles
    Segments --> Imports
    Segments --> Tests
    Halves --> Layout
    Barrel --> Layout
    Faces --> Layout
    Faces --> Resolution
    Imports --> Resolution
    Tests --> Repo
    Resolution --> Extraction
    Layout --> Repo
    Extraction --> Repo
    Halves --> Report
    Barrel --> Report
    Faces --> Report
    Styles --> Report
    Imports --> Report
    Tests --> Report
```

- **选定模式**：共用扫描层 + 平级段函数（不引入规则注册表/调度器）。
- **依赖方向**：`repo.mjs`（遍历/读文件）← `src-scan.mjs`（判据助手）← `check-repo.mjs`（段）← 门禁聚合。反向依赖一律禁止：`src-scan.mjs` 不得 import `check-repo.mjs`，也不得写 `entries`。
- **保留的既有模式**：`add(clause, file, message, line)` 单点收集、`report()` 单点输出、退出码 0/1。
- **新组件理由**：`src-scan.mjs` 分离是因为「说明符 → 面归属」被三段共用，写进任一段都会造成复制；`barrel` 段独立是因为条款点名（§2.5 段名偏差）。
- **自建 vs 采纳**：判定器只需「说明符」「导出名」「动作定义计数」三类信息。引入 `acorn` / `ts-morph` 能换到最高准确度，但要改 `pnpm-lock.yaml`、给一个零依赖的门禁脚本加解析器依赖，且本仓既有判定全部是正则级启发式——混合两种准确度会让读数不可比。**自建**：正则 + 折行 + 括号配平的启发式，准确度足够覆盖条款判据，误判面已在各处点名。

### 3.3 现状读数（判据的验收基线）

| 段 | 判据 | 条款 | 现状读数 | 备注 |
| --- | --- | --- | --- | --- |
| `halves` | `src/` 根文件白名单 | `R-1-CM-NAME-6` | 0 | 现状根下只有 `index.ts` / `version.ts` |
| `halves` | 一级目录白名单 | `R-1-CM-NAME-6` | **72** | 全部是 `src/host/**` 文件（十包合计 72） |
| `halves` | 面归属三档 | `R-2-CM-PKG-1` | 0 | 越界目录不叠加归属判定 |
| `halves` | 版本常量出口 | `R-1-CM-RT-14` | 0 | 既有判定保留 |
| `barrel` | 三层放行 | `R-1-CM-NAME-5` | 0 | — |
| `faces` | 子项一 `PKG-3` 二级目录 | `R-2-CM-PKG-3` | 0 | 现存九目录 ⊆ 落点表 |
| `faces` | 子项二 `PKG-3` 根文件 | `R-2-CM-PKG-3` | **72** | `locales.ts` 9 / `css-modules.d.ts` 9 / `slot-contract.ts` 8 / 其余一次性文件 |
| `faces` | 子项三 `NAME-5` 互引 | `R-1-CM-NAME-5` | 0 | 四面目录未建 |
| `faces` | 子项四 `PKG-7` 一动作 | `R-2-CM-PKG-7` | 0 | 三面目录未建 |
| `faces` | 子项五 `NAME-5` 门面 | `R-1-CM-NAME-5` | **4** | `figma-mcp: CONFIG_DEFAULTS`、`git-worktree: buildWorktreeInstruction` |
| `styles` | 非 `.module.css` | `R-1-CL-I18N-4` | 0 | — |
| `styles` | `styles/` 目录 | `R-1-CL-I18N-4` | 0 | `ui-plus/src/client/styles.ts` 是文件 |
| `styles` | 运行期注入 | `R-1-CL-I18N-4` | **5** | `git-worktree` 3 处、`open-in-editor` 1 处、`ui-plus` 1 处 |
| `imports` | 面隔离双向 | `R-1-CM-TYPE-6` | 0 | 四目录双向规则下无命中 |
| `tests` | 一级目录镜像 | `R-1-CM-TEST-1` | 0 | 允许集合改为跟随 `src/` 后仍为 0 |

合计新增判据红面 **154** 条（72 + 72 + 5 + 5）。读数与此表不符即判据写错，不得解释为「仓库有债」。（`check:repo` 的其它段在现状仓上为 0——实测 `node scripts/check-repo.mjs` 退出码 0，故 154 就是本 spec 落地后的总红面。）

### 3.4 Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node（`.nvmrc` 声明的版本，ESM） | 执行判定器 | 不新增依赖 |
| 脚本 | 原生 `.mjs` + JSDoc 类型 | 段函数与判定助手（`R-1-CM-RT-13`） | 不用 `.ts`，避免引入编译步骤 |
| 测试基座 | `vitest` 4（`vitest/config` 的 `ViteUserConfig`） | `createPluginVitestConfig` 的选项面 | 保持 `.ts`（被 `vitest.config.ts` 导入） |
| 输出 | `scripts/lib/report.mjs` | 行形态与退出码 | 不改 |

## 4. File Structure Plan

### 4.1 Directory Structure

```
scripts/
├── check-repo.mjs          # 段清单与段函数：改写 halves / imports / tests，新增 barrel / faces / styles
└── lib/
    ├── repo.mjs            # 改 parseImports 为跨行安全（唯一说明符口径）
    ├── src-scan.mjs        # 新增：纯判定助手（解析、面归属、导出名、动作计数、同块扫描）
    └── vitest.base.ts      # 改：createPluginVitestConfig 新增 inline 追加入口

docs/standards/
├── 1-common-命名与目录.md   # 回填 NAME-5 / NAME-6 的实测依据
├── 1-common-类型与依赖.md   # 回填 TYPE-6 的实测依据
├── 1-common-测试形态.md     # 回填 TEST-1 的实测依据
├── 1-client-locales与样式.md # 回填 I18N-4 的实测依据
└── 2-common-插件包骨架.md   # 回填 PKG-1 / PKG-3 / PKG-7 的实测依据

logs/
└── spec-gate-faces-negative.log  # 验收证据（*.log 已入 .gitignore）
```

### 4.2 Modified Files

- `scripts/check-repo.mjs` — 删 `HALVES` / `CLIENT_DIRS` / `checkHalfOwnership` 的旧形态；`checkHalves` 改为「布局白名单 → 面归属三档」两步并跳过越界目录；`checkImports` 的面隔离改为按解析后归属双向判；`checkTests` 的一级目录集合改为跟随 `src/`；新增 `checkBarrel` / `checkFaces` / `checkStyles` 并注册进 `SEGMENTS`。
- `scripts/lib/repo.mjs` — `parseImports` 跨行安全改写（返回形态不变）。
- `scripts/lib/src-scan.mjs` — 新建。导出面以 §7.1 的契约块为唯一真源（常量 + 九个纯函数），不在本节重复枚举。
- `scripts/lib/vitest.base.ts` — `PluginVitestOptions` 加 `readonly inline?: readonly (string | RegExp)[]`；`test.server.deps.inline` 合并逻辑。
- 五份条款文件（§4.1 所列，共 8 个条款）— 只改各条款的「实测依据」正文段；条款标题、编号、「条款」段与「判定方式」段逐字不动。

## 5. System Flows

### 5.1 段执行流

```mermaid
graph LR
    Argv[命令行段名] --> Names{给了段名}
    Names -->|是| Chosen[按给定顺序]
    Names -->|否| All[SEGMENTS 全部键]
    Chosen --> Run[逐段执行 add]
    All --> Run
    Run --> Report[report 输出并定退出码]
```

关键决策：未知段名仍以「1 处失败 + 退出码 1」拒绝（保持既有形态），不静默忽略。

### 5.2 负例执行流（验收形态）

```mermaid
graph TB
    Trap[挂 trap 清理] --> Inject[写入临时违规文件]
    Inject --> RunSeg[跑目标段]
    RunSeg --> Grep[抓条款编号与点名文件]
    Grep --> Print[打印 RC 与命中编号]
    Print --> Cleanup[触发 trap 删除临时文件]
    Cleanup --> Assert[断言命中编号等于目标编号]
```

关键决策：一条负例一条 shell 命令，`trap` 保证异常路径也清理；证据文件只落 `logs/`。

## 6. Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1（1.1–1.5） | `src/` 布局白名单（`NAME-6`） | `HalvesSegment`、`SrcLayoutPolicy` | `allowedTopDirs(pkg)`、`SRC_ROOT_FILES` | §5.1 |
| 2（2.1–2.5） | 面归属三档（`PKG-1`） | `HalvesSegment`、`SpecifierExtraction` | `parseImports` | §5.1 |
| 3（3.1–3.6） | 说明符抽取跨行完整 | `SpecifierExtraction` | `parseImports(text)` | — |
| 4（4.1–4.5） | 面隔离双向（`TYPE-6`） | `ImportsSegment`、`ImportResolution` | `resolveImporterTarget` | §5.1 |
| 5（5.1–5.5） | barrel 三层放行（`NAME-5`） | `BarrelSegment`、`SrcLayoutPolicy` | `isAllowedBarrel(relPath, pkg)` | §5.1 |
| 6（6.1–6.5） | 面 barrel 互引（`NAME-5`） | `FacesSegment`、`ImportResolution` | `resolveImporterTarget` | §5.1 |
| 7（7.1–7.5） | `client/` 落点表与根文件（`PKG-3`） | `FacesSegment`、`SrcLayoutPolicy` | `CLIENT_TABLE_DIRS` | §5.1 |
| 8（8.1–8.4） | 一动作一文件（`PKG-7`） | `FacesSegment`、`ExportAndActionScan` | `countActionDefinitions`、`manifestActionFiles` | §5.1 |
| 9（9.1–9.5） | 门面白名单（`NAME-5`） | `FacesSegment`、`ExportAndActionScan` | `valueExportNames` | §5.1 |
| 10（10.1–10.5） | 样式形态（`I18N-4`） | `StylesSegment`、`ExportAndActionScan` | `hasRuntimeStyleInjection` | §5.1 |
| 11（11.1–11.4） | `vitest` inline 可追加 | `VitestBaseInline` | `createPluginVitestConfig({ inline })` | — |
| 12（12.1–12.3） | `tests` 一级目录跟随 `src/`（`TEST-1`） | `TestsSegment` | `actualTopDirs(pkg)` | §5.1 |
| 13（13.1–13.6） | 负例验收与回填 | `NegativeCaseRunner`、`ClauseBackfill` | 验收命令形态 | §5.2 |

`FacesSegment` 的五个子项（顺序即执行顺序）：`PKG-3` 二级目录 / `PKG-3` 根文件 / `NAME-5` 互引 / `PKG-7` 一动作 / `NAME-5` 门面。上表需求 7 的两个子项合为一行、需求 6 / 8 / 9 各对应一项。

## 7. Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| `SpecifierExtraction` | lib 扫描层 | 说明符抽取的唯一实现（跨行安全） | 3 | `repo.mjs` 读文件（P0） | Service |
| `ImportResolution` | lib 扫描层 | 相对说明符 → 本包 `src/` 内目标与一级段 | 4, 6 | `SpecifierExtraction`（P0） | Service |
| `SrcLayoutPolicy` | lib 扫描层 | 按包类型给出允许的一级目录/根文件/barrel 集合与落点表 | 1, 2, 5, 7, 12 | `listPackages`（P0） | State |
| `ExportAndActionScan` | lib 扫描层 | 导出名抽取、动作定义计数、清单解析、同块共现扫描 | 8, 9, 10 | 无入向依赖（P2） | Service |
| `HalvesSegment` | 段层 | 布局白名单 + 面归属三档 + 版本常量出口 | 1, 2 | `SrcLayoutPolicy`(P0), `SpecifierExtraction`(P1) | Service |
| `BarrelSegment` | 段层 | 三层放行 | 5 | `SrcLayoutPolicy`（P0） | Service |
| `FacesSegment` | 段层 | 五个子项：`PKG-3` 二级目录 / `PKG-3` 根文件 / `NAME-5` 互引 / `PKG-7` 一动作 / `NAME-5` 门面 | 6, 7, 8, 9 | `ImportResolution`(P0), `SrcLayoutPolicy`(P0) | Service |
| `StylesSegment` | 段层 | `I18N-4` 三类形态 | 10 | `ExportAndActionScan`(P0), `repo.walk`(P0) | Service |
| `ImportsSegment` | 段层 | `TYPE-6` 双向（改写） | 4 | `ImportResolution`（P0） | Service |
| `TestsSegment` | 段层 | `TEST-1` 允许集合跟随 `src/`（改写） | 12 | `SrcLayoutPolicy`（P0） | Service |
| `VitestBaseInline` | 测试基座 | `server.deps.inline` 追加口 | 11 | `vitest/config`（P0） | Service |
| `NegativeCaseRunner` | 验收 | 注入 / 运行 / 抓编号 / 清理 / 落盘 | 13 | 各段（P0） | Batch |
| `ClauseBackfill` | 文档 | 五份条款文件里 8 个条款的「实测依据」回填 | 13 | 证据文件（P0） | — |

### 7.1 lib 扫描层

#### SpecifierExtraction

| 字段 | 细节 |
| --- | --- |
| Intent | 从一个 TS 文件的文本里抽出全部导入说明符，跨行书写不漏判 |
| Requirements | 3.1–3.6 |

**Responsibilities & Constraints**

- 抽静态 `import` / `export … from` / 侧效应 `import 'x'` / 动态 `import('x')` 四类；行号取语句起始行。
- 返回形态与现状完全一致，既有消费者（`imports` 段、`halves` 段）零改动。
- 不判语义、不做 AST、不引入依赖。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

```ts
interface ParsedImport {
  readonly specifier: string
  readonly typeOnly: boolean
  readonly line: number
}

export function parseImports(abs: string): ParsedImport[]
```

- 前置条件：`abs` 指向可读的 UTF-8 文本文件。
- 后置条件：返回顺序按行号升序；同一说明符在不同行计多条。
- 不变量：跨行语句至多向前折 40 行；单行语句结果与改写前逐条一致（实测 1863 → 2018 只增不减）。

**Implementation Notes**

- 判定「语句起始行」的三条正则：`^\s*import\b(?!\s*\()`、`^\s*export\s+(type\s+)?(\{|\*)`；抽出说明符用 `from\s*['"]([^'"]+)['"]`，侧效应导入回退到 `^import\s*['"]([^'"]+)['"]`。
- 风险：`export const x = fn('a')` 后紧跟 `from '…'` 字样的畸形代码可能误抽——只会多报可复核条目，不会漏判。

#### ImportResolution

| 字段 | 细节 |
| --- | --- |
| Intent | 把相对说明符解析成「本包 `src/` 之下的哪个一级段」 |
| Requirements | 4.3, 4.5, 6.1, 6.3, 6.5 |

**Contracts**：Service [x]

```ts
interface ResolvedTarget {
  readonly pkgDir: string   // 如 'dsh-cost-panel'
  readonly srcTop: string   // 如 'client' / 'behaviors' / 'host'
  readonly relPath: string  // packages/<pkg>/src/… 归一化后的相对路径
}

/** 说明符不是相对导入、或越出本包 src/ 时返回 undefined。 */
export function resolveImporterTarget(importerRel: string, specifier: string): ResolvedTarget | undefined
```

- 前置条件：`importerRel` 是相对仓库根的 POSIX 路径。
- 后置条件：解析结果只做字符串归一化（`posix.normalize`），不读文件系统、不解析别名。
- 不变量：越出 `packages/<pkg>/src/` 一律 `undefined`（由调用方放行，交其它条款处置）。

#### SrcLayoutPolicy

| 字段 | 细节 |
| --- | --- |
| Intent | 「六面布局」的枚举与按包类型的差异，全部集中一处 |
| Requirements | 1.2–1.4, 2.1–2.4, 5.2–5.5, 7.1–7.3, 12.1–12.2 |

**Contracts**：State [x]

```ts
// PackageInfo = listPackages() 的元素：{ dir, short, name, pkg, isShared }
export const FACE_DIRS = ['client', 'tools', 'commands', 'routes', 'behaviors', 'shared'] as const
// 五个交付面（不含 shared）：barrel 三层放行与「面」语义只认这一组。
export const DELIVERY_FACE_DIRS = ['client', 'tools', 'commands', 'routes', 'behaviors'] as const
export const SHARED_LIB_DIRS = ['node', 'client'] as const
export const SRC_ROOT_FILES = ['index.ts', 'version.ts'] as const
export const CLIENT_TABLE_DIRS = [
  'settings', 'panels', 'components', 'menu', 'workspace-menu', 'legacy',
  'usage', 'badge', 'assistant', 'behaviors', 'i18n', 'contracts',
] as const
export const NODE_FACE_DIRS = ['tools', 'commands', 'routes', 'behaviors'] as const

/** 该包 src/ 下允许的一级目录（插件包六项 / 共享库两项）。 */
export function allowedTopDirs(pkg: PackageInfo): readonly string[]

/** 该包 src/ 下实际存在的一级目录（用于 tests 镜像判据）。 */
export function actualTopDirs(pkg: PackageInfo): readonly string[]

/** 该路径是否是本包允许的 barrel。 */
export function isAllowedBarrel(relPath: string, pkg: PackageInfo): boolean
```

- 不变量：`FACE_DIRS` 与 `docs/standards/1-common-命名与目录.md` 的 `NAME-6` 枚举逐字一致；`CLIENT_TABLE_DIRS` 与 `R-2-CM-PKG-3` 的落点表逐字一致（含 12 项，顺序同表）。
- 不变量：`FACE_DIRS` 含 `shared`（布局白名单用），`DELIVERY_FACE_DIRS` 不含（barrel 三层放行用）——`src/shared/index.ts` 因此不放行，与需求 5.3 一致。
- 不变量：共享库分支不适用六个面目录（`R-1-CM-NAME-6` 的共享库例外）。

#### ExportAndActionScan

| 字段 | 细节 |
| --- | --- |
| Intent | 导出名、动作定义、清单指向与同块共现这四类静态形态的唯一判定助手 |
| Requirements | 8.1–8.3, 9.1–9.4, 10.3 |

**Contracts**：Service [x]

```ts
/** 门面白名单判定：值导出名集合 + 是否出现 `export *`。 */
export function valueExportNames(text: string): { readonly values: readonly string[]; readonly star: boolean }

/** 单个动作文件里的动作定义个数（tools 数 name 属性 / commands 数 commands.register( / routes 数带 path 的对象元素）。 */
export function countActionDefinitions(face: 'tools' | 'commands' | 'routes', text: string): number

/** 面 index.ts 的相对导入去重后指向的动作文件相对路径集合。 */
export function manifestActionFiles(manifestText: string): readonly string[]

/** 该面目录下的动作文件（排除 index.ts 与 shared/**），返回仓库根相对路径。 */
export function actionFiles(faceDirAbs: string): readonly string[]

/** 同块内 `createElement('style')` 与 `textContent` 共现的命中行号。 */
export function hasRuntimeStyleInjection(text: string): readonly number[]
```

- 前置条件：入参均为已读入的文本或绝对路径（函数自身不做 `walk`）。
- 后置条件：返回只含形态结论，不含消息；消息由段层 `add()` 拼装。
- 不变量：`valueExportNames` 把 `export type …` 与 `export type { … }` 视为放行、把 `export *` 单列为 `star`；`countActionDefinitions` 对三个面各用一套计数形态，不混用。

### 7.2 段层

#### HalvesSegment

| 字段 | 细节 |
| --- | --- |
| Intent | `src/` 布局白名单（`NAME-6`）+ 面归属三档（`PKG-1`）+ 版本常量出口（`RT-14`） |
| Requirements | 1.1–1.5, 2.1–2.5 |

**Responsibilities & Constraints**

- 遍历 `src/**` 的文件（`walk` 只产出含文件路径，空目录天然无条目）。
- 一级段越界 ⇒ 报 `R-1-CM-NAME-6` 后**跳过该路径**，不再叠加 `PKG-1`（需求 2.5）。
- 归属三档：Node 侧面 = `src/index.ts` + 四个面目录 + 共享库的 `src/host/**`；浏览器侧面 = `src/client/**`；共用 = `src/shared/**`（仅插件包）。
- `RT-14` 的版本常量判定保持现状（`definePluginVersion` 或等于 `package.json` 版本的字面量），共享库不判。

**Contracts**：Service [x]

```ts
function checkHalves(): void   // 只经 add()/entries 产出条目
```

- 后置条件：每条条目带 `clause` + `file`（含 `line` 时给行号）。
- 不变量：同一路径不会同时产出 `NAME-6` 与 `PKG-1` 条目。

#### BarrelSegment

| 字段 | 细节 |
| --- | --- |
| Intent | `index.ts` 只允许出现在三层 |
| Requirements | 5.1–5.5 |

```ts
function checkBarrel(): void
```

- 判据：`isAllowedBarrel(relPath, pkg)` 为假即报 `R-1-CM-NAME-5`，消息点名越层路径（消息写形态，不写改法）。
- 插件包放行：`src/index.ts`、`src/client/index.ts`、`src/<面>/index.ts`、`src/client/<落点表目录>/index.ts`；共享库放行：`src/index.ts`、`src/client/index.ts`。
- `src/shared/**/index.ts` 一律不放行（`shared` 不是交付面）。

#### FacesSegment

| 字段 | 细节 |
| --- | --- |
| Intent | 五个子项：`PKG-3` 二级目录 / `PKG-3` 根文件 / `NAME-5` 互引 / `PKG-7` 一动作 / `NAME-5` 门面 |
| Requirements | 6.1–6.5, 7.1–7.5, 8.1–8.4, 9.1–9.5 |

**Responsibilities & Constraints**

- 五个子项顺序执行、各自 `add`，互不短路（一个包可以同时有根文件与门面违规）。
- 互引判定面（导入方）＝ `src/<四个 Node 面目录>/index.ts`；组合点 `src/index.ts` 与 `src/client/index.ts` 只作被导入方，不判。
- 一动作一文件的「动作定义」计数：`tools` 数 `name:` 属性、`commands` 数 `commands.register(`、`routes` 数带 `path:` 的对象元素；`>1` 即报。
- 清单一致性：`index.ts` 的相对导入去重后指向的动作文件集合 ≠ 该面动作文件集合 ⇒ 报差集（未进清单 / 清单指向不存在文件）。
- 门面白名单：值导出集合 ⊆ `{name, inject, apply, Config}` ∪ `./version.ts` 的来源符号；`export type …` 放行；`export * from` 直接报。

**Contracts**：Service [x]

```ts
function checkFaces(): void   // lib 侧签名见 §7.1
```

- 后置条件：条目消息点名文件/符号/差集，不含「请改成」。
- 不变量：共享库不判门面白名单与一动作一文件（无面目录）；但**`PKG-3` 根文件白名单对共享库同样适用**——共享库 `src/client/` 根下只允许 `index.ts`，其 9 个根文件计入 72 条基线（需求 7.5）。

#### StylesSegment

| 字段 | 细节 |
| --- | --- |
| Intent | `I18N-4` 的三类违规形态 |
| Requirements | 10.1–10.5 |

```ts
function checkStyles(): void   // lib 侧签名见 §7.1
```

- 判据一：`src/**` 下 `.css` 且非 `.module.css` ⇒ 报文件（条款形态一）。
- 判据二：路径含名为 `styles` 的目录段 ⇒ 按目录报一次（去重），报目录路径。
- 判据三：同一花括号块内同时出现 `createElement('style')`（引号可为 `'` / `"` / `` ` ``）与 `textContent` ⇒ 报文件 + 行号。块范围用括号配平求「包含该调用的最小 `{ … }` 包络」。
- 不判 `!important`、不判静态行内样式对象（§2.5 裁决点 4）。

#### ImportsSegment（改写面隔离）

| 字段 | 细节 |
| --- | --- |
| Intent | `TYPE-6` 双向：`client/**` ↔ 四个 Node 面目录 |
| Requirements | 4.1–4.5 |

```ts
function checkImports(): void
```

- 对每条相对说明符取 `resolveImporterTarget`；导入方与目标的 `srcTop` 分属两侧即报 `R-1-CM-TYPE-6`，消息带说明符。
- 不区分 `typeOnly`（条款判「任何文件」；与现状行为一致）。
- 共享库不在判定面（其出口面由 `SHARE-3` 承接）。

#### TestsSegment（改写一级目录来源）

| 字段 | 细节 |
| --- | --- |
| Intent | `TEST-1`：`tests/` 一级目录 ⊆ 该包 `src/` 实际一级目录 ∪ `{stubs}` |
| Requirements | 12.1–12.3 |

```ts
function checkTests(): void
```

- `TEST-8`（留根判据）保持现状；`TEST-1` 的允许集合改由 `actualTopDirs(pkg)` 推导。

### 7.3 测试基座

#### VitestBaseInline

| 字段 | 细节 |
| --- | --- |
| Intent | 让调用方能追加 `test.server.deps.inline` 条目 |
| Requirements | 11.1–11.4 |

**Contracts**：Service [x]

```ts
export interface PluginVitestOptions {
  readonly packageUrl: string
  readonly stubs: readonly PluginTestStub[]
  readonly inlineSchemaChain?: boolean
  /** 追加进 `test.server.deps.inline` 的条目（字符串或正则）。 */
  readonly inline?: readonly (string | RegExp)[]
}

export function createPluginVitestConfig(options: PluginVitestOptions): UserConfig
```

- 前置条件：`packageUrl` 为调用方 `import.meta.url`。
- 后置条件：`inline` 为空且 `inlineSchemaChain` 不为真 ⇒ 不产出 `test.server` 键。
- 不变量：`inlineSchemaChain === true` 时 `SCHEMA_CHAIN_INLINE` 恒在数组首位；其余选项（`plugins` / `environment` / `include` / `resolve`）行为不变。

### 7.4 验收与回填

#### NegativeCaseRunner

| 字段 | 细节 |
| --- | --- |
| Intent | 一条命令内完成「注入 → 跑段 → 抓编号 → 清理 → 落盘」 |
| Requirements | 13.1–13.4 |

**Contracts**：Batch [x]

- 触发：人工执行（一次性全量），不进 `STEPS`。
- 输入：目标段名、临时文件路径、构造的违规内容、期望条款编号。
- 输出：`logs/spec-gate-faces-negative.log` 全文；stdout 只回每例一行 `case <id>: RC=<n> HIT=<clause|none>` 与末行 `验证证据：<路径> ｜ RC=<n> ｜ 失败清单=<...>`。
- 幂等与恢复：`trap 'rm -rf <临时路径>' EXIT`（同时挂 `INT` / `TERM`）；临时路径只有两类——① 临时探针包 `packages/probe-gate/`（目录 + `package.json` + `src/**`），② 真实包内**新增**的探针文件（仅共享库分支的三个用例需要，如 `packages/dsh-plugin-shared/src/probe.ts`、`packages/dsh-plugin-shared/src/client/probe.ts`、`packages/dsh-plugin-shared/src/host/probe.ts`）。二者都是新增路径，既有文件一律不改。
- **工作树白名单**（`git status --short` 的判定口径）：除本 feature 预期产物外无残留。白名单 = 4 个脚本文件（`scripts/check-repo.mjs`、`scripts/lib/repo.mjs`、`scripts/lib/src-scan.mjs` 新增、`scripts/lib/vitest.base.ts`）+ 5 份条款文件（§4.1 所列）+ `logs/*.log`（已被 `.gitignore` 忽略、不出现在 `git status --short`）。**验收期不要求逐任务提交**，允许工作树保持未提交状态——「无未追踪文件」不是本 spec 的断言，因为 1.2 新建的 `scripts/lib/src-scan.mjs` 在未提交时必然是 `??`。

#### ClauseBackfill

| 字段 | 细节 |
| --- | --- |
| Intent | 把负例读数写回各条款的「实测依据」 |
| Requirements | 13.5–13.6 |

- 输入：`logs/spec-gate-faces-negative.log`（不重跑）。
- 输出：五份条款文件里 8 个条款（`NAME-5` / `NAME-6` / `TYPE-6` / `I18N-4` / `PKG-1` / `PKG-3` / `PKG-7` / `TEST-1`）的「实测依据」段被替换为「负例形态 + 消息段」。
- 不变量：条款标题、编号、「条款」段、「判定方式」段逐字不动；`pnpm check:standards` 仍通过。

## 8. Error Handling

- **未知段名**：保持现状（`check:repo 失败（1 处）` + `未知段「x」` + 退出码 1），不静默忽略。
- **无法解析的说明符**：不是错误——按各条款的判定面放行（`TYPE-6`/互引都不报），避免把「指向共享包」误判成越界。
- **`src/` 不存在**：跳过该包（现状行为）。
- **空目录**：`walk` 只产出含文件的路径，不产出条目（需求 1.5 / 7.4 同口径）。
- **负例清理失败**：`trap` 的 `rm -f` 幂等；若仍残留，验收命令以非零退出并在证据里点名残留路径（不静默通过）。
- **退出码语义**：有任一违规 ⇒ 1；全通过 ⇒ 0 + `check:repo通过（…）`。段函数不得自行 `process.exit()`。

## 9. Testing Strategy

- **负例（每条判据一条，共 27 条）**：`NAME-6` 4 条（根文件 / `probe/` 越界目录 / `host/` 越界目录 / 共享库越界目录）、`PKG-1` 4 条（三档各一 + 共享库 `client` 侧）、跨行抽取 1 条（说明符抽取落地时以 `../host/` 夹具验证，该夹具在新判据落地后失效并由 `TYPE-6` 的跨行用例接管）、`TYPE-6` 3 条（`client`→Node 面单行、`import type` Node 面→`client`、跨行 `client`→`behaviors`）、`NAME-5` 三层 2 条（`shared/index.ts`、面目录之下）、`NAME-5` 互引 2 条（同级、跨层）、`NAME-5` 门面 2 条（越界值导出、`export *`）、`PKG-3` 3 条（越界二级目录、插件包根文件、共享库根文件）、`PKG-7` 2 条（一文件多动作、清单不齐）、`I18N-4` 3 条（非 module css、`styles/` 目录、运行期注入）、`TEST-1` 1 条（`tests/` 一级目录越界）。每条断言「命中编号 = 目标编号」且「点名的文件 = 注入的文件」；断言只数**该夹具路径上**的目标编号行，其它编号不计入（五个子项互不短路，同一夹具可能同时触发别的判据）。27 条各回一行 + 末行证据行，输出 ≈29 行，满足 ≤40 行约束。
- **正例回归**：`styles` 的合规形态（`x.tsx` + 同名 `.module.css`）零命中；`barrel` 的三层放行零命中；`PKG-3` 落点表内目录零命中。
- **读数比对**：全段跑一次，`halves` / `faces` / `barrel` / `styles` 的四段计数与 §3.3 逐行相等；不相等即判据错。
- **等价性**：`createPluginVitestConfig` 在现有全部调用方（3 个声明 `inlineSchemaChain: true` 的包）选项下产出的 `inline` 与改动前同值（用 Node 直接 import 工厂比对）。
- **回填后**：`pnpm check:standards` 通过；`git status --short` 除 §7.4 白名单（4 个脚本文件 + 5 份条款文件 + `logs/*.log`（已被 `.gitignore` 忽略、不出现在 `git status --short`））外无残留。
- **子项计数取数口径**：子项计数一律从**基线段** `logs/spec-gate-faces-baseline.log` 现算，命令形态 `grep -cE '^[^:]+(:[0-9]+)?: <条款编号>: ' logs/spec-gate-faces-baseline.log`；**该形态仅适用单子项条款**——凡一个编号有多条文案（读数域内共 7 个：`R-1-CM-NAME-6`（2 文案）、`R-2-CM-PKG-1`（6 文案）、`R-1-CM-NAME-5`（4 文案）、`R-2-CM-PKG-3`（2 文案）、`R-2-CM-PKG-7`（3 文案）、`R-1-CM-TYPE-6`（2 文案）、`R-1-CL-I18N-4`（3 文案，待 4.1 实现后确认）），必须按消息文案分项取数，否则按编号统数会得到看似正确的合计值、掩盖其中若干子项为 0 的事实。**分项粒度以 design §3.3 的子项行为准**：同一子项内由多条文案产出的读数，可用一条 `grep -cE` 以交替式合并（如门面子项的 `(包入口出现星号再导出|包入口导出了白名单外的值符号)`）；跨子项则必须分开取数。**清单的覆盖边界**：只按本 spec 读数域（design §3.3 基线表所含的全部条款编号）划定，域内多文案编号必须入清单；域外编号（如 `R-2-CM-DEP-2`、`R-1-CM-DOC-5` 等）不在本 spec 取数范围，不列入也不代表可整编号取数。两处不可省：① **必须从基线段取数**——`logs/spec-gate-faces-negative.log` 含 27 条人为注入的违规，同编号会被污染（实测同编号计数偏高：`NAME-6` 72→76、`PKG-3` 72→75、`NAME-5` 5→7、`PKG-7` 0→2、`I18N-4` 0→3）；② **匹配式必须容带行号形态** `(:[0-9]+)?`——`styles` 的运行期注入按 `<文件>:<行>: <条款>: <消息>` 报（需求 10.3 要求给出行号），用 `[^:]*` 会把带行号的条目全部漏计（实测 `I18N-4` 5 条读成 0）。**不新增 `report.mjs` 的聚合输出**——`report()` 只在失败时输出「失败（N 处）」+ 逐行明细，没有子项聚合；理由是本 spec 不改该文件（§2.2 边界）。

## 10. 待裁决遗留点（需人拍板，不阻塞本 spec）

1. **段名偏差**：`R-2-CM-PKG-3` 的条款「判定方式」写 `halves` 段，实现落 `faces` 段（brief 与用户指令点名 `faces`）。要么后续把条款段名改齐（规范变更），要么把实现挪回 `halves`。`docs/门禁规范.md` §1 两段都列，故无归属缺口。
2. **`SHARE-2` 与 `PKG-3` 冲突**：`SHARE-2` 登记 `src/client/slot-contract.ts`（8 包）与 `src/client/css-modules.d.ts`（9 包）为「必须存在」，`PKG-3` 要求它们进 `contracts/`。迁移后 `SHARE-2` 的登记路径与伴随断言失效，需同批更新登记项（属条款正文）。
3. **`locales` 段会随迁移静默失效**：`checkLocales` 硬编码 `src/client/locales.ts`，下游把文案挪到 `src/client/i18n/` 后该段恒不命中。本 spec 未改（不在 brief 的 Scope In），建议下游迁移批次同批补路径探测。
4. **`R-1-CL-I18N-5` 的判定器仍缺**：`dsh(no-inline-style)` 与 `dsh(no-important)` 未落地，静态行内样式与 `!important` 仍无人守（裁决点 4 的直接后果）。
5. **`R-1-CM-RT-1` 无判定器**：`.nvmrc` 与 `engines.node` 相容性当前没有断言（`package-json` 段未实现该条），与本 spec 无关但同属「条款有、判据无」。
6. **brief 的两处措辞与实际不符**：①「新段注册进 `scripts/lib/gates.mjs` 的 `STEPS`」——段不进 `STEPS`（会破 `check:gate` 的脚本等集断言）；②「`scripts/check-git.mjs` 会拦未追踪文件」——该脚本当前只判提交首行与钩子装载。负例仍按「必须自清」执行。
7. **条款编号被子项/跨段复用，取数须按文案**：读数域内多文案编号共 7 个：`R-1-CM-NAME-6`（2 文案）、`R-2-CM-PKG-1`（6 文案）、`R-1-CM-NAME-5`（4 文案）、`R-2-CM-PKG-3`（2 文案）、`R-2-CM-PKG-7`（3 文案）、`R-1-CM-TYPE-6`（2 文案）、`R-1-CL-I18N-4`（3 文案，待 4.1 实现后确认）。其中 `R-1-CM-NAME-5` 另被 `barrel` 段的 `checkBarrel` 产出；`R-2-CM-PKG-7` 的三条文案分别对应需求 8.1（一文件多动作）与 8.2（清单差集的两个方向）。**结论：凡是有多条文案的编号，一律按消息文案分项取数；整编号取数仅当该编号只有一条文案。**

**分项粒度以 design §3.3 的子项行为准**：同一子项内由多条文案产出的读数，可用一条 `grep -cE` 以交替式合并（如门面子项的 `(包入口出现星号再导出|包入口导出了白名单外的值符号)`）；跨子项则必须分开取数。**清单的覆盖边界**：只按本 spec 读数域（design §3.3 基线表所含的全部条款编号）划定，域内多文案编号必须入清单；域外编号（如 `R-2-CM-DEP-2`、`R-1-CM-DOC-5` 等）不在本 spec 取数范围，不列入也不代表可整编号取数。不举实例佐证——现状基线段里单文案条款读数一律为 0（实测 `RT-14` / `TEST-1` / `RT-13` / `SLOT-1` / `SHARE-3` 等全为 0），举例即会误导。`tasks.md` 7.1 原先写「换条款编号取数」，对上述多文案编号不成立——按编号只能得到 72 / 5 这类合计值，会掩盖「二级目录 0」「互引 0」等分项为 0 的事实。已在 `tasks.md` 3.5 条目落定按消息文案分项取数的五条命令，7.1 复用该口径。`barrel` 段的产出文案恒为「barrel 落在 …」，与门面的 `包入口` 前缀天然不重叠，故按文案分项取数不受跨段影响；被 `barrel` 段污染的是「按编号统数」这一错误口径。
