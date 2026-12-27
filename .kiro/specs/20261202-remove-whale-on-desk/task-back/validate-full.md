RC=0 ｜ 失败清单：无 ｜ 结论：GO（2026-12-02 复评，判据修订后）

# 特性级校验 · dsh-whale-on-desk 下线（任务 5.1）

**结论：GO**（2026-12-02 复评；首评 NO-GO，唯一失败项 6.3 已由判据修订关闭）

**未满足需求 ID：无**（25 条全部满足；不适用 0 条）

- 校验对象：spec `20261202-remove-whale-on-desk`，HEAD `ff978919`，三提交 `3d6550c6`（C1）/ `a299f8f4`（C2）/ `ff978919`（C3），工作区干净（`git status --porcelain` 空）
- 执行目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-08f60795`（每条命令显式 workdir；`scripts/lib/repo.mjs` 的 REPO_ROOT 取 `process.cwd()`）
- 证据文件：`task-back/validate-full.log`（首行 RC 与失败清单，末行 `EXITCODE=0`）
- 首评唯一失败项需求 6.3（全仓残留检索）已由 2026-12-02 的判据修订 + roadmap 去包名关闭，复算与自洽核对见 ⑥
- 首评两条不阻断项（`review-7.2.md` 悬空引用、`impl-3.2.md` 路径笔误）已修正，复验见 ③ 3.4

## ① 全量测试套件（新鲜证据）

命令原文：

```
pnpm install --frozen-lockfile > /tmp/v5-install.log 2>&1; echo RC=$?; tail -n 12 /tmp/v5-install.log
pnpm check:all > .kiro/specs/20261202-remove-whale-on-desk/task-back/validate-full.log 2>&1; echo "EXITCODE=$?"
```

读数：

- **install：RC=0**，`Scope: all 10 workspace projects` / `Already up to date` / `Done in 295ms`（1.4 的前置）
- **check:all：9 项全过，`check:all 通过（9 项）`，退出码 0**（证据文件末行 `EXITCODE=0`）

```
ok   lint          ok   fmt:check     ok   check:repo    ok   check:standards  ok   check:gate
ok   check:git     ok   typecheck     ok   test          ok   build
```

- **test 段读数（9 包全绿，251 个测试文件 / 5290 个用例）**：plugin-shared 17/179、figma-mcp 18/456、open-design-mcp 20/224、prompt-hub 20/534、open-in-editor 31/637、cost-panel 78/1931、ui-plus 13/191、session-notification 15/234、git-worktree 39/904
- 日志内出现的 `FAIL` / `Error:` 字样均为**负例注入用例自身的期望输出**（如 `工具定义常驻成本预算 > 注入负例：… 同一断言 FAIL 并打印超限字节数`、git-worktree 的 `Objects are not valid as a React child` 反例），其所在包与整条 `test` 步骤均判 passed
- **复跑（判据修订后，2026-12-02）**：`pnpm check:all` 再次 9 项全过、`EXITCODE=0`（同一份 `validate-full.log` 的「复评复跑」段）；修订只动 6 份 Markdown，`fmt:check` 仍绿

## ② 需求覆盖矩阵

| 需求 ID | 实现位（文件:行 / 路径） | 测试位（spec 文件:用例名 / 判定命令） | 判定 |
| --- | --- | --- | --- |
| 1.1 | `3d6550c6` 删 `packages/dsh-whale-on-desk/`（`D` 94 条） | 无单测；`[ -d packages/dsh-whale-on-desk ]`→不存在；`check:repo` 动态取面包数「9 包（插件包 8 + 源码直出共享库 1）」（`scripts/check-repo.mjs:4671`），`pnpm check:all` RC=0 | 满足 |
| 1.2 | 同提交删 `scripts/whale-scan-sheet.mjs` / `whale-process-sprites.mjs` / `whale-measure-scales.mjs` / `whale-make-test-grid.mjs` | `ls scripts/whale-*.mjs` → 无输出 | 满足 |
| 1.3 | 同提交删 `docs/limits/whale-on-desk.md` | `[ -f docs/limits/whale-on-desk.md ]`→不存在 | 满足 |
| 1.4 | `pnpm-lock.yaml`（C1 重生成） | `pnpm install --frozen-lockfile` RC=0；`grep -c -i whale pnpm-lock.yaml`=0 | 满足 |
| 2.1 | `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:64-73`（8 键，无该包）；注释 `:26`（「8 张卡注册于此」）与 `:63`（「8 张卡的 order 常量表」） | `plugins-settings-seat.spec.ts:392` `it('order 表恰为 8 个 plugin-short，数值互不相同且与渲染顺序一致')`（`:393` `toEqual` 八键 + `:405` `toHaveLength(8)`） | 满足 |
| 2.2 | 同上 | `pnpm -C packages/dsh-plugin-shared test` → 17 files / 179 tests passed（validate-full.log「=== test ===」段） | 满足 |
| 2.3 | 同上（键集即渲染顺序唯一真源） | `plugins-settings-seat.spec.ts:427` `it('座位短名按 dsh- 前缀归一后的键集等于 packages/dsh-* 排除共享包')`（`:434-439`，含 `toHaveLength(8)`）+ `:442` `it('其余包 order 相对顺序与删键前快照一致')`（`:447-456` 八键次序） | 满足 |
| 3.1 | `README.md:122`「本仓 8 个画设置卡的插件包」+ 8 项枚举；包表行由 C1 删除 | 无自动化门禁；实测 `grep -c '8 个画设置卡的插件包'`=1、`grep -c '9 个画设置卡'`=0、该行 `dsh-*` 枚举 8 项（本回执 ③） | 满足 |
| 3.2 | 6 处注释：`dsh-figma-mcp/src/client/index.ts`→`dsh-ui-plus/src/client/index.ts`；`dsh-figma-mcp/tests/behaviors/config.spec.ts`→`dsh-git-worktree/tests/behaviors/config.spec.ts`；`dsh-figma-mcp/src/client/i18n/index.ts:129`；`dsh-session-notification/tests/client/components/settings/settings.spec.tsx:84`；`dsh-open-in-editor/src/client/index.ts:61`；`dsh-open-design-mcp/src/client/i18n/index.ts:12-16` | `scripts/check-repo.mjs:3474` `R-1-CM-DOC-6: 注释引用了不存在的路径`（`check:repo` 段，gate ok）+ 两处新指向 `test -f` 通过 | 满足 |
| 3.3 | `packages/dsh-plugin-shared/README.md` 26 行表格消费方单元格 + `:138` 散文（「目前 6 个消费包」） | 本回执脚本比对：消费方名集合 before 9 → after 8，**仅** `dsh-whale-on-desk` 消失；`grep -c -i whale`=0 | 满足 |
| 4.1 | `2-common-跨包共享与复制.md:36`（figma-mcp vs cost-panel 同名不同内容）；`1-client-locales与样式.md:58`（`select.tsx` 的 `LABEL_STYLE`/`CHEVRON_STYLE`，实存 `:88`/`:98`）；`1-client-locales与样式.md:28`（ui-plus `enabledLabel`，实存 `:67`）；`2-common-插件包骨架.md:131`（session-notification） | 条款 ID 集合 diff 为空（三文件 6/16/5 个 ID，`IDSET-SAME`；标题行 diff 为空）；4 处所指对象/文件 `test -f` 全通过 | 满足 |
| 4.2 | 同上四处（注入→命中→还原） | `task-back/impl-4.2.md` 四条实测（A/B/C/D 各含改前后 md5、命中消息、还原后零命中）；本回执复核 B、D 两条消息与条款**逐字一致** | 满足 |
| 4.3 | 负例复验栏：`1-client-locales与样式.md:28`、`2-common-插件包骨架.md:131` | 日期「2026-12-02」+ 命中消息齐备；D 的连带 `R-1-CM-RT-4` 未写进条款，已在 `known-residuals.md:28` 登记为可选缺口 | 满足（附注） |
| 4.4 | `README.md:122`、`docs/limits/ui-plus.md:29`、`docs/limits/plugin-shared.md:32,:33` | 本回执 ③ 实测 8 / 7 / 8 / 8，五处自洽；消费方另有独立口径核对：`package.json` 依赖实测 8 | 满足 |
| 4.5 | `docs/规范维护.md:323`「实测某个包的 `tests/index.spec.ts` 被误报」 | 实测该行含 `tests/index.spec.ts`、不含包名；全仓 whale 零命中（本回执 ⑤） | 满足 |
| 5.1 | `a299f8f4` 清零 `历史计划归档` 107 + `.kiro/specs/**`（他 spec）94 + `docs/todo/**` 3 | `grep -rIl -i whale 历史计划归档 .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` → 无输出（rc=1） | 满足 |
| 5.2 | C2 删 `历史计划文档` 与 `历史证据文件` 3 份 | `[ -d 历史计划文档 ]`→不存在；`W1-evidence/` 内 whale 计数 = 0（余 3 份非 whale） | 满足 |
| 5.3 | C2 整份删除：`…/20261104-spec-settings-card-migration/task-back/impl-T03.1.md`、`review-T03.1.md`、`docs/todo/20261103-行内样式残留.md` | 抽检被删 todo：4 行 4 个登记项全为 `overlay.tsx` / `overlay.spec.tsx`（`git show 3d6550c6^:docs/todo/20261103-行内样式残留.md`）→「整条只为它存在」成立 | 满足 |
| 5.4 | C2 行级删句（`impl-3.2.md:11`：整份/整条 122 行、行内片段 302 行） | 抽检 `历史计划文档`：删「whale-on-desk 4」枚举项，「= 32，**7 包**」原值保留；`known-residuals.md` 4 处抽样全中 | 满足 |
| 6.1 | 三次提交 | HEAD `pnpm check:all` RC=0（本回执已复核，9 项）；C1/C2 的当次门禁**据回执，未复核**（复跑需 checkout 历史提交，本次明令禁止） | 满足 |
| 6.2 | `ff978919` 共 24 文件 = 规则面 6 + 计数重校面 1 + 本 spec 面 17 | `git log --format=%h 3d6550c6^..HEAD -- <6 个规则面文件>` → 全为 `ff978919`；`git show --name-status ff978919` 无 `packages/**`、`历史计划归档`、`docs/todo/**` | 满足（口径见 design:304 / tasks 4.3 的 2026-12-02 裁定，字面读法有张力，见 ④ 差异 6） |
| 6.3 | 收尾清零（C2 + C3 + 2026-12-02 修订） | 原始命中 1 行（`.kiro/steering/roadmap.md:193`，仅 spec 目录名）；`grep -v` 过滤后空（rc=1），`sed` 剥离该串后再 `grep` 亦空（rc=1）→ 满足修订后的「仅允许 spec 目录名字符串本身」 | 满足 |

不适用项：无。

## ③ 跨任务一致性核对

### 3.1 设置卡包数：五处必须自洽

命令原文：

```
sed -n '64,73p' packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts
ls -d packages/dsh-*/ | wc -l ; ls packages/ | grep -v plugin-shared | wc -l
grep -n "画设置卡的插件包" README.md
grep -l '@heavenzhen999/dsh-plugin-shared' packages/*/package.json | wc -l
sed -n '29p' docs/limits/ui-plus.md ; sed -n '32,33p' docs/limits/plugin-shared.md
```

| 口径 | 位置 | 实测读数 | 需求 4.4 期望 |
| --- | --- | --- | --- |
| 画设置卡（座位表键集） | `plugins-settings-seat.ts:64-73` | 8 键：git-worktree 10 / open-in-editor 20 / session-notification 30 / ui-plus 60 / cost-panel 70 / figma-mcp 80 / open-design-mcp 90 / prompt-hub 100 | 8 |
| `packages/dsh-*` 排除 shared | `ls -d packages/dsh-*/`=9，减 shared | 8（与上行同值、不同定义，符合「不得互相折算」） | — |
| 根 README 计数词 | `README.md:122` | 「本仓 **8** 个画设置卡的插件包」+ 8 项枚举（cost-panel / figma-mcp / git-worktree / open-design-mcp / open-in-editor / prompt-hub / session-notification / ui-plus） | 8 |
| 聚合设置共处 | `docs/limits/ui-plus.md:29` | 「其他 **7** 个插件包」+ 7 项枚举（8 − ui-plus 自身） | 7 |
| 共用一条 Tab | `docs/limits/plugin-shared.md:32` | 「席位先到者得（**8 包**共用一条 Tab）」 | 8 |
| 共享消费方 | `docs/limits/plugin-shared.md:33` + `package.json` | 「消费方为 **8** 个插件包」+ 8 项枚举；`packages/*/package.json` 依赖 `@heavenzhen999/dsh-plugin-shared` 实测 **8** 个（shared 自身只在 `name` 字段出现） | 8 |

**五处自洽 ✓**：8 键 = 8 目录 = 8 计数词/8 枚举 = 7 + 自身 = 8 包共用 = 8 消费方。「画设置卡」与「共用一条 Tab」同值不同义（前者排除 shared 自身、后者含 ui-plus），符合需求 4.4 的四口径定义。

### 3.2 座位表断言

- `plugins-settings-seat.spec.ts:405` `expect(Object.keys(PLUGINS_SETTINGS_CARD_ORDER)).toHaveLength(8)`
- `plugins-settings-seat.spec.ts:439` `expect(seatDirs).toHaveLength(8)`，且 `:436-438` 把座位短名按 `dsh-` 归一后与 `readdirSync(packages)` 排除 `dsh-plugin-shared` 的实况目录集做 `toEqual`——**键集不是手写常量，取自文件系统**，断言与实现同源
- 该文件在本次 `pnpm check:all` 的 test 段随共享包 17 files / 179 tests 全绿

### 3.3 条款举例与负例（4 处）

| 处 | 位置 | 改写对象是否存在 | 条款编号 | 负例消息与 `impl-4.2.md` |
| --- | --- | --- | --- | --- |
| A | `2-common-跨包共享与复制.md:36` | ✓ `dsh-figma-mcp` / `dsh-cost-panel` 的 `src/client/contracts/slot-contract.ts` 均存在 | `R-2-CM-SHARE-2` | 见下方特别说明 |
| B | `1-client-locales与样式.md:28` | ✓ `dsh-ui-plus/src/client/i18n/index.ts:67` 的 `[KEY.enabledLabel]` | `R-1-CL-I18N-2` | **逐字一致**（`R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel`） |
| C | `1-client-locales与样式.md:58` | ✓ `select.tsx:88` `LABEL_STYLE` / `:98` `CHEVRON_STYLE`，`:152` 以 `style={LABEL_STYLE}` 引用 | `R-1-CL-I18N-5` | 条款不含期望消息文本，无需对消息；实测命中 `:152:17 … （R-1-CL-I18N-5）` |
| D | `2-common-插件包骨架.md:131` | ✓ `dsh-session-notification/package.json:81` 的 `dsh.client` 块、`src/client/`、`exports["./client"]` | `R-2-CM-PKG-8` | **逐字一致**（脚本比对 `impl-4.2.md:197` 与该行字符串 `==` 为 True） |

- **条款编号未变**：三份文件的 `R-*` 编号集合（正则 `R-[0-9]-[A-Z0-9]+-[A-Z0-9]+-[0-9]+`）在 `3d6550c6^` 与 HEAD 之间 **6 / 16 / 5 个 ID 全同**（`IDSET-SAME`），标题行 diff 为空；`docs/standards` 三文件合计 `4 ++-- / 2 +- / 2 +-`，只改 4 行正文
- **A 处特别说明（按任务提示核过，未把它读成镜像判据的复验）**：`R-2-CM-SHARE-2` 的 4 条命中来自**伴随断言分支**（`slot-seat` 未从共享包 client 入口取 `SETTINGS_PLUGIN_ITEM_SLOT` / `SettingsPluginItemOwnerProps`），不是「同名同内容」镜像本身；`impl-4.2.md:244` CONCERNS 亦记录反方向注入 SHARE-2 零命中。该条款句子的真实验证位是 `mirrorGroups()` 读数「`src/client/contracts/slot-contract.ts => dsh-cost-panel, dsh-git-worktree, dsh-open-in-editor, dsh-session-notification`，figma-mcp 不在组内」（`impl-4.2.md:69`）——与条款「同名不同内容不构成镜像组」一致

### 3.4 文档化口径：`known-residuals.md` 与实际历史档（抽查 4 处，要求 3）

| 清单条目 | 实际档读数 | 一致 |
| --- | --- | --- |
| `cost-panel-v0.4.0/tasks/02-report.md:23` | `合计：shared 9 = **32** = … 实测行数 ✓` | ✓ 原值保留 |
| `cost-panel-v0.4.0/tasks/W1-merge.md:13` | `…（6）= **24 文件**` | ✓ 原值保留 |
| `plugins-polish/tasks/S1-merge.md:28` | `… ui-plus 1 = 32，**7 包** ✓`（whale-on-desk 4 已删、计数未重算） | ✓ 符合 5.4 |
| `plugins-settings-tabs-20260919/tasks/queue-status.md:33` | `阶段 3（P2/W3）：06 同上。`（该悬空早于本 spec，`4753f450` 即在） | ✓ 未误改 |

**首评发现 1 处未登记的悬空指称（已于 2026-12-02 修订关闭）**：`.kiro/specs/20261114-cost-panel-config-providers/task-back/review-7.2.md:37` 曾以已整份删除的 `docs/todo/20261103-行内样式残留.md` 作「同构样例」。**已修正**：该行样例列表已删去此文件名，实测 `grep -c 行内样式残留` = 0（该 todo 文件仍为不存在）→「空间性指称必须可解析」成立。`impl-3.2.md` 两处路径已由 `历史计划文档` 改正为 `.kiro/specs/…`（`:36`、`:42`）；但这两句的事实与理由未同步：仍写「仍以该文件名作『同构样例』提及」（现已不成立）、仍写「`历史计划归档` 属任务 3.1 的已完成面、本任务无权改」（与改正后的路径矛盾——按面该文件本属 3.2 自己的边界）。属表述层面，不阻断判定，建议改述为「已于 2026-12-02 复评修正」。

## ④ 设计端到端对齐核对

命令原文：

```
git -c core.quotePath=false log --stat 3d6550c6^..HEAD
git -c core.quotePath=false diff --name-status 3d6550c6^..HEAD > /tmp/v5-ns-all.txt
```

读数：三提交合计 **353 次文件变动 / 349 个唯一路径**（`A 28 / D 141 / M 180`）。分提交：C1 125 files(+1425 −11666)、C2 204 files(+512 −5298)、C3 24 files(+1806 −44)。重复出现的 4 个路径为 `README.md` 与本 spec 的 `requirements.md` / `design.md` / `tasks.md`（C1 建、C3 改），与「C1 落包表与 spec 初稿、C3 落计数重校与 spec 终值」的解释一致。

design「Modified Files」表 20 行**逐行落地**，无「列了但没落地」的项：座位常量与断言、根 README、shared README、6 处注释所在 6 文件、`pnpm-lock.yaml`、3 份 standards、2 份 limits、`docs/规范维护.md`、`历史计划归档` 107、`.kiro/specs/**` 94、`docs/todo/**` 3、删包 94 / 脚本 4 / 限制档 1——数目全部与实测相同。

**差异清单（6 条，均可解释，无「解释不了的未对齐」）**：

1. **「6 行常量表」与实际 26 行不符**（design:157）：`git diff -w` 显示 shared README 共 **26 行表格行 + 1 行散文**（`:138`）含该包名，不是 6 行 → `impl-2.3.md:25` CONCERNS 已明确记录此不符并以「该包名零命中」为准。**可解释 ✓**
2. **`.kiro/steering/roadmap.md` 未进 Modified Files 表**：实际由 C3 修改（+16 行阶段 8 条目）→ design:302 的 C3 三面 ③ 已把它列进「本 spec 面」。表内遗漏、正文已列。**可解释 ✓**
3. **本 spec 自身 28 个新文件未进 Modified Files 表**：design 该行只写「`.kiro/specs/**`（94 文件）」（指历史面）→ design:302 ③ 已列 `requirements.md`/`design.md`/`tasks.md`/`task-back/**`。**可解释 ✓**
4. **根 README 行写「7 → 8」，实际 C1 落 6、C3 落 8**：design:156 括注已写明「C1 按删项落 6，C3 计数重校为 8」。**可解释 ✓**
5. **ui-plus 行写「6 → 7」并括注「C1 曾落 5」**：实测 **C1 提交根本没有触碰 `docs/limits/ui-plus.md`**（`git show --stat 3d6550c6 -- docs/limits/` 只有 `whale-on-desk.md` 的 29 行删除），该文件只在 `ff978919` 出现一次——所以「C1 曾落 5」指的是 C1 期间的**工作区草稿态**，不是落库提交。这条实测同时正面印证了需求 6.2 未被拆分（规则面文件全部只由 C3 触碰）。**可解释 ✓**（design 措辞易被读成「C1 提交里落过 5」，实测不是）
6. **`docs/todo` 行写「3 文件同上」（行级删除），实际含 1 份整份删除**（`2026-11-03-行内样式残留.md`）：design 的 File Structure Plan 只列了 plans 专档与 W1 证据的整删 → `impl-3.2.md:36` 已给出「删完只剩前言与两个空标题」的整删理由。**可解释 ✓**

附带记录（不改判定）：C3 含 `README.md` 的计数行，需求 6.2 字面的「不含…文档面改动」在此有张力；design:304 与 `tasks.md:100` 的「2026-12-02 裁定」把它定义为「计数重校面」并与两份 limits 同批落地（拆开会让两个提交各带一半错值），故按裁定判 6.2 满足。另：`tasks.md` 中 4.1–4.4、5.1–5.3 仍为 `[ ]`，按派发口径留给收尾提交统一勾选，本回执不改。

## ⑤ 全仓残留检索

命令原文（任务给定形态，含 `tmp/` 清理前后两次）：

```
ls -la tmp/remove-whale-on-desk/          # 清理前清点
rm -rf tmp                                 # 删除本次作业临时产物
grep -rIl -i whale . --exclude-dir=.git --exclude-dir=node_modules \
  --exclude-dir=20261202-remove-whale-on-desk --exclude-dir=lib --exclude-dir=logs
git grep -I -l -i whale -- . ':!.kiro/specs/20261202-remove-whale-on-desk'   # 交叉核（仅跟踪文件）
```

**`tmp/` 处置（删了什么）**：`tmp/` 下仅 `remove-whale-on-desk/` 一个目录、4 个文件，逐个 `head` 确认全部是本次作业的临时产物（C2 提交的门禁输出、提交输出、提交消息、204 条暂存路径清单），无任何非临时内容，故整目录删除：

| 文件 | 字节 | 内容确认 |
| --- | --- | --- |
| `check-all-3.3.out` | 114543 | `$ node scripts/check-all.mjs` 开头的门禁原始输出 |
| `commit-3.3.out` | 117437 | 同一门禁输出（提交前重跑） |
| `commit-msg-3.3.txt` | 647 | C2 提交消息 `chore(repo): 清零历史记录里已下线插件的引用` |
| `commit-paths.txt` | 13417 | 204 条暂存路径（与 C2 的 204 files 对齐） |

**检索结果（修订后复算，两层 + 一条加强核）**

| 层 | 命令 | 读数 |
| --- | --- | --- |
| 原始命中 | `grep -rIn -i whale . --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=20261202-remove-whale-on-desk --exclude-dir=lib --exclude-dir=logs --exclude=pnpm-lock.yaml` | **1 行**：`.kiro/steering/roadmap.md:193`（Specs 登记行，`whale` 只出现在 spec 目录名内） |
| 过滤后 | 上一结果 `grep -v 20261202-remove-whale-on-desk` | **空**（rc=1） |
| 加强核 | 上一结果 `sed s/20261202-remove-whale-on-desk//g` 后再 `grep -i whale` | **空**（rc=1）——剥离字符串而非整行，证明该行无第二处 `whale`，排除「整行过滤吃掉真命中」的假阴性 |
| 首评（修订前） | 同原始命令 | **5 行**：`roadmap.md` 的 179 / 183 / 186 / 189 / 193，内容含包名、`docs/limits/whale-on-desk.md` 与 `grep -ri whale` 命令措辞 |

`git grep` 交叉核结果相同（仅此 1 个**已跟踪**文件）。`历史计划归档`、`.kiro/specs/`（除本 spec 目录）、`docs/todo/`、`docs/standards/`、`docs/limits/`、`packages/`、`README.md`、`pnpm-lock.yaml` 均零命中（后者的 `grep -c -i whale` = 0，故即使不加 `--exclude=pnpm-lock.yaml` 也是干净的）。

**排除项声明**：`.git`（VCS 对象库，非仓内容）、`node_modules`（依赖产物，`pnpm install` 可重建）、`lib`（各包 `tsdown` 构建输出，`pnpm build` 可重建）、`logs`（本地过程日志，被 `.git/info/exclude` 的 `logs/` 规则排除、不入库）、`20261202-remove-whale-on-desk`（本 spec 目录，需求 5.1/6.3 明文排除，其目录名本身即含 `whale`）。

**判据对照（修订后）**：需求 6.3 允许「检索结果中仅出现 spec 目录名字符串本身」——实测唯一命中正是该字符串（`roadmap.md:193` 的登记行），剥离后为空，故 **6.3 满足**。首评判未满足，是因为修订前判据只写「零命中」而无例外，实测 5 行命中（包名、限制档路径、命令措辞）无法通过；修订后 roadmap 的 4 处包名表述已去掉，只剩登记行这一处可解释的例外。

## ⑥ 判据修订与复评（2026-12-02）

首评结论为 NO-GO，唯一失败项 6.3。用户裁定后判据就地修订，另有三处收尾修正。本节是复评的独立核实：修订均在工作区、未提交（`git status --porcelain` 为 6 个 `M` + 本回执 `??`），HEAD 仍为 `ff978919`。

### 复评 A · 修订核实（逐项实测，不采信转述）

| 项 | 声称的修订 | 实测 |
| --- | --- | --- |
| 1 | `requirements.md` 6.3 补「仅允许目录名本身」例外 | ✓ `:77` 逐字为「…应当零命中；本 spec 的目录名自身含该词且无法回避，故检索结果中**仅允许**出现该目录名字符串本身，其余任何一处命中均计未满足」 |
| 2 | roadmap 阶段 8 去包名、`:193` 登记行保留 | ✓ 4 处已改：`:179` 标题「阶段 8：桌宠插件下线」、`:183` Chosen 去 spec 路径（改「目录见本节 Specs 登记」）、`:186` 改「该包专属限制档」、`:189` 改「判据见需求 6.3」；`:193` 逐字保留 `20261202-remove-whale-on-desk`（`grep -c` = 1）。全文件 `whale` 命中由 5 行降为 1 行 |
| 3 | `design.md:234`/`:350`、`tasks.md` 5.1 同步 | ✓ 三处均含「仅允许 spec 目录名本身」口径，逐字见复评 B |
| 4 | `review-7.2.md:37` 去掉已删文件、`impl-3.2.md` 改路径 2 处 | ✓ `grep -c 行内样式残留` = 0（该 todo 文件仍未存在）；`impl-3.2.md:36`/`:42` 的 `grep -n review-7.2.md` 两处均为 `.kiro/specs/…` |

### 复评 B · 四处判据是否自洽

| 位置 | 表述 | 语义 |
| --- | --- | --- |
| `requirements.md:77` | 应当零命中；仅允许 spec 目录名字符串本身，其余任何一处命中计未满足 | 目标 + 唯一例外 + 失败条件 |
| `design.md:234` | 零命中（仅允许 spec 目录名本身）；原始结果经 `grep -v 20261202-remove-whale-on-desk` 过滤后必须为空 | 同上，并给判法 |
| `design.md:350` | 零命中；未过滤前的结果中，除 spec 目录名字符串外不得有其它命中 | 同上 |
| `tasks.md:119` | 零命中（排除本 spec 目录；原始结果中仅允许出现 spec 目录名字符串本身） | 同上 |

四处语义一致：目标零命中；唯一例外是「spec 目录名字符串本身」（它只可能出现在本 spec 目录之外，即 `roadmap.md:193`）；判法是剥离该串后为空。

**一处表述瑕疵（不改变判定）**：`design.md:234` 前半句「`grep -ri whale`（排除三类与本 spec 目录）无输出」字面与实测不符——按该命令实测**有 1 行输出**（`roadmap.md:193`）。该行的可执行判据由后半句「过滤后必须为空」承担，故结论不受影响；建议把「无输出」改为「除 spec 目录名外无输出」。requirements / `design.md:350` / `tasks.md` 三处措辞无此矛盾。

### 复评 C · 复算读数

```
grep -rIn -i whale . --exclude-dir=node_modules --exclude-dir=.git \
  --exclude-dir=20261202-remove-whale-on-desk --exclude-dir=lib --exclude-dir=logs --exclude=pnpm-lock.yaml
# → ./.kiro/steering/roadmap.md:193:- [ ] 20261202-remove-whale-on-desk -- 删包与资产脚本、…   （1 行，rc=0）

… | grep -v 20261202-remove-whale-on-desk                          # → 空，rc=1
… | sed 's/20261202-remove-whale-on-desk//g' | grep -i whale       # → 空，rc=1
```

第三条是加强核：它剥离的是**目录名字符串**而不是整行，因此 `:193` 若有第二处 `whale` 一定会显形；实测为空，说明该行唯一命中就是 spec 名本身。三层读数一致 → 修订后的 6.3 **满足**。

### 复评 D · 判据变严还是变松：变严，且从「不可达」变为「可执行」

- 修订前：字面「零命中」；但本 spec 目录名含该词、`roadmap` 又必须逐字登记该目录名，零命中**在结构上不可达**——任何实现都通不过，判据实际失效（首评据此判未满足，属判据缺陷而非实现缺陷）。
- 修订后：把**唯一**允许的例外点名为「该目录名字符串本身」，其余任何一处命中仍计未满足。可执行性提高；而例外被收窄到一个具体字符串，意味着包名 `dsh-whale-on-desk`、限制档路径、标题里的包名、大小写与复合变体（`Whale*`、`whale-*`）**仍然全部判失败**——首评 5 处命中里有 4 处正属此类，已由 roadmap 改写消除。
- 所以这不是「为让结论变绿而放宽」：判据从「无人能过」变成「只有一处可过」，并把判法（剥离后为空）写死，可被任何人复验。同意「变严」的判断。

### 复评 E · 门禁复跑

`pnpm check:all`（修订后的工作区）→ **9 项全过、`EXITCODE=0`**，与首评同值；`test` 段仍 251 文件 / 5290 用例全绿，`fmt:check` 未被 6 份 Markdown 的改动打红。证据追加在同一份 `validate-full.log` 的「复评复跑」段（首行 RC 未变、新末行 `EXITCODE=0`）。

## 结论与整改

**GO**。25 条需求全部满足；未满足项：无；不适用：无。

6.3 由「判据修订（`requirements.md:77` 等四处）+ roadmap 去包名 + 两层复算」关闭；其余 24 条的判定与首评一致，本次未重跑全量校验，只复跑了门禁（RC=0）。

首评两条不阻断项与复评的两条表述建议均已在收尾中就地改正（不影响 GO）：

1. `design.md:234` 已改为「除 spec 目录名外无输出」（复评 B）。
2. `impl-3.2.md:36`/`:42` 的路径与同句事实已一并对齐：改写为 `.kiro/specs/**` 按面划分属本任务边界、遗留已改正，不再写「仍以该文件名作『同构样例』提及」与「`历史计划归档` 属任务 3.1 的已完成面、本任务无权改」。

**收尾落库**：`tasks.md` 的 4.1–4.4、5.1–5.3 随收尾提交统一勾选；本回执、`complete-assertion.md`（5.2 完成断言）与本 spec 面的 Markdown 修订同批入库，按需求 6.2 的面定义属「本 spec 面」，不含规则面与历史面。

退出码：0 ｜ 结论：GO
