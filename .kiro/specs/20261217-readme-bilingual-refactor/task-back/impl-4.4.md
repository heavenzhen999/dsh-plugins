STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: 0
EVIDENCE: task-back/impl-4.4.md

## 变更摘要

- 重写 `packages/dsh-open-design-mcp/README.md`：头部一级标题 → 切换行 `简体中文 | [English](README.en.md)` → 版本 blockquote `> 当前版本：**v0.16.0**` → 非空定位段 → 首个二级标题；二级节按 `安装 → 功能 → 配置 → 已知限制 → 开发 → 其他` 顺序；保留面向使用者的功能、安装、配置字段表与开发命令；`## 已知限制` 内放指向 `docs/limits/open-design-mcp.md` 的相对链接；链接主题文档 `docs/projects/内部契约-open-design-mcp.md`；删除三条路由表与错误码、解析/探测/注册/连接测试内部实现、源码与测试路径。
- 新建 `packages/dsh-open-design-mcp/README.en.md`：切换行 `[简体中文](README.md) | English`；二级节 `Installation / Features / Configuration / Known limitations / Development / Other` 与中文一一对应；标题层级序列与 4 个围栏代码块逐字一致；版本 blockquote 为 `> Current version: **v0.16.0**`；`Known limitations` 含 `docs/limits/open-design-mcp.md` 相对链接。
- 新建 `docs/projects/内部契约-open-design-mcp.md`：文首含定位 blockquote 与非条款载体声明；承载三条本机路由与错误面、配置文本解析与端点自动探测、装配/注册/状态折叠/连接测试、配置页注册与内部字段面、源码与测试布局。
- `packages/dsh-open-design-mcp/package.json`：仅在 `files` 追加 `README.en.md`，其余字段未改；版本保持 `0.16.0`。
- `packages/dsh-open-design-mcp/tests/version.spec.ts`：中文 README 版本 blockquote 断言改为在首个二级标题前头部区段定位版本 blockquote 行，保留 `>` 开头与 `v0.16.0` 校验；`docs/limits/open-design-mcp.md` 第 3 行断言与 `readThirdLine` 保持不变。
- 未修改 `tasks.md`、包源码、版本、locale、`docs/limits/**`、`docs/plans/**`、规则条款、`scripts/**` 与其它包；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-open-design-mcp/README.md`（修改）、`packages/dsh-open-design-mcp/README.en.md`（新建）、`packages/dsh-open-design-mcp/package.json`（仅 `files` 追加）、`packages/dsh-open-design-mcp/tests/version.spec.ts`（修改）、`docs/projects/内部契约-open-design-mcp.md`（新建）、`task-back/impl-4.4.md`（新建，命令日志 `task-back/impl-4.4.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-open-design-mcp/README.md packages/dsh-open-design-mcp/README.en.md`（同任务内也对主题文档、`tests/version.spec.ts`、`package.json` 执行过 oxfmt） | `0` | 0 | 两 README 格式化完成；此前 5 文件格式化 RC=0 |
| `node scripts/check-repo.mjs docs package-json` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；本包成对、目标骨架、文档引用与 `files` 白名单零条目 |
| `pnpm fmt:check` | `0` | 0 | `All matched files use the correct format.`（763 个文件） |
| `node scripts/check-repo.mjs coordinates` | `0` | 0 | `check:repo通过`（`R-1-CM-DOC-2` 零条目） |
| `pnpm -C packages/dsh-open-design-mcp test` | `0` | 0 | 25 个测试文件、295 条用例全部通过 |
| `python3` 验收核对脚本（头部顺序、切换行、版本 blockquote 位置与 `package.json` 一致、标题层级与 4 个围栏代码块一致、`files` 含 `README.en.md`、limits 链接在 `已知限制`/`Known limitations` 节内、主题文档存在并被中英文 README 链接、主题文档含定位 blockquote 与非条款载体声明及下沉内容、README 无路由/源码/测试路径残留、全部相对链接可达、占位标记与密钥模式零匹配） | `0` | 0 | 83 项全部为真，`ALL ACCEPTANCE CHECKS PASSED` |

- 命令完整输出落盘 `task-back/impl-4.4.log`，正文不内联。
- 可观察完成核对：`node scripts/check-repo.mjs docs package-json` 退出码 0 且零条目；`pnpm -C packages/dsh-open-design-mcp test` 通过；本包成对与目标骨架通过 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`；`docs/projects/内部契约-open-design-mcp.md` 存在并被中英文 README 链接；`files` 含 `README.en.md`；未改版本/limits/产品行为；版本 blockquote 位于首个二级标题之前；主题文档含定位 blockquote 与非条款载体声明；`task-back/impl-4.4.md` 已生成。
