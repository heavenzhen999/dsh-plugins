# 评审：任务 3.3（文档引用、坐标与机器解析表单源复验）

- 评审结论：APPROVED
- 任务号：3.3
- 边界：`Integration Verification（只临时注入 README 并还原，不改实现文件；证据落盘到 task-back/negative-matrix.md）`
- 依赖：2.2, 2.4
- 需求：2.7, 2.8, 2.9, 6.1, 6.2, 6.3, 6.4, 6.5
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`）

## 机械检查

- 工作区状态：`git status --porcelain` 仅 `M .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 与 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.3.md`；无实现、README、`package.json`、`docs/**`、`tasks.md` 改动；根与临时注入涉及包无 `README.en.md` 残留。
- 证据 diff 形态：`git diff -U0` 仅一个 hunk `@@ -1211,0 +1212,191 @@`（纯追加 191 行）；原 3.1 / 3.2 正文未被覆盖或改写。
- Tests: PASS（独立还原态 `node scripts/check-repo.mjs docs coordinates packages shared` → `RC=0`，输出 `check:repo通过（扫描 4 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- TBD/TODO grep: CLEAN（新增证据行与 `impl-3.3.md` 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`）。
- Secrets grep: CLEAN（两份文件无密钥/凭据模式）。
- Static checks: PASS（仅证据与回执文档改动；`impl-3.3-lint.log` / `impl-3.3-fmt.log` 存在，fmt 输出 `All matched files use the correct format.`）。
- Boundary: WITHIN（仅修改 `negative-matrix.md` 并新增 `impl-3.3.md`；`tasks.md` 3.3 仍为 `- [ ]`，未改动；无注入残留）。
- Boundary audit: CLEAN（未改实现文件；根 README 成对时既有 `R-1-CM-DOC-10` 缺中文切换行、`R-1-CM-DOC-8` 历史 `sh` 块命中属 3.1 已登记风险，证据如实记录、未越界修根 README）。
- RED phase: N/A（集成验证任务，按任务与 design Testing Strategy 以临时注入矩阵取证）。

## 证据交叉核对

- 3.3 覆盖核对：基线（`docs`/`coordinates`/`packages`/`shared` 均 RC=0 零条目）；A 包成对英文 README 坏链、裸路径、`sh` 缺工作目录、计划期坐标；B 根 `README.en.md` 同类违规；C1 根英文镜像错误包清单行与 C2 共享库英文镜像错误导出使用方表；C3/C4/C5 破坏中文源表后 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 仍报；各案例还原后零条目。任务要求逐项有对应记录，注入内容、复现命令、退出码、完整实测输出与还原结果齐备。
- 实现侧核对：`scripts/check-repo.mjs:4485-4491` 根成对时对中英 `README.md` / `README.en.md` 调用 `checkDocRefs(..., { bare: false })`；`4516-4517` 包中英分别调用 `checkDocRefs(..., { bare: true })`；`checkCoordinates()`（`5492-5509`）targets 追加各包 `README.en.md`，不含根 README；`readmePackageDirs()`（`121-125`）与 `checkPackageDocs()`（`135-155`）只读根 `README.md`；`parseShareRegistry()`（`2807-2831`）与 `checkSharedExports()`（`2834-2878`，2843 行读共享库 `README.md`）只读中文源表。与 requirements 2.7–2.9、6.1–6.5 及 design「Document Check Face Extension」「Existing Machine Parsers (Unchanged)」一致。
- 输出形态：注入命中均为 `<文件>[:<行>]: 条款编号: <消息>` 且 RC=1；还原后零条目、RC=0。
- 3.5 可回填性：证据给出 `R-1-CM-DOC-8` 三条消息（死链 / 裸路径 / `sh` 首行）、`R-1-CM-DOC-2` 计划期坐标消息、`R-1-CM-DOC-10` 围栏代码块与切换行消息的实际逐字输出，可直接用于 3.5 就地回填。

## 独立注入复验（全部当场还原）

| 独立复现注入 | 命令 | RC | 与证据比对 |
| --- | --- | --- | --- |
| 基线 | `node scripts/check-repo.mjs docs coordinates packages shared` | 0 | 逐字一致（`扫描 4 段 / 9 包` 通过） |
| A 包 `dsh-cost-panel` 成对英文夹具（17 行坏链、19 行裸路径、21–23 行 `sh` 块、25 行计划期坐标） | `docs` / `coordinates` | 1 / 1 | 逐字一致：`README.en.md:17/19/21` `R-1-CM-DOC-8`、`:21` `R-1-CM-DOC-10` 附加、`:25` `R-1-CM-DOC-2`，无 `R-1-CM-DOC-5` |
| B 临时根 `README.en.md`（140 行坏链、142 行坐标、144 行 `sh` 块；不改根中文） | `docs` / `coordinates` | 1 / 0 | 逐字一致（8 处：`README.md` 缺切换行 `R-1-CM-DOC-10`、`README.en.md:144` 代码块不一致、`README.md:54/97` 与 `README.en.md:56/99/144` 历史/注入 `sh`、`README.en.md:140` 死链；`coordinates` 零条目，根不入坐标面） |
| C1 根 `README.en.md` 错误包清单行（提取出 `dsh-ghost`、缺 `dsh-cost-panel`） | `packages` | 0 | 逐字一致：零条目，与基线一致 |
| C2 共享库 `README.en.md` 错误导出使用方表行 | `shared` | 0 | 逐字一致：零条目，与基线一致 |
| C3 根 `README.md` 包清单行改 `dsh-ghost` | `packages` | 1 | 逐字一致：`R-2-CM-PKG-4` 2 条（缺 `packages/dsh-cost-panel`、`packages/dsh-ghost` 不存在） |
| C4 删除根包清单全部包行 | `packages` | 1 | 逐字一致：`R-2-CM-PKG-4` 1 条（解析不到任何包行） |
| C5 改坏共享库 `README.md` `ActionRow` 消费包并插入 `GhostExport` | `shared` | 1 | 逐字一致：`R-2-CM-SHARE-4` 2 条（`ActionRow` 登记不一致、`GhostExport` 不在导出面内） |

复验还原后：备份与还原文件 `cmp` 均一致（`ROOT_OK` / `COST_OK` / `SHARED_OK`），三处 `README.en.md` 均不存在，`node scripts/check-repo.mjs docs coordinates packages shared` RC=0，`git status --porcelain` 未出现注入残留。

## 需求 / 设计一致性核对（3.3 范围）

- 2.7：根 README 成对时中英两份均受死链与 `sh` 首行工作目录检查（B 实测 `README.en.md` 140 / 144 命中，`README.md` 54 / 97 既有命中如实记录），满足。
- 2.8 / 2.9：包 README 成对时英文文件接入死链、裸路径、`sh` 首行工作目录与计划期坐标检查，命中消息指向实际违规文件 `packages/dsh-cost-panel/README.en.md` 与实际行号 17 / 19 / 21 / 25（A 实测），满足。
- 6.1–6.4：仅英文镜像包清单行（C1）与导出使用方表行（C2）变化时 `packages` / `shared` 输出与基线逐字一致；设计「只读中文 `README.md`」在当前实现中独立复核成立。
- 6.5：中文源表缺包/多不存在包（C3）、解析不到任何包行（C4）、使用方登记不一致/登记不存在导出（C5）时 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 仍按既有消息报错，英文镜像未替代或掩盖中文源违规。

## 发现

1. 无阻塞发现（无 Critical / Important 条目）。
2. FYI：B 中根 `README.md` 的 `R-1-CM-DOC-10` 缺中文切换行与 `R-1-CM-DOC-8` 历史 `sh` 命中属任务说明与 3.1 已登记风险，非本任务缺陷；证据已如实记录，独立复验逐字再现。

## 整改

无。
