STATUS: READY_FOR_REVIEW
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.md

## 变更摘要

- 重写 `packages/dsh-plugin-shared/README.md`：头部为一级标题 → 切换行 → 版本 blockquote（`> 当前版本：**v0.16.0**`）→ 定位正文 → 首个二级标题；二级节按 `安装 → 功能 → 消费方式 → 设计约束 → 已知限制 → 开发` 顺序；`## 功能` 保留七行能力面表（移除槽名常量行中的源码路径）；`## 消费方式` 承载原导出使用方清单表（表头 `| 导出 | 消费包 | 消费文件 |`、触发形态与 64 行数据原样搬运）；`## 设计约束` 保留消费方可读约束并剥离源码/测试路径；`## 已知限制` 放入指向 `docs/limits/plugin-shared.md` 的相对链接；链接主题文档 `docs/projects/内部契约-plugin-shared.md`。
- 新建 `packages/dsh-plugin-shared/README.en.md`：切换行 `[简体中文](README.md) | English`；二级节 `Installation / Features / Usage / Design constraints / Known limitations / Development` 与中文一一对应；标题层级序列、3 个围栏代码块逐字一致；版本 blockquote 为 `> Current version: **v0.16.0**`；含对应英文导出使用方表（64 行）与 `docs/limits/plugin-shared.md`、主题文档相对链接。
- 新建 `docs/projects/内部契约-plugin-shared.md`：文首含定位 blockquote 与非条款载体声明；承载入口与产物形态、源码落点与视觉自持、测试环境与测试布局、新增导出/依赖例外、纯度门与入口约束的源码路径等下沉细节。
- `packages/dsh-plugin-shared/package.json` 未改动（无 `files` 字段，版本/导出等字段保持原样）；未改 `tasks.md`、规则条款、`scripts/**`、`docs/limits/**`、`docs/plans/**`、其它包；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-plugin-shared/README.md`（修改）、`packages/dsh-plugin-shared/README.en.md`（新建）、`docs/projects/内部契约-plugin-shared.md`（新建）、`task-back/impl-3.md`（新建，证据日志 `task-back/impl-3.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `node scripts/check-repo.mjs docs shared` | `0` | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；共享库成对、目标骨架、limits 链接与导出使用方表零条目 |
| `python3 /tmp/verify3.py`（版本 blockquote 位置与版本号、`package.json` 无 `files`、二级节骨架、导出表所在节/行数、中英链接与中文正文无源码路径核对） | `0` | 0 | 中文/英文版本 blockquote 均位于首个二级标题之前（行 5 < 行 9），版本 `v0.16.0` 与 `package.json` 一致；`files` 字段不存在；中英二级节序列与骨架一致；中文导出表 64 行位于 `## 消费方式` 内，英文表 64 行存在且表头对应；主题文档与 limits 链接可达；中文正文无源码/测试路径残留 |

- 命令完整输出落盘 `task-back/impl-3.log`，正文不内联。
- 可观察完成核对：`node scripts/check-repo.mjs docs shared` 退出码 0 且零条目；共享库中英文 README 成对且版本 blockquote 位于首个二级标题之前、版本号与 `package.json` 一致；`packages/dsh-plugin-shared/package.json` 无 `files` 字段；中文 README 的导出使用方表以 `| 导出 |` 行首形态位于 `## 消费方式` 下并被 `shared` 段解析通过；英文 `README.en.md` 存在对应导出使用方表；`task-back/impl-3.md` 已生成。
