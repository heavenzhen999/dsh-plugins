STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/review-4.2.md

## 评审摘要
- 目录：评审摘要（L6–19）｜证据明细（L20–36）

- 评审结论：APPROVED
- 任务 4.2（Boundary: README Pair Migration (dsh-figma-mcp), Topic Docs Extraction (内部契约-figma-mcp.md), Package Manifest Sync (dsh-figma-mcp)；Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3）的可观察完成项全部满足，实现真实、在边界内、与已批准 requirements/design 一致。
- 机械检查：复跑 `pnpm fmt:check` RC=0（761 个文件格式正确）、`node scripts/check-repo.mjs docs package-json` RC=0 单行通过零条目、`node scripts/check-repo.mjs coordinates` RC=0 零条目；改动与新建文件均无 `TBD/TODO/FIXME/HACK/XXX`、无硬编码密钥；`git diff cf9e7480` 仅 `packages/dsh-figma-mcp/README.md` 与 `packages/dsh-figma-mcp/package.json`，未跟踪仅 `README.en.md`、`docs/projects/内部契约-figma-mcp.md`、`task-back/impl-4.2.md`；`tasks.md`、包源码、版本、locale、`docs/limits/**`、`docs/plans/**`、`scripts/**` 与其他包均零改动。
- 头部与成对核对：中英均为一级标题（L1）→ 精确切换行（L3，`简体中文 | [English](README.en.md)` / `[简体中文](README.md) | English`）→ 版本 blockquote（L5，`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`，均位于首个二级标题 L9 之前）→ 非空定位段（L7）→ 首个二级标题（L9）；版本号与 `package.json.version`（0.16.0）一致；标题层级序列与出现顺序一致（H1, H2, H3×4, H2×5）；4 个围栏代码块（L20–27、L33–36、L79–83、L93–98）的 info 与正文逐字一致。
- 骨架与限制核对：中文二级节精确为 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`，英文为 `Installation / Features / Configuration / Known limitations / Development / Other`，无骨架外二级标题；`命令面`（L67）与 `Command surface`（L67）均为 `功能` / `Features` 下三级节；中文 `## 已知限制`（L87–90）与英文 `## Known limitations`（L87–90）节内均含可达的 `../../docs/limits/figma-mcp.md` 链接（目标文件存在）；面向使用者的功能、安装、配置字段表与开发命令均保留。
- 下沉与清单核对：新建 `docs/projects/内部契约-figma-mcp.md` 含定位 blockquote（L3）与 `本文**不是条款载体**` 声明（L4），承载模型工具职责/参数与审批表、工具面边界/绑定漂移、`/host` 端点与拒绝表（§2）、配置实现内部契约（§3）、随包技能内部注册面（§4）及源码/测试布局（§5），被中英 README 相对链接可达且目标存在；中英 README 正文已无 `/host 说明` 端点表、端点路径、模型工具职责表、源码/测试路径（grep `src/`、`tests/`、`vitest.config`、`PROBE_TIMEOUT`、`connection-view`、`skill-contract` 零匹配）；主题文档引用的源码路径经核对均存在（含 `src/behaviors/timeouts.ts` 的 `PROBE_TIMEOUT_MS = 15_000`、`src/behaviors/skill-contract.ts`）；`package.json` 仅在 `files` 追加 `README.en.md`，原有 5 项保留，其余字段未改。
- 发现（非阻塞）：Suggestion 1：`packages/dsh-figma-mcp/README.md:85` / `README.en.md:85` 的「两条状态路由照常应答」/「both status routes still answer」是指向已下沉 `/host` 路由的残留括注，读者在 README 内已无从理解其指代，建议删去括注（保留「关掉只撤工具」）或将此行为说明移入主题文档 §3，以进一步收紧需求 4.1 的唯一真源。
- 发现（非阻塞）：FYI 1：极少数旧 README 内部微细节未在主题文档出现（`ActionRow` / `split` 操作行形态、「不存在包在跑技能隐着的中间态、无 volatile 重注册」、不再包 `{ text, truncated }` 的说明）；不属任务验收列举的下沉项，不阻断。FYI 2：README 与主题文档对「写操作一律放行 / 多文件未绑定报 `multi-file-unbound`」「截图返回附件引用不内联 base64」保留面向使用者的概述性重叠，内部理由与真源只在主题文档，与任务 4.1 已接受的先例同类，不作阻断。
- RED 阶段：N/A（纯文档迁移任务，无行为测试）。
- 未执行动作：未修改任何产品文件或 `tasks.md`；未 `git add` / `git commit`；门禁原始输出落 `/tmp/review-4.2-*.log`（不纳入版本库）。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 格式门禁 | `pnpm fmt:check`（worktree 内） | RC=0，`All matched files use the correct format.`（761 文件） |
| 文档与清单门禁 | `node scripts/check-repo.mjs docs package-json` | RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 坐标门禁 | `node scripts/check-repo.mjs coordinates` | RC=0，`check:repo通过`，零条目 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 覆盖 README 中英文、主题文档、`package.json`、`impl-4.2.md` | 零匹配（CLEAN） |
| 密钥模式 | `grep -nE 'apiKey\|api_key\|secret_key\|secretKey\|Bearer \|password[:=]\|token[:=]'` 覆盖同上 | 零匹配（CLEAN） |
| 改动范围 | `git status --porcelain=v1 -uall`、`git diff --name-status cf9e7480`、`git diff --numstat cf9e7480` | 追踪改动仅本包 `README.md`（44+/133-）与 `package.json`（2+/1-）；未跟踪仅 `README.en.md`、`docs/projects/内部契约-figma-mcp.md`、`task-back/impl-4.2.md`；`tasks.md` diff 空 |
| `files` 差异 | `git diff cf9e7480 -- packages/dsh-figma-mcp/package.json` + JSON 基线比对 | 仅 `files` 末尾追加 `"README.en.md"`，原条目顺序保留，其余字段逐项相同 |
| 头部/骨架/围栏 | Python 脚本解析标题、代码围栏、切换行、版本 blockquote 与 `package.json.version` | 全部为真：头部顺序、版本一致、层级序列一致、4 个围栏 info 与正文逐字一致、H2 精确命中骨架且无骨架外二级标题 |
| 内部细节残留 | `grep -nE '/host\|/figma-mcp/\|loopback-denied\|bad-request\|REST\|状态路由\|status route'` 与源码/测试路径模式覆盖中英 README | 仅 README 中英 L85「两条状态路由照常应答 / both status routes still answer」一处残留括注（见 Suggestion 1）；端点表/端点路径/源码与测试路径零匹配 |
| 链接可达性 | 解析中英 README 与主题文档全部相对链接并核对目标 | 零死链；`docs/limits/figma-mcp.md`、`../../docs/projects/内部契约-figma-mcp.md`、`../../docs/门禁规范.md`、`../../README.md`、`../规范维护.md`、`../standards/README.md`、`../limits/figma-mcp.md` 均存在 |
| 主题文档核对 | 读取 `docs/projects/内部契约-figma-mcp.md`（69 行）对照 design 内容映射表 | 定位 blockquote（L3）、非条款载体声明（L4）、§1 工具职责/参数与审批表、§2 `/host` 端点与拒绝表、§3 配置内部契约、§4 技能注册面、§5 源码/测试布局齐全；引用的源码/测试路径存在；无条款判据 |
| 写入边界 | `git diff cf9e7480 --stat` 与未跟踪清单 | WITHIN；未触碰源码/版本/limits/规则面/其他包 |
| 证据落盘 | `/tmp/review-4.2-fmt.log`、`/tmp/review-4.2-gate.log`、`/tmp/review-4.2-coord.log` | 完整输出落盘，正文不内联 |
