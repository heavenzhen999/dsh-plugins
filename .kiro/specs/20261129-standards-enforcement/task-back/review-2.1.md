---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.md
---

## 结论摘要

1. 第 2 轮整改只动了该动的三处：`R-1-CM-RT-7` 行（载体→`deps` 段、缺口清空、差异改写）、`R-1-CM-RT-12` 差异列追加状态不符、§4 汇总三处数值；其余行逐条比对未见改动。
2. 自算复核全部通过：143 行（在范围 108 六列 / 范围外 35 三列）、17 个在范围族逐族与 `grep -c '^## R-'` 全等、缺口 54 条（1:5 / 2:5 / 3:30 / 4:14）、留空 54 条、差异 41 条；§4 四行「条数 + 条款名单」与明细集合逐条相等（未只看合计）。
3. `RT-7` 新描述与代码一致：`checkDeps()` 属 `SEGMENTS.deps`，版本常量 ↔ `package.json` ↔ README / `docs/limits` blockquote 三点在 check-repo.mjs:901–923，报出编号 `R-2-CM-DEP-2`；「共用实现，报出编号为 DEP-2」的差异写法准确。
4. 无回退、无新错：波次 3 缺口集合 = 第 1 轮集合 − `RT-7`（集合比较 missing=[] / extra=[]）；类型分布仍为在范围 106 机械 / 2 人工、范围外 20 机械 / 15 人工；`ROUTE` 7 / `VIEW` 4 载体名差异齐在；占位标记 0 命中。
5. 边界与门禁：`git status --porcelain` 五项（`inventory.md`、`impl-2.1.md`、`review-2.1.md`、`tasks.md` M、`roadmap.md` M 既有），无越界改动；`logs/task-2-1.log`（13:17）9 项全 ok，RC=0。
6. 控制器三处扩边界方向正确、未把别族缺口塞进来；但连带出三条须控制器处置的事项（D-1～D-4），其中 `R-1-CL-I18N-3` 仍无有效承接票。

## 核实明细

### A 计数与自洽（自算，不读汇总行）

| 检查项 | 实测 | 结论 |
| --- | --- | --- |
| `^| R-` 行数 / §2 / §3 | 143 / 108 / 35 | PASS |
| 列数 | §2 全 6 列、§3 全 3 列 | PASS |
| 19 族逐族 vs `grep -c '^## R-'` | 6/7/4/2/7/15/8/8/9/5/6/7/6/23/12/3/8/3/4，逐族相等，合计 143 | PASS |
| 缺口非空 / 留空 | 54 / 54（108−54=54） | PASS |
| 波次分布 | {1:5, 2:5, 3:30, 4:14}，合计 54 | PASS |
| §4 四行名单 vs 明细集合 | 每波 `set(名单) == set(明细)`，四波全 eq；无「有缺口但波次不在 1–4」的行 | PASS |
| 差异列非空 | 41（含 ROUTE 7、VIEW 4、RT 5、SHARE 4、PKG 3、NAME 3、SLOT 2、LIFE 2、DEP 2、I18N/DOC/RS/TYPE 各 1） | PASS |

### B 整改后的两行核对

- `R-1-CM-RT-7`：现为 `机械 | deps 段 | （空） | 3 | 判据与 R-2-CM-DEP-2 共用实现，报出编号为 DEP-2`。代码核对：`SEGMENTS` 里 `deps: checkDeps`；`checkDeps()` 对 `src/version.ts` 版本字面量、`packages/<pkg>/README.md` 的 `v<ver>`、`docs/limits/<pkg>.md` 的 `v<ver>` 三处各 add `R-2-CM-DEP-2`；`checkPackageJson()` 只 add RT-2/8/9/10，故原行「`package-json` 段 + 未建」两处错述已一并纠正。**成立**。
- `R-1-CM-RT-12`：缺口仍为「`artifacts` 段未建（`SEGMENTS` 无此项）」，差异列在原「段名不在归属表登记的五个段内」之后追加「归属表状态列记已落地，实际无判据（状态不符）」。实测 `SEGMENTS` 18 段确无 `artifacts`，全仓无 `outDir` / 产物目录断言。**成立**。

### C 回退检查（是否为了数字好看动了别处）

- 以第 1 轮记录的集合为基准做集合比较：波次 3 现 30 条 = 原 31 条 − `R-1-CM-RT-7`，`missing=[]`、`extra=[]`；波次 1/2/4 与原 5/5/14 完全一致。
- 抽查 5 条非整改行的现有文本与本轮前一致：`SLOT-5`、`NAME-5`、`CFG-2`、`PKG-7`、`SHARE-2`（缺口与差异文字未变）。
- 类型分布、差异条数（41）、ROUTE/VIEW 差异覆盖均与第 1 轮相同 ⇒ 未发生「清空某条缺口换数字」或新增错误行。

### D 承接票复核（控制器扩后的三张卡）

| 缺口 | 扩法 | 判定 |
| --- | --- | --- |
| `R-1-HS-CFG-4` | 3.2 文案增「`locales` 段（CFG-4 判据实体在 `locales` 段）」，Boundary 增 `C3 locales 段（CFG-4）` | 方向正确。**D-1 风险**：现有 `checkLocales()` 的正是一条以 `R-1-CL-I18N-1` 报出的比对；若 3.2 把该报出改成 `CFG-4`，`I18N-1`（本表记无缺口）会退化成隐性缺口。票面须写明「新增/并列报出 CFG-4，保留 I18N-1」，不得单纯改名 |
| `R-1-CM-RT-12` | 4.1 文案增「新增 `artifacts` 段（其余段无法承接）」，Boundary 增「与新增 `artifacts` 段」 | 承接成立。**D-2 一致性**：design C3 写「`SEGMENTS` 由 18 项变为 21 项」（新增 routes/views/degrade）；再加 `artifacts` 即 22 项，design 需同批同步该口径，或改走「并入既有段 + 改写条款载体」路线 |
| `R-1-CL-SLOT-5/6` | 4.8 文案改为「补 `SLOT-2/3/5/6/7`」，Boundary 仍只有 `slots` 段 | 承接成立（两条判据实体均在 `slots` 段） |

仍无有效承接的缺口：`R-1-CL-I18N-3`。其缺口是「`dsh(no-hardcoded-text)` 规则未建」，条款判定方式写「`pnpm lint` 无 `dsh(no-hardcoded-text)` 报错」；而 4.9 只说「组件内文案经注入的 `t()`，落 `locales` 段」，Boundary 里的 C4 仅 `no-inline-style`——既没扩到新规则，也没授权把载体改成 `locales` 段并重写判定方式（4.7/5.3/5.6 都有这类改写授权，4.9 没有）。**D-3**：需扩 4.9 的 C4 或补一句改写授权，否则该缺口在本 spec 内无处落地。

另 **D-4**（建议级）：3.2 与 4.1 的「可观察完成」命令未随边界扩展补新段——分别仍是 `node scripts/check-repo.mjs config` 与 `package-json`/`halves`，缺 `locales`（CFG-4）与 `artifacts`（RT-12）的零命中核对；4.1 的「该族缺口列由清单变为空」可兜住 RT-12，3.2 则无同类兜底。

### E 边界与门禁

- `git status --porcelain`：` M .kiro/specs/.../tasks.md`（控制器）、` M .kiro/steering/roadmap.md`（开工前既有）、`?? .../inventory.md`、`?? .../task-back/impl-2.1.md`、`?? .../task-back/review-2.1.md`。`docs/standards/**`、`docs/门禁规范.md`、`scripts/**`、配置均未触碰。
- `tasks.md` 改动面：`git diff -U0` 仅 6 处（3.2 两条、4.1 两条、4.8 一条、Implementation Notes 一条），均为边界/名单扩展与一条整改说明，无删改其它任务条款。
- `logs/task-2-1.log`（13:17 重跑）：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 9 项 `ok`，末尾「check:all 通过（9 项）」，RC=0；无代码改动不做重复全量。
- `impl-2.1.md` 已随本轮整改重写，数值（143 / 108 / 35 / 54 / 30）与明细一致，未留旧口径。

### F 可用性

- 列序与行首 `| R-` 未变，回填仍只碰第 4、6 列；`RT-7` 的差异写法给出了「判据在别处」的正确示范（写清共用实现与报出编号），后续同类情形可直接照抄。
- `RT-7` 缺口清空后波次列仍为 3，与其它「无缺口但有族波次」的行一致，不构成歧义。
