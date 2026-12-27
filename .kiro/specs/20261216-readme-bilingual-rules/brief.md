# Brief: 20261216-readme-bilingual-rules

> 定位：规则面 spec。只修订 README 骨架、中英双语一致性与相关文档判据的条款及 `scripts/check-repo.mjs` 实现；不改任何包 README 正文、locale 文件、业务源码或 `docs/` 维护者文档。
> 上游：本次对话已确认的 README 方向（方案 A：用户优先、双层文档、中文默认、中英双语）与现行三层规范体系。
> 下游：功能/文档面 spec `20261216-readme-bilingual-refactor`，承接根 README 与 9 个包 README 的重写、英文版补齐、内部细节下沉到 `docs/`。

## Problem

仓库的 README 要从当前「维护者优先的单语实现说明」改成「用户优先的双层文档」：`README.md` 是默认中文，`README.en.md` 是英文镜像；路由、CSS 选择器、内部契约等细节从 README 下沉到 `docs/` 下的维护者文档。

现行规则和门禁只认 `README.md`，README 骨架也只覆盖旧的四个必备节，没有中英双语约定。规则改动按仓库约束必须先独立立项，且不能与随后的文档迁移共用同一个 spec 或同一次提交。若规则不先落地，功能面 spec 新增的 `README.en.md` 不会被检查，新的用户优先骨架也会被旧判据误拦；若把规则与迁移混做，则违反规则面独立立项与一次提交只装规则修改的约定。

## Current State

- 条款 `R-1-CM-DOC-5`（`docs/standards/1-common-注释与文档.md`）只要求每个包的 `README.md` 有 `## 安装`、`## 开发`、`## 功能`、`## 其他` 四个节并链接 `docs/limits/<pkg>.md`。`scripts/check-repo.mjs` 的 `README_SECTIONS` 与 `checkDocs()` 只检查 `README.md`，且只判必备节是否存在，不判节顺序。
- 目前没有任何 `README.en.md`，也没有双语一致性判据。`R-1-CM-DOC-8` 的死链、包 README 裸路径、`sh` 代码块首行工作目录检查，以及 `R-1-CM-DOC-2` 的计划期坐标检查，判定面也只覆盖 `README.md`。
- 机器解析表绑在中文 `README.md` 上：`R-2-CM-PKG-4` 从根 `README.md` 解析包清单表，`R-2-CM-SHARE-4` 从 `packages/dsh-plugin-shared/README.md` 解析导出使用方表；两条判据依赖这些表的行形态。英文版若另起被解析的表，就会产生第二真源。
- 仓库现有 1 份根 README、8 个插件包 README 与 1 个共享库 `dsh-plugin-shared` README，均为单语中文写法；根 README 没有包骨架约束，共享库也不是普通插件。
- 八包已有 `locale/zh.json` / `locale/en.json` 双语展示元数据（由 `20261215-plugin-display-meta` 落地），README 的双语化尚未开始。
- 历史计划中的「单 README、不做双语」是私有裁剪期的口径，本次方向已取代它；`docs/plans/**` 属冻结历史，不原地改写。
- 当前 `pnpm check:all` 为 9/9 绿；`docs/门禁规范.md` 与 `docs/standards/README.md` 已存在，新增或改写条款须同步登记与归属。

## Desired Outcome

- 双语文件约定落为规则：`README.md` 是默认中文与唯一机器解析真源，`README.en.md` 是英文镜像；两份文件顶部互链，中文写 `简体中文 | [English](README.en.md)`，英文写 `[简体中文](README.md) | English`。根 README、8 个插件包与共享库都按这一约定成对。
- 插件包 README 的目标骨架为：标题与定位 → `## 安装` → `## 功能` → `## 配置` → `## 已知限制`（链接 `docs/limits/<pkg>.md`）→ `## 开发` → `## 其他`；没有内容的节可省略。共享库 `dsh-plugin-shared` 单独定骨架，保留消费方式、设计约束等节，同样双语。根 README 只受双语约定约束，不套插件包骨架。
- 双语成对文件启用同一组机械一致性检查：标题层级序列与顺序一致、命令与代码块一致、版本 blockquote 一致、limits 链接一致；两边都通过死链、包 README 裸路径、`sh` 代码块首行工作目录与既有文档引用检查。
- 机器解析表只有一个真源：根包清单表与共享导出使用方表继续只从中文 `README.md` 读取，英文镜像只作展示，不另设被门禁解析的副本，也不新增解析路径。
- 条款正文、判定方式、`scripts/check-repo.mjs` 判据与 `docs/门禁规范.md` / `docs/standards/README.md` 索引同批一致；规则落地后当前仓库仍通过 `pnpm check:all`（9/9），并明确存量单语 README 的迁移承接方式，不留下长期并存的旧/新两套目标 README 规则。

## Approach

采用「条件式双语判据 + 目标骨架」：

1. 在 `docs/standards/1-common-注释与文档.md` 修订 README 骨架条款并补充双语文件约定；如涉及判据归属或条款编号变化，按 `docs/规范维护.md` 同步 `docs/standards/README.md` 与 `docs/门禁规范.md`。
2. 在 `scripts/check-repo.mjs` 的 `docs` 段增加双语成对检查，触发条件是 `README.en.md` 存在；成对后校验互链、标题层级与顺序、代码块、版本 blockquote、limits 链接，并对两份文件都跑既有文档引用检查（死链、裸路径、`sh` 工作目录、计划期坐标）。根 README 与共享库纳入同一成对检查，共享库另用独立骨架。
3. 目标插件骨架在双语成对文件上启用；尚未双语的存量 README 继续按旧骨架校验，作为功能面 spec 迁移前的过渡承接。功能面 spec 必须补齐根 README 与 9 个英文版并迁到目标骨架；迁移完成后仓库内不再有单语存量 README。旧路径只服务存量迁移，不得被描述为长期目标形态。
4. 机器解析不迁移：`R-2-CM-PKG-4` 与 `R-2-CM-SHARE-4` 仍只解析中文 `README.md`，在条款里写明英文镜像不是解析源，避免出现双份被解析的表。
5. 通过临时注入违规 → `node scripts/check-repo.mjs` 命中预期消息 → 还原 → 零命中的方式补齐负例复验，保持 `pnpm check:all` 9/9 绿。

## Scope

- **In**：
  - `docs/standards/1-common-注释与文档.md` 的 README 骨架与双语约定条款修订及负例复验。
  - 可能涉及的既有条款同步（`R-1-CM-DOC-2` / `R-1-CM-DOC-8` 的判定面扩到英文镜像；`R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 明确唯一解析源为中文 README）。
  - `scripts/check-repo.mjs` 的 `docs` 段实现与相关解析说明。
  - `docs/门禁规范.md`、`docs/standards/README.md` 的条款归属/索引同步；必要时更新 `AGENTS.md` 的规则面说明。
  - 负例注入复验与 `pnpm check:all` 9/9 的证据。
- **Out**：
  - 重写任何现有 README 正文、补写 `README.en.md`、把内部实现与契约细节下沉到 `docs/` 下。
  - 改动 `packages/**` 的源码、`package.json`、`files` / `exports`、locale 文件或版本号。
  - 迁移机器解析表的落点；新增 `docs/internals/` 目录及其内容。
  - 修改 `docs/limits/**` 正文、`docs/plans/**` 冻结历史、设计稿或宿主代码。
  - 新增 `check:all` 步骤、变更审批/发布流程或推送远端。

## Boundary Candidates

- README 单文件骨架条款：`R-1-CM-DOC-5` 的必备节、顺序、`limits` 链接、无内容节省略规则。
- 共享库 `dsh-plugin-shared` 与根 README 的骨架边界：共享库保留「消费方式」「设计约束」等库属性，根 README 只判双语约定与包清单表。
- 双语文件约定与成对判据：文件名、顶部互链、标题层级序列、代码块、版本 blockquote、limits 链接、既有文档引用检查的覆盖。
- 机器解析表真源边界：根包清单表与共享导出使用方表只解析中文 `README.md`；英文镜像不参与解析。
- 存量迁移承接边界：双语文档才启用目标骨架；单语存量继续旧骨架，待功能面 spec 一次性迁移，避免长期两套目标规则。
- 条款登记与门禁归属边界：改 `R-1-CM-DOC-*` 还是新增条款编号、`docs/门禁规范.md` 归属行、`docs/standards/README.md` 索引区间。
- 非条款但必须同步的说明：`AGENTS.md` 中规则面单独立项的表述是否需要细化文档迁移边界。

## Out of Boundary

- 面向用户的 README 文案、截图、徽章、英文翻译与文档结构重排。
- 把 `R-1-CM-DOC-8` / `R-1-CM-DOC-2` 扩到 `docs/**` 其他文件或改动其既有判据范围。
- 将根 README 包清单表或共享导出使用方表迁到独立数据文件/内部文档；那是会改变解析路径的另一次规则改动。
- 强制所有存量包在规则落地时立即拥有 `README.en.md` 的存量内容改动；由功能面 spec 承接。
- UI 设计、宿主交互、运行时行为、插件版本与发布收口。
- 修改冻结的计划文档或既有 spec 产物。

## Upstream / Downstream

- **Upstream**：现行 `docs/standards/**` 条款与索引；`docs/门禁规范.md`；`docs/规范维护.md`；`scripts/check-repo.mjs` 与 `scripts/check-standards.mjs`；`AGENTS.md` 的规则面/规格门约束；`20261215-plugin-display-meta` 已落地的双语 locale 元数据。
- **Downstream**：功能/文档面 spec `20261216-readme-bilingual-refactor` 必须在本 spec 合并后执行，承接根 README 与 8 个插件包及共享库的 README 重写、重排、英文版补齐与内部文档下沉，并验收所有包成对且符合目标骨架。

## Existing Spec Touchpoints

- **Extends**：无；不修改既有 spec 的规格产物。本 spec 修订的是现行条款与判据，不是扩展某个已收口 spec 的功能边界。
- **Adjacent**：
  - `20261215-locale-meta-gates`：规则面先前例，采用条件判据保持门禁绿，再由功能面 spec 补齐包级文件；本 spec 沿用同一分离方式。
  - `20261215-plugin-display-meta`：八包已有双语展示元数据；英文文件名、术语与标题口径需与它保持一致。
  - `20261129-standards-enforcement`：三层规范体系与门禁的既有实现；本 spec 只改 README 相关条款与判据，不重开该 spec。

## Constraints

- 规则面只能独立成立：本 spec 与后续功能/文档面 spec 分开立项、分开提交；一次提交只装规则修改，不夹带 README 正文或 `packages/**` 改动。
- 规格产物只由 `/kiro-spec-*` 生成；`spec.json` 的 `phase`、`approvals` 与产物必须自洽；未获批准不得提前写下游产物。
- 条款修订按 `docs/规范维护.md` 执行：条款编号不回收，新增/作废/改写须同步索引与门禁归属；条款正文、判定方式与实际判据必须对应。
- 负例复验必须真实执行临时注入、命中、还原、复核并记录消息，不得只写未执行条款。
- 规则落地时 `pnpm check:all` 保持 9/9；验收命令输出 ≤40 行并带退出码。不得以全仓变红或长期保留旧/新双目标规则换规则先行。
- 机器解析表只有中文 `README.md` 一个真源；不得让英文镜像进入 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的解析面。
- 本 spec 不改变任何屏级界面结构或视觉设计，预计 `ui_design.required = false`（理由在 requirements 阶段写入）。
- 不改 `docs/plans/**` 冻结历史，不推远端（非部署不推），PR 合并方式遵循仓库约定。
- 后续功能面 spec 的迁移验收必须覆盖：根 README 与 9 个包全部有中文 `README.md` 与英文 `README.en.md`，且旧单语骨架路径最终不再被任何包使用。
