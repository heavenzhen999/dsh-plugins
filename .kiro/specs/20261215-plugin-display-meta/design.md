# 设计文档

## Overview

**Purpose**：为八个插件包补齐双语展示元数据（`meta.title` / `meta.description`）与包清单声明，使 DSH 宿主详情页显示设计稿中的名称与描述，而不是内部包名。
**Users**：查看 DSH 插件详情页的用户，以及维护八包元数据与测试的开发者。
**Impact**：新增八包共十六份 `locale/{zh,en}.json`，修改八包 `package.json` 的 `exports` 与 `files`，新增八份包级断言，并在 3081 实例完成中英文展示实测与打包清单复核。宿主与规则面均不改。

### Goals

- 八包提供非空、正确的 `meta.title` / `meta.description`（中文与设计稿逐字一致，英文标题 sentence case，open-design 描述为能力说明）。
- 八包 `package.json` 声明 `./locale/*.json` 导出映射并让 `files` 包含 `locale`，发布包包含两份 locale 文件。
- 包级断言守护元数据与清单对齐；`pnpm check:all` 9/9 通过。
- 宿主 3081 中英文详情页真实显示展示名与描述；12.2 / 12.3 回落按宿主行为记录。

### Non-Goals

- 不修改规则面条款、判据、宿主代码或设计稿。
- 不补插件图标 `./icon`、详情文档 `docs/DETAIL.*`、README、版本号 lockstep 与 `docs/limits/**`。
- 不新增强制所有包必须有展示名的门禁，不校验 meta 字段的通用格式。
- 不通过修改八包元数据来触发「未声明展示名/描述」回落分支。

## Boundary Commitments

### This Spec Owns

- 八个插件包 `packages/<pkg>/locale/zh.json` 与 `locale/en.json` 的内容与取值。
- 八个插件包 `package.json` 中 `exports["./locale/*.json"]` 与 `files` 的 `locale` 条目。
- 八份 `packages/<pkg>/tests/locale-meta.spec.ts` 元数据/清单断言。
- 打包清单与 3081 宿主展示验证证据，以及旧 spec 需求 12 的承接说明。

### Out of Boundary

- 规则面 `docs/standards/**`、`scripts/check-repo.mjs` 与 `docs/门禁规范.md`（已由 `20261215-locale-meta-gates` 完成）。
- DSH 宿主的元数据读取、回落与渲染实现（需求 4 的行为归宿主，本 spec 只记录实测/依据）。
- 插件图标、详情文档、README、`docs/limits/**`、版本号 lockstep。
- 设计稿 `~/Workspaces/open-design-workspace/dsh-plugins/` 的回写。
- 旧 spec `20261214-config-page-design-alignment` 的 `requirements.md` / `design.md` / `tasks.md` / `spec.json`。

### Allowed Dependencies

- 前驱规则面 spec `20261215-locale-meta-gates` 放行的 `./locale/*.json` 导出与 `files` 的 `locale` 项。
- 宿主插件元数据契约：读取导出的 `locale/*.json`，`en.json` 为英文入口、`zh.json` 为中文；`meta.title` 缺失回落包名，`meta.description` 缺失不渲染空行。
- 既有测试环境：各包 `vitest`、`node:fs`、`node:path`；既有构建脚本与 `scripts/install-local.mjs` 本地安装链路。
- 验证环境：`DSH_HOME=~/.dsh-plugins-workspace` 下 profile `web` 的 3081 实例与浏览器控制能力（Chrome DevTools MCP）。

### Revalidation Triggers

- 宿主修改 locale 元数据入口/字段名（不再读 `meta.title` / `meta.description` 或不再从 `locale/*.json` 读取）。
- 规则面修改 `R-1-CM-RT-2` / `R-1-CM-RT-10` 对 locale 导出键或 `files` 的口径。
- 设计稿更改八包页头标题或描述。
- 包清单新增其他 locale 形态（如非 JSON 或子目录）。

## Architecture

### Existing Architecture Analysis

八个插件包各自是独立 npm 包，宿主从包导出的资源 JSON 读取展示元数据；包清单 `exports` / `files` 控制资源可见性与发布内容。既有包级测试在各包 `tests/` 下用 `node:fs` 读取 `package.json` 或资源文件；无共享元数据层。前驱规则面已允许 `./locale/*.json` 与 `files` 的 `locale`。本 feature 只需补齐数据文件、清单项与断言，不引入新模块。

### Architecture Pattern & Boundary Map

**Architecture Integration**：
- 选定模式：包内静态元数据资源 + 清单声明 + 包级只读断言；宿主负责读取与渲染。
- 领域/功能边界：数据面归各包 `locale/**`；清单面归各包 `package.json`；断言面归各包 `tests/locale-meta.spec.ts`；渲染与回落归宿主。
- 保留的既有模式：`exports` 中 `./src/*` 后的斜杠资源键、`files` 目录项、`node:fs` 读 JSON 的测试形态。
- 新组件的理由：无新组件，仅数据文件、清单项与测试文件。
- Steering 符合度：最小改动、不新增依赖、不改规则与宿主，符合 `AGENTS.md` 与 `docs/standards/1-common-测试形态.md`。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 元数据资源 | JSON（`locale/zh.json`、`locale/en.json`） | 宿主展示名与描述数据 | 无构建步骤 |
| 包清单 | `package.json`（Node ESM 包） | 导出映射与发布文件白名单 | 不改版本号 |
| 包级测试 | Vitest（已有）、`node:fs` | 断言元数据与清单对齐 | 不引入 jsdom |
| 打包检查 | `npm pack --dry-run --json` | 核对发布文件清单含 locale 文件 | 不改仓库 |
| 宿主实测 | DSH 3081（profile `web`）+ 浏览器 | 中英文详情页展示与回归核对 | 需构建与安装当前 worktree |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-cost-panel/
│   ├── locale/zh.json                 # 新增：成本面板中文元数据
│   ├── locale/en.json                 # 新增：成本面板英文元数据
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
├── dsh-figma-mcp/
│   ├── locale/zh.json                 # 新增：Figma MCP 中文元数据
│   ├── locale/en.json                 # 新增：Figma MCP 英文元数据
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
├── dsh-git-worktree/
│   ├── locale/zh.json                 # 新增：工作树中文元数据
│   ├── locale/en.json                 # 新增：工作树英文元数据
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
├── dsh-open-design-mcp/
│   ├── locale/zh.json                 # 新增：Open Design MCP 中文元数据（描述能力句）
│   ├── locale/en.json                 # 新增：Open Design MCP 英文元数据（描述能力句）
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
├── dsh-open-in-editor/
│   ├── locale/zh.json                 # 新增：在编辑器中打开中文元数据
│   ├── locale/en.json                 # 新增：在编辑器中打开英文元数据
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
├── dsh-prompt-hub/
│   ├── locale/zh.json                 # 新增：提示词库中文元数据
│   ├── locale/en.json                 # 新增：提示词库英文元数据
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
├── dsh-session-notification/
│   ├── locale/zh.json                 # 新增：声音提醒中文元数据
│   ├── locale/en.json                 # 新增：声音提醒英文元数据
│   ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
│   └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
└── dsh-ui-plus/
    ├── locale/zh.json                 # 新增：界面增强中文元数据
    ├── locale/en.json                 # 新增：界面增强英文元数据
    ├── package.json                   # 修改：exports 增 ./locale/*.json、files 增 locale
    └── tests/locale-meta.spec.ts      # 新增：locale 与清单断言
```

### Modified Files

- `packages/<pkg>/locale/zh.json`（8 个）— 新增中文 `meta.title` / `meta.description`，取值见 Data Models。
- `packages/<pkg>/locale/en.json`（8 个）— 新增英文 `meta.title` / `meta.description`，取值见 Data Models。
- `packages/<pkg>/package.json`（8 个）— `exports` 增加 `"./locale/*.json": "./locale/*.json"`；`files` 增加 `"locale"`。不改其他字段与版本号。
- `packages/<pkg>/tests/locale-meta.spec.ts`（8 个）— 新增包级断言，见 Testing Strategy。
- `.kiro/specs/20261215-plugin-display-meta/task-back/` — 验证与实测证据（打包检查、3081 量测、覆盖记录），不属产品代码。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 数据 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 八包各有双语 locale 且字段非空 | Locale Metadata Assets、Package Metadata Specs | `locale/{zh,en}.json` 结构、`meta.*` 非空断言 | 包级断言 |
| 1.2 | 中文标题/描述与稿面逐字一致 | Locale Metadata Assets、Package Metadata Specs | 数据表 zh 值 | 包级断言 |
| 1.3 | 英文标题 sentence case、描述非空对应 | Locale Metadata Assets、Package Metadata Specs | 数据表 en 值 | 包级断言 |
| 1.4 | open-design 描述不与标题相同 | Locale Metadata Assets、Package Metadata Specs | open-design 能力描述 | 包级断言 |
| 2.1 | exports 声明 ./locale/*.json | Package Manifest Entries | `exports["./locale/*.json"]` | 清单检查 |
| 2.2 | files 包含 locale | Package Manifest Entries | `files` | 清单检查 |
| 2.3 | 门禁不报 RT-2 / RT-10 | Package Manifest Entries、规则门禁 | `scripts/check-repo.mjs package-json` | 门禁运行 |
| 2.4 | 发布清单含两份 locale | Package Metadata Specs、打包检查 | `npm pack --dry-run --json` | 打包检查 |
| 3.1 | 宿主中文详情页显示展示名 | Host Metadata Resolution（宿主） | `locale/zh.json` `meta.title` | 3081 实测 |
| 3.2 | 宿主中文详情页显示描述且非空 | Host Metadata Resolution（宿主） | `locale/zh.json` `meta.description` | 3081 实测 |
| 3.3 | 宿主英文详情页显示英文展示名与描述 | Host Metadata Resolution（宿主） | `locale/en.json` `meta.*` | 3081 实测 |
| 4.1 | 未声明展示名回落包名 | Host Metadata Resolution（宿主） | 宿主回落规则 | 宿主行为记录 |
| 4.2 | 未声明描述不显示空行 | Host Metadata Resolution（宿主） | 宿主空描述处理 | 宿主行为记录 |
| 4.3 | 回落归宿主并记录 | 验收记录 | `task-back/validate-full.md` | 记录核对 |
| 5.1 | `pnpm check:all` 9/9 | 全部门禁 | `pnpm check:all` | 全量门禁 |
| 5.2 | 八包各有元数据/清单断言 | Package Metadata Specs | `tests/locale-meta.spec.ts` | 包级测试 |
| 5.3 | 改动只在功能面范围 | File Structure Plan | git diff 范围 | 提交前范围核对 |
| 5.4 | 旧 spec 需求 12 承接说明 | 验收记录 | 覆盖记录 | 文档记录 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| Locale Metadata Assets | 包内静态数据 | 承载八包双语展示名与描述 | 1.1, 1.2, 1.3, 1.4 | 宿主元数据契约（P0） | Data |
| Package Manifest Entries | 包清单 | 声明 locale 导出与发布文件项 | 2.1, 2.2, 2.3, 2.4 | 规则面放行口径（P0） | Config |
| Package Metadata Specs | 包级测试 | 断言 locale 内容与清单对齐 | 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.4, 5.2 | Vitest、`node:fs`（P0） | Test |
| Host Metadata Resolution | 宿主外部系统 | 读取 locale 并渲染详情页/回落 | 3.1, 3.2, 3.3, 4.1, 4.2, 4.3 | DSH 3081、浏览器（P0） | Runtime |

### 包内静态数据

#### Locale Metadata Assets

| 字段 | 细节 |
| ---- | ---- |
| Intent | 为宿主详情页提供中英文 `meta.title` 与 `meta.description` |
| Requirements | 1.1, 1.2, 1.3, 1.4 |

**Responsibilities & Constraints**

- 每包两份 JSON：`locale/zh.json`、`locale/en.json`，顶层结构固定为 `{"meta":{"title":string,"description":string}}`，UTF-8 无 BOM。
- 精确取值见下文 Data Models；中文与设计稿逐字一致（open-design 描述除外），英文标题 sentence case 且保留 `Figma MCP` / `Open Design MCP`。
- 不写空字符串；不添加额外键（避免宿主解析歧义）。

**Dependencies**

- 入向：宿主元数据契约（P0）— 只认 `./locale/*.json` 中的 `meta.title` / `meta.description`。
- 出向：`package.json` 导出与 `files`（P0）— 文件必须被导出并进入发布清单。

**Contracts**：Data

### 包清单

#### Package Manifest Entries

| 字段 | 细节 |
| --- | --- |
| Intent | 让 locale JSON 可被宿主解析并随发布包分发 |
| Requirements | 2.1, 2.2, 2.3, 2.4 |

**Responsibilities & Constraints**

- 八包 `exports` 增加 `"./locale/*.json": "./locale/*.json"`；位置在 `"./src/*"` 之后、`"./package.json"` 之前。
- 八包 `files` 增加 `"locale"`；不删除既有项，不加入 `src` / `tests`。
- 不改 `version`、`main`、`types`、产物键或其他字段。

**Dependencies**

- 入向：规则面 `R-1-CM-RT-2` / `R-1-CM-RT-10`（P0）— 键集与允许集已放行。
- 出向：Locale Metadata Assets（P0）— 目录存在时必须声明导出键。

**Contracts**：Config

### 包级测试

#### Package Metadata Specs

| 字段 | 细节 |
| --- | --- |
| Intent | 在每包内守护 locale 值、非空与清单对齐 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.4, 5.2 |

**Responsibilities & Constraints**

- 每包 `tests/locale-meta.spec.ts`：用 `node:fs` 读取 `package.json`、`locale/zh.json`、`locale/en.json`（`new URL(..., import.meta.url)`）。
- 断言：两份文件存在且可解析；`meta.title` / `meta.description` 为非空字符串；zh 标题与描述等于设计值；en 标题与描述等于设计值；open-design 的 zh 与 en 描述不等于标题（由精确值断言自然覆盖）；`exports["./locale/*.json"] === "./locale/*.json"`；`files` 包含 `"locale"`。
- 测试标题描述行为（避免 `should work` 类占位词）；不引入 jsdom 或跨包 import；不写文件、不联网。

**Dependencies**

- 入向：各包 `vitest` 配置与 `node:fs`（P0）；Locale Metadata Assets 与 package.json（P0）。

**Contracts**：Test

### 宿主外部系统

#### Host Metadata Resolution

| 字段 | 细节 |
| --- | --- |
| Intent | 宿主读取 locale 元数据并渲染详情页标题、描述与缺失时回落 |
| Requirements | 3.1, 3.2, 3.3, 4.1, 4.2, 4.3 |

**Responsibilities & Constraints**

- 宿主负责：`locale/en.json` 为入口、读 `meta.title` / `meta.description`；缺失标题回落包名；缺失描述不显示空行。
- 本 spec 不修改宿主代码，只在 3081 实例实测八包详情页（zh 与 en）并核对回落行为依据；无法取得宿主行为证据时如实标注 `MANUAL_VERIFY_REQUIRED`。

**Dependencies**

- 入向：Locale Metadata Assets 与 Package Manifest Entries（P0）— 经包导出解析。
- 出向：3081 实例与浏览器控制能力（P0）。

**Contracts**：Runtime

## Data Models

### Domain Model

- `LocaleMetadata`：每包两份，形如 `{ meta: { title: string; description: string } }`；`title` / `description` 均为非空字符串。
- 键和语言：`locale/zh.json` 为中文，`locale/en.json` 为英文；宿主按语言选择。

### Logical Data Model

**八包精确取值**（实现对每包两份 JSON 照此写入，测试照此断言）：

| 包 | `zh.json` `meta.title` | `zh.json` `meta.description` |
| --- | --- | --- |
| dsh-figma-mcp | `Figma MCP` | `通过本机 Figwright 桥读写 Figma 画布（不需要 Personal Access Token；需要 Figma 桌面版）` |
| dsh-open-design-mcp | `Open Design MCP` | `把本机 Open Design 的 MCP 服务器接进 DSH 会话，解析粘贴的配置文本并即时注册。` |
| dsh-session-notification | `声音提醒` | `主会话完成 / 向你提问 / 请求授权时播放提示音。` |
| dsh-ui-plus | `界面增强` | `侧栏展开态的几何与槽排布修正（logo 行、New Session 按钮、脚部动作槽「一插件一排」）` |
| dsh-open-in-editor | `在编辑器中打开` | `控制自建打开菜单的注册，以及工作区行菜单是否注入编辑器行。` |
| dsh-cost-panel | `成本面板` | `每个实例对应一份订阅，阈值各自一份。同一家 provider 可以有多个实例。` |
| dsh-prompt-hub | `提示词库` | `词库按钮的配置。` |
| dsh-git-worktree | `工作树` | `任务级 worktree 隔离设置` |

| 包 | `en.json` `meta.title` | `en.json` `meta.description` |
| --- | --- | --- |
| dsh-figma-mcp | `Figma MCP` | `Read and write the Figma canvas through the local Figwright bridge (no Personal Access Token needed; requires the Figma desktop app).` |
| dsh-open-design-mcp | `Open Design MCP` | `Connects the local Open Design MCP server to DSH sessions: parses pasted configuration text and registers it immediately.` |
| dsh-session-notification | `Sound notifications` | `Play a sound when the main session completes, asks you a question, or requests approval.` |
| dsh-ui-plus | `UI enhancements` | `Layout and slot geometry fixes for the sidebar expanded state (logo row, New Session button, footer action slots "one plugin per row").` |
| dsh-open-in-editor | `Open in editor` | `Controls registration of the built-in open menu and whether the workspace-row menu includes editor rows.` |
| dsh-cost-panel | `Cost panel` | `One subscription per instance, with its own threshold. The same provider can have multiple instances.` |
| dsh-prompt-hub | `Prompt library` | `Configuration for the prompt library button.` |
| dsh-git-worktree | `Worktree` | `Task-level worktree isolation settings.` |

### Data Contracts & Integration

- 包导出形态：`exports["./locale/*.json"] = "./locale/*.json"`；宿主按包名解析 `locale/en.json` 与 `locale/zh.json`。
- 发布文件：`files` 含 `"locale"`；打包后文件列表包含 `locale/zh.json` 与 `locale/en.json`。
- 版本与格式：UTF-8 JSON；无时间戳或动态字段。

## Error Handling

### Error Strategy

本 feature 无运行时业务逻辑；异常主要通过包级断言与验证命令暴露。缺少或格式错误的元数据会让对应包测试失败；清单缺失导出或 `files` 会让断言与门禁失败；宿主解析失败由其自身诊断承担，实测记录中如实报告。

### Error Categories and Responses

- 元数据文件缺失 / JSON 解析失败：包级测试失败，阻塞提交。
- `meta.title` 或 `meta.description` 为空或与设计值不一致：包级测试失败，修正文件。
- `exports` 缺 `./locale/*.json` 或目标错误 / `files` 缺 `locale`：`scripts/check-repo.mjs package-json` 报 `R-1-CM-RT-2` 或 `R-1-CM-RT-10`，包级断言同时失败。
- 发布清单缺少 locale 文件：打包检查结果不通过，核对 `files` 与文件落点。
- 宿主 3081 环境不可用或语言切换不可执行：验证记录标 `MANUAL_VERIFY_REQUIRED` 并说明缺口，不宣称通过。

### Monitoring

无运行时监控；验证依赖包级 `vitest`、`node scripts/check-repo.mjs package-json`、`npm pack --dry-run --json`、`pnpm check:all` 与 3081 DOM 读数记录。

## Testing Strategy

### 单元/包级断言

- `packages/<pkg>/tests/locale-meta.spec.ts`（八包各一份）：
  1. `locale/zh.json` 与 `locale/en.json` 存在、可解析，`meta.title` / `meta.description` 为非空字符串（需求 1.1）。
  2. 中文 `meta.title` / `meta.description` 等于设计表值（需求 1.2、1.4）。
  3. 英文 `meta.title` / `meta.description` 等于设计表值；open-design 描述不等于标题（需求 1.3、1.4）。
  4. `package.json` 的 `exports["./locale/*.json"]` 为 `./locale/*.json`，`files` 包含 `locale`（需求 2.1、2.2）。
- 命令：`pnpm -C packages/<pkg> test`（八包分别跑，`vitest run` 全包；八包合计）。

### 打包清单检查

- 对八包分别运行 `npm pack --dry-run --json --ignore-scripts`（在包目录），检查返回的 `files` 列表同时包含 `locale/zh.json` 与 `locale/en.json`（需求 2.4）；结果落 `task-back/`。
- 运行 `node scripts/check-repo.mjs package-json` 确认八包无 `R-1-CM-RT-2` / `R-1-CM-RT-10` 违规（需求 2.3）。

### 集成 / 宿主实测（3081）

- 构建八包并确保 3081 的 profile `web` 指向当前 worktree 产物（按既有 `install-local` 流程，重启该实例；不触碰 63823 实例）。
- 打开八个插件详情页，用 DOM 读数核对 `h1` 为设计表中文展示名、描述文本为设计表中文描述且非空（需求 3.1、3.2）；切换宿主显示语言为 English 后核对英文标题与描述（需求 3.3）。
- 需求 4.1 / 4.2 的回落行为不在八包上改元数据触发；核对宿主文档/实现或宿主已安装且无 locale 元数据的条目，并在验收记录中标注为宿主行为；无法实测时标注依据与 `MANUAL_VERIFY_REQUIRED`（需求 4.1–4.3）。
- 核对控制台无元数据诊断报错，页面无意外回落到包名。

### 收尾验证

- 运行 `pnpm check:all` 确认 9/9 通过（需求 5.1）。
- 核对 `git diff` 仅涉及八个包的 `locale/**`、`package.json`、`tests/locale-meta.spec.ts` 与本 spec 证据文档，不含 `docs/standards/**`、`scripts/**` 或宿主代码（需求 5.3）。
- 验收记录中注明旧 spec `20261214-config-page-design-alignment` 需求 12 由本 spec 承接（需求 5.4）。
