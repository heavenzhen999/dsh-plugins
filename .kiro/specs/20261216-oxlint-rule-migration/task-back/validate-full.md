RC=0 | 失败清单：无

# 特性级验证：20261216-oxlint-rule-migration（任务 7.1）

- TASK: 7.1
- 日期: 2026-12-17
- 结论: **GO**
- 全量门禁: `pnpm check:all` 9/9 通过，`RC=0`（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 均为 `ok`）
- 原始输出证据: `task-back/validate-full.log`（1144 行；仅本次全量运行一次）
- 未满足项: 无

## 一、全量门禁（仅执行一次）

命令：`pnpm check:all > .kiro/specs/20261216-oxlint-rule-migration/task-back/validate-full.log 2>&1; echo RC=$?`

- 退出码: `RC=0`
- 9 项结果（取自同一份落盘日志尾部）：`ok lint`、`ok fmt:check`、`ok check:repo`、`ok check:standards`、`ok check:gate`、`ok check:git`、`ok typecheck`、`ok test`、`ok build`；收尾 `check:all 通过（9 项）`
- 失败清单：无

## 二、需求覆盖矩阵（24 条）

“实现位”指代码/配置/文档落点；“测试/验证位”指已落盘的负例探针、元断言或本次门禁证据（本仓以临时探针复验脚本规则，不向 `packages/**` 写入永久测试）。

| 需求 ID | 实现位 | 测试 / 验证位 | 状态 |
|---|---|---|---|
| 1.1 | 21 条完整迁移规则：`scripts/oxlint-plugin-dsh/R-1-CM-TYPE-{4,5,6,7}.mjs`、`R-1-HS-ROUTE-{2,4,5,7}.mjs`、`R-1-CL-VIEW-{3,4}.mjs`、`R-1-CM-TEST-{4,5,6}.mjs`、`R-1-CM-DOC-{3,4,7}.mjs`、`R-1-CL-SLOT-{1,3}.mjs`、`R-1-HS-CFG-{1,2,3}.mjs`；`scripts/oxlint-plugin-dsh/index.mjs` 注册；`.oxlintrc.json` 启用 | `task-back/impl-6.2.md`（41 个用例全部以 `dsh(R-1-…)` 命中，66 PASS / 0 FAIL）；`task-back/validate-full.log`（lint 段） | 满足 |
| 1.2 | 46 个规则文件保留原判定口径；共享助手 `scripts/lib/oxlint-plugin-helpers.mjs`、`scripts/lib/oxlint-plugin-text-helpers.mjs`，并复用 `src-scan` / `view-scan` / `cfg-ast` / `plan-coordinate` | `task-back/impl-6.1.md`（拆分前基线逐条比对一致）；`task-back/impl-6.2.md`（合规仓零命中，`pnpm lint` RC=0）；`task-back/validate-full.log` | 满足 |
| 1.3 | 各规则文件 `meta.messages` 保留原条款编号；`scripts/check-standards.mjs` S5 核对条款编号 | `task-back/impl-6.2.md`（命中含原 `dsh(R-1-…)` 与条款编号）；`task-back/impl-6.3.md`（46 规则 83 条消息核对）；`task-back/validate-full.log`（check:standards） | 满足 |
| 1.4 | `scripts/check-repo.mjs` 移除已迁检查（22 段保留）；`.oxlintrc.json` 启用规则；入口注册 | `task-back/validate-full.log`（lint + check:repo 段 22 段通过）；`task-back/impl-6.2.md`（无重复报出断言） | 满足 |
| 2.1 | 规则半边 `R-1-CM-TEST-2.mjs`；剩余半边 `scripts/check-repo.mjs` 的 `tests` 段（`*.test.*` 命名、`__tests__/` 目录） | `task-back/impl-6.2.md`（两面分别命中、单面输入无双载体重复）；`task-back/validate-full.log` | 满足 |
| 2.2 | 规则半边 `R-1-CM-DOC-6.mjs`；剩余半边 `scripts/check-repo.mjs` 的 `docs` 段（路径存在性、包内裸文件名唯一性） | `task-back/impl-6.2.md`（四类规则形态与两类剩余半边分别命中）；`task-back/validate-full.log` | 满足 |
| 2.3 | 规则半边 `R-1-CL-SLOT-7.mjs`；剩余半边 `scripts/check-repo.mjs` 的 `slots` 段（`src/client/**` 下 `styles/` 目录） | `task-back/impl-6.2.md`（两面分别命中、零重复）；`task-back/validate-full.log` | 满足 |
| 2.4 | 规则半边 `R-1-CL-I18N-4.mjs`；剩余半边 `scripts/check-repo.mjs` 的 `styles` 段（非 `.module.css` 的 `.css`、`styles/` 目录） | `task-back/impl-6.2.md`（形态一/二/三分别命中、零重复）；`task-back/validate-full.log` | 满足 |
| 2.5 | 4 条部分迁移条款的判定面在规则文件与 `scripts/check-repo.mjs` 中互斥定义 | `task-back/impl-6.2.md`（`PASS no-dup *` 与单面探针）；`task-back/validate-full.log` | 满足 |
| 3.1 | 46 个 `scripts/oxlint-plugin-dsh/R-*.mjs`；`index.mjs` 仅导入注册并导出 `rules` | `task-back/impl-6.3.md`（46 文件 / 46 导出 / 46 配置 / 46 登记等集）；`task-back/validate-full.log`（check:standards）；本次独立复核 | 满足 |
| 3.2 | 规则文件、`index.mjs`、`.oxlintrc.json`、`docs/standards/1-common-规则集承载.md` 四元集合 | `task-back/impl-6.3.md`、`task-back/review-6.3.md`；本次独立脚本复核：files=46、imports=46、exported=46、config=46、registry=46，四向等集均 true；`task-back/validate-full.log` | 满足 |
| 3.3 | `scripts/oxlint-plugin-dsh/R-1-CM-NAME-7.mjs`（下划线前缀 + 标识符大小写两面合于同一文件） | `task-back/impl-6.1.md`（两面各自命中并与拆分前基线一致）；`task-back/impl-6.2.md` | 满足 |
| 3.4 | `scripts/check-repo.mjs` 的 `scripts` 段放行 `scripts/oxlint-plugin-dsh/R-*.mjs`；`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-13` 正文与判定方式 | `task-back/impl-6.3.md`（`rt13_exception_doc` / `rt13_exception_code`）；`task-back/validate-full.log` | 满足 |
| 3.5 | `.oxlintrc.json` 与 `docs/standards/1-common-规则集承载.md` 只保留 `dsh/<条款编号>`，无旧规则名生效项 | `task-back/impl-6.3.md`、`task-back/review-6.3.md`（旧规则名命中 0）；本次独立 grep 命中 0；`task-back/validate-full.log` | 满足 |
| 4.1 | 各规则文件的 `meta.messages` 句末全角 `（R-…）` 条款编号括注；`scripts/check-standards.mjs` S5 | `task-back/impl-6.3.md`（83 条消息全部带括注且编号集合相等）；`task-back/validate-full.log`（check:standards） | 满足 |
| 4.2 | `.oxlintrc.json` 以 `dsh/<条款编号>` 启用全部 46 条本地规则，级别均为 `error` | `task-back/impl-6.3.md`；本次独立复核 config=46、非 error=0；`task-back/validate-full.log` | 满足 |
| 4.3 | `docs/standards/1-common-规则集承载.md` 本地规则登记表 46 行，逐行 `dsh/<条款>` → `<条款>` | `task-back/impl-6.3.md`、`task-back/review-6.3.md`；本次独立复核 registry=46 且与配置/文件/入口等集；`task-back/validate-full.log` | 满足 |
| 4.4 | `scripts/check-standards.mjs` 按规则文件读取消息；S5/S6 集合差集与状态/级别核对；可控负例非零退出 | `task-back/impl-5.md`（规则文件缺失、孤立文件、缺括注、编号不在集合、登记/配置缺项、零规则/零消息等负例均 RC=1）；`task-back/impl-6.3.md`；`task-back/validate-full.log` | 满足 |
| 4.5 | `docs/门禁规范.md` 归属表；受影响 11 个条款文件的判定方式同步实际载体与剩余半边 | `task-back/impl-6.3.md`（19 行归属表覆盖 46 条规则与 4 条剩余半边；46 条条款判定方式核对）；`task-back/validate-full.log` | 满足 |
| 4.6 | `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-13` 条款正文与判定方式写明规则文件命名例外；`scripts/check-repo.mjs` 同步例外 | `task-back/impl-6.3.md`（`rt13_exception_doc` + `rt13_exception_code`）；`task-back/validate-full.log` | 满足 |
| 5.1 | 全量门禁入口 `package.json` 的 `check:all`（9 项）与各门禁脚本 | `task-back/validate-full.log`（9 项 ok，RC=0）；本文件首行与末行 | 满足 |
| 5.2 | 46 条规则文件 + `scripts/check-repo.mjs` 的 4 条剩余半边 | `task-back/impl-6.1.md`（既有 21 条，22 用例全命中）；`task-back/impl-6.2.md`（21 条完整迁移 + 4 条部分迁移所有判定面命中）；`task-back/validate-full.log` | 满足 |
| 5.3 | 判定面互斥、规则与剩余半边不重复；元断言 S5/S6 防漏判/空判 | `task-back/impl-6.1.md`、`task-back/impl-6.2.md`、`task-back/impl-6.3.md`、`task-back/impl-5.md`、`task-back/review-6.3.md`；`task-back/validate-full.log` | 满足 |
| 5.4 | 变更范围仅规则面与 spec 记录；未改 `packages/**`、包版本、依赖锁、README、`docs/limits/**`、`docs/plans/**` 或发布面 | `task-back/impl-6.3.md`、`task-back/review-6.3.md`；本次独立复核 `48fb65b0^..HEAD` 共 93 文件，越界路径 0；`task-back/validate-full.log` | 满足 |

## 三、跨任务一致性核对

- **46 条规则集合**：规则文件 46、入口导出键 46、`.oxlintrc.json` 本地启用项 46 且全为 `error`、登记表本地行 46，四向等集（本次独立脚本复核 `filesEqImports/filesEqExported/filesEqConfig/filesEqRegistry = true`）；与 `task-back/impl-6.3.md` 及 `validate-full.log` 的 `check:standards`（55 条总登记 = 内置 7 + 第三方 2 + 本地 46）一致。
- **规则条数口径**：需求 4.2 的 46 条本地规则与 `check:standards` 输出的 55 条规则登记 / 55 条启用分属「本地子集」与「内置 + 第三方 + 本地全集」，文档与脚本口径一致，无矛盾。
- **4 条部分迁移条款**：`R-1-CM-TEST-2` / `R-1-CM-DOC-6` / `R-1-CL-SLOT-7` / `R-1-CL-I18N-4` 在规则文件注释、`check-repo.mjs` 对应段、`docs/门禁规范.md` 归属表与条款文件判定方式三处均为同一分面，且单面输入无双载体重复报出（`impl-6.2.md`）。
- **消息与登记契约**：46 条规则共 83 条消息均以全角 `（R-…）` 收尾且编号集合相等（`impl-6.3.md`）；`check-standards` 的实际核对逻辑与条款文档「判定方式」描述一致。
- **RT-13 命名例外**：条款正文、条款判定方式（`docs/standards/1-common-工程基线.md:132`）与 `scripts/check-repo.mjs` 的 `scripts` 段三处表述一致，仅放行 `scripts/oxlint-plugin-dsh/R-*.mjs`。
- **检查段数量**：`scripts/check-repo.mjs` 的 `SEGMENTS` 为 22 段（`check:repo` 输出「扫描 22 段 / 9 包」），与设计、条款文档、任务证据一致。
- **来源注释同步**：`scripts/lib/view-scan.mjs`、`scripts/lib/plan-coordinate.mjs` 相对基线 `48fb65b0^` 仅注释路径同步，无判定逻辑改动。
- **范围口径**：`48fb65b0^..HEAD` 的 93 个文件全部位于 `scripts/**`、`docs/standards/**`、`docs/门禁规范.md`、`.oxlintrc.json` 与本次 spec 路径，业务包/版本/发布面零改动。

## 四、设计端到端对齐核对

| design.md 组件 | 设计职责 | 代码/文档落点 | 对齐结论 |
|---|---|---|---|
| PluginEntry | 薄入口导入并注册 46 条规则，导出 `rules` | `scripts/oxlint-plugin-dsh/index.mjs`（导入 46、导出 46） | 一致 |
| RuleModules | 一条款一文件，文件名/规则名/条款编号一致，消息带括注 | `scripts/oxlint-plugin-dsh/R-*.mjs` 共 46 个；`R-1-CM-NAME-7.mjs` 合并两面 | 一致 |
| RuleHelpers | 无 IO 共享路径/AST/文本助手 | `scripts/lib/oxlint-plugin-helpers.mjs`、`scripts/lib/oxlint-plugin-text-helpers.mjs`；复用 `src-scan` / `view-scan` / `cfg-ast` / `plan-coordinate` | 一致 |
| CheckRepo | 保留 22 段与 4 条部分迁移条款剩余半边，移除已迁检查，纳入 RT-13 例外 | `scripts/check-repo.mjs`（`SEGMENTS` 22 段；`tests`/`docs`/`slots`/`styles` 剩余半边代码在位；`scripts` 段例外） | 一致 |
| CheckStandards | 按规则文件读取消息；S5/S6 核对 46 条集合、登记与启用面 | `scripts/check-standards.mjs`（`sourceOf` 按规则文件定位，缺失报错与非零退出语义保留；集合差集断言） | 一致 |
| RuleMetadata | 配置、登记表、归属表与条款判定方式描述同一套规则与载体 | `.oxlintrc.json`、`docs/standards/1-common-规则集承载.md`、`docs/门禁规范.md`、受影响条款文件（含 `R-1-CM-RT-13` 例外与 4 条部分迁移剩余半边） | 一致 |

- design.md「File Structure Plan」所列文件全部存在；「Modified Files」列出的受控改动均在 `48fb65b0^..HEAD` 或当前未跟踪 spec 文件范围内。
- design.md「System Flows」的单文件规则半边 vs 脚本剩余半边边界，与 `impl-6.2.md` 的双载体分区验证结果一致。
- design.md「Testing Strategy」的规则负例探针、既有规则回归、元数据与门禁验证三类验证均已由 `impl-6.1` / `impl-6.2` / `impl-6.3` / `impl-5` 证据与本次 `validate-full.log` 覆盖。

## 五、未满足项

无。

0
