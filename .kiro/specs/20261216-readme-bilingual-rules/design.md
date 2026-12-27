# 设计文档

## Overview

**Purpose**：为 `dsh-plugins` 的根 README、8 个插件包 README 与共享库 `dsh-plugin-shared` README 提供中文默认、英文镜像的双语规则、用户优先的目标骨架与成对一致性门禁；规则先落地且不修改任何 README 正文。

**Users**：仓库规则维护者、门禁实现者，以及随后执行 README 迁移的功能/文档面 spec 作者。

**Impact**：在既有 `scripts/check-repo.mjs` 的 `docs` / `coordinates` 段增加条件式 README 检查，在 `root` / `package-json` 段允许 `README.en.md` 白名单，并同步 `docs/standards/**` 与 `docs/门禁规范.md`；存量单语 README 与现有包 `files` 在规则提交时保持通过，`pnpm check:all` 仍为 9 项。

### Goals

- 定义 `README.md`（中文默认、唯一机器解析源）与 `README.en.md`（英文镜像）的双语成对约定；成对时校验顶部互链、标题层级序列、代码块、版本与既有文档检查覆盖。
- 为插件包与共享库分别定义目标 H2 骨架、英文标题映射、定位段与 `docs/limits/<short>.md` 链接位置；根 README 不套包骨架。
- 用 `README.en.md` 是否存在作为唯一模式开关：存量单语 README 保持旧骨架校验，成对后不再回退到旧骨架。
- 在仓库根目录与包 `files` 白名单中允许 `README.en.md`，不扩大其他允许项，使下游双语迁移不会命中 `R-1-CM-RT-11` / `R-1-CM-RT-10`。
- 保持机器解析表单源与当前门禁全绿；条款、索引、门禁登记、判据实现与负例复验同批收口。

### Non-Goals

- 不重写根 README 或任何包 README，不新增/翻译 `README.en.md`，不将内部契约下沉到 `docs/`。
- 不修改 `packages/**` 的源码或 `package.json` 的实际 `files` / `exports` 条目、locale、版本号；仅修订允许 `README.en.md` 的白名单判据。不改 `docs/limits/**` 与 `docs/plans/**`。
- 不迁移 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的解析路径，不改变机器解析表读中文 `README.md` 的事实。
- 不新增 `check:all` 步骤，不涉及任何界面、设计稿或宿主运行期行为。

## Boundary Commitments

### This Spec Owns

- `docs/standards/1-common-注释与文档.md` 中 README 规则的条款正文、判定方式与负例复验：改写 `R-1-CM-DOC-5`，扩展 `R-1-CM-DOC-2` / `R-1-CM-DOC-8` 的判定面说明，新增 `R-1-CM-DOC-10`。
- `docs/standards/1-common-工程基线.md` 中 `R-1-CM-RT-10` / `R-1-CM-RT-11` 的条款正文、判定方式与负例复验：白名单允许 `README.en.md`。
- `docs/standards/README.md` 的 `R-1-CM-DOC-` 区间/描述登记与 `docs/门禁规范.md` 的归属/落地状态登记。
- `scripts/check-repo.mjs` 的 `docs` / `coordinates` 段：README 双语成对、目标骨架、版本、limits 链接与文档引用检查。
- `scripts/check-repo.mjs` 的 `root` / `package-json` 段：仓库根文件与包 `files` 白名单允许 `README.en.md`。
- 上述规则的实际负例注入复验与 `pnpm check:all` 9/9 证据。

### Out of Boundary

- 任何 README 内容迁移、目标骨架落地、英文文件补齐、内部文档创建，以及把 `README.en.md` 写入包 `package.json` 的实际 `files` 条目（由 `20261216-readme-bilingual-refactor` 承担；本 spec 只改白名单判据）。
- 机器解析表落点搬迁、解析算法改动、`R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的数据来源变更。
- `docs/limits/**`、`docs/plans/**`、包级 `package.json` 实际内容（含 `files` 条目）/ locale / 源码 / 版本与发布收口。
- 界面结构、宿主交互与视觉设计；本 spec 的 `ui_design.required = false`。

### Allowed Dependencies

- Node.js 22 的既有仓库脚本能力与 `scripts/lib/repo.mjs` 的 `readText` / `fileExists` / `dirExists` / `join` / `posix` 等现有导入；不新增第三方依赖。
- 既有 `add(clause, file, message, line?)` 与 `report()` 输出契约；既有 `checkDocRefs(path, options)`、`checkCoordinates()`、`DOC_VERSION_BLOCKQUOTE` 与 `R-2-CM-DEP-2` 的版本判定。
- 既有 `root` / `package-json` 段的白名单常量与判据：`ROOT_ALLOWED_FILES`、包 `files` 允许集与既有违规消息形态。
- `docs/规范维护.md` 的条款编号、负例复验与索引登记流程；`docs/门禁规范.md` §1/§2 的归属与输出形态。

### Revalidation Triggers

- 修改 README 文件名、语言切换精确文案、目标骨架 H2 名称或英文标题映射时：必须同步 `R-1-CM-DOC-5` / `R-1-CM-DOC-10`、判据常量与负例复验。
- 新增、作废或重排 `R-1-CM-DOC-*` 条款编号/区间时：必须同步 `docs/standards/README.md` 与 `docs/门禁规范.md`。
- 修改根目录或包 `files` 的 `README.en.md` 允许项，或改动实际 `files` 条目发布策略时：必须同步 `R-1-CM-RT-10` / `R-1-CM-RT-11` 条款、判据与负例复验。
- 后续功能面 spec 完成迁移后：必须验证根 README 与 9 个包 README 全部成对、命中目标骨架且不命中单语兼容分支；并检查根 README 的 `sh` 代码块首行工作目录已符合 `R-1-CM-DOC-8`；根目录出现 `README.en.md` 及包 `files` 出现 `README.en.md` 时 `R-1-CM-RT-11` / `R-1-CM-RT-10` 不得报错。
- 机器解析表落点或解析函数发生变化时：必须重新核对 `R-1-CM-DOC-10` 的「中文 README 为唯一机器解析源」断言及 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的证据。

## Architecture

### Existing Architecture Analysis

- `scripts/check-repo.mjs` 是单文件静态门禁，按段调度；`docs` 段执行模块首部注释、导出 TSDoc、`docs/**` 引用检查与包 `README.md` 的旧骨架/limits 检查；`coordinates` 段检查样式表、包 README 与 `docs/limits/**` 的计划期坐标。
- `checkDocRefs(path, { bare })` 已支持任意相对路径的死链、裸路径与 `sh` 代码块首行工作目录检查；`checkCoordinates()` 的 targets 列表可追加英文 README。
- 根 `README.md` 不在现有 `docs` / `coordinates` 判定面内；包 README 的旧骨架判定由 `README_SECTIONS` 与 `checkDocs()` 完成，只判四节存在与 limits 字符串。
- `readmePackageDirs()` 与 `parseShareRegistry()` 分别只读根 `README.md` 与共享库 `README.md`；`R-2-CM-DEP-2` 在 `deps` 段检查包中文 `README.md` 的版本 blockquote。
- 当前仓库无任何 `README.en.md`，因此「存在英文镜像才触发」的设计可以不改任何 README 而保持 9/9。
- 仓库根文件白名单由 `root` 段的 `ROOT_ALLOWED_FILES` 判定，包 `files` 白名单由 `package-json` 段的允许集判定；两处当前都没有 `README.en.md`，下游迁移新增文件/条目时会被 `R-1-CM-RT-11` / `R-1-CM-RT-10` 拦截。

### Architecture Pattern & Boundary Map

采用「规则文档 + 既有门禁段扩展」；不新建模块或步骤。数据与判定方向固定为：规则条款（规范） → `checkDocs()` / `checkCoordinates()` / `root` / `package-json`（判据） → 既有 `report()`（输出）；无反向依赖。

| 层 | 组件 | 职责 | 需求 |
| --- | --- | --- | --- |
| 规范层 | `README Rule Definitions`（`docs/standards/1-common-注释与文档.md`、`1-common-工程基线.md` 及索引、门禁登记） | 声明双语约定、目标骨架、兼容边界、白名单允许项与判定方式 | 7.1, 7.2, 8.5 |
| 判据层 | `Bilingual README Validator`（`scripts/check-repo.mjs` 的 `docs` 段 helpers 与 `checkDocs()`） | 成对文件、切换、结构/代码/版本、骨架与 limits 链接判定 | 1.1–1.6, 2.1–2.6, 3.1–3.5, 4.1–4.6, 5.1–5.4, 7.3, 7.4 |
| 判据层 | `Document Check Face Extension`（`checkDocRefs` 调用点、`checkCoordinates()`） | 成对文件接入既有死链/裸路径/工作目录/坐标检查 | 2.7, 2.8, 2.9, 7.2 |
| 判据层 | `README File Whitelist Extension`（`scripts/check-repo.mjs` 的 `root` / `package-json` 段白名单条目） | 允许 `README.en.md` 进入根级与包 `files` 白名单，不扩大其他项 | 8.1–8.4 |
| 不变层 | `Existing Machine Parsers`（`readmePackageDirs()`、`parseShareRegistry()`、`checkPackageDocs()`、`checkSharedExports()`） | 保持只解析中文 `README.md` | 6.1–6.5 |
| 输出层 | 既有 `add()` / `report()` | 输出 `<文件>: <条款编号>: <消息>` 与退出码 | 7.3, 7.5, 7.6 |

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node.js（仓内 `.nvmrc` 22.20.0），ESM `.mjs` | 执行 `scripts/check-repo.mjs` | 不新增依赖 |
| 规范文档 | Markdown（`docs/standards/**`、`docs/门禁规范.md`） | 条款正文、索引、归属与负例记录 | 按 `docs/规范维护.md` 修订 |
| 验证命令 | `node scripts/check-repo.mjs`、`node scripts/check-standards.mjs`、`pnpm check:all` | 门禁读数、条款门与聚合验收 | 不增加 `check:all` 步骤 |

## File Structure Plan

### Directory Structure

```text
docs/
├── standards/
│   ├── 1-common-注释与文档.md    # README 条款改写/新增与负例复验
│   ├── 1-common-工程基线.md      # R-1-CM-RT-10 / -11 白名单条款与负例复验
│   └── README.md                 # R-1-CM-DOC- 区间与描述索引
├── 门禁规范.md                   # R-1-CM-DOC- 归属与落地状态
scripts/
└── check-repo.mjs                # docs/coordinates/root/package-json 判据扩展
```

### Modified Files

- `scripts/check-repo.mjs` — 在 docs 段新增 README 双语与骨架常量、纯解析 helpers 与检查入口；修改 `checkDocs()` 的分支/调用编排；扩展 `checkCoordinates()` 的包 README targets；在 `root` / `package-json` 段白名单加入 `README.en.md`；保留机器解析函数与 `checkDeps()` 不改。
- `docs/standards/1-common-注释与文档.md` — 改写 `R-1-CM-DOC-5` 为目标骨架与存量兼容；扩展 `R-1-CM-DOC-2` / `R-1-CM-DOC-8` 判定面文字；新增 `R-1-CM-DOC-10` 及负例复验。
- `docs/standards/1-common-工程基线.md` — 修订 `R-1-CM-RT-10` / `R-1-CM-RT-11` 条款正文、判定方式与负例复验，写明 `README.en.md` 允许项；不改索引区间与门禁归属。
- `docs/standards/README.md` — 更新 `R-1-CM-DOC-` 条款区间与主题描述，登记新条款。
- `docs/门禁规范.md` — 更新 `R-1-CM-DOC-` 行的工具覆盖、落地状态与 `-10` 登记；不新增门禁步骤。

## System Flows

检查入口在 `checkDocs()` 中按「英文镜像是否存在」分流；`checkCoordinates()` 独立覆盖 package README 中英文文件。文档引用检查对包的 `README.md` 始终沿用既有调用，对其英文镜像与成对根 README 追加调用，避免同文件重复报错。

| 对象与条件 | `R-1-CM-DOC-10` 双语检查 | `R-1-CM-DOC-5` 骨架/limits | 既有文档检查 | 结果 |
| --- | --- | --- | --- | --- |
| 插件包/共享库，无 `README.en.md` | 不触发 | 旧四节 + limits 字符串（现存行为） | 中文 `README.md` 的 `checkDocRefs(..., { bare: true })`；坐标段中文文件 | 存量兼容，当前仓库全绿 |
| 根 README，无 `README.en.md` | 不触发 | 不适用 | 不新增调用 | 保持现状 |
| 根 README，有 `README.en.md` 且缺 `README.md` | 报缺少默认中文文件 | 不适用 | 英文文件存在时按其适用检查处理 | 违规 |
| 根 README，成对存在 | 互链、标题层级序列、代码块 | 不适用（自定义 H2 不报骨架违规） | 中英两份死链与 `sh` 首行工作目录检查 | 通过或违规 |
| 插件包/共享库，有 `README.en.md` 且缺 `README.md` | 报缺少默认中文文件 | -- 停止成对骨架判定 | 包英文文件适用引用检查 | 违规 |
| 插件包/共享库，成对存在 | 互链、标题层级、代码块；包另查英文版本与中文一致 | 按插件包/共享库目标骨架校验中英两份，并查 limits 链接 | 中英两份死链/裸路径/`sh` 首行工作目录；坐标段两份 | 不进入旧骨架兼容分支 |

关键决策：

- 兼容分支只由「`README.en.md` 不存在」触发；一旦存在英文镜像，目标骨架与双语判据是唯一路径，不回退到旧四节。
- 根 README 成对时不被要求拥有插件/共享库骨架子节；其自定义二级标题不触发 `R-1-CM-DOC-5`。
- 机器解析表不在上述流程中变化：`R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 继续只从各自的中文 `README.md` 读取。

文件白名单门禁为独立路径，不依赖 README 是否成对：

| 对象与条件 | 判据 | 结果 |
| --- | --- | --- |
| 仓库根存在 `README.en.md` | `R-1-CM-RT-11` 的 `root` 段 | 不报根级白名单违规 |
| 仓库根出现 `README.en.md` 之外未允许的根级文件或一级目录 | `R-1-CM-RT-11` 的 `root` 段 | 按现行消息报错 |
| 包 `package.json` 的 `files` 含 `README.en.md` | `R-1-CM-RT-10` 的 `package-json` 段 | 不报不允许条目 |
| 包 `files` 含 `README.en.md` 之外未允许条目 | `R-1-CM-RT-10` 的 `package-json` 段 | 按现行消息报错 |

- 白名单只追加 `README.en.md` 允许项，不改变根目录其他白名单、包 `files` 其他允许项、错误消息或 `check:all` 步骤；不检查 README 内容或文件存在性。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1, 1.2, 1.3, 1.4, 1.5, 1.6 | 双语成对、缺默认文件、顶部精确互链、存量不误报 | Bilingual README Validator | `checkReadmePair()`、`switchLinePresent()` | System Flows 第 1–5 行 |
| 2.1, 2.2, 2.3, 2.4, 2.5, 2.6 | 标题层级序列、围栏代码块、包版本 blockquote 与错误归属 | Bilingual README Validator；既有 `R-2-CM-DEP-2` | `headingsEqual()`、`fencesEqual()`、`englishVersionMatches()` | System Flows 第 5–6 行 |
| 2.7, 2.8, 2.9 | 根 README 与包 README 成对时的既有文档检查覆盖及实际文件归属 | Document Check Face Extension | `checkDocRefs()` 调用点、`checkCoordinates()` targets | System Flows 第 4–6 行 |
| 3.1, 3.2, 3.3, 3.4, 3.5 | 插件包目标骨架、英文标题映射、定位段、limits 链接与违规报告 | Bilingual README Validator；README Rule Definitions | `checkPluginSkeleton()`、`limitsLinkInSection()` | System Flows 第 6 行 |
| 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | 共享库骨架、英文标题映射、limits 链接与根 README 不受包骨架约束 | Bilingual README Validator；README Rule Definitions | `checkSharedSkeleton()`、`limitsLinkInSection()` | System Flows 第 3–6 行 |
| 5.1, 5.2, 5.3, 5.4 | 单语存量兼容、成对后禁止回退、无静态豁免列表、下游迁移验收 | Bilingual README Validator；Revalidation Triggers | `checkDocs()` 的 `README.en.md` 存在性分支 | System Flows 第 1、2、6 行 |
| 6.1, 6.2, 6.3, 6.4, 6.5 | 机器解析表仅中文 README 为源，英文变化不影响判定，中文源违规继续报 | Existing Machine Parsers（保持不变） | `readmePackageDirs()`、`parseShareRegistry()` | 不计入 System Flows；由解析函数现状与验证用例保证 |
| 7.1, 7.2, 7.3, 7.4, 7.5, 7.6 | 条款/索引/归属同批、输出形态、负例复验、9/9 稳定与改动边界 | README Rule Definitions；既有 `report()`；验证流程 | 条款登记、`report()`、负例注入矩阵 | Error Handling；Testing Strategy |
| 8.1, 8.2, 8.3, 8.4, 8.5 | README 英文镜像进入根目录与包 `files` 白名单，其他条目仍受约束 | README File Whitelist Extension；README Rule Definitions | `ROOT_ALLOWED_FILES` / `files` 允许集、`R-1-CM-RT-10` / `R-1-CM-RT-11` 条款 | 文件白名单流 |

## Components and Interfaces

### Rule Documents

#### README Rule Definitions

| 字段 | 细节 |
| --- | --- |
| Intent | 在规范中声明双语约定、目标骨架、兼容边界与判定方式 |
| Requirements | 7.1, 7.2, 5.3, 5.4, 8.5 |
| Owner / Reviewers | 规则维护者 |

**Responsibilities & Constraints**

- 改写 `R-1-CM-DOC-5`：标题明确为包 README 骨架；写清插件包与共享库两种目标 H2 顺序、必备/可省略节、英文标题映射、首个二级标题前的一级标题与定位段，以及成对时 `## 已知限制` / `## Known limitations` 内链接 `docs/limits/<short>.md`；写清无 `README.en.md` 时沿用旧四节（`安装` / `开发` / `功能` / `其他`）与 limits 字符串，兼容仅作存量过渡，成对后不得回退；根 README 不套包骨架。
- 新增 `R-1-CM-DOC-10`：写明 `README.md` 中文默认与唯一机器解析源、`README.en.md` 英文镜像、顶部切换精确文本与位置（首个二级标题之前）、标题层级序列与顺序一致、围栏代码块语言标记与内容一致（仅忽略行尾换行符差异）、包版本 blockquote（中文沿用现有格式，英文 `> Current version: **vX**`，英文存在、格式正确且与中文版本号一致）、根与包成对文件的文档检查覆盖、无英文镜像时存量兼容不触发双语检查。
- 改写 `R-1-CM-DOC-2` 与 `R-1-CM-DOC-8` 的判定方式：包 README 成对时坐标判定面包含 `README.en.md`；包 README 成对时引用/裸路径/工作目录判定面包含 `README.en.md`，根 README 成对时包含 `README.md` 与 `README.en.md` 的死链与 `sh` 首行工作目录检查。
- 每条新增或改写条款附实际执行过的负例复验记录；判定方式首句标明机械判定。
- `docs/standards/README.md` 的 `R-1-CM-DOC-` 索引行登记到 `R-1-CM-DOC-10` 并补充双语约定描述；`docs/门禁规范.md` 的 `R-1-CM-DOC-` 归属行登记新条款与判定段，`check:all` 仍为 9 项。
- 同步 `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-10`、`R-1-CM-RT-11` 条款正文、判定方式与负例复验，写明 `README.en.md` 作为根级允许文件与包 `files` 允许条目；不改任何包实际 `package.json`，不改 `R-1-CM-RT-` 索引区间或门禁归属。

**Dependencies**

- 入向：`docs/规范维护.md` §2 条款维护流程、`scripts/check-repo.mjs` 实际判据（P0）。
- 出向：`scripts/check-repo.mjs` 实现按本条款文本与判定方式落地（P0）。

**Contracts**：Service [x]（规则定义，非可执行 API） / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

规则契约以 Markdown 条款为真源；判据实现必须与以下行为等价：

```typescript
type ReadmeKind = 'plugin' | 'shared' | 'root'

interface TargetSkeleton {
  kind: Exclude<ReadmeKind, 'root'>
  zhHeadings: readonly string[]
  enHeadings: readonly string[]
  zhRequired: readonly string[]
  enRequired: readonly string[]
}
```

- 插件包中文/英文骨架顺序：`安装 → 功能 → 配置 → 已知限制 → 开发 → 其他` / `Installation → Features → Configuration → Known limitations → Development → Other`；必备 `安装 / 功能 / 已知限制 / 开发`，可选 `配置 / 其他`。
- 共享库中文/英文骨架顺序：`安装 → 功能 → 消费方式 → 设计约束 → 已知限制 → 开发 → 其他` / `Installation → Features → Usage → Design constraints → Known limitations → Development → Other`；`其他` 可选，其余必备。
- 前置条件：规范条款与索引、门禁归属同批提交；后置条件：`node scripts/check-standards.mjs` 与 `node scripts/check-repo.mjs docs` 对规则文档有效。

### Gate Implementation

#### Bilingual README Validator

| 字段 | 细节 |
| --- | --- |
| Intent | 识别成对 README、校验双语一致性/目标骨架/版本/limits 链接，并按既有报告契约输出违规 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 7.3, 7.4 |
| Owner / Reviewers | 门禁维护者 |

**Responsibilities & Constraints**

- 在 `scripts/check-repo.mjs` 的 docs 段维护骨架/双语常量与纯解析 helpers；所有读写仍经既有 `readText` / `fileExists` / `path` helpers。
- 仅当对应 `README.en.md` 存在时进入成对检查；缺失 `README.md` 时只报 `R-1-CM-DOC-10` 的缺少默认中文文件条目，不继续做需要两份文本的比较。
- 模式判定与输入：根路径为 `README.md` / `README.en.md`；包路径为 `packages/<dir>/README.md` / `packages/<dir>/README.en.md`，kind 由 `pkg.isShared ? 'shared' : 'plugin'` 决定。
- 定位段判定：仅插件包与共享库成对时执行；在首个二级标题前的前言区移除一级标题、语言切换行与空白行后，至少保留一行非空正文，否则报 `R-1-CM-DOC-5` 目标骨架违规。根 README 不做定位段与骨架判定。
- Fenced 代码块解析与标题解析必须忽略代码围栏内部的 `#` 行；比较标题时只比较 1–6 级深度序列（不比较标题文字语言）；比较代码块时比较数量、info string 与正文，输入先统一 `CRLF` 为 `LF`，其余空白不归一。
- 限制链接校验：从对应 README 的 `已知限制` / `Known limitations` 二级节正文中解析 Markdown 相对链接，`posix.normalize(posix.dirname(readmeRel), target)` 必须等于 `docs/limits/<short>.md`；不得只做全文字符串包含。
- 版本校验分工：中文 README 与 `package.json` 的版本关系继续由 `R-2-CM-DEP-2` 判；成对时本组件只解析英文 `> Current version: **vX**`，缺失、格式不符或与中文 README 解析出的版本号不一致时报 `R-1-CM-DOC-10`。中文版本缺失时由既有 `R-2-CM-DEP-2` 报错，本组件不重复报。
- 违规归属：双语成对约定及版本、切换行、标题/代码块不一致报 `R-1-CM-DOC-10`；目标骨架、定位段、英文标题及 limits 链接问题报 `R-1-CM-DOC-5`；单个文件的行号指向实际违规标题/版本/切换行（无法定位时省略行号）。

**Dependencies**

- 入向：`listPackages()` 元数据（`dir`、`short`、`isShared`、`pkg.version`）、`readText()`、`fileExists()`（P0）。
- 入向：既有 `DOC_VERSION_BLOCKQUOTE`（中文版本）、`add()`（P0）。
- 出向：`checkDocs()` 调用本组件；测试通过 `node scripts/check-repo.mjs docs` 读取 `report()` 输出（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
type ReadmeKind = 'plugin' | 'shared' | 'root'

interface ReadmeHeading {
  depth: 1 | 2 | 3 | 4 | 5 | 6
  title: string
  line: number
}

interface CodeFence {
  lang: string
  body: string
}

interface ReadmePairContext {
  kind: ReadmeKind
  dir: string
  zhPath: string
  enPath: string
  short?: string
  version?: string
}

interface ReadmePairChecks {
  checkBilingualReadme(context: ReadmePairContext): void
}
```

- 前置条件：`enPath` 对应文件存在；`zhPath` 缺失时调用方仍调用以产出缺少默认文件条目，但函数不得抛出异常。
- 后置条件：所有违规经 `add(...)` 进入既有 entries；无违规不产生任何输出；不写文件、不启动子进程、不修改全局解析缓存。
- 不变量：存量无 `README.en.md` 的包不调用本组件；根 README 不进入骨架检查；`R-1-CM-DOC-10` 与 `R-1-CM-DOC-5` 各错误仅归属一个条款。

##### Batch / Job Contract

- 触发方式：`node scripts/check-repo.mjs` 的 `docs` 段（由 `checkDocs()` 对根与 packages 循环调用）；无独立命令或后台任务。
- 输出：每条违规 `{ clause: 'R-1-CM-DOC-10' | 'R-1-CM-DOC-5', file: zhPath | enPath, line?, message }`，最终由 `report()` 输出并决定退出码。

**Implementation Notes**

- 集成：新增 helpers 与入口全部留在 `scripts/check-repo.mjs` 的文档检查区；不新增文件、不新增导出。
- 校验：解析器需容忍 CRLF；必须跳过围栏代码块内的标题行；必需节与可选/额外节、顺序、重复节分别检查并给出可定位消息。
- 风险：根 README 当前存在不合规的 `sh` 首行文案；在无 `README.en.md` 时不会被新检查触发，功能面迁移根 README 时需同步修正。

#### Document Check Face Extension

| 字段 | 细节 |
| --- | --- |
| Intent | 让成对英文 README 与成对根 README 接入既有文档引用检查和坐标检查，同时不重复报告同一文件 |
| Requirements | 2.7, 2.8, 2.9, 7.2 |
| Owner / Reviewers | 门禁维护者 |

**Responsibilities & Constraints**

- 保持 `checkDocRefs(path, { bare })` 实现不变；只调整调用面：
  - 包 `README.md` 继续按 `checkDocRefs(..., { bare: true })` 检查（无论是否有英文镜像）；
  - 包 `README.en.md` 存在时追加 `checkDocRefs(enPath, { bare: true })`；
  - 根 README 成对（`README.en.md` 存在且 `README.md` 存在）时，对两份文件调用 `checkDocRefs(..., { bare: false })`；根 README 不成对时不新增调用。
- `checkCoordinates()` 的 targets 追加每个包的 `README.en.md`（不存在时由函数既有的 `fileExists` 跳过），不改其余 targets；根 README 不进入坐标判定面。
- 既有 `checkDeps()` 与 `R-2-CM-DEP-2` 不改；中文版本的缺失/错值继续由 `deps` 段报出。

**Dependencies**

- 入向：`fileExists` / `readText` / `join`、既有 `checkDocRefs` 与 `checkCoordinates` 可见性（P0）。
- 出向：`report()` 既有输出格式（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface DocRefOptions {
  bare: boolean
}

interface DocCheckFace {
  checkPairedRootReadme(zhExists: boolean, enExists: boolean): void
  checkPackageReadme(enPath: string, enExists: boolean): void
}
```

- 前置条件：包中文 README 已存在时仍由既有分支调用；新增英文调用以 `fileExists(enPath)` 为门。
- 后置条件：违规文件字段始终为实际命中的相对路径（`README.en.md` 或 `packages/<dir>/README.en.md`）；同一文件不因扩展调用被同一条款重复检查。
- 不变量：根 README 的 `R-1-CM-DOC-8` 只覆盖死链与 `sh` 首行工作目录，不对根 README 施加裸路径判据。

**Implementation Notes**

- 集成：`checkDocs()` 在包循环内先判定 `enExists`，再分支调用旧/新骨架与文档引用检查；`checkCoordinates()` 直接追加 en 路径到 targets 数组。
- 验证：注入根/包英文 README 的坏链接、缺 `# 仓库根` 的 `sh` 块、英文 README 计划期坐标，确认错误文件路径为英文文件。

#### README File Whitelist Extension

| 字段 | 细节 |
| --- | --- |
| Intent | 让根目录与包 `files` 白名单接受 `README.en.md`，同时保留其他全部白名单约束 |
| Requirements | 8.1, 8.2, 8.3, 8.4, 8.5 |
| Owner / Reviewers | 门禁维护者 |

**Responsibilities & Constraints**

- 在 `scripts/check-repo.mjs` 的 `root` 段 `ROOT_ALLOWED_FILES` 加入 `README.en.md`；在 `package-json` 段的 `files` 允许集加入 `README.en.md`。
- 不改 `ROOT_ALLOWED_DIRS`、包 `files` 其他允许项与既有报错消息；白名单只决定文件布局条目是否允许，不校验 README 内容、双语成对或文件是否存在。
- 同步项归属规则文档：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-10` / `R-1-CM-RT-11` 由 README Rule Definitions 修订，本组件负责判据实现与注入验证；不改任何包 `package.json` 的实际 `files` 条目。

**Dependencies**

- 入向：`listTrackableFiles()`、`checkRoot()` 与 `package-json` 段现有白名单判定（P0）。
- 出向：既有 `add()` / `report()` 输出（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface ReadmeWhitelistExtension {
  rootAllowedFilesAdd: 'README.en.md'
  packageFilesAllowedAdd: 'README.en.md'
}

interface WhitelistPredicate {
  isRootEntryAllowed(entry: string): boolean
  isPackageFilesEntryAllowed(entry: string): boolean
}
```

- 前置条件：根目录判定面与包 `files` 判定面沿用既有函数输入；`README.en.md` 不要求先存在。
- 后置条件：`README.en.md` 在两个判定均通过；其他不在现行允许集合的条目仍按既有 `R-1-CM-RT-11` / `R-1-CM-RT-10` 消息报出。
- 不变量：白名单只新增 `README.en.md` 一项；不改 `ROOT_ALLOWED_DIRS`、其他允许项或 `check:all` 步骤数；不写入任何文件。

**Implementation Notes**

- 集成：直接扩展现有白名单集合常量，不新增文件、导出或 CLI 段。
- 验证：临时创建根 `README.en.md` 与临时修改单个包 `package.json` 的 `files` 加入 `README.en.md`，运行 `node scripts/check-repo.mjs root package-json` 应零条目；再注入未允许条目验证原报错仍存在；每次注入后还原，不提交任何实际文件改动。
- 风险：白名单放行不等于 README 成对；根/包缺少中文 `README.md` 或英文内容不合规由 `R-1-CM-DOC-10` / `R-1-CM-DOC-5` 负责。

#### Existing Machine Parsers (Unchanged)

| 字段 | 细节 |
| --- | --- |
| Intent | 明确并守护中文 `README.md` 为机器解析表唯一真源，避免本次规则改变解析面 |
| Requirements | 6.1, 6.2, 6.3, 6.4, 6.5 |
| Owner / Reviewers | 门禁维护者 |

**Responsibilities & Constraints**

- 不修改 `readmePackageDirs()`、`parseShareRegistry()`、`checkPackageDocs()`、`checkSharedExports()` 与 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的源路径。
- 新增的 `R-1-CM-DOC-10` 条款写明中文 `README.md` 是唯一机器解析源；英文镜像存在或变化不改变两条 `R-2` 判据的输入。

**Dependencies**

- 入向：根 `README.md` 与 `packages/dsh-plugin-shared/README.md`（P0）。
- 出向：`packages` / `shared` 段的既有报告与退出码（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface CanonicalReadmeSources {
  packageList: 'README.md'
  shareRegistry: 'packages/dsh-plugin-shared/README.md'
}

interface MachineTableInvariant {
  canParseEnglishMirror: false
  sourceFiles: readonly ['README.md', 'packages/dsh-plugin-shared/README.md']
}
```

- 前置条件：原解析函数保持不变。
- 后置条件：仅改动英文 `README.en.md` 的包清单表或导出使用方表时，`packages` / `shared` 段输出不变；中文源表缺失、形态错误或与实际集合不一致时，既有 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 仍报错。

**Implementation Notes**

- 验证：临时在英文镜像写入错误包行/导出条目，分别运行 `node scripts/check-repo.mjs packages` 与 `node scripts/check-repo.mjs shared` 对比基线；再临时破坏中文表确认原错误保留；每次验证后恢复。

## Error Handling

### Error Strategy

所有规则违规继续走既有 `add(clause, file, message, line?)` 与 `report()`：有违规时逐行输出并退出码 1，全部通过退出码 0。新增检查只在 `scripts/check-repo.mjs` 的既有段（`docs`、`coordinates`、`root`、`package-json`）与 `check:repo` 聚合执行中发生，不引入运行时异常；缺失或不可读文件按既有 `fileExists` 门控跳过或报缺少文件。

### Error Categories and Responses

| 场景 | 条款 | 报告文件 | 消息要求 |
| --- | --- | --- | --- |
| 存在英文镜像但缺中文默认 | `R-1-CM-DOC-10` | 英文文件路径 | `README.en.md 存在但缺少默认中文 README.md` |
| 切换行缺失/目标错误/方向写反 | `R-1-CM-DOC-10` | 对应文件路径 | 指出缺少切换行及期望精确文本 |
| 标题层级序列不一致 | `R-1-CM-DOC-10` | `README.en.md` 路径 | `README.en.md 的标题层级序列与 README.md 不一致` |
| 围栏代码块不一致 | `R-1-CM-DOC-10` | `README.en.md` 路径 | `README.en.md 的围栏代码块与 README.md 不一致` |
| 英文版本 blockquote 缺失/格式错误或与中文不一致 | `R-1-CM-DOC-10` | `README.en.md` 路径 | 分别指出缺失/格式期望（`> Current version: **vX**`）或跨文件版本不一致 |
| 中文版本缺失或与 `package.json` 不一致 | `R-2-CM-DEP-2`（不改） | 包 `README.md` 路径 | 保持现行两条版本消息 |
| 目标骨架缺定位段、缺必备节、出现额外节、顺序错误、已知限制节缺 limits 链接 | `R-1-CM-DOC-5` | 实际违规文件与行号（可定位时） | 指明文件、节名/顺序或期望 limits 目标 `docs/limits/<short>.md` |
| 成对英文/根文件死链、裸路径、`sh` 首行工作目录 | `R-1-CM-DOC-8` | 实际违规文件与行号 | 保持既有三条消息形态 |
| 成对包 `README.en.md` 计划期坐标 | `R-1-CM-DOC-2` | 实际违规文件与行号 | 保持既有 `计划期坐标：...` 形态 |
| 未成对单语 README 的旧四节/limits 违规 | `R-1-CM-DOC-5` | 包 `README.md` | 保持既有缺失节/未链接 limits 消息 |
| 仓库根存在 `README.en.md` | `R-1-CM-RT-11`（放行） | — | 不产生根级白名单条目 |
| 仓库根出现 `README.en.md` 之外未允许的根级文件或一级目录 | `R-1-CM-RT-11`（不改） | 对应根级路径 | 保持现行「仓库根出现白名单之外的条目/目录」消息 |
| 包 `package.json` 的 `files` 含 `README.en.md` | `R-1-CM-RT-10`（放行） | — | 不产生不允许条目 |
| 包 `files` 含 `README.en.md` 之外未允许条目 | `R-1-CM-RT-10`（不改） | 对应 `package.json` 路径 | 保持现行「`files` 出现不允许的条目 <条目>」消息 |

## Testing Strategy

本 spec 不新增测试文件或 `check:all` 步骤；按仓库规则改动惯例，用临时注入负例、恢复后零命中与全量门禁验证。所有注入必须在验证记录里给出临时改动、命中消息与还原结果，不提交注入内容。

### 基线检查

- 修改前与每次注入还原后运行 `node scripts/check-repo.mjs docs coordinates root package-json`：零条目、退出码 0。
- 运行 `node scripts/check-repo.mjs packages shared`：零条目、退出码 0。
- 修改条款与索引后运行 `node scripts/check-standards.mjs` 与 `node scripts/check-repo.mjs`：零条目。
- 收尾运行 `pnpm check:all`：9/9 通过；验收命令输出按仓库格式控制在 40 行以内并带退出码。

### 负例注入矩阵

| 需求覆盖 | 临时注入 | 期望命中 |
| --- | --- | --- |
| 1.2 | 在根或某包只放 `README.en.md`（或临时移走 `README.md` 并恢复） | `R-1-CM-DOC-10` 缺少默认中文 README |
| 1.3, 1.4, 1.5 | 在成对英文/中文 README 顶部改写/删除切换行 | `R-1-CM-DOC-10` 切换行违规并指向对应文件 |
| 2.1, 2.2 | 使英文 README 比中文多/少一个二级标题 | `R-1-CM-DOC-10` 标题层级序列不一致 |
| 2.3, 2.4 | 改动英文 README 某个围栏代码块的语言标记或内容 | `R-1-CM-DOC-10` 代码块不一致 |
| 2.5, 2.6 | 将英文版本 blockquote 改成不同版本或删除；另将中文版本改错验证 `R-2-CM-DEP-2` | `R-1-CM-DOC-10` 版本违规；`R-2-CM-DEP-2` 保持报中文版本 |
| 2.7, 2.8, 2.9 | 在成对根/包英文 README 注入坏链接、缺工作目录的 `sh` 块、英文包计划期坐标 | `R-1-CM-DOC-8` 指向英文文件；`R-1-CM-DOC-2` 指向 `README.en.md` |
| 3.1, 3.2, 3.3, 3.4, 3.5 | 用临时 `README.en.md` 触发某插件包目标骨架检查，分别制造缺必备节、额外二级节、乱序、错误英文标题、已知限制节缺 limits 链接、缺定位段 | `R-1-CM-DOC-5` 指明文件与具体问题 |
| 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | 对共享库临时成对并缺共享库必备节/顺序错误/缺 `plugin-shared` limits 链接；对根 README 临时成对并保留自定义二级节 | 共享库命中 `R-1-CM-DOC-5`；根 README 不因自定义 H2 报 `R-1-CM-DOC-5` |
| 5.1, 5.2, 5.3 | 不添加英文文件时确认旧骨架通过；仅对某包临时添加英文文件时确认进入目标骨架而非旧骨架兼容 | 无英文时零违规；有英文且旧骨架时报 `R-1-CM-DOC-5` |
| 5.4 | 本 spec 不迁移 README；由下游功能面 spec 完成后按 Revalidation Triggers 验证全部成对与旧分支不再命中 | 登记为下游验收项 |
| 6.1, 6.2, 6.3, 6.4, 6.5 | 在临时英文镜像中写入错误包行/导出使用方行；比对 `packages` / `shared` 输出；再破坏中文源验证原违规仍报 | `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 结果不因英文表变化；中文表违规继续报 |
| 7.1, 7.2, 7.3, 7.4, 7.5, 7.6 | 检查条款/索引/门禁行已同步；执行上述负例记录；运行全量门禁；核对改动路径仅规则面 | 条款与索引存在且判据一致；负例记录实际可复现；`check:all` 9/9；仅规则文件改动 |
| 8.1, 8.2 | 临时在仓库根创建 `README.en.md` 再删除；临时在根注入未允许文件或一级目录再删除 | `README.en.md` 时 `R-1-CM-RT-11` 零条目；未允许项按现行消息命中 |
| 8.3, 8.4 | 临时在单个包 `package.json` 的 `files` 加入 `README.en.md` 再还原；再注入未允许条目再还原 | `README.en.md` 时 `R-1-CM-RT-10` 零条目；未允许项按现行消息命中 |
| 8.5 | 检查工程基线两条条款正文/判定方式/负例复验已写入；执行实际注入并核对非 README 文件无改动 | 条款与判据一致；`check:standards` 与 `node scripts/check-repo.mjs root package-json` 通过；实际 `package.json` 已还原 |

### 边界与回归

- 未成对根 README 不新增检查；未成对包保持旧四节与 limits 检查结果不变。
- 成对检查中标题/代码块/文档检查均应在英文文件路径上报出，不把违规错误地记到中文文件。
- 根 `README.en.md` 与包 `files` 的 `README.en.md` 白名单仅放行条目本身；其他白名单文件/目录与条目维持现有错误消息，实际包 `files` 不在本 spec 提交变更。
- 所有临时注入结束必须删除临时 `README.en.md`、恢复被改动中文 README 与临时改动的 `package.json`，基线 `docs coordinates root package-json` / `packages shared` / `check:all` 均回到通过。
