STATUS: READY_FOR_REVIEW
TASK: 4.6
RC: 0
EVIDENCE: task-back/impl-4.6.md

## 变更摘要

- 重写 `packages/dsh-prompt-hub/README.md`：头部顺序为一级标题 → 切换行 `简体中文 | [English](README.en.md)` → 版本 blockquote `> 当前版本：**v0.16.0**` → 非空定位段 → 首个二级标题 `## 安装`；二级节依序 `安装 → 功能 → 配置 → 已知限制 → 开发`（`其他` 无内容整节省略）；保留面向使用者的功能、安装与使用/设置卡说明、配置字段表与开发命令；`## 已知限制` 内放指向 `docs/limits/prompt-hub.md` 的相对链接；链接主题文档 `docs/projects/内部契约-prompt-hub.md`，删除词库文件路径、host 路由、六面布局与包内结构、源码与测试路径。
- 新建 `packages/dsh-prompt-hub/README.en.md`：顶部切换行 `[简体中文](README.md) | English`；二级节 `Installation / Features / Configuration / Known limitations / Development` 与中文一一对应；标题层级序列（1,2,2,2,2,2）与 2 个围栏代码块（`sh` / `sh`）逐字一致；版本 blockquote 为 `> Current version: **v0.16.0**`；`Known limitations` 含 `docs/limits/prompt-hub.md` 相对链接。
- 新建 `docs/projects/内部契约-prompt-hub.md`：文首含定位 blockquote 与非条款载体声明；承载词库文件路径与存储格式、host 路由与 8 码错误面、配置与设置卡内部契约、客户端行为与面板/剪藏内部契约、六面布局与包内结构、源码与测试布局。
- `packages/dsh-prompt-hub/package.json`：仅在 `files` 的 `README.md` 后追加 `README.en.md`，原条目保留，其余字段未改；版本保持 `0.16.0`。
- 未修改源码、版本、locale、`docs/limits/**`、`docs/plans/**`、规则条款、`scripts/**`、其他包或 `tasks.md`；未新增测试；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-prompt-hub/README.md`（修改）、`packages/dsh-prompt-hub/README.en.md`（新建）、`packages/dsh-prompt-hub/package.json`（仅 `files` 追加）、`docs/projects/内部契约-prompt-hub.md`（新建）、`task-back/impl-4.6.md`（新建，命令日志 `task-back/impl-4.6.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-prompt-hub/README.md packages/dsh-prompt-hub/README.en.md docs/projects/内部契约-prompt-hub.md` | `0` | 0 | 3 个改动文件格式化完成 |
| `node scripts/check-repo.mjs docs package-json` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；本包成对、目标骨架、文档引用与 `files` 白名单零条目 |
| `pnpm fmt:check` | `0` | 0 | `All matched files use the correct format.`（765 个文件） |
| `node scripts/check-repo.mjs coordinates` | `0` | 0 | `check:repo通过`（`R-1-CM-DOC-2` 零条目） |
| `python3` 验收核对脚本 | `0` | 0 | 63 项结构/内容/链接检查全部通过；标题层级序列一致（`1,2,2,2,2,2`）；2 个围栏代码块逐字一致（`sh` / `sh`）；中英文 README 与主题文档相对链接全部可达；README 内部符号残留扫描零命中 |

- 可观察完成核对：
  - `node scripts/check-repo.mjs docs package-json` 退出码 `0` 且零条目。
  - `packages/dsh-prompt-hub/README.md` L1 `# dsh-prompt-hub`、L3 切换行、L5 版本 blockquote、L7 非空定位段、L9 `## 安装`；`README.en.md` 同构（L1 / L3 / L5 / L7 / L9 `## Installation`）。
  - 版本 blockquote 均位于首个二级标题之前，版本号 `v0.16.0` 与 `package.json.version` 一致。
  - 本包成对与目标骨架通过 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`。
  - `docs/projects/内部契约-prompt-hub.md` 存在并被中英文 README 链接；主题文档含定位 blockquote（L3）与非条款载体声明（L4），承载词库文件路径与存储、host 路由与错误面、配置/设置卡内部契约、客户端面板与剪藏内部契约、六面布局与包内结构、源码与测试路径；中英文 README 不再残留 `docs/` 路径、`src/`、`tests/`、`/api/`、`prompts.json`、`cordis.patch.yml`、`registerBundleConfigPage`、`CONFIG_DEFAULTS`、`schemastery`、`六面` 等内部细节。
  - `packages/dsh-prompt-hub/package.json` 的 `files` 含 `README.en.md`，其余字段未改（`git diff` 仅 `files` 追加一行）。
  - 未修改源码/版本/limits；`task-back/impl-4.6.md` 已生成。
- 命令完整输出落盘 `task-back/impl-4.6.log`，正文不内联。
