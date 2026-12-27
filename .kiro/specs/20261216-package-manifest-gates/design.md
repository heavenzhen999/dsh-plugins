# 设计文档

## Overview

**Purpose**：修订 package.json 相关的四条规则并把公开准备所需的字段、文件与资产校验纳入 `pnpm check:repo`，让 8 个插件的公开清单在进入发布准备阶段时能被门禁准确判定。
**Users**：维护本仓规则与门禁的人，以及后续功能面 spec `20261216-plugin-publish-metadata` 的实现者。
**Impact**：更新 `R-1-CM-RT-2/8/10/11`，新增 `R-1-CM-RT-16` 发布结构扫描条款与 `scripts/check-repo.mjs` 判据，并同步 `docs/standards/README.md` 与 `docs/门禁规范.md`；不改 `packages/**`、`docs/todo/**`、任何资产或发布动作。

### Goals

- 公开导出键集移除 `./src/*`，保留产物入口、`./package.json` 与按需 `./locale/*.json`，并维持共享库直出 `./src/**` 的既有口径。
- `files` 允许公开清单所需的 `LICENSE`、`icon.svg`、`screenshots.json`；仓库根白名单放行 `LICENSE`。
- `engines.dsh` 改以顶层为唯一口径，禁止 `dsh.engines`。
- 新增 `R-1-CM-RT-16`，扫描 8 个非共享插件包的发布字段、`private: true`、MIT、仓库地址、首页/关键词/发布配置、manifest/platform、图标、LICENSE 与 `screenshots.json`，并检查根 `LICENSE`。
- 条款、判定方式、负例复验、索引与归属表同批同步；最终分支 `pnpm check:all` 9/9。

### Non-Goals

- 不修改 8 个包的实际 `package.json`，不写 MIT `LICENSE`、图标、`screenshots.json`，不写 `docs/todo`。
- 不执行 npm publish、GitHub Release、dshmarket / awesome-dsh-plugin 收录，也不改版本号或默认分支。
- 不改 README 本体，不做 `meta.detail` / `docs/DETAIL*.md` 单图详情页。
- 不改宿主代码、界面、运行期逻辑或 `dsh-plugin-shared` 的公开化。

## Boundary Commitments

### This Spec Owns

- `docs/standards/1-common-工程基线.md` 中 `R-1-CM-RT-2/8/10/11` 的条款、判定方式、负例复验，以及新增 `R-1-CM-RT-16` 的条款、判定方式、负例复验。
- `scripts/check-repo.mjs` 的 `package-json` 段与 `root` 段中承载上述条款判定的代码：`checkPackageJson()`、`checkPublishManifest()`、`checkDshEngines()`、`checkRoot()` 及局部路径/清单辅助函数。
- `docs/standards/README.md` 的 `R-1-CM-RT-` 区间与范围描述；`docs/门禁规范.md` §1 中 `R-1-CM-RT-` 归属行的状态说明。
- 规则面注入式负例复验与最终 9/9 验收证据（文字记录于各条款的负例复验段）。

### Out of Boundary

- 8 个插件包 `package.json` 的字段落地、locale / package 描述文案、根与包内 `LICENSE` 文件、图标文件、`screenshots.json` 文件（由 `20261216-plugin-publish-metadata` 承接）。
- 任何实际发布行为、市场条目提交、版本 bump、分支改名。
- README 改写、单图详情页、宿主与客户端界面代码。
- 现有门禁段之外的新脚本、新段、新依赖或新测试文件。

### Allowed Dependencies

- 既有 `scripts/check-repo.mjs` 的 `add(条款编号, 文件, 消息)` 报告器、`SEGMENTS` 入口与 `packages` 列表。
- `scripts/lib/repo.mjs` 的既有助手：`dirExists()`、`fileExists()`、`hasClientHalf()`、`readText()`、`readJson()`、`listPackages()`、`listTrackableFiles()`、`REPO_ROOT`。
- Node 内置模块：`node:fs`（现有 `readdirSync`，另需 `statSync`）、`node:path`（现有 `join` / `posix` / `resolve`，另需 `relative` / `isAbsolute`）。
- 既有规则文档：`docs/规范维护.md`、`docs/门禁规范.md`、`docs/standards/README.md`、`docs/standards/1-common-工程基线.md`。无新增第三方依赖。

### Revalidation Triggers

- 宿主对 `icon` 的相对路径、媒体类型或 256 KiB 上限规则变化。
- 市场 `screenshots.json` 的顶层结构、数量上限（1–8）或图片托管域名规则变化。
- 顶层 `engines.dsh` 的宿主读取口径变化，或全仓统一兼容范围调整。
- 插件包形态分档（`isShared`、`hasClientHalf`）或 `exports` / `files` 允许集变化。
- 新增或删除插件包、共享库发布化，或发布阶段解除 `private: true`。

## Architecture

### Existing Architecture Analysis

`scripts/check-repo.mjs` 是仓库的唯一静态结构门禁脚本，`package-json` 段由 `checkPackageJson()` 实现，遍历 `packages`（含共享库）并调用 `checkDshEngines()`；`root` 段由 `checkRoot()` 实现，检查根文件与根目录白名单。所有规则违规经 `add(条款编号, 文件, 消息)` 收集并统一按 `<文件>[:<行>]: <条款编号>: <消息>` 输出，退出码由脚本主流程按违规总数决定。

### Architecture Pattern & Boundary Map

- **选定模式**：在既有门禁函数内扩展局部校验，不新增模块、段或命令。
- **边界划分**：规则文本归 `docs/standards/1-common-工程基线.md`；索引与归属登记归 `docs/standards/README.md`、`docs/门禁规范.md`；可执行判据归 `scripts/check-repo.mjs`；三者同一规则提交同步。
- **保留的既有模式**：`expectedKeys` 分档、产物键 `types` / `default` 双键循环、`allowed` 白名单循环、`add()` 收集与一行一违规输出、`package-json` / `root` 段注册。
- **新增代码的理由**：发布字段较多，拆出 `checkPublishManifest()` 与少量路径/清单局部辅助函数保持可读；不引入独立模块或抽象接口。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 门禁脚本 | Node.js ESM（`scripts/check-repo.mjs`） | 执行 package.json 与根目录规则判定 | 仅新增 Node 内置 `node:fs` / `node:path` 导入，无新依赖 |
| 规则文档 | Markdown（`docs/standards/**`） | 承载条款、判定方式、负例复验与索引 | 受 `check-standards` 元断言检查 |
| 门禁登记 | `docs/门禁规范.md` | 登记 `R-1-CM-RT-` 承载载体与状态 | 沿用已有族行，不新增行 |
| 验证 | `node scripts/check-repo.mjs`、`node scripts/check-standards.mjs`、`pnpm check:all` | 负例复验与最终验收 | 输出 ≤40 行 + 退出码 |

## File Structure Plan

### Directory Structure

```text
docs/
├── standards/
│   ├── 1-common-工程基线.md   # 修改：RT-2/8/10/11 改写 + 新增 RT-16 条款/判定方式/负例复验
│   └── README.md              # 修改：RT 族区间与描述同步到 R-1-CM-RT-16
└── 门禁规范.md                # 修改：RT 族归属行状态说明补 RT-16 判据
scripts/
└── check-repo.mjs             # 修改：checkPackageJson / checkDshEngines / checkRoot 的判据与局部辅助
```

### Modified Files

- `docs/standards/1-common-工程基线.md` — 改写 `R-1-CM-RT-2`（移除 `./src/*` 必齐与允许项，保留 locale 与产物键口径）、`R-1-CM-RT-8`（顶层 `engines.dsh` 与禁止 `dsh.engines`）、`R-1-CM-RT-10`（允许 `LICENSE`、`icon.svg`、`screenshots.json`）、`R-1-CM-RT-11`（根白名单加 `LICENSE`）；在文末追加 `R-1-CM-RT-16` 条款、判定方式与负例复验；保留既有修订括注与历史原口径，不删除历史追溯信息。
- `docs/standards/README.md` — 将 `R-1-CM-RT-` 行的区间从 `-15` 更新为 `-16`，补充「发布结构与资产扫描」范围描述；不改其他前缀行。
- `docs/门禁规范.md` — 在 `R-1-CM-RT-` 归属行的「已落地」状态说明中补充 `R-1-CM-RT-16` 的判定段与范围（`package-json` / `root`）；不新增归属行、不改其他族。
- `scripts/check-repo.mjs` — 在 `checkPackageJson()` 内调整 `R-1-CM-RT-2/8/10` 的常量/分支并调用 `checkPublishManifest()`；在 `checkDshEngines()` 改读顶层 `engines.dsh` 并检查旧嵌套字段；在 `checkRoot()` 增加根 `LICENSE` 存在性判定（`R-1-CM-RT-16`）与根白名单放行 `LICENSE`（`R-1-CM-RT-11`）；补充所需 `node:fs` / `node:path` 导入及局部辅助函数。不改其他函数、段或输出格式。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 非共享包导出键集只含产物键、`./package.json` 与按需 locale | Package Manifest Gate | `checkPackageJson()` 的 `expectedKeys` / `allowedKeys` | package-json 判定 |
| 1.2 | `exports` 出现 `./src/*` 报违规 | Package Manifest Gate | `allowedKeys` 不含 `./src/*` | package-json 判定 |
| 1.3 | 产物入口键 `types` / `default` 校验不变 | Package Manifest Gate | `PRODUCT_TARGETS` 与产物键循环 | package-json 判定 |
| 1.4 | 有 `locale/` 目录时必齐 `./locale/*.json` 且目标正确 | Package Manifest Gate | `LOCALE_EXPORT_KEY` / `dirExists()` | package-json 判定 |
| 1.5 | 共享库 `./src/**` 直出保持放行 | Package Manifest Gate | `pkg.isShared` 分支 | package-json 判定 |
| 1.6 | 未允许导出键报违规 | Package Manifest Gate | `allowedKeys` 外键分支 | package-json 判定 |
| 2.1 | `files` 允许 `LICENSE` / `icon.svg` / `screenshots.json` | Package Manifest Gate | `files` 允许集常量 | package-json 判定 |
| 2.2 | `files` 含 `src` / `tests` 等仍报违规 | Package Manifest Gate | `files` 允许集常量 | package-json 判定 |
| 2.3 | 根 `LICENSE` 被根白名单放行 | Root Layout Gate | `ROOT_ALLOWED_FILES` | root 判定 |
| 2.4 | 根白名单外条目仍报违规 | Root Layout Gate | `checkRoot()` 白名单分支 | root 判定 |
| 3.1 | 顶层 `engines.dsh` 统一范围被认可 | Package Manifest Gate | `checkDshEngines()` | package-json 判定 |
| 3.2 | 只有 `dsh.engines.dsh` 而缺顶层字段报违规 | Package Manifest Gate | `checkDshEngines()` 取 `engines?.dsh` | package-json 判定 |
| 3.3 | `dsh.engines` / `dsh.engines.dsh` 残留报违规 | Package Manifest Gate | `checkPublishManifest()` 或 `checkPackageJson()` 的废弃字段分支 | package-json 判定 |
| 3.4 | 顶层范围偏离全仓统一值报违规 | Package Manifest Gate | `checkDshEngines()` 的 canonical 比较 | package-json 判定 |
| 3.5 | 共享库不因缺 `engines.dsh` 报违规 | Package Manifest Gate | `checkDshEngines()` 跳过 `pkg.isShared` | package-json 判定 |
| 4.1 | 插件包缺任一发布必填字段报违规 | Package Manifest Gate | `checkPublishManifest()` 必填字段表 | package-json 判定 |
| 4.2 | `license` 非 `MIT` 报违规 | Package Manifest Gate | `checkPublishManifest()` | package-json 判定 |
| 4.3 | `repository` 地址或 `directory` 不符报违规 | Package Manifest Gate | `checkPublishManifest()` | package-json 判定 |
| 4.4 | `homepage` / `keywords` / `publishConfig` 不符报违规 | Package Manifest Gate | `checkPublishManifest()` | package-json 判定 |
| 4.5 | `manifestVersion` / `platform` 不符报违规 | Package Manifest Gate | `checkPublishManifest()` | package-json 判定 |
| 4.6 | 非共享包与共享库均须 `private: true`，共享库不要求发布字段 | Package Manifest Gate | `checkPublishManifest()` 的两档分支 | package-json 判定 |
| 5.1 | `icon` 路径、文件、格式、大小与 `files` 覆盖校验 | Package Manifest Gate | `checkPublishManifest()` + 路径/清单辅助 | package-json 判定 |
| 5.2 | 包根 `LICENSE` 存在且列入 `files` | Package Manifest Gate | `checkPublishManifest()` | package-json 判定 |
| 5.3 | 缺少或无效 `screenshots.json` 报违规 | Package Manifest Gate | `checkPublishManifest()` | package-json 判定 |
| 5.4 | 截图相对路径越界/不存在、绝对 URL 非 GitHub https 报违规 | Package Manifest Gate | 截图路径与 URL 校验辅助 | package-json 判定 |
| 5.5 | 仓库根缺少 `LICENSE` 报违规 | Root Layout Gate | `checkRoot()` | root 判定 |
| 6.1 | 条款、判定方式、负例复验与判据一致 | Standards Clauses | `docs/standards/1-common-工程基线.md` | 文档同步 + 注入复验 |
| 6.2 | 归属表与条款索引同步 | Rule Registry | `docs/门禁规范.md`、`docs/standards/README.md` | 文档登记 |
| 6.3 | 每条新增/修订规则完成注入式负例复验并记录 | Package Manifest Gate、Root Layout Gate、Standards Clauses | `add()` 输出、条款负例复验段 | 注入 → 失败 → 恢复 → 归零 |
| 6.4 | 最终分支 `pnpm check:all` 9/9；中间规则提交注明承接 | Package Manifest Gate、Root Layout Gate、Rule Surface Scope | 提交说明、门禁总流程 | 全量验收 |
| 6.5 | 违规输出一行为一处并保持退出码 0/1 | Package Manifest Gate、Root Layout Gate | `add()`、`SEGMENTS` 主流程 | 门禁运行 |
| 6.6 | 交付文件只属规则面 | 文件结构范围 | 仅四个规则面文件 | 提交范围核对 |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| Package Manifest Gate | 门禁 / `scripts/check-repo.mjs` | 判定包级 exports / engines / files / 发布字段与资产 | 1.1–1.6、2.1–2.2、3.1–3.5、4.1–4.6、5.1–5.4、6.3–6.5 | `scripts/lib/repo.mjs` 助手（P0）、`add()` 报告器（P0）、Node fs/path（P1） | State |
| Root Layout Gate | 门禁 / `scripts/check-repo.mjs` | 判定根 LICENSE 放行与存在性 | 2.3–2.4、5.5、6.3–6.5 | `fileExists()`（P0）、`listTrackableFiles()`（P0） | State |
| Standards Clauses | 规则文档 / `docs/standards` | 承载修订条款、判定方式与负例复验 | 6.1、6.3 | `docs/规范维护.md`（P1）、`docs/门禁规范.md`（P1） | 文档 |
| Rule Registry | 规则文档 / `docs` | 同步编号索引与门禁归属状态 | 6.2 | `docs/standards/README.md`（P0）、`docs/门禁规范.md`（P0） | 文档 |

### 门禁层

#### Package Manifest Gate

| 字段 | 细节 |
| --- | --- |
| Intent | 在既有 `package-json` 段内落实 `R-1-CM-RT-2/8/10/16` 的 package.json 与包内文件校验 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 6.3, 6.4, 6.5 |

**Responsibilities & Constraints**

- `R-1-CM-RT-2`：非共享包的 `expectedKeys` 改为 `[...productKeys, './package.json']`（不再含 `./src/*`），`allowedKeys` 为 `expectedKeys` 加 `LOCALE_EXPORT_KEY`；`./src/*` 落到未知键分支报错；`productKeys` 分档、locale 目标校验与目录条件、`types`/`default` 双键逻辑保持既有行为；共享库分支不改。
- `R-1-CM-RT-8`：`checkDshEngines()` 改从 `pkg.pkg.engines?.dsh` 读取；缺失时提示顶层字段；对非共享包出现 `json.dsh?.engines !== undefined` 时在 `checkPublishManifest()`（或紧邻分支）报违规；canonical 由已声明值按多数推导的既有逻辑保留。
- `R-1-CM-RT-10`：既有 `allowed` 集合追加 `LICENSE`、`icon.svg`、`screenshots.json`；其余条目与消息不变。
- `R-1-CM-RT-16`：新增 `checkPublishManifest(pkg, json, file)`（局部函数，不导出）；对 `pkg.isShared` 只校验 `private === true` 后返回；否则依次校验数据契约（见 Data Models）。所有违规以 `add('R-1-CM-RT-16', ...)` 输出，定位 `packages/<pkg.dir>/package.json`；`screenshots.json` 自身解析/内容错误定位 `packages/<pkg.dir>/screenshots.json`。
- 不改变既有 `R-1-CM-RT-1/3/4/7/9` 等其他段和函数；不新增门禁段、命令或退出码分支。

**Dependencies**

- 入向：`scripts/lib/repo.mjs` 的 `fileExists()`、`dirExists()`、`readText()`、`readJson()`、`hasClientHalf()`、`listPackages()`、`REPO_ROOT`（P0）。
- 入向：`scripts/check-repo.mjs` 的 `add()`、`packages`、`checkPackageJson()`、`checkDshEngines()`（P0）。
- 外部：Node 内置 `node:fs` 的 `statSync`（图标大小）、`node:path` 的 `relative` / `isAbsolute`（路径边界）与 `resolve`（P1）。

**Contracts**：State

**Implementation Notes**

- 发布字段常量集中在 `check-repo.mjs` 局部：`PUBLISH_REPOSITORY_URL = 'git+https://github.com/heavenzhen999/dsh-plugins.git'`、`PUBLISH_LICENSE = 'MIT'`、`PUBLISH_NPM_REGISTRY = 'https://registry.npmjs.org/'`、`PUBLISH_ICON_MAX_BYTES = 256 * 1024`、`PUBLISH_SCREENSHOT_MAX = 8`、`PUBLISH_SCREENSHOT_MIN = 1`；不新增配置文件。
- 路径判定：对 `icon` 与截图相对路径统一 `resolve(pkgDir, value)`，用 `relative(pkgDir, abs)` 判越界，拒绝绝对路径、空串、`..` 开头结果与协议前缀；`icon` 额外要求 `statSync(abs).isFile()`、扩展名 `/\.(svg|png|jpe?g|webp)$/i`、`size <= 256 * 1024`；`files` 覆盖判定允许条目直等目标相对路径或其父目录条目（如 `assets` 覆盖 `assets/icon.svg`），`LICENSE` 要求 `files` 直接包含 `'LICENSE'`。
- 截图 URL 判定：以 `https://` 开头且 `new URL(value)` 的 hostname 属于 `github.com`、`*.githubusercontent.com` 或 `*.github.io`；其余 `http:` / 协议相对 / 其他协议一律违规。相对路径与绝对 URL 之外的非字符串条目按结构违规。
- 解析 `screenshots.json`：读取文本并 `JSON.parse` 包在 `try/catch` 中；接受裸数组或 `{ screenshots: [...] }`；条目数 1–8 且每个条目非空字符串；不因单包解析失败抛异常。
- 与现有 `files` 循环的关系：`R-1-CM-RT-10` 只判条目是否在允许集内；`R-1-CM-RT-16` 负责 `icon` 存在/大小/覆盖、包内 `LICENSE` 存在与列入、`screenshots.json` 存在与内容；两者按各自条款输出，不重复报同一消息。
- 提交顺序：规则面先落，因新扫描要求功能面尚未补的字段，单次规则提交可预期失败；提交说明按 `docs/规范维护.md` §6.4 写明由 `20261216-plugin-publish-metadata` 承接。功能面落地后必须重跑 `pnpm check:all`。

### 门禁层（根布局）

#### Root Layout Gate

| 字段 | 细节 |
| --- | --- |
| Intent | 在 `root` 段放行根 `LICENSE` 并把根 LICENSE 存在性纳入 `R-1-CM-RT-16` |
| Requirements | 2.3, 2.4, 5.5, 6.3, 6.4, 6.5 |

**Responsibilities & Constraints**

- `ROOT_ALLOWED_FILES` 追加 `'LICENSE'`；其余根白名单条目与 `ROOT_ALLOWED_DIRS` / 必需目录检查不变。
- `checkRoot()` 在白名单外增加：`if (!fileExists(join(REPO_ROOT, 'LICENSE'))) add('R-1-CM-RT-16', 'LICENSE', '仓库根缺少 LICENSE 文件')`；缺失时不抛异常。
- 根目录白名单判定仍只在 `root` 段执行；不改变根目录与目录集合。

**Dependencies**

- 入向：`listTrackableFiles()`、`dirExists()`、`fileExists()`、`REPO_ROOT`（P0）。
- 出向：`add()` 报告器（P0）。

**Contracts**：State

**Implementation Notes**

- 根 `LICENSE` 只判文件存在，不校验内容或版权人；内容由功能面/根文件维护。
- `checkRoot()` 的调用顺序保持先白名单后必需目录，新增 LICENSE 存在性报错放在函数末尾；不影响既有白名单输出消息。

### 规则文档层

#### Standards Clauses

| 字段 | 细节 |
| --- | --- |
| Intent | 让条款正文、判定方式、负例复验与新判据逐条一致 |
| Requirements | 6.1, 6.3 |

**Responsibilities & Constraints**

- 改写 `R-1-CM-RT-2/8/10/11` 条款正文与判定方式，保留原有修订追溯括注与旧口径，不删除历史说明；新增 `R-1-CM-RT-16` 作为族尾条款。
- `R-1-CM-RT-16` 的条款正文覆盖 Data Models 的字段与文件契约、判定方式写明 `package-json` / `root` 段实际检查范围与消息落点；负例复验段写入注入 → 失败 → 恢复 → 归零的实际消息。
- 错误消息写「什么形态不符合」、不写改法（判定无法执行除外）；句中消息与 `scripts/check-repo.mjs` 的实际输出逐字一致。

**Dependencies**

- 入向：`docs/规范维护.md` §2、`docs/门禁规范.md` §2（P1）。
- 出向：无（文档自身）。

**Contracts**：无（文档）。

**Implementation Notes**

- `R-1-CM-RT-16` 条款的「判定方式」写明：`pnpm check:repo` 的 `package-json` 与 `root` 段，无 `R-1-CM-RT-16` 报错；逐项列出 4.x/5.x 的判定面。
- 负例复验至少覆盖：`./src/*` 导出、`files` 非法条目、旧 `dsh.engines`、顶层 `engines.dsh` 缺失/偏离、缺发布字段、非 MIT、repository 错误、homepage/keywords/publishConfig 错误、`manifestVersion`/`platform` 错误、`private` 非 true、icon 越界/格式/超限/未列入、缺包内 LICENSE、缺/坏 screenshots.json、根 LICENSE 缺失；每条附实际消息。

#### Rule Registry

| 字段 | 细节 |
| --- | --- |
| Intent | 同步 `R-1-CM-RT-16` 的索引区间与门禁归属说明 |
| Requirements | 6.2 |

**Responsibilities & Constraints**

- `docs/standards/README.md` §1 中 `R-1-CM-RT-` 行：区间 `R-1-CM-RT-1` – `R-1-CM-RT-16`，范围描述加入「package.json 发布结构、文件与资产扫描」。
- `docs/门禁规范.md` §1 的 `R-1-CM-RT-` 行：状态说明补充 `R-1-CM-RT-16` 已落在 `package-json` / `root` 段；不新增行、不改命令列（仍为 `node scripts/check-repo.mjs package-json config root scripts halves artifacts`）。
- 不改其他族、其他规则编号或全文历史登记。

**Dependencies**

- 入向：无（文档）。
- 出向：`docs/standards/README.md`、`docs/门禁规范.md` 自身（P0）。

**Contracts**：无（文档）。

**Implementation Notes**

- 修改后 `pnpm check:standards` 应通过；`node scripts/check-repo.mjs root` 的 `LICENSE` 白名单判定与 `pnpm check:repo` 一致。
- `docs/standards/README.md` 的当前族计数属索引登记，不写进其他文档（避免现状计数漂移）。

## Data Models

### Package Publish Manifest Contract

| 字段 | 要求 | 适用包 | 违规定位 |
| --- | --- | --- | --- |
| `private` | 必须 `true` | 全部包（含共享库） | `packages/<dir>/package.json` |
| `description` | 非空字符串 | 非共享插件包 | 同上 |
| `license` | 必须为 `"MIT"` | 非共享插件包 | 同上 |
| `repository.url` | 必须为 `git+https://github.com/heavenzhen999/dsh-plugins.git` | 非共享插件包 | 同上 |
| `repository.directory` | 必须为 `packages/<包目录名>` | 非共享插件包 | 同上 |
| `homepage` | 非空 `https://` 地址 | 非共享插件包 | 同上 |
| `keywords` | 非空数组，元素均为非空字符串 | 非共享插件包 | 同上 |
| `publishConfig.access` | 必须为 `"public"` | 非共享插件包 | 同上 |
| `publishConfig.registry` | 必须为 `https://registry.npmjs.org/` | 非共享插件包 | 同上 |
| `dsh.manifestVersion` | 必须为 `1` | 非共享插件包 | 同上 |
| `dsh.client.platform` | 必须为 `"web"` | 非共享插件包 | 同上 |
| `icon` | 包内相对路径；文件存在；扩展名为 SVG / PNG / JPEG / WebP；≤256 KiB；`files` 覆盖 | 非共享插件包 | 同上 |
| `files` | 含 `LICENSE` 直接条目（`R-1-CM-RT-16` 校验）；条目允许集由 `R-1-CM-RT-10` 判 | 非共享插件包 | 同上 |
| 包根 `LICENSE` | 文件存在；`files` 包含 `LICENSE` | 非共享插件包 | 同上 |
| `screenshots.json` | 文件存在；裸数组或 `{screenshots:[]}`；1–8 条非空字符串；相对路径在包内且文件存在；绝对 URL 为 GitHub 托管 https | 非共享插件包 | `packages/<dir>/screenshots.json`（缺失时定位 `package.json`） |

### Top-level `engines.dsh` / `icon` / Asset Rules

- 兼容范围只读顶层 `engines.dsh`，非共享包不得有 `dsh.engines`；`checkDshEngines()` 仍按现有 canonical 多数法判全仓统一，不硬编码范围常量。
- `icon` 的 `files` 覆盖按文件条目直等或目录祖先匹配；`assets` 是唯一可覆盖包内子路径的既有目录允许项。
- `files` 允许集最终为 `lib`、`cordis.patch.yml`、`README.md`、`locale`、`assets`、`SKILL.md`、`LICENSE`、`icon.svg`、`screenshots.json`；`src` / `tests` 等仍拒绝。

## Error Handling

### Error Strategy

所有规则违规继续通过 `add(clause, file, message)` 收集；不抛异常、不中断其余包的扫描。单包 `screenshots.json` 读取或 `JSON.parse` 失败只记该包 `R-1-CM-RT-16` 一行，继续后续包。全部通过退出 0；任一违规退出 1，不改变门禁主流程。

### Error Categories and Responses

- **包级结构/字段错误**：定位 `packages/<dir>/package.json`，每条违规一行，消息说明缺失字段、错误取值或路径不符。
- **包内文件/图标错误**：定位 `packages/<dir>/package.json`（声明处）或明确的包内路径；不输出非法绝对路径作为可点击位置。
- **`screenshots.json` 错误**：缺失或解析失败、条目数量/类型/路径错误定位 `packages/<dir>/screenshots.json`；缺失文件时定位 `packages/<dir>/package.json`，消息写明缺少该文件。
- **根 `LICENSE` 缺失**：定位 `LICENSE`（根路径）。
- **共享库仅判 `private`**：`dsh-plugin-shared` 不产生 4.x/5.x 对外字段违规。

### Monitoring

无运行时监控。验证读取 `node scripts/check-repo.mjs package-json root`、`node scripts/check-repo.mjs spec`、`node scripts/check-standards.mjs`、`pnpm check:all` 的输出与退出码；命令原始输出不落库，只在条款负例复验段记录实际消息与结果。

## Testing Strategy

### 单元测试

本 spec 不新增测试文件；沿用 `scripts/check-repo.mjs` 的注入式规则复验，所有规则消息写入 `docs/standards/1-common-工程基线.md` 的负例复验段。每个负例遵循「临时改动 → 运行 `node scripts/check-repo.mjs package-json root` → 记录命中消息 → 还原 → 再次运行零对应命中」。

| 范围 | 注入方式 | 期望 |
| --- | --- | --- |
| 1.1–1.6（RT-2） | 在非共享包 `package.json` 的 `exports` 临时加回 `./src/*`、删除产物 `types`、改坏 locale 目标 / 建临时 `locale/` 不声明；共享库不作为本组注入对象 | 分别报 `R-1-CM-RT-2`；去掉 `./src/*` 后不再因该键报错；恢复后零对应命中 |
| 2.1–2.4（RT-10/11） | `files` 临时加入 `LICENSE` / `icon.svg` / `screenshots.json` 与 `src`；根临时放 `LICENSE` 与白名单外探针文件 | 允许项不报 RT-10；`src` 报 RT-10；根 `LICENSE` 不报 RT-11；探针文件报 RT-11 |
| 3.1–3.5（RT-8） | 临时删某包顶层 `engines.dsh`、只在 `dsh.engines` 写入统一范围、改顶层范围、在 `dsh` 中加回旧字段；共享库不注入 | 分别报顶层缺失、旧嵌套字段违规与范围不一致；共享库不报 |
| 4.1–4.6（RT-16） | 临时逐个删除/改坏 `description`、`license`、`repository.url`、`repository.directory`、`homepage`、`keywords`、`publishConfig`、`dsh.manifestVersion`、`dsh.client.platform`、`private`；共享库仅注入 `private: false` | 每个字段产生一条 `R-1-CM-RT-16`；共享库只对 `private` 报错，不因缺发布字段报错 |
| 5.1–5.5（RT-16） | 临时改坏/删除包 `icon.svg`（越界路径、非法扩展名、超过 256 KiB、从 `files` 移除）、删包 `LICENSE` / 从 `files` 移除、删/坏 `screenshots.json`（0/9 条、越界路径、不存在文件、非 GitHub 绝对 URL）、删根 `LICENSE` | 各自定位到约定文件并报 `R-1-CM-RT-16`；恢复后零对应命中 |
| 6.1–6.2（文档） | 更新条款、索引与归属表后跑 `pnpm check:standards` 和 `node scripts/check-repo.mjs spec` | 均通过；条款消息与注入输出逐字一致 |
| 6.4（最终） | 功能面 `20261216-plugin-publish-metadata` 落地后运行 `pnpm check:all` | 9/9 通过、退出码 0 |
| 6.6（范围） | 运行 `git diff --name-only` 核对本 spec 提交 | 仅四个规则面文件（spec 产物目录除外） |

### 集成/验证顺序

1. 先完成条款、索引与 `scripts/check-repo.mjs` 改动，逐项注入复验并记录实际消息。
2. 由于功能面包字段尚未落地，规则面提交本身可能因 `R-1-CM-RT-16` 报旧包缺字段而红；按设计决策在提交说明中注明由 `20261216-plugin-publish-metadata` 承接，必要时按 `docs/规范维护.md` §6.4 使用 `--no-verify`，且不夹带包改动。
3. 功能面落地后运行完整 `pnpm check:all` 验证最终 9/9；若新规则误报，回到本 spec 评估判据是否需修订，不在功能提交中绕过规则。

### E2E / UI

无（纯门禁与规则文档，无界面或运行时流程）。
