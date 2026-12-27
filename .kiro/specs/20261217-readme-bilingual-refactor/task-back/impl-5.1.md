STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.md

## 变更摘要

- 完成非行为性集成核对：在中文源表不变的前提下，临时改动根 `README.en.md` 包清单表第 11 行与共享库 `README.en.md` 导出使用方表第 72 行（改为若被解析必违规的探针值），运行 `node scripts/check-repo.mjs packages shared` 与改动前基线比对；判定输出逐字一致、退出码均为 `0` 且零条目，证明英文表不参与 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 解析。
- 已完整还原两个英文 README：`shasum -a 256 -c` 两份均 `OK`，`git diff --name-only` 为空，`git status --porcelain` 无临时注入残留。
- 只读核对中文源表：根 `README.md` 包清单表 11 行与迁移前基线逐字一致、9 个包行均为 `| [packages/<dir>](packages/<dir>/README.md) |` 行首形态、目录集合与 `packages/` 实际 9 个目录双向等集；共享库中文 README `## 消费方式` 下 `| 导出 |` 表头、64 行数据（导出/消费包单元格与行首形态）与迁移前基线逐字一致。
- 未修改 `scripts/check-repo.mjs`、规则条款、包源码、版本、`docs/limits/**`、`docs/plans/**` 或 `tasks.md`；未新增测试；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：新增 `task-back/integration-tables.md`、`task-back/impl-5.1.md`（完整命令/输出明细见前者）。

## 证据明细

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `node scripts/check-repo.mjs packages shared`（基线） | `0` | 零条目；`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs packages shared`（英文表探针注入态） | `0` | 零条目；输出与基线 `diff -u` 零差异（`OUTPUT_DIFF_RC=0`），判定未变 |
| `git diff --numstat` / `shasum -a 256 -c` / `git diff --name-only` | `0` | 注入仅 2 文件各 1 行改动（`1	1` ×2）；还原后校验两份均 `OK`，diff 为空，工作区无残留 |
| `node scripts/check-repo.mjs packages shared`（还原后） | `0` | 零条目；`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs docs packages shared root package-json` | `0` | 零条目；`check:repo通过（扫描 5 段 / 9 包（插件包 8 + 源码直出共享库 1））`；成对/骨架/表解析/白名单均通过 |
| 只读 Python 表形态核对 | `0` | 根包清单表 11 行与 `14a43435^` 基线逐字一致、9 目录与实际 `packages/` 等集；共享表 66 行与 `49224c57^` 基线逐字一致、导出/消费包单元格未变、64 行数据全为反引号行首形态 |

- 可观察完成核对：
  - 还原后 `node scripts/check-repo.mjs docs packages shared` 与 `root package-json` 相关检查退出码 `0` 且零条目（组合命令 `docs packages shared root package-json` 通过）。
  - 英文表变化不改变 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 判定（基线/注入态输出零差异）。
  - 工作区无临时注入残留（英文 README 校验值还原一致、git 无 diff）。
  - `task-back/integration-tables.md` 与 `task-back/impl-5.1.md` 已生成。
