---
STATUS: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/review-5.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 5.1
- MECHANICAL_RESULTS:
  - Tests: PASS（读落盘证据，不重跑——代码自证据产生后无改动）：`/tmp/final-test.log` 末行 `RC=0`；`Scope: 9 of 10`、9 处 `$ vitest run --maxWorkers=1`、0 处 `failed`、无 `skip`；逐包读数复算一致：文件 22+90+21+44+24+40+33+24+9=**307**，用例 325+2142+489+917+295+777+759+457+106=**6267**，本包 `9 files / 106 tests`
  - Gate: PASS `/tmp/final-check-all.log` 末行 `RC=0`、`:913 check:all 通过（15 项）`；逐项扫描回显 6/25/3/12/5/7/8/1/152 条规则+111 负例，与 validate-full.md 第三节逐字相符
  - TBD/TODO grep: CLEAN（`impl-5.1.md`、`validate-full.md` 均 0 命中）
  - Secrets grep: CLEAN（无密钥形态；无 `/Users/` 本机绝对路径，仅 `~/…`、仓内相对路径与仓外 `/tmp` 日志）
  - Static checks: PASS（复评对**订正后的最终状态**现场重跑：`pnpm check:docs` → `RC=0`、`扫描 12 项`；`pnpm fmt:check` → `RC=0`、`1111 files`）
  - Boundary: WITHIN（`git status --porcelain` 仍仅三份未跟踪文件 `task-back/{impl-5.1,review-5.1,validate-full}.md`；`git diff` 为空；源码／测试／正式文档／`design.md`／`research.md`／`tasks.md` 均未动；未 commit）
  - Boundary audit: CLEAN（本 spec 9 个 `feat(20261231-…)` 提交 = 28 文件 / +1229 / −76：源码 1、测试 1、正式文档 2、`tasks.md` 1、`task-back` 证据 23，逐项落在 design `This Spec Owns` 内，`styles.ts` 未被触碰）
  - RED phase: N/A（验证与证据票，无新行为）
- FINDINGS:
  1. [已订正｜原 Suggestion] 「配置与表单面」条数：§四 `3.5` 行与 §6.1 C3 行均改为 **4 条**并点名 `limits:33`/`:36`/`:39`/`:42`——与实物（4 条顶层条目）逐条相符；该判定的正面计数「样式定位 7 条」仍为 `:9`/`:12`/`:15`/`:18`/`:21`/`:24`/`:27`，三要素齐备。
  2. [已订正｜原 Suggestion] 易失份数：§6.3 不再并列「impl 10 / review 10」，改为「逐票各一份，份数随 5.2/5.3 增加，此处不计数」；§7.1 的「证据 23」补口径「截至任务 4.3 的 9 个 `feat(20261231-…)` 提交范围，5.1 新增两份未提交、不计入」——与 `git diff --stat f9df3ec^..HEAD` 实测 28 文件/23 证据自洽，原自相矛盾消除。
  3. [已订正｜原 Suggestion] `verify-b14-slot-occupants.md` §四触发条件：§四 `2.5` 行与 §6.1 C5 行均改为 **1–6**（第 6 条「本地 GUI 可登录后补做运行期 DOM 取证」已列入），与 `verify-b14-slot-occupants.md:109-116` 六条逐条对应。
  4. [已订正｜原 Suggestion] §6.3 与 §十 的「第五项」均改为「**五项全「未做」**」，与 `verify-manual.md` §三 3.1–3.5 五项一致。
  5. [已订正｜原 FYI] §三时序表述改为符合事实：明写「`check:all` 运行时 `impl-5.1.md` 已落盘、`validate-full.md` 在其后完成并做过文案订正，故本读数不是对最终文件状态的断言」，最终状态交由评审侧文档门禁与提交前钩子覆盖——不再宣称覆盖最终工作区；本轮已实测最终状态 `check:docs`/`fmt:check` 双 `RC=0`，无实际缺口。
  6. [已订正｜原 FYI] §八补入第 3 条规格勘误（`design.md:129` 沿用迁移前 1–5 行号口径，现行 §1 为三行表），`impl-5.1.md:19` 同步改为「勘误 3 条」，两处一致且仍不私改 spec 面。
  7. [已订正｜原 FYI] `styles.ts` 行段 `:20-31` → `:20-30`（§四 `1.7` 与 §6.1 C2 两处），与实际函数 `:20-30` 相符。
  8. [FYI] 无新增偏差：订正未触及任何需求覆盖判定、未满足项集合（`1.1`/`1.4`/`1.5`/`1.6`/`3.4`）、三值结论与首行/末行形态；`grep '两条勘误\|1–5'` 仅命中勘误表内对该口径的描述性引用，无残留旧表述。
- REMEDIATION: N/A（原订正项已全部落盘并经复评确认；无阻塞项）
- SUMMARY: 四项非阻塞计数/措辞与三项备注已逐项订正且与仓库实物重新对齐（配置与表单面 4 条、证据 23 口径、§四 1–6、五项全「未做」、§三时序、§八第 3 条勘误、`styles.ts:20-30`），可观察完成仍成立（`validate-full.md` 存在、结论 `MANUAL_VERIFY_REQUIRED`、点名 `1.1`/`1.4`/`1.5`/`1.6`/`3.4` 五条未满足需求），23 条需求判定与三值结论无一被订正改动，维持 APPROVED。

## 独立复核明细（不采信实现者自述）

### 一、落盘证据复核（读证据，不重跑全量）

- `/tmp/final-test.log`：末行 `RC=0`；`grep -c '^\$ vitest run --maxWorkers=1'` = 9（9 包各收一次 `--maxWorkers=1`）；`failed` 0 命中、`skip` 0 命中（说明 `it.skipIf` 探针本轮全部实跑，与 §四 `1.5` 行「本轮实际执行未跳过」相符）；9 组 `Test Files / Tests` 读数与文内算式逐项复算 = 307 / 6267。
- `/tmp/final-check-all.log`：末行 `RC=0`；`:897-911` 15 条 `ok`（lint…build）与文内 15 项名单逐字一致；`:12`/`:15`/`:18`/`:21`/`:24`/`:27`/`:30`/`:33`/`:36`/`:39` 扫描数 6/25/3/12/5/7/8/1/152/111 与文内回显相符。门禁全绿，故 §三「未触发 `docs/规范维护.md` §6.4 归因」的判断成立（无红项可归因、无越界修他人文件）。

### 二、覆盖矩阵抽查（实现位／测试位与实物逐条对照）

- `ui-plus.module.css`：`:7` = `.armed [class*='logoRow']:not([class*='collapsed'] *)`、`:12` = `.armed button[class*='newSession']:not(...)`、`:23` = `.armed :has(> [data-slot='sidebar.footer.action']):not(...)`；`:18-22` 为就地改写的槽锚点理由注释；`:23-26` 声明 `flex-direction: column` + `gap: 4px`；声明合计 2+3+2=7 条；零 `!important`、零硬编码 hash、`^\\.armed ` 前缀 3 处。
- `styles.spec.ts`：`:13` `FOOTER_SLOT_SELECTOR`、`:15` 等价形态、`:57`/`:60` 两个独立布尔、`:161-170` 五条声明+两条选择器断言、`:177-181` S1 文本断言、`:183-186` 反向断言（`footArea` / `[class*='footerActions']`）、`:188-191` 作用域恰 3 处、`:205-212` logo 展开/折叠、`:214-222` 按钮命中/文案不命中、`:224-227` 折叠 New Session、`:229-243` 等价探针（`firstElementChild` 补 `>` 语义）、`:245-249` 提问框反例——与文内引用行段逐条相符。
- `styles.ts`：`:11` `ARMED_CLASS = css.armed`、`:16` `classList.toggle`、`:20-30` `installUiPlusStyles`、`:33` `setUiPlusStylesEnabled`（复评后文内引用已同步为 `:20-30`）。
- `docs/limits/ui-plus.md`：样式定位 7 条在 `:9`/`:12`/`:15`/`:18`/`:21`/`:24`/`:27`，三要素齐备；`:49` 取值来源已是 `src/client/behaviors/ui-plus.module.css`；`:58` 为「本包**不再依赖** `footArea` / `footerActions`」语境；全文「已迁移」「已修复」0 次；`footArea`/`footerActions` 各 1 次，`(0,4,0)` 0 次；配置与表单面顶层条目实测 **4 条**（`:33`/`:36`/`:39`/`:42`）。
- `docs/projects/internal-contracts/ui-plus.md`：`:15-19` 表（表头 + 三行），`:17` logo 未迁移、`:18` New Session 未迁移、`:19` 脚部已迁移，`:27` 特异度 logo (0,3,0) / New Session (0,3,1) / 脚部 (0,3,0)、`:30` 取值来源；`footArea`/`footerActions` 与 `(0,4,0)` 均 0 次。
- 三条选择器文本在样式表、测试常量、现状描述三处逐字一致（S1/S2/S3 与 `design.md:210-212` 的 C1 契约表同串）；特异度按 Selectors-L4 复算：S1 = `.armed`(0,1,0) + `:has(> [data-slot])`(0,1,0) + `:not([class*])`(0,1,0) = **(0,3,0)**；S2 再加 `button` = **(0,3,1)**；S3 = **(0,3,0)**——与 §6.2 一致，且 design 表 S2 记 (0,3,0) 的偏差确认属实。

### 三、需求 ID 完整性与结论

- 23 条逐一在矩阵出现：`1.1–1.7`（7 行，`:66-72`）、`2.1–2.7`（7 行，`:73-79`）、`3.1–3.5`（5 行，`:80-84`）、`4.1–4.4`（4 行，`:85-88`），合计 23，无遗漏、无重号；状态列取值只有「满足 / 满足（静态证据）/ 待人工验证」，与第 62 行定义自洽（定义已把静态证据并入「满足」）。
- 未满足项 5 条（`1.1`、`1.4`、`1.5`、`1.6`、`3.4`）与 `verify-manual.md` §三 3.1–3.5 五项全「未做」、§四对照表（3.3→1.6、3.4→1.5、3.5→1.4/3.4）一致；结论取 `MANUAL_VERIFY_REQUIRED` 而非 `GO`，且未把任何实机目视写成「通过」（`verify-manual.md:92` 明写「不声称任何目视项已通过」）——与 `design.md:302` 手工复核①、`tasks.md:64` 的「不用收尾票三值结论词」约束相容（本文件才用三值）。
- `2.6`、`3.3` 两条以静态证据判「满足」成立：S2 文本零 `data-slot` 依赖（锚点缺失对其无影响）、样式表为纯静态表无 `querySelector`/throw 路径（`styles.ts` 不按选择器探测）。

### 四、跨任务一致性（第五节 10 项）复核

- 第 1/2/3 项（S1/S2/S3 四处表述）：样式表 `:23`/`:12`/`:7` 与测试常量、登记面依赖点、现状描述选择器列逐一比对成立。
- 第 4 项折叠态排除段：样式表实测 3 处、测试 `:188-191` 断 3、登记面 `:18`、现状描述 `:17-19` 一致。
- 第 5 项迁移状态三元组：登记面「已迁移」0 次、`limits:12`/`:15` 明写未迁移；现状描述 `:17`/`:18`/`:19` 对应——不存在一处已迁移、一处未迁移。
- 第 6 项旧类名残留：样式表 0、现状描述 0、登记面仅 `:58`「不再依赖」语境。
- 第 7 项标签限定（任务 4.3 修复后的状态）：`limits:21-23` 已作「New Session = `button`（logo 行规则不带标签限定）」并补「元素限定不可去掉」的理由，与 `css:7` 无元素限定、`contracts:17` 无 `div` 相符；`styles.spec.ts:200` 的 `div[class*="logoRow"]` 是探针 DOM 的宿主元素查询，非规则依赖。
- 第 8/9 项规则与声明条数、特异度：实物 3 规则 / 7 声明，`design.md:216`「声明条数恒为 5」与 C1 表 S2 (0,3,0) 两处偏差确认属实，登记于第八节、未私改 spec 面（`git status` 中 `design.md` 未出现）。

### 五、边界与可观察完成

- 本票零代码改动（`git diff` 空、`git status --porcelain` 仅三份未跟踪 `task-back` 文件——其中 `review-5.1.md` 为本评审产物），未改 `tasks.md`（`:76` 仍是 `- [ ] 5.1`，勾选权留给控制器）、未改其它 spec 目录、未安装/重启 profile、未 commit。
- `tasks.md:76-83` 的五条要求逐项有落点：全量套件落盘（§二）、逐条需求实现位/测试位（§四）、四处一致性（§五）、§6.4 归因判断（§三，未触发）、五个组件 + 三条契约（§六）、可观察完成（首行 RC + 末行退出码 + 三值结论 + 5 个未满足 ID）。
- 证据文件形态合规：首行 `RC: test=0 check:all=0 ｜ 失败清单：无`（`:1`），末行 `总退出码：0`（`:230`），与任务原文「首行给出 RC 与失败清单，末行为退出码」相符。

### 六、复评（第二轮：订正后）

- 覆盖核对：订正的 7 处逐条在前文 FINDINGS 标记「已订正」并给出订正后文本与实物对照；`validate-full.md` 由 229 行增至 230 行（§八新增第 3 条勘误行），首行/末行/结论区/矩阵 23 行均未改动。
- 交叉一致：`impl-5.1.md:19`「勘误 3 条」与 `validate-full.md:188/196`「三条勘误」一致；`grep '两条勘误'` 0 命中，无旧口径残留。
- 门禁复跑（对订正后最终状态）：`pnpm check:docs` → `RC=0`（`扫描 12 项`）；`pnpm fmt:check` → `RC=0`（`1111 files`）。全量套件/全量门禁按要求未重跑，其读数仍取 `/tmp/final-test.log`、`/tmp/final-check-all.log`（代码零改动，新鲜度成立）。
- 边界复核：`git status --porcelain` 仍只列三份未跟踪文件、`git diff` 为空——订正只落在 `task-back/` 证据面，未越界触碰源码/测试/正式文档/spec 面。
