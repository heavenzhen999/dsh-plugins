---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- `docs/standards/1-common-命名与目录.md`：`NAME-3` 改 `src/host/...` 深度示例并写明 `host/` 计入层级；`NAME-4` 改 `src/host/routes/...` 示例；`NAME-5` 放行层级改为包入口、`src/client/index.ts`、`src/host/<面>/index.ts`、`src/client/<类别>/index.ts`，明确共享库例外、`src/host/index.ts` 与 `src/shared/**` 不放行并同步判定方式；`NAME-6` 重写为 `src/` 顶层的 `node` / `client` / `shared` 与两个根文件、`host/` 仅四面子目录（`behaviors` 必备、根不放文件/索引）、三处平铺要求与共享库顶层例外。
- `docs/standards/1-common-类型与依赖.md`：`TYPE-6` 面隔离改 `src/host/**` 与 `src/client/**`，写明 `src/shared/**` 与根文件不参与，判定方式同步。
- `docs/standards/1-host-配置与设置.md`：`CFG-1` 标题、正文、示例出口与判定方式改 `src/host/behaviors/config.ts` / `./host/behaviors/config.ts`；`CFG-2` 的 schema 文件路径改 `src/host/behaviors/config.ts`。
- `docs/standards/1-host-路由与端面.md`：`ROUTE-1`、`ROUTE-2`、`ROUTE-6`、`ROUTE-7` 的 `routes/` / `src/routes/**` 判定面与合规示例改 `src/host/routes/**`。
- `docs/standards/1-host-生命周期.md`：判定方式口径中排除路径改 `src/host/routes/**`，移除过时的 ROUTE 族未落地欠账句。
- `docs/standards/2-common-插件包骨架.md`：`PKG-1` 定位、三档路径（`src/host/` 四面与 `src/host/behaviors/config.ts`）、判定方式与 Node 面五处改新路径，补 `packages` 段 `behaviors/` 存在性判据；`PKG-5` 三个动作面目录与 `behaviors` 配置路径改 `src/host/...`；`PKG-7` 动作面改 `src/host/{tools,commands,routes}`，移除与 `NAME-6` 冲突的 `tools/shared`、`routes/shared` 子目录落点表述并保留面下 `shared/**` 不计入动作文件的判定口径；`PKG-3` / `PKG-8` 引用核对无旧 Node 路径。
- `docs/standards/1-common-测试形态.md`：`TEST-1` 改为顶层 `node` / `client` / `shared` / `stubs`、镜像父目录与平铺口径（共享库只 `node` / `client`），示例改 `tests/host/tools/`、判定方式补镜像判据；`TEST-3` 标题与正文改为测试替身与测试辅助定义、`scripts/lib/vitest.base.ts` 替身表唯一真源、取消旧命名派生，保留跨包 stubs 禁令，并写明辅助文件与 spec 同目录或 stubs；`TEST-7` / `TEST-8` 面集合改 `host/<面>`、共享库 `node`、`client/<类别>` / `client`。
- `docs/standards/1-common-注释与文档.md`：`DOC-3` 的 `@module` 改为按相对 `src/` 实际路径派生并保留 `node` 路径段（示例 `dsh-cost-panel/host/behaviors/config`），判定方式同步；`DOC-6` 路径示例改 `packages/dsh-git-worktree/src/host/behaviors/git.ts`，原口径括注保留。
- `docs/standards/README.md`：§1 的 `NAME` 摘要改 `host/` 四面子目录、`client/`、`shared/` 与根文件；`TEST` 摘要改镜像平铺与替身表唯一真源；未提前加入 `PKG-10` / `RT-16` / `DOC-10` 区间或 §3 按目录查。
- `docs/门禁规范.md`：同步 `NAME` / `DOC` / `TEST` / `ROUTE` / `LIFE` / `PKG` 承载行状态说明（新布局判法、`@module` node 段、TEST-1/3/7/8 口径、`PKG-1` 的 `behaviors/` 存在性、`src/host/routes/**` 判定面），未提前登记切片 B 新条款。
- 边界核对：`1-client-组件形态.md` 全文检索无旧 Node 面路径，未改动；`docs/规范维护.md` 检索无切片 A 需同步的旧 Node 路径/落点，保留既有历史登记与切片 B 待办，未改动；未改 `scripts/**`、`packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI 文件、`tasks.md` 或其他 spec 产物；未新增规范文件；未创建提交。

## 证据明细

- 规格对照：`requirements.md` 1.4、1.7、3.1–3.6、5.1–5.5、6.4；`design.md` ClauseBaseline、IndexAndMaintenanceDocs、File Structure Plan 的 Modified Files / 不变文件与边界理由 / 实施切片与提交原子性、Testing Strategy；`tasks.md` 第 27–33 行。
- 验证命令与 RC（完整原始输出见 `task-back/impl-2.3.log`）：
  - `node scripts/check-standards.mjs` → RC=0。
  - `node scripts/check-repo.mjs spec` → RC=1，唯一命中为既有 `.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json`，无本 spec 新增命中。
  - `node scripts/check-repo.mjs docs`（文档相关门禁段）→ RC=0。
  - `git diff --check -- docs/` → RC=0。
  - README / 门禁规范 / 规范维护 一致性断言（索引摘要、门禁行、无切片 B 新条款与 §3）→ RC=0。
- grep 复核（切片 A 目标文档，命令与原始命中见 log 第 56–67 行）：
  - 现行条款/示例无旧 Node 面路径残留；命中仅如下带日期证据或原口径括注：`1-common-类型与依赖.md:58`（2026-11-29 负例）、`1-host-配置与设置.md:20`（2026-11-29 负例）与 `:62`（2026-12-01/12-07 负例）、`1-host-路由与端面.md:28`（2026-12-01 负例）与 `:38`（2026-12-12 负例）、`2-common-插件包骨架.md:32`（2026-12-01 负例）与 `:121`（2026-12-01/12-06 负例）、`1-common-测试形态.md:78` / `:88`（2026-12-01 负例）、`1-common-注释与文档.md:64`（`R-1-CM-DOC-6′` 原口径括注）。
  - 全标准文档扫描（log 第 74–85 行）另有边界外残留：`1-common-规则集承载.md` 3 处、`2-common-能力降级.md` 16 处（按设计「不变文件与边界理由」为现行源码路径表，随迁移 spec 刷新）；`2-client-配置页形态.md:258` 1 处为业务层条款立据核查中的包内源码引用（不在切片 A Modified Files 范围）；`2-common-跨包共享与复制.md:28` 1 处为 2026-12-01 带日期负例。以上均未越界改动。
  - 旧 stub / 旧面描述扫描中，切片 A 目标文档无现行 `dsh-<被替身包名>.ts` 命名派生要求，无 `五个面目录` / `六个目录` / `面与二级目录` / `三个半区` / `tools/shared` / `routes/shared` 现行写法；仅命中带日期负例内的历史路径。
  - 切片 B 预检：`docs/standards/README.md` / `docs/门禁规范.md` / `docs/规范维护.md` 无 `PKG-10` / `RT-16` / `DOC-10` 新条款登记，无 README §3「按目录查」新增。
