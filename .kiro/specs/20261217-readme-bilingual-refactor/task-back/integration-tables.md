# 任务 5.1 集成核对：机器解析表唯一真源与英文非解析源

- 日期：2026-12-17（Asia/Shanghai）
- 任务：5.1 机器解析表唯一真源与英文非解析源核对
- 范围：只读判定与英文表临时注入，不改 `scripts/check-repo.mjs`、不改中文源表、不改包源码/规则/`tasks.md`。

## 1. 英文表临时注入前后判定对比

设计意图：在中文源不变时，临时改动英文表的一行，若英文表被误当解析源，判定会新增违规；实际判定应与改动前完全一致。

### 1.1 改动前基线

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `node scripts/check-repo.mjs packages shared` | `0` | 零条目；`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

改动前文件校验值：

```text
b2d53be3295be716be7f22b7f5341294544599d61b2e4eec05c2bb740a1515c5  README.en.md
6bd3e49d742cd373e90cece41b0f9df8c70789b8f5beb8b609dee91edf31d41c  packages/dsh-plugin-shared/README.en.md
```

### 1.2 临时注入内容（仅英文表各一行）

- 根 `README.en.md` 第 11 行（`dsh-open-in-editor` 包行）：包目录标记 `dsh-open-in-editor` 临时改为 `dsh-en-probe`（链接文字与链接目标同步），若被解析会因 `packages/dsh-en-probe` 不存在触发 `R-2-CM-PKG-4`。
- 共享库 `packages/dsh-plugin-shared/README.en.md` 第 72 行（`ActionRow` 行）：导出单元格 `ActionRow` 临时改为 `ActionRowEnProbe`，首个消费包单元格 `dsh-cost-panel` 临时改为 `dsh-en-probe`，若被解析会因未登记导出与消费方不一致触发 `R-2-CM-SHARE-4`。
- `git diff --stat -- README.en.md packages/dsh-plugin-shared/README.en.md`：`2 files changed, 2 insertions(+), 2 deletions(-)`；`git diff --numstat` 两文件均为 `1	1`，确认只改两行且未触碰中文源表。

### 1.3 注入期间判定

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `node scripts/check-repo.mjs packages shared`（注入态） | `0` | 零条目；输出与改动前逐字一致：`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `diff -u baseline.out injected.out` | `0` | 输出零差异，判定结果未变；证明英文表不是 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的解析源 |

### 1.4 还原与残留核对

- 以注入前备份覆盖还原两个英文 README。
- `shasum -a 256 -c` 校验：`README.en.md: OK`、`packages/dsh-plugin-shared/README.en.md: OK`（与改动前校验值一致）。
- `git diff --name-only -- README.en.md packages/dsh-plugin-shared/README.en.md`：空输出，无差异。
- `git status --porcelain`：空输出，工作区无临时注入残留。
- 还原后复跑 `node scripts/check-repo.mjs packages shared`：退出码 `0`，零条目；`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`。

## 2. 中文源表形态核对（只读）

### 2.1 根 `README.md` 包清单表

- 表头单元格：`目录 / 角色 / 一句话`；表块共 11 行（表头 + 分隔行 + 9 个包行）。
- 9 个包行全部匹配行首形态 `| [packages/<dir>](packages/<dir>/README.md) | … |`，且链接文字目录与链接目标目录一致。
- 解析目录集合：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-plugin-shared`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`；与 `packages/` 下 9 个实际目录双向等集。
- 整张表块与迁移前基线 `14a43435^:README.md` 的 11 行逐字一致。

### 2.2 共享库 `packages/dsh-plugin-shared/README.md` 导出使用方表

- 当前位于 `## 消费方式` 节下；表头行行首为 `| 导出 |`，表头单元格 `导出 / 消费包 / 消费文件`。
- 表块共 66 行（表头 + 分隔行 + 64 个数据行），数据行全部以 `| \`<导出名>\` |` 行首形态起始。
- 整张表块与迁移前基线 `49224c57^:packages/dsh-plugin-shared/README.md` 逐字一致；导出单元格与消费包单元格顺序及内容均未变（迁移前表位于 `## 功能` 下，迁移后整体移入 `## 消费方式`，表体原样搬运）。
- `scripts/check-repo.mjs` 未被修改（脚本内 `readmePackageDirs()` 只读取根 `README.md`，`checkSharedExports()` 只读取 `packages/dsh-plugin-shared/README.md`）。

## 3. 还原后门禁与可观察完成结果

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `node scripts/check-repo.mjs packages shared` | `0` | 零条目；`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs docs packages shared root package-json` | `0` | 零条目；`check:repo通过（扫描 5 段 / 9 包（插件包 8 + 源码直出共享库 1））`；成对/骨架/表解析/白名单均通过 |

- 可观察完成：英文表变化前后 `node scripts/check-repo.mjs packages shared` 输出零差异，判定均为退出码 `0` 且零条目；`R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 判定未被英文表变化改变；中文源表形态与集合满足既有解析口径；还原后工作区无临时注入残留；`task-back/integration-tables.md` 与 `task-back/impl-5.1.md` 已生成。
