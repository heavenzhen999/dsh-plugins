# 需求文档

## 引言

本 spec 为 8 个插件包（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`）补齐开源发布所需的发布元数据、许可证、图标与截图清单、功能描述文案与待办登记，使各包在保留 `private: true` 防误发的前提下满足规则面 `20261216-package-manifest-gates` 的 `package.json` 与根目录门禁，并完成发布前的打包与门禁验证。本 spec 不执行实际发布，不改 README 本体，不改规则面或宿主代码。

## 边界上下文（可选）

- **范围内**：8 个插件包的 `package.json` 发布字段与 `exports` / `files` 清单、`package.json` 的 `description` 与 `locale/{en,zh}.json` 的 `meta` 文案；仓库根与 8 个包目录各一份 MIT `LICENSE`；8 个包的图标文件与 `screenshots.json`；`docs/todo/` 两条待办登记；不发布的打包与门禁验证。
- **范围外**：实际 `npm publish`、GitHub Release、dshmarket 与 awesome-dsh-plugin 收录动作；README 本体改写与合并；`meta.detail` 与 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单图详情页；版本号变更（保持 `0.16.0`）；默认分支变更（保持 `master`）；`dsh-plugin-shared` 的发布化（保持 `private: true` 与现有清单）；规则面文件、宿主与上游代码改动；源码导出或 `files` 纳入 `src` / `tests`。
- **相邻期望**：上游规则面 spec `20261216-package-manifest-gates` 已落地 `R-1-CM-RT-2/8/10/11/16` 判据；本 spec 的包清单与资产按该判据通过扫描。真正发布时再另立 spec 解除 `private: true` 并执行发布与市场收录；单图详情页与 README 合并由 `docs/todo/` 登记承接。

## 需求

### 需求 1：8 个插件包的发布清单字段

**目标：** 作为发布维护者，我希望 8 个插件包具备统一、可被门禁识别的开源发布元数据，以便在真正发布前通过扫描并保持防误发状态。

#### 验收标准

1. 当检查任一插件包的 `package.json` 时，该清单应当保持 `private: true`，且 `license` 为 `"MIT"`。
2. 当检查任一插件包的 `repository` 时，其 `url` 应当为 `git+https://github.com/heavenzhen999/dsh-plugins.git`，`directory` 应当为 `packages/<该包目录名>`。
3. 当检查任一插件包的 `homepage` 与 `keywords` 时，`homepage` 应当为非空 `https://` 地址，`keywords` 应当为非空字符串数组且元素均为非空字符串。
4. 当检查任一插件包的 `publishConfig` 时，应当同时声明 `access: "public"` 与 `registry: "https://registry.npmjs.org/"`。
5. 当检查任一插件包的 `dsh` 清单字段时，应当包含 `manifestVersion: 1` 与 `client.platform: "web"`。
6. 当检查任一插件包的兼容范围声明时，`engines.dsh` 应当位于顶层并声明全仓统一范围 `>=0.2.2-rc.2 <0.3.0`，且不存在 `dsh.engines` / `dsh.engines.dsh` 嵌套字段。
7. 当检查任一插件包的 `exports` 时，应当只包含产物入口键（`.`，双侧包另含 `./client`）、`./package.json` 与按需的 `./locale/*.json`，且不包含 `./src/*`。
8. 当检查任一插件包的 `files` 时，应当保留既有运行与展示条目（`lib`、`locale`、`cordis.patch.yml`、`README.md` 等），且不包含 `src` 或 `tests`。

### 需求 2：MIT 许可证文件

**目标：** 作为发布维护者，我希望仓库根与每个插件包目录都带有 MIT 许可证和一致的版权行，以便公开使用条款完整且随包分发。

#### 验收标准

1. 当检查仓库根目录时，应当存在 `LICENSE` 文件，内容为 MIT 许可证并包含版权行 `Copyright (c) 2026 Chen Zhen`。
2. 当检查任一插件包目录时，应当存在包根 `LICENSE` 文件，内容为 MIT 许可证并包含版权行 `Copyright (c) 2026 Chen Zhen`。
3. 当检查任一插件包的 `files` 时，应当直接包含 `LICENSE` 条目。

### 需求 3：图标与截图清单

**目标：** 作为插件使用者，我希望每个插件包提供可展示的图标与市场截图清单，以便在宿主与市场正确识别并预览插件。

#### 验收标准

1. 当检查任一插件包的 `package.json` 时，应当存在顶层 `icon` 字段，值为包内图标文件的相对路径（非空字符串）。
2. 当检查 `icon` 指向的文件时，该文件应当存在于包目录内，扩展名为 SVG / PNG / JPEG / WebP 之一，大小不超过 256 KiB。
3. 当检查任一插件包的 `files` 时，图标文件应当被 `files` 覆盖（直接条目或所在目录条目）。
4. 当检查任一插件包目录时，应当存在 `screenshots.json`，内容为裸数组或 `{ "screenshots": [...] }`，含 1–8 个非空字符串条目。
5. 当检查 `screenshots.json` 的每个条目时，该条目应当为非空字符串，且要么是位于包目录内并指向存在文件的相对路径，要么是 GitHub 托管的 `https://` 绝对地址。
6. 当检查仓库内的图标与截图素材时，这些素材应当为原创或明确许可允许再分发的素材。

### 需求 4：包描述与 locale 展示文案

**目标：** 作为插件使用者，我希望每个插件包的英文描述与中英文 locale 元数据准确、公开且相互对齐，以便在宿主与市场了解插件的实际功能。

#### 验收标准

1. 当检查任一插件包的 `description` 时，应当为非空英文功能说明，句末带句号，且不含 `Private`、`local-only` 等私有或本地限定表述。
2. 当检查任一插件包的 `locale/en.json` 与 `locale/zh.json` 时，两者的 `meta.title` 与 `meta.description` 应当非空，分别用英文与中文准确陈述该插件当前功能，且不含私有或本地限定表述。
3. 当对照同一插件包的 `description`、`locale/en.json` 与 `locale/zh.json` 的 `meta` 时，三者应当指向同一当前功能，英文与中文文案相互对齐。

### 需求 5：docs/todo 待办登记

**目标：** 作为维护者，我希望把延后的单图详情页与 README 合并登记为待办，以便后续收口有可追踪记录且符合既有登记格式。

#### 验收标准

1. 当查看 `docs/todo/` 时，应当存在一条登记，记录当前采用标准档（含图标与 `screenshots.json`）与完整档的差异，并将 `meta.detail` + `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单图详情页留待后续处理。
2. 当查看 `docs/todo/` 时，应当存在一条登记，记录 README 本体待外部编写的 README 合并后收口。
3. 当检查这两条登记时，应当符合 `docs/todo/` 既有登记格式（`<YYYY-MM-DD>-<主题>.md` 文件名、状态头与编号骨架），且不产生 `R-1-CM-DOC-9` 违规。

### 需求 6：门禁、打包与范围验证

**目标：** 作为发布维护者，我希望本 spec 的改动通过全量门禁与打包检查，以便在真正发布前确认清单与资产完整、范围未越界。

#### 验收标准

1. 当运行 `pnpm check:all` 时，全部门禁步骤应当通过并返回退出码 0。
2. 当运行 `node scripts/check-repo.mjs package-json root` 时，8 个插件包与仓库根应当不产生 `R-1-CM-RT-2`、`R-1-CM-RT-8`、`R-1-CM-RT-10`、`R-1-CM-RT-11`、`R-1-CM-RT-16` 违规并返回退出码 0。
3. 当对任一插件包执行构建与打包检查时，打包内容应当包含 `lib`、`locale`、`cordis.patch.yml`、`README.md`、`LICENSE` 与图标文件，不包含 `src`、`tests` 或 `workspace:` 协议残留。
4. 当检查本 spec 的交付时，README 本体、规则面文件、`dsh-plugin-shared` 发布化与任何实际发布动作应当均未被改动或执行。
