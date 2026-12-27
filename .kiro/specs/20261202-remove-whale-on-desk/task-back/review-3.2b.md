---
STATUS: APPROVED
TASK: 3.2 (round 2)
---

## D1 闭合判定

**闭合。** 恢复块与 HEAD 逐字节一致，不是「手抄得像」：

- 取当前 `research.md:55-64`（`## 架构模式评估` 起至 `## 设计决策` 后的空行）与 `git show HEAD:` 的 `:68-77` 比对：`cmp` 无差异，两侧 md5 同为 `ed6435d1…`，444 bytes == 444 bytes。A/B/C 三行方案与「**采纳**」标记原样在。
- 结构复原：改后标题序列与 HEAD **只差两处 whale 小节**（`### whale \`birthday\` 的默认值归属`、`### \`whale\` 的 \`t\` 签名`，均为该包专属内容）；`## 架构模式评估`(55) → `## 设计决策`(63) → `### 决策 1`(65) 重新成链，5 条决策回到「设计决策」之下；无重复块，恢复块内 `whale` 命中 0。
- **方案 B 行 `1.8` 的删除判为正当**：对该行做字符级 diff，全行唯一的改动是 `delete '/1.8'`；需求 1.8 整条是 `dsh-whale-on-desk` 设置卡的迁移条目（`requirements.md` 该项已随删包整条消失，删后编号留 8 号空位、不重排），保留该指针反而会成为指向不存在需求的悬空坐标。同行 1.1/1.4/1.5/1.6 均仍存在，未误删。
- 方案 B 的其余字句（「只迁 2 个全标量包」「其余 4 包」「4 包未迁」）属删包前的实测计数，按主控口径保持原值，不判缺陷（见 FYI-1）。

## D2 闭合判定

**闭合。** 30 处逐条给结论（下表按本轮编号；impl 清单 #26–#31 对应本表 25–30，impl #25 即 D4，单列于下节）：

| # | 位置（改后） | 改前 → 改后 | 结论 |
| --- | --- | --- | --- |
| 1 | `20261103-spec-config-face-split/tasks.md:72` | `_Depends: …, 2.5, 2.6` → `…, 2.5` | 闭合（纯坐标；2.6 块已删） |
| 2 | `…face-split/tasks.md:182` | 「任务 2.6：」标签删，教训正文留；`dsh-whale-on-desk/src/index.ts` → 「包根 `src/index.ts`」 | 闭合（主控裁决①；正文事实未减，仅去包坐标） |
| 3 | `…face-split/tasks.md:183` | 同上（JSDoc 教训条） | 闭合（同上） |
| 4 | `…face-split/tasks.md:189` | 删「解法与 2.6 一致」 | 闭合（纯坐标；破折号后的解法表述自足） |
| 5 | `…face-split/design.md:113` | 「必须带包名，否则无法证明 2.5 与 2.6 不重叠」→「…各包之间不重叠」 | 闭合（坐标泛化，结论「边界名必须带包名」保留） |
| 6 | `20261026-spec-standard-comments/design.md:539` | C-B6 前置 `C-B5` → `C-B4` | 闭合（独立核实见下） |
| 7 | `…comments/design.md:551` | 删「C-B4 与 C-B5 相差 1 块，二者互不依赖…」半句 | 闭合（纯坐标，保留「批次顺序按候选块体量降序」） |
| 8 | `…comments/tasks.md:340` | 删读数链「C-B5 后 61 / 0」 | 闭合（主控裁决③） |
| 9 | `…comments/tasks.md:346` | 「后续批次（C-B5…C-B10）」→「（C-B6…C-B10）」 | 闭合 |
| 10 | `…comments/tasks.md:432` | 删「C-B5 ×3」枚举项，**21 / 8 两总数原样** | 闭合（枚举项；计数按口径留原值，FYI-1） |
| 11 | `20261026-spec-standard-types/tasks.md:3` | 「T-B2 … T-B9」→「T-B3 … T-B9」，「共七次提交」原样 | 闭合（起点坐标；计数 FYI-1） |
| 12 | `…types/tasks.md:501` | 删「与 T-B2 的反查同理」 | 闭合 |
| 13 | `…types/tasks.md:690` | 删括注「T-B2 的三分法在这里指向加前缀一路」 | 闭合 |
| 14 | `…types/tasks.md:743` | 删 `/T-B2`，「五批」原样 | 闭合（枚举项；「五批」属裁决⑥计数留原值，FYI-1） |
| 15 | `…types/design.md:807` | mermaid 节点 `TB2["T-B2 与 T-B3 最小批"]` → `TB3["T-B3 最小批"]`，边 `TB1→TB3`、`TB3→TB4` | 闭合（全文已无 `TB2` 节点/边，图仍连通） |
| 16 | `20261026-spec-standard-structure/tasks.md:144` | 「5.2–5.5」→「5.2–5.4」 | 闭合 |
| 17 | `…structure/tasks.md:155` | 「5.1、5.3–5.5」→「5.1、5.3–5.4」 | 闭合 |
| 18 | `…structure/tasks.md:166` | 删「、5.5」 | 闭合 |
| 19 | `…structure/tasks.md:177` | 删「、5.5」 | 闭合 |
| 20 | `…structure/tasks.md:191` | `_Depends: …, 5.4, 5.5` → `…, 5.4` | 闭合（5.5 整块已删） |
| 21 | `20261104-spec-settings-card-migration/research.md:146` | 方案 B 行删 `/1.8` | 闭合（需求 1.8 已整条删；见 D1） |
| 22 | `…settings-card-migration/sanity-review.md:23` | 「列入下方矛盾 4、5」→「列入下方矛盾清单」 | 闭合（指针改指仍存在的节；残留「两处」计数见 FYI-2） |
| 23 | `20261125-spec-plugin-config-unified/ui-design.md:205`（改前） | 删 `SC-05` 覆盖矩阵行 | 闭合（见 D3） |
| 24 | `…ui-design.md:212`（改前） | 删 `SC-11` 覆盖矩阵行 | 闭合（见 D3） |
| 25 | `…review-2.7.md:160` | 「04–09 各一节」→「04、06–09 各一节」 | 闭合（自查） |
| 26 | `…review-2.7.md:160` | 删「、05=1」示例块计数项 | 闭合（自查） |
| 27 | `…review-2.7.md:153` | 删「05:461」行锚点，「其余 6 页」原样 | 闭合（自查；计数 FYI-1/裁决④） |
| 28 | `…review-2.7.md:61` | 删「05:367」行锚点，「九页」「18 格」原样 | 闭合（自查；同上） |
| 29 | `…settings-card-migration/tasks.md:195` | `_Depends: 3.1, 3.2, 3.3` → `3.2, 3.3` | 闭合（3.3 系 HEAD 既有空位，按裁决⑤登记不动） |
| 30 | `…settings-card-migration/sanity-review.md:19` | 「批 B(3.1–3.3)」→「批 B(3.2)」 | 闭合（3.1 删、3.3 既有空位） |

**独立核实（裁决②的前提）**：`standard-comments/design.md` 附 C 批次表实际行序为 `C-B0 → C-B1 → C-B2 → C-B4（前置 C-B3）→ C-B6 → C-B8 → C-B9 → C-B10 → C-B11`；`tasks.md` 顶层任务为 `5. open-in-editor（C-B4）`、`6. whale（C-B5，已删）`、`7. session-notification（C-B6）`。C-B5 删除后，C-B6 的最近前序确实是 C-B4，且 C-B4 行实存；C-B3 缺行属 HEAD 既有空位（裁决⑤）。**改 `C-B4` 正确，不记缺陷。**

**逐处「改前 → 改后」核法**：对 round 1 实际触碰的 12 个文件取全量 `git diff`，把「不含 `whale` 的删除行」逐行分成两类——① 已删鲸任务块 / 鲸小节 / 鲸台账行 / 鲸表格自身的行（连带的 `_Boundary`、`_Requirements`、表头分隔行、小节内「背景/发现/影响」句）；② 上表 30 个坐标改动。全部 224 条删除行都能落进这两类，未发现夹带他包包名、他包事实、审批状态或任务编号的删除。新增行合计 70 条，逐条读过，全部是坐标替换串或恢复块本身，无新增他包事实。

## D3 闭合判定

**闭合。** 用脚本按三处标题切段后取 ID 集合（`.kiro/specs/20261125-spec-plugin-config-unified/ui-design.md`）：

- `## 屏清单` 表行 **17** 个、`## 屏明细` 的 `### SC-` **17** 个、`## 覆盖矩阵` 表行 **17** 个；
- `清单 − 明细 = ∅`、`明细 − 清单 = ∅`、`清单 − 矩阵 = ∅`、`矩阵 − 清单 = ∅`，**双向差集全空，屏数 17**；
- `SC-05` / `SC-11` 在屏清单、屏明细、覆盖矩阵三处均已删净；全文仅 `task-back/impl-3.4.md:57` 的按屏命中计数串仍带 `SC-05:1 … SC-11:1`（历史证据读数，同上一轮 review-3.2 的 FYI-5）。
- 屏号 05/11 空位保留、其余行与需求 ID 列未动（与「不重排编号」口径一致）。

## D4 闭合判定

**闭合。** `review-2.7.md:160` 现文为「…、04-ui-plus、06-open-in-editor、07-cost-panel、08-prompt-hub、09-git-worktree —— **00–04、06–09 连续**」：

- 可解析：区间按现存文件前缀拆成两段，读者能直接对上；`05` 空位与 `brief.md:19` 的现行编号（01/02/03/04/06/…）同向，不复用编号。
- 结论未变：原句要表达的是「文件名编号成序列、无游离前缀」；改后仍是「连续」（仅显式标出 05 空位），不构成新事实，也不自证矛盾。
- 同节自查三处（#25–#28）与此一致：`01–03 无；04、06–09 各一节` 与 `04=1、06=2…` 都与现存页对齐。

## 连带与边界

- **改动面**：`git -c core.quotePath=false status --porcelain` 共 **212 条**（不含本回执），拆分：本任务面 **97**（`94 M` / `3 D`，17 个其他 spec 目录 + `docs/todo`）＋ `历史计划归档` **107**（任务 3.1 的面）＋ `.kiro/steering/roadmap.md` **1**（lead）＋ 本 spec 目录 **2 M**（`tasks.md` / `design.md`，lead 的 5.1 `-i` 与 2.5 勾选）＋ 未跟踪回执 **5**（`impl-3.1` / `impl-3.2` / `review-3.1` / `review-3.1b` / `review-3.2`）。`97 + 107 + 1 + 2 + 5 = 212` 逐数闭合。
- **round 1 未新增路径**：实际触碰 12 个文件，mtime 全部落在 `20:01–20:08`（`config-face-split/{tasks,design}.md`、`standard-comments/{tasks,design}.md`、`standard-types/{tasks,design}.md`、`structure/tasks.md`、`settings-card-migration/{tasks,research,sanity-review}.md`、`plugin-config-unified/{ui-design.md,task-back/review-2.7.md}`），全部是既有 97 条路径内的就地改；97 条路径集合与上一轮一致（`94 M / 3 D`）。
- **未受污染的面**：`历史计划归档` 最新 mtime 为 `19:46`、`.kiro/steering` 为 `16:26`、本 spec 目录两份为 `18:42 / 19:23`，均早于 round 1 的 `20:01`，可确认本轮没碰这三个面；`grep -rIl -i whale 历史计划归档` = **0 文件**。
- **完成判据**：`grep -rIln -i whale .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` → **无输出（rc=1）**。
- **门禁**：独立跑 `pnpm check:all > /tmp/rv32b-gate.log 2>&1` → **RC=0**，9 项全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），尾行 `check:all 通过（9 项）`。
- **抽样**：上一轮点名的 6 件密集文件里，4 件本轮未再改（`standards-enforcement/task-back/fix-6.md`、`settings-card-migration/design.md`、`settings-card-migration/package-survey.md`、`src-faces/tasks.md`），另 2 件（`settings-card-migration/research.md` / `tasks.md`）在本轮作为 D1/D2 改面被再改，已全量复核；本轮实际触碰的 12 个文件全部取全量 diff 逐行核过（超出「8 个文件」的抽查量），未见他包事实或包名消失。

## 缺陷

无。4 条缺陷全部闭合，未发现新引入的连坐删除、悬空指针或越界改动。

## FYI

1. **「删枚举项、留原计数」类（按主控口径不判缺陷，仅登记）**：`config-face-split/tasks.md:185`「四包现状」现只列 3 包；`config-face-split/design.md`「**2 包**删除 `defaults.ts`」只列 `dsh-figma-mcp`、mermaid「批 1：结构简单的 **4 包**」现列 3 包；`standard-types/tasks.md:353/354`「`scripts/` **两文件 4 处**」现 1 文件 1 处、「差的 **2 个文件**就是 `scripts/check-repo.mjs`」只指 1 个文件；`:700`「UNU **7** = 本包 3 + `check-repo.mjs` 的 `readJson`」现加总为 4；`:743`「**5 组 9 句**」现列 4 组、「T-B1/T-B3/T-B6/T-B7 **五批**」现列 4 批（裁决⑥）；`.../types/tasks.md:3`「仓根两个脚本」「共七次提交」保持原值；`.../comments/tasks.md:340` 读数链删 C-B5 后呈 `102 / 0 → 41 / 0` 跳档、`:432`「8 次驳回」现列 7 批 15 次；`settings-card-migration/sanity-review.md:10`「**6 条**缺陷…**四条**对照现有仓库即失败」现列 3 条、`:65`「**2 包**有（figma-mcp）」只列 1 包；`settings-card-migration/tasks.md:32`「三包」现列 2 个多段包、`:110`「6 包减去 `figma-mcp` / `git-worktree` 这三包」算术、`:174`「批 B：**两包**并行」现只剩 1 个任务块；`structure/tasks.md`「留根 18 个 / 其余 16 个 / 10 条搬移 / 第 11 处」；`review-2.7.md:153`「其余 **6 页**」现列 5 页、`:61`「九页」现列 8 页（裁决④）；`plugin-config-unified/tasks.md:5/120/122/150/151`「19 屏」。均属删包前的实测/统计读数，按口径保留。
2. **`sanity-review.md:23` 的「两处…列入下方矛盾清单」**：删矛盾 4 后，清单里已无对应条目（矛盾 5 在 HEAD 本就不存在，属既有空位），「两处」只剩计数意义。指针本身指向仍存在的「矛盾清单」节，不判缺陷；但该句已读不出「哪两处」，建议并入该 spec 收口票改写为「一处（需求 4.3）」或删掉该半句。
3. **未改面里的历史指称**：`settings-card-migration/task-back/task-graph-review.md:17` 仍写「3.1 / 3.3 本就不需要 `1.3`」。该文件本轮未触碰（不在 97 条内），其枚举是该轮评审当时的任务图记录；症状同 `review-T01.md:29` 的「17 条任务」枚举，按历史记录口径不判缺陷，若收口票统一清理可一并处理。
4. **`comments` 台账 C-B4 行的「前置 C-B3」仍指向 HEAD 既有缺行**：与本轮删包无关，按裁决⑤只登记；`C-B8 → C-B7`、`C-B11 → C-B1–C-B10` 区间同理。
5. **`ui-design.md` 与 `impl-3.4.md` 的屏号空位**：删 SC-05/SC-11 后，`brief.md:19` 的现行编号与 `impl-3.4.md:57` 的按屏命中串保留 05/11 空位，属历史读数/不重排口径，无需处理。

## 结论

APPROVED —— 4 条缺陷全部闭合：D1 恢复块与 HEAD 逐字节一致（md5 `ed6435d1…`），方案 B 行只删 `/1.8` 且该删除正当；D2 的 30 处指称全部改成可解析形态、C-B4 经批次表与任务序独立核实为真实前序；D3 屏清单/屏明细/矩阵三处各 17 屏、双向差集为空；D4 已改为可解析且结论不变。round 1 未新增任何路径（97 条面不变），`历史计划归档` / `.kiro/steering` / 本 spec 目录均无本轮改动，`whale` 跨面仍零命中，`pnpm check:all` RC=0。剩余问题只有计数留原值一类的可读性瑕疵，按主控口径记 FYI。
