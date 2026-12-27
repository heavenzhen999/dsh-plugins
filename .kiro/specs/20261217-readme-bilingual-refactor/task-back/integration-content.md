# 集成核对：内容唯一真源、主题文档与改动边界（任务 5.2）

- 日期：2026-12-18（Asia/Shanghai）
- 当前 HEAD：`33fc7d4ce59f71a6b0bea79bef034485cb4da11b`
- 基线 HEAD（`task-back/baseline-pre.md`）：`db30313573d7f1961be8b046a257cfc15f505250`
- 核对结论：门禁与改动边界符合；11 篇主题文档与 10 对 README 的结构、链接、映射核对通过；**未满足项 0 项**。上轮 U1（`docs/projects/配置页整包配置槽契约.md` 第 4 节对 `dsh-figma-mcp` 启用字段的旧口径）已在本任务边界（`Topic Docs Extraction`）内修正并复验，详见 §4 / §7。

## 1 门禁命令

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` | `0` | 0 | 输出 1 行：`check:repo通过（扫描 8 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

- 未运行 `pnpm check:all`（留给 6.1）；未新增测试、未改规则条款/判据/`scripts/**`。
- 门禁输出逐字即上行摘要，无其它条目。

## 2 改动范围与边界核对

- `git status --porcelain`：工作区为 `M docs/projects/配置页整包配置槽契约.md`（任务 5.2 边界内的主题文档修正）与 4 份未跟踪 `task-back/` 证据（`debug-5.2.md`、`integration-content.md`、`negative-not-applicable.md`、`impl-5.2.md`）；无其它已修改或未跟踪产品文件。任务 1–4.8 的产物已由父控制器提交（HEAD `33fc7d4c`），10 份新建 `README.en.md` 与 11 篇新建 `docs/projects/` 主题文档由下列两道 diff 与 `git ls-files --others` 枚举。
- `git diff --name-only <基线 HEAD>`（工作区，含未提交）与 `git diff --name-only <基线 HEAD> HEAD`（已提交）在受版本控制文件集合上一致（共 75 个，主题文档修正的文件已在集合内）；`git -c core.quotepath=false diff --name-only <基线 HEAD> HEAD` 共 75 个文件，全部落入允许集合，无越界路径：

| 类别 | 数量 | 文件 |
| --- | --- | --- |
| README（根 + 9 包，中英文） | 20 | `README.md`、`README.en.md`；`packages/{dsh-cost-panel,dsh-figma-mcp,dsh-git-worktree,dsh-open-design-mcp,dsh-open-in-editor,dsh-plugin-shared,dsh-prompt-hub,dsh-session-notification,dsh-ui-plus}/README.{md,en.md}`（10 份新建 `README.en.md` 均在其中） |
| `docs/projects/` 新主题文档 | 11 | `安装与隔离环境.md`、`配置页整包配置槽契约.md`、`内部契约-{cost-panel,figma-mcp,git-worktree,open-design-mcp,open-in-editor,plugin-shared,prompt-hub,session-notification,ui-plus}.md` |
| 8 个插件包 `package.json` | 8 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| README 版式适配测试 | 1 | `packages/dsh-open-design-mcp/tests/version.spec.ts`（`+11/-3`，仅把中文 README 版本 blockquote 断言从固定第 3 行改为首个二级标题前头部区段定位，保留 `> ` 前缀与 `v0.16.0` 校验；`docs/limits/open-design-mcp.md` 断言未变） |
| 既有 steering | 1 | `.kiro/steering/roadmap.md` |
| 规格产物 | 34 | `.kiro/specs/20261217-readme-bilingual-refactor/**` |

- 8 个 `package.json` 的逐文件 diff 只含 `files` 追加 `"README.en.md"` 一行（其中 5 份在 `"README.md"` 行尾补逗号后新增一行，3 份直接在 `"README.md",` 后新增一行），版本、`exports`、locale 元数据等其它字段零改动；`packages/dsh-plugin-shared/package.json` **未改**（无 `files` 字段）。
- 以下受保护路径对基线 diff 为 0：`docs/limits/**`、`docs/plans/**`、`docs/standards/**`、`docs/规范维护.md`、`docs/门禁规范.md`、`docs/projects/设计稿.md`、`scripts/**`、`**/locale/**`、根 `package.json`、`pnpm-lock.yaml`、任何包源码与 `src/version.ts`；版本号未改。
- 结束状态：工作区仅有 `docs/projects/配置页整包配置槽契约.md` 的边界内修正（§4）与 4 份未跟踪 `task-back/` 证据文件（`debug-5.2.md`、`integration-content.md`、`negative-not-applicable.md`、`impl-5.2.md`）；无临时改动残留。

## 3 11 篇主题文档核对

统一检查（Python 扫描 + 人工阅读）：每篇均有 `#` 一级标题、首个 `##` 之前的定位 blockquote（`> 定位：…`）与 `本文**不是条款载体**` 声明；反向核对全部 markdown 相对链接（文件与锚点）目标存在；`docs/standards/**` 与 `scripts/**` 未引用这些主题文档。

| 主题文档 | 定位 blockquote + 非条款载体声明 | 来源 README 相对链接可达（中 / 英） | 死链 | 内容映射对照 |
| --- | --- | --- | --- | --- |
| `安装与隔离环境.md` | 有 | 根 `README.md` / `README.en.md` 各 1 处 | 0 | 覆盖 `DSH_HOME` 与 `$DSH_HOME/profiles/<name>`、两候选、TTY/CI 规则与候选菜单、预设不弹菜单、显式下发子进程、`install:local` / `uninstall:local` 流程与三段清单、生效路径输出、`--help`；根 README 对应细节已删 |
| `配置页整包配置槽契约.md` | 有 | 根 `README.md` / `README.en.md` 各 1 处（另被 9 篇内部契约交叉链接） | 0 | 覆盖适用 8 包、注册项四样、重复注册、卡序、卡面、文案、视觉真源、共享 `Select`、两个开关分工；根 README 整节已删。一致性满足（§4 已按已批准规格与仓内事实修正） |
| `内部契约-cost-panel.md` | 有 | `dsh-cost-panel` 中 / 英各 3 处 | 0 | 覆盖 `session_usage` / `cost_route_pick` 参数与返回表、`/host` 9 条端点与字段、配置实现内部细节、源码/测试路径 |
| `内部契约-figma-mcp.md` | 有 | `dsh-figma-mcp` 中 / 英各 5 处 | 0 | 覆盖 5 个工具职责/参数表、`/host` 两条端点与拒绝表、配置实现内部细节、随包技能注册面、源码/测试路径 |
| `内部契约-git-worktree.md` | 有 | `dsh-git-worktree` 中 / 英各 5 处 | 0 | 覆盖测试面矩阵、模型工具表、`/host` 7 端点表与只读服务、命令注册与武装、配置内部契约、GUI 注入、源码/测试路径 |
| `内部契约-open-design-mcp.md` | 有 | `dsh-open-design-mcp` 中 / 英各 3 处 | 0 | 覆盖三条本机路由与错误面、配置解析与端点探测、注册/状态折叠/连接测试、配置页注册与字段面、源码/测试路径 |
| `内部契约-open-in-editor.md` | 有 | `dsh-open-in-editor` 中 / 英各 3 处 | 0 | 覆盖 `/host` 路由与错误码表、编辑器名册/三平台定位/启动、图标提取与缓存、配置内部契约、菜单/跨插件服务/路径解析、字段面、源码/测试路径 |
| `内部契约-plugin-shared.md` | 有 | `dsh-plugin-shared` 中 / 英各 2 处 | 0 | 覆盖入口与产物形态、源码落点与视觉自持、测试环境与布局、新增导出流程、纯度门与入口约束；能力面表、导出使用方表、消费方式与设计约束按映射保留在 README |
| `内部契约-prompt-hub.md` | 有 | `dsh-prompt-hub` 中 / 英各 2 处 | 0 | 覆盖词库文件与存储、host 路由与错误面、配置/设置卡内部契约、客户端行为与面板/剪藏、六面布局、源码/测试路径 |
| `内部契约-session-notification.md` | 有 | `dsh-session-notification` 中 / 英各 3 处 | 0 | 覆盖事件与发声机制内部表、`/host` 语音端点表、配置内部契约与历史变更、客户端装配与国际化、源码/测试路径 |
| `内部契约-ui-plus.md` | 有 | `dsh-ui-plus` 中 / 英各 2 处 | 0 | 覆盖选择器与激活机制、会话头模型徽章内部契约、配置内部契约、源码/测试路径 |

## 4 配置页整包配置槽契约与既有配置页规格一致性核对

对照来源：已批准规格 `20261211-config-page-basics`（requirements:45、design:249）、`20261214-config-page-design-alignment`、`20261215-config-page-form-revision`（requirements:18）及当前源码/README。

| 契约要点 | 既有规格已批准结论 | `配置页整包配置槽契约.md` | 判定 |
| --- | --- | --- | --- |
| 槽与入口 | 8 包统一走 `plugins.bundle.config`，配置页只有一级（`20261211-config-page-basics` design「宿主按包配置槽 `plugins.bundle.config`」「只在一级」；源码 `registerBundleConfigPage` 覆盖 8 包，无 `plugins.row.config` 残留） | §1 一致 | 满足 |
| 注册项 | 包名（槽 key）= npm 包名、命名空间 = profile 条目 id、字段表、卡组件；keyed 槽重复注册抛错；无 `order`；卡序/卡头/版本行/保存行由宿主承担（`20261211-config-page-basics` design 注册选项四必填；`20261215-config-page-form-revision` design） | §1 一致 | 满足 |
| 卡面与文案 | `PluginConfigPage` 注册点映射 `view`/`t`；`summary` 一行摘要、`page` 整页；字段行用 `SettingsFieldRow` + 常驻「恢复默认」；保存唯一入口在宿主表单底部；`locale` + `SHELL_TEXT` 合词（`20261211`–`20261215` 三份规格与「恢复默认」统一约定） | §2 一致 | 满足 |
| 视觉真源与 `Select` | 共享三份 CSS module + `classes.ts` + shell 一致性守卫测试；共享 `Select` 触发器样式与 `align="end"` / `portal` / 非 dense 缺省（`20261214-config-page-design-alignment`） | §3 一致 | 满足 |
| 行开关 vs 配置卡「启用」 | 行开关 = 卸载级（对应 profile patch 条目的 `disabled` 键，缺省即开、`disabled: true` 即整包不加载，`docs/standards/2-client-配置页形态.md:140`）；卡内 `enabled` = 包加载后的功能开关：`dsh-figma-mcp`（默认 `true`，门控 5 个 `figma_*` 工具，`20261211-config-page-basics` design:249 双层语义）、`dsh-open-design-mcp`（默认 `false`，门控 MCP 工具）、`dsh-ui-plus`（默认 `true`，标签「启用侧栏样式修正」，控制侧栏展开态样式修正与模型徽章挂载）均有卡内 `enabled`；`dsh-cost-panel` 无布尔启用字段；`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification` 无顶层 `enabled` 而各有局部开关（各包 `src/shared/config.ts`、`worktree-switches.ts` 与 README 为证） | §4 已按包列事实——3 个有卡内 `enabled`（figma / open-design / ui-plus），5 个无顶层 `enabled` 并写明各自开关（cost-panel 无布尔启用字段；git-worktree 五开关 + `dirName`；open-in-editor 三显示开关；prompt-hub `promptButtonEnabled`；session-notification `volume` + 三事件 `enabled`）；删除「figma 已删 `config.enabled`、行开关为唯一加载边界」与无据的「开启期间插件真在跑」旧口径 | 满足 |

- 上轮 U1 根因：该旧句随基线根 `README.md`（`db303135:README.md:93`）原样下沉；其「`config.enabled` 已删」是已被 `20261211-config-page-basics` 推翻的 `20261207-figma-two-level` 旧口径（后者在 `20261211-config-page-basics` 中取消组件详情页并恢复 figma 卡内 `enabled` 参数）。完整调查见 `task-back/debug-5.2.md`。
- 修正位置：`docs/projects/配置页整包配置槽契约.md` §4（第 28–33 行）；仅改写该节事实，未动根 README、源码、`tasks.md` 或其它主题文档。修正后主题文档的定位 blockquote、非条款载体声明与 README 相对链接均保持可达。
- 复核命令：重跑任务 5.2 指定门禁（退出码 0、零条目）与旧口径 rg（`唯一加载边界` / `在本轮把` / 旧 figma 与 cost-panel 并列表述）均 0 命中。

## 5 10 对 README 核对

统一检查：10 对（根 1 对 + 包 9 对）`README.md` 与 `README.en.md` 均存在；切换行与标题层级/围栏一致性由 `check-repo docs` 通过；全部包 README 均已退出旧四节兼容分支——`scripts/check-repo.mjs:4498-4505` 在 `README.en.md` 存在时只走目标骨架判定，`else` 分支（旧四节兼容）无任何包命中；英文版均含定位段、`Known limitations` 内 limits 链接、配置字段表（共享库无配置节，不适用）、开发命令与安装命令（共享库不适用 `dsh plugin`，保留 `devDependencies` 消费说明）。已下沉内容（`/host` 端点表、工具参数表、源码/测试路径、内部契约细节）在 README 正文不再出现，仅保留主题文档相对链接（`dsh-plugin-shared` 的机器解析导出使用方表按设计保留在中文 README，英文镜像表不参与解析，见 5.1 证据）；用户可见的功能、安装、配置字段表、已知限制入口与开发/环境说明完整保留。

| README 对 | 存在/成对 | 骨架（门禁） | 已下沉内容不在正文重复 | 用户可见信息保留 | 主题文档链接 | 判定 |
| --- | --- | --- | --- | --- | --- | --- |
| 根 `README.md` / `README.en.md` | 存在 | 根形态（4 个自定义二级节 `Package list / Installation / Local development / Environment`，不触发包骨架） | `DSH_HOME` 细节、配置页整节已删，仅留指针 | 包清单表 9 行未变（5.1 已逐字核对）、安装/卸载命令、`# 仓库根` 首行、本地开发、环境、limits 入口保留 | 2 篇主题文档，相对链接可达 | 满足 |
| `dsh-cost-panel` | 存在 | 目标骨架通过 | 工具参数/`/host` 端点/内部契约/源码路径已删 | 安装、功能、`配置` 10 字段表（与基线字段逐项一致）、`已知限制` limits 链接、开发命令、环境说明保留 | `内部契约-cost-panel.md` 可达 | 满足 |
| `dsh-figma-mcp` | 存在 | 目标骨架通过 | 工具参数/端点拒绝表/配置内部细节/源码路径已删 | 安装与使用前置、功能、配置 `enabled` 表（2 项与基线一致）、limits 链接、开发命令保留 | `内部契约-figma-mcp.md` 可达 | 满足 |
| `dsh-git-worktree` | 存在 | 目标骨架通过 | 测试矩阵/工具参数/端点/内部契约/源码路径已删 | 安装、功能、`/worktree` 命令、`dirName` 配置字段表、limits 链接、开发命令保留 | `内部契约-git-worktree.md` 可达 | 满足 |
| `dsh-open-design-mcp` | 存在 | 目标骨架通过 | 端点/解析/探测/注册细节/源码路径已删 | 安装、功能、`enabled` / `rawConfig` 配置表、limits 链接、开发命令保留 | `内部契约-open-design-mcp.md` 可达 | 满足 |
| `dsh-open-in-editor` | 存在 | 目标骨架通过 | `/host` 路由/内部契约/源码路径已删 | 安装与回滚、功能与使用、配置 3 字段表、limits 链接、开发命令保留 | `内部契约-open-in-editor.md` 可达 | 满足 |
| `dsh-plugin-shared` | 存在 | 共享库目标骨架通过 | 入口/源码/测试/内部实现细节已删；能力面表与导出使用方表按设计保留 | 安装（`devDependencies`）、功能（能力面表）、消费方式（导出使用方表 + 导入示例）、设计约束、limits 链接、开发命令保留（无配置节，与骨架一致） | `内部契约-plugin-shared.md` 可达 | 满足 |
| `dsh-prompt-hub` | 存在 | 目标骨架通过 | 词库路径/host 路由/面板内部细节/源码路径已删 | 安装、功能、配置 `promptButtonEnabled` 表（新增配置节，未丢字段）、limits 链接、开发命令保留 | `内部契约-prompt-hub.md` 可达 | 满足 |
| `dsh-session-notification` | 存在 | 目标骨架通过 | 事件表/语音端点/内部契约/源码路径已删 | 安装、功能（试听/上传/音量）、配置 4 字段表、limits 链接、开发命令、升级说明保留 | `内部契约-session-notification.md` 可达 | 满足 |
| `dsh-ui-plus` | 存在 | 目标骨架通过 | 选择器表/内部行为细节/源码路径已删 | 安装、功能（样式修正/会话头徽章）、配置 2 字段表、limits 链接、开发命令与环境说明保留 | `内部契约-ui-plus.md` 可达 | 满足 |

- 配置字段表基线对比（Python 提取 `## 配置` 表格首列）：`cost-panel` 10/10、`figma-mcp` 2/2、`git-worktree` 2/2、`open-design-mcp` 3/3、`open-in-editor` 4/4、`prompt-hub` 0→2（基线无配置节，新增 `promptButtonEnabled`，无字段丢失）、`session-notification` 5/5、`ui-plus` 3/3；缺失字段 0。
- 英文 README 关键锚点核对（Python）：9 包 `Known limitations` 均含对应 `docs/limits/<short>.md` 相对链接；配置字段表与开发命令在中文有内容的包中英文一致具备；`Installation` 均含单包 `dsh plugin` 安装命令（共享库按其消费方式不适用）；主题文档链接数与中文一致。
- 说明：README 英文版为中文版镜像，成对一致性（标题层级、围栏代码块）由 `check-repo docs` 的 `R-1-CM-DOC-10` 零条目背书。

## 6 负例不适用

见 `task-back/negative-not-applicable.md`（本 spec 不改规则条款与判据、不新增负例；规则面负例复验已在 `20261216-readme-bilingual-rules` 完成，迁移期以既有门禁在真实迁移结果上的零命中、5.1 的英文表非解析源核对与 `R-1-CM-DOC-2`/`-8` 既有检查为证）。

## 7 未满足项与处置

| 编号 | 要求 | 状态 | 说明 |
| --- | --- | --- | --- |
| U1 | Requirement 4.6 / 任务 5.2「配置页整包配置槽契约文档与既有配置页规格已批准结论一致」 | 已修正并复验 | `docs/projects/配置页整包配置槽契约.md` §4 已按包列明 8 包的卡内 `enabled` / 局部开关事实（3 个有卡内 `enabled`：figma 默认 `true` 门控 5 个 `figma_*` 工具、open-design 默认 `false` 门控 MCP 工具、ui-plus 默认 `true` 控制侧栏样式修正与模型徽章；cost-panel 无布尔启用字段；git-worktree / open-in-editor / prompt-hub / session-notification 各有局部开关、无顶层 `enabled`），行开关按条款 `docs/standards/2-client-配置页形态.md:140` 写为 profile patch 条目的 `disabled` 键（缺省即开、`disabled: true` 即整包不加载），与卡内 `config.enabled` 区分；删除「figma 已删 `config.enabled`、行开关为唯一加载边界」与无据的「开启期间插件真在跑」旧口径；修正属任务 5.2 的 `Topic Docs Extraction` 允许范围，根因一句见 `task-back/debug-5.2.md`。 |

- 未满足项合计：0；配置页整包配置槽契约与既有配置页规格已批准结论一致。
