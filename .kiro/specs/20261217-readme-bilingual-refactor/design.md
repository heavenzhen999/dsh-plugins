# 设计文档

## Overview

**Purpose**：把已收口的 README 规则落到实际文档：为仓库根 README、8 个插件包 README 与共享库 `dsh-plugin-shared` README 建立双语成对文件，让 9 份包 README 命中各自目标骨架，并把内部实现与契约细节集中到 `docs/projects/` 的按主题文档，同时让 8 个插件的发布清单允许并包含 `README.en.md`。

**Users**：仓库的中英文读者、文档维护者与发布插件包的人。读者按语言从同一份内容进入；维护者只改一处事实；发布者从 `files` 得到英文 README。

**Impact**：仓库新增 10 份 `README.en.md`（根 1 份 + 9 个包各 1 份），10 份中文 README 重写；9 份包 README 从旧四节兼容分支进入目标骨架分支；根 README 成对后进入 `R-1-CM-DOC-10` 与 `R-1-CM-DOC-8` 的检查；`docs/projects/` 新增 11 篇主题文档；`pnpm check:all` 维持 9/9 与 9 个步骤。

### Goals

- 根 README 与 9 个包 README 全部成对（10 对、20 个文件），顶部互链、标题层级序列、围栏代码块、包级中英文版本一致。
- 8 个插件包与共享库的中英文 README 全部命中各自目标骨架；`docs/limits/<short>.md` 链接收进 `## 已知限制` / `## Known limitations`，不再保留骨架外二级节。
- 内部实现与契约细节集中到 `docs/projects/` 主题文档；README 只保留使用者需要的功能、安装、配置概览、已知限制入口、开发与环境说明，并链接到主题文档。
- 两根机器解析表（根包清单表、共享库导出使用方表）继续只由中文 README 承载，行首形态与集合满足 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4`。
- 8 个插件包 `package.json` 的 `files` 均包含 `README.en.md`；`dsh-plugin-shared` 不新增 `files`；迁移后 `pnpm check:all` 9/9 且门禁步骤数仍为 9。

### Non-Goals

- 不修改业务源码、包内实现、包版本与 `docs/limits/**`、`docs/plans/**`、locale、设计稿/界面。
- 不修改规则面条款（`R-1-CM-DOC-*` 等）与 `scripts/check-repo.mjs` 的判据实现；不增加检查步骤。
- 不迁移包清单表或导出使用方表的解析落点或行首形态；不把根 README 纳入包骨架。
- 不重构 README 之外的文档体系；不新建文档生成器、模板目录或校验工具。

## Boundary Commitments

### This Spec Owns

- 根 `README.md` 与新建根 `README.en.md`（成对、根形态、保留机器解析表与必要的安装/开发/环境说明）。
- 8 个插件包的中英文 README（目标骨架、成对、版本 blockquote、limits 链接）与共享库 `dsh-plugin-shared` 的中英文 README（共享库骨架、导出使用方表保留）。
- `docs/projects/` 新增 11 篇主题文档及其与 README 的双向链接，承载被下沉的内部实现与契约细节。
- 8 个插件包 `package.json` 的 `files` 允许项（只追加 `README.en.md`）与共享库 `files` 保持现状。
- `packages/dsh-open-design-mcp/tests/version.spec.ts` 中针对中文 README 固定行位的断言调整，以适配新目标骨架版式；不改其版本校验目的。
- 本 spec 的验证证据与负例不适用说明（迁移验收）。

### Out of Boundary

- 业务源码、`packages/**` 的其他源码/测试/资源、包版本号、`docs/limits/**`、`docs/plans/**`、locale 元数据。
- 规则面条款、`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`scripts/**` 判据实现与门禁步骤数。
- 迁移根 README 包清单表或共享库导出使用方表的解析路径、行首形态或其判定口径；让根 README 遵守包骨架子节。
- 新增第三个 README 语言、为其他文档（`docs/standards/**`、`docs/limits/**`）补英文镜像、重写 `docs/projects/设计稿.md` 或其他既有计划/规范文档。
- 设计稿、屏级界面、宿主运行期行为。

### Allowed Dependencies

- 规则面已收口的 `R-1-CM-DOC-2`、`R-1-CM-DOC-5`、`R-1-CM-DOC-8`、`R-1-CM-DOC-10`，`R-2-CM-PKG-4`、`R-2-CM-SHARE-4`、`R-2-CM-DEP-2`，`R-1-CM-RT-10` 与 `scripts/check-repo.mjs` 的既有判据和输出契约。
- `docs/规范维护.md` 的 `docs/projects/` 约定（一主题一文件、不写条款、需要判据时指向 `standards/`、不得被条款引用）与 `docs/projects/设计稿.md` 的既有体例（定位 blockquote + 编号二级节）。
- 现有 `scripts/` 命令、`pnpm` 工作区脚本与 Node.js 版本（见 `.nvmrc`）；不新增依赖、不新增脚本。
- 既有 `docs/limits/<short>.md`、`docs/standards/**` 与现有包 README/`package.json` 作为迁移输入。

### Revalidation Triggers

- 规则条款或 `scripts/check-repo.mjs` 的 README 判据、机器解析正则、版本 blockquote 判据发生变化：重新核对 10 对 README、目标骨架、两张解析表与既有测试。
- 修改顶部切换精确文本、标题层级/骨架映射或 `README.en.md` 白名单：重新核对全部成对 README 与 8 个插件包 `files`。
- 新增、改名或删除 `docs/projects/` 主题文档：核对所有 README 中的相对链接无死链，且无同一细节双份。
- 修改 `packages/dsh-open-design-mcp/tests/version.spec.ts` 或任何包版本：重新运行该包测试与全量门禁。
- 负责后续包新增或 README 结构变化的 spec：沿用本设计的根/包成对契约、目标骨架与主题文档映射，并重新执行 `pnpm check:all`。

## Architecture

### Existing Architecture Analysis

- 当前 10 份中文 README：根 `README.md` 136 行，9 份包 README 共 1310 行；全仓无 `README.en.md`。9 份包 README 全部走 `scripts/check-repo.mjs` 的存量单语兼容分支（旧四节、limits 全文包含检查），根 README 不进入成对检查。
- `scripts/check-repo.mjs` 的判据分四层：`docs` 段（成对/骨架/文档引用）、`coordinates` 段（包样式、包 README 中英、`docs/limits/**`）、`packages` / `shared` 段（机器解析表）、`package-json` / `root` 段（白名单）。本 spec 不修改这些判据，只把文档移到满足判据的形态。
- 根 README 的包清单表（L7–17）与共享库的导出使用方表（L49–114）是既有机器解析输入；两张表当前形态正确，重写只能改其周边文字/所在目标节，不能改表头与行首形态。
- `docs/projects/` 目前只有 `设计稿.md`；`docs/规范维护.md:87` 已把它定义为项目级说明（一主题一文件、不写条款、需要判据时指向 `standards/`、不得被条款引用）。这为新增主题文档提供既有体例与职责边界。
- 现有检查与测试中唯一绑定 README 旧版式的是 `packages/dsh-open-design-mcp/tests/version.spec.ts:35–38`：它读中文 README 第 3 行并断言以 `>` 开头且含 `v0.16.0`；新增顶部切换行会改变该行位。根 README 现有两个 `sh` 代码块首行不是精确 `# 仓库根`（块现行 L54 与 L97 的首行），成对后会进入 `R-1-CM-DOC-8` 判定。

### Architecture Pattern & Boundary Map

采用「原地重写现有 README + 在 `docs/projects/` 新建主题文档 + 包清单追加允许项」的轻量文档迁移；不新建代码模块、不新增门禁段或生成器。数据与职责方向固定为：现有原文与规则（输入）→ 每个主题文档/README 写入（文档资产）→ 既有 `scripts/check-repo.mjs` 与 `pnpm check:all`（验证）；无反向依赖或工具生成链。

```mermaid
flowchart TD
  Rules[规则条款与既有判据] --> Gate[check-repo 与 check-all 门禁]
  Source[现有 10 份中文 README] --> Topics[docs projects 主题文档]
  Source --> Pairs[10 对中英文 README]
  Topics --> Pairs
  Pairs --> Gate
  Files[8 个包 files 追加 README.en.md] --> Gate
  Tests[version spec 行位断言调整] --> Gate
  Gate --> Evidence[验证证据]
```

**Architecture Integration**：
- 选定模式：文档原地迁移 + 主题抽取。原因是判据已存在且以文件内容为唯一输入，新增工具会扩大改动面而不改善判定。
- 领域/功能边界：README 对使用者负责，`docs/projects/` 对实现与契约事实负责，`package.json` 对发布清单负责，`tests/version.spec.ts` 对版本 lockstep 的读取适配负责；规则与判据不归本 spec。
- 保留的既有模式：中文 README 是唯一机器解析源、精确顶部切换行、标题深度序列/围栏逐字一致、目标骨架顺序与 limits 链接位置、`docs/projects/` 非条款载体。
- 新组件理由：11 篇主题文档是本 spec 为承载被下沉细节而新建的文档资产；每篇有独立主题与清晰边界，避免堆入既有 `设计稿.md` 或条款文件。
- Steering 符合度：`.kiro/steering/` 仅有 roadmap.md，无独立 product/tech/structure；本设计遵循 `docs/规范维护.md`、`docs/standards/**` 与 `AGENTS.md` 的仓级规范，不引入新产品或技术边界。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 文档 | Markdown（仓内现有规范） | README 与 `docs/projects/` 主题文档 | 手工改写，不引入生成器 |
| 验证 | Node.js `22.20.0`（`.nvmrc`）、现有 `scripts/check-repo.mjs`、`pnpm check:all` | 成对/骨架/文档引用/机器解析/白名单与全量门禁 | 不新增依赖或脚本 |
| 包清单 | 现有包 `package.json`（`files` 字段） | 8 个插件包发布清单追加 `README.en.md` | 只改现有条目，不改依赖与版本 |

## File Structure Plan

### Directory Structure

```text
README.md                                  # 根 README 重写（根形态，保留包清单表与必要的安装/开发/环境说明）
README.en.md                               # 新建根 README 英文镜像（成对）
packages/
├── dsh-cost-panel/README.md               # 重写为目标骨架
├── dsh-cost-panel/README.en.md            # 新建英文镜像
├── dsh-figma-mcp/README.md
├── dsh-figma-mcp/README.en.md
├── dsh-git-worktree/README.md
├── dsh-git-worktree/README.en.md
├── dsh-open-design-mcp/README.md
├── dsh-open-design-mcp/README.en.md
├── dsh-open-in-editor/README.md
├── dsh-open-in-editor/README.en.md
├── dsh-prompt-hub/README.md
├── dsh-prompt-hub/README.en.md
├── dsh-session-notification/README.md
├── dsh-session-notification/README.en.md
├── dsh-ui-plus/README.md
├── dsh-ui-plus/README.en.md
├── dsh-plugin-shared/README.md            # 共享库目标骨架，保留导出使用方清单表
└── dsh-plugin-shared/README.en.md         # 新建英文镜像
docs/projects/
├── 安装与隔离环境.md                      # 新建：根本地安装/隔离环境细节
├── 配置页整包配置槽契约.md                # 新建：跨包配置页整包配置槽契约
├── 内部契约-cost-panel.md                 # 新建：成本面板内部契约
├── 内部契约-figma-mcp.md                  # 新建：Figma MCP 内部契约
├── 内部契约-git-worktree.md               # 新建：工作树内部契约
├── 内部契约-open-design-mcp.md            # 新建：Open Design MCP 内部契约
├── 内部契约-open-in-editor.md             # 新建：打开编辑器内部契约
├── 内部契约-plugin-shared.md              # 新建：共享库内部契约
├── 内部契约-prompt-hub.md                 # 新建：提示词库内部契约
├── 内部契约-session-notification.md       # 新建：会话通知内部契约
└── 内部契约-ui-plus.md                    # 新建：UI Plus 内部契约
packages/dsh-open-design-mcp/tests/version.spec.ts  # 调整 README 版本 blockquote 行位断言
.kiro/specs/20261217-readme-bilingual-refactor/task-back/  # 验证证据落盘（任务收口）
```

### New Files

- `README.en.md` — 根 README 的英文完整镜像，与 `README.md` 标题结构/代码块一致，不要求版本 blockquote。
- `packages/<9 个包目录>/README.en.md` — 9 个包各 1 份英文镜像（目录：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`、`dsh-plugin-shared`）；与中文版顶部互链、标题层级/围栏代码块一致，包级英文版本 blockquote 格式正确且版本号一致。
- `docs/projects/安装与隔离环境.md` — 承载根 README 中 `DSH_HOME`、profile 落点、install/uninstall 脚本交互与输出等内部细节。
- `docs/projects/配置页整包配置槽契约.md` — 承载跨包整包配置槽契约与行开关/配置卡启用分工。
- `docs/projects/内部契约-<9 个短名>.md` — 每个包的内部实现与契约细节主题文档（短名：`cost-panel`、`figma-mcp`、`git-worktree`、`open-design-mcp`、`open-in-editor`、`plugin-shared`、`prompt-hub`、`session-notification`、`ui-plus`），每篇只承载该包的内部事实，不写条款判据。
- `.kiro/specs/20261217-readme-bilingual-refactor/task-back/validate-full.md` — 收尾验证证据（含首行 `RC` 与失败清单、末行退出码）。

### Modified Files

- `README.md` — 重写为根形态：保留 `## 包清单`（表形态不变）与必要的安装/开发/环境说明，新增顶部切换行与指向主题文档的相对链接，修正两个不合规 `sh` 代码块首行，删除已下沉段落并清理重复文本。
- `packages/dsh-cost-panel/README.md` — 重写为目标骨架（安装/功能/配置/已知限制/开发/其他）；把模型工具参数、`/host` 端点与内部契约、源码/测试路径下沉 `内部契约-cost-panel.md`；limits 链接移入 `## 已知限制`。
- `packages/dsh-figma-mcp/README.md` — 同上目标骨架；工具/端点/配置内部细节与源码路径下沉 `内部契约-figma-mcp.md`；`命令面` 保留在功能下或按用户可见信息归位。
- `packages/dsh-git-worktree/README.md` — 同上目标骨架；测试面矩阵、模型工具、`/host` 端点与源码路径下沉 `内部契约-git-worktree.md`；`新增命令` 作为功能下的三级节或用户可见内容归位。
- `packages/dsh-open-design-mcp/README.md` — 同上目标骨架；内部实现/配置/连接测试与源码路径下沉 `内部契约-open-design-mcp.md`；中文第 3 行位置变化由对应测试调整适配。
- `packages/dsh-open-in-editor/README.md` — 同上目标骨架；路由表、配置内部细节与源码路径下沉 `内部契约-open-in-editor.md`。
- `packages/dsh-prompt-hub/README.md` — 同上目标骨架；词库文件路径、host 路由与六面布局等内部说明、源码/测试路径下沉 `内部契约-prompt-hub.md`。
- `packages/dsh-session-notification/README.md` — 同上目标骨架；事件/发声机制内部表、语音端点表、配置内部细节与源码路径下沉 `内部契约-session-notification.md`。
- `packages/dsh-ui-plus/README.md` — 同上目标骨架；选择器表、内部行为细节与源码路径下沉 `内部契约-ui-plus.md`；`会话头徽章` 作为功能下的三级节或用户可见内容归位。
- `packages/dsh-plugin-shared/README.md` — 重写为共享库目标骨架（安装/功能/消费方式/设计约束/已知限制/开发/其他）；导出使用方清单表保留在中文 README 的 `## 消费方式` 下且行首形态不变；能力面表与消费/设计约束保留；源码与测试路径等内部细节下沉 `内部契约-plugin-shared.md`。
- `packages/{dsh-cost-panel,dsh-figma-mcp,dsh-git-worktree,dsh-open-design-mcp,dsh-open-in-editor,dsh-prompt-hub,dsh-session-notification,dsh-ui-plus}/package.json` — 仅 `files` 追加 `README.en.md`，不改其他字段、不新增依赖。
- `packages/dsh-open-design-mcp/tests/version.spec.ts` — 把中文 README 版本 blockquote 的断言从「固定第 3 行」改为在首个二级标题前的头部区段定位版本 blockquote 行，保留 `>` 前缀与 `v0.16.0` 的校验目的；`docs/limits/open-design-mcp.md` 的断言不变。

### Not Modified

- `packages/dsh-plugin-shared/package.json`（无 `files` 字段，本 spec 不新增）。
- `scripts/**`、`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**`、`docs/plans/**`、`docs/projects/设计稿.md`、包源码与其他测试。
- 任何业务行为、版本号、locale 与发布流程。

## System Flows

```mermaid
flowchart TD
  A[规则面已收口的门禁] --> B[重写根 README 并补 README.en.md]
  A --> C[重写共享库 README 并补 README.en.md]
  B --> D[检查根与共享库]
  C --> D
  D --> E{门禁零违规}
  E -- 否 --> F[修正文档或链接]
  F --> D
  E -- 是 --> G[逐包重写并补 README.en.md]
  G --> H[每包同批追加 files 条目并回归]
  H --> I{8 包逐包成对通过}
  I -- 否 --> J[修正该包 README 或内部契约文档]
  J --> H
  I -- 是 --> K[调整 version spec 行位断言]
  K --> L[全量 pnpm check:all 9/9]
  L --> M[落盘验证证据]
```

**关键决策**：
- 根 README 与共享库先做：两张机器解析表所在文件先验收 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4`，避免把解析回归带到后续 8 个包。
- 每个插件包作为一个独立切片：中文重写、英文镜像、内部契约主题文档、limits 链接、`files` 追加同批完成；任何时刻都不留下「中文已新骨架但无英文镜像」的中间态（该中间态会长期走旧四节兼容分支，无法验收目标骨架）。
- 逐包切片之间不共享源码改动，只共享根/共享库/测试的收口结果；执行顺序可按包目录稳定排序，便于重跑与核对。
- 根 README 的 `sh` 首行与主题文档引用在所有包完成后再由全量门禁复核一次。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1, 1.2, 1.3, 1.4, 1.5 | 根 README 成对、精确切换、标题/围栏一致、根不套包骨架、保留安装/开发/环境命令与 `sh` 首行 | README Pair Migration | `ReadmePairContract`（`kind: root`） | 根 README 先落地并回归 |
| 2.1, 2.2, 2.3, 2.4, 2.5, 2.6 | 8 个插件包双语成对、中文与英文目标骨架、定位段、limits 链接、版本 blockquote | README Pair Migration | `ReadmePairContract`（`kind: plugin`） | 逐插件包切片 |
| 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7 | 共享库双语成对、共享库目标骨架、定位段、limits 链接、版本、导出使用方表保留 | README Pair Migration；Machine Parse Table Preservation | `ReadmePairContract`（`kind: shared`）、`SharedExportTableContract` | 共享库先落地并回归 |
| 4.1, 4.2, 4.3, 4.4, 4.5, 4.6 | 细节仅出现在 `docs/projects/` 主题文档、README 只留使用说明与链接、唯一真源、每篇主题单一且非条款载体、可达链接、配置页契约与既有结论一致 | Topic Docs Extraction | `ContentDestinationMap`、`TopicDocContract` | 与各 README 重写同批执行 |
| 5.1, 5.2, 5.3, 5.4 | 根包清单表与共享库导出使用方表留存、行首形态不变、只由中文 README 解析、英文变化不影响判定 | Machine Parse Table Preservation | `MachineTableContract` | 根/共享库完成后及最终门禁复核 |
| 6.1, 6.2, 6.3, 6.4, 6.5 | 8 包 `files` 含 `README.en.md`、共享库不新增 `files`、不改其他字段、改动面限定、旧版式行位测试同批适配 | Package Manifest Sync；Test Layout Alignment | `ManifestDelta`、`VersionSpecAlignment` | 逐包同批追加与最终测试 |
| 7.1, 7.2, 7.3, 7.4, 7.5 | 全部成对与目标骨架、退出存量兼容分支、门禁 9/9 与步骤 9、违规按既有条款报错、版本门禁保持通过 | Verification & Evidence；README Pair Migration；Machine Parse Table Preservation | `VerificationMatrix` | 最终全量回归与证据落盘 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| README Pair Migration | 文档 / README | 把 10 对中英文 README 重写为目标/根形态并保持成对一致 | 1.1–1.5, 2.1–2.6, 3.1–3.6, 7.1, 7.2 | 规则条款与 `check-repo` 门禁（P0）、主题文档路径（P1） | Service [x]（文档契约）/ State [ ] |
| Topic Docs Extraction | 文档 / `docs/projects` | 把内部实现与契约细节抽到按主题文档，保证单一真源与可达链接 | 4.1–4.6 | 原 README 内容（P0）、`docs/规范维护.md` 约定（P0）、`内部契约` 与根主题文档路径（P1） | Service [x]（内容映射契约） |
| Machine Parse Table Preservation | 文档 / 机器解析表 | 重写时保持根包清单表与共享库导出使用方表可被既有解析器读取且只认中文源 | 3.7, 5.1–5.4 | `scripts/check-repo.mjs` 的 `readmePackageDirs()` / `parseShareRegistry()`（P0）、中文 README 表区域（P0） | Service [x]（表格形态契约） |
| Package Manifest Sync | 发布 / `package.json` | 为 8 个插件包的 `files` 追加 `README.en.md`，共享库保持现状 | 6.1–6.3 | `scripts/check-repo.mjs` 的白名单判据（P0）、现有 `package.json` 的 `files`（P0） | Service [x]（清单变更契约） |
| Test Layout Alignment | 验证 / `tests/version.spec.ts` | 适配目标骨架下版本 blockquote 位置变化而不改变校验目的 | 6.4, 6.5, 7.5 | `dsh-open-design-mcp` 测试与目标 README 版式（P0） | Service [x]（测试断言契约） |
| Verification & Evidence | 验证 / 门禁与证据 | 记录并核对成对/骨架/解析表/白名单/全量门禁结果 | 7.1–7.5, 4.3 | 现有门禁命令（P0）、`task-back` 证据目录（P0） | Service [x]（验收证据契约） |

### Document / README Layer

#### README Pair Migration

| 字段 | 细节 |
| --- | --- |
| Intent | 为根与 9 个包建立 10 对中英文 README，满足既有成对、目标骨架与文档检查条款 |
| Requirements | 1.1–1.5, 2.1–2.6, 3.1–3.6, 7.1, 7.2 |
| Owner / Reviewers | 文档维护者 |

**Responsibilities & Constraints**

- 10 对文件路径：`README.md` / `README.en.md`；`packages/<dir>/README.md` / `README.en.md`（`<dir>` 为 `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`、`dsh-plugin-shared`）。
- 顶部切换精确文本：中文 `简体中文 | [English](README.en.md)`，英文 `[简体中文](README.md) | English`，均位于首个二级标题之前。
- 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（中文 `> 当前版本：**vX**`、英文 `> Current version: **vX**`）→ 至少一段非空定位正文 → 首个二级标题。根 README 不要求版本 blockquote：一级标题 → 切换行 → 非空定位段 → 首个二级标题。
- 中文/英文的 1–6 级标题深度序列与出现顺序必须一致；围栏代码块数量、info string 与正文逐字一致（仅 CRLF→LF 归一）；包的中英文版本号一致并与 `package.json.version` 一致。
- 目标骨架：插件包中文 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`，英文 `Installation / Features / Configuration / Known limitations / Development / Other`，必备 `安装/功能/已知限制/开发`，`配置`、`其他` 可省略；共享库中文 `安装 / 功能 / 消费方式 / 设计约束 / 已知限制 / 开发 / 其他`，英文 `Installation / Features / Usage / Design constraints / Known limitations / Development / Other`，`其他` 可选，其余必备；不得出现骨架外二级标题。根 README 使用自定义二级标题（`包清单 / 安装 / 本地开发 / 环境`），不套包骨架。
- 每份包 README 的 `已知限制` / `Known limitations` 节内包含对应 `docs/limits/<short>.md` 相对链接；共享库对应 `docs/limits/plugin-shared.md`；根 README 无该要求。
- 内容归属遵循 Topic Docs Extraction 的映射：README 只保留使用者需要的功能、安装、配置概览、已知限制入口、开发与环境说明及主题文档链接；不再在 README 内联已下沉的内部实现细节。各包 `## 配置` 保留面向使用者的字段表，配置页注册/字段行/跨包槽实现等内部契约细节下沉主题文档。
- 每个切片完成后运行 `node scripts/check-repo.mjs docs` 与 `node scripts/check-repo.mjs packages shared`（按需）零条目，再进入下一个切片。

**Dependencies**

- 入向：`docs/standards/1-common-注释与文档.md` 的目标骨架与成对条款（P0）；`docs/limits/<short>.md` 已存在的链接目标（P0）；`docs/projects/` 主题文档路径（P1）。
- 出向：`scripts/check-repo.mjs docs`、`coordinates` 段的成对/骨架/文档引用判定（P0）；`packages` / `shared` 段的机器解析表判定（P0）。

**Contracts**：Service [x]（文档契约） / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
type ReadmeKind = 'root' | 'plugin' | 'shared'

interface ReadmePairContract {
  kind: ReadmeKind
  zhPath: string
  enPath: string
  switchZh: '简体中文 | [English](README.en.md)'
  switchEn: '[简体中文](README.md) | English'
  h2Zh: readonly string[]
  h2En: readonly string[]
  requiredZh: readonly string[]
  requiredEn: readonly string[]
  versionBlockquote: 'required' | 'not-applicable'
  limitsPath?: string
}

interface ReadmePrefixContract {
  hasH1: true
  switchLineBeforeFirstH2: true
  nonEmptyIntroParagraph: true
  versionBlockquoteBeforeFirstH2?: '> 当前版本：**vX**' | '> Current version: **vX**'
}
```

- 前置条件：中文源文档已存在；`docs/limits/<short>.md` 与主题文档目标存在或同批创建；英文镜像基于中文最终内容同步撰写。
- 后置条件：根与 9 个包的 10 对文件均通过成对、目标骨架（根不适用骨架）、文档引用与坐标检查；英文镜像不替代中文机器解析源。
- 不变量：根 README 自定义二级标题不触发 `R-1-CM-DOC-5`；包 README 既有版本 blockquote 与 `package.json` 的版本关系继续由 `R-2-CM-DEP-2` 判定；不静默删除原 README 的事实。

**Implementation Notes**

- 集成：逐包重写后用 `node scripts/check-repo.mjs docs` 检查；任何成对差异按 `R-1-CM-DOC-10` 修正中文/英文两份，不通过删掉英文镜像逃避。
- 校验：根 README 的两个不合规 `sh` 首行（`# 仓库根：装进隔离环境`、`# 仓库根（递归全量）`）改为精确 `# 仓库根`；`docs/**` 与包 README 的 `sh` 首行与死链同样由 `docs` 段覆盖。
- 风险：英文镜像的表格/段落须与中文同构，但仅标题层级/围栏代码块被机械比较；人工核对术语与表头映射，避免「机械绿但语义不一致」。

#### Topic Docs Extraction

| 字段 | 细节 |
| --- | --- |
| Intent | 将内部实现与契约细节集中到 `docs/projects/` 的按主题文档，让 README 只保留面向使用者的说明 |
| Requirements | 4.1–4.6 |
| Owner / Reviewers | 文档维护者 |

**Responsibilities & Constraints**

- 新增 11 篇主题文档：根 2 篇（`安装与隔离环境.md`、`配置页整包配置槽契约.md`）与 9 篇包主题文档（`内部契约-<short>.md`）；每篇只承载一个主题，不并入 `docs/projects/设计稿.md`。
- 每篇主题文档沿用 `docs/projects/设计稿.md` 的体例：一级标题 + 定位 blockquote（说明覆盖范围）+ `本文**不是条款载体**` 声明 + 正文；需要判据时用相对链接指向 `docs/standards/**`，不写规则条款，不作门禁判定依据。
- 每篇主题文档由对应 README 通过相对链接可达；同一内部实现/契约事实只出现在一处；下沉内容从 README 移除，不保留旧副本。
- 配置页整包配置槽的契约事实迁入 `配置页整包配置槽契约.md` 时，保留既有配置页规格已批准的结论，不新增口径。
- 内容映射固定如下表（`<short>` 与 `docs/limits/<short>.md` 同名）：

| 来源 README | 目标主题文档 | 需下沉的内容 |
| --- | --- | --- |
| 根 `README.md` | `docs/projects/安装与隔离环境.md` | `DSH_HOME` 隔离环境、profile 落点、交互/非交互选择规则、install/uninstall 脚本内部流程与输出、`--help` 说明、安装/卸载段中的推演与重复文本 |
| 根 `README.md` | `docs/projects/配置页整包配置槽契约.md` | 整节 `跨包契约：配置页（整包配置槽）`（适用包、注册项、重复注册、卡序、卡面、文案、视觉真源、共享 `Select`）与两个开关分工（行开关 vs 配置卡启用） |
| `dsh-cost-panel` | `内部契约-cost-panel.md` | 模型工具 `session_usage` / `cost_route_pick` 参数表、`/host` 端点与字段表、配置实现内部细节、源码/测试路径 |
| `dsh-figma-mcp` | `内部契约-figma-mcp.md` | 模型工具职责/参数表、`/host` 端点拒绝表、配置实现内部细节、源码/测试路径；`命令面` 中的用户可见命令可归入功能 |
| `dsh-git-worktree` | `内部契约-git-worktree.md` | 测试面矩阵、模型工具表、`/host` 端点表、配置实现内部细节、源码/测试路径；`新增命令` 中的用户命令可归入功能 |
| `dsh-open-design-mcp` | `内部契约-open-design-mcp.md` | 内部实现与配置/连接测试细节、源码/测试路径 |
| `dsh-open-in-editor` | `内部契约-open-in-editor.md` | `/host` 路由表、配置实现内部细节、源码/测试路径 |
| `dsh-prompt-hub` | `内部契约-prompt-hub.md` | 词库文件路径与 host 路由、六面布局与包内结构、源码/测试路径 |
| `dsh-session-notification` | `内部契约-session-notification.md` | 事件/发声机制内部表、`/host` 语音端点表、配置实现内部细节、源码/测试路径 |
| `dsh-plugin-shared` | `内部契约-plugin-shared.md` | 源码/测试路径与内部实现契约细节；能力面表、导出使用方表、消费方式与设计约束保留在 README |
| `dsh-ui-plus` | `内部契约-ui-plus.md` | 选择器表、内部行为细节、配置实现内部细节、源码/测试路径；`会话头徽章` 可归入功能下的三级节 |

**Dependencies**

- 入向：现有 README 全文（P0）；`docs/规范维护.md` 对 `docs/projects/` 的定义（P0）；`docs/projects/设计稿.md` 体例（P1）。
- 出向：各 README 中指向主题文档的相对链接（P0）；`R-1-CM-DOC-8` 对 `docs/**` 的死链与 `sh` 首行检查（P0）。

**Contracts**：Service [x]（内容映射契约） / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface ContentDestinationMap {
  sourceReadme: string
  topicPath: string
  movedTopics: readonly string[]
}

interface TopicDocContract {
  title: string
  positioningBlockquote: string
  nonRuleCarrierStatement: string
  linkedFrom: readonly string[]
}
```

- 前置条件：来源 README 的原文可读；目标主题文档路径属于本设计的 11 篇清单或同批扩展且经设计复核。
- 后置条件：每项被下沉的主题在 `docs/projects/` 有唯一载体且对应 README 链接可达；README 中不再保留该主题的旧正文；配置页契约与既有配置页规格结论一致。
- 不变量：主题文档不写条款判据、不被 `docs/standards/**` 条款引用；不删除原 README 中仍面向使用者的信息；同一事实不双份。

**Implementation Notes**

- 集成：先按映射表在对应切片的 README 重写同批创建主题文档，再删除 README 中的被下沉段落；不能只删不建。
- 校验：每个主题文档至少被其来源 README 链接一次；`docs` 段死链检查为零；`sh` 代码块（若有）首行符合 `R-1-CM-DOC-8`。
- 风险：内部/用户信息边界误判（如把配置字段表整表搬走导致使用者无法配置）——配置字段表保留在 README，只下沉实现/内部契约细节；迁移后逐文件对照映射表复核。

#### Machine Parse Table Preservation

| 字段 | 细节 |
| --- | --- |
| Intent | 保证重写 README 后根包清单表与共享库导出使用方表仍由中文 `README.md` 提供并被既有门禁正确解析 |
| Requirements | 3.7, 5.1–5.4 |
| Owner / Reviewers | 门禁维护者 |

**Responsibilities & Constraints**

- 根 `README.md` 的 `## 包清单` 表继续以 `| [packages/<dir>](<链接>) | ... |` 行首形态列出 9 个包（新包清单），包目录集合与 `packages/` 实际目录双向一致。
- 共享库中文 `README.md` 的 `## 消费方式` 下保留导出使用方清单表：表头 `| 导出 | 消费包 | 消费文件 |`（以行首 `| 导出 |` 触发），导出名/消费包名沿用反引号形态；消费文件列保留为说明位。
- 两张表只由中文 `README.md` 承载；英文 `README.en.md` 的表即使存在也不作为解析源，只改英文表不得改变 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 判定结果。
- 本组件不改解析函数、`scripts/check-repo.mjs` 或条款；不改变表头、列顺序、行首链接/触发形态或消费包集合。

**Dependencies**

- 入向：`readmePackageDirs()`（`scripts/check-repo.mjs`）与 `parseShareRegistry()` 的解析形态（P0）；现有 `README.md` 表内容（P0）。
- 出向：`node scripts/check-repo.mjs packages`、`shared` 输出（P0）；`pnpm check:all` 的 `check:repo` 步骤（P0）。

**Contracts**：Service [x]（表格形态契约） / State [ ]

##### Service Interface

```typescript
interface SharedExportTableContract {
  header: '| 导出 | 消费包 | 消费文件 |'
  triggerPrefix: '| 导出 |'
  exportCell: 'backtick-wrapped export name'
  consumerCell: 'backtick-wrapped consumer package names'
  section: '消费方式'
}

interface RootPackageTableContract {
  rowPrefix: '| [packages/'
  linkTarget: 'packages/<dir>'
  setMatchesActualPackages: true
  section: '包清单'
}
```

- 前置条件：中文 README 结构符合目标/根形态，表格在目标节内。
- 后置条件：`packages` 与 `shared` 段零违规；表集合与实际包/导出消费关系一致；英文表不改变判定结果。
- 不变量：不修改解析路径或条目数据；同一次迁移中表头/行首形态不变；不新增豁免。

**Implementation Notes**

- 集成：重写共享库 README 时把原表整体移入 `## 消费方式`，不要重排表头、拆表或改用列表；根 README 重写时保留原包行与链接目标字符。
- 校验：每个包切片后运行对应段；在最终证据中记录仅英文表变化不改变判定结果的验证（无新增规则时以现有门禁通过 + 原表保持为据）。

#### Package Manifest Sync

| 字段 | 细节 |
| --- | --- |
| Intent | 让 8 个插件包把英文 README 纳入发布清单，同时共享库发布形态不变 |
| Requirements | 6.1–6.3 |
| Owner / Reviewers | 发布维护者 |

**Responsibilities & Constraints**

- 仅修改 8 个插件包的 `package.json`：在 `files` 数组追加 `README.en.md`，保留原有条目；不改 `version`、`exports`、`dependencies`、`locale` 或其他字段。
- 共享库 `dsh-plugin-shared` 不新增 `files` 字段。
- 不修改根或包的白名单判据；`README.en.md` 是既有允许项，不改其他允许项或目录。

**Dependencies**

- 入向：8 个插件包现有 `package.json` 的 `files`（P0）；`R-1-CM-RT-10` 允许集（P0）。
- 出向：`node scripts/check-repo.mjs package-json` 与 `pnpm check:all`（P0）。

**Contracts**：Service [x]（清单变更契约）

##### Service Interface

```typescript
interface ManifestDelta {
  packageJsonPath: string
  field: 'files'
  append: 'README.en.md'
  preserveExistingEntries: true
  otherFieldsUnchanged: true
}
```

- 前置条件：对应包已具备成对 `README.md` / `README.en.md` 或同批创建。
- 后置条件：8 个插件包的 `files` 均含 `README.en.md` 且无禁止条目；`package-json` 段零违规；共享库无 `files` 字段。
- 不变量：不改变发布形态的其他字段；不改动根/包白名单判据。

**Implementation Notes**

- 集成：与对应包 README 对同批完成；只编辑 `files` 数组，保持 JSON 缩进与排序风格。
- 校验：逐包读取 `package.json.files` 确认含 `README.en.md`；运行 `node scripts/check-repo.mjs package-json` 零条目。

#### Test Layout Alignment

| 字段 | 细节 |
| --- | --- |
| Intent | 让既有版本 lockstep 测试适配目标骨架下 README 头部行位变化，不改变其校验目的 |
| Requirements | 6.4, 6.5, 7.5 |
| Owner / Reviewers | 包维护者 |

**Responsibilities & Constraints**

- 只调整 `packages/dsh-open-design-mcp/tests/version.spec.ts` 的包 README 版本 blockquote 读取方式：从「第 3 行」改为在首个二级标题前的头部查找版本 blockquote 行；仍然断言该行以 `>` 开头且包含当前版本 `v0.16.0`。
- `docs/limits/open-design-mcp.md` 的版本行断言保持原样；其他版本测试不改。
- 不改变 `src/version.ts`、`package.json.version`、limits 文档或产品行为；不为迁就旧测试把切换行/版本行放在不合目标约定的位置。

**Dependencies**

- 入向：`packages/dsh-open-design-mcp/tests/version.spec.ts` 现有测试与共享 `assertVersionMatchesPackageJson`（P0）；目标 README 头部版式（P0）。
- 出向：`pnpm -C packages/dsh-open-design-mcp test` 与 `pnpm check:all` 的 `test` 步骤（P0）。

**Contracts**：Service [x]（测试断言契约）

##### Service Interface

```typescript
interface VersionSpecAlignment {
  file: 'packages/dsh-open-design-mcp/tests/version.spec.ts'
  locateVersionBlockquote: 'before-first-h2'
  assertionsPreserved: readonly ['startsWith("> ")', 'contains("v" + version)']
  limitsDocAssertionUnchanged: true
}
```

- 前置条件：目标 README 头部包含版本 blockquote 且在首个二级标题之前。
- 后置条件：包测试通过且断言仍能捕获版本 blockquote 缺失/版本号错误；`docs/limits/open-design-mcp.md` 行位测试仍通过。
- 不变量：不改变版本值、不放松断言到只检查全文出现次数字符串；不修改其他测试。

**Implementation Notes**

- 集成：与 `dsh-open-design-mcp` README 对同批完成，避免测试在中间态失败。
- 校验：运行 `pnpm -C packages/dsh-open-design-mcp test`（无过滤参数，整包运行）与最终 `pnpm check:all`。
- 风险：改为「头部区段中查找」时需同时验证唯一性，避免读取到定位段里的其他 `>` 文本；按目标格式定位版本行并在测试中保留现有的两个断言。

#### Verification & Evidence

| 字段 | 细节 |
| --- | --- |
| Intent | 以同一份落盘证据验证成对、骨架、机器解析表、白名单、全量门禁与版本门禁 |
| Requirements | 4.3, 7.1–7.5 |
| Owner / Reviewers | 验收者 |

**Responsibilities & Constraints**

- 每个包切片完成后保持 `node scripts/check-repo.mjs docs`（及相关的 `packages` / `shared` / `package-json`）零条目；全部完成后运行一次全量 `pnpm check:all`，结果落盘为同一份验证证据。
- 收尾证据写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/validate-full.md`：首行给 `RC` 与失败清单，末行给退出码；逐条核对需求 ID 的实现位/测试位。
- 一致性核对：所有 10 对文件存在；无任何包 README 命中旧四节兼容分支；8 包 `files` 含 `README.en.md`；共享库无 `files`；`docs/projects/` 主题文档均被来源 README 链接；README 不残留已下沉细节；内容与既有配置页规格结论一致。

**Dependencies**

- 入向：既有 `scripts/check-repo.mjs`、`pnpm check:all`、`git` 状态与全部变更文件（P0）。
- 出向：验收结论与后续任务/评审引用（P0）。

**Contracts**：Service [x]（验收证据契约）

##### Service Interface

```typescript
interface VerificationMatrix {
  gateCommands: readonly string[]
  fullSuite: 'pnpm check:all'
  expectedPassedSteps: 9
  pairsExpected: 10
  evidencePath: 'task-back/validate-full.md'
}
```

- 前置条件：所有 README 切片、主题文档、`files` 与测试调整完成，工作区无临时注入残留。
- 后置条件：证据首行含 `RC` 与失败清单、末行含退出码，且与工作区当前 HEAD 一致；所有门禁通过。
- 不变量：不重跑或伪造未发生的结果；门禁失败时先按错误分类修正再重新生成证据。

**Implementation Notes**

- 集成：验证证据由任务收尾写入 `task-back/validate-full.md`；每任务保留自己的证据摘要；最终断言与全量证据不各跑一次。
- 校验：命令集合含 `node scripts/check-repo.mjs docs coordinates root package-json packages shared` 与 `pnpm check:all`；另需列出文件存在性、`files` 条目与主题文档链接的核对结果。

## Data Models

本功能不改变运行时数据模型。文档映射与契约表形态由 `ReadmePairContract`、`ContentDestinationMap`、`SharedExportTableContract`、`RootPackageTableContract`、`ManifestDelta`、`VersionSpecAlignment` 描述；这些类型是设计契约，不落为新的运行时类型或源文件。

## Error Handling

### Error Strategy

迁移期间所有校验继续以既有门禁为准：有违规时按 `<文件>: <条款编号>: <消息>` 报告并以退出码 1 结束；修复只在本任务边界内进行（README、`docs/projects/` 主题文档、对应的 `files` 条目或该包测试），不通过修改规则条款、判据、解析表形态或删除英文镜像来绕过。若发现需求/规则冲突超出本 spec 边界，停止并回到对应阶段澄清。

### Error Categories and Responses

| 场景 | 条款 / 判据 | 处置 |
| --- | --- | --- |
| 包 README 成对后出现切换行缺失/方向错误、标题层级或围栏代码块不一致、英文版本缺失或与中文不一致 | `R-1-CM-DOC-10` | 对照中文源修正对应文件/行位，保持精确切换文本与同构标题/围栏；不删镜像逃避 |
| 包 README 命中目标骨架违规（缺必备节、骨架外二级节、顺序错误、定位段缺失、limits 链接不在已知限制节） | `R-1-CM-DOC-5` | 按目标骨架重写两级标题与定位段，把 limits 链接移入 `已知限制` / `Known limitations` |
| 根 README 的两个历史 `sh` 首行、主题文档或 README 死链、包 README 裸路径 | `R-1-CM-DOC-8` | 把 `sh` 首行改为精确 `# 仓库根`，修正 markdown 相对链接；包 README 内部路径写成代码或链接而非裸路径 |
| 包 README（中/英）出现计划期坐标 | `R-1-CM-DOC-2` | 改为直接表述当前规则/事实，删除计划坐标文本；根 README 不在坐标判定面 |
| 根包清单表或共享库导出使用方表解析不到/集合不一致 | `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` | 恢复中文 README 表头、行首形态、行内容与集合；不迁移解析落点，不把数据源改到英文镜像 |
| 包 `files` 出现不允许条目或共享库被新增 `files` | `R-1-CM-RT-10` | 只追加允许的 `README.en.md`；共享库保持无 `files`；不改白名单 |
| `version.spec.ts` 因 README 行位变化失败 | 既有单元测试 / `R-1-CM-RT-7` | 按 `VersionSpecAlignment` 调整版本行定位辅助函数，保持断言目的；不把版本行挪到非标准位置 |
| 英文镜像结构不一致但中文正确 | `R-1-CM-DOC-10` | 以中文最终版为源同步英文的标题层级/围栏代码块/版本行，必要时整段重译；不放宽检查 |
| 迁移中发现同一细节在 README 与主题文档重复出现或原 README 事实被误删 | 需求 4.3 / 4.1 | 先确认主题文档已完整承载，再从 README 删除对应正文；不得反向删除主题文档事实 |

## Testing Strategy

本 spec 不新增测试文件或测试框架；以现有门禁命令、已存在的单元测试与逐任务内容核对为验证面。规则面判据已由 `20261216-readme-bilingual-rules` 实装，迁移期的“测试”是让现有判据在真实迁移结果上通过，并验证迁移没有改变解析表与版本行为。

### 门禁验证矩阵

| 验证项 | 命令 | 通过判据 | 覆盖需求 |
| --- | --- | --- | --- |
| README 成对/目标骨架/文档引用/根 README | `node scripts/check-repo.mjs docs` | 退出码 0、零条目（含 `R-1-CM-DOC-10` / `-5` / `-8`） | 1.1–1.5, 2.1–2.6, 3.1–3.6, 4.5, 7.1, 7.2, 7.4 |
| 包 README 与文档坐标面 | `node scripts/check-repo.mjs coordinates` | 退出码 0、零条目（包 README 中英均不命中 `R-1-CM-DOC-2`） | 7.4 |
| 根包清单表 | `node scripts/check-repo.mjs packages` | 退出码 0、零条目（`R-2-CM-PKG-4` 解析集合一致） | 5.1, 5.2 |
| 共享库导出使用方表 | `node scripts/check-repo.mjs shared` | 退出码 0、零条目（`R-2-CM-SHARE-4` 判定通过） | 3.7, 5.3, 5.4 |
| 根目录与包白名单 | `node scripts/check-repo.mjs root package-json` | 退出码 0、零条目 | 6.1–6.3 |
| 规格元数据自洽 | `node scripts/check-repo.mjs spec` | 退出码 0、零条目 | 7.3 |
| 全部门禁段联合 | `node scripts/check-repo.mjs docs coordinates root package-json packages shared` | 退出码 0、零条目 | 7.3 |
| 全量套件 | `pnpm check:all` | 退出码 0、9/9 项通过、步骤数 9 | 7.3, 7.5 |
| open-design 版本测试 | `pnpm -C packages/dsh-open-design-mcp test` | 退出码 0；`version.spec.ts` 通过（包整跑） | 6.5, 7.5 |

### 内容与资产核对

- 检查根 README 与 9 个包各存在 `README.md` 与 `README.en.md`（根 1 对 + 包 9 对 = 10 对）；根 README 自定义二级标题不触发 `R-1-CM-DOC-5`。
- 逐包核对 `package.json` 的 `files` 包含 `README.en.md`，共享库无 `files` 字段；核对每个包 README 的 `已知限制` / `Known limitations` 节内链接指向 `docs/limits/<short>.md`。
- 逐一对照 `ContentDestinationMap` 映射表核对 11 篇主题文档：每篇有定位 blockquote 与非条款载体声明、被至少一份 README 链接、无死链；README 中不再内联已下沉的内部契约细节，且没有丢失原有用户可见功能/安装/配置/开发/限制信息。
- 核对根包清单表与共享库导出使用方表的表头/行首形态未被改写；中文源仍是唯一解析来源；英文表结构不替代中文表。
- 核对配置页整包配置槽契约主题文档与既有配置页规格已批准结论逐项一致。
- 英文表不参与判定核对：在中文源不变时，临时改动英文 `README.en.md` 的包清单表或导出使用方表一行，运行 `packages` / `shared` 段确认判定结果不变，随后还原并确认零违规；核对结果记入证据。
- 改动边界核对：`git diff --name-only` 只出现 README 文件（根与 9 包中英文）、`docs/projects/` 新增主题文档、8 个插件包 `package.json`、`version.spec.ts` 与 spec 产物；8 个 `package.json` 的 diff 只含 `files` 追加 `README.en.md`，共享库 `package.json` 未改动。

### 证据落盘

- 每个包切片保留其 `task-back` 证据摘要（命令、RC、失败条数、变更文件）；不把命令原始输出内联进设计/README。
- 全量 `pnpm check:all` 仅运行一次作为最终新鲜证据，结果写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/validate-full.md`，并记录 HEAD 与日期；若之后有文件改动则重跑后再判。
- 不将 `.log` 纳入版本库；证据正文引用相对 `{spec}/` 的路径。

## Supporting References (Optional)

- 规则面 `20261216-readme-bilingual-rules` 的 `design.md` 与 `requirements.md`（已收口的判据与负例复验）
- `docs/standards/1-common-注释与文档.md`、`docs/standards/1-common-工程基线.md`、`docs/standards/2-common-插件包骨架.md`、`docs/standards/2-common-跨包共享与复制.md`
- `docs/规范维护.md` 的 `docs/projects/` 定义与 `docs/projects/设计稿.md` 体例
- `scripts/check-repo.mjs` 的 `checkDocRefs()`、`checkReadmePair()`、`checkPluginSkeleton()`、`checkSharedSkeleton()`、`readmePackageDirs()`、`parseShareRegistry()`、`checkCoordinates()`
- 本 spec 的 `research.md`（差距分析、方案对比与迁移决策依据）
