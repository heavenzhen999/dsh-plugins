STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md

## 变更摘要

- 新建根 `README.en.md`：按界面语言英文完整镜像中文根 README，头部顺序为一级标题 `# dsh-plugins` → 切换行 `[简体中文](README.md) | English` → 非空定位段 → 首个二级标题（根 README 不设版本 blockquote）；保留与中文一致的 1–6 级标题深度序列与顺序、4 个 `sh` 围栏代码块的语言标记与正文逐字一致（含首行均为精确 `# 仓库根`），并保留指向 `docs/projects/` 两篇主题文档的可达相对链接。
- 根 `README.md` 仅在主题定位段前加入精确切换行 `简体中文 | [English](README.en.md)`，其余中文正文未改。
- 英文根 README 的 `## Package list` 节保留 9 行包链接表（`| [packages/<dir>](packages/<dir>/README.md) | … |` 行首形态），包目录集合与中文 `## 包清单` 一致（中英各 9 行，顺序与集合相同）；中文包清单表逐字未动。
- 改动文件：`README.en.md`（新建）、`README.md`（仅顶部切换行）、`.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-2.2.md`（命令日志 `task-back/impl-2.2.log` 不纳入版本库）。
- 未运行 `pnpm check:all`；未修改 `tasks.md`、规则条款、`scripts/**`、`docs/limits/**`、`docs/plans/**`、`docs/projects/**`、包源码/包 README/`package.json`；未 `git add` / `git commit`。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `node scripts/check-repo.mjs docs` | `0` | 0 | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；根 README 成对后 `R-1-CM-DOC-10` 与 `R-1-CM-DOC-8` 无根相关违规条目 |
| `node scripts/check-repo.mjs root` | `0` | 0 | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；根布局接受 `README.en.md` |
| `node - <<NODE`（成对/切换行/包清单表/围栏/链接核对脚本） | `0` | 0 | 两份根 README 切换行均位于首个二级标题之前且文本精确；中英互链文件存在；中英包清单各 9 行且包目录集合相同；英文 4 个 `sh` 块首行均为 `# 仓库根`；英文 2 条 `docs/projects/` 相对链接均可达 |

- 命令完整输出落盘 `task-back/impl-2.2.log`，正文不内联。
- 可观察完成核对：`node scripts/check-repo.mjs docs` 退出码 0 且零条目；根 `README.md` 顶部切换行为 `简体中文 | [English](README.en.md)`、`README.en.md` 顶部切换行为 `[简体中文](README.md) | English`，均位于首个二级标题之前且双向链接存在；英文根 README 包清单节 9 行包链接表与中文包集合一致；`task-back/impl-2.2.md` 已生成。
