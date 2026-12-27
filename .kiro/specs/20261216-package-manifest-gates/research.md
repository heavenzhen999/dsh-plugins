# 调研与设计记录

## 概要

- **功能**：`20261216-package-manifest-gates`
- **调研范围**：既有规则面与 `scripts/check-repo.mjs` 门禁的扩展（轻量发现）；不改 8 个插件包与任何资产。
- **关键发现**：
  - `package-json` 段的 `checkPackageJson()` 已集中承载 `R-1-CM-RT-2/8/10/11` 的判定，`root` 段的 `checkRoot()` 承载 `R-1-CM-RT-11` 的根目录白名单；适合在既有函数内扩展，不新增门禁段。
  - 现行 `R-1-CM-RT-2` 强制 `./src/*` 导出，`R-1-CM-RT-10` 的 `files` 允许集不含 `LICENSE` / `icon.svg` / `screenshots.json`，`R-1-CM-RT-11` 根白名单不含 `LICENSE`，`R-1-CM-RT-8` 从 `dsh.engines.dsh` 读取兼容范围；这些都与用户 2026-12-16 的公开准备决策冲突。
  - DSH 宿主 `package-meta.ts` 读取包根顶层 `icon`（相对路径，限制在包目录内，仅 SVG/PNG/JPEG/WebP，原始字节 ≤ 256 KiB），并优先于 `./icon` 导出；`plugin-compatibility.ts` 读取顶层 `engines.dsh`，`dsh.engines.dsh` 是 0.1.5 时代旧字段。
  - 市场 `screenshots.json` 的契约：放在 `package.json` 同目录，1–8 张图，支持裸数组或 `{ "screenshots": [...] }`；相对路径以文件所在目录解析并须落在自己的仓库目录内，绝对地址须是 GitHub 托管的 https 地址。
  - 规则面改动必须与功能面分开提交；新扫描规则要求功能面尚未落地的字段，因此规则提交单看会因旧包未迁移而红，需要按 `docs/规范维护.md` §6.4 在提交说明写明由功能面 spec 承接，最终分支必须 `pnpm check:all` 9/9。

## 调研日志

### 现行规则与判据落点

- **背景**：确定本次只改规则面时，改动应落在哪些文件、能否复用既有门禁段。
- **参考来源**：`docs/standards/1-common-工程基线.md`（R-1-CM-RT-2/8/10/11）、`docs/门禁规范.md`、`docs/standards/README.md`、`scripts/check-repo.mjs:288-390, 593-621, 1945-1976`。
- **发现**：
  - `R-1-CM-RT-2` 的 `expectedKeys` 为 `[...productKeys, './src/*', './package.json']`，`allowedKeys` 再加 `LOCALE_EXPORT_KEY`；共享库走独立分支直指 `./src/**`。
  - `R-1-CM-RT-8` 的 `checkDshEngines()` 从 `pkg.pkg.dsh?.engines?.dsh` 取范围并按多数值推导全仓统一值；未校验顶层 `engines.dsh`，也未禁止 `dsh.engines`。
  - `R-1-CM-RT-10` 的 `allowed` 集合为 `lib`、`cordis.patch.yml`、`README.md`、`assets`、`SKILL.md`、`locale`。
  - `R-1-CM-RT-11` 的根文件白名单在 `ROOT_ALLOWED_FILES`，不含 `LICENSE`；`checkRoot()` 只判白名单与必需目录。
  - `check-repo.mjs` 通过 `add(条款编号, 文件, 消息)` 输出；失败总数与退出码由脚本主流程统一处理。
- **影响**：新增 `R-1-CM-RT-16` 可由 `checkPackageJson()` 内的局部校验函数和 `checkRoot()` 的 `LICENSE` 存在性判定承载；无需新增脚本、段或依赖。

### DSH 宿主读取契约与历史字段

- **背景**：确定公开准备清单的字段位置与取值约束，避免把旧字段写进规则。
- **参考来源**：`/tmp/dsh-host/package-meta.ts`（图标与元数据读取）、`/tmp/dsh-host/plugin-compatibility.ts`（兼容性判定）、DSH 源码仓库 `5c82aa9371`（manifest 重构）与 `220678e57d`（早期 manifest 类型）。
- **发现**：
  - DSH 0.1.5 时期的 `DshManifest` 把 `engines.dsh` 放在 `dsh` 对象内；2026-09-10 提交 `5c82aa9371` 把 `engines` 移到顶层并与 `engines.node` 并列，从 `dsh-v0.1.6-alpha.1` 起生效。
  - 当前宿主只读顶层 `engines.dsh`；`dsh.engines.dsh` 已无读取效果。
  - 顶层 `icon` 指向包内相对文件，宿主拒绝绝对路径、协议 URL 与逃出包目录的路径；支持 SVG/PNG/JPEG/WebP，单文件不超过 256 KiB。
- **影响**：`R-1-CM-RT-8` 的读取位置改为顶层 `engines.dsh` 并禁止 `dsh.engines`；新扫描规则以顶层 `icon` + 包内相对路径为准，并做存在性、扩展名、大小与 `files` 成员校验。

### 市场 screenshots.json 契约

- **背景**：用户选择标准档 ②（8 包图标 + 市场截图清单），需要把清单结构纳入规则扫描。
- **参考来源**：`/tmp/awesome-contributing.md`（插件市场收录与截图章节）。
- **发现**：
  - `screenshots.json` 位于插件包目录的 `package.json` 旁，列出 1–8 张截图；支持裸数组或 `{ "screenshots": [...] }`。
  - 相对路径以该文件所在目录为基准，不得指向仓库外；绝对 URL 只接受 GitHub 托管的 https 地址。
- **影响**：`R-1-CM-RT-16` 校验 1–8 条字符串，支持两种顶层形态；相对路径解析后必须在包目录内且文件存在；绝对地址只接受 `https:` 与 GitHub 托管主机名。

### 规则集索引与新增条款义务

- **背景**：新增 `R-1-CM-RT-16` 不能只改条款正文，必须同步索引与门禁归属表。
- **参考来源**：`docs/standards/README.md`（编号前缀 ↔ 文件 ↔ 条款区间表）、`docs/门禁规范.md` §1 归属表、`docs/规范维护.md` §2（新增条款只追加到族尾）与 §6.4（绕过钩子须写明原因）。
- **发现**：
  - `R-1-CM-RT-` 族当前登记到 `R-1-CM-RT-15`，`docs/standards/README.md` §1 的区间与说明需更新到 `-16`。
  - 归属表按族登记，`R-1-CM-RT-` 一行已经覆盖 `package-json` / `root`；本次只需在状态说明中登记新增的 `-16` 判据，不新增归属行。
  - 规则面只能提交规则文件；需求 6.4 允许最终分支由后续功能面收口，中间提交按 §6.4 记录原因。
- **影响**：文件结构计划固定为 `1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs` 四个文件。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 扩展既有判据 | 在 `checkPackageJson()` 内增加 `checkPublishManifest()` 等局部函数，`checkRoot()` 增加根 LICENSE 判定 | 复用现有段与报告器，改动面最小，无新命令/段 | `checkPackageJson` 函数体变长，需要把发布扫描拆成小函数 | 采用 |
| 新增独立段/脚本 | 新增 `publish-manifest` 段并注册到 `STEPS` 或独立脚本 | 职责分离更显式 | 增加门禁清单、归属表、脚本入口与调用链；本为规则扩展，收益不足 | 否决 |
| 只在条款写规则 | 只改 standards 文档，不在脚本加判据 | 文档改动小 | 违反「条款与判据同批落地」，扫描不可执行 | 否决 |

## 设计决策

### 决策：新增条款编号与承载位置

- **背景**：用户要求增加 package.json 结构扫描规则，同时保持既有规则族稳定。
- **考虑过的备选**：
  1. 拆到新前缀（如 `R-1-CM-PUB-`）并新增归属表行。
  2. 继续挂在 `R-1-CM-RT-` 族尾，编号 `R-1-CM-RT-16`。
- **选定的做法**：方案 2；新条款只追加族尾，判据落在既有 `package-json` 段（包级）与 `root` 段（根 LICENSE）。
- **理由**：同属 package.json / 包产物形态与根布局的静态门禁，复用现有归属与执行入口；不新建前缀可避免扩增规则登记表。
- **取舍**：`R-1-CM-RT-` 族职责描述需补充「发布结构扫描」；`docs/standards/README.md` 区间与 `docs/门禁规范.md` 状态说明需同步。
- **后续事项**：`R-1-CM-RT-16` 的条款正文、判定方式、负例复验与 `scripts/check-repo.mjs` 的实际输出逐字对齐。

### 决策：发布结构扫描以非共享插件包为对象

- **背景**：8 个插件包需要公开准备字段；共享库 `dsh-plugin-shared` 不发布为插件。
- **考虑过的备选**：
  1. 所有包（含共享库）统一要求公开字段。
  2. 非共享插件包要求公开字段与资产；共享库只要求 `private: true`。
- **选定的做法**：方案 2。`checkPublishManifest()` 对 `!pkg.isShared` 做完整检查；对 `pkg.isShared` 只检查 `private === true` 后返回。
- **理由**：共享库无 `dsh.bundle`、无图标、无插件元数据，强行要求会产生无意义违规；但保留 `private: true` 与其他包一致防误发。
- **取舍**：未来若共享库也要发布，必须另立规则面变更并调整判定——符合当前边界。

### 决策：文件与资产校验的严格程度

- **背景**：需区分包清单字段、包内文件存在性与市场截图清单，避免扫描变成不可维护的重复校验。
- **考虑过的备选**：
  1. 逐项解析 icon 内容与截图图片像素。
  2. 只校验路径安全、扩展名、大小、文件存在性与清单结构，不读取图片内容。
- **选定的做法**：方案 2；`icon` 检查相对路径、包内目录、常规文件、扩展名、256 KiB 上限与 `files` 覆盖（含目录项祖先覆盖）；`LICENSE` 检查包根文件存在且 `files` 直接包含；`screenshots.json` 检查存在、可解析、顶层数组或 `{screenshots:[]}`、1–8 条字符串及每条路径 / URL 的合法性。不校验图片像素、可访问性或图片内容。
- **理由**：与宿主实际读取契约和市场收录清单一致；保持静态门禁轻量，无网络请求，不新增外部依赖。
- **取舍**：图片格式只按扩展名（SVG/PNG/JPEG/WebP）判断，不验证二进制头；若未来宿主改为内容嗅探，需要扩展此判定。
- **后续事项**：实现时把允许主机名、大小上限、文件成员判定写为常量并做负例复验。

### 决策：规则面先行与中间态处理

- **背景**：规则层 `R-1-CM-RT-16` 一旦生效会检查当前尚未迁移的包字段；功能面 `20261216-plugin-publish-metadata` 尚未执行。
- **考虑过的备选**：
  1. 把规则与包配置放进同一次提交（违反 `AGENTS.md` 规则面隔离）。
  2. 规则面提交后先接受中间态红色状态，按 `docs/规范维护.md` §6.4 记录由后续功能面提交承接，最终分支必须全绿。
- **选定的做法**：方案 2；规则面的实现与条款/索引同步一次提交；提交说明写明「本提交因新扫描规则要求尚未落地的功能面字段而预期失败，由 `20261216-plugin-publish-metadata` 承接」；不修改任何 `packages/**` 来让本提交变绿。
- **理由**：保持规则面/功能面分离与规范维护纪律；最终验收仍以 `pnpm check:all` 9/9 为准。
- **取舍**：`git commit --no-verify` 仅用于该规则面中间提交，且必须带原因；不接受为了绿灯提前混入功能包改动。

## 风险与缓解

- **规则消息与实现漂移**：条款负例复验只写实际输出消息，实施后逐条注入验证；`check-standards` 只校验元规则，不校验语义，需人工逐字比对。
- **中间提交红色阻塞**：按设计决策 4 以提交说明承接，最终功能面完成后重新跑 `pnpm check:all`；不得把中间态当最终完成。
- **图标/截图路径逃逸**：统一用 `path.resolve` + `path.relative` 判定目标在包目录内，拒绝绝对路径、协议 URL（除截图允许的 https 绝对 URL）与 `..` 越界；负例覆盖。
- **`screenshots.json` 解析异常**：用 `try/catch` 捕获 JSON 解析错误并报 `R-1-CM-RT-16`，不因单个包文件损坏中断整段；错误定位到该包 `screenshots.json`。
- **规则索引漏改导致 `check:standards` 失败**：同一次提交更新 `docs/standards/README.md` 区间与 `docs/门禁规范.md` 状态说明，实施后运行 `pnpm check:standards` 与 `node scripts/check-repo.mjs spec`。
- **未来新包未具备截图清单**：当前规则要求所有非共享包具备 1–8 条 `screenshots.json`，新增插件包必须按当前发布标准补齐；若后续市场策略允许缺省，另立规则面变更。

## 参考资料

- `docs/standards/1-common-工程基线.md` — 现有 `R-1-CM-RT-2/8/10/11` 条款与判定方式。
- `docs/门禁规范.md` — 归属表、断言输出形态与执行节点。
- `docs/standards/README.md` — 编号前缀与文件区间唯一登记处。
- `scripts/check-repo.mjs` — `checkPackageJson()`、`checkDshEngines()`、`checkRoot()` 的现有实现。
- `/tmp/dsh-host/package-meta.ts`、`/tmp/dsh-host/plugin-compatibility.ts` — 宿主图标与兼容性读取契约。
- `/tmp/awesome-contributing.md` — 市场截图清单与收录约束。
- DSH 源码仓库 `5c82aa9371`、`220678e57d` — `engines.dsh` 位置的历史变更。

---

# 差距分析（/kiro-validate-gap，2026-12-16）

> 本分析在需求、设计与任务已生成后补充，目的是核对现状与规格之间的可实施差距；不修改已批准的规格与任务。分析方法：既有代码库差距分析（`gap-analysis.md`），调查以规则面文件与当前 `packages/**` 的只读盘点为准。

## 1. 现状调查

- **规则与门禁落点**：
  - `docs/standards/1-common-工程基线.md` 中 `R-1-CM-RT-2` 的 `expectedKeys` 仍含 `./src/*`；`R-1-CM-RT-8` 仍以 `dsh.engines.dsh` 为统一口径；`R-1-CM-RT-10` 的 `files` 允许集不含 `LICENSE`、`icon.svg`、`screenshots.json`；`R-1-CM-RT-11` 的根白名单不含 `LICENSE`；尚无 `R-1-CM-RT-16`。
  - `scripts/check-repo.mjs` 的 `checkPackageJson()`（约 288–390 行）集中处理 `R-1-CM-RT-2/8/10`；`checkDshEngines()`（约 593–621 行）读取 `dsh.engines.dsh`；`checkRoot()`（约 1945–1976 行）维护 `ROOT_ALLOWED_FILES` / `ROOT_ALLOWED_DIRS`；尚无 `checkPublishManifest()` 或发布资产扫描。
  - `docs/standards/README.md` §1 的 `R-1-CM-RT-` 区间止于 `R-1-CM-RT-15`；`docs/门禁规范.md` §1 的 `R-1-CM-RT-` 行已经登记 `package-json` / `root` 载体，但未登记 `R-1-CM-RT-16`。
- **包清单盘点（2026-12-16 worktree 实测）**：
  - 8 个非共享插件包全部 `private: true`，全部 `exports` 含 `./src/*`、`./locale/*.json`、`.`、`./client`、`./package.json`。
  - 8 包全部只在 `dsh.engines.dsh` 声明 `>=0.2.2-rc.2 <0.3.0`，无顶层 `engines.dsh`。
  - 许可证：`dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` 为 `Apache-2.0`；`dsh-figma-mcp`、`dsh-open-design-mcp` 为 `MIT`；共享库无 `license`。
  - 8 包均无 `homepage`、`keywords`、`publishConfig`、`repository.directory`、顶层 `icon`；`files` 均不含 `LICENSE` / `icon.svg` / `screenshots.json`；无包根 `LICENSE` 文件、无 `screenshots.json`。
  - 仓库根无 `LICENSE`；`dsh-plugin-shared` 为 `private: true`，无 `files`、无 `dsh.engines`。
- **可复用资产与约束**：
  - 复用 `scripts/lib/repo.mjs` 的 `listPackages()`、`fileExists()`、`dirExists()`、`readText()`、`readJson()`、`hasClientHalf()`、`REPO_ROOT`；复用 `add()` 报告器与 `SEGMENTS` 入口。
  - `check-repo.mjs` 是单脚本静态门禁；没有可落地的新测试夹具机制，规则验证依赖临时注入与还原；worktree 默认未装依赖，执行期第一步必须是 `pnpm install --frozen-lockfile`。

## 2. 需求-资产映射与差距

| 需求域 | 现有资产 | 差距标签 | 说明 / 影响 |
| --- | --- | --- | --- |
| 1.1–1.6 公开导出键集（移除 `./src/*`） | `R-1-CM-RT-2` 条款与 `checkPackageJson()` | **Missing** | 需从 `expectedKeys` / `allowedKeys` 去掉 `./src/*` 并更新条款与负例；当前 8 包因旧导出会全部命中 |
| 2.1–2.4 `files` 白名单与根 `LICENSE` | `R-1-CM-RT-10/11` 与 `checkPackageJson()` / `checkRoot()` | **Missing** | 需将 `LICENSE` / `icon.svg` / `screenshots.json` 加入 `files` 允许集，把 `LICENSE` 加入根白名单；当前包与根均缺对应文件 |
| 3.1–3.5 顶层 `engines.dsh` | `R-1-CM-RT-8`、`checkDshEngines()` | **Missing / Constraint** | 需改读取路径为顶层并禁止 `dsh.engines`；当前 8 包仍写旧嵌套字段，规则落地后必然预期报错 |
| 4.1–4.6 发布字段结构扫描 | 无对应条款与判据 | **Missing** | 需新增 `R-1-CM-RT-16` 条款与 `checkPublishManifest()`；当前 8 包缺大多数发布字段，功能面 spec 负责补值 |
| 5.1–5.5 图标、LICENSE、screenshots 与根 LICENSE | 宿主 `package-meta.ts` / 市场 `screenshots.json` 契约已明确；仓内无扫描 | **Missing** | 需校验路径、文件存在、格式/大小、1–8 条截图与 GitHub https；当前 8 包无图标/LICENSE/screenshots，根无 LICENSE |
| 6.1–6.3 条款/索引/过门与登记 | `docs/standards/**`、`docs/门禁规范.md` | **Missing** | 新增 `R-1-CM-RT-16` 后同步索引区间与归属说明；负例复验需按实际门禁消息记录 |
| 6.4–6.6 范围与验收 | 既有 `pnpm check:all` 流程、`docs/规范维护.md` §6.4 | **Constraint** | 规则面先行会导致旧包在 `R-1-CM-RT-2/8/16` 预期失败；规则提交不得夹带 `packages/**`、资产或 `docs/todo/**`；最终由功能面落地后恢复 9/9 |
| 测试与验证 | 无独立门禁测试夹具 | **Constraint** | 采用 `check-repo.mjs` 临时注入/还原复验，原文输出不落库，条款负例段记录实测消息 |
| 外部依赖 | 无新增依赖 | **Constraint** | 仅使用 Node 内置 `node:fs` / `node:path` 与既有脚本导入；不改宿主或市场 |

## 3. 实施方式选项

### 方案 A：扩展现有门禁（偏好）

- **做法**：在 `checkPackageJson()` 内增加局部 `checkPublishManifest()` 与路径/文件辅助函数，扩展到 `R-1-CM-RT-2/8/10`；在 `checkRoot()` 增加根 `LICENSE` 白名单与存在性判定；同步条款、索引与归属说明。
- **可行性**：现有 `add()`、`SEGMENTS`、`packages` 与 `repo.mjs` 助手可直接复用；修改集中在 4 个规则面文件。
- **取舍**：新增文件最少、沿用既有模式、验证成本低；`check-repo.mjs` 函数体会变长，需把发布字段、资产与路径校验拆成局部函数控制复杂度。
- **兼容性**：不会改变其他门禁段与包运行时；但规则落地后当前旧包会因缺字段/旧导出/旧引擎声明出现预期红点，需由功能面 `20261216-plugin-publish-metadata` 收口。

### 方案 B：新建独立扫描脚本或门禁段

- **做法**：新增 `scripts/check/...` 模块或 `publish-manifest` 段，并在 `scripts/lib/gates.mjs`、`package.json`、`docs/门禁规范.md` 登记。
- **可行性**：职责更显式，检查代码可独立阅读。
- **取舍**：需要新增段、命令和索引登记，扩大门禁清单；当前规则量虽多但与 `package.json` 强耦合，收益不足以抵消维护面；与设计选择的“不新增脚本/段”冲突。

### 方案 C：混合方式

- **做法**：条款、索引等文档按规则面更新；判据先在 `check-repo.mjs` 内落地，后续若资产校验继续增长再拆模块。
- **可行性**：适合先交付当前范围；但需避免提前设计抽象层。
- **取舍**：兼顾最小改动与未来灵活；代价是当前阶段仍需在单文件内维持清晰的局部职责，不能因为未来扩展而增加测试/路径辅助之外的抽象。

## 4. 复杂度与风险

- **工作量：S（1–3 天）** — 复用既有门禁模式与报告器，改动面集中在 4 个规则面文件；主要工作是实现 `R-1-CM-RT-16` 的字段与资产校验、负例复验及同步文档。
- **风险：中** — 集成与技术风险低（无新依赖、无运行时改动）；中来自旧包在中间态必然命中三族规则、以及 30 余条负例消息需与条款逐字对齐，需按设计 Testing Strategy 逐项注入并记录。

## 5. 面向设计/实施的建议与待调研项

- **偏好方式**：方案 A（与已批准设计一致）。
- **带入下一阶段的关键决策**：字段/资产校验集中在 `checkPublishManifest()`；根 `LICENSE` 放行/存在性在 `checkRoot()`；规则索引与归属表同批登记；规则提交按 §6.4 记录由功能面承接的中间态说明。
- **仍需调研（Research Needed）**：无新增外部依赖待查；宿主 `icon` 契约与市场 `screenshots.json` 契约已从既有本地资料核实。实施时只需复核 `scripts/check-repo.mjs` 现有导入/helper 是否足够（`statSync`、`relative`、`isAbsolute` 的引入点已在设计中写明）。

