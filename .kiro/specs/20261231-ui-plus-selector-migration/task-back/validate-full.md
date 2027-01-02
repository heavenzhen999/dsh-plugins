RC: test=0 check:all=0 ｜ 失败清单：无（全量测试 9 包 / 307 文件 / 6267 用例 0 失败；check:all 15 项全通过、0 失败项）

# Validate — 任务 5.1 全量套件与覆盖矩阵

- 规格：`.kiro/specs/20261231-ui-plus-selector-migration`
- 日期：2026-12-31
- worktree：本 spec 专属独立 worktree（`~/Workspaces/heaven_workspace/dsh-plugins` 下的 `.dsh/worktree/auto-5c358267`）
- 被测包：`packages/dsh-ui-plus`；全量面：仓内全部 workspace 包
- 结论口径：本文件只用 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 三值之一（见「一、结论」）
- 本票零代码改动：只新增本文件与 `impl-5.1.md`

## 一、结论

**`GO`**

全量测试与全量门禁双绿（`test=0`、`check:all=0`），23 条需求**全部**有实现位与测试/证据位（**23 满足 / 0 待人工**）。此前记为 `MANUAL_VERIFY_REQUIRED` 的实时缺口，是需求 `1.1`、`1.4`、`1.5`、`1.6`、`3.4` 缺「运行期冒烟 + 五项实机目视」证据；该缺口已由**隔离 DSH 实例**实测补做并全部通过（逐项读数见 `task-back/verify-manual.md` §二 / §三 / §四），故结论改判为 `GO`：

| 此前缺项 | 影响的需求 ID | 补做方式 | 结果 |
| --- | --- | --- | --- |
| 运行期冒烟启动（把本 worktree 产物装进宿主并启动） | 1.1、1.4、1.5、1.6、3.4 | 隔离实例：`DSH_HOME=/tmp/dsh-uiplus-verify-home`、profile `verify`、装本 worktree 构建产物，`dsh --profile verify --host 127.0.0.1 --port 3080 --no-open` 启动后浏览器实测 | 通过：UI 与侧栏 / 输入框渲染、加载的插件 bundle 含 `@heavenzhen999/dsh-ui-plus/client.js`、armed 生效、console 无本包相关错误（`verify-manual.md` §三） |
| 实机目视 5 项（展开态三条修正生效 / 脚部 occupant 逐排且行距不变 / 设置区位置与间距未变 / 提问框按钮排仍横向 / 折叠 rail 与上游一致） | 同上 | 同一实例读展开态与折叠态计算值，并与迁移前旧基线实例（`DSH_HOME=/tmp/dsh-uiplus-verify-old-home`、`127.0.0.1:3081`、同视口 1440×900）逐项对照 | 5 / 5 通过，逐项读数与判据见 `verify-manual.md` §二 3.1–3.5 与 §四 对照表 |

- 改判依据即上一轮写明的条件：五项目视全部「通过」并回填 `verify-manual.md`（该文件首行已改为「实机目视：通过 5/5（隔离 DSH 实例）」）。
- 补做**未改任何源码 / 测试 / 正式文档**（工作区自 5.1 证据后零代码改动），故 §二 / §三 的 `test=0`、`check:all=0` 读数仍然有效，无需重跑；隔离实例给出的是**运行时证据**，不是全量门禁重跑。
- 不写成 `MANUAL_VERIFY_REQUIRED` 的理由：该结论的判据是「缺运行期冒烟与实机目视证据」，而这两项现已实测补齐，判定条件不再成立。
- 不写成 `NO-GO` 的理由：`NO-GO` 的判据是全量测试 / 门禁失败或实现缺口成立；两条命令均 `RC=0`，实现位与自动断言齐备，五项目视全通过。
- 唯一残余（不阻塞本结论）：提问框那一项未自然触发真实 `QuestionComposer` 的 Agent 提问流程，改以「真实宿主类 `ggehTG_footerActions` 反例 + S1 全页命中集合 = 1」验证；详见 `verify-manual.md` §五。

## 二、全量套件读数

| 项 | 读数 |
| --- | --- |
| 命令 | `pnpm -r --workspace-concurrency=1 test --maxWorkers=1` |
| 实际下发形态 | 每包脚本为 `vitest run`，9 包全部收到 `--maxWorkers=1`（日志中 9 处 `$ vitest run --maxWorkers=1`），跨包并发由 `--workspace-concurrency=1` 压到 1（串行） |
| `RC` | `0` |
| 失败清单 | 无（0 文件失败 / 0 用例失败） |
| 包数 | 9 |
| 测试文件数 | 307（22 + 90 + 21 + 44 + 24 + 40 + 33 + 24 + 9） |
| 用例数 | 6267（325+2142+489+917+295+777+759+457+106） |
| 本包读数 | `packages/dsh-ui-plus`：`Test Files 9 passed (9)`、`Tests 106 passed (106)`（与 `verify-4.1.md` 的 106 同数，本轮无回归） |
| 日志 | `/tmp/final-test.log`（完整输出，末行 `RC=0`） |

- 未重复安装依赖：`node_modules` 已在任务 1.1 就绪，本票只用现成依赖，未执行任何安装/构建脚本之外的写入命令。
- 未因票面参数形态返工：本票命令不带 `--`，`--maxWorkers=1` 正确传给各包 vitest（`verify-4.1.md` 备注里记录的 `-- --maxWorkers=1` 静默丢弃问题在本票未重现）。

## 三、全量门禁读数

| 项 | 读数 |
| --- | --- |
| 命令 | `pnpm check:all` |
| `RC` | `0` |
| 通过项 | 15 / 15（`lint`、`fmt:check`、`check:repo`、`check:pkg`、`check:code`、`check:docs`、`check:test`、`check:host`、`check:client`、`check:config`、`check:gov`、`check:rule-cases`、`typecheck`、`test`、`build`） |
| 失败项 | 0 |
| 逐项扫描数回显 | `check:repo` 6 项、`check:pkg` 25 项、`check:code` 3 项、`check:docs` 12 项、`check:test` 5 项、`check:host` 7 项、`check:client` 8 项、`check:config` 1 项、`check:gov` 152 条规则 + 规则负例 111 个文件 |
| 日志 | `/tmp/final-check-all.log`（完整输出，末行 `RC=0`） |

- 时序事实：本票运行 `check:all` 时 `impl-5.1.md` 已落盘，`validate-full.md` 在该次运行之后完成并做过文案订正，故本读数**不是对最终文件状态的断言**；最终工作区形态由评审侧的文档门禁与提交前钩子复跑覆盖（按派发要求本票未重跑全量套件/门禁）。第二节的 `test` 专项日志取自同一工作区，两份证据文件的加入不改变任何用例。
- **未触发 §6.4 归因**：`docs/规范维护.md` §6.4「提交钩子的绕过纪律」适用于「全量门禁因他 spec 并行中间态而红、需 `--no-verify` 提交」的场景；本次门禁全绿，不存在红项、不需要归因、也没有扩面修他人文件。
- 门禁内已含一次全量 `test` 与 `build`、`typecheck`，与第二节的专项全量测试互相印证（两处 `test` 入口的包数与用例数一致）。

## 四、覆盖矩阵（23 条）

实现位 = 落地代码/文档的精确位置；测试位 = 自动用例名或证据文件小节。「状态」列统一取 **满足**（自动断言 / 静态证据 / 实机目视三项之一或多项齐备）；本表已无「待人工验证」行（原 5 条已在隔离实例补做，见 §一）。

| 需求 ID | 验收要点 | 实现位 | 测试位 / 证据位 | 状态 |
| --- | --- | --- | --- | --- |
| 1.1 | 展开态槽内容器逐排纵向、行距与迁移前一致 | `ui-plus.module.css:23-26`（规则 3：`flex-direction: column` + `gap: 4px`） | `styles.spec.ts:177-181`（文本断言）+ `styles.spec.ts:229-243`（等价探针：锚点为容器直接子元素）+ `verify-manual.md` §3.1 / §3.2（通过：隔离实例展开态 logo 44px、New Session 30px、容器 column + gap 4px；注入第二 occupant 后首 y=778 h=48、次 y=830 h=24、gap 4px、容器 76px，与旧基线同读数） | 满足 |
| 1.2 | 以槽锚点为定位依据，不以页脚类名为前提 | `ui-plus.module.css:23`（`.armed :has(> [data-slot='sidebar.footer.action'])…`）+ `:18-22`（就地改写的理由注释） | `styles.spec.ts:177-181`（含完整 S1 串）+ `styles.spec.ts:183-186`（反向断言：不含 `footArea` / `[class*='footerActions']`） | 满足 |
| 1.3 | 宿主未渲染槽锚点时规则不生效且不报错 | `ui-plus.module.css:23`（静态 CSS，命中为空即不生效；无运行期查询与 try/catch 路径） | `styles.spec.ts:245-249`（反例探针：同名按钮排容器不含锚点 → 不命中） | 满足 |
| 1.4 | 折叠态保持上游形态、修正不生效 | `ui-plus.module.css:23` 的 `:not([class*='collapsed'] *)` 段 | `styles.spec.ts:177-181`（文本断言含该段）+ `styles.spec.ts:188-191`（`.armed ` 前缀恰 3 处）+ `verify-manual.md` §3.5（通过：折叠态三条规则 `matches()` 均 false、计数 0/0/0；logo 36px / New Session 36px / footer 0×0 row，与旧基线一致，展开已恢复） | 满足 |
| 1.5 | 同名按钮排容器（提问框）不被命中 | `ui-plus.module.css:23`（`:has(> …)` 只命中直接含锚点的容器，提问框无锚点） | `styles.spec.ts:245-249`（提问框形态反例探针，本轮实际执行未跳过）+ `verify-manual.md` §3.4（通过：全页 `[class*=footerActions]` 计数 1、S1 命中数 1；宿主真实类 `ggehTG_footerActions` 反例注入后 row + gap 12px 且 S1 不匹配；输入工具栏 `JZLxKW_tools` 仍 row） | 满足 |
| 1.6 | 不改变脚部设置区位置与间距 | `ui-plus.module.css:23-26`（声明只挂在含锚点的容器上；`settingsArea` 是其兄弟节点，不被命中） | `design.md:159`（Traceability 1.6 判据）+ `styles.spec.ts:229-243`（探针 DOM 里 `settingsArea` 为兄弟节点且不在命中集）+ `verify-manual.md` §3.3（通过：settingsArea rect 8,854,264,40，与旧基线完全相同、仍紧邻） | 满足 |
| 1.7 | 关闭态回到上游值、零残留 | `styles.ts:11`（`ARMED_CLASS = css.armed`）、`:16`（`classList.toggle`）、`:20-30`（`installUiPlusStyles`）、`:33`（`setUiPlusStylesEnabled`）；`ui-plus.module.css:7/12/23` 三条均带 `.armed` 前缀 | `styles.spec.ts:101-110`、`:113-119`、`:121-131`、`:133-140`、`:142-157`（开关接线 5 例）+ `:188-191`（作用域计数 3） | 满足 |
| 2.1 | 留下可逐项对照的占用者验证记录 | `task-back/verify-b14-slot-occupants.md` §二 2.2（占用者清单与控件形态）、§一（取证方式）、§四（复核触发） | 同文件 §三 3.1/3.2（已证实 / 未证实分列）+ `review-1.2.md` | 满足 |
| 2.2 | 结论为「全部同形」才迁移；本次未证实故不触发 | `design.md:311`（Decisions 1：已裁决方案 A 保留）；落地形态 = `ui-plus.module.css:12` 的 S2 未改动 | `verify-b14-slot-occupants.md` §3.3（触发条件不成立 + 记录结论=保留） | 满足 |
| 2.3 | 存在异形占用者/结论未证实时保留现选择器 | `ui-plus.module.css:12`（`button[class*='newSession']…`，未引入槽锚点） | `styles.spec.ts:161-170`（仍含 S2 完整串与 `button[class*='newSession']`） | 满足 |
| 2.4 | 保留时只命中展开态按钮本身，不命中内部文案节点与折叠态 | `ui-plus.module.css:12`（`button` 元素限定 + `:not()` 段） | `styles.spec.ts:214-222`（展开态命中按钮、`span` 文案不命中）+ `styles.spec.ts:224-227`（折叠态按钮不命中） | 满足 |
| 2.5 | 占用者集合变化后原结论失效、须重验 | `verify-b14-slot-occupants.md` §四 1–6（kind 变化 / 包裹层注册 / 槽 key 与锚点属性变化 / 默认 children 变化 / 宿主升级 / 本地 GUI 可登录后补做运行期 DOM 取证并按需求 2.6 重判分支） | 同文件 §四 + `design.md:51-52`（Revalidation Triggers 第 2 条） | 满足 |
| 2.6 | 宿主未渲染 `sidebar.session.action` 时保留且不报错 | `ui-plus.module.css:12`（S2 文本内零 `data-slot` 依赖，锚点缺失对该规则无影响） | `design.md:166`（Traceability 2.6：无需新探针）+ 静态比对：`grep data-slot` 在 S2 行 0 命中 | 满足 |
| 2.7 | 样式表与验证记录给出一致的选择 | `ui-plus.module.css:12`（保留支） | `verify-b14-slot-occupants.md` §3.3「需求 2.7」条 + `verify-cross-doc.md` 第 3 / 9 项 | 满足 |
| 3.1 | logo 行无替代锚点，保留现选择器 | `ui-plus.module.css:7`（`.armed [class*='logoRow']…`，本 spec 逐字未动） | `styles.spec.ts:161-170`（含 S3 完整串） | 满足 |
| 3.2 | 失效登记面为 logo 行单独成条、三要素齐备 | `docs/limits/ui-plus.md:15-17`（依赖=局部类名 `logoRow`；后果=静默失效、几何回上游；识别=DevTools 查 `_logoRow` 与 Computed 值） | 逐条核对 `limits:15-17` 三要素齐备、未与其它项合并 | 满足 |
| 3.3 | 上游改名/移动时不抛错、不阻断装载、仅静默失效 | `ui-plus.module.css`（纯静态表，无运行期 `querySelector`/throw 路径）；`styles.ts` 只切 `.armed` 类名，不按选择器探测 | `design.md:170`（Traceability 3.3：设计复核无 throw 路径）+ `design.md:288-295`（Error Handling）+ `limits:3`（静默失效总述） | 满足（静态证据） |
| 3.4 | 折叠态 logo 行修正不生效、rail 几何保持上游 | `ui-plus.module.css:7` 的 `:not([class*='collapsed'] *)` 段 | `styles.spec.ts:205-212`（展开态命中 / 折叠 rail 不命中）+ `verify-manual.md` §3.5（通过，映射 1.4、3.4：折叠 rail 55×900 与旧基线一致） | 满足 |
| 3.5 | 失效登记面按项分条、不合并概括 | `docs/limits/ui-plus.md:9`、`:12`、`:15`、`:18`、`:21`、`:24`、`:27`（「样式定位」7 条，一项一行） | 逐条计数（7 条，每条含依赖 / 失效后果 / 人工识别方式三要素；「配置与表单面」另 4 条各归其职（`limits:33` / `:36` / `:39` / `:42`）） | 满足 |
| 4.1 | 现状描述逐项列出仍依赖的局部类名与已改用的槽锚点，且与样式表一致 | `docs/projects/internal-contracts/ui-plus.md:15-19`（§1 选择器表三行，选择器列自述「逐字抄自 `ui-plus.module.css`」） | 脚本逐字比对：S1/S2/S3 三条以「选择器 + ` {`」形式在样式表命中，结果 `True / True / True` + `verify-cross-doc.md` 第 8 项 | 满足 |
| 4.2 | 保留项标未迁移，不得写作已迁移 | `internal-contracts/ui-plus.md:17`（logo 行「未迁移（无可替代的槽锚点…）」）、`:18`（New Session「未迁移（槽内占用者形态未证实…）」）、`:19`（脚部「已迁移（以宿主槽锚点定位）」） | `verify-cross-doc.md` 第 9 项（状态词逐项归属核对） | 满足 |
| 4.3 | 已迁移项不再把被替换的局部类名列为现行依赖 | `docs/limits/ui-plus.md:58`（「本包**不再依赖** `footArea` / `footerActions` 两个局部类名」——已替换语境）；`internal-contracts/ui-plus.md` 全文 0 次 | 计数：`footArea`/`footerActions` 在两文档现行依赖节 0 次；`limits` 各 1 次且语境为「不再依赖」；`(0,4,0)` 两文档 0 次 | 满足 |
| 4.4 | 两份文档对同一项的迁移状态与失效说法一致 | `docs/limits/ui-plus.md`（C3）+ `internal-contracts/ui-plus.md:15-25`（C4） | `verify-cross-doc.md` 一、逐项结论表 11 项（一致 10、不一致已修 1、悬空差异项 0） | 满足 |

**未满足项汇总（0 条）**：无。此前的 5 条（`1.1`、`1.4`、`1.5`、`1.6`、`3.4`）缺的是运行期冒烟与实机目视证据，现已由隔离 DSH 实例补做并全部通过（`verify-manual.md` §二 / §四）；其实现位与自动断言原本即绿，故不存在实现缺口。覆盖统计：**23 满足 / 0 待人工**。其余两条无专用用例的需求（`2.6`、`3.3`）以「选择器文本零锚点依赖」与「静态表无 throw 路径」的静态证据 + design 的显式判据满足，已在表中注明「静态证据」。

## 五、跨任务一致性核对（同一选择器契约的四处表述）

核对对象四处：**(a)** 样式表 `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css`；**(b)** 测试 `packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts`；**(c)** 失效登记面 `docs/limits/ui-plus.md`；**(d)** 现状描述 `docs/projects/internal-contracts/ui-plus.md` §1；并对照 **(e)** `task-back/verify-b14-slot-occupants.md` 的保留支结论。

| # | 契约点 | (a) 样式表 | (b) 测试 | (c) 登记面 | (d) 现状描述 | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **S1** 脚部槽锚点选择器全串 | `:23` `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)` | `:13` 常量 `FOOTER_SLOT_SELECTOR` + `:178` 断言「`.armed ` + 该串」 | `:9` 反引号内同一串作定位依据 | `:19` 选择器列逐字同串 | **一致**（脚本逐字比对 `True`） |
| 2 | **S2** New Session 选择器 | `:12` `.armed button[class*='newSession']:not(...)` | `:11` 常量 `NEW_SESSION_SELECTOR` + `:168`/`:169` 断言含 S2 与 `button[class*='newSession']` | `:12` 以依赖点 `button[class*='newSession']` 表述（不抄全串） | `:18` 选择器列逐字全串 | **一致**（口径差异非矛盾：C3 只记依赖与后果，选择器文本真源在样式表，见 design C3/C4 职责划分） |
| 3 | **S3** logo 行选择器 | `:7` `.armed [class*='logoRow']:not(...)` | `:10` 常量 `LOGO_ROW_SELECTOR` + `:167` 断言含 S3 | `:15`/`:16` 以依赖点 `[class*='logoRow']` 表述 | `:17` 选择器列逐字全串 | **一致**（同一口径差异说明同上） |
| 4 | 折叠态排除段 `:not([class*='collapsed'] *)` | 三条规则各 1 处，共 **3 处**（实测计数 3） | `:188-191` 断言 `.armed ` 前缀恰 3 处；`:177-181` 断言脚部含该段 | `:18`「三条规则都靠 `:not([class*='collapsed'] *)` 排除」 | `:17-19` 三条各含该段、`:27-28` 说明折叠态不匹配 | **一致** |
| 5 | 迁移状态三元组（脚部=已迁移 / New Session=未迁移 / logo=未迁移） | S1 / S2 / S3 实际形态如上 | 三条断言分别锁 S1、S2、S3 | 脚部以「定位依据＝槽锚点」表达已迁移；`:12`、`:15` 明写「未迁移」；全文「已迁移」0 次、「已修复」0 次 | `:19` 已迁移、`:18` 未迁移、`:17` 未迁移 | **一致**（不存在一处已迁移、一处未迁移） |
| 6 | 旧局部类名 `footArea` / `footerActions` 残留 | **0 次** | 仅作反向断言字面量与探针 DOM 的宿主类名（`:184-185`、`:233`、`:240`、`:246`、`:248`），非现行依赖 | **各 1 次**，均在 `:58`「本包**不再依赖**…」语境 | **0 次** | **一致**（无现行依赖残留；`(0,4,0)` 两文档 0 次） |
| 7 | 标签限定（`button` 只在 New Session 上） | S2 含 `button`、S3 不含元素限定 | `:168-169` 断言含 `button[class*='newSession']` | `:21-23` 已修为「New Session = `button`（logo 行规则不带标签限定）」并补「logo 行只按局部类名匹配」 | `:17` logo 行无 `div`、`:18` New Session 含 `button` | **一致**（任务 4.3 的唯一失配已就地修掉并回填 `verify-cross-doc.md`） |
| 8 | 规则条数 / 声明条数 | 规则 **3** 条（选择器行 `:7`、`:12`、`:23`）、声明 **7** 条（2 + 3 + 2） | `:188-191` 断言规则 3；`:161-170` 断言既有五条声明文本（不等于总声明数） | `:49`「五条几何与槽排布修正」（记的是修正项数） | 未写总条数，逐行列出各自声明（2 / 3 / 2） | **一致**（实物与文档表述互不矛盾；**规格侧** `design.md:216`「声明条数恒为 5」与实物 7 条不符，见第八节勘误） |
| 9 | 特异度数字 | 语义由选择器形态决定 | — | 未写特异度数字 | `:27` logo **(0,3,0)** / New Session **(0,3,1)** / 脚部 **(0,3,0)** | **一致**（与实物计算一致：S2 多一个 `button` 元素选择器故第三位 +1；**规格侧** `design.md` C1 表 S2 写 (0,3,0)，见第八节勘误） |
| 10 | 保留支结论 ↔ 样式表 ↔ 文档标注 | `:12` S2 未改动（未引入槽锚点） | `:161-170` 仍断言 S2 存在 | `:12` 标注「未迁移」 | `:18` 标注「未迁移」 | **一致**（`verify-b14-slot-occupants.md` §3.3「记录结论=保留」三方对齐，需求 2.7 成立） |

**核对结论**：10 项全一致，**0 处偏差**。仅两处属**规格侧勘误**（`design.md` 的声明条数、S2 特异度），既不影响实现契约，也不落在本 spec 的代码/正式文档面，按派发边界不在本票私改，登记于第八节。

## 六、设计端到端对齐核对

### 6.1 五个组件（C1–C5）的落点

| 组件 | design 定义 | 代码/文档落点 | 核对结果 |
| --- | --- | --- | --- |
| **C1 样式规则集** | 三条规则的选择器与声明；契约＝选择器集合 S1/S2/S3 | `ui-plus.module.css:7`（S3）、`:12`（S2）、`:23`（S1）；声明 7 条 | 三条规则各 1 个选择器、全部带 `.armed` 前缀、零 `!important`、零硬编码 hash、折叠态统一 `:not()` 段，与 C1 职责逐条相符 |
| **C2 激活作用域** | `.armed` 开关与整表失效；`styles.ts` 不改 | `styles.ts:11`（`ARMED_CLASS = css.armed`）、`:16`（`classList.toggle`）、`:20-30`（apply 期挂载）、`:33`（命令式同步）——本 spec 提交集合**未触碰**该文件 | 相符：关闭态摘类名 → 三条规则整体失效（`styles.spec.ts:113-157` 四例） |
| **C3 失效登记面** | `docs/limits/ui-plus.md` 整份；按项分条、每行三要素、不合并概括；同文件「已知功能缺口」就地改正取值来源文件 | `limits:9`、`:12`、`:15`、`:18`、`:21`、`:24`、`:27`（样式定位 7 条）；`:49` 取值来源已写 `src/client/behaviors/ui-plus.module.css`；`:31-45` 配置与表单面 4 条（`:33` / `:36` / `:39` / `:42`）各归其职 | 相符：7 条各含依赖/后果/识别方式三要素；无一条概括覆盖多项；未引入宿主落位类子句 |
| **C4 选择器现状描述** | `internal-contracts/ui-plus.md` §1 表格字段固定为「目标 / 选择器 / 迁移状态 / 声明」 | `:15-19` 表头与三行；`:21-25` 脚部两条理由；`:27-30` 特异度、零 hash、总控 | 相符：字段与 design 契约一致；未迁移项显式标注；未抄录失效后果（只 `:25` 引用 C3） |
| **C5 占用者验证记录** | 落点 `task-back/verify-b14-slot-occupants.md`，必含取证方式 / 清单与形态 / 结论 / 复核触发四段 | §一 取证方式、§二 占用者清单、§三 结论（含 3.1 已证实 / 3.2 未证实分列）、§四 复核触发条件 1–6 | 相符：四段齐备；结论写「未证实」并把未证实项单列；写明该项在 C3/C4 标未迁移（§3.3） |

### 6.2 三条选择器契约（S1/S2/S3）

| 记号 | design 契约（C1 表） | 代码落点 | 迁移状态 | 特异度核对 |
| --- | --- | --- | --- | --- |
| S1 | `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)` | `css:23` | 已迁移 | (0,3,0)：`.armed` + `:has()` 内属性 + `:not()` 内属性 —— 与 design **(0,3,0)** 相符 |
| S2 | `.armed button[class*='newSession']:not([class*='collapsed'] *)` | `css:12` | 未迁移（保留支） | 实物 **(0,3,1)**（多一个 `button` 元素选择器）；design 表写 (0,3,0) → **规格侧勘误**，`internal-contracts:27` 已按实物记 (0,3,1) |
| S3 | `.armed [class*='logoRow']:not([class*='collapsed'] *)` | `css:7` | 未迁移 | (0,3,0) —— 与 design 相符 |

三条契约在代码与文档中**均有落点**，且文本逐字一致（见第五节脚本比对）。

### 6.3 File Structure Plan 与实物对照

| design 计划项 | 实物 | 核对 |
| --- | --- | --- |
| `src/client/behaviors/ui-plus.module.css`（唯一改动点：规则 3 换选择器） | 提交集合内改动 1 处：仅 `:18-22` 注释就地改写 + `:23` 选择器替换；声明行与规则 1/2 逐字未动 | 相符（`git diff` 已核） |
| `src/client/behaviors/styles.ts`（不改） | 提交集合 28 个文件里**不含**该文件 | 相符 |
| `tests/client/behaviors/styles.spec.ts`（换断言 / 探针分档 / 等价探针 / 反向断言） | `:13` 新常量、`:15` 等价形态、`:57` 与 `:60` 两个独立布尔、`:177-181` 新断言、`:183-186` 反向断言、`:229-243` 等价探针、`:245-249` 提问框反例 | 相符 |
| `docs/limits/ui-plus.md`（按项分条 + 就地改正） | 已按 7 条重写；`:49` 取值来源就地改正 | 相符 |
| `docs/projects/internal-contracts/ui-plus.md`（§1 表 + 未迁移标注 + 特异度 + 取值来源） | `:15-19` 表、`:17`/`:18` 未迁移、`:19` 已迁移、`:27` 特异度、`:30` 取值来源 | 相符 |
| `task-back/baseline.md` | 存在（1.1） | 相符 |
| `task-back/verify-b14-slot-occupants.md` | 存在（1.2，116 行） | 相符 |
| `task-back/verify-manual.md` | 存在（4.2，五项全「通过」——原「未做」，已由隔离 DSH 实例补做） | 相符 |
| `task-back/verify-cross-doc.md` | 存在（4.3，11 项） | 相符 |
| `task-back/validate-full.md` | 存在（本文件，5.1 产物） | 相符 |
| design 未列的实现期评审产物 | `impl-*.md`、`review-*.md`（逐票各一份实现与评审记录，份数随 5.2/5.3 继续增加，此处不计数）、`verify-4.1.md` | **相符**：属评审链路（每票 impl + review）与 4.1 证据，非越界；design 的目录清单只列「新增四份实现期证据」的必需项 |

## 七、边界审计

### 7.1 改动面（审计口径）

审计以**本 spec 的 9 个 `feat(20261231-ui-plus-selector-migration)` 提交**相对其首个父提交的 diff 为口径（而非对 `master` 的 diff——本分支基点本身已含同批其它 spec 的既有提交，用它算改动面会把他人工作算进来）：

| 面 | 文件数 | 明细 |
| --- | --- | --- |
| 源码 | 1 | `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css`（+4 / −4，仅规则 3 的选择器与其注释就地改写） |
| 测试 | 1 | `packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts`（+32 / −21：换常量与断言、拆两个支持探测布尔、新增等价探针与反向断言、退役旧脚部断言） |
| 正式文档 | 2 | `docs/limits/ui-plus.md`、`docs/projects/internal-contracts/ui-plus.md` |
| 规格面 | 1 | 本 spec `tasks.md`（只勾选任务状态） |
| 证据 | 23 | `task-back/` 下 baseline / impl-* / review-* / verify-*（口径：截至任务 4.3 的 9 个 `feat(20261231-ui-plus-selector-migration)` 提交范围内的份数；5.1 新增的本文件与 `impl-5.1.md` 尚未提交，不计入该数） |
| **合计** | **28** | 1229 insertions / 76 deletions |

本轮（任务 5.1）另新增 `task-back/validate-full.md` 与 `task-back/impl-5.1.md`，未改动上述任何文件。

### 7.2 逐项对照 Boundary Commitments

| design 声明 | 实测 | 判定 |
| --- | --- | --- |
| **Owns**：样式表 3 条规则的选择器集合 | 只改第 3 条，规则 1/2 逐字未动 | 在界内 |
| **Owns**：B-14 占用者验证记录及结论一致性 | 新增 `verify-b14-slot-occupants.md`，结论=保留，样式表 S2 未动 | 在界内 |
| **Owns**：`docs/limits/ui-plus.md` 全文（登记面 + 已知功能缺口改正） | 已改，且「取值来源」就地改正 | 在界内 |
| **Owns**：`docs/projects/internal-contracts/ui-plus.md` §1 | 已改 §1 表与同节特异度/总控表述 | 在界内 |
| **Out**：声明取值与视觉形态（几何、行距、折叠基线） | 声明值逐字未变（`flex-direction: column` / `gap: 4px` 等 7 条原样） | 未越界 |
| **Out**：宿主槽机制与其稳定性承诺 | 未改任何宿主/`app.asar`/槽定义；仅只读取证 | 未越界 |
| **Out**：其它包的槽注册与样式、`dsh-cost-panel` 余额条 | 提交集合内 `packages/` 只有 `dsh-ui-plus` 一个包；全量测试中 `dsh-cost-panel` 用例全通过未被触碰 | 未越界 |
| **Out**：测试框架与门禁形态、版本号与发版、README 文案 | 提交集合内无 `package.json` / `README` / `CHANGELOG` / `scripts/` / `.repo-lint.yaml` 改动 | 未越界 |

### 7.3 跨 spec 与共享面

- 未修改任何其它 spec 目录（含同批 `20261231-config-shared-shell-fixes` / `docs-ledger-corrections` / `security-criteria-guards`）。
- 5.1 票内未安装 / 卸载任何**共享** profile 插件、未覆盖共享构建产物、未执行安装脚本；本票只读跑命令 + 写两份 task-back 文件。此后收口补做在隔离 `DSH_HOME`（`/tmp/dsh-uiplus-verify-home`）内安装与启动，不触碰共享 profile 与共享构建产物。
- 未 `git commit`（工作区新增两份未提交文件）。
- 文档内路径一律用 `~/…` 或仓内相对路径，无本机绝对路径。

## 八、规格侧勘误登记（不影响实现契约）

三条规格面勘误：前两条已在任务 3.2 / 4.2 证据中登记、本票复核确认仍然存在，第 3 条由 5.1 评审补充。**按边界不私改 `design.md` / `research.md`**，只在此登记：

| # | 规格面表述 | 实物 | 影响面 | 承接 |
| --- | --- | --- | --- | --- |
| 1 | `design.md:216`「规则条数恒为 **3**、声明条数恒为 **5**」 | 规则 3 条 ✓；声明 **7** 条（logo 行 2 + New Session 3 + 脚部 2） | 仅规格描述数字；样式表、测试（`:161-170` 断言既有五条声明文本，未声明「总数为 5」）与两份文档（`contracts:17-19` 逐行 2/3/2）均按实物 | 已由 `impl-3.2.md` / `impl-4.2.md` 登记；建议后续规格修订票一次性改正 |
| 2 | `design.md` C1 契约表与 `research.md` 把 **S2** 特异度写成 **(0,3,0)** | 实际 **(0,3,1)**（`.armed` + `button` + `[class*=…]` + `:not()` 内属性；第三位含 1 个元素选择器） | 仅规格描述；`internal-contracts:27` 已按实物写 (0,3,1)，design 同节 Implementation Notes 里「S1 特异度比旧规则低一级 (0,4,0)→(0,3,0)」的 S1 数字本身正确 | 同上 |
| 3 | `design.md:129`（Modified Files）「§1 选择器表**第 5 行**改为槽锚点形态并标注已迁移，**第 3/4 行**标注未迁移」 | 该表述沿用迁移前的 1–5 编号列表口径；现行 §1 已按 design C4 的表格契约改为**三行表**（`internal-contracts/ui-plus.md:15-19`，不存在「第 5 行」） | 仅规格侧编号口径，代码与两份文档的迁移状态判定不受影响 | 本票登记（FYI） |

三条勘误都不改变任何选择器文本、声明值或迁移状态判定，故不影响第五节的一致性结论与本文件的需求覆盖结论。

## 九、可复跑命令（从本 worktree 根执行）

```bash
# 1) 全量测试（串行；--maxWorkers=1 会正确下发给各包 vitest）
pnpm -r --workspace-concurrency=1 test --maxWorkers=1 > /tmp/final-test.log 2>&1; echo RC=$?; tail -n 30 /tmp/final-test.log

# 2) 全量门禁（15 项）
pnpm check:all > /tmp/final-check-all.log 2>&1; echo RC=$?; tail -n 25 /tmp/final-check-all.log

# 3) 单包定点复核（本 spec 直接触碰的面）
pnpm -C packages/dsh-ui-plus test --maxWorkers=1
pnpm -C packages/dsh-ui-plus typecheck
```

预期读数：命令 1 `RC=0`（9 包 / 307 文件 / 6267 用例）、命令 2 `RC=0`（`check:all 通过（15 项）`）、命令 3 均 `RC=0`（9 文件 / 106 用例）。前置：依赖已在 1.1 安装（本 worktree 不再重复安装）。

## 十、证据清单

| 证据 | 路径（相对本 spec 目录） | 用途 |
| --- | --- | --- |
| 全量测试日志 | `/tmp/final-test.log`（仓外临时目录，不入仓） | 第二节读数来源；末行 `RC=0` |
| 全量门禁日志 | `/tmp/final-check-all.log`（仓外临时目录，不入仓） | 第三节读数来源；末行 `RC=0` |
| 依赖与包级基线 | `task-back/baseline.md` | 4.1 比对基准 |
| 包级测试与类型检查 | `task-back/verify-4.1.md` | 4.1 双绿读数 |
| B-14 占用者验证记录 | `task-back/verify-b14-slot-occupants.md` | 需求 2.1–2.7 主证据 |
| 实机目视逐项结论 | `task-back/verify-manual.md` | 五项全部「通过」（隔离实例）= 需求 1.1 / 1.4 / 1.5 / 1.6 / 3.4 的运行时证据；原始读数 `/tmp/ui-plus-verify-measurements.md` |
| 文档交叉核对 | `task-back/verify-cross-doc.md` | 需求 4.3、4.4 主证据 |
| 本文件 | `task-back/validate-full.md` | 5.1 覆盖矩阵与三值结论 |
| 逐票实现/评审记录 | `task-back/impl-*.md`、`task-back/review-*.md` | 各票变更摘要与评审裁决 |

**声明**：§二 / §三 的读数来自本会话实际执行的命令（日志路径如上）；§四 中五项实机目视读数来自 `task-back/verify-manual.md` 记录的隔离实例实测（原始读数 `/tmp/ui-plus-verify-measurements.md`），未以「测试通过」替代运行期证据。

总退出码：0
