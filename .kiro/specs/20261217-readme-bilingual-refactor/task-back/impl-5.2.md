STATUS: READY_FOR_REVIEW
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md

## 变更摘要

- 完成非行为性集成核对：11 篇 `docs/projects/` 主题文档逐篇核对（一级标题、首个二级标题前定位 blockquote、非条款载体声明、来源 README 中英文相对链接可达、无死链、内容映射）；10 对 README 核对（存在与成对、目标骨架、全部包退出旧四节兼容分支、已下沉内容不在正文重复、用户可见功能/安装/配置字段表/已知限制入口/开发与环境说明保留、主题文档链接可达）。
- 整改轮修正主题文档 `docs/projects/配置页整包配置槽契约.md` §4（属任务 5.2 的 `Topic Docs Extraction` 允许范围）：保留「行开关 = 卸载级」，行开关按 `docs/standards/2-client-配置页形态.md:140` 写为 profile patch 条目的 `disabled` 键（缺省即开、`disabled: true` 即整包不加载，区别于卡内 `config.enabled`）；改为按包列事实——`dsh-figma-mcp`（默认 `true`，门控 5 个 `figma_*` 工具）、`dsh-open-design-mcp`（默认 `false`，门控 MCP 工具）、`dsh-ui-plus`（默认 `true`，控制侧栏展开态样式修正与模型徽章）均有卡内 `enabled`；`dsh-cost-panel` 无布尔启用字段；`dsh-git-worktree` / `dsh-open-in-editor` / `dsh-prompt-hub` / `dsh-session-notification` 无顶层 `enabled` 而各有局部开关；删除「figma 已删 `config.enabled`、行开关为唯一加载边界」与无据的「开启期间插件真在跑」旧口径。未改根 README、源码、`tasks.md` 或其它主题文档。
- 改动范围核对：基线 HEAD `db30313573d7f1961be8b046a257cfc15f505250`，当前 HEAD `33fc7d4ce59f71a6b0bea79bef034485cb4da11b`；`git diff --name-only <基线 HEAD> HEAD` 共 75 文件全部落入允许集合（20 README、11 主题文档、8 插件包 `package.json`、`version.spec.ts`、`roadmap.md`、34 规格产物）；工作区仅有 `docs/projects/配置页整包配置槽契约.md` 的边界内修正与 4 份未跟踪 `task-back/` 证据（`debug-5.2.md`、`integration-content.md`、`negative-not-applicable.md`、`impl-5.2.md`）；8 个 `package.json` 仅 `files` 追加 `README.en.md`，共享库 `package.json` 未改；版本、`docs/limits/**`、`docs/plans/**`、locale、规则条款与 `scripts/**` 零改动。
- 门禁复核：`node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` 退出码 `0`、零条目（输出 1 行通过摘要）；旧口径 rg 0 命中；未运行 `pnpm check:all`；未新增测试、未改 `tasks.md`、未 `git add`/`git commit`。
- 负例不适用说明已落盘 `task-back/negative-not-applicable.md`；完整核对清单与命令明细见 `task-back/integration-content.md`。
- **未满足项 0 项**：上轮 U1（Requirement 4.6 / 配置页整包配置槽契约与既有配置页规格一致）已按根因调查 `task-back/debug-5.2.md` 在边界内修正并复验。
- 改动文件：`docs/projects/配置页整包配置槽契约.md`（§4）、`task-back/integration-content.md`、`task-back/negative-not-applicable.md`、`task-back/impl-5.2.md`；`task-back/debug-5.2.md` 为调查轮新增并保留。

## 证据明细

| 项目 | 命令 / 方法 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| 文档与版本相关门禁 | `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` | `0` | 零条目；`check:repo通过（扫描 8 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| 旧口径清零 | `rg -n '唯一加载边界|在本轮把|dsh-figma-mcp` 与 `dsh-cost-panel` 没有' docs/projects/` | `1`（无匹配） | 0 命中；旧口径已从主题文档删除 |
| 11 篇主题文档结构、链接与可达性 | Python 只读扫描（标题、定位 blockquote 位置、非条款载体声明、markdown 相对链接目标存在性、README 反向链接） | `0` | 11/11 结构齐全；来源 README 中英文均达对应主题文档；0 死链；`docs/standards/**` 未引用主题文档 |
| 10 对 README 与英文镜像保留项 | Python 只读扫描（成对存在、已知限制节 limits 链接、配置字段表、开发/安装命令、主题文档链接、英文定位段） | `0` | 10/10 对存在；9 包 `Known limitations` 均含对应 limits 链接；中英文配置字段表/开发命令/安装命令对应一致（共享库按其消费形态不适用配置表与 `dsh plugin`） |
| 配置字段表与基线对照 | Python 提取 `## 配置` 表格首列并对比基线 | `0` | 缺失字段 0（cost-panel 10/10、figma 2/2、git-worktree 2/2、open-design 3/3、open-in-editor 4/4、prompt-hub 0→2 新增配置节、session-notification 5/5、ui-plus 3/3） |
| 旧四节兼容分支 | 阅读 `scripts/check-repo.mjs:4498-4505` + 10 份 `README.en.md` 存在性 | `0` | 全部包 `README.en.md` 存在，只走目标骨架判定，无任何包命中 `else` 兼容分支 |
| 改动范围 | `git status --porcelain`、`git diff --name-only <基线 HEAD>`、`git diff --name-only <基线 HEAD> HEAD`、`git -c core.quotepath=false diff --name-only <基线 HEAD> HEAD`、受保护路径 diff 过滤 | `0` | base..HEAD 共 75 文件全部落入允许集合；工作区仅主题文档边界内修正 + 4 份 `task-back/` 证据；8 个 `package.json` 仅 `files` 追加一行；共享库 `package.json` 与受保护路径零改动 |
| 配置页整包配置槽契约一致性 | 对照 `20261211-config-page-basics`、`20261214-config-page-design-alignment`、`20261215-config-page-form-revision` 已批准结论与当前源码/README | `0` | §1–§4 全部一致；§4 已按包列事实，U1 解除 |

- 可观察完成核对：
  - 11 篇主题文档与 10 对 README 核对项逐条记录见 `task-back/integration-content.md` §3 / §5，未满足项 0。
  - 改动范围与清单符合边界（§2）。
  - `task-back/integration-content.md`、`task-back/negative-not-applicable.md`、`task-back/impl-5.2.md` 均已生成。
  - 相关门禁命令零条目且退出码 `0`，旧口径 0 命中。
