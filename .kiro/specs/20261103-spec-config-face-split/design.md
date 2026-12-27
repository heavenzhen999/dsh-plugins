# 设计文档：配置面拆分（schema 落进程侧、值面留共用面）

## Overview

本 feature 把 9 个插件包的 `Config` schema 从 `src/shared/config.ts` 迁到 `src/behaviors/config.ts`，让 `src/shared/config.ts` 只留浏览器可安全值引用的值面。它修正 `20261101-spec-src-faces` 任务 3.1 / 6.8 的方向：schema 并入 `shared/` 后与 client 值引用同处一文件，client bundle 出现到 `@deepseek-ai/schemastery` 的运行期边，被构建期纯度门判红。改后该冲突从「打包时才发现」前移到「面隔离静态扫描即可发现」：`behaviors/` 属 Node 面，浏览器侧引用它直接触发 `R-1-CM-TYPE-6`。

**Purpose**：给规范维护者与插件维护者一条可判定的配置面边界——schema 在进程侧、值面在共用面、包根原样再导出。

**Users**：本仓的规范维护者（改条款与判定器）、插件维护者（照形态落新包）、宿主 loader（读模块根 `Config`）。

**Impact**：9 包的配置面文件重新划分，`src/shared/defaults.ts` 退场，`check-repo.mjs` 的 `config` 段从「只判构建配置单一真源」扩为「同时判配置面落点」。

### Goals

- 9 包 `Config` schema 与 `defaultConfig` 落在 `src/behaviors/config.ts`，`src/shared/config.ts` 零 `schemastery` 依赖。
- 值面只有一份：3 包的 `src/shared/defaults.ts` 并入 `config.ts` 后删除。
- 包根 `Config` 仍是原样再导出，只是目标改为 `./behaviors/config.ts`。
- `R-1-HS-CFG-1`、`R-2-CM-PKG-1` 与 `check-repo.mjs` 的 `config` 段同批反转，两条负例可复验。
- 十包 `test` / `typecheck`、9 包 `build`、`pnpm check:all` 九项全绿。

### Non-Goals

- 不改 `scripts/lib/tsdown.base.ts` 的 `CLIENT_EXTERNALS` / `PLATFORM_MODULES` / `purityPlugin`。
- 不在 client 侧复写常量、默认值或 schema。
- 不改配置键集、默认值取值、`.volatile()` 标记与 `apply` 行为。
- 不统一「`Config` vs `ConfigValues`」的跨包命名（4 包已有独立 `ConfigValues`，与 `Config` 是两个形状；改名属另一份工作）。
- 不补 `ROUTE` / `VIEW` / `DEGRADE` / `SURFACE` 等其余待落地门禁段。

## Boundary Commitments

### This Spec Owns

- 9 个插件包（`dsh-plugin-shared` 不是插件包、无 `Config`）配置面文件的划分：schema 面落 `src/behaviors/config.ts`、值面留 `src/shared/config.ts`。
- `src/shared/defaults.ts` 的退场与值面收拢。
- 包根 `src/index.ts` 的 `Config` 再导出目标。
- `check-repo.mjs` 的 `config` 段新增的 `R-1-HS-CFG-1` 判定项与其负例实测依据。
- `R-1-HS-CFG-1`、`R-2-CM-PKG-1`、`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行、`docs/todo/20261026-规范落地差距.md` 相关条目、`20261101-spec-src-faces` 需求 12 与任务 3.1 / 6.8 的口径。
- 上述旧 spec 的 `design.md` 中**现行判据式**的落点表述（14 处）：历史动作句补「（当时）」保留、现行判据改指 `behaviors/config.ts`、文档头部加反转声明。此项由收口任务 6.3 承接，与需求 7.4「不并存两说」同源。

### Out of Boundary

- 构建期纯度门（`purityPlugin`）与平台模块冻结表：不改、不放宽。
- 配置语义与运行期行为：不改。
- 其余门禁段与规则集：不动。

### Allowed Dependencies

- `@deepseek-ai/schemastery`（值导入）只允许出现在 `src/behaviors/config.ts`。
- `@deepseek-ai/cordis` 的 `Volatile` 类型只允许 `import type`。
- `scripts/check-repo.mjs` 的既有原语：`add()`、`packages`、`srcFiles()`、`readText()`、`fileExists()`、`join()`。
- `docs/规范维护.md` §2.2 的判定方式口径（静态扫描脚本优先）。

### Revalidation Triggers

- `faceOf()` 的折叠口径变化（例如把 `shared/` 纳入 Node 侧面）。
- `CLIENT_EXTERNALS` / `PLATFORM_MODULES` 内容变化。
- `R-1-CM-TYPE-6` 对 `typeOnly` 的判定口径变化。
- 某包新增第二个 `Config` schema 定义点或改用别名再导出。

## Architecture

### Existing Architecture Analysis

- **六面布局**：`client/` 为浏览器侧面；`tools|commands|routes|behaviors/` 为 Node 侧面；`shared/` 为两侧共用契约面（`R-2-CM-PKG-1`）。面隔离由 `R-1-CM-TYPE-6` 静态判定，`faceOf()` 只折叠 `client` 与四个 Node 面，`shared` 不在判定面内。
- **构建期纯度门**：`scripts/lib/tsdown.base.ts` 的 `purityPlugin` 对表外 `@deepseek-ai/*` 值导入在构建期 `throw`；`CLIENT_EXTERNALS` 是冻结的平台模块表，由宿主 module table 提供。
- **配置面现状**：schema 与值面同处 `src/shared/config.ts`；3 包另有 `src/shared/defaults.ts` 转出层。
- **判定器结构**：`check-repo.mjs` 用 `SEGMENTS` 表分派段函数，`checkConfig()` 现只判 `RT-3/4/5`；段内用 `add(clause, file, message, line?)` 收集条目，末尾统一 `report()`。

### Architecture Pattern & Boundary Map

选定的模式是**按运行期可达性拆分同一契约**：能进浏览器 bundle 的（类型、纯值、无 IO 纯函数）留 `shared/`；带校验库运行期依赖的（schema、`defaultConfig`、嵌套 schema）落 `behaviors/`。两侧通过 `import type` 与值常量相连，不新增中间层。

```mermaid
flowchart LR
  subgraph Shared["src/shared/config.ts（两侧共用）"]
    V["值面：Config / ConfigValues 类型<br/>CONFIG_DEFAULTS / resolveBool / 标识常量"]
  end

  subgraph Node["src/behaviors/config.ts（Node 侧面）"]
    S["Config schema（z.object）<br/>defaultConfig / 嵌套 schema"]
  end

  subgraph Client["src/client/**"]
    C["设置卡 / 文案 / 槽位契约"]
  end

  Root["src/index.ts<br/>export { Config } from ./behaviors/config.ts"]

  C -->|"值导入（安全）"| V
  S -->|"import 值面常量"| V
  Root --> S
  C -.->|"禁止：TYPE-6"| S
  Loader["宿主 loader<br/>resolveConfig(fiber.runtime, …)"] --> Root
```

**Architecture Integration**：

- 选定模式：同契约按运行期可达性两分，值面为唯一真源，schema 单向依赖值面。
- 边界划分：`shared/` 只含可被浏览器打包的内容；`behaviors/` 只含进程侧内容。
- 保留的既有模式：包根原样再导出（`R-1-HS-CFG-1` 的导出形态项）、六面布局、`add()` 报告原语。
- 新组件即新文件：`src/behaviors/config.ts` 是唯一新增文件类型；其必要性来自「schema 不能与值面同文件」这条判据。
- Steering 符合度：`docs/standards/1-host-配置与设置.md`（改写后）、`2-common-插件包骨架.md`（改写后）、`docs/门禁规范.md` §1（落地后）。

**任务标注用的边界名（与 C1–C5 的映射）**

tasks.md 的 `_Boundary:` 使用下列名称；它们不是新增组件，只是把 C1–C5 按实现单元切开，供并行安全核对：

| 边界名 | 映射 | 作用域说明 |
| --- | --- | --- |
| `ConfigSegment` | C4 | `check-repo.mjs` 的 `config` 段新增判定，单文件 |
| `ConfigFace(<pkg>)` | C1 + C2 + C3 | 该包的三个文件（`shared/config.ts`、`behaviors/config.ts`、`src/index.ts`）与 client 引用点；不同包之间不重叠 |
| `DefaultsCollapse(<pkg>)` | C1 | 该包的 `shared/defaults.ts` 并入与其注释清理；必须带包名，否则无法证明各包之间不重叠 |
| `AcceptanceEvidence` | C0 | 验收证据文件的读写 |

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 语言 | TypeScript（仓库既有） | 值面与 schema 的类型契约 | 不用 `any`；`Volatile` 一律 `import type` |
| 校验库 | `@deepseek-ai/schemastery`（仓库既有） | `Config` schema 与嵌套 schema | 只允许 `behaviors/config.ts` 值导入 |
| 运行时容器 | `@deepseek-ai/cordis` | `Volatile` 类型、loader 读模块根 | 不新增依赖 |
| 判定器 | `scripts/check-repo.mjs`（Node ESM） | `config` 段新增 `R-1-HS-CFG-1` 判定 | 复用 `add()` / `packages` / `srcFiles()` |
| 构建 | `scripts/lib/tsdown.base.ts`（tsdown） | client bundle 纯度门 | 不改 |

## File Structure Plan

### Directory Structure

```
packages/<pkg>/src/
├── behaviors/
│   └── config.ts        # 新增：Config schema、defaultConfig、嵌套 schema、进程侧专属助手
├── shared/
│   └── config.ts        # 保留：值面（类型 + 常量 + 无 IO 纯函数），零 schemastery
├── client/**            # 值引用只指向 shared/config.ts
└── index.ts             # export { Config } from './behaviors/config.ts'
```

### Modified Files

**9 个插件包的 `src/shared/config.ts`**（保留，删除 schema 相关内容）：

| 包 | 迁出到 `behaviors/config.ts` | 保留在 `shared/config.ts` |
| --- | --- | --- |
| `dsh-cost-panel` | `progressSchema`、`quotaSchema`、`providerRow()`（返回 schemastery 类型）、`Config` schema、`defaultRow()`、`defaultConfig` | `PROVIDER_IDS`、`DEFAULT_WARN_THRESHOLD`、`DEFAULT_LOW_THRESHOLD_PERCENT`、`DEFAULT_PROGRESS`、`DEFAULT_QUOTA_CONFIG`、`Config` 接口、`ProviderRowConfig` 类型、`readProviderRow()`、`readConfigValues()` |
| `dsh-figma-mcp` | `Config` schema、`defaultConfig` | `ENTRY_ID`、`PACKAGE_NAME`、`PLUGIN_SHORT`、`ConfigValues`、`CONFIG_DEFAULTS`、`BRIDGE_PACKAGE`、`BRIDGE_ENTRY_RELATIVE`、`BRIDGE_VERSION`、`BRIDGE_RELAY_PORT`、`BRIDGE_PLUGIN_RELEASE_URL`、`Config` 接口 |
| `dsh-git-worktree` | `Config` schema | `DEFAULT_DIR_NAME`、`Config` 接口 |
| `dsh-open-in-editor` | `Config` schema、`customCommandSchema` | `Config` 接口 |
| `dsh-session-notification` | `Config` schema、`defaultConfig` | `Config` 值面接口、`EventRow` / `StoredEventRow` / `StoredConfig` / `HostEventRowConfig` / `HostConfig` 类型、`export * from './sound.ts'` |
| `dsh-ui-plus` | `Config` schema | `ConfigValues`、`CONFIG_DEFAULTS`、`Config` 接口 |

**2 包删除 `src/shared/defaults.ts`**：`dsh-figma-mcp`。删除前核对 `grep -rn "from '.*defaults\.ts'" packages/<pkg>` 的引用点（src 与 tests 两侧）；文件头与 `@module` 注释里提到 `defaults.ts` 的旧落点描述同批改写，不得留指向已删文件的说明。

**9 包 `src/index.ts`**：`export { Config } from './shared/config.ts'` → `'./behaviors/config.ts'`；保持单行原样形态。

**9 包 client 引用**（仅 3 包有此面）：`shared/defaults.ts` → `shared/config.ts`，符号不变。`dsh-session-notification` 的三处 `import type { Config, … } from '../shared/config.ts'` 不变。

**测试**：9 包 `tests/shared/config.spec.ts` → `tests/behaviors/config.spec.ts`（`git mv`），值导入改指 `src/behaviors/config.ts`，值面断言改指 `src/shared/config.ts`。

**判定器**：`scripts/check-repo.mjs` 的 `checkConfig()` 新增五条判定（见 Components）。

**文档**：`docs/standards/1-host-配置与设置.md`（`R-1-HS-CFG-1` 全条与文件头判定方式口径）、`docs/standards/2-common-插件包骨架.md`（`R-2-CM-PKG-1` 条款与判定方式）、`docs/门禁规范.md` §1、`docs/todo/20261026-规范落地差距.md`、`.kiro/specs/20261101-spec-src-faces/{requirements,tasks}.md`。

**验收证据（C0）**：`logs/spec-config-face-split-verify.log` —— 全量验收命令的完整输出落盘处（`.log` 后缀由既有 `.gitignore` 覆盖，不入库）；命令本身只回 `RC` 与尾部 ≤30 行。


## System Flows

### 判定链（迁移后）

```mermaid
sequenceDiagram
  participant Dev as 维护者
  participant Repo as pnpm check:repo
  participant Build as tsdown（client）
  participant Host as 宿主 loader

  Dev->>Repo: 提交前跑全量门禁
  Repo->>Repo: imports 段：client 是否 import behaviors/**？
  Repo-->>Dev: TYPE-6（浏览器侧面不得 import Node 侧面）
  Repo->>Repo: config 段：z.object( 是否只在 behaviors/config.ts？
  Repo-->>Dev: R-1-HS-CFG-1（落点/内联/导出形态）
  Repo->>Repo: config 段：shared/config.ts 是否含 schemastery？
  Repo-->>Dev: R-1-HS-CFG-1（共用面纯度）
  Dev->>Build: pnpm build
  Build->>Build: purityPlugin：表外 @deepseek-ai/* 值导入？
  Build-->>Dev: 通过（值面已无 schemastery）
  Host->>Host: resolveConfig(fiber.runtime, 模块根)
  Host-->>Dev: 读到 Config schema（来自 behaviors/config.ts 的再导出）
```

流程决策：

- 判据前移是本次设计的核心收益：`shared/` 引用在任何扫描里都合法，只有打包时才发现；`behaviors/` 引用在静态段就红。
- 判定器只判形态、不判「应该改成什么」；报错文案给出目标路径。
- 构建期纯度门保持原样，作为第二道保险。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | schema 落 `behaviors/config.ts` | C2、C4 | 文件落点判定 | config 段 |
| 1.2 | `defaultConfig` 与进程侧助手同处 | C2 | 文件内容 | — |
| 1.3 | 嵌套 schema 随迁 | C2 | 文件内容 | — |
| 1.4 | `z.object(` 只在 behaviors | C4 | 落点判定 | config 段 |
| 1.5 | shared 零 schemastery | C1、C4 | 纯度判定 | config 段 |
| 2.1 | 值面留 shared | C1 | 值面清单 | — |
| 2.2 | shared 导出面只含类型/常量/纯函数 | C1、C4 | 纯度判定 | config 段 |
| 2.3 | client 值引用只指向 shared | C1、C3 | 导入方向 | imports 段 |
| 2.4 | client 零 schemastery | C1 | grep 验收 | — |
| 2.5 | client 零 behaviors/config 引用 | C4 | TYPE-6 | imports 段 |
| 3.1 | 包根原样再导出 | C3、C4 | 导出形态判定 | config 段 |
| 3.2 | 单一 schema 定义点 | C2、C4 | 落点判定 | config 段 |
| 3.3 | index 内联即违规 | C4 | 内联判定 | config 段 |
| 3.4 | 键集/默认值/volatile 不变 | C1、C2 | 运行期断言 | tests |
| 3.5 | 行为与 exports 面不变 | C3 | 构建与运行期 | build/test |
| 4.1 | defaults.ts 并入 | C1 | 文件合并 | — |
| 4.2 | 无 `export * from './defaults.ts'` | C1、C4 | 转出残留判定 | config 段 |
| 4.3 | 引用改指 config.ts | C1、C3 | 导入方向 | — |
| 4.4 | 全仓无 shared/defaults.ts | C1 | 文件存在性 | — |
| 5.1 | 落 shared 报落点违规 | C4 | 负例 1 | config 段 |
| 5.2 | index 内联报内联违规 | C4 | 负例 2 | config 段 |
| 5.3 | 合规包零命中 | C4 | 期望零命中 | config 段 |
| 5.4 | 别名/包装再导出报违规 | C4 | 导出形态判定 | config 段 |
| 5.5 | CFG-1 零命中且 RT 读数不变 | C4 | 全段读数 | config 段 |
| 5.6 | 转出残留报违规 | C4 | 转出残留判定 | config 段 |
| 6.1 | `R-1-HS-CFG-1` 改写 | C5 | 文档 | — |
| 6.2 | `R-2-CM-PKG-1` 改写 | C5 | 文档 | — |
| 6.3 | 判定方式指向 check-repo config 段 | C5 | 文档 | — |
| 6.4 | 门禁规范 CFG 行落地 | C5 | 文档 | — |
| 6.5 | 实测依据回填 | C5 | 文档 + 负例 | config 段 |
| 6.6 | todo 条目追加反转结论 | C5 | 文档 | — |
| 7.1 | 需求 12 落点反转 | C5 | 文档 | — |
| 7.2 | 任务 3.1 可观察条件反转 | C5 | 文档 | — |
| 7.3 | 任务 6.8 改判方向变更 | C5 | 文档 | — |
| 7.4 | 三处无新旧两说 | C5 | 文档 | — |
| 8.1 | 十包 test/typecheck 绿 | C0 | 验收证据 | check:all |
| 8.2 | 9 包 build 绿 | C0 | 验收证据 | check:all |
| 8.3 | 九项门禁全绿 | C0 | 验收证据 | check:all |
| 8.4 | 一次全量证据落盘 | C0 | 证据文件 | — |
| 8.5 | 命令形态 ≤40 行带退出码 | C0 | 命令形态 | — |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| C0 验收执行 | 工程 | 一次全量取证与落盘 | 8.1–8.5 | `pnpm check:all` | 证据文件 |
| C1 值面文件 | `shared/` | 浏览器安全的配置值面 | 1.5, 2.1–2.5, 4.1–4.4 | `@deepseek-ai/cordis`（type） | 导出面 |
| C2 schema 文件 | `behaviors/` | 进程侧 schema 与默认值 | 1.1–1.4, 3.2, 3.4 | `@deepseek-ai/schemastery` | 导出面 |
| C3 包根再导出 | `src/index.ts` | loader 读模块根 `Config` | 2.3, 3.1, 3.5 | C2 | 导出形态 |
| C4 `config` 段判定 | `scripts/` | 落点/纯度/转出残留/导出形态/内联判定 | 1.4, 1.5, 2.2, 3.3, 4.2, 5.1–5.6 | `add()`、`srcFiles()` | 段输出 |
| C5 条款与记录 | `docs/`、`.kiro/` | 判据反向与记录一致 | 6.1–6.6, 7.1–7.4 | — | 条款正文 |

### C1 · `src/shared/config.ts`（值面）

| 字段 | 细节 |
| --- | --- |
| Intent | 承载所有浏览器可安全引用的配置面内容 |
| Requirements | 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 4.1–4.4 |

**Responsibilities & Constraints**

- 只导出：配置值面接口（`Config` 或 `ConfigValues`）、默认值常量（`CONFIG_DEFAULTS`）、无 IO 纯函数（`resolveBool`、`readConfigValues`、`readProviderRow`）、标识与协议常量（`ENTRY_ID` / `PLUGIN_SHORT` / `PACKAGE_NAME` / `BRIDGE_*` / `DEFAULT_*`）。
- 不出现 `@deepseek-ai/schemastery` 的任何导入（值或类型），不出现 `z.object(`。
- 不出现 `export * from './defaults.ts'`。

**Dependencies**：入向 `@deepseek-ai/cordis`（`Volatile`，仅 type）；出向无。

**Contracts**：State [ ] / API [ ] / 值面导出 [x]。

##### 导出契约

- 前置条件：无。
- 后置条件：`Config` 值面接口可用作 host 与 client 的共同类型；值常量在两侧取值一致。
- 不变量：`CONFIG_DEFAULTS` 是默认值唯一真源，schema 的 `.default(...)` 引用它（`R-1-HS-CFG-5`）。

**Implementation Notes**

- `dsh-cost-panel` 的 `readConfigValues()` / `readProviderRow()` 留在值面：它们是纯读值函数（逐个 `.get()`），不依赖 schemastery。
- `dsh-session-notification` 的 `Config` 是普通值面，留 `shared/`；判定不按接口名判。

### C2 · `src/behaviors/config.ts`（schema 面）

| 字段 | 细节 |
| --- | --- |
| Intent | 承载 `Config` schema、`defaultConfig` 与一切 schemastery 依赖 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 3.2, 3.4 |

**Responsibilities & Constraints**

- 导出 `Config` schema（`export const Config = z.object({...})`）、`defaultConfig`、嵌套 schema（`progressSchema` / `quotaSchema` / `customCommandSchema` / 位置 schema）与只服务 schema 的助手（`defaultRow()`、`providerRow()`）。
- 通过 `import { CONFIG_DEFAULTS, … } from '../shared/config.ts'` 引用值面，不复制默认值。
- 不得被 `src/client/**` 以任何形式引用（含 `import type`）。

**Dependencies**：入向 `@deepseek-ai/schemastery`（值）、`../shared/config.ts`（值面）、`@deepseek-ai/cordis`（`Volatile`，type）；出向无。

**Contracts**：State [ ] / API [ ] / schema 导出 [x]。

- 前置条件：值面常量已存在于 `shared/config.ts`。
- 后置条件：loader 经包根读到的 `Config` 是同一 schema 实例。
- 不变量：`src/**` 下 `z.object(` 只在此文件出现。

**Implementation Notes**

- 键顺序、`.default(...)` 引用对象、`.volatile()` 标记逐项保持迁移前一致（`tests/behaviors/config.spec.ts` 会按 `meta.default` 与运行期取值逐项钉住）。

### C3 · 包根再导出（`src/index.ts`）

| 字段 | 细节 |
| --- | --- |
| Intent | 让 loader 从模块根读到 `Config` schema，形态不因搬迁改变 |
| Requirements | 2.3, 3.1, 3.5 |

**Responsibilities & Constraints**

- 保持原样再导出行：`export { Config } from './behaviors/config.ts'`（值）。
- 不出现别名、包装函数、内联 `z.object(...)`。
- **类型与值的双路径**：`apply(config: Config)` 与其它本地注解需要 `Config` **类型**，此刻应保留 `import type { Config } from './shared/config.ts'`，与上面的**值**再导出行并存（`import type` 引入类型空间的局部名，`export { … } from` 不引入局部绑定，两者不冲突）。不要为取值再写一条 `import { Config } from './behaviors/config.ts'` 与类型同名冲突。


**Contracts**：导出形态 [x]。

- 前置条件：C2 已导出 `Config`。
- 后置条件：`resolveConfig(fiber.runtime, …)` 读到的 schema 与 C2 同一实例。
- 不变量：包对外 `exports` 面不变。

### C4 · `config` 段判定（`scripts/check-repo.mjs`）

| 字段 | 细节 |
| --- | --- |
| Intent | 在提交前拦下「schema 落回 shared」「包根内联 schema」「值面污染 schemastery」「defaults 转出残留」 |
| Requirements | 1.4, 1.5, 2.2, 3.3, 4.2, 5.1–5.6 |

**Responsibilities & Constraints**

- 在既有 `checkConfig()` 内、`RT-3/4/5` 循环之后新增一个「配置面」循环，逐插件包（`pkg.isShared === false`）执行五条判定。
- 只报形态，不报改法；文案给出目标路径。

**判定项**

| 判定 | 扫描面 | 触发条件 | 文案要点 |
| --- | --- | --- | --- |
| 落点 | `srcFiles(pkg)` 中 `.ts`/`.tsx`（`src/index.ts` 除外，由「内联」专属，避免同一行双报） | 含 `z.object(` 且路径 ≠ `src/behaviors/config.ts` | `Config schema 必须落在 src/behaviors/config.ts` |
| 纯度 | `src/shared/**` 下任一 `.ts`，按 `scripts/lib/repo.mjs` 的 `parseImports()` 取导入语句（注释与字符串里的同名词不计） | 任一 `specifier === '@deepseek-ai/schemastery'`（值导入或类型导入） | `src/shared/** 不得依赖 @deepseek-ai/schemastery（值面只放纯值）` |
| 转出残留 | `src/shared/config.ts` | 含 `from './defaults.ts'` | `值面已收拢，不得再向 defaults.ts 转出` |
| 导出形态 | `src/index.ts` | **值导出**不含 `Config`（`export * from …` 或 `export type …` 不算），或 `Config` 值导出带 `as` 别名、或来自非 `./behaviors/config.ts` 的说明符 | `包根必须以原样再导出暴露 Config` |
| 内联 | `src/index.ts` | 含 `z.object(` 或 `@deepseek-ai/schemastery` | `包根不得内联 Config schema` |

五条一律挂 `R-1-HS-CFG-1`。文件不存在时跳过（不报「缺文件」，缺文件由其它段/构建负责）。

导出形态判定的边界：只判 `export { … } from` 语句里的**值**导出行；`export type { Config as ConfigValues } from './shared/types.ts'` 这类纯类型别名不在判定面（`dsh-cost-panel/src/index.ts` 既有此形态，合规），`import type { Config } from './shared/config.ts'` 也不在判定面。


**负例（需求 5.1 / 5.2）**

1. 把某包的 `Config` schema 从 `behaviors/config.ts` 挪回 `shared/config.ts` → 落点判定与纯度判定各报一条。
2. 在 `src/index.ts` 内联 `z.object({ enabled: z.boolean() })` → 内联判定与导出形态判定各报一条。

负例执行后必须撤销，并在条款 `实测依据` 回填命中文案与撤销后零命中。

### C5 · 条款与记录（就地改写）

| 字段 | 细节 |
| --- | --- |
| Intent | 让判据只有一套，历史记录与现状一致 |
| Requirements | 6.1–6.6, 7.1–7.4 |

**改写清单**

| 文件 | 改写点 |
| --- | --- |
| `docs/standards/1-host-配置与设置.md` | 文件头「判定方式口径」改指 `scripts/check-repo.mjs` 的 `config` 段；`R-1-HS-CFG-1` 标题、条款、违规示例（反转为「schema 落 `src/shared/config.ts`」）、判定方式、实测依据全条改写 |
| `docs/standards/2-common-插件包骨架.md` | `R-2-CM-PKG-1` 的 `shared/` 三类改成两类（去掉配置面），判定方式把 `schemastery` 值导入列为 shared 违规 |
| `docs/门禁规范.md` | §1 的 `R-1-HS-CFG-` 行从「待落地」改为已落地，判定段写 `config` |
| `docs/todo/20261026-规范落地差距.md` | 既有裁决条目后追加 2026-11-03 方向反转结论，不删原条目 |
| `.kiro/specs/20261101-spec-src-faces/requirements.md` | 需求 12 落点改 `behaviors/config.ts`；保留「单一 schema 定义点」与「包根原样再导出」 |
| `.kiro/specs/20261101-spec-src-faces/tasks.md` | 任务 3.1 可观察条件改「`z.object(` 只在 `behaviors/config.ts`」；任务 6.8 改判为方向变更、修法指向本 feature |

## Testing Strategy

- **单元（判定器）**：两条负例手动执行 `node scripts/check-repo.mjs config`，确认命中文案；撤销后确认零命中。这是需求 5.1 / 5.2 的直接证据。
- **单包（9 包）**：`tests/behaviors/config.spec.ts` 逐项钉住键集、`meta.default`、`.volatile()` 标记与 `.get()` 取值；值面断言从 `shared/config.ts` 取 `CONFIG_DEFAULTS` / `resolveBool`。
- **跨包（构建）**：9 包 `pnpm -C packages/<pkg> build` 退出码 0——这是「client bundle 无 schemastery 运行期边」的唯一权威证据（`typecheck` 看不见 bundle 纯度）。
- **收口（门禁）**：`pnpm check:all` 九项一次跑完并落盘，命令只回退出码与尾部。

## Migration Strategy

```mermaid
flowchart TD
  A["批 0：判据先行<br/>条款改写 + check-repo config 段五条判定（负例留批 5 实测回填）"] --> B["批 1：结构简单的 4 包<br/>git-worktree / open-in-editor / ui-plus（含 defaults.ts 收拢）"]
  B --> C["批 2：figma-mcp 单独成批（值面最宽，10 个导出收拢）"]
  C --> D["批 3：两个特殊包<br/>cost-panel（嵌套 schema）/ session-notification（值面接口 + sound 转出）"]
  D --> E["批 4：文档与既有 spec 就地改写"]
  E --> F["批 5：两条负例实测回填 + 一次全量验收与证据落盘"]
```

迁移期 `check-repo` 的 `config` 段会因「schema 仍在 shared」而红，属预期中间态；每批结束以 `pnpm -r typecheck` 全绿为断链判据。

**中间态提交口径（裁决）**：批 0–3 允许逐批提交，但每个这样的提交必须在提交说明里写明「`check:repo` 的 `config` 段预期红（配置面迁移中间态）」，且提交前 `pnpm -r typecheck` 必须全绿；`pnpm check:all` 全绿只作为批 5 收口的判据，不要求中间批达到。这样既保留逐批判据，也不让执行者自行猜测门禁口径。

回滚触发条件：某包 `build` 在只改该包时仍红，说明该包 client 还有未识别的值引用点，回到该包单独排查（不得放宽纯度门）。
