# 特性级校验 — 20261215-plugin-display-meta

- Date: 2026-12-16（首轮 2026-12-15；宿主复核后重判）
- 代码状态：`6132fa56`（最后一次产品代码改动；其后提交仅涉及本 spec 规格/证据文档）
- 全量证据：`task-back/verify-full.md`（`/tmp/verify-full-display-meta.log`，RC=0，9/9 通过；仅执行一次）
- 说明：本文件按 kiro-validate-impl 的 Validation Report 格式记录；需求 4.1–4.3 的宿主回落结论引用并承接 `task-back/measure-meta.md`。

## Validation Report
- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS (`pnpm check:all` RC=0，9/9 项通过；`test` 步骤八包 `tests/locale-meta.spec.ts` 各 4 tests 共 32 tests 全绿；`lint`、`fmt:check` 经 `6132fa56` 整改后通过)
  - TBD/TODO grep: CLEAN（八包 `locale/**`、`tests/locale-meta.spec.ts`、`package.json` 零匹配）
  - Secrets grep: CLEAN（八包 `locale/**`、`tests/locale-meta.spec.ts` 零匹配）
  - Smoke boot: PASS（`~/.dsh-plugins-workspace/profiles/web/package.json` 的八个 `@heavenzhen999/*` 已指向当前 worktree `auto-93024531`，3081 运行中；用户 2026-12-16 人工逐页复核确认八包中英文标题与描述与 `design.md` Data Models 一致，元数据标题节点按 `h3.iS88WW_detailTitle` 读取，详见 `task-back/measure-meta.md` §3.3；`build` 步骤通过）
- INTEGRATION:
  - Cross-task contracts: PASS（八包 locale 值与 design.md Data Models 表逐字一致：设计表 16 行/单元格与 zh/en 文件 16/16 匹配；八包 `exports["./locale/*.json"] === "./locale/*.json"` 且位于 `./src/*` 后、`./package.json` 前；八包 `files` 含 `"locale"`；八包测试 EXPECTED 值与 locale 数据一致且测试通过；`pack-check.md` 八包发布清单均含两份 locale 文件；`measure-meta.md` §4 文件读数与 design 表一致。说明：design.md Testing Strategy 将详情页标题节点写作 `h1`，而 `measure-meta.md` §3.2 实测宿主元数据标题节点为 `h3.iS88WW_detailTitle`、`h1` 是 README 标题；属宿主 DOM 结构与设计文档的表述差异，已由实测记录纠正，不改变数据与需求契约，复核须按 `measure-meta.md` §3.2/§3.3 的节点口径记录）
  - Shared state consistency: PASS（无共享运行时状态；八包清单仅新增 locale 导出键与 `files` 项，未改版本或其他字段）
  - Boundary audit: PASS（`git diff 924a0bf7..HEAD` 共 41 文件：16 份 `locale/{zh,en}.json`、8 份 `package.json`、8 份 `tests/locale-meta.spec.ts`、本 spec 目录 9 份规格/证据文件，越界 0 文件；`6132fa56` 仅改 7 个测试文件（lint/fmt 整改，属本 feature）；未改 `docs/standards/**`、`scripts/**` 或宿主代码；`docs/todo/20261215-需求12展示名后续方案.md` 为既有未跟踪文档，不属本 spec）
- COVERAGE:
  - Requirements mapped: 18/18 sections covered（见下方覆盖矩阵；3.1–3.3 已由用户人工复核确认）
  - Coverage gaps: 无（5.1 已满足，3.1–3.3 已复核通过）
- DESIGN:
  - Architecture drift: 无架构漂移；design 四组件均有落点（Locale Metadata Assets = 八包 `locale/{zh,en}.json`；Package Manifest Entries = 八包 `package.json`；Package Metadata Specs = 八包 `tests/locale-meta.spec.ts`；Host Metadata Resolution = 外部宿主，仅实测记录）
  - Dependency direction: 无违规（未引入新依赖、未跨包 import、未改宿主与规则面）
  - File Structure Plan vs actual: 一致（新增 16 份 locale JSON、8 份 `tests/locale-meta.spec.ts`，修改 8 份 `package.json`；无额外产品文件）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无 `_Blocked:_` 任务；所有可执行任务已勾选完成。
- REMEDIATION: 无（GO）。需求 3.1–3.3 已由用户 2026-12-16 人工复核确认；其他检查项均已通过。

## 覆盖矩阵（18 条需求 ID）

八包 = `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`（下同）。

| 需求 ID | 实现位 | 测试 / 验证位 | 判定 |
|---|---|---|---|
| 1.1 | 八包 `packages/<pkg>/locale/zh.json`、`locale/en.json`（`meta.title` / `meta.description` 非空字符串，顶层仅 `meta`） | 八包 `packages/<pkg>/tests/locale-meta.spec.ts` 第 1 条非空断言；`check:all` test 步骤通过（八包各 4 tests，共 32 tests） | 满足 |
| 1.2 | 八包 `locale/zh.json` 取值（与 `design.md` Data Models 中文表逐字一致，脚本核对 16/16 单元格匹配） | 八包 `tests/locale-meta.spec.ts` 第 2 条中文精确取值断言（`toEqual` 固定期望值） | 满足 |
| 1.3 | 八包 `locale/en.json` 取值（与 `design.md` Data Models 英文表逐字一致；标题 sentence case，保留 `Figma MCP` / `Open Design MCP`） | 八包 `tests/locale-meta.spec.ts` 第 3 条英文精确取值断言 | 满足 |
| 1.4 | `packages/dsh-open-design-mcp/locale/zh.json`、`locale/en.json` 的 `meta.description` 为能力说明句（实测两者 `description !== title`） | `packages/dsh-open-design-mcp/tests/locale-meta.spec.ts` 第 2、3 条精确值断言（自然覆盖描述≠标题）；脚本核对 `titleEqDescZh=false`、`titleEqDescEn=false` | 满足 |
| 2.1 | 八包 `package.json` 的 `exports["./locale/*.json"] === "./locale/*.json"`（位于 `./src/*` 后、`./package.json` 前；脚本核对 8/8 true） | 八包 `tests/locale-meta.spec.ts` 第 4 条清单断言；`task-back/pack-check.md` §2 | 满足 |
| 2.2 | 八包 `package.json` 的 `files` 含 `"locale"`（脚本核对 8/8 true） | 八包 `tests/locale-meta.spec.ts` 第 4 条清单断言；`task-back/pack-check.md` §2 | 满足 |
| 2.3 | 八包 `package.json` 清单声明（由前驱 spec `20261215-locale-meta-gates` 放行口径校验，本 spec 未改规则面） | `task-back/pack-check.md` §2：`node scripts/check-repo.mjs package-json` RC=0，无 `R-1-CM-RT-2` / `R-1-CM-RT-10` 违规；`check:all` 的 `check:repo` ok | 满足 |
| 2.4 | 八包 `package.json` 的 `files` 含 `"locale"` 且两份 locale 文件随包发布 | `task-back/pack-check.md` §1：八包 `npm pack --dry-run --json --ignore-scripts` RC=0，均含 `locale/zh.json` 与 `locale/en.json`（8/8 PASS；`6132fa56` 未改 `files`/locale 文件，结论仍有效） | 满足 |
| 3.1 | 八包 `locale/zh.json` 的 `meta.title`（数据面已就绪） | 包级断言覆盖数据值；3081 已加载当前 worktree 产物，用户 2026-12-16 人工复核确认八包中文详情页元数据标题与 `design.md` 一致（标题节点 `h3.iS88WW_detailTitle`），见 `task-back/measure-meta.md` §3.3 | 满足（用户人工复核） |
| 3.2 | 八包 `locale/zh.json` 的 `meta.description`（数据面已就绪） | 包级断言覆盖数据值；用户 2026-12-16 人工复核确认八包中文详情页描述非空且与 `design.md` 一致，见 `task-back/measure-meta.md` §3.3 | 满足（用户人工复核） |
| 3.3 | 八包 `locale/en.json` 的 `meta.title` / `meta.description`（数据面已就绪） | 包级断言覆盖数据值；用户 2026-12-16 人工复核确认切换 English 后八包标题与描述与 `design.md` 一致，见 `task-back/measure-meta.md` §3.3 | 满足（用户人工复核） |
| 4.1 | 宿主回落：`locale meta.title` → `package.json.name` → 完整 Cordis 插件名（宿主 `package-meta.ts` `readPluginMeta`/`localizedText`；本仓不改宿主） | `task-back/measure-meta.md` §5.1（宿主文档/实现/单测依据）与 §5.2（3081 上八包旧产物无 locale，元数据标题均为 `@heavenzhen999/<pkg>` 包名回落）；承接旧 spec `20261214-config-page-design-alignment` 需求 12.2 | 满足（宿主行为已记录） |
| 4.2 | 宿主回落：`locale meta.description` → 包 `package.json.description` → 不显示描述（宿主 `readPluginMeta`，缺失时不生成 `text` 键；本仓不改宿主） | `task-back/measure-meta.md` §5.1（宿主文档/实现/单测 `package-meta.spec.ts`）与 §5.2（3081 无空描述行；缺 description 分支为宿主文档/实现/单测依据）；承接旧 spec 需求 12.3 | 满足（宿主行为已记录，空描述分支为宿主依据） |
| 4.3 | 记录归属：`task-back/measure-meta.md` §5.2 与 `task-back/validate-full.md`（本矩阵）标注 4.1/4.2 为宿主行为，本仓八包均声明展示名与描述、未通过改元数据触发回落分支 | 本文档矩阵与 `task-back/measure-meta.md` §5.2 核对 | 满足 |
| 5.1 | 全量门禁：八包 locale、清单与断言文件就位（规则面未改） | `task-back/verify-full.md`：`pnpm check:all` RC=0，9/9 通过；日志 `/tmp/verify-full-display-meta.log` | 满足 |
| 5.2 | 八包各一份 `packages/<pkg>/tests/locale-meta.spec.ts`（存在/可解析、非空、精确值、`exports`/`files` 对齐） | `check:all` test 步骤通过，八包各 4 tests（共 32 tests）全绿，日志 `/tmp/verify-full-display-meta.log` | 满足 |
| 5.3 | 改动范围：八包 `locale/**`、八份 `package.json`、八份 `tests/locale-meta.spec.ts` 与本 spec 规格/证据文档 | 范围核对：`git diff 924a0bf7..HEAD` 仅八包与本 spec 文档；未改 `docs/standards/**`、`scripts/**` 或宿主代码；工作区余既有未跟踪 `docs/todo/20261215-需求12展示名后续方案.md`（不属本 spec） | 满足 |
| 5.4 | 旧 spec `20261214-config-page-design-alignment` 需求 12 承接说明：本文件覆盖矩阵 4.1–4.3 行与下方「旧 spec 承接」说明；`task-back/measure-meta.md` §5 记录 | 本文件；旧 spec 需求 12.1（声明展示名时显示）对应本 spec 3.1–3.3 与数据面 1.1–1.4、2.1–2.4；12.2 对应 4.1；12.3 对应 4.2；承接说明已落盘 | 满足（承接说明已落盘） |

## 旧 spec 承接与验证状态

- 旧 spec `20261214-config-page-design-alignment` 需求 12（插件展示名：12.1 声明展示名时显示、12.2 未声明展示名回落包名、12.3 描述与未声明不显示空行）由本 spec 承接：12.1 的展示名/描述元数据与宿主显示对应本 spec 需求 1.1–1.4、2.1–2.4、3.1–3.3；12.2/12.3 的宿主回落对应本 spec 需求 4.1–4.3，结论引用 `task-back/measure-meta.md` §5（4.1 有 3081 实测，4.2 空描述分支为宿主文档/实现/单测依据）。
- 未验证项：无（3.1–3.3 经 2026-12-16 用户人工复核确认通过，见 `task-back/measure-meta.md` §3.3）。
- 本轮已消除的不满足项：**5.1**（`pnpm check:all` 9/9 通过，RC=0）。
