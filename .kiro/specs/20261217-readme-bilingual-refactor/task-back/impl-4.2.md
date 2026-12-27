STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md

## 变更摘要

- 重写 `packages/dsh-figma-mcp/README.md`：头部为一级标题 → 切换行 `简体中文 | [English](README.en.md)` → 版本 blockquote `> 当前版本：**v0.16.0**` → 定位正文 → 首个二级标题；二级节按 `安装 → 功能 → 配置 → 已知限制 → 开发 → 其他` 顺序；`功能` 下保留 `模型工具`、`随包技能`、`配置卡`、`命令面` 四个三级节；保留面向使用者的安装命令、功能说明、配置字段表与开发命令；`## 已知限制` 放入指向 `docs/limits/figma-mcp.md` 的相对链接；链接主题文档 `docs/projects/内部契约-figma-mcp.md`；删除 `/host` 端点与拒绝表、模型工具职责/参数与审批表、配置内部契约细节与源码/测试路径。
- 新建 `packages/dsh-figma-mcp/README.en.md`：切换行 `[简体中文](README.md) | English`；二级节 `Installation / Features / Configuration / Known limitations / Development / Other` 与中文一一对应；标题层级序列与 4 个围栏代码块逐字一致；版本 blockquote 为 `> Current version: **v0.16.0**`；`Known limitations` 含 `docs/limits/figma-mcp.md` 相对链接。
- 新建 `docs/projects/内部契约-figma-mcp.md`：文首含定位 blockquote 与非条款载体声明；承载模型工具职责与参数表、工具面边界与绑定漂移细节、`/host` 端点与拒绝表、配置实现内部契约、随包技能内部注册面、源码与测试布局。
- `packages/dsh-figma-mcp/package.json`：仅在 `files` 追加 `README.en.md`，其余字段未改。
- 未修改 `tasks.md`、包源码、版本、locale、`docs/limits/**`、`docs/plans/**`、规则条款、`scripts/**`、其它包；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-figma-mcp/README.md`（修改）、`packages/dsh-figma-mcp/README.en.md`（新建）、`packages/dsh-figma-mcp/package.json`（仅 `files` 追加）、`docs/projects/内部契约-figma-mcp.md`（新建）、`task-back/impl-4.2.md`（新建，命令日志 `task-back/impl-4.2.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-figma-mcp/README.md packages/dsh-figma-mcp/README.en.md` | `0` | 0 | 2 个 README 格式化完成 |
| `pnpm exec oxfmt docs/projects/内部契约-figma-mcp.md` | `0` | 0 | 1 个主题文档格式化完成 |
| `node scripts/check-repo.mjs docs package-json` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；本包中英文成对、目标骨架 `R-1-CM-DOC-5` / 成对 `R-1-CM-DOC-10`、文档引用与 `files` 白名单零条目 |
| `pnpm fmt:check` | `0` | 0 | `All matched files use the correct format.`（761 个文件） |
| `node scripts/check-repo.mjs coordinates` | `0` | 0 | 本包中英文 README 与主题文档无计划期坐标（`R-1-CM-DOC-2` 零条目） |
| `python3` 验收核对脚本（README 头部顺序、切换行、版本 blockquote 位置与 `package.json` 一致、`files` 含 `README.en.md`、主题文档存在并被中英文 README 链接、README 无 `/host` 端点表/源码测试路径/工具职责表、`命令面` 归入 `功能`、主题文档含定位 blockquote 与非条款载体声明及下沉内容） | `0` | 0 | 全部核对项为真，`ALL ACCEPTANCE CHECKS PASSED` |

- 命令完整输出落盘 `task-back/impl-4.2.log`，正文不内联。
- 可观察完成核对：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；本包成对与目标骨架通过 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`；`files` 含 `README.en.md`；`docs/projects/内部契约-figma-mcp.md` 存在并被中英文 README 链接；包 README 不再残留 `/host` 内部端点表、模型工具职责/参数表与源码/测试路径；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.2.md` 已生成。
