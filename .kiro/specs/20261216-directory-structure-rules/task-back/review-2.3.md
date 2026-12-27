---
STATUS: DONE
TASK: 2.3
VERDICT: APPROVED
EVIDENCE: task-back/review-2.3.md
---

## 变更摘要

- 核实 `git diff -- docs/` 仅 10 个文档文件（58 行增 / 56 行删），与实现者清单一致；工作区 4 个 `scripts/**` 改动属 2.1 / 2.2 切片 A，`.kiro/steering/roadmap.md` 为任务前既有改动（2026-12-16）；2.3 未改 `packages/**`、`docs/limits/**`、`docs/plans/**`、`tasks.md` 或 spec 产物，未新增文档，未提交。
- 逐条核验切片 A 条款：`NAME-3/4/5/6`、`TYPE-6`、`CFG-1/2`、`ROUTE-1/2/6/7`、`LIFE` 判定面头部、`PKG-1/5/7/8`、`TEST-1/3/7/8`、`DOC-3/6` 均已就地改写；判定方式首句仍为 `机械判定。`，小节结构、条款编号与族区间未变；`PKG-3/8` 已核对，无旧 Node 路径。
- 旧路径检查：切片 A 目标文档的现行条款、示例、判定方式已无旧 Node 面路径合法写法；残留命中仅为 2026-11-29 / 2026-12-01 / 2026-12-07 / 2026-12-12 带日期历史证据，以及 `DOC-6` 的 `R-1-CM-DOC-6′` 原口径括注，符合保留要求。边界外残留（`1-common-规则集承载.md` 3 处、`2-common-能力降级.md` 16 处、`2-client-配置页形态.md:258` 立据核查、`2-common-跨包共享与复制.md:28` 带日期负例）按设计「不变文件与边界理由」未越界改动。
- `PKG-7` 已消除与 `NAME-6` 平铺的冲突：正文改为动作面目录直接平铺、不再允许 `tools/shared/` 与 `routes/shared/` 子目录；判定方式保留「面下 `shared/**` 不计入动作文件」的既有实现口径并写明「面内子目录另由 `R-1-CM-NAME-6` 报出」，与 `checkSrcLayout()` / `actionFiles()` 实际行为一致，不把 `shared/` 子目录写成合法。
- `1-client-组件形态.md` 全文仅引用 `src/client/**` 及 client 内部 `behaviors/*.ts`，无旧 Node 面路径现行示例，未改动成立；`docs/规范维护.md` 无切片 A 相关落点（§1.5 / §4 属切片 B），未改动成立。
- 索引与承载：`README` §1 仅同步 `NAME` 与 `TEST` 受影响族摘要，未提前扩区间到 `PKG-10` / `RT-16` / `DOC-10`，未新增 §3「按目录查」；`门禁规范` 仅更新 `NAME` / `DOC` / `TEST` / `ROUTE` / `LIFE` / `PKG` 承载行的切片 A 状态口径，未登记切片 B 新条款。
- 条款与 2.1 / 2.2 判据交叉核对一致：`src-scan` 的 `PLUGIN_TOP_DIRS` / `SHARED_LIB_DIRS` / `NODE_FACE_DIRS` / `CLIENT_TABLE_DIRS` / `isAllowedBarrel` / `srcPositionOf` 与 `NAME-5/6`、`TEST-1/7/8`；`checkNodeFacePresence` / `checkClientOnlyForm` 与 `PKG-1/5`；`checkActionFaceFiles` 与 `PKG-7`；`checkTestMirrorDirs` / `checkPackageStubs` / `checkStubCrossImport` / `specFaces` 与 `TEST-1/3/7/8`；`expectedModule` 与 `DOC-3`；`CONFIG_SCHEMA_TARGET/MODULE` 与 `CFG-1/2`；`routeSourceFiles` / oxlint `ROUTE_FACE_SRC` / `cfg-ast` 标签与 `ROUTE-*`、`LIFE` 头部及 `门禁规范` 状态说明。
- 非阻塞观察：
  - Suggestion：`1-common-测试形态.md` 文件头「定位」仍写「宿主替身的落点」，未随之覆盖「测试辅助」新口径；`TEST-3` 正文「文件名单由替身表 `file` 字段决定」疑为「文件名」笔误。两处均非条款语义缺口，不阻塞。
  - FYI：`门禁规范` 多行保留既有「读数归零」状态措辞，新布局下存量旧包未迁移期间 `check:repo` 按需求 7.2 预期报红；本任务未要求改写该历史状态口径，不阻塞。

## 证据明细

- 规格对照：`requirements.md` 1.4、1.7、3.1–3.6、5.1–5.5、6.4；`design.md` ClauseBaseline（224–255）、IndexAndMaintenanceDocs（332–346）、File Structure Plan 的 Modified Files（126–146）/ 不变文件与边界理由（148–153）/ 实施切片与提交原子性（155–160）、Testing Strategy（356–373）；`tasks.md` 27–33 行及 2.4 / 3.4 边界。
- 独立命令（完整输出已落盘，路径如下）：
  - `node scripts/check-standards.mjs` → RC=0（19 族 / 145 条条款 / 31 条规则）；输出 `/tmp/review-2.3-check-standards.log`。
  - `node scripts/check-repo.mjs spec` → RC=1，唯一命中为既有 `.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json`，无本 spec 命中；输出 `/tmp/review-2.3-spec.log`。
  - `node scripts/check-repo.mjs docs` → RC=0；输出 `/tmp/review-2.3-docs-seg.log`。
  - `git diff --check -- docs/` → RC=0。
  - `git diff -- docs/` 全文：`/tmp/review-2.3-docs.diff`（375 行）。
- 目标文档旧路径 grep：`/tmp/review-2.3-oldpaths.log`（35 条，逐条核对均为历史证据/括注/边界外；切片 A 现行条款零残留）。
- 旧口径/旧 stub 命名/切片 B 预检：`/tmp/review-2.3-stale.log`、`/tmp/review-2.3-face-mentions.log`、`/tmp/review-2.3-client-maint.log`；`1-client-组件形态.md` 与 `docs/规范维护.md` 无切片 A 需同步的旧 Node 路径。
- 边界与状态核对：`git status --porcelain` 与 `git diff --name-only` 显示 2.3 文档增量仅 `docs/standards/1-common-命名与目录.md`、`1-common-类型与依赖.md`、`1-host-配置与设置.md`、`1-host-路由与端面.md`、`1-host-生命周期.md`、`2-common-插件包骨架.md`、`1-common-测试形态.md`、`1-common-注释与文档.md`、`docs/standards/README.md`、`docs/门禁规范.md`；`git log --oneline -3` 无新提交（HEAD `df09e04d`）；`packages/` 无改动。
- 占位/密钥扫描：改动文档中 `TBD` / `FIXME` / `HACK` / `XXX` 与硬编码密钥模式零新增；`TODO` 命中仅为既有的 `R-1-CM-DOC-7` 条款与索引摘要，不属于占位标记。
- 实现者证据核对：`task-back/impl-2.3.md`、`task-back/impl-2.3.log` 的 RC 与 grep / 一致性断言记录同独立复核结果一致；日志中 10 个文档文件的 `git diff --stat` 与当前工作区一致。
