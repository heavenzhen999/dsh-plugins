STATUS: READY_FOR_REVIEW
TASK: 4.8
RC: 0
EVIDENCE: task-back/impl-4.8.md

## 变更摘要

- `packages/dsh-ui-plus/README.md`：重写为插件包目标骨架。头部顺序 L1 一级标题 → L3 切换行 `简体中文 | [English](README.en.md)` → L5 版本 blockquote `> 当前版本：**v0.16.0**` → L7 非空定位正文 → L9 首个二级标题；二级节依序 `安装 / 功能 / 配置 / 已知限制 / 开发`（必备节齐备、无骨架外二级标题）；`会话头徽章` 归入 `## 功能` 下的三级节；保留安装/生效/回滚、功能说明、配置字段表与 YAML 等价写法、开发命令与热重载说明；`## 已知限制` 放入可达的 `../../docs/limits/ui-plus.md` 链接；链接主题文档 `docs/projects/内部契约-ui-plus.md`；删除选择器表、徽章/样式内部行为细节、配置内部契约与源码/测试路径。配置卡两行顺序按 `src/client/components/settings/ui-plus-fields.ts` 校正为「启用 → 显示方式」。
- `packages/dsh-ui-plus/README.en.md`（新建）：顶部切换行精确 `[简体中文](README.md) | English`，版本 blockquote `> Current version: **v0.16.0**` 位于首个二级标题之前；二级节 `Installation / Features / Configuration / Known limitations / Development` 与中文一一对应；标题层级序列一致，4 个围栏代码块（3 个 `sh` + 1 个 `yaml`）info 与正文逐字一致；`Known limitations` 节内含 `../../docs/limits/ui-plus.md` 链接。
- `docs/projects/内部契约-ui-plus.md`（新建）：按 `docs/projects/设计稿.md` 体例，文首含定位 blockquote 与非条款载体声明；承载选择器表与激活机制（按现行源码校正为静态 CSS Module + 激活类名，旧 README 的运行期 `<style>` 注入已不存在）、会话头徽章的装配/门控/取值兜底/复制反馈内部契约、配置内部契约（命名空间、schema、默认值真源、配置页注册、字段表、卡面、读值口径、历史键）与源码/测试布局。
- 评审整改：修正 `docs/projects/内部契约-ui-plus.md` 的特异度口径为 `.armed` 作用域下几何三条 `(0,3,0)`、槽排布 `(0,4,0)`，并删除同节「旧 README 曾描述…」历史补丁句。
- `packages/dsh-ui-plus/package.json`：仅在 `files` 的 `README.md` 后追加 `"README.en.md"`，原有条目与其余字段未改。
- 未修改 `tasks.md`、包源码、版本、locale、`docs/limits/**`、`docs/plans/**`、规则条款、`scripts/**` 或其它包；未新增测试；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-ui-plus/README.md`（修改）、`packages/dsh-ui-plus/README.en.md`（新建）、`packages/dsh-ui-plus/package.json`（仅 `files` 追加）、`docs/projects/内部契约-ui-plus.md`（新建）、`task-back/impl-4.8.md`（新建，命令日志 `task-back/impl-4.8.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-ui-plus/README.md packages/dsh-ui-plus/README.en.md` | `0` | 0 | 2 个 README 格式化完成；主题文档另以 `pnpm exec oxfmt docs/projects/内部契约-ui-plus.md` 格式化，RC=0 |
| `pnpm fmt:check` | `0` | 0 | `All matched files use the correct format.`（767 个文件） |
| `node scripts/check-repo.mjs docs package-json` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；本包成对、目标骨架、文档引用与 `files` 白名单零条目 |
| `node scripts/check-repo.mjs coordinates` | `0` | 0 | `check:repo通过`；零条目 |
| `python3 /tmp/audit48.py`（只读结构自检） | `0` | 0 | `checks: 37/37 passed`：头部顺序、切换行精确、版本 blockquote 在首个 H2 前且与 `package.json.version` 一致、中英标题层级序列与 4 个围栏逐字一致、H2 骨架与顺序、limits 链接位于已知限制节且可达、双语文档链接主题文档、主题文档定位 blockquote 与非条款载体声明、README 内部细节残留扫描零命中、占位标记零命中、`files` 含 `README.en.md` 且保留原条目、全部相对链接可达 |
| `git status --porcelain` / `git diff -- packages/dsh-ui-plus/package.json` | `0` | 0 | 仅 `packages/dsh-ui-plus/README.md`、`packages/dsh-ui-plus/package.json` 修改与 `packages/dsh-ui-plus/README.en.md`、`docs/projects/内部契约-ui-plus.md` 新建（及任务证据文件）；`package.json` diff 仅 `files` 追加 `"README.en.md"` 一行 |

| 评审整改复验：`pnpm fmt:check` / `node scripts/check-repo.mjs docs package-json` | `0` / `0` | 0 / 0 | 修正后重跑：`All matched files use the correct format.`（767 个文件）；`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

- 可观察完成核对：
  - `node scripts/check-repo.mjs docs package-json` 退出码 `0` 且零条目。
  - 本包成对与目标骨架通过 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`（`README.md` L1 / L3 / L5 / L7 / L9；`README.en.md` 同构）。
  - `docs/projects/内部契约-ui-plus.md` 存在并被中英文 README 相对链接；主题文档含定位 blockquote 与非条款载体声明。
  - `packages/dsh-ui-plus/package.json` 的 `files` 含 `README.en.md`，版本 `0.16.0` 未改。
  - 未修改源码、版本与 `docs/limits/**`。
  - 版本 blockquote 位于首个二级标题之前（L5 < L9）。
  - `task-back/impl-4.8.md` 已生成。
- 命令输出落盘 `task-back/impl-4.8.log`，正文不内联。
