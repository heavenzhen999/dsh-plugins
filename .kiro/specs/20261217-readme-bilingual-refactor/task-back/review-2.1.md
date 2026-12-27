STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.md

## 评审摘要

- 评审结论：APPROVED
- 任务 2.1（Boundary: README Pair Migration, Topic Docs Extraction, Machine Parse Table Preservation；Requirements: 1.4, 1.5, 4.1, 4.2, 4.4, 4.5, 4.6, 5.1）的可观察完成项全部满足，实现真实、在边界内、与已批准 requirements/design 一致。
- 机械检查：`node scripts/check-repo.mjs docs`、`packages root`、`docs packages root`、`docs coordinates root package-json packages shared` 复跑均 `RC=0`、单行通过、零条目；改动文件无 `TBD/TODO/FIXME/HACK/XXX`、无硬编码密钥；`git diff/acd7fad8` 仅 `README.md`，未跟踪文件仅两篇新主题文档与 `task-back/impl-2.1.md`，未改 `tasks.md`、`scripts/**`、条款、`docs/limits/**`、其他包。
- 内容核对：根 README 二级标题精确为 `包清单 / 安装 / 本地开发 / 环境`；包清单表 9 行与改动前逐字一致、行首均为 `| [packages/<dir>](...) |`；4 个 `sh` 代码块首行均为精确 `# 仓库根`（原 `# 仓库根：装进隔离环境` 段随 DSH_HOME 节整体下沉并从 README 删除，其 install/uninstall 命令仍在 README，卸载命令已补齐 `DSH_HOME=~/.dsh-plugins-workspace`）；重复的卸载段 `install:local` 文本已清理；两篇主题文档均含定位 blockquote + `本文**不是条款载体**` 声明，ContentDestinationMap 根 README 两行逐项覆盖，配置页契约正文与既有内容一致（仅补全 module 路径与改为相对链接），链接目标经实测全部存在。
- 发现（均非阻塞）：Suggestion 1：`配置页整包配置槽契约.md` 第 12 行「其余文档不得复述本文，只链接本文」属承接原文的文档归属约定，措辞含「不得」，如需严格保持非条款载体口吻可改为陈述句（不影响本次接受）。FYI 1：`uninstall:local` 的旧说明「重启 dsh web 后生效」随卸载内部流程下沉至主题文档，README 卸载段未保留该句；属已批准内容映射范围（4.1「多 profile/卸载细节」下沉），不视为回归。
- RED 阶段：N/A（纯文档迁移任务，无行为测试）。
- 未执行动作：未修改任何产品文件或 `tasks.md`；未 `git add` / `git commit`；原始门禁输出落 `/tmp/review21-*.log`（不纳入版本库）。

## 证据明细

- 评审基线：`acd7fad8`；`git status --porcelain` = ` M README.md`、`?? task-back/impl-2.1.md`、`?? docs/projects/安装与隔离环境.md`、`?? docs/projects/配置页整包配置槽契约.md`；`git diff --stat acd7fad8` = `README.md | 68 +-`（5 insertions, 63 deletions）。
- 门禁复跑：`node scripts/check-repo.mjs docs` RC=0（1 段 / 9 包）；`packages root` RC=0（2 段 / 9 包）；`docs packages root` RC=0（3 段 / 9 包）；`docs coordinates root package-json packages shared` RC=0（6 段 / 9 包）。
- 根 README 结构核对：`grep -n '^#' README.md` = `# dsh-plugins`、`## 包清单`、`## 安装`、`## 本地开发`、`## 环境`（无骨架 h2）；`awk` 核对 4 个 `sh` 块首行均 `# 仓库根`；包清单 9 行目录集合 = `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-plugin-shared`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`；`rg 'DSH_HOME|SettingsFieldRow|plugins\.bundle\.config|registerBundleConfigPage|两个开关|SHELL_TEXT' README.md` 仅命中安装命令/说明与主题文档指针行，无内部细节残留。
- 主题文档核对：`安装与隔离环境.md` 覆盖 `$DSH_HOME/profiles/<name>`、两候选、TTY/CI 规则、候选菜单 `1/2/3` 与无回车默认、重问/重试上限、预设不弹菜单、显式下发子进程、install/uninstall 流程、三段清单、`--help`、生效路径输出；`配置页整包配置槽契约.md` 覆盖 8 包、注册项四样、重复注册、卡序、卡面（`view`/`t`、`summary`/`page`、`SettingsFieldRow`、宿主底部唯一保存）、文案（`locale`+`SHELL_TEXT`）、视觉真源三 module + `classes.ts` + shell CSS 守卫测试、共享 `Select`（`align="end"`+`portal`+非 dense）、两个开关分工。
- 链接可达性（脚本逐条检查）：`../规范维护.md`、`../standards/README.md`、`../standards/2-client-配置页形态.md`、`../../scripts/install-local.mjs`、`../../scripts/uninstall-local.mjs`、`../../packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts`、`../../packages/dsh-plugin-shared/src/client/components/base/select.tsx` 存在；三处视觉 module 实际路径（`src/client/components/base/setting-row.module.css`、`src/client/components/settings/settings-field-row.module.css`、`src/client/components/settings/action-row.module.css`）均存在；`docs/规范维护.md:78` 存在 `### 1.5 非条款载体`。
- 实现者报告核对：`task-back/impl-2.1.md` 含状态、命令、RC、失败条数、改动文件与 ContentDestinationMap 逐项核对；`task-back/impl-2.1.log` 记录三次命令输出与 RC=0，与复跑一致。
- 占位/密钥扫描：`rg -n 'TBD|TODO|FIXME|HACK|XXX' README.md docs/projects/*.md task-back/impl-2.1.md` 零命中；密钥模式扫描零命中。
