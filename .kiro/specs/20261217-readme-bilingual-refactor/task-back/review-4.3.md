STATUS: DONE
TASK: 4.3
RC: 0
EVIDENCE: task-back/review-4.3.md

## 评审摘要

- 评审结论：APPROVED
- 目录：评审摘要（L6–20）｜证据明细（L21–38）
- 任务 4.3（Boundary: README Pair Migration (dsh-git-worktree), Topic Docs Extraction (内部契约-git-worktree.md), Package Manifest Sync (dsh-git-worktree)；Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3）的可观察完成项全部满足，实现真实、在边界内、与已批准 requirements/design 一致。
- 机械检查：复跑 `pnpm fmt:check` RC=0（762 个文件格式正确）、`node scripts/check-repo.mjs docs package-json` RC=0 单行通过零条目、`node scripts/check-repo.mjs coordinates` RC=0 零条目；改动与新建文件均无 `TBD/TODO/FIXME/HACK/XXX`、无硬编码密钥；`git status --porcelain` 与 `git diff 73377930` 仅 `packages/dsh-git-worktree/README.md`（50+/93- 附近）与 `packages/dsh-git-worktree/package.json`（2+/1-），未跟踪仅 `README.en.md`、`docs/projects/内部契约-git-worktree.md`、`task-back/impl-4.3.md`；`tasks.md`、包源码、版本、locale、`docs/limits/**`、`docs/plans/**`、`scripts/**` 与其他包均零改动。
- 头部与成对核对：中英均为一级标题（L1）→ 切换行（L3，中文精确 `简体中文 | [English](README.en.md)`、英文精确 `[简体中文](README.md) | English`）→ 版本 blockquote（L5，`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`，均在首个二级标题 L9 之前）→ 非空定位段（L7，末句含指向主题文档的相对链接）→ 首个二级标题（L9）；版本号与 `package.json.version`（0.16.0）、`docs/limits/git-worktree.md` 版本口径一致；块外标题层级序列与出现顺序一致（H1, H2, H3×9, H2×4；16 个标题一一对应）；5 个围栏代码块（2 个 `sh` 安装/回滚、`text` 命令用法、`yaml` 配置例、`sh` 开发命令）的 info string 与正文逐字一致；英文正文除代码块与既有中文路径/切换行外无中文残留。
- 骨架与限制核对：中文二级节精确为 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`，英文为 `Installation / Features / Configuration / Known limitations / Development / Other`，无骨架外二级标题；原 `新增命令` 已改为 `## 功能` 下的三级节 `### 命令` / `### Commands`，仅保留用户可见用法与别名；中文 `## 已知限制`（L147–149）与英文 `## Known limitations`（L147–149）节内均含可达的 `../../docs/limits/git-worktree.md` 相对链接；面向使用者的四组 GUI 入口、五个开关说明（含 `forkInherit`，与 `src/shared/worktree-switches.ts` 实查一致）、`dirName` 配置字段表与 YAML 例、升级注意均保留在 README。
- 下沉与清单核对：新建 `docs/projects/内部契约-git-worktree.md` 含定位 blockquote（L3）与 `本文**不是条款载体**` 声明（L4），承载测试面矩阵与测试环境（§1）、模型工具表与 `worktreeLookup` 非模型工具说明（§2）、`/host` 7 端点表与只读服务契约（§3）、命令注册与武装/校验/锁/检查点机制（§4）、配置实现内部契约（§5）、GUI 注入与内部行为（§6）、源码与测试布局（§7）；被中英 README 各 5 处相对链接可达且目标存在，中英 README 正文已无 `/host 说明` 端点表、`/api/` 端点路径、模型工具参数表、测试面矩阵表、`src/` / `tests/` 源码测试路径与 `BANNED_WORDS` / `.worktree.lock` 等内部契约；主题文档引用的源码/测试目录经实查与仓库现状一致（旧 README 的 `tests/host/*` 已按现状更新为 `tests/behaviors/*` 等）；`package.json` 仅在 `files` 末尾追加 `README.en.md`，原有 `lib` / `locale` / `cordis.patch.yml` / `README.md` 条目顺序保留，其余字段逐项未改。
- 发现（非阻塞）：Suggestion 1：`packages/dsh-git-worktree/README.md:86` / `README.en.md:86`「会话头（`conversation.session.header.actions`）」仍保留宿主槽位 id，属内部契约标识，建议移入主题文档 §6 或删去括注，以进一步收紧需求 4.1 的唯一真源。
- 发现（非阻塞）：FYI 1：README「安全模型」与主题文档 §4 对名字校验 / 注入文案 / 文件锁 / 检查点保留概述性重叠（含 `INVALID_NAME` 等对外可见错误码），内部实现真源（`BANNED_WORDS`、锁超时 5000ms/60000ms、`canonical` + `isWithin`、`routes.ts` 不碰锁、wire 码清单）只在主题文档；属面向使用者的行为概述，与任务 4.1 / 4.2 已接受先例同类，不作阻断。FYI 2：`legacy/` 与 `openInEditorMenu` 作为依赖/退役入口的简要指代保留在 README，细节在主题文档 §6/§7 与 limits，可接受。
- RED 阶段：N/A（纯文档迁移任务，无新增或改动行为测试）。
- 未执行动作：未修改任何产品文件或 `tasks.md`；未 `git add` / `git commit`；门禁原始输出落 `/tmp/r43-*.log`（不纳入版本库）。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 格式门禁 | `pnpm fmt:check`（worktree 内） | RC=0，`All matched files use the correct format.`（762 文件） |
| 文档与清单门禁 | `node scripts/check-repo.mjs docs package-json` | RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 坐标门禁 | `node scripts/check-repo.mjs coordinates` | RC=0，`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 覆盖中英 README、主题文档、`package.json` | 零匹配（CLEAN） |
| 密钥模式 | `grep -niE 'sk-[A-Za-z0-9]{10,}\|api[_-]?key\|secret\|token\|password'` 覆盖同上 | 零匹配（CLEAN） |
| 改动范围 | `git status --porcelain`、`git diff --stat 73377930` | 追踪改动仅 `README.md` 与 `package.json`；未跟踪仅 `README.en.md`、`docs/projects/内部契约-git-worktree.md`、`task-back/impl-4.3.md`；`tasks.md` 零改动 |
| `files` 差异 | `git diff 73377930 -- packages/dsh-git-worktree/package.json` | 仅 `files` 追加 `"README.en.md"`，原 `lib` / `locale` / `cordis.patch.yml` / `README.md` 保留，其余字段未改 |
| 头部/骨架/围栏 | Python 脚本解析标题、围栏、切换行、版本 blockquote、`package.json.version` | 全部为真：头部顺序、精确切换行、版本一致且位于首个 H2 前、16 个标题层级序列一致、5 个围栏 info 与正文逐字一致、H2 精确命中骨架且无骨架外二级标题 |
| 内部细节残留 | grep `/api/`、`/host`、`tests/`、`src/`、`测试面矩阵`、`worktreeLookup`、`lookupBySession`、`BANNED_WORDS`、`.worktree.lock`、`tests/stubs` 覆盖中英 README | 仅 L162 / L162「测试面矩阵、测试环境与源码/测试布局见 [内部契约…]」为指向主题文档的链接指针（非正文残留）；端点表 / 源码测试路径 / 内部机制零匹配；L86 槽位 id 见 Suggestion 1 |
| 链接可达性 | 解析中英 README（各 11 条）与主题文档（3 条）全部相对链接并核对目标 | 零死链；`../../docs/limits/git-worktree.md`、`../../docs/projects/内部契约-git-worktree.md`、`../../docs/门禁规范.md`、`../../README.md`、`../规范维护.md`、`../standards/README.md`、`../limits/git-worktree.md` 均存在 |
| 主题文档核对 | 通读 `docs/projects/内部契约-git-worktree.md`（85 行）对照 design 内容映射表与旧 README | 定位 blockquote（L3）、非条款载体声明（L4）、§1 测试面矩阵/环境、§2 模型工具表、§3 `/host` 端点表与 `worktreeLookup`、§4 命令注册与武装/安全机制、§5 配置内部契约、§6 GUI 注入与内部行为、§7 源码与测试布局齐全；无条款判据；旧 README 用户可见信息（安装、功能、配置表、升级注意）无丢失 |
| 事实核对 | `ls` 实查 `tests/{behaviors,behaviors/core,client,commands,routes,shared,stubs,tools}`、`src/{behaviors,client,client/legacy,client/panels,client/settings,shared}`；`grep` `src/shared/worktree-switches.ts` 五开关 | 主题文档引用的目录与文件存在；五个开关键（`showSessionBadge` / `showForkEntries` / `forkInherit` / `showArmingPanel` / `showWorkspaceMenuRow`）与源码一致 |
| 写入边界 | `git diff 73377930 --stat` 与未跟踪清单对照 `_Boundary:_` | WITHIN；未触碰源码/版本/limits/规则面/其他包 |
| 证据落盘 | `/tmp/r43-fmt.log`、`/tmp/r43-repo.log`、`/tmp/r43-coord.log`、`/tmp/r43-readme.diff` | 完整输出落盘，正文不内联 |
