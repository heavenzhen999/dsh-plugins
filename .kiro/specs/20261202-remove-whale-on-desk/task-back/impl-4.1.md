---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

# 4.1 四处条款举例改写为存活对象

口径依据：`task-back/known-residuals.md` 的「**时间性读数保持原值，空间性指称必须可解析**」。四处举例属**空间性指称**（指向某个对象的坐标），对象已删则坐标打空，必须改正指向；四处都不含时间性计数，故本任务不触碰任何计数与历史取值。

改动面：**3 个文件 / 4 个 hunk / 4 处举例**（任务卡的验收行写「只应出现这 2 个文件」，与四处所在文件数不符——A 在 `2-common-跨包共享与复制.md`，B/C 在 `1-client-locales与样式.md`，D 在 `2-common-插件包骨架.md`，合计 3 个；见 CONCERNS 第 1 条）。条款编号、判据实现（`scripts/**`）、结论句、`docs/limits/**`、`docs/规范维护.md`、`packages/**`、`.kiro/specs/**`（本 spec 目录除外）全部未动。

## 四处改写

### A. `docs/standards/2-common-跨包共享与复制.md:36`（`R-2-CM-SHARE-2`）

- **改前对象**：`packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts` 与 `packages/dsh-whale-on-desk/src/client/contracts/slot-contract.ts`，判句为「是卡常量模块，与登记组内的座位文件不同形态」。
- **改后对象**：`packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts`（卡常量模块）与 `packages/dsh-cost-panel/src/client/contracts/slot-contract.ts`（登记组内的座位文件），判句改为「同名不同内容，不同形态即不构成镜像组」。
- **同形态依据**：本条的判据对象是「**同一包根相对路径 + 去注释空白后文本逐字相同**」构成的镜像组。改后的两份文件包根相对路径同为 `src/client/contracts/slot-contract.ts`（同名成立），归一化后文本不同（不同内容成立），正是本条要排除的「同名不同内容」。用 `scripts/lib/share-scan.mjs` 的 `mirrorGroups()`（判据同源归一化）实跑：`slot-contract.ts` 的镜像组只有 cost-panel / git-worktree / open-in-editor / session-notification 四包，**figma-mcp 不在组内**——即两份文件确实不构成镜像，结论与原句一致。
  - 原句把两个「卡常量模块」并举；存活包里已没有第二份卡常量模块（`grep SETTINGS_CARD_ORDER` 只剩 figma-mcp 的 `slot-contract.ts`），故新句把 figma-mcp 一侧保留为「卡常量模块」、替代对象一侧如实写成「登记组内的座位文件」。**只改了指称与因此必须成立的形态定语，结论（不算镜像、不在判据对象里）未变**。
- **存在性核验**（`impl-4.1.log` §1）：
  - `ls -l packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts` → 存在（779 B）；`ls -l packages/dsh-cost-panel/src/client/contracts/slot-contract.ts` → 存在（2092 B）。
  - `test -e` 两条均 `exist:`，无 `MISSING:`。
  - `md5 -q` = `137e2eb57cb2e7e632f861da788dbe12` ≠ `c8e8d9342009ad4d394864ecb4c64662`（内容不同）。
- **4.2 是否需要换实测消息**：不需要。本条举例不含实测消息（是定义句＋反例对象），无消息文本。

### B. `docs/standards/1-client-locales与样式.md:28`（`R-1-CL-I18N-2` 负例复验）

- **改前对象**：删 `dsh-whale-on-desk` 的 `CARD_EN` 侧 `[KEY.birthdayPlaceholder]`，报 `…en 有而 zh 缺的键：settings.birthday.placeholder`。
- **改后对象**：删 `dsh-ui-plus` 的 `zh` 侧 `[KEY.enabledLabel]`，报 `…en 有而 zh 缺的键：settings.enabledLabel`。
- **同形态依据**：原对象是「某个存活包 `src/client/i18n/index.ts` 里一个用计算键 `[KEY.x]` 写的字典条目，删一侧即可注入」。改后对象同形——`dsh-ui-plus` 的 `KEY` 常量对象里 `enabledLabel: 'settings.enabledLabel'`（:38），`zh` 侧 :67 与 `en` 侧 :82 各持一条 `[KEY.enabledLabel]`，两侧都有 → 删任一侧都能造出单向缺键且可原地还原；键是点分 `settings.*` 形态，与原名同族。
- **为什么选 `zh` 侧而不是 `en` 侧**：① 保留句子里「en 有而 zh 缺」这个方向词不变（删 `zh` 侧 → `en` 有而 `zh` 缺，见 `scripts/check-repo.mjs:2741-2743` 的 `extraInEn` 分支）；② 顺带核出一处旧记录的内部矛盾：`git show 3d6550c6^:packages/dsh-whale-on-desk/src/client/i18n/index.ts` 显示该包 `zh = { ...CARD_ZH, ...OVERLAY_ZH }`（:192）、`en = { ...CARD_EN, ...OVERLAY_EN }`（:301），**删 `CARD_EN` 侧只会得到「zh 有而 en 缺」**，与旧记录写的「en 有而 zh 缺」相反。选 `zh` 侧可使新句与新对象自洽，也避免把旧记录的这处不一致原样带到新对象上。
- **存在性核验**（`impl-4.1.log` §2）：`ls -l packages/dsh-ui-plus/src/client/i18n/index.ts` → 存在（4591 B）；`grep -n enabledLabel` 见 `:38` 定义、`:67` zh 条目、`:82` en 条目（两侧俱全）。
- **4.2 是否需要换实测消息**：**需要**。消息文本 `R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel` 是**按判据模板静态推导**、未实测：模板取自 `scripts/check-repo.mjs:2743`（原文逐字），键名取自 `KEY.enabledLabel` 的取值（`dictKeySet` 对 `[KEY.x]` 按 `KEY` 取值还原，见 :2657-2684）。**这是本任务唯一一处超出「只改包名」的改动**：若按任务说明把旧消息原文（含 `settings.birthday.placeholder`，那已删包的键名）原样保留，该句会变成「dsh-ui-plus 删 zh 侧 enabledLabel → 报 birthday.placeholder」的不可复现断言，与需求 4.1「任何人都能按条款当场复验」直接冲突，故只替换了消息里属于对象指称的那一个 token，其余字符与判据模板逐字相同。**请 4.2 实跑后用真实输出替换/确认**。

### C. `docs/standards/1-client-locales与样式.md:58`（`R-1-CL-I18N-5` 边界第一类）

- **改前对象**：`dsh-whale-on-desk/src/client/components/overlay.tsx` 的 `HOVER_CARD_STYLE` / `BUBBLE_STYLE`。
- **改后对象**：`dsh-plugin-shared/src/client/components/base/select.tsx` 的 `LABEL_STYLE` / `CHEVRON_STYLE`。
- **同形态依据**：该边界的判点是「`style={CONST_OBJECT}` 是**变量引用**、不是 JSX 处的对象字面量，故不在 `dsh(no-inline-style)` 判定面内」，并补一句「其属性值全为字面量」。改后对象逐项同形：`const LABEL_STYLE: CSSProperties = {…}`（:88）与 `const CHEVRON_STYLE: CSSProperties = {…}`（:98）是模块级常量；使用处为 `<span style={LABEL_STYLE}>`（:152）与 `<span style={CHEVRON_STYLE}>`（:153），是纯变量引用；两个常量的属性值全为字符串/数字字面量（`flex: '1 1 auto'`、`minWidth: 0`、`overflow: 'hidden'`…；`display: 'inline-flex'`、`flex: 'none'`、`alignItems: 'center'`），无标识符、成员访问或调用。补充证据：`pnpm lint` 覆盖 `packages`（`package.json` 的 lint 脚本 `oxlint … packages scripts`），这两处在每日绿的门禁下长期不报，反证「变量引用不在判定面内」成立。
- **存在性核验**（`impl-4.1.log` §3）：`ls -l packages/dsh-plugin-shared/src/client/components/base/select.tsx` → 存在（6407 B）；`grep -n 'LABEL_STYLE\|CHEVRON_STYLE'` 命中 :88 / :98（定义）与 :152 / :153（使用）；`sed -n '88,98p'` 抄出属性值，全部字面量。
- **4.2 是否需要换实测消息**：不需要。本条举例不含实测消息（边界说明句）。

### D. `docs/standards/2-common-插件包骨架.md:131`（`R-2-CM-PKG-8` 负例复验，两处形态那一半）

- **改前对象**：`dsh-whale-on-desk` 只删 `dsh.client`（保留 `src/client/` 与 `exports["./client"]`）→ `packages/dsh-whale-on-desk: R-2-CM-PKG-8: …存在 src/client/ 目录、exports 存在 ./client 键…`（一次合并报出两处）。
- **改后对象**：`dsh-session-notification`，消息前缀相应改为 `packages/dsh-session-notification: …`。**同句的另外两半不动**：`dsh-open-in-editor` 的「单键形态」与 `dsh-plugin-shared` 的「共享库例外零命中」反例。
- **同形态依据**：两处形态的成立条件是包同时具备「声明 `dsh.client`」「`src/client/` 目录」「`exports["./client"]` 键」三处——只删 `dsh.client` 后，`check-repo.mjs` 的 `checkNodeSideForm()`（:268-282）因 `!hasClientHalf(pkg.pkg)` 入档，`hasDir` 与 `hasKey` 同时为真，两处被并进同一条消息（`found.push` 顺序为目录在前、导出键在后，与原消息顺序一致）。改后对象逐项核过：`package.json` 的 `dsh.client` 存在（`platform: web` 六项 inject）、`src/client/` 目录存在、`exports["./client"]` 存在于（`types` + `default` 双键）；此外 `src/client/index.ts` 也在（反向分支要求的入口齐备）。选它而不选其它七个双侧包：包体量小、且与本句另两半所用的 `dsh-open-in-editor` / `dsh-plugin-shared` 不重复，避免一句话里三个例子撞包。
- **存在性核验**（`impl-4.1.log` §4）：`ls -d packages/dsh-session-notification/src/client/` → 存在；`ls -l …/src/client/index.ts` → 存在（20147 B）；`node -e` 读 `package.json` → `dsh.client` 非空、`exports["./client"]` 非空。改写后的三个包名（`dsh-session-notification` / `dsh-open-in-editor` / `dsh-plugin-shared`）均在 `packages/` 下存在。
- **4.2 是否需要换实测消息**：**需要（仅确认，不需改写口径）**。消息文本除包名前缀外与 `check-repo.mjs:268-282` 的模板逐字相同，包名前缀是模板里的 `packages/${pkg.dir}` 动态位——属**机械替换**、非新撰写；但本步未实跑，**请 4.2 注入一次并用真实输出核对**（尤其核对两处的顺序与标点）。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.1
- TASK_BRIEF: 把四处条款举例从已删包改为存活包与存活文件路径；只换指称、不改结论/条款编号/判据实现；逐处做存在性核验；不改包、不改 limits、不改历史面；不提交。
- FILES_CHANGED:
  - `docs/standards/2-common-跨包共享与复制.md`（:36，1 处）
  - `docs/standards/1-client-locales与样式.md`（:28、:58，2 处）
  - `docs/standards/2-common-插件包骨架.md`（:131，1 处）
  - `.kiro/specs/20261202-remove-whale-on-desk/task-back/impl-4.1.md`、`impl-4.1.log`（本回执与证据，新建）
- REQUIREMENTS_CHECKED: 4.1
- DESIGN_CHECKED: `design.md` 的「规则面（C5、C6）」整段（只换举例与计数、条款编号/判据零改动；每处负例复验须可重放）；`tasks.md` 4.1 / 4.2 两条；`requirements.md` 需求 4（4.1–4.3）；`docs/standards/README.md` 的条款族与判据位置（`R-1-CL-I18N-`、`R-2-CM-PKG-`、`R-2-CM-SHARE-`）；`task-back/known-residuals.md` 的时间性/空间性口径。
- RED_PHASE_OUTPUT: 不适用（条款正文改写，无测试可先行）
- TESTS_RUN:
  - `grep -rIn -i 'whale' docs/standards` → 零命中（RC 1）
  - `git status --porcelain -- docs/standards` → 3 个文件（`1-client-locales与样式.md`、`2-common-插件包骨架.md`、`2-common-跨包共享与复制.md`）
  - `git diff -U0 -- docs/standards | grep -E '^[-+]#{2,3} '` → 空（条款标题/编号零改动）
  - `git status --porcelain -- scripts` → 空（判据实现零改动）
  - `pnpm check:standards` → RC **0**（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）
  - `pnpm check:all` → RC **0**（9 项全过：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
  - 判据同源实算：`mirrorGroups()` 输出（见 log §1），用于证明 A 的「同名不同内容」成立
- CONCERNS:
  1. **验收行的文件数与实况不符**：任务卡与本任务说明都写「`git status --porcelain -- docs/standards` 只应出现这 2 个文件」，但四处举例分布在 **3 个** 文件里（A 在跨包共享与复制、B/C 在 1-client-locales与样式、D 在插件包骨架）。按四处所指位置改写，必然是 3 个文件 / 4 个 hunk；没有多改任何文件（`docs/standards` 下其余文件零改动）。
  2. **B 的消息文本是静态推导、非实测**（唯一一处超出「只改包名」的改动，理由见上）。请评审确认这个取舍；4.2 实跑后以真实输出为准。
  3. **D 的 4.2 注入预计会多出 `R-1-CM-RT-4` 一条**（静态预测，未实测）：`scripts/check-repo.mjs:773-781` 对「无 `dsh.client` 且 `tsdown.config.ts` 存在」的包，若配置里没有 `client: false` 就报「纯 Node 侧包未传 `client: false`」，而存活包的 8 份 `tsdown.config.ts` 全都只传 `packageName`（`clientArg === null`）→ 只删 `dsh.client` 会同时命中 PKG-8 与 RT-4。文档句「报 `R-2-CM-PKG-8: …`（一次合并报出两处）」仍字面成立（PKG-8 确实一次报出两处），但 4.2 的复验记录不该声称「只报这一条」。**建议 4.2 照实记两条命中**，或在记录里注明 RT-4 为连带命中。
  4. **B 的注入会使 `tsc` 变红**：`dsh-ui-plus` 的 `zh` / `en` 两侧都用 `satisfies Record<UiPlusKey, string>` 锁键集，删任一键都会在 typecheck 报缺键。这是判据设计使然（该形态下任何包都如此），故 4.2 的注入只应跑 `pnpm check:repo`（文档里的「退出码 1」也是指它），不要跑 `check:all`；还原必须逐字（建议注入前 `md5` 存档、还原后比对）。
  5. **并发风险提示**：本 worktree 当前还有其它未提交改动（`docs/limits/plugin-shared.md`、`docs/limits/ui-plus.md`、`docs/规范维护.md`、`.kiro/steering/roadmap.md` 等，均非本任务所为），任务 4.3 可能正在同一 worktree 上作业。本任务**未做任何临时注入**（B/D 的消息均为静态推导而非实测），正是为避免在共享工作区里制造中间态红门禁、或与 4.3 的 `docs/limits/ui-plus.md` 撞车；4.2 若要在同一 worktree 做注入，需先与 4.3 至少串行，并在注入前后各跑一次基线。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 无（4.1 的四处改写、存在性核验、零命中读数、两条门禁 RC 均已在回执与 log 内）
