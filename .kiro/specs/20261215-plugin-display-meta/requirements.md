# 需求文档

## 引言

本 spec 为八个插件补齐展示元数据（`locale/zh.json` 与 `locale/en.json` 的 `meta.title` / `meta.description`），在各自 `package.json` 声明 `./locale/*.json` 导出与 `files` 的 `locale` 目录项，并补齐断言与宿主实测。展示名的中文文案以设计稿为准，英文标题按宿主文档的 sentence case 口径书写；`dsh-open-design-mcp` 的描述改为一句真实能力说明。宿主对「未声明展示名回落包名」与「未声明描述不显示空行」的行为由宿主负责，本 spec 只做实测记录。

## 边界上下文（可选）

- **范围内**：八包 `locale/zh.json`、`locale/en.json`；八包 `package.json` 的 `exports` 与 `files`；locale 元数据的包级断言；打包清单检查；宿主 3081 实测与验收证据；旧 spec 需求 12 承接说明。
- **范围外**：规则面条款与 `scripts/check-repo.mjs` 判据（前驱 spec `20261215-locale-meta-gates` 已放行）；宿主代码修改；插件图标 `./icon`、详情文档 `docs/DETAIL.*` 与 README；设计稿修改；版本发布、`docs/limits/**` 与 README 版本 lockstep；旧 spec 规格产物改写。
- **相邻期望**：前驱规则面 spec `20261215-locale-meta-gates` 已允许 `./locale/*.json` 导出键与 `files` 的 `locale` 目录项；本 spec 不改规则面与判据，只消费该口径。

## 需求

### 需求 1：八包声明双语展示名与描述

**目标：** 作为查看插件详情页的人，我希望在中文与英文环境下看到该插件正式的展示名与描述，以便确认打开的是哪个插件、了解它的用途。

#### 验收标准

1. 八个插件包都应当提供 `locale/zh.json` 与 `locale/en.json`，且每个文件都包含非空字符串的 `meta.title` 与 `meta.description`。
2. 八个插件包的 `locale/zh.json` 的 `meta.title` 与 `meta.description` 应当与设计稿包详情页的标题和描述逐字一致（`dsh-open-design-mcp` 的描述按第 4 项处理）。
3. 八个插件包的 `locale/en.json` 的 `meta.title` 应当采用 sentence case 书写并保留专有名称 `Figma MCP` 与 `Open Design MCP`；`meta.description` 应当为非空英文说明并与中文描述对应。
4. 当插件为 `dsh-open-design-mcp` 时，其 `locale/zh.json` 与 `locale/en.json` 的 `meta.description` 应当是一句描述该插件实际能力的说明，不得与 `meta.title` 逐字相同。

### 需求 2：包清单声明 locale 导出并纳入打包

**目标：** 作为发布插件包的人，我希望 locale 元数据随包导出并进入发布文件清单，以便宿主安装后能读取展示元数据。

#### 验收标准

1. 八个插件包的 `package.json` 的 `exports` 都应当声明 `./locale/*.json` 且映射到 `./locale/*.json`。
2. 八个插件包的 `package.json` 的 `files` 都应当包含 `locale`。
3. 当规则面门禁检查这八个包的 `package.json` 时，应当不产生 `R-1-CM-RT-2` 与 `R-1-CM-RT-10` 违规。
4. 当对八个包执行打包清单检查时，每个包的清单都应当包含其 `locale/zh.json` 与 `locale/en.json`。

### 需求 3：宿主详情页显示展示名与描述

**目标：** 作为在 DSH 中浏览插件列表的人，我希望插件详情页展示设计稿中的中文名称与描述，而不是内部包名，以便直接看懂每个插件是什么。

#### 验收标准

1. 当在宿主 3081 打开八个插件包之一的详情页时，页面标题应当显示设计稿中的中文展示名，而不是内部条目 id 或包名。
2. 当详情页展示该插件的描述时，应当显示与设计稿一致的中文描述且不为空行。
3. 当宿主语言切换为英文时，详情页应当显示对应英文展示名与英文描述。

### 需求 4：缺失元数据时按宿主规则回落

**目标：** 作为维护本仓元数据的人，我希望确认宿主在插件未声明展示名或描述时的回落行为符合需求 12.2 与 12.3，以便知道本仓需要提供什么、由宿主承担什么。

#### 验收标准

1. 当插件未声明 `meta.title` 时，宿主详情页应当回落到显示包名。
2. 当插件未声明 `meta.description` 时，宿主详情页应当不显示空的描述行。
3. 上述两条回落行为应当由宿主承担，并在本 spec 的验收记录中标注为宿主行为（本仓八个插件均声明展示名与描述，不通过改元数据触发这两条分支）。

### 需求 5：断言、门禁与改动边界

**目标：** 作为评审和维护这批元数据的人，我希望断言与门禁能持续守护元数据与清单的对齐，并确认本次改动没有越出功能面边界。

#### 验收标准

1. 当完成本 spec 改动后，`pnpm check:all` 应当 9/9 通过。
2. 八个插件包各自应当有断言覆盖：`locale/zh.json` 与 `locale/en.json` 存在、`meta.title` / `meta.description` 非空，且与 `package.json` 的 `exports` / `files` 声明对齐。
3. 本 spec 的改动应当只涉及八个包的 `locale/**`、八个包的 `package.json`、包级断言文件与验证记录，不修改 `docs/standards/**`、`scripts/**` 或宿主代码。
4. 旧 spec `20261214-config-page-design-alignment` 需求 12 的覆盖缺口应当在本 spec 的验收记录中注明由本 spec 承接。
