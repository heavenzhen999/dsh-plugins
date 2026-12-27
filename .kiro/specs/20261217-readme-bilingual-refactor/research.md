# 差距分析 — 20261217-readme-bilingual-refactor

- 日期：2026-12-17
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-859df9d7`
- 基线 HEAD：`db303135`
- 分析方法：`kiro-validate-gap` + `.kiro/settings/rules/gap-analysis.md`；范围锁定 `requirements.md`、规则面 `20261216-readme-bilingual-rules` 已落地的条款/判据与当前 README/docs/packages 现状
- 需求状态警告：`spec.json` 的 `approvals.requirements.approved` 仍为 `false`；按技能要求继续完成差距分析，结论供批准前修订需求与设计使用

## 0. 分析摘要

- 规则面判据已全部就位（成对、目标骨架、文档引用、机器解析表、白名单），本 spec 缺的全部是**文档资产与迁移动作**：10 份中文 README 仍为旧形态、0 份 `README.en.md`、`docs/projects/` 无主题文档、8 包 `files` 未加入英文条目。
- 最大的硬约束是四张既有门禁契约不能破：中文 README 为唯一机器解析源（包清单表行首链接、导出使用方表 `| 导出 |` 行首）、成对文件的标题深度/围栏逐字一致、包 README 的 `sh` 首行工作目录、以及 `dsh-open-design-mcp` 测试对中文 README 第 3 行版本 blockquote 的固定行位断言。
- 待批准前需先解决一处需求文本缺口：用户输入/引言写「补齐 9 个 README.en.md」，但需求 1.1 与 7.1 要求根 README 与 9 份包 README 全部成对（即共 10 份英文镜像，含根）。须确认根 README 是否也要英文镜像，再进入设计。
- 推荐按「先根 README 与共享库（两张解析表承载者）→逐包成对」的分阶段迁移；工作量 M，风险中（无技术未知项，风险来自内容迁移与多门禁联动）。

## 1. 现状调查

### 1.1 文档资产与目录布局

| 资产 | 现状 | 目标差距 |
| --- | --- | --- |
| `README.md`（136 行） | H2：`包清单`、`安装`、`本地开发`、`跨包契约：配置页（整包配置槽）`、`环境`；L7–17 为包清单表（`R-2-CM-PKG-4` 数据源）；6 个围栏块（5 个 `sh` + 1 个文本输出），其中两个 `sh` 块首行不是精确 `# 仓库根`（块首 L54 的 `# 仓库根：装进隔离环境`、块首 L97 的 `# 仓库根（递归全量）`）；无切换行；无英文镜像；安装/卸载段有重复文本 | 需补 `README.en.md`、顶部互链、成对一致性；修正全部 `sh` 首行；把 `DSH_HOME` 推演、配置页跨包契约、源码/测试路径与内部细节下沉 `docs/projects/`；保留包清单表与必要安装/开发/环境命令 |
| `packages/dsh-cost-panel/README.md`（205 行） | H2：安装/开发/功能/`/host 说明`/配置/其他；limits 链接在功能 L74 与其他 L201（旧形态） | 需改目标骨架 `安装/功能/配置/已知限制/开发/其他`、新增英文镜像并成对 |
| `packages/dsh-figma-mcp/README.md`（195 行） | 安装/开发/功能/`/host 说明`/配置/其他；工具表 L70–76、端点拒绝表 L155–158；limits 在 L81/L195 | 同上；内部工具参数/端点细节需下沉或链接 |
| `packages/dsh-git-worktree/README.md`（210 行） | 安装/开发/功能/`/host 说明`/`新增命令`/配置/其他；测试面矩阵 L48–52、工具/端点表；limits L110/L206/L210 | 同上；`新增命令` 等骨架外节并入目标节或下沉 |
| `packages/dsh-open-design-mcp/README.md`（102 行） | 安装/开发/功能/配置/其他；配置字段表 L83–86；大量源码路径；limits L15/L100；测试固定断言 README 第 3 行版本 blockquote | 同上；补 `README.en.md` 时修改 `tests/version.spec.ts` 的固定行位断言 |
| `packages/dsh-open-in-editor/README.md`（135 行） | 安装/开发/功能/`/host 说明`/配置/其他；路由表 L94–98、配置字段表 L113–117；limits L134 | 同上 |
| `packages/dsh-prompt-hub/README.md`（48 行） | 安装/开发/功能/其他；limits L46 | 同上；体量最小、可作首个插件包切片验证 |
| `packages/dsh-session-notification/README.md`（142 行） | 安装/开发/功能/`/host 说明`/配置/其他；事件表 L60–64、端点表 L104–106、配置字段表 L117–122；limits L141 | 同上 |
| `packages/dsh-ui-plus/README.md`（110 行） | 安装/开发/功能/`会话头徽章`/配置/其他；选择器/徽章/配置表；limits L110 | 同上 |
| `packages/dsh-plugin-shared/README.md`（163 行） | 安装/开发/功能/消费方式/设计约束/其他；L37–45 能力面/入口/导出表、L49–114 导出使用方清单表（`R-2-CM-SHARE-4` 数据源）；源码路径密集；limits L116/L163 | 需重排为共享库目标骨架（安装/功能/消费方式/设计约束/已知限制/开发/其他）、补英文镜像；导出使用方表保持中文 README 行首形态 |
| `README.en.md` | 全仓 0 份（`find` 无命中，排除 `node_modules`） | 需补齐（数量以需求确认结果为准，见 §2 待确认项） |
| `docs/projects/` | 仅 `设计稿.md`（定位 blockquote + 编号二级节；`docs/规范维护.md:87` 规定「一主题一文件、不写条款、需要判据时指向 standards、不得被条款引用」） | 需新增 README 细节主题文档；无现成模板可复制规则正文 |
| 8 个插件包 `package.json` 的 `files` | 分别为 `lib`/`locale`/`cordis.patch.yml`/`README.md` 等的子集，均无 `README.en.md`；`dsh-plugin-shared` 无 `files` 字段 | 8 个插件包各追加 `README.en.md`；shared 不新增 `files` |

### 1.2 可复用的门禁与既有模式

- `scripts/check-repo.mjs` 已实装：`checkReadmePair()`（成对、切换行、标题层级、围栏、英文版本，约 4130–4290）、目标骨架 helpers/入口（约 4294–4518）、文档引用 `checkDocRefs()`（4096–4125；`docs/**` 死链与 `sh` 首行、包 README 另判裸路径）、包清单表解析（`readmePackageDirs()` 121–125）、共享库导出使用方表解析（`parseShareRegistry()` 2807–2831）、`checkCoordinates()` 追加包 `README.en.md`（5489–5510）、`files` 允许集含 `README.en.md`（383）与根白名单含 `README.en.md`（1949–1953）。
- 规则面 `20261216-readme-bilingual-rules` 已收口（`phase: implementation-complete`），本 spec 不修改条款与判据；门禁是需求的现成验收面，不需要新脚本。
- `docs/**` 的既有检查面：`docFiles()` 排除 `docs/plans/**`，`docs/projects/` 新增文件会进入死链检查，且 `sh` 代码块首行、`R-1-CM-DOC-8` 同样适用；`docs/**` 不判裸路径（`check-repo.mjs:4084–4094`）。包 README 的坐标检查由 `checkCoordinates()` 覆盖。
- 既有 `docs/projects/设计稿.md` 的形态（定位 blockquote、编号二级节、文首声明非条款载体）可作为新增主题文档的体例参照；`docs/规范维护.md` 对 `docs/projects/` 的定位（一主题一文件、不写条款、不得被条款引用）必须遵守。

### 1.3 约定与测试约束

- 目标骨架条款：插件包中文 `安装→功能→配置→已知限制→开发→其他`，必备 `安装/功能/已知限制/开发`；共享库 `安装→功能→消费方式→设计约束→已知限制→开发→其他`，除 `其他` 外必备；英文标题映射与中文一一对应（见 `docs/standards/1-common-注释与文档.md` `R-1-CM-DOC-5`）。
- 成对条款：顶部切换文本精确；1–6 级标题深度序列、围栏代码块数量/info/正文逐字一致（CRLF→LF）；包级中文/英文版本 blockquote 格式及跨文件版本一致，中文版本与 `package.json` 的关系仍由 `R-2-CM-DEP-2` 管。
- `R-1-CM-DOC-8`：所有 `sh` 代码块首行只能是 `# 仓库根` 或 `# 包目录（packages/<dir>）`；跨文件引用用 markdown 链接；`docs/**` 也判死链与 `sh` 首行。
- 机器解析表：根 `README.md` 包行必须为 `| [packages/<dir>](...) | ...` 行首表格行；共享库表以 `| 导出 |` 表头触发、导出名/消费包名取反引号内容、消费文件列说明位；均只读中文 `README.md`。
- 测试约束：`packages/dsh-open-design-mcp/tests/version.spec.ts:35–38` 用 `split('\n')[2]` 断言包 README 第 3 行为 `> ...v0.16.0`，顶部切换行插入后行位会变，需求 6.5 已允许同批调整该测试；`packages/dsh-open-design-mcp/tests/version.spec.ts:40–44` 还断言 `docs/limits/open-design-mcp.md` 第 3 行版本（本 spec 不改 limits）。
- 其他包测试不读 README 结构（`skill-bundle.spec.ts` 仅测 mock manifest；`git-worktree` 的 README 是临时仓库夹具）。

## 2. 需求可行性分析与差距

| 需求域 | 覆盖的验收标准 | 现状-需求差距（标签） |
| --- | --- | --- |
| 1 根 README 双语重写与根形态 | 1.1–1.5 | **Missing** 根无 `README.en.md`、无顶部切换行；**Constraint** 两个 `sh` 块首行不合 `R-1-CM-DOC-8`（根成对后会被检查）；根不套包骨架（1.4 已满足，成对后继续保持）；根需保留安装/开发/环境命令（1.5） |
| 2 8 个插件包目标骨架与双语成对 | 2.1–2.6 | **Missing** 8 份均无英文镜像、均非目标骨架、均无 `## 已知限制` 节；`/host 说明` 等骨架外节待处置；limits 链接位置不对；**Constraint** 版本 blockquote 格式与 `package.json`、`R-2-CM-DEP-2` 联动 |
| 3 共享库目标骨架与双语成对 | 3.1–3.7 | **Missing** 无英文镜像、无 `已知限制` 节、旧骨架顺序不同（`消费方式/设计约束` 已有但位置在功能后、`开发` 在第二）；导出使用方表位于功能节而目标骨架中 `消费方式`/`设计约束` 的位置需保持表可解析（3.7）；**Constraint** `R-2-CM-SHARE-4` 表形态 |
| 4 细节下沉到主题文档 | 4.1–4.6 | **Missing** `docs/projects/` 无 README 细节主题文档；10 份 README 内含待下沉的安装推演、配置页契约、工具/端点参数、路由/事件/配置内部契约、源码/测试路径；**Unknown** 具体哪些表格/段落按主体迁移到哪篇主题文档，需设计阶段逐份盘点；**Constraint** 配置页契约须与既有配置页规格结论一致，`docs/projects/` 一主题一文件且不作条款载体 |
| 5 机器解析表唯一真源保持 | 5.1–5.4 | **Constraint** 根包清单表与共享库导出使用方表必须留在中文 README 且行首形态不变；当前两张表均存在，需在重写中保留，不得在英文镜像上建立第二数据源；无新增能力 |
| 6 发布清单与改动边界 | 6.1–6.5 | **Missing** 8 个插件包 `files` 未含 `README.en.md`；**Constraint** shared 无 `files` 保持不计；既有 `dsh-open-design-mcp/tests/version.spec.ts` 固定第 3 行断言需同批适配；不修改规则条款、`scripts/**` 判据、业务源码、版本、`docs/limits/**`、`docs/plans/**`、locale |
| 7 全量成对与目标骨架验收 | 7.1–7.5 | **Missing** 目前 0 份英文镜像、0 份包 README 目标骨架、根无成对；门禁当前 9/9 是存量单语兼容分支的结果；**Constraint** 全部迁移后需验证现有 `pnpm check:all` 9/9 与门禁步骤 9 不变，包版本与 limits 版本一致 |

### 2.1 差距标签清单（汇总）

- **Missing**：
  - 10 份 README（1 根 + 8 插件包 + 共享库）中缺少的英文镜像（数量按待确认项）；
  - 9 份包 README 的目标骨架重写（含 `## 已知限制` / `## Known limitations` 节与 limits 链接移入）；
  - `docs/projects/` 的主题文档（当前仅 `设计稿.md`）；
  - 8 个插件包 `package.json` 的 `files` 对 `README.en.md` 的包含；
  - 根 README 的英文镜像与顶部互链（取决于待确认项）。
- **Constraint**：
  - 中文 `README.md` 唯一机器解析源；两张机器解析表的行首形态与英文不替代；
  - 成对顶部精确切换文本、标题深度序列与围栏逐字一致；无版本 blockquote 的根与共享库有各自适用口径（共享库有版本 blockquote）；
  - 包 README 裸路径检查、`docs/**` 死链检查、`sh` 首行工作目录检查；根两个 `sh` 块现为不合规文本，成对后必须修正；
  - `dsh-open-design-mcp/tests/version.spec.ts` 第 3 行固定位置断言，需按目标骨架版式调整测试（不改产品行为）；
  - `docs/projects/` 的单主题、非条款载体、不写判据约定；
  - 不修改规则条款/判据、业务源码、版本与 `docs/limits/**`、`docs/plans/**`、locale；`pnpm check:all` 9/9、步骤 9。
- **Unknown / Research Needed**：
  - 「补齐 9 个 README.en.md」与需求 1.1/7.1 的 10 份计数矛盾（见 §2.2，需用户确认后修订）；
  - 每份 README 中「内部实现与契约细节」的逐节去向（哪些表并入同一篇主题文档、主题文档的命名与拆分粒度）；
  - 英文镜像的翻译口径与术语（保留原词/缩写的范围、表格与代码块的一致性期望）由设计阶段决定；
  - 迁移后根 README 的 `# 仓库根` 命令块是否合并/精简（当前多处命令块但首行不合规）、以及发现两处重复文本的清理方式。
- **复杂度信号**：文档/内容迁移为主，跨 10 份 README、19 或 20 份成对文件、9 个包清单与 1 处既有测试断言；无外部集成、无运行时依赖。

### 2.2 待批准前的需求文本缺口（需先确认）

- 用户输入与 `requirements.md` 引言写「补齐 9 个 `README.en.md`」，但需求 1.1 要求根 `README.md` 同目录提供 `README.en.md`，需求 7.1 要求「根 README 与 9 个包 README 均应当成对存在」。按后者需要 **10 份**英文镜像（根 + 8 插件包 + 共享库）；按前者仅 9 份包英文镜像、根保持单语。
- 规则面 `R-1-CM-DOC-10` 对根 README 的要求是「根 README 成对时」受互链与一致性约束，本身不强制根配英文；因此两种理解都合规，必须由用户裁决。
- 建议：按「根 + 9 份包全部成对」统一为 10 份 `README.en.md`，并修改 `requirements.md` 引言与 `brief.md` 的「9 个」表述（或若选择根不配英文，则同步修订 1.1/1.4/7.1 与根边界）。在确认前不进入 design。

## 3. 实施方式选项

> 本 spec 是文档迁移，不是代码组件改造；选项按「文档资产的组织与迁移方式」划分。

### 方案 A：原地重写现有 README + 在 `docs/projects/` 新建主题文档（推荐方向）

- **做什么**：逐份重写现有 10 份中文 README 为目标骨架/根形态，同步补英文镜像；先把待下沉内容抽到 `docs/projects/` 新主题文档，正文改用相对链接；8 个插件包 `package.json` 的 `files` 各追加 `README.en.md`；同批调整 `dsh-open-design-mcp/tests/version.spec.ts` 的固定行位断言。不新增生成器、模板目录或门禁段。
- **优点**：完全复用已落地的 `scripts/check-repo.mjs` 判据；不触碰规则面与业务源码；根与共享库先做可尽早验证两张解析表；逐包成对让失败范围限于单包。
- **缺点**：10 份中文 + 英文镜像需人工/代理逐份维护，非结构一致性（翻译与细节保真）依赖验收；`docs/projects/` 多篇主题文档的拆分与引用需设计盘点。
- **兼容性**：与现有门禁、机器解析表、白名单均兼容；每完成一个包就回到 `check:repo.mjs docs` 零命中，最终 `pnpm check:all` 9/9。
- **复杂度**：M。

### 方案 B：新建文档生成器/模板（tools/templates）统一产出 README

- **做什么**：新增模板目录或脚本生成骨架、切换行与被翻译后的 README，再提交生成结果；或把校验逻辑做成 README 生成器。
- **优点**：骨架/切换行不易漏；跨包一致性由工具保证。
- **缺点**：引入新脚本/模板资产，超出本 spec 只允许 README、`docs/projects/**`、8 包 `files`、既有测试调整的改动边界；门禁已有结构校验，额外生成器增加维护面且英文翻译仍需人工/代理完成；对单次迁移而言过度工程。
- **复杂度**：M–L；**不推荐**。

### 方案 C：先建全量内容清单与主题文档，再顺序重写并逐包成对（混合方式）

- **做什么**：先对 10 份 README 逐文件产出「段落/表格 → 目标章节或主题文档」的内容映射（作为 spec 内证据，不落库为规则/脚本），同时创建 `docs/projects/` 主题文档；然后按「根 README → 共享库 → 单插件包」顺序每次只迁移一份并成对，验收后再下一份；`files` 与既有测试调整在对应包迁移同批完成。
- **优点**：内容不丢失有可核对清单；解析表承载者先验；单包失败不影响其他；同时保留手工文档的自然表达。
- **缺点**：前置内容盘点需要一次全量阅读（10 份 README 共 1446 行）；顺序推进的 wall-clock 较长；若清单维护不当会多一份与 final README 不同步的中间事实（须只作任务证据、不留在交付文档）。
- **复杂度**：M；**可选，作为方案 A 的执行策略/风险缓解**。

## 4. 工作量与风险

- **工作量：M（约 3–7 天等量）** — 依据：10 份中文 README 共 1446 行需重写/迁移，新增英文镜像（按确认 9 或 10 份）、`docs/projects/` 主题文档与 8 个包清单；结构判据已存在，自动化验收成本低，但内容翻译与细节保真需要逐份处理。
- **风险：中** — 依据：无技术未知项，风险集中在多门禁联动（机器解析表行首形态、成对标题/围栏逐字一致、版本 blockquote 行位测试、`docs/**` 死链/`sh` 首行）与内容下沉的边界判断；任一包中途成对但英文结构不一致会立刻导致门禁红，可被既有门禁及早捕获。

## 5. 面向设计阶段的建议

- **偏好的方式**：方案 A，按方案 C 的顺序执行——先根 README 与共享库（验证两张机器解析表），再逐个插件包成对；每个包一次切片内同时完成中文重写、英文镜像、limits 链接与 `files`，并立即回归 `docs` / `packages` / `shared` 门禁。
- **关键决策（需设计明确）**：
  1. 英文镜像数量与根 README 是否成对（取决于 §2.2 用户确认）；
  2. 每份 README 哪些段落/表下沉到 `docs/projects/` 的哪篇主题文档，主题文档的命名与目录组织（遵守一主题一文件与不得被条款引用）；
  3. 根 README 的 `sh` 命令块如何满足 `# 仓库根`（当前两处不合规）与重复文本清理；
  4. 共享库中文 README 中导出使用方表在新骨架下的位置，使其既在 `消费方式`/`功能` 目标结构内又不破坏 `R-2-CM-SHARE-4` 的首行触发形态；
  5. `dsh-open-design-mcp/tests/version.spec.ts` 的调整方案（改为按目标骨架可接受的行位或不依赖行位，保持其版本校验目的）。
- **带入设计阶段的调研项**：
  - 逐份 README 的内容迁移映射（10 份，含表格/代码块/源码路径清单）与主题文档拆分方案；
  - 英译术语表/保留原词清单（`DSH_HOME`、profile、`/host 面`、包名等）与表格一致性策略；
  - 核对配置页整包配置槽契约迁入 `docs/projects/` 时与既有配置页规格结论的逐点对应（不新增口径）。
- **验证命令（现状推导，设计阶段可复用）**：`pnpm check:all`（全量，9 项）；`node scripts/check-repo.mjs docs`；`node scripts/check-repo.mjs coordinates`；`node scripts/check-repo.mjs packages`；`node scripts/check-repo.mjs shared`；`node scripts/check-repo.mjs root package-json`；`node scripts/check-repo.mjs spec`；包单测 `pnpm -C packages/<pkg> test`（无过滤参数，恒跑全包）。基线 `pnpm check:all` 9/9 已通过；当前 worktree 有未提交的 `.kiro/steering/roadmap.md` 与 `.kiro/specs/20261217-readme-bilingual-refactor/`（规格产物）。

## 6. 参考来源

- `.kiro/specs/20261217-readme-bilingual-refactor/requirements.md`、`brief.md`、`spec.json`
- `.kiro/specs/20261216-readme-bilingual-rules/requirements.md`、`design.md`（规则面边界与相邻期望）
- `docs/standards/1-common-注释与文档.md`（`R-1-CM-DOC-2` / `-5` / `-8` / `-10`）
- `docs/standards/1-common-工程基线.md`（`R-2-CM-DEP-2`、`R-1-CM-RT-10`）
- `docs/standards/2-common-插件包骨架.md`（`R-2-CM-PKG-4`）、`docs/standards/2-common-跨包共享与复制.md`（`R-2-CM-SHARE-4`）
- `docs/规范维护.md`（`docs/projects/` 定位与一主题一文件约定）
- `scripts/check-repo.mjs`（`checkDocRefs()`、`checkDocs()`、`checkCoordinates()`、`readmePackageDirs()`、`parseShareRegistry()`、`allowed` / `ROOT_ALLOWED_FILES`）
- `README.md`、`packages/*/README.md`、`packages/*/package.json`、`packages/dsh-open-design-mcp/tests/version.spec.ts`、`docs/projects/设计稿.md`
- `.kiro/settings/rules/gap-analysis.md`

---

## 设计综合（design-synthesis）

### 1. 泛化

本 spec 的 7 个需求域共享同一个底层结构：**一份中文文档资产对应一份镜像/一份事实来源，并由既有门禁核对形态**。因此设计统一为 `ReadmePairContract`（根/插件包/共享库三种 `kind`，共用切换行、标题层级/代码块、版本与定位段规则，根仅差异在不套包骨架、不要求版本 blockquote）与单一 `ContentDestinationMap`（每个 README 的内部细节按主题迁入一篇 `docs/projects/` 文档）。不为每个包设计不同的文档契约；共享库只多一个导出使用方表的保留契约，根只多一个自定义二级标题与包清单表约束。

### 2. 自建与采纳

- 采纳既有 `scripts/check-repo.mjs` 的全部 README/文档/清单判据与 `pnpm check:all`，不新增检查脚本、lint 规则或生成器；规则面 `20261216-readme-bilingual-rules` 的负例复验视为既有验证能力。
- 采纳既有 `docs/projects/` 体例（`设计稿.md` 的定位 blockquote + 非条款载体声明）与 `docs/规范维护.md` 的「一主题一文件、不写条款、需要判据时指向 `standards/`」约定，不新建文档目录层级。
- 采纳现有 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的解析入口与行首形态，不改变解析代码；手动迁移两张表。
- 自建项仅为本 spec 的 11 篇 `docs/projects/` 主题文档（承载需求 4.1 指定的内部实现与契约细节）与 10 份 `README.en.md`（需求 1–3 要求）；无外部依赖需要调研，无需 WebSearch/WebFetch。

### 3. 简化

- 不新增生成器、模板目录或一次性脚本：结构判据已存在，生成器会超出需求 6.4 的改动边界并增加双份形态维护。
- 主题文档按「根：安装与隔离环境、配置页整包配置槽契约各 1 篇；9 个包：各 1 篇内部契约」共 11 篇组织，每篇单一主题、直接由对应 README 链接；不建额外总索引文件。
- 不迁移/改写 `docs/projects/设计稿.md`、`docs/standards/**`、`docs/limits/**` 或 `docs/plans/**`；不处理与迁移无关的文档问题。
- 既有测试只调整唯一绑定 README 旧固定行位的 `version.spec.ts` 断言，其他测试与源码保持原样。

## 设计决策（design 阶段）

### 决策：根 README 与 9 个包 README 共 10 份英文镜像

- **背景**：差距分析发现用户输入/引言/路线图写「9 个 README.en.md」，但需求 1.1、7.1 要求根 README 与 9 个包 README 全部成对。用户随后以 `/kiro-spec-design ... -y` 按建议继续；按「根 + 9 个包全部成对」统一为 10 份。
- **考虑过的备选**：1. 10 份（根 + 8 插件包 + 共享库）；2. 9 份（仅 8 插件包 + 共享库，根保持单语并改需求 1.1/1.4/7.1）。
- **选定的做法**：10 份英文镜像；需求引言/范围内、brief 的 In 与 roadmap 的对应计数已从 9 修正为 10（不改任何验收标准）。
- **理由**：满足「全部成对」与根 README 双语入口；规则面允许且要求成对时根进入 `R-1-CM-DOC-10` 检查，不改变规则。
- **取舍**：多一份根 README 英文翻译与链接维护；换来根读者有英文入口且与已批准需求 1.1/7.1 一致。
- **后续事项**：核验根 `README.en.md` 的标题层级/代码块与中文一致且无死链、`sh` 首行合规；8 个插件包 `files` 不包含根 README（根不发布）。

### 决策：内部细节按「根 2 篇 + 每包 1 篇」下沉 `docs/projects/`

- **背景**：需求 4.1 指定 `DSH_HOME` 推演、配置页整包配置槽契约、各包端点/工具参数表、路由/事件/配置内部契约、源码与测试引用必须只在主题文档；需求 4.4 要求每篇单一主题且不是条款载体。
- **考虑过的备选**：1. 单篇 `插件内部契约.md` 收录全部包；2. 每包一篇 `内部契约-<short>.md`；3. 仅根两篇，包细节留在 README。
- **选定的做法**：2 + 根两篇 = 11 篇。映射固定：根 `安装与隔离环境.md`、`配置页整包配置槽契约.md`；9 个包各 `内部契约-<short>.md`（`cost-panel`、`figma-mcp`、`git-worktree`、`open-design-mcp`、`open-in-editor`、`plugin-shared`、`prompt-hub`、`session-notification`、`ui-plus`）。
- **理由**：每篇单一主题满足 4.4；单篇大杂烩会让 package 切片互相写同一文件；细节留在 README 违反 4.1。每包一篇还让任务写范围互不相交。
- **取舍**：文档数量增加（11 篇），但每篇短小且与包的 limits 短名对齐；Reader 通过 README 的链接按需跳转。
- **后续事项**：核对 11 篇均有定位 blockquote 与非条款载体声明、无死链、无 README 重复事实；共享库的 `消费方式` / `设计约束` / 导出使用方表仍在 README，不整段下移。

### 决策：README 保留「使用说明 + 用户可操作配置字段表」，下沉「实现/内部契约」

- **背景**：需求 4.2 要求 README 只保留使用者需要的功能、安装、配置概览、已知限制入口、开发与环境说明；需求 4.1 又要求配置字段的内部契约细节下沉。需要明确配置表的归属，避免使用者无法配置。
- **选定的做法**：README 的 `## 配置` 保留字段/类型/默认值/说明等用户可操作信息；把跨包配置槽注册/字段行实现/内部语义与源码测试引用等实现细节下沉 `配置页整包配置槽契约.md` 或各包 `内部契约-<short>.md`。工具参数表、`/host` 端点/路由表、事件/选择器/测试面矩阵、源码与测试路径全部下沉。
- **取舍**：不把面向用户的配置表整表删除，保持 README 可用；实现侧细节仍集中到主题文档。
- **后续事项**：逐包核对 README 无 `/host` 内部端点表、无源码路径/测试矩阵，主题文档无对应事实缺失。

### 决策：共享库导出使用方表留在中文 README 的 `## 消费方式`

- **背景**：需求 3.7 要求保留该表且 `R-2-CM-SHARE-4` 解析；目标骨架要求 `消费方式` 与 `设计约束` 必备；需求 4.2 要求内部细节下沉。
- **选定的做法**：表保留在中文 README，置于 `## 消费方式` 节，表头 `| 导出 | 消费包 | 消费文件 |` 与行首形态不动；`## 功能` 保留能力面表；`## 设计约束` 保留；源码/测试路径等实现细节进 `内部契约-plugin-shared.md`。
- **理由**：符合表语义与目标骨架；`R-2-CM-SHARE-4` 在整份中文 README 扫描表头，节位置不影响解析。
- **后续事项**：迁移后运行 `node scripts/check-repo.mjs shared` 零条目；临时仅改英文表确认判定结果不变。

### 决策：`version.spec.ts` 改为在首个二级标题前定位版本行

- **背景**：`packages/dsh-open-design-mcp/tests/version.spec.ts` 读中文 README 第 3 行断言版本 blockquote；插入顶部切换行后第 3 行不再是版本行。
- **选定的做法**：保留文件与断言目的（版本 blockquote 以 `>` 开头且含 `v0.16.0`），改为在首个二级标题前的头部区段定位版本 blockquote 行；`docs/limits/open-design-mcp.md` 第 3 行断言不动。
- **理由**：需求 6.5 允许同批调整旧版式测试；不改产品行为、不把版本行挪到非标准位置；最小改动。
- **后续事项**：与 `dsh-open-design-mcp` README 对同批完成，运行该包测试与全量 `pnpm check:all`。

## 风险与缓解

- 多门禁联动（成对/骨架/文档引用/坐标/机器解析/白名单）任一包出错导致全量红 → 每包切片后立刻运行对应 `check-repo` 段；根与共享库先验解析表；最终只跑一次全量。
- 英文镜像机械通过但语义/表头与中文不一致 → 人工逐节核对翻译、表头与配置字段；英文镜像由中文最终版反写，不使用机器生成脚本。
- 配置字段表误下沉导致 README 不可用 → 按「README 保留用户可操作配置字段表、实现契约下沉」的归属规则逐文件复核。
- 根 README 两个历史 `sh` 首行与 `R-1-CM-DOC-8` 冲突 → 根成对前统一改为精确 `# 仓库根`，并清理安装/卸载重复文本。
- 主题文档与 README 双份事实 → 对照 `ContentDestinationMap` 删除 README 旧正文；每篇主题文档需被来源 README 链接且 `docs` 段零死链。
- 英文表变化影响判定（回归风险） → 最终验证临时仅改英文表并确认 `packages` / `shared` 段判定不变后还原。
- 需求批准状态与「9 份 vs 10 份」计数不确定性 → 已统一为 10 份并修正需求引言/brief/roadmap 计数；用户以 `-y` 继续 design；进入 tasks 前若有异议可回到需求阶段修订。

## 设计阶段调研项关闭情况

- **英文镜像数量**：已定 10 份（根 + 9 包）；需求引言/范围、brief 与 roadmap 的计数已同步修正。
- **内容迁移逐节映射**：已定 11 篇主题文档与内容来源表（见本文件 `设计决策` 与 `design.md` 的 `Topic Docs Extraction` 映射表）。
- **英译术语口径**：由迁移任务按「保留原词/产品名/包名/`DSH_HOME`/profile/命令与代码块原文、自然语言说明翻译」执行；不另设术语表文件。
- **根 README `sh` 首行与重复文本**：设计已指定修正方式；根 README 重写时一并处理。
- **配置页契约与既有规格一致性**：设计已指定只迁事实不改口径；任务中对照既有配置页规格结论复核。
