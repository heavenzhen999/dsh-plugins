# 实现计划

- [x] 1. 执行期前置与修改前基线
  - 在工作区根执行 `pnpm install --frozen-lockfile`，并创建证据目录 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/`。
  - 记录修改前基线：运行 `node scripts/check-repo.mjs docs coordinates root package-json packages shared` 与 `node scripts/check-repo.mjs spec`，把命令、退出码与结果摘要落盘 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/baseline-pre.md`；同时在同文件记录基线 `git rev-parse HEAD` 与 `git status --porcelain`（列入既有 `.kiro/steering/roadmap.md` 改动与未跟踪的 `.kiro/specs/20261217-readme-bilingual-refactor/`），供 5.2 核对改动范围。
  - 本 spec 的全量 `pnpm check:all` 留到收尾 6.1 只运行一次，此处不运行。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-1.md`。
  - 可观察完成：工作区 `node_modules` 存在；`task-back/baseline-pre.md` 已生成且记录两条基线命令均为 `RC=0` 且无条目、记录基线 HEAD 与 `git status --porcelain`；`task-back/impl-1.md` 已生成。
  - _Boundary: Verification & Evidence_
  - _Requirements: 7.3_

- [x] 2. 根 README 与根主题文档迁移
- [x] 2.1 重写根 README 并下沉根主题细节
  - 把根中文 README 重写为根形态：二级标题保持 `包清单`、`安装`、`本地开发`、`环境`（不套包骨架）；保留 `## 包清单` 表格及其 `| [packages/<dir>](...) |` 行首形态与包集合；保留使用者安装、本地开发与环境准备所需的最小命令和说明；清理安装/卸载段重复文本。
  - 新建 `docs/projects/安装与隔离环境.md`：按 `docs/projects/设计稿.md` 体例写定位 blockquote、非条款载体声明与正文；逐项承载 `DSH_HOME` 与 profile 落点、交互/非交互选择规则（TTY/CI 判定、候选菜单、显式输入、无默认、重试上限）、`install:local` / `uninstall:local` 的内部流程与输出（三段清单、`--help`、`DSH_HOME` 显式下发、两个 profile 候选与显式设置说明）以及安装/卸载段重复文本清理后的完整事实；从根 README 相对链接该文档并删除 README 中已下沉内容。
  - 新建 `docs/projects/配置页整包配置槽契约.md`：按同一体例逐项承载根 README 整节 `跨包契约：配置页（整包配置槽）`——适用对象（8 个插件包）、注册项四样、重复注册、卡序由宿主决定、卡面（`view`/`t` 映射、`summary`/`page`、`SettingsFieldRow`、宿主表单底部唯一保存入口）、文案、视觉真源（shared 组件 module、`classes.ts` 与 shell CSS 守卫测试）、共享 `Select` 缺省口径（`align=end`、`portal`、非 dense 行距）——以及 `两个开关的分工`（行开关是卸载级 vs 配置卡启用是日常停用）；内容与既有配置页规格已批准结论逐项一致，不引入新口径；从根 README 相对链接该文档并删除 README 已下沉正文。
  - 修正根 README 的两个 `sh` 代码块首行为精确 `# 仓库根`（当前首行分别为 `# 仓库根：装进隔离环境` 与 `# 仓库根（递归全量）`）；根 README 的标题层级序列与代码块在后续 2.2 与英文镜像对齐。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-2.1.md`。
  - 可观察完成：对照 design.md 的 `ContentDestinationMap` 根 README 两行逐项核对，上述 `安装与隔离环境.md` 与 `配置页整包配置槽契约.md` 条目全部出现且根 README 不残留对应内部细节；根 README 的相对链接可达两篇主题文档；两个既有 `sh` 首行均为 `# 仓库根`；`task-back/impl-2.1.md` 已生成；`node scripts/check-repo.mjs docs` 退出码 0 且零条目（主题文档无死链；根尚无英文镜像，尚不触发成对检查）。
  - _Boundary: README Pair Migration, Topic Docs Extraction, Machine Parse Table Preservation_
  - _Requirements: 1.4, 1.5, 4.1, 4.2, 4.4, 4.5, 4.6, 5.1_

- [x] 2.2 补齐根 README 英文镜像并验证成对
  - 新建根 `README.en.md` 作为中文根 README 的完整英文镜像：头部按一级标题 → 切换行 `[简体中文](README.md) | English` → 非空定位段 → 首个二级标题排序（不要求版本 blockquote）；中文根 README 顶部加入精确切换行 `简体中文 | [English](README.en.md)`。
  - 英文镜像保留与中文一致的 1–6 级标题深度序列和出现顺序；围栏代码块数量、语言标记、正文逐字一致（仅 CRLF→LF 归一）；`sh` 代码块首行均为精确 `# 仓库根`；指向 `docs/projects/` 的相对链接保持可达。
  - 英文根 README 的包清单节保留与中文对应的 9 行包链接表（镜像行数/包目录集合一致，英文表不参与 `R-2-CM-PKG-4` 解析），使后续 5.1 的英文表非解析源核对有现存表可改。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-2.2.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs` 退出码 0 且零条目；根 README 成对后 `R-1-CM-DOC-10` 与 `R-1-CM-DOC-8` 无根相关违规；两份根 README 均含正确切换行且双向链接存在；英文根 README 的包清单节存在 9 行与中文包集合一致的包链接表；`task-back/impl-2.2.md` 已生成。
  - _Boundary: README Pair Migration_
  - _Depends: 2.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 4.2, 4.5_

- [x] 3. 共享库 README 双语成对迁移与内部契约下沉
  - 把 `packages/dsh-plugin-shared/README.md` 重写为共享库目标骨架：`安装 → 功能 → 消费方式 → 设计约束 → 已知限制 → 开发 → 其他`（`其他` 可选）；`## 功能` 保留能力面表；`## 消费方式` 承载导出使用方清单表，表头 `| 导出 | 消费包 | 消费文件 |` 与行首触发形态、表内导出与消费方集合不变；`## 设计约束` 保留消费方可读约束；`## 已知限制` 内放指向 `docs/limits/plugin-shared.md` 的相对链接；不保留骨架外二级标题。
  - 新建 `docs/projects/内部契约-plugin-shared.md`，承载共享库源码/测试路径与内部实现契约细节（含未公开实现细节的既有事实），文首含定位 blockquote 与非条款载体声明；从共享库中文 README 链接该文档，删除 README 中已下沉内容；导出使用方表保留在中文 README 的 `## 消费方式` 下，英文镜像保留对应英文表；`能力面` 表与 `设计约束` 内容同中文保留，源码/测试路径等内部细节不进入 README。
  - 中文与英文共享库 README 的头部按一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题排序。
  - 新建 `packages/dsh-plugin-shared/README.en.md`：切换行 `[简体中文](README.md) | English`，中文版顶部加 `简体中文 | [English](README.en.md)`；英文二级标题按 `Installation / Features / Usage / Design constraints / Known limitations / Development / Other` 对应，必备/可省略/顺序同中文；标题层级序列、围栏代码块逐字一致；版本 blockquote 使用精确英文格式 `> Current version: **vX**`，与中文 `> 当前版本：**vX**`、`package.json` 的 `version` 一致；`Known limitations` 节含 `docs/limits/plugin-shared.md` 链接；英文镜像保留与中文对应的导出使用方表（英文表不参与 `R-2-CM-SHARE-4` 解析）。
  - 确认共享库 `package.json` 不新增 `files` 字段；不改版本、导出、locale 等其它字段。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-3.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs shared` 退出码 0 且零条目（共享库成对与目标骨架、导出使用方表均通过）；中文/英文 README 版本 blockquote 位于首个二级标题之前且版本号与 `package.json` 一致；共享库 `package.json` 无 `files` 字段；中文 README 的导出使用方表仍以 `| 导出 |` 行首形态被 `shared` 段解析；英文 `README.en.md` 存在与中文对应的导出使用方表；`task-back/impl-3.md` 已生成。
  - _Boundary: README Pair Migration, Topic Docs Extraction, Machine Parse Table Preservation, Package Manifest Sync_
  - _Depends: 2.2_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.4, 4.5, 5.3, 6.2_

- [x] 4. 逐插件包 README 双语成对迁移（每包一个独立切片）
- [x] 4.1 (P) 迁移 dsh-cost-panel README 与内部契约文档
  - 重写 `packages/dsh-cost-panel/README.md` 为目标骨架（`安装 → 功能 → 配置 → 已知限制 → 开发 → 其他`，`配置`/`其他` 按内容保留/省略）；把 `/host 说明` 端点与字段表、模型工具 `session_usage`/`cost_route_pick` 参数表、配置内部契约细节、源码与测试路径移入 `docs/projects/内部契约-cost-panel.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；保留面向使用者的功能说明与配置字段表；`已知限制` 内放 `docs/limits/cost-panel.md` 相对链接。
  - 新建 `packages/dsh-cost-panel/README.en.md`：精确顶部切换行、`Installation / Features / Configuration / Known limitations / Development / Other` 标题映射与中文同构、标题层级序列/围栏代码块逐字一致、版本 blockquote 为 `> Current version: **vX**` 且与中文及 `package.json.version` 一致、`Known limitations` 节含同一 limits 链接。
  - 在 `packages/dsh-cost-panel/package.json` 的 `files` 中追加 `README.en.md`（保留原有条目，不改其他字段）；不修改包源码、版本、locale 或 limits 文档。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.1.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过 `R-1-CM-DOC-10`/`R-1-CM-DOC-5`；`files` 含 `README.en.md`；`内部契约-cost-panel.md` 存在并被中文 README 链接；包 README 不再残留 `/host` 内部端点表与源码/测试路径；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.1.md` 已生成。
  - _Boundary: README Pair Migration (dsh-cost-panel), Topic Docs Extraction (内部契约-cost-panel.md), Package Manifest Sync (dsh-cost-panel)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 4.2 (P) 迁移 dsh-figma-mcp README 与内部契约文档
  - 重写 `packages/dsh-figma-mcp/README.md` 为目标骨架；把模型工具职责/参数表、`/host` 端点拒绝表、配置内部契约细节、源码与测试路径移入 `docs/projects/内部契约-figma-mcp.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；用户可见的 `命令面` 内容归入 `## 功能` 下的三级节或用户说明，不保留骨架外二级标题；保留面向使用者的功能、安装、配置字段表与开发命令；`已知限制` 内放 `docs/limits/figma-mcp.md` 相对链接。
  - 新建 `packages/dsh-figma-mcp/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-figma-mcp/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.2.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过；`内部契约-figma-mcp.md` 存在并被 README 链接；`files` 含 `README.en.md`；不修改源码/版本/limits；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.2.md` 已生成。
  - _Boundary: README Pair Migration (dsh-figma-mcp), Topic Docs Extraction (内部契约-figma-mcp.md), Package Manifest Sync (dsh-figma-mcp)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 4.3 (P) 迁移 dsh-git-worktree README 与内部契约文档
  - 重写 `packages/dsh-git-worktree/README.md` 为目标骨架；把测试面矩阵、模型工具表、`/host` 端点表、配置内部契约细节、源码与测试路径移入 `docs/projects/内部契约-git-worktree.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；`新增命令` 作为用户可见内容归入 `## 功能` 下三级节或功能说明，不保留骨架外二级标题；保留使用说明与配置字段表；`已知限制` 内放 `docs/limits/git-worktree.md` 相对链接。
  - 新建 `packages/dsh-git-worktree/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-git-worktree/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.3.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过；`内部契约-git-worktree.md` 存在并被 README 链接；`files` 含 `README.en.md`；不修改源码/版本/limits；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.3.md` 已生成。
  - _Boundary: README Pair Migration (dsh-git-worktree), Topic Docs Extraction (内部契约-git-worktree.md), Package Manifest Sync (dsh-git-worktree)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 4.4 (P) 迁移 dsh-open-design-mcp README、内部契约文档与版本测试行位
  - 重写 `packages/dsh-open-design-mcp/README.md` 为目标骨架；把内部实现、配置/连接测试内部细节、源码与测试路径移入 `docs/projects/内部契约-open-design-mcp.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；保留面向使用者的功能、安装、配置字段表与开发命令；`已知限制` 内放 `docs/limits/open-design-mcp.md` 相对链接。
  - 新建 `packages/dsh-open-design-mcp/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-open-design-mcp/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 调整 `packages/dsh-open-design-mcp/tests/version.spec.ts`：中文 README 版本 blockquote 不再断言第 3 行，改为在首个二级标题前的头部区段定位版本 blockquote 行；保留以 `>` 开头且含 `v0.16.0` 的校验目的；`docs/limits/open-design-mcp.md` 的第 3 行断言保持不变。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.4.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；`pnpm -C packages/dsh-open-design-mcp test` 通过；本包成对与目标骨架通过；`内部契约-open-design-mcp.md` 存在并被 README 链接；`files` 含 `README.en.md`；不改版本/limits/产品行为；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.4.md` 已生成。
  - _Boundary: README Pair Migration (dsh-open-design-mcp), Topic Docs Extraction (内部契约-open-design-mcp.md), Package Manifest Sync (dsh-open-design-mcp), Test Layout Alignment (version.spec.ts)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3, 6.5, 7.5_

- [x] 4.5 (P) 迁移 dsh-open-in-editor README 与内部契约文档
  - 重写 `packages/dsh-open-in-editor/README.md` 为目标骨架；把 `/host` 路由表、配置内部契约细节、源码与测试路径移入 `docs/projects/内部契约-open-in-editor.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；保留面向使用者的功能、国际化/安全模型与配置字段表、开发命令；`已知限制` 内放 `docs/limits/open-in-editor.md` 相对链接。
  - 新建 `packages/dsh-open-in-editor/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-open-in-editor/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.5.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过；`内部契约-open-in-editor.md` 存在并被 README 链接；`files` 含 `README.en.md`；不修改源码/版本/limits；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.5.md` 已生成。
  - _Boundary: README Pair Migration (dsh-open-in-editor), Topic Docs Extraction (内部契约-open-in-editor.md), Package Manifest Sync (dsh-open-in-editor)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 4.6 (P) 迁移 dsh-prompt-hub README 与内部契约文档
  - 重写 `packages/dsh-prompt-hub/README.md` 为目标骨架；把词库文件路径与 host 路由、六面布局与包内结构、源码与测试路径移入 `docs/projects/内部契约-prompt-hub.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；保留面向使用者的功能、安装、设置卡说明与开发命令；`已知限制` 内放 `docs/limits/prompt-hub.md` 相对链接（`配置`/`其他` 按内容可省略）。
  - 新建 `packages/dsh-prompt-hub/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-prompt-hub/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.6.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过；`内部契约-prompt-hub.md` 存在并被 README 链接；`files` 含 `README.en.md`；不修改源码/版本/limits；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.6.md` 已生成。
  - _Boundary: README Pair Migration (dsh-prompt-hub), Topic Docs Extraction (内部契约-prompt-hub.md), Package Manifest Sync (dsh-prompt-hub)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 4.7 (P) 迁移 dsh-session-notification README 与内部契约文档
  - 重写 `packages/dsh-session-notification/README.md` 为目标骨架；把事件/发声机制内部表、`/host` 语音端点表、配置内部契约细节、源码与测试路径移入 `docs/projects/内部契约-session-notification.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；保留面向使用者的功能、安装、配置字段表与开发命令；`已知限制` 内放 `docs/limits/session-notification.md` 相对链接。
  - 新建 `packages/dsh-session-notification/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-session-notification/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.7.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过；`内部契约-session-notification.md` 存在并被 README 链接；`files` 含 `README.en.md`；不修改源码/版本/limits；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.7.md` 已生成。
  - _Boundary: README Pair Migration (dsh-session-notification), Topic Docs Extraction (内部契约-session-notification.md), Package Manifest Sync (dsh-session-notification)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 4.8 (P) 迁移 dsh-ui-plus README 与内部契约文档
  - 重写 `packages/dsh-ui-plus/README.md` 为目标骨架；把选择器表、徽章/internal 行为细节、配置内部契约细节、源码与测试路径移入 `docs/projects/内部契约-ui-plus.md`（该主题文档按 `docs/projects/设计稿.md` 体例写定位 blockquote 与非条款载体声明）；`会话头徽章` 作为用户可见内容归入 `## 功能` 下三级节或功能说明，不保留骨架外二级标题；保留安装、功能、配置与开发说明；`已知限制` 内放 `docs/limits/ui-plus.md` 相对链接。
  - 新建 `packages/dsh-ui-plus/README.en.md`，精确顶部切换行、英文目标骨架标题、标题层级/围栏代码块一致、英文版本 blockquote 与中文及 `package.json.version` 一致、`Known limitations` 节含 limits 链接；在 `packages/dsh-ui-plus/package.json` 的 `files` 追加 `README.en.md`，不改其他字段。
  - 包 README 头部顺序：一级标题 → 切换行 → 版本 blockquote（位于首个二级标题之前）→ 至少一段非空定位正文 → 首个二级标题；英文镜像同构。
  - 把本任务执行的命令、RC、失败条数与改动文件写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.8.md`。
  - 可观察完成：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过；`内部契约-ui-plus.md` 存在并被 README 链接；`files` 含 `README.en.md`；不修改源码/版本/limits；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.8.md` 已生成。
  - _Boundary: README Pair Migration (dsh-ui-plus), Topic Docs Extraction (内部契约-ui-plus.md), Package Manifest Sync (dsh-ui-plus)_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3_

- [x] 5. 集成核对与迁移收口
- [x] 5.1 机器解析表唯一真源与英文非解析源核对
  - 在中文源不变的前提下，临时改动根 `README.en.md` 包清单表与共享库 `README.en.md` 导出使用方表各一行，运行 `node scripts/check-repo.mjs packages shared` 比对判定结果与改动前一致，随后还原；再确认中文源表仍以原行首形态被解析。
  - 核对根 `README.md` 包清单表行首形态、列集合与 `packages/` 实际目录，共享库中文 README `## 消费方式` 下的 `| 导出 |` 表头、导出/消费包单元格与行首形态未变；不改 `scripts/check-repo.mjs`。运行 `node scripts/check-repo.mjs docs packages shared root package-json` 确认成对/骨架/表解析/白名单零条目。
  - 把命令、退出码、英文表变化前后判定对比、还原后零条目结果写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/integration-tables.md`，并生成任务证据摘要 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-5.1.md`（同文件只保留摘要，不重复完整输出）。
  - 可观察完成：`node scripts/check-repo.mjs docs packages shared` 与相关 `root package-json` 检查在还原后退出码 0 且零条目；英文表变化不改变 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 判定；工作区无临时注入残留；证据文件已生成。
  - _Boundary: Machine Parse Table Preservation, Verification & Evidence_
  - _Depends: 4.8_
  - _Requirements: 3.7, 5.1, 5.2, 5.3, 5.4_

- [x] 5.2 内容唯一真源、主题文档与改动边界核对
  - 逐一核对 11 篇 `docs/projects/` 主题文档：每篇有定位 blockquote 与非条款载体声明、被对应 README 相对链接可达、无死链；逐份 README 对照设计中的内容映射表确认已下沉内容不在 README 重复出现，且未丢失用户可见的功能、安装、配置字段表、已知限制入口与开发/环境说明。
  - 核对配置页整包配置槽契约文档与既有配置页规格已批准结论一致；核对 10 对 README 均存在且全部包 README 已退出旧四节兼容分支（所有包都有 `README.en.md`）。
  - 检查工作区改动范围：以任务 1 记录的基线 HEAD 与 `git status --porcelain` 为基准，用 `git status --porcelain` 枚举已修改与未跟踪文件（覆盖 10 份新建 `README.en.md` 与 11 篇新建 `docs/projects/` 主题文档），再用 `git diff --name-only <基线 HEAD>` 复核追踪改动；确认新增/改动的产品文件仅包含 README 文件（根与 9 包中英文）、`docs/projects/` 新主题文档、8 个插件包 `package.json` 与 `version.spec.ts`，其余只允许既有 `.kiro/steering/roadmap.md` 与 `.kiro/specs/20261217-readme-bilingual-refactor/**` 规格产物；8 个 `package.json` 只追加 `files` 的 `README.en.md`，共享库 `package.json` 未改；版本、`docs/limits/**`、`docs/plans/**`、locale、规则条款与 `scripts/**` 未改。
  - 记录负例不适用说明：本 spec 不修改规则条款与判据、不新增负例；规则面负例复验已在 `20261216-readme-bilingual-rules` 完成，迁移期以既有门禁在真实迁移结果上的零命中、5.1 的英文表非解析源核对与 `R-1-CM-DOC-2`/`-8` 既有检查为证；将不适用理由写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/negative-not-applicable.md`。
  - 运行 `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` 复核文档与版本相关门禁；将核对清单、命令退出码与结果写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/integration-content.md`，并生成任务证据摘要 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-5.2.md`；不重跑 `pnpm check:all`（留给 6.1）。
  - 可观察完成：11 篇主题文档与 10 对 README 核对项逐条有记录且无未满足项；改动范围与清单符合边界；`task-back/integration-content.md` 与 `task-back/impl-5.2.md` 存在；相关门禁命令零条目且退出码 0。
  - _Boundary: Topic Docs Extraction, Package Manifest Sync, Verification & Evidence_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.4, 7.5_

- [x] 6. 收尾：特性级校验
- [x] 6.1 全量套件与覆盖矩阵
  - 跑一次全量套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 本 spec 的全量套件命令为 `pnpm check:all`，通过判据为 9/9 通过且门禁步骤数仍为 9；6.1 是本次全量套件的唯一执行时点（1、5.1、5.2 均不运行 `pnpm check:all`），本任务运行一次并读取 5.1/5.2 的集成核对证据与逐任务证据
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`.kiro/specs/20261217-readme-bilingual-refactor/task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 6.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐；其中运行时冒烟一项因本 spec 只改 README、`docs/projects/` 主题文档、8 包 `files` 与一个 README 版式测试、不改变可运行行为而不执行 `pnpm smoke`，记录为「不适用——文档迁移」，并附无业务源码/构建产物改动的范围核对作为证据
  - 可观察完成：断言结论落盘（写入 `.kiro/specs/20261217-readme-bilingual-refactor/task-back/complete-assertion.md`），`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 6.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 验证证据：`.kiro/specs/20261217-readme-bilingual-refactor/task-back/validate-full.md` ｜ `RC=0` ｜ 失败清单=无 ｜ 末行 `0`
- 完成断言：`.kiro/specs/20261217-readme-bilingual-refactor/task-back/complete-assertion.md`（`FEATURE_GO` / `VERIFIED`）
- 复核记录：`.kiro/specs/20261217-readme-bilingual-refactor/task-back/evidence-recheck.md`
- 说明：任务 6.1–6.3 的独立评审子代理连续启动失败，评审改为主上下文 inline 执行，记录见 `task-back/review-6.1.md`、`review-6.2.md`、`review-6.3.md`。
