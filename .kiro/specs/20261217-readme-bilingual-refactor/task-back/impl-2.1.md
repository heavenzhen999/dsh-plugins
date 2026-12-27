STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md

## 变更摘要

- 重写根 `README.md` 为根形态：二级标题仅保留 `包清单`、`安装`、`本地开发`、`环境`；`## 包清单` 表格 9 行与改动前逐字一致；保留安装/卸载最小命令与说明，删除已下沉的 `DSH_HOME`/profile 落点、交互选择、脚本流程与 `两个开关的分工` 正文，清理安装/卸载段重复文本；相对链接两篇主题文档；两个 `sh` 代码块首行修正为 `# 仓库根`。
- 新建 `docs/projects/安装与隔离环境.md`：定位 blockquote + 非条款载体声明，正文覆盖 `DSH_HOME` 与 profile 落点、TTY/CI 交互/非交互选择规则、`install:local` / `uninstall:local` 内部流程与输出、三段清单、`--help` 与 `DSH_HOME` 显式下发。
- 新建 `docs/projects/配置页整包配置槽契约.md`：定位 blockquote + 非条款载体声明，正文逐项承载整节 `跨包契约：配置页（整包配置槽）` 与 `两个开关的分工`，内部链接改为相对路径，口径与既有配置页规格已批准结论一致。
- 改动文件：`README.md`、`docs/projects/安装与隔离环境.md`、`docs/projects/配置页整包配置槽契约.md`、`.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-2.1.md`（命令日志 `task-back/impl-2.1.log` 不纳入版本库）。
- 未运行 `pnpm check:all`；未修改 `tasks.md`、规则条款、`scripts/**`、`docs/limits/**`、`docs/plans/**` 或包文件；未 `git add` / `git commit`。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `node scripts/check-repo.mjs docs` | `0` | 0 | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs packages root` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包…）`；根包清单表解析未回归 |
| `node scripts/check-repo.mjs docs packages root` | `0` | 0 | `check:repo通过（扫描 3 段 / 9 包…）` |
| 表格段 `diff`（HEAD 第 5–17 行 vs 现文件）与 `sh` 首行核对、链接目标存在性 | `0` | 0 | 包清单表 9 行逐字未变；4 个 `sh` 块首行均为 `# 仓库根`；根 README 两篇主题文档相对链接可达 |

- 命令完整输出落盘 `task-back/impl-2.1.log`，正文不内联。
- 逐项核对 `ContentDestinationMap` 根 README 两行：
  - `docs/projects/安装与隔离环境.md`：`DSH_HOME` 与 `$DSH_HOME/profiles/<name>`、两个候选（`~/.dsh`、`~/.dsh-plugins-workspace`）、TTY/CI 判定与候选菜单（编号 `1`/`2`/`3`、无回车默认、重问与重试上限）、预设 `DSH_HOME` 不弹菜单、`DSH_HOME` 写回并显式下发子进程、`install:local` 流程与三段清单、`uninstall:local` 流程/三段清单/仅解除 link 与 bundle、生效路径输出示例、`--help` 说明全部出现；根 README 无对应内部细节残留。
  - `docs/projects/配置页整包配置槽契约.md`：适用 8 包、注册项四样、重复注册、卡序由宿主决定、卡面（`view`/`t` 映射、`summary`/`page`、`SettingsFieldRow`、宿主表单底部唯一保存入口）、文案（`locale` + `SHELL_TEXT`）、视觉真源（三个 shared module + `classes.ts` + shell CSS 守卫测试）、共享 `Select` 缺省（`align="end"` + `portal` + 非 dense 行距）、`两个开关的分工` 全部出现；根 README 整节已删除并保留相对链接。
- 可观察完成核对：`node scripts/check-repo.mjs docs` 退出码 0 且零条目；根 README 相对链接可达两篇主题文档；两个既有 `sh` 块首行修正后 4 个 `sh` 块均为 `# 仓库根`；`task-back/impl-2.1.md` 已生成。
