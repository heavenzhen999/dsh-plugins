STATUS: READY_FOR_REVIEW
TASK: 4.5
RC: 0
EVIDENCE: task-back/impl-4.5.md

## 变更摘要

- 重写 `packages/dsh-open-in-editor/README.md`：头部一级标题 → 切换行 `简体中文 | [English](README.en.md)` → 版本 blockquote `> 当前版本：**v0.16.0**` → 非空定位段 → 首个二级标题；二级节按 `安装 → 功能 → 配置 → 已知限制 → 开发` 顺序（`其他` 无内容整节省略）；保留面向使用者的功能、使用说明、国际化/安全模型、配置字段表与开发命令；`## 已知限制` 内放指向 `docs/limits/open-in-editor.md` 的相对链接；链接主题文档 `docs/projects/内部契约-open-in-editor.md`；删除 `/host` 路由表与错误面、配置实现/配置页注册内部细节、源码与测试路径；配置片段命名空间按 `cordis.patch.yml` 条目 id 校正为 `heavenzhen999-dsh-open-in-editor`（与 `docs/limits/open-in-editor.md` 及 `docs/standards/1-host-配置与设置.md` 一致）。
- 新建 `packages/dsh-open-in-editor/README.en.md`：切换行 `[简体中文](README.md) | English`；二级节 `Installation / Features / Configuration / Known limitations / Development` 与中文一一对应；标题层级序列（1,2,2,3,3,3,2,2,2）与 4 个围栏代码块（`sh` / `sh` / `yaml` / `sh`）逐字一致；版本 blockquote 为 `> Current version: **v0.16.0**`；`Known limitations` 含 `docs/limits/open-in-editor.md` 相对链接。
- 新建 `docs/projects/内部契约-open-in-editor.md`：文首含定位 blockquote 与非条款载体声明；承载 `/host` 三条路由与 8 码错误面、编辑器名册与三平台定位/启动、图标提取与缓存、配置内部契约、菜单/槽位/默认态/跨插件服务/国际化/路径解析、配置页注册与字段面、源码与测试布局。
- `packages/dsh-open-in-editor/package.json`：仅在 `files` 末尾追加 `README.en.md`，原有条目保留，其余字段未改；版本保持 `0.16.0`。
- 未修改源码、版本、locale、`docs/limits/**`、`docs/plans/**`、规则条款、`scripts/**`、其他包或 `tasks.md`；未新增测试；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-open-in-editor/README.md`（修改）、`packages/dsh-open-in-editor/README.en.md`（新建）、`packages/dsh-open-in-editor/package.json`（仅 `files` 追加）、`docs/projects/内部契约-open-in-editor.md`（新建）、`task-back/impl-4.5.md`（新建，命令日志 `task-back/impl-4.5.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-open-in-editor/README.md packages/dsh-open-in-editor/README.en.md docs/projects/内部契约-open-in-editor.md packages/dsh-open-in-editor/package.json` | `0` | 0 | 4 个改动文件格式化完成 |
| `node scripts/check-repo.mjs docs package-json` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；本包成对、目标骨架、文档引用与 `files` 白名单零条目 |
| `pnpm fmt:check` | `0` | 0 | `All matched files use the correct format.`（764 个文件） |
| `node scripts/check-repo.mjs coordinates` | `0` | 0 | `check:repo通过`（`R-1-CM-DOC-2` 零条目） |
| `python3` 验收核对脚本 | `0` | 0 | 60 项结构/内容检查全部通过；标题层级序列一致（`1,2,2,3,3,3,2,2,2`）；4 个围栏代码块逐字一致（`sh` / `sh` / `yaml` / `sh`）；中英文 README 各 8 条、主题文档 4 条相对链接全部可达；README 内部符号残留扫描零命中 |

- 可观察完成核对：
  - `node scripts/check-repo.mjs docs package-json` 退出码 `0` 且零条目。
  - `packages/dsh-open-in-editor/README.md` L1 `# dsh-open-in-editor`、L3 切换行、L5 版本 blockquote、L7 非空定位段、L9 `## 安装`；`README.en.md` 同构（L1 / L3 / L5 / L7 / L9 `## Installation`）。
  - 版本 blockquote 均位于首个二级标题之前，版本号 `v0.16.0` 与 `package.json.version` 一致。
  - 本包成对与目标骨架通过 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`。
  - `docs/projects/内部契约-open-in-editor.md` 存在并被中英文 README 链接；主题文档含定位 blockquote（L3）与非条款载体声明（L4），承载 `/host` 路由表、配置内部契约与源码/测试路径；中英文 README 不再残留 `/api/`、`src/`、`tests/`、`/host`、`openInEditorMenu`、`registerBundleConfigPage`、`CONFIG_DEFAULTS`、`schemastery` 等内部细节。
  - `packages/dsh-open-in-editor/package.json` 的 `files` 含 `README.en.md`，其余字段未改（`git diff` 仅 `files` 追加一行）。
  - 未修改源码/版本/limits；`task-back/impl-4.5.md` 已生成。
- 命令完整输出落盘 `task-back/impl-4.5.log`，正文不内联。
