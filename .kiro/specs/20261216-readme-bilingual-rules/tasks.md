# 实现计划

- [x] 1. 执行期前置与修改前基线
  - 在工作区根执行 `pnpm install --frozen-lockfile`，并创建证据目录 `.kiro/specs/20261216-readme-bilingual-rules/task-back/`
  - 记录修改前基线：运行 `pnpm check:all`（应为 9/9），以及 `node scripts/check-repo.mjs docs coordinates root package-json`、`node scripts/check-repo.mjs packages shared`、`node scripts/check-standards.mjs`（应零条目、退出码 0），将命令、输出与退出码落盘 `.kiro/specs/20261216-readme-bilingual-rules/task-back/baseline-pre.md`
  - 可观察完成：工作区 `node_modules` 存在，证据目录与 `.kiro/specs/20261216-readme-bilingual-rules/task-back/baseline-pre.md` 已生成且记录全量门禁 9/9、三项脚本检查通过
  - _Requirements: 7.5_

- [x] 2. 规则面实现：条款、判据、白名单与文档检查接入（2.1–2.5 与 3.5 回填须同一规则面提交收口）
- [x] 2.1 更新 README 与白名单规则条款、标准索引与门禁登记
  - 改写 `R-1-CM-DOC-5`，写明插件包与共享库成对时的目标二级标题骨架、英文对应标题、定位段、已知限制节内 limits 链接、必备/可省略节与顺序，以及无英文镜像存量包的旧骨架兼容边界和成对后不得回退；根 README 不受包骨架约束。
  - 新增 `R-1-CM-DOC-10`，写明 `README.md` 中文默认且为唯一机器解析源、`README.en.md` 英文镜像、顶部精确切换文本与位置、标题层级/围栏代码块/版本一致性、成对文件既有文档检查覆盖、存量无英文不触发；同步更新 `R-1-CM-DOC-2` / `R-1-CM-DOC-8` 的判定面描述。
  - 修订 `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-10` / `R-1-CM-RT-11`：包 `files` 与仓库根白名单写明允许 `README.en.md`，其余允许项与判定口径不变；不改任何包实际 `package.json`，不改 `R-1-CM-RT-` 索引区间或门禁归属。
  - 为 `R-1-CM-DOC-5`、`R-1-CM-DOC-10`、`R-1-CM-DOC-2`、`R-1-CM-DOC-8`、`R-1-CM-RT-10`、`R-1-CM-RT-11` 写入 `**判定方式**` 行；每条条款只保留一条 `**负例复验**` 行，统一写为 `**负例复验**：未复核——注入：<注入配方与期望消息>`，旧 `已复核` 原文以 `上轮回执：...` 附于同一条记录内，不另起第二个同名行；实际复验前不得写成 `已复核`。
  - 同步 `docs/standards/README.md` 的 `R-1-CM-DOC-` 条款区间与主题描述、`docs/门禁规范.md` 的工具归属与落地状态；保留既有条款编号并登记新条款，保持门禁聚合步骤为 9 项。
  - 本任务不在 2.2–2.5 与任务 3.5 完成前单独提交，避免「条款引用新编号而判据未实现」的中间态。
  - 可观察完成：`node scripts/check-standards.mjs` 与 `node scripts/check-repo.mjs docs coordinates root package-json` 退出码 0；六条相关条款、索引区间与门禁归属表互相一致；逐条确认六条相关条款恰有一条 `**负例复验**` 行且其状态词为 `未复核——注入`；`check:all` 的步骤清单数量仍为 9。
  - _Boundary: README Rule Definitions_
  - _Requirements: 7.1, 7.2, 7.6_

- [x] 2.2 实现成对双语与一致性判定
  - 在既有静态门禁的文档段实现由英文镜像存在触发的成对判据：`README.en.md` 存在而 `README.md` 缺失时报缺少默认中文文件；成对时校验顶部精确切换文本、1–6 级标题层级序列、围栏代码块语言标记与内容、英文版本 blockquote 的存在/格式与中文版本一致；根 README 同样受双语互链与一致性约束。
  - 版本分工保持：中文 README 与 `package.json` 的版本关系继续由既有版本门禁负责；本规则只报英文版本缺失、格式错误或与中文不一致，不重复上报中文版本违规；保持机器解析表只读中文 `README.md` 的既有函数与路径不变。
  - 可观察完成：当前仓库 `node scripts/check-repo.mjs docs` 退出码 0；临时添加缺互链的英文镜像时输出 `R-1-CM-DOC-10` 条目并指向该英文文件，删除后恢复零条目且退出码 0，无注入残留。
  - _Boundary: Bilingual README Validator_
  - _Depends: 2.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 2.3 实现目标骨架判定与存量兼容分支
  - 对成对插件包与共享库 README 执行目标骨架判定：中文与英文对应标题、必备/可省略二级节及顺序、首个二级标题前的一级标题与定位段、已知限制 / Known limitations 节内指向 `docs/limits/<short>.md` 的相对链接；根 README 不套包骨架。
  - 无 `README.en.md` 的存量包继续按旧四节与 limits 字符串通过，成对后不得回退旧骨架；插件包与共享库使用各自目标骨架，违规归属 `R-1-CM-DOC-5` 并指向实际文件与行号（可定位时）；兼容分支只能由 `README.en.md` 是否存在触发，不得引入按包名、生效日期或包数量维护的豁免列表。
  - 可观察完成：当前仓库 `node scripts/check-repo.mjs docs` 退出码 0（存量无英文包仍通过）；临时为某包添加英文镜像触发目标骨架违规时输出 `R-1-CM-DOC-5` 并指向对应文件，删除后恢复零条目；源码核对选择器只依赖英文镜像存在性。
  - _Boundary: Bilingual README Validator_
  - _Depends: 2.2_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3_

- [x] 2.4 将成对英文与根 README 接入既有文档和坐标检查
  - 包 `README.en.md` 存在时，对其追加与中文包 README 相同的死链、裸路径与 `sh` 代码块首行工作目录检查；根 README 成对时对中英两份执行死链与 `sh` 首行工作目录检查，避免与中文包 README 既有检查重复报同一文件。
  - 坐标检查目标追加每个包的 `README.en.md`（不存在时按既有逻辑跳过）；根 README 不进入坐标判定面；保持既有机器解析入口、版本门禁与报告格式不变。
  - 本任务只调整 `checkDocs()` 的文档引用与坐标调用编排，不改 2.2 的成对/一致性判定和 2.3 的目标骨架分支；2.2、2.3、2.4 共用同一脚本文件，须按顺序执行。
  - 可观察完成：当前仓库 `node scripts/check-repo.mjs docs coordinates` 退出码 0；临时英文文件中的坏链、缺工作目录的 `sh` 块或计划期坐标会按既有条款指向英文文件，还原后零条目。
  - _Boundary: Document Check Face Extension_
  - _Depends: 2.2, 2.3_
  - _Requirements: 2.7, 2.8, 2.9_

- [x] 2.5 允许 README.en.md 进入仓库根与包 files 白名单
  - 在既有静态门禁的 `root` 段根文件白名单加入 `README.en.md`，在 `package-json` 段包 `files` 允许集加入 `README.en.md`；只追加这一项，不改其他允许文件/目录/条目、既有错误消息、机器解析函数或 `check:all` 步骤。
  - 不改任何包实际 `package.json` 或 `files` 条目，不校验 README 内容或双语成对；根/包内容合规仍由 2.2、2.3 的 `R-1-CM-DOC-*` 判定负责。
  - 可观察完成：当前仓库 `node scripts/check-repo.mjs root package-json` 退出码 0；临时在仓库根创建 `README.en.md` 时 `root` 段不报 `R-1-CM-RT-11`；临时在单个包 `package.json` 的 `files` 加入 `README.en.md` 时 `package-json` 段不报 `R-1-CM-RT-10`；删除/恢复后零条目且无残留。
  - _Boundary: README File Whitelist Extension_
  - _Depends: 2.1_
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 3. 集成验证：负例注入与条款复验回填
- [x] 3.1 双语成对与一致性负例复验
  - 临时注入并当场还原：缺默认中文文件、缺或错切换行、标题层级不一致、代码块不一致、英文版本缺失/格式错误或与中文不一致、中文版本错值（确认仍由既有 `R-2-CM-DEP-2` 报）与根 README 成对时的结构一致性。
  - 将本组每条注入内容、命中消息、退出码与还原后零命中结果写入 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 的双语一致性节；命中输出须符合既有 `<文件>[:<行>]: <条款编号>: <消息>` 形态且退出码为 1，还原后 `docs` 零条目且退出码为 0。
  - 可观察完成：每个情形复现预期条款与文件路径；`node scripts/check-repo.mjs docs` 还原后退出码 0；`.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 含本组记录，工作区无临时 `README.en.md` 或注入改动残留。
  - _Boundary: Integration Verification（只临时注入 README 并还原，不改实现文件；证据落盘到 .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md）_
  - _Depends: 2.2_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 7.3_

- [x] 3.2 目标骨架与存量兼容负例复验
  - 临时注入并还原：插件与共享库各自骨架的定位段缺失/必备节缺失/额外二级节/乱序/英文标题映射错误/已知限制节缺 limits 链接；根 README 自定义二级节不误报；现有旧四节包成对且中英仍用旧骨架时命中 `R-1-CM-DOC-5`；无英文镜像单语包临时删 `## 安装` 或 limits 链接时仍按既有 `R-1-CM-DOC-5` 报错；无英文存量兼容通过。
  - 核对 5.3：仅给单个包临时加英文镜像时只有该包进入成对分支、其他无英文包仍走存量分支，并核对实现没有按包名、生效日期或包数量维护的静态豁免列表。
  - 将本组每条注入的注入内容、命中消息、退出码与还原后零命中结果写入 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 的骨架与存量兼容节；命中须符合既有输出形态且退出码 1，还原后 `node scripts/check-repo.mjs docs` 零条目且退出码 0。
  - 可观察完成：每个情形复现预期条款与文件路径；证据文件含本组记录，工作区无临时 `README.en.md` 或注入改动残留。
  - _Boundary: Integration Verification（只临时注入 README 并还原，不改实现文件；证据落盘到 .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md）_
  - _Depends: 2.3_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3_

- [x] 3.3 文档引用、坐标与机器解析表单源复验
  - 临时在成对根/包英文 README 注入坏链、缺工作目录的 `sh` 块、计划期坐标并还原；临时在英文镜像写错误包清单行/导出使用方行，比对 `node scripts/check-repo.mjs packages` 与 `node scripts/check-repo.mjs shared` 与基线一致后还原；再临时破坏中文源表确认既有 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 仍报错并还原。
  - 将每条注入的注入内容、命中消息、退出码与还原后零命中结果写入 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 的文档坐标与解析源节。
  - 可观察完成：`R-1-CM-DOC-8` / `R-1-CM-DOC-2` 在英文文件路径命中；`packages`/`shared` 结果不因英文表变化而变且中文源违规仍报；还原后 `node scripts/check-repo.mjs docs coordinates packages shared` 零条目且退出码 0，无残留。
  - _Boundary: Integration Verification（只临时注入 README 并还原，不改实现文件；证据落盘到 .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md）_
  - _Depends: 2.2, 2.4_
  - _Requirements: 2.7, 2.8, 2.9, 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 3.4 文件白名单注入复验
  - 临时在仓库根创建 `README.en.md` 后删除，确认 `node scripts/check-repo.mjs root` 不报 `R-1-CM-RT-11`；临时在根注入未允许文件或一级目录后删除，确认仍按现行消息命中；临时在单个包 `package.json` 的 `files` 加入 `README.en.md` 后还原，确认 `node scripts/check-repo.mjs package-json` 不报 `R-1-CM-RT-10`；再注入未允许条目后还原，确认仍按现行消息命中。
  - 将每条注入的注入内容、命中消息、退出码与还原后零命中结果写入 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 的文件白名单节。
  - 可观察完成：各情形命中消息、退出码与还原结果记录齐全；实际 `package.json` 与根文件已还原；还原后 `node scripts/check-repo.mjs root package-json` 零条目且退出码 0。
  - _Boundary: Integration Verification（只临时修改根文件/包清单并还原，不改实现文件；证据落盘到 .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md）_
  - _Depends: 2.5_
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 3.5 回填条款负例复验并核对规则面范围
  - 仅在 3.1–3.4 完成后读取 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`，将 `R-1-CM-DOC-5`、`R-1-CM-DOC-10`、`R-1-CM-DOC-2`、`R-1-CM-DOC-8`、`R-1-CM-RT-10`、`R-1-CM-RT-11` 的 `**负例复验**` 行就地替换为 `已复核——<日期>：<消息段>`（每条只保留一行，不追加同名前缀行）；不重跑注入，不改 2.1 已定稿的条款语义、索引与门禁登记，发现不一致时回到对应任务修正。
  - 核对改动仅限规则与门禁文件：README/工程基线条款与索引、门禁登记、静态门禁脚本；不改任何 README、`packages/**`（含实际 `package.json` / `files`）、`docs/limits/**`、`docs/plans/**` 或维护者内部文档。把规则面改动路径清单写入 `.kiro/specs/20261216-readme-bilingual-rules/task-back/scope-check.md`。
  - 在该 `scope-check.md` 单列 `5.4` 的下游迁移触发项：当 `20261216-readme-bilingual-refactor` 完成迁移后，复核根 README 与 9 个包 README 均成对、采用目标骨架且不命中单语兼容分支；根 README 的 `sh` 代码块首行工作目录符合 `R-1-CM-DOC-8`；根目录出现 `README.en.md` 与包 `files` 出现 `README.en.md` 时 `R-1-CM-RT-11` / `R-1-CM-RT-10` 不报错；注明本 spec 不执行该迁移、不宣称 5.4，由下游 spec 验收。
  - 可观察完成：六条相关条款的负例复验状态均为 `已复核`，记录消息与 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 实测输出一致；`node scripts/check-standards.mjs` 与 `node scripts/check-repo.mjs docs coordinates root package-json packages shared` 退出码 0；`.kiro/specs/20261216-readme-bilingual-rules/task-back/scope-check.md` 存在且包含规则面改动路径清单与 `5.4` 触发项说明；工作区无注入残留。
  - _Boundary: README Rule Definitions_
  - _Depends: 3.1, 3.2, 3.3, 3.4_
  - _Requirements: 5.4, 7.4, 7.6, 8.5_

- [x] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 跑一次全量套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 本规则面 spec 的全量套件命令为 `pnpm check:all`，通过判据为 9/9 通过，且门禁步骤数仍为 9
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项；`5.4` 在覆盖矩阵中单列为「下游迁移触发项」并附触发条件（含根 README `sh` 首行工作目录符合 `R-1-CM-DOC-8`、根/包 `README.en.md` 白名单不报错）与 `.kiro/specs/20261216-readme-bilingual-rules/task-back/scope-check.md` 依据，不按本 spec 的普通未满足需求阻断 GO
  - 负例复验与条款回填复用 3.1–3.5 的 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`，不重新执行注入矩阵
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`.kiro/specs/20261216-readme-bilingual-rules/task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：`.kiro/specs/20261216-readme-bilingual-rules/task-back/validate-full.md` 产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 4.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：`.kiro/specs/20261216-readme-bilingual-rules/task-back/validate-full.md` 的路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 验证证据：`.kiro/specs/20261216-readme-bilingual-rules/task-back/validate-full.md` ｜ `RC=0` ｜ 失败清单=无 ｜ 末行 `退出码：0`
- 完成断言：`.kiro/specs/20261216-readme-bilingual-rules/task-back/complete-assertion.md`（`FEATURE_GO` / `VERIFIED`）
- 复核记录：`.kiro/specs/20261216-readme-bilingual-rules/task-back/evidence-recheck.md`
