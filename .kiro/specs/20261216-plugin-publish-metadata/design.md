# 设计文档

## Overview

**Purpose**：为 8 个插件包补齐开源发布所需的元数据、许可证、图标、截图清单、公开文案与待办登记，使它们在保留 `private: true` 防误发的前提下通过规则面 `20261216-package-manifest-gates` 的全部扫描，并达到可打包检查的状态。
**Users**：发布维护者用本设计完成 8 包迁移并跑通门禁；插件使用者与市场读者通过新的 `description`、`locale` 与图标/截图认识插件功能。
**Impact**：改动集中在 8 个包的清单与静态资产、locale 文案及其精确断言测试，新增根 `LICENSE` 与两条 `docs/todo` 登记；不改运行时代码、规则脚本、README 本体或版本号。

### Goals

- 8 个非共享插件包的 `package.json` 满足 `R-1-CM-RT-2/8/10/16`：保留 `private: true`，补 `license: MIT`、规范 `repository`、`homepage`、`keywords`、`publishConfig`、`dsh.manifestVersion`、顶层 `engines.dsh`、顶层 `icon`，移除 `./src/*` 与旧嵌套 `dsh.engines`，`files` 追加 `LICENSE`、`icon.svg`、`screenshots.json`、`assets`。
- 仓库根与 8 个包目录各有一份 MIT `LICENSE`（版权行 `Copyright (c) 2026 Chen Zhen`），且包内 `LICENSE` 被 `files` 直接包含。
- 8 个包各有原创 `icon.svg` 与 `screenshots.json`（1 条包内相对路径），`files` 覆盖图标与截图资源。
- 8 个包的英文 `description`、`locale/en.json` 与 `locale/zh.json` 的 `meta.description` 按统一文案表对齐更新，并同步 8 份 `locale-meta.spec.ts` 的精确断言。
- 两条 `docs/todo` 登记（单图详情页延后、README 合并待收口）符合 `R-1-CM-DOC-9`。
- `node scripts/check-repo.mjs package-json root`、`node scripts/check-repo.mjs todo` 与 `pnpm check:all` 最终均以退出码 0 通过；逐包 `pnpm pack` 检查 tarball 内容。

### Non-Goals

- 不执行 npm publish、GitHub Release、dshmarket 与 awesome-dsh-plugin 收录或条目提交。
- 不改 README 本体（根与包内），也不做 `meta.detail` / `docs/DETAIL*.md` 单图详情页，两者仅登记 `docs/todo`。
- 不改版本号（保持 `0.16.0`）、默认分支（保持 `master`）或 `private: true`；不发布 `dsh-plugin-shared`。
- 不改规则面文件（`docs/standards/**`、`scripts/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`）、`docs/plans/**`、`docs/limits/**`、运行期 `src/**` 与除 `tests/locale-meta.spec.ts` 外的测试。
- 不新增依赖、运行时代码、脚本、包或 CI 步骤。

## Boundary Commitments

### This Spec Owns

- 8 个非共享插件包的发布清单字段与 `exports` / `files` / `engines` 调整（`packages/<pkg>/package.json`）。
- 8 个包的 `description`、`locale/{en,zh}.json` 的 `meta.description` 文案，以及 `packages/<pkg>/tests/locale-meta.spec.ts` 中对应的精确断言同步。
- 仓库根 `LICENSE` 与 8 个包根 `LICENSE`（MIT 文本，版权行统一）。
- 8 个包的 `icon.svg`、`screenshots.json`、`assets/screenshots/overview.png` 及 `files` 覆盖。
- `docs/todo/20261217-插件单图详情页延后.md` 与 `docs/todo/20261217-README合并待收口.md` 两条登记。
- 本 spec 的验证记录与证据（`pnpm check:all`、`check-repo` 段、`pnpm pack` 检查输出）。

### Out of Boundary

- 规则条款与判据脚本（`docs/standards/**`、`scripts/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md`）。
- 根 `README.md` 与 8 个包 `README.md` 的正文、`docs/plans/**`、`docs/limits/**`、`docs/todo` 的历史条目。
- `packages/dsh-plugin-shared/**` 的任何改动（保持 `private: true`、无发布字段）。
- 8 个包除 `description` / `exports` / `files` / `engines` / `icon` 外的 `package.json` 字段（`dependencies`、`peerDependencies`、`devDependencies`、`scripts`、`main`、`types`、`dsh.bundle`、`dsh.client` 保持原样），以及所有 `src/**` 与其余测试。
- 实际发布动作、发布后干净 profile 安装验证、`meta.detail` 单图详情页与 README 合并的落地。

### Allowed Dependencies

- 上游规则面 spec `20261216-package-manifest-gates` 已落地的判据：`scripts/check-repo.mjs` 的 `package-json`、`root`、`todo` 段（`R-1-CM-RT-2/8/10/11/16`、`R-1-CM-DOC-9`）。
- 既有包构建脚本与工具链：`pnpm` 11+、Node `^22.19.0 || >=24.0.0`、`tsc -p tsconfig.build.json && tsdown`、`vitest`。
- 既有测试夹具：8 份 `packages/<pkg>/tests/locale-meta.spec.ts` 的读盘与断言结构。
- 既有文档约定：`docs/todo` 的 `R-1-CM-DOC-9` 状态头与编号骨架。
- 不得引入：新 npm 依赖、新脚本文件、新规则面基线或对 `scripts/**` 的任何改动。

### Revalidation Triggers

- 规则面调整 `R-1-CM-RT-10` 的 `files` 允许集、`R-1-CM-RT-16` 的字段值/图标上限/格式或 `screenshots.json` 条目规则。
- 插件包清单增删（新增或移除 `packages/dsh-*` 包）、包名或目录名变化。
- 后续单图详情页（`meta.detail` + `docs/DETAIL*.md`）或 README 合并落地、进入真正发布并解除 `private: true` 或变更版本号。
- 宿主或市场改变展示元信息（`description` / `locale` / `icon` / `screenshots.json`）的读取形态。

## Architecture

### Existing Architecture Analysis

仓库是 pnpm workspace + TypeScript 的插件 monorepo；8 个非共享插件包各自拥有独立 `package.json`、`locale/{en,zh}.json`、`tests/locale-meta.spec.ts` 与静态资产目录。门禁 `scripts/check-repo.mjs` 直接读包目录下的文件判定，测试通过 `new URL(..., import.meta.url)` 读取本包 `package.json` 与 locale。本 feature 是纯声明与静态资产补齐：没有运行时数据流、模块或新接口，沿用每个包自有的文件与既有测试结构。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Root[仓库根] --> RootLicense[LICENSE]
    Root --> Pkg[8 个插件包]
    Pkg --> Manifest[package.json]
    Pkg --> Locale[locale en zh]
    Pkg --> Visual[icon.svg 与 screenshots.json]
    Manifest --> Gate[check-repo package-json root]
    Locale --> MetaTest[locale-meta.spec.ts]
    Visual --> Pack[pnpm pack 检查]
    Root --> Todo[docs/todo 两条登记]
```

**Architecture Integration**：
- 选定模式：逐包就地修改静态清单/文案/资产，不新增模块、脚本或接口层。
- 领域/功能边界：包内清单与资产归各包；仓库根 `LICENSE` 与 `docs/todo` 归仓库级；规则判据留在 `scripts/check-repo.mjs`，本 spec 只消费不修改。
- 保留的既有模式：`package.json` 字段顺序只在末尾追加新字段；`locale` 文件保持 `{ "meta": { "title", "description" } }` 两键结构；测试保持现有 `describe` / `it` 结构，只更新期望文案。
- 新组件理由：无新代码组件；仅新增静态资产文件（`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`、`LICENSE`、两条 todo 文档）。
- Steering 符合度：保持最小实现、无新抽象与依赖；规则面与功能面改动分离。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 包清单/文案 | JSON（`package.json`、`locale/*.json`） | 声明发布元数据与展示文案 | 沿用 Node/TS 仓现行格式与缩进 |
| 静态资产 | Markdown、SVG、PNG | `LICENSE`、`icon.svg`、截图与 `docs/todo` | 图标 ≤256 KiB，截图 PNG |
| 验证 | Node 24 / pnpm 12 / vitest 既有配置 | `check-repo` 段、`pnpm check:all`、`pnpm pack` | 不新增依赖或脚本 |

## File Structure Plan

### Directory Structure

```text
LICENSE                                   # 新增：仓库根 MIT LICENSE
docs/todo/
├── 20261217-插件单图详情页延后.md      # 新增：标准档/完整档差异与承接
└── 20261217-README合并待收口.md        # 新增：README 合并承接
packages/<pkg>/                           # 8 个非共享插件包，模式相同
├── package.json                          # 修改：发布字段、exports、files、engines、description、keywords、icon
├── LICENSE                               # 新增：包根 MIT LICENSE
├── icon.svg                              # 新增：原创 SVG 图标
├── screenshots.json                      # 新增：1 条包内相对路径截图清单
├── assets/
│   └── screenshots/
│       └── overview.png                  # 新增：原创主界面截图（session-notification 复用已有 assets/）
├── locale/
│   ├── en.json                           # 修改：meta.description
│   └── zh.json                           # 修改：meta.description
└── tests/
    └── locale-meta.spec.ts               # 修改：同步精确文案断言
```

8 个 `<pkg>` 为：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`。

### Modified Files

- `packages/<pkg>/package.json`（8 个）— 修改发布字段与清单：`private` 保持 `true`；追加/改写 `license`、`repository`、`homepage`、`keywords`、`publishConfig`、`engines`、`dsh.manifestVersion`、`description`、`icon`；删除 `exports` 的 `./src/*` 键与 `dsh.engines`；`files` 追加 `LICENSE`、`icon.svg`、`screenshots.json`、`assets`（已有 `assets` 的包只补前三项）。不改 `name`、`version`、`type`、`main`、`types`、`scripts`、依赖字段、`dsh.bundle`、`dsh.client` 与 `engines.node`。
- `packages/<pkg>/LICENSE`（8 个）— 新增 MIT 许可证文本（与根 `LICENSE` 同一文本）。
- `packages/<pkg>/icon.svg`（8 个）— 新增原创 SVG 图标，包内相对路径、≤256 KiB。
- `packages/<pkg>/screenshots.json`（8 个）— 新增 `{ "screenshots": ["assets/screenshots/overview.png"] }`。
- `packages/<pkg>/assets/screenshots/overview.png`（8 个）— 新增原创/可再分发截图文件（`dsh-session-notification` 在既有 `assets/` 下新增子目录）。
- `packages/<pkg>/locale/en.json` 与 `locale/zh.json`（各 8 个）— 更新 `meta.description` 为文案表对应值；`meta.title` 与键结构保持不变。
- `packages/<pkg>/tests/locale-meta.spec.ts`（8 个）— 将精确文案断言更新为新文案（4 份 `EXPECTED_ZH_META` / `EXPECTED_EN_META` 常量、4 份内联 `toBe`）；保留非空断言与 `exports['./locale/*.json']` / `files` 含 `locale` 断言。
- `LICENSE`（仓库根）— 新增 MIT 许可证文本。
- `docs/todo/20261217-插件单图详情页延后.md` — 新增 `已裁决` / `承接` 登记，记录标准档与完整档差异及后续承接。
- `docs/todo/20261217-README合并待收口.md` — 新增 `已裁决` / `承接` 登记，记录 README 本体待外部 README 合并后收口。

**组件 → 文件映射**：Manifest Metadata → `packages/<pkg>/package.json`；License Files → `LICENSE`、`packages/<pkg>/LICENSE`；Display Assets → `packages/<pkg>/icon.svg`、`packages/<pkg>/screenshots.json`、`packages/<pkg>/assets/screenshots/overview.png`；Package Copy & Locale → `packages/<pkg>/locale/{en,zh}.json`、`packages/<pkg>/tests/locale-meta.spec.ts`；Todo Registry → `docs/todo/20261217-插件单图详情页延后.md`、`docs/todo/20261217-README合并待收口.md`；Validation（不新增文件）→ 既有 `scripts/check-all.mjs`、`scripts/check-repo.mjs`、`packages/<pkg>/tests/locale-meta.spec.ts` 与临时 `pnpm pack` 输出（不入仓）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | `private: true` + `license: MIT` | Manifest Metadata | `package.json` 公共字段表 | `check-repo package-json` |
| 1.2 | `repository.url` / `directory` | Manifest Metadata | 公共字段表 | `check-repo package-json` |
| 1.3 | `homepage` / `keywords` | Manifest Metadata | 公共字段表与关键词表 | `check-repo package-json` |
| 1.4 | `publishConfig` | Manifest Metadata | 公共字段表 | `check-repo package-json` |
| 1.5 | `manifestVersion` / `platform` | Manifest Metadata | 公共字段表 | `check-repo package-json` |
| 1.6 | 顶层 `engines.dsh`、禁旧 `dsh.engines` | Manifest Metadata | `engines` / `dsh` 字段表 | `check-repo package-json` |
| 1.7 | `exports` 去掉 `./src/*` | Manifest Metadata | `exports` 目标键集 | `check-repo package-json` |
| 1.8 | `files` 保留既有条目、不含 `src`/`tests` | Manifest Metadata | `files` 目标集合 | `check-repo package-json` |
| 2.1 | 仓库根 `LICENSE` | License Files | 根 `LICENSE` 文本契约 | `check-repo root` |
| 2.2 | 包根 `LICENSE` | License Files | `packages/<pkg>/LICENSE` 文本契约 | `check-repo package-json` |
| 2.3 | `files` 直接含 `LICENSE` | License Files / Manifest Metadata | `files` 追加 `LICENSE` | `check-repo package-json` |
| 3.1 | 顶层 `icon` 字段 | Manifest Metadata / Display Assets | `icon: "./icon.svg"` | `check-repo package-json` |
| 3.2 | 图标文件存在/格式/大小 | Display Assets | `packages/<pkg>/icon.svg` 契约 | `check-repo package-json` |
| 3.3 | 图标被 `files` 覆盖 | Display Assets / Manifest Metadata | `files` 追加 `icon.svg` | `check-repo package-json` |
| 3.4 | `screenshots.json` 存在与结构 | Display Assets | `screenshots.json` 契约 | `check-repo package-json` |
| 3.5 | 截图条目有效（包内路径/URL） | Display Assets | `assets/screenshots/overview.png` | `check-repo package-json` |
| 3.6 | 素材原创或可再分发 | Display Assets | 素材来源约束 | 人工核对/设计流程 |
| 4.1 | 公开英文 `description` | Package Copy & Locale | 逐包文案表 | `check-repo package-json` + 测试 |
| 4.2 | `locale` 中英 `meta` 文案 | Package Copy & Locale | 逐包文案表 | `locale-meta.spec.ts` |
| 4.3 | `description` 与 `locale` 对齐 | Package Copy & Locale | `description` = `en.meta.description` 契约 | `locale-meta.spec.ts` |
| 5.1 | 单图详情页待办登记 | Todo Registry | `docs/todo/20261217-插件单图详情页延后.md` | `check-repo todo` |
| 5.2 | README 合并待办登记 | Todo Registry | `docs/todo/20261217-README合并待收口.md` | `check-repo todo` |
| 5.3 | 两条登记符合既有格式 | Todo Registry | `R-1-CM-DOC-9` 状态头与编号骨架 | `check-repo todo` |
| 6.1 | `pnpm check:all` 通过 | Validation（既有脚本/命令） | Testing Strategy 验证命令 | 全量门禁 |
| 6.2 | `check-repo package-json root` 零违规 | Validation（既有脚本/命令） | Testing Strategy 验证命令 | 定向门禁 |
| 6.3 | 构建与打包内容校验 | Validation（既有脚本/命令） | `pnpm pack` + tarball 内容契约 | 打包验证 |
| 6.4 | 范围不越界 | Boundary Commitments / Validation | 允许改动文件清单 | 提交范围核对 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| Manifest Metadata | 包清单 / 静态数据 | 8 包发布字段与清单对齐 | 1.1–1.8 | `check-repo` `package-json` 段（P0），既有 `package.json`（P0） | State |
| License Files | 包许可证 / 静态文件 | 根与包 MIT 许可证 | 2.1–2.3 | `R-1-CM-RT-16`（P0），`R-1-CM-RT-11`（P0） | State |
| Display Assets | 展示资产 / 静态文件 | 图标与截图清单 | 3.1–3.6 | `R-1-CM-RT-10/16`（P0），文件系统（P0） | State |
| Package Copy & Locale | 展示文案 / 数据与测试 | 描述与 locale 文案对齐 | 4.1–4.3 | 既有 `locale-meta.spec.ts`（P0） | State |
| Todo Registry | 文档登记 | 两条延后事项登记 | 5.1–5.3 | `R-1-CM-DOC-9`（P0） | Document |

### 包与文档面

#### Manifest Metadata

| 字段 | 细节 |
| --- | --- |
| Intent | 让 8 个插件包 `package.json` 满足规则面发布结构扫描 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8 |

**Responsibilities & Constraints**
- 只改 8 个非共享插件包；`dsh-plugin-shared` 不动。
- 保留 `name`、`version`、`type`、`main`、`types`、`scripts`、`dependencies`、`peerDependencies`、`devDependencies`、`dsh.bundle`、`dsh.client`（含 `platform`、`inject`）与既有 `engines.node`。
- 所有字段取值遵循 Data Models 的公共字段表、逐包文案表与关键词表；`private` 保持 `true`。
- 不改 `exports` 的产物入口键（`.`、`./client`）与 `./locale/*.json` / `./package.json` 映射。

**Dependencies**
- 入向：`scripts/check-repo.mjs` 的 `package-json` 段（P0）；各包既有 `package.json`（P0）。
- 出向：无（静态声明文件）。
- 外部：无新增依赖。

**Contracts**：State

**Implementation Notes**
- 字段改动按 JSON 对象结构就地改写；`files` 保留既有条目顺序，末尾追加 `LICENSE`、`icon.svg`、`screenshots.json`、`assets`（已存在 `assets` 的包只追加前三项）。
- `exports` 删除 `./src/*` 键；`dsh.engines` 删除并把范围写到顶层 `engines.dsh`；`dsh` 内补 `manifestVersion: 1`。
- 完成后以 `node scripts/check-repo.mjs package-json root` 零命中验证；不新增脚本。

#### License Files

| 字段 | 细节 |
| --- | --- |
| Intent | 提供仓库根与每个插件包的 MIT 许可证 |
| Requirements | 2.1, 2.2, 2.3 |

**Responsibilities & Constraints**
- 根 `LICENSE` 与 8 个 `packages/<pkg>/LICENSE` 使用同一份 MIT 文本与同一版权行。
- 每个包 `files` 直接包含 `LICENSE`。
- 不修改 `dsh-plugin-shared`、README 或其他文档的许可证声明。

**Dependencies**
- 入向：`R-1-CM-RT-16`、`R-1-CM-RT-11`（P0）。
- 出向：无。

**Contracts**：State

**Implementation Notes**
- MIT 文本见 Data Models 的 License 契约；文件采用 LF 换行。
- 根 `LICENSE` 存在性由 `check-repo root` 判定；包内存在与 `files` 条目由 `check-repo package-json` 判定。

#### Display Assets

| 字段 | 细节 |
| --- | --- |
| Intent | 为每个插件包提供可被宿主/市场读取的图标与截图清单 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 3.6 |

**Responsibilities & Constraints**
- 8 包各一个 `icon.svg`、一个 `screenshots.json`、一个 `assets/screenshots/overview.png`。
- 图标与截图为原创或明确许可允许再分发的素材；视觉内容与本包实际功能对应，不引入第三方商标或素材。
- `icon` 声明为 `./icon.svg`；`files` 覆盖 `icon.svg`、`screenshots.json` 与 `assets`；`screenshots.json` 条目为包内相对路径并指向真实文件。
- 不改宿主对展示元信息的读取逻辑，不新增图片处理脚本。

**Dependencies**
- 入向：`scripts/check-repo.mjs` 的 `R-1-CM-RT-10/16` 判据（P0），文件系统（P0）。
- 外部：视觉素材由项目设计渠道产出或由用户提供（P1），不涉及 npm 依赖。

**Contracts**：State

**Implementation Notes**
- 图标为单文件 SVG（`viewBox` 内联，无外部 URL 引用），大小 ≤256 KiB；建议简洁的 64×64 单色/双色几何符号，逐包语义区分。
- 截图每包 1 条（`{ "screenshots": ["assets/screenshots/overview.png"] }`），满足 1–8 条要求；`png` 为原创主界面示意或实机截图，像素内容随包功能。
- 若未来需要更多截图，可在 1–8 条范围内追加并同步 `assets/screenshots/` 文件；本轮固定 1 条。

#### Package Copy & Locale

| 字段 | 细节 |
| --- | --- |
| Intent | 让 `description`、中英 locale 元数据准确公开且三处对齐 |
| Requirements | 4.1, 4.2, 4.3 |

**Responsibilities & Constraints**
- `package.json.description` 与 `locale/en.json.meta.description` 逐字等于逐包文案表的英文句；`locale/zh.json.meta.description` 等于对应中文句。
- `meta.title` 保持现值（成本面板/Cost panel、Figma MCP、工作树/Worktree、Open Design MCP、在编辑器中打开/Open in editor、提示词库/Prompt library、声音提醒/Sound notifications、界面增强/UI enhancements）。
- 不出现 `Private`、`local-only` 等私有或本地限定表述。
- 同步更新 8 份 `tests/locale-meta.spec.ts` 的精确期望（常量或内联 `toBe`），保留结构与其余断言。

**Dependencies**
- 入向：既有 locale JSON（P0）、`packages/<pkg>/tests/locale-meta.spec.ts`（P0）、`vitest` 配置（P1）。
- 出向：无。

**Contracts**：State

**Implementation Notes**
- 文案修改只改 `meta.description` 与 `description`；若测试以 `toEqual({ meta: EXPECTED_*_META })` 断言，则只更新常量中 `description` 字段，保持 `{ meta: { title, description } }` 形状。
- 不能放宽或删除 locale 断言来绕过旧文案；必须把断言更新为新文案并保持原有非空/清单断言。

#### Todo Registry

| 字段 | 细节 |
| --- | --- |
| Intent | 登记单图详情页延后与 README 合并两条待办 |
| Requirements | 5.1, 5.2, 5.3 |

**Responsibilities & Constraints**
- 新增两个 `docs/todo/<日期>-<主题>.md`；文件名、前四行状态头、状态值、类型、编号骨架均满足 `R-1-CM-DOC-9`。
- 不修改或删除既有 `docs/todo` 条目；不把条目写成 README 或规则条款。
- 两条登记采用 `已裁决` + `承接`，落点写 `无（理由）`。

**Dependencies**
- 入向：`scripts/check-repo.mjs` 的 `todo` 段（P0）、`docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-9`（P1）。

**Contracts**：Document

**Implementation Notes**
- 两个文件的具体路径、状态头与二级标题见 Data Models 的 Todo 契约；完成后跑 `node scripts/check-repo.mjs todo` 零命中。
- 正文说明标准档/完整档差异（含 `meta.detail` 与 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单图详情页）与 README 合并收口条件；只陈述事实，不重复 README 内容。

## Data Models

### Package Manifest Contract

**公共字段（8 个非共享插件包）**

| 字段 | 目标值 / 规则 |
| --- | --- |
| `private` | `true`（保持不变） |
| `license` | `"MIT"` |
| `repository` | `{ "type": "git", "url": "git+https://github.com/heavenzhen999/dsh-plugins.git", "directory": "packages/<pkg>" }` |
| `homepage` | `https://github.com/heavenzhen999/dsh-plugins/tree/master/packages/<pkg>#readme` |
| `keywords` | 逐包关键词表（非空字符串数组） |
| `publishConfig` | `{ "access": "public", "registry": "https://registry.npmjs.org/" }` |
| `engines` | `{ "dsh": ">=0.2.2-rc.2 <0.3.0", "node": "^22.19.0 || >=24.0.0" }`（`node` 用现有值） |
| `dsh.manifestVersion` | `1` |
| `dsh.client.platform` | `"web"`（保持不变） |
| `dsh.engines` | 删除整个字段 |
| `exports` | 保留 `.`、`./client`、`./locale/*.json`、`./package.json`；删除 `./src/*` |
| `files` | 既有条目 + `LICENSE` + `icon.svg` + `screenshots.json` + `assets`（已含 `assets` 的包不重复） |
| `icon` | `"./icon.svg"` |
| `description` | 逐包文案表英文句（与 `locale/en.json` 的 `meta.description` 逐字相同） |

**逐包文案与关键词表**

| 包目录 | `description` = `locale/en.json` `meta.description` | `locale/zh.json` `meta.description` | `keywords` |
| --- | --- | --- | --- |
| `dsh-cost-panel` | `Read-only LLM provider balance and session cost panel for DeepSeek Harness Web GUI: sidebar quota bars for each configured instance, a settings page, and the session_usage and cost_route_pick tools.` | `DeepSeek Harness Web GUI 的只读 LLM 服务商余额与会话成本面板：按配置实例在侧栏显示额度条，提供配置页与 session_usage、cost_route_pick 工具。` | `["dsh", "dsh-plugin", "deepseek-harness", "cost", "usage", "balance", "provider"]` |
| `dsh-figma-mcp` | `Read and write the Figma canvas through the Figwright bridge on this machine: five figma_* tools, a connection test, and a status card, with no Personal Access Token required.` | `通过本机 Figwright 桥读写 Figma 画布：提供 5 个 figma_* 工具、连接测试与状态卡，无需 Personal Access Token。` | `["dsh", "dsh-plugin", "deepseek-harness", "figma", "mcp", "design"]` |
| `dsh-git-worktree` | `Task-scoped git worktrees for DeepSeek Harness: isolated checkouts under the repository's .dsh/worktree/ directory, a durable per-repo manifest, and manual bring-back, finish, and remove actions.` | `DeepSeek Harness 的任务级 git worktree 隔离：在仓库 .dsh/worktree/ 目录下为每个任务创建独立 checkout，维护持久化清单，并由用户手动执行 bring-back、finish 与 remove。` | `["dsh", "dsh-plugin", "deepseek-harness", "git", "worktree"]` |
| `dsh-open-design-mcp` | `Connect the Open Design MCP server running on this machine to DeepSeek Harness sessions: parse and register pasted configuration, probe the endpoint, and test the connection from the settings card.` | `把本机 Open Design 的 MCP 服务器接入 DeepSeek Harness 会话：解析并即时注册粘贴的配置，自动探测端点，并在设置卡中测试连接。` | `["dsh", "dsh-plugin", "deepseek-harness", "open-design", "mcp", "design"]` |
| `dsh-open-in-editor` | `Open the session workspace in editors detected on this machine: an open menu in the session header, editor rows in workspace menus, and an icon endpoint for the built-in editor roster.` | `在会话头部提供打开菜单，并在工作区行菜单注入编辑器行：把会话工作区交给本机检测到的编辑器打开，内置编辑器名册并提供图标端点。` | `["dsh", "dsh-plugin", "deepseek-harness", "editor", "ide", "workspace"]` |
| `dsh-prompt-hub` | `Prompt library for DeepSeek Harness: a composer-side prompt button, an in-conversation overlay panel, and clip-to-library, with prompts stored through the host route.` | `DeepSeek Harness 的提示词库：输入框旁的提示词按钮、会话内浮层面板与选中文本剪藏，词库数据经本机 host 路由落盘。` | `["dsh", "dsh-plugin", "deepseek-harness", "prompt", "library", "clipboard"]` |
| `dsh-session-notification` | `Session event audio notifications for DeepSeek Harness Web GUI: play bundled voice clips when the session tree becomes idle, asks a question, or requests approval.` | `DeepSeek Harness Web GUI 的会话事件声音提醒：在会话树全部空闲、向你提问或请求授权时播放包内语音。` | `["dsh", "dsh-plugin", "deepseek-harness", "notification", "sound", "audio"]` |
| `dsh-ui-plus` | `DeepSeek Harness Web GUI enhancements: a more compact sidebar expanded layout, a session header model badge copied on click, and a two-row settings card.` | `DeepSeek Harness Web GUI 增强：收紧侧边栏展开态布局，在会话头显示模型徽章（点击复制），并提供两行设置卡。` | `["dsh", "dsh-plugin", "deepseek-harness", "ui", "sidebar", "theme"]` |

### Asset and License Contracts

- **`icon.svg`**：位于 `packages/<pkg>/icon.svg`；单文件 SVG，含 `viewBox`，无外部 URL / 位图嵌入；大小 ≤256 KiB；原创或明确许可再分发；视觉主题对应该插件功能。
- **`screenshots.json`**：位于 `packages/<pkg>/screenshots.json`，内容固定为 `{ "screenshots": ["assets/screenshots/overview.png"] }`（对象形态，1 条）。
- **截图文件**：`packages/<pkg>/assets/screenshots/overview.png`，真实存在、PNG 格式、原创或明确许可再分发；`files` 的 `assets` 条目覆盖该文件。
- **`LICENSE`**：根与 8 个包根内容一致，使用标准 MIT 文本，版权行为 `Copyright (c) 2026 Chen Zhen`；文件只含 MIT 正文，不附加额外声明。

### Todo Registry Contract

**`docs/todo/20261217-插件单图详情页延后.md`**
- 前四行：
  - `# 已裁决：插件单图详情页延后`
  - 空行
  - `> 状态：**已裁决**（2026-12-17：本轮采用标准档，完整档单图详情页留待后续）`
  - `> 类型：承接 ｜ 落点：无（完整档未立 spec）`
- 二级标题从 `## 1 标准档与完整档差异`、`## 2 后续承接` 连续编号；正文写明：标准档 = `icon.svg` + `screenshots.json` + `locale` 的 `meta.title`/`meta.description`；完整档 = `meta.detail` 指向 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单行图片 Markdown 并把 `docs` 加入 `files`；完整档留待后续 spec。

**`docs/todo/20261217-README合并待收口.md`**
- 前四行：
  - `# 已裁决：README 合并待收口`
  - 空行
  - `> 状态：**已裁决**（2026-12-17：README 本体不在此轮修改，待外部编写的 README 合并时收口）`
  - `> 类型：承接 ｜ 落点：无（待外部 README 交付后合并）`
- 二级标题从 `## 1 待承接内容`、`## 2 收口判据` 连续编号；正文写明：仓库根 `README.md` 与 8 个包 `README.md` 的公开使用/安装说明待合并；合并后复核与 `package.json` / `locale` 元数据无矛盾且 `pnpm check:all` 通过。

## Error Handling

### Error Strategy

本 feature 无运行时错误面；错误处理集中在改造后的验证阶段：门禁/测试/打包任一步失败，按失败消息定位到对应包与文件修复后重跑，不通过放宽规则、删断言或改 `scripts/**` 绕过。

### Error Categories and Responses

| 失败面 | 触发 | 响应 |
| --- | --- | --- |
| `check-repo package-json` | 字段缺失/取值错、`exports` 多键、`files` 非法、图标或 `screenshots.json` 违规、locale/描述未对齐 | 按 `R-1-CM-RT-2/8/10/16` 消息定位到 `packages/<pkg>/package.json` 或 `screenshots.json`，修改对应字段/文件 |
| `check-repo root` | 根 `LICENSE` 缺失 | 创建根 `LICENSE` |
| `check-repo todo` | 两条登记文件名、状态头、编号或落点不符 | 按 `R-1-CM-DOC-9` 消息修正登记格式 |
| `locale-meta.spec.ts` | 文案改动后旧精确断言失败 | 仅将期望文案更新为新文案表值并保持其余断言 |
| `pnpm pack` 检查 | tarball 缺 `LICENSE`/`icon.svg`/`screenshots.json`/截图或含 `src/`、`tests/` | 修正 `files` 或对应文件；核对打包后的 `package.json` 无 `workspace:` 残留 |
| `pnpm check:all` | 任一步失败 | 修复失败项，重跑全量；不改规则面或 README 绕行 |

### Monitoring

无运行时监控。验证读取 `node scripts/check-repo.mjs package-json root`、`node scripts/check-repo.mjs todo`、`pnpm check:all` 与 `pnpm pack` 检查输出及退出码。

## Testing Strategy

- **包清单门禁**：对 8 个包修改后运行 `node scripts/check-repo.mjs package-json root`，应无 `R-1-CM-RT-2/8/10/11/16` 输出并返回退出码 0；确认 `files` 允许集、`exports` 键集、顶层 `engines.dsh`、`private: true`、`repository.directory` 等全部生效。
- **locale 与描述单测**：`pnpm -r test`（`pnpm check:all` 内包含）跑 8 份 `packages/<pkg>/tests/locale-meta.spec.ts`：断言新 `meta.description` 与 `meta.title`、`package.json.description` 与 locale 对齐、`exports['./locale/*.json']` 与 `files` 含 `locale`（更新断言值为文案表，不删除断言）。
- **docs/todo 格式门禁**：`node scripts/check-repo.mjs todo`，应无输出且退出码 0；人工核对两条登记内容覆盖 5.1 / 5.2。
- **打包内容验证**：先 `pnpm -r build`；再逐包执行 `pnpm -C packages/<pkg> pack --pack-destination <临时目录>` 并用 `tar -tzf` 检查 tarball 含 `lib/`、`locale/`、`cordis.patch.yml`、`README.md`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`，不含 `src/`、`tests/`；`tar -xzOf ... package/package.json` 不出现 `workspace:` 字符串（pnpm 打包会重写为 `0.16.0`）。
- **全量验收**：`pnpm check:all` 9 步全部通过、退出码 0；`git diff --name-only` 只含本 spec 允许的文件（无 `docs/standards/**`、`scripts/**`、`README.md`、`packages/dsh-plugin-shared/**`、版本或分支改动）。
- **人工/设计核对**：8 包文案与 `icon.svg` / 截图语义对应、无私有/local-only 表述、素材原创或可再分发；两条 `docs/todo` 内容准确覆盖标准档/完整档差异与 README 收口条件。
- **E2E/UI**：不适用（纯声明与静态资产变更，无运行时流程）；不新增测试文件。

## Supporting References (Optional)

- 公开字段与清单参考：`docs/plans/20261216-open-source-package-audit/调查报告.md`（§2.2、§4）。
- 规则判据：`scripts/check-repo.mjs` 的 `package-json` / `root` / `todo` 段与 `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-2/8/10/11/16`、`docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-9`。
