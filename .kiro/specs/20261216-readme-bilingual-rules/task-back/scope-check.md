# 3.5 规则面范围核对

- 核对基线：本 spec 开工前提交 `df09e04d` 到当前工作区；当前分支已有 2.1–2.5 与 3.1–3.4 的分任务提交。
- 核对命令：`git diff --name-only df09e04d -- . ':!.kiro/specs/**'`（规则面）与 `git diff --name-status df09e04d -- .kiro/specs/20261216-readme-bilingual-rules/`（spec 证据）。
- 核对结论：规则面改动只含以下 5 个规则/门禁文件；未涉及任何 README、`packages/**`（含实际 `package.json` / `files`）、`docs/limits/**`、`docs/plans/**` 或维护者内部文档。

## 规则面改动路径清单

| 路径 | 职责 |
| --- | --- |
| `docs/standards/1-common-注释与文档.md` | README 双语规则条款：改写 `R-1-CM-DOC-5` 目标骨架与存量兼容，新增 `R-1-CM-DOC-10` 成对约定与一致性，扩展 `R-1-CM-DOC-2` / `R-1-CM-DOC-8` 判定面；回填其中四条条款的 `**负例复验**` 行 |
| `docs/standards/1-common-工程基线.md` | `R-1-CM-RT-10` / `R-1-CM-RT-11` 的 `README.en.md` 白名单允许项、判定方式与 `**负例复验**` 行回填 |
| `docs/standards/README.md` | `R-1-CM-DOC-` 条款区间与双语主题描述索引登记 |
| `docs/门禁规范.md` | `R-1-CM-DOC-` 门禁归属与落地状态登记 |
| `scripts/check-repo.mjs` | 静态门禁判据：`docs` 段成对/目标骨架/一致性/文档引用检查、`coordinates` 段英文 README 目标、`root` / `package-json` 段 `README.en.md` 白名单允许项 |

## Spec 证据位置

- 本 spec 的全部验证证据位于 `.kiro/specs/20261216-readme-bilingual-rules/`：负例注入实测输出见 [negative-matrix.md](negative-matrix.md)；文档引用、坐标与机器解析表单源复验见 [impl-3.3.md](impl-3.3.md)；文件白名单注入复验见 [impl-3.4.md](impl-3.4.md)。

## 5.4 下游迁移触发项（本 spec 不执行迁移、不宣称 5.4）

以下为下游 `20261216-readme-bilingual-refactor` 完成迁移后的验收触发项，由下游 spec 验收：

- 复核根 README 与 9 个包 README 均成对存在（`README.md` 与 `README.en.md`）、采用目标骨架且不命中单语兼容分支。
- 复核根 README 的 `sh` 代码块首行工作目录符合 `R-1-CM-DOC-8`；本 spec 已记录根 README 既有历史文案命中风险（见 [negative-matrix.md](negative-matrix.md) 3.1 记录的 `# 仓库根：装进隔离环境`、`# 仓库根（递归全量）`）。
- 根目录出现 `README.en.md` 与包 `files` 出现 `README.en.md` 时，`R-1-CM-RT-11` / `R-1-CM-RT-10` 不报错；本 spec 任务 3.4 已复核白名单判据，见 [impl-3.4.md](impl-3.4.md) 与 [negative-matrix.md](negative-matrix.md) 的 3.4 节。
- 本 spec 不执行 README 迁移、不改写根 README 或包 README、不补齐英文镜像，不宣称完成需求 5.4，由下游 spec 验收。
