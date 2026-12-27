STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/review-5.2.md

## 评审摘要

- VERDICT: APPROVED（无 Critical / Important 发现）
- 独立复核工作区：`git status --porcelain` 仅 `M docs/projects/配置页整包配置槽契约.md` 与 4 份未跟踪 `task-back/` 证据（`debug-5.2.md`、`integration-content.md`、`negative-not-applicable.md`、`impl-5.2.md`）；无越界产品文件。
- 改动边界（基线 `db30313573d7f1961be8b046a257cfc15f505250`..HEAD `33fc7d4c`）：75 个文件全部落入允许集合——20 README、11 篇新 `docs/projects/` 主题文档（21 个新增文件恰为 10 `README.en.md` + 11 主题文档）、8 插件包 `package.json`、`version.spec.ts`、`roadmap.md`、34 规格产物；受保护路径（`docs/limits/**`、`docs/plans/**`、`docs/standards/**`、`scripts/**`、`docs/规范维护.md`、`docs/门禁规范.md`、`设计稿.md`、根 `package.json`、`pnpm-lock.yaml`）对基线 diff 为空。8 份 `package.json` 仅 `files` 追加 `"README.en.md"`，共享库 `package.json` 未改。
- 主题文档：11/11 均有 `#` 一级标题、首个 `##` 前的 `> 定位：` blockquote 与 `本文**不是条款载体**` 声明；全部相对链接目标存在、无死链；均被来源 README 中英文可达（根 2 篇各 1 处/中英，9 包链接数与证据表一致：3/5/5/3/3/2/2/3/2）；`docs/standards/**` 与 `scripts/**` 未引用主题文档。
- 10 对 README：20 份均存在；`scripts/check-repo.mjs` 在 `README.en.md` 存在时走目标骨架分支（`else if (zhExists)` 旧四节兼容分支在 L4506，无包命中）；配置字段表基线对照字段无丢失（prompt-hub 新增 `promptButtonEnabled`，ui-plus 字段顺序按实现调整，字段集合不变）。
- 配置槽契约 §4 事实校正：逐项核到仓内依据——行开关 `disabled` 键见 `docs/standards/2-client-配置页形态.md:92/140`；figma `enabled` 默认 `true` 且门控 5 个 `figma_*` 工具（`src/index.ts:126-145`）、open-design 默认 `false`、ui-plus 默认 `true`（标签「启用侧栏样式修正」）；cost-panel `CONFIG_FIELDS` 仅 `number` 字段；git-worktree 五开关 + `dirName`、open-in-editor 三显示开关、prompt-hub `promptButtonEnabled`、session-notification `volume` + `completed/question/approval.enabled` 均属实；旧口径（「figma 已删 `config.enabled`」「行开关是唯一加载边界」「开启期间插件真在跑」）已删除且 0 命中。
- 门禁与证据：复跑 `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` RC=0、输出 1 行 `check:repo通过（扫描 8 段 / 9 包（插件包 8 + 源码直出共享库 1））`、零条目；旧口径 rg 0 命中；改动/新增文件无 `TBD/TODO/FIXME/HACK/XXX` 与密钥；`negative-not-applicable.md` 引用的 `20261216-readme-bilingual-rules` 证据路径均存在；未运行 `pnpm check:all`、未改 `tasks.md`、未提交。
- 发现（非阻塞）Suggestion 1：`task-back/integration-content.md` §3 配置槽契约行写「另被 9 篇内部契约交叉链接」，实际 `docs/projects/` 中链接该契约的内部契约为 4 篇（open-design-mcp / open-in-editor / prompt-hub / session-notification）；不影响 Requirement 4.5 的「被来源 README 链接可达」判定，建议后续顺手更正措辞。
- 发现（非阻塞）FYI 1：评审 4.2 已记录的 Suggestion（figma README「两条状态路由照常应答」括注属已下沉路由的残留指代）仍在，属既有已批准项的遗留建议，不构成本任务回归。
- RED 阶段：N/A（非行为性集成核对与边界内主题文档修正）。
- SUMMARY: 5.2 的 11 篇主题文档、10 对 README、配置槽契约事实校正、改动边界与门禁证据均经独立复核成立，接受为完成。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 工作区与改动范围 | `git status --porcelain`、`git log --oneline -8`、`git diff --name-only <base> HEAD` 分类统计、受保护路径 diff 过滤 | 工作区仅主题文档 M + 4 未跟踪 task-back；base..HEAD 75 文件（README 20、docs 11、package.json 8、version.spec 1、roadmap 1、spec 34），越界 0；受保护路径 0 |
| `package.json` 与测试 diff | `git diff <base> -- packages/*/package.json packages/dsh-open-design-mcp/tests/version.spec.ts` | 8 份仅 `files` 追加 `README.en.md`；`version.spec.ts` 仅把版本 blockquote 断言改为首个二级标题前定位，保留 `> ` 前缀与 `v0.16.0` 校验 |
| 主题文档结构与链接 | 只读扫描 11 篇主题文档（H1、首个 H2 前 blockquote/声明、相对链接目标、README 反向链接） | 11/11 结构齐全、0 死链、来源 README 中英文均可达；链接计数与证据表逐包一致 |
| 10 对 README 与旧兼容分支 | 存在性检查、`scripts/check-repo.mjs:4480-4510` 阅读、英文 README 标题/版本/limits 锚点抽查 | 20 份均存在；`README.en.md` 存在时走目标骨架，旧四节 `else if (zhExists)` 无命中；9 包 `Known limitations` 均含 limits 链接 |
| 配置字段表基线对照 | `git show <base>:packages/<p>/README.md` 与当前 README 的 `## 配置` 表格首列对比 | cost-panel/figma/git-worktree/open-design/open-in-editor/session-notification 字段集合不变；prompt-hub 新增 `promptButtonEnabled`；ui-plus 字段集合不变（顺序按实现 enabled→modelBadge）；共享库无配置节 |
| 配置槽契约 §4 事实 | 读 `docs/standards/2-client-配置页形态.md:92,140`、`20261211-config-page-basics/design.md:249-257`、各包 `src/shared/config.ts`、`src/client/components/settings/*-fields.ts`、README 字段表 | 行开关 `disabled` 键、3 个有卡内 `enabled`、5 个无顶层 `enabled` 及各自开关均与仓内事实一致；`rg '唯一加载边界|在本轮把' docs/projects/` 0 命中 |
| 唯一真源抽查 | 10 对 README 检索 `/host`、`src/`、`.spec.ts`、`registerBundleConfigPage`、`SHELL_TEXT` | 仅共享库机器解析导出使用方表按设计保留源码/测试消费方单元格；根 README 仅一处指向包 README 的 `/host` 面概述措辞（非内部契约表），其余包 README 无内部端点/源码路径残留 |
| 门禁 | `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` | RC=0，零条目，单行 `check:repo通过（扫描 8 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| 负例说明与占位密钥 | 读 `task-back/negative-not-applicable.md`；核对所引 `20261216-readme-bilingual-rules/task-back/*` 存在；占位与密钥模式扫描 | 引用文件存在、理由覆盖规则面不改与 5.1 非解析源证据；CLEAN |
| 证据文件一致性 | 对照 `integration-content.md`、`impl-5.2.md`、`debug-5.2.md` 与实测计数/路径/行号 | 文件数 75、工作区清单、门禁输出、链接计数、各包字段事实均相符；仅「9 篇内部契约交叉链接」实为 4 篇（Suggestion 1） |
