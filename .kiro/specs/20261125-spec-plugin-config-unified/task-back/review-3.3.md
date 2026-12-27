**Verdict**: NEEDS_WORK

# 复核回执 · 票 3.3 改写设置卡与面板形态（SURFACE-1′ / 2′ / 3′）

被评对象：`docs/standards/2-client-设置卡与面板形态.md`（工作区未提交，11 增 11 删）。
核心判据：改写后，`R-2-CL-SURFACE-` 族与 `R-2-CL-CFG-` 族对同一件事是否只剩一个口径。

## 一、票面逐条判定

| # | 要求（tasks.md 行 / 来源） | 判定 | 依据（本仓行号） |
| --- | --- | --- | --- |
| 1 | `:111` SURFACE-1～3 的条款正文按「宿主按包配置槽」口径改写 | 满足 | `:14`、`:24`、`:34` 三条正文全按新口径重写，旧说法只留在行尾括注 |
| 2 | `:111` 三条的判定方式同按该口径改写 | 部分 | `:16`、`:36` 的判定方式把 `R-2-CL-CFG-1` 的判定对象（槽名命中、key 形态、注册项计数）又判一遍，与本条「按 CFG-1 判、本条只判入口」相反 → 必改 M3 / M4 |
| 3 | `:111` 条目标题**一字不动** | 满足（形式）/ 与需求反向（实质） | `:12`、`:32` 未动；`git diff -U0 \| grep -cE '^[+-]#'` = 0。但该约束（票面 `:111` 后段、`design.md:125`）的理由「标题动了会破坏 check:standards 的序号与索引区间对齐」经查不成立（`scripts/check-standards.mjs:52-56` 只取 `## <ID> · ` 的 ID 段，标题文字不参与判定），而需求 15.2 要求改写「描写聚合注册点模型的三条条款」，标题正是描写处 → 必改 M1 / M2 |
| 4 | `:112` 每条正文末尾追加 `（`R-2-CL-SURFACE-<n>′` 修订；原口径：…）` | 满足 | `:14`、`:24`、`:34` 行尾括注齐备，格式与票面逐字同构 |
| 5 | `:112` 除括注外正文只留一种说法，不得新旧并存 | 满足 | 三条正文里旧口径只出现在括注与「实测依据」的现状描述（`：18`、`:28`、`:38`），后者是规定要写的现值 |
| 6 | `:113` 头部「定位」（`:3`）与「判定方式口径」（`:7`）随新口径改写 | 满足（改写动作）/ 内容有越界 | 两行均已改写；但 `:7` 把「槽名、key 形态」列入人工核验，成为同一切面的第三种判定手段 → 并入 M3 |
| 7 | `:113` `R-2-CL-SURFACE-4` 与其它行不动 | 满足 | `:4`–`:6`、`:8`、`:42`–`:48` 零改动；`git diff --numstat` = `11 11` |
| 8 | `:114` 可观察完成：改动行只落头部两行与 SURFACE-1～3 的正文/判定方式段，标题行零改动 | 满足 | 改动行 = `3/7/14/16/18/24/26/28/34/36/38`；标题 diff 计数 0 |
| 9 | `:115` `_Boundary:_ R-2-CL-SURFACE-1′/2′/3′` | 满足 | 仅该文件被本票改动；`git status` 其余 4 个 `M` 文件属 3.1/3.2/3.4 的同批未提交改动（`README.md` 增 CFG 行、`门禁规范.md` 增 CFG 行、`2-client-配置项形态.md`、`docs/todo/…`） |
| 10 | 需求 15.2：同批改写「描写聚合注册点模型的三条条款」 | 部分 | 正文与判定方式已改；三条标题仍在描写聚合模型，且 SURFACE-1/3 的标题与其正文相反 |

**过度改写检查（票面外的第 4 类必改）：未发现。** 两处被删的旧表述均有承接、覆盖面未缩小：

- 旧 SURFACE-1「不得直连官方槽名…自行 `slots.register`」→ 新 `:14` 改成更强的「不得用官方设置槽 `settings.plugin.item` 承载」；「槽名字面量唯一来源」这条真源在 `docs/standards/1-client-注册与槽位.md:14`（`R-1-CL-SLOT-1`，框架层、**不得豁免**），并由 `scripts/check-repo.mjs:1019-1029` 的 `SLOT_LITERALS` 落地，SURFACE 不再重复陈述不构成缩小。
- 旧 SURFACE-2「宿主键名（如 `api`）与实际道具名（如 `scope`）不同的在注册点改名/透传」→ 新 `:24` 保留为「把 `form` 的键名透传或改名成卡自己的 props」，语义未丢。
- 旧 SURFACE-3「禁数值字面量」→ 新 `:34` 保留「包内不得出现卡序数值字面量」；只有「`order` 取自常量表」被废除，属票面授权范围（CFG-1 的 keyed 槽口径）。

## 二、冲突残留扫描

扫描面：`docs/standards/**` 全域 + `docs/门禁规范.md` + `docs/standards/README.md`。

| 关键词 | 命中文件与行号 | 是否仍冲突 |
| --- | --- | --- |
| 「一律经共享包注册点注册」 | `2-client-设置卡与面板形态.md:12`（条款标题） | **仍冲突**：标题要求旧口径，`:14` 正文判它为违规 → M1 |
| 「卡 `order` 一律取自共享常量表」 | 同文件 `:32`（条款标题） | **仍冲突**：标题要求取表，`:34` 正文判「引用该表」为违规 → M2 |
| 「聚合」「聚合注册点」「聚合 Tab」 | 同文件 `:12`（标题，要求）/`:14`、`:18`（禁止 + 现状）；`2-client-配置项形态.md:24`、`:26`、`:30`（禁止 + 现状）；`docs/todo/20261126-配置聚合待迁移.md:17-22`（落差登记） | 除 `:12` 标题外**不冲突**：CFG-2 与 SURFACE-1′ 同向禁止，`:18`/`:30` 是规定要写的现状 |
| 「共享常量」 | `1-client-注册与槽位.md:14`（`R-1-CL-SLOT-1`，槽名常量唯一来源） | **不冲突**：真源单点在此，SURFACE-1′ 不再重复；SURFACE 删掉那句不构成缺失（见 CL-6 结论） |
| 「`heaven.plugins.settings.item`」 | `2-client-配置项形态.md:30`（现状）；`1-client-注册与槽位.md:14`（归入「本仓自有槽名」枚举） | 前者不冲突；后者是存量归类口径（S6，非相反要求） |
| 「`registerPluginsSettingsCard`」 | `2-common-跨包共享与复制.md:63`、`2-common-能力降级.md:18`、`:38`（均作实测依据举例） | 非要求，**不冲突**；迁移删该导出后需换例（S5） |
| 「`PLUGINS_SETTINGS_CARD_ORDER`」/「卡序」 | `2-client-设置卡与面板形态.md:34`、`:38`（禁止 + 现状） | **不冲突**：全仓标准里无第二处仍要求卡序 |
| 「`order`」 | 同文件 `:34`、`:36`、`:38`；其它标准无卡序口径 | 不冲突 |
| 索引区间 | `docs/standards/README.md:39`：`R-2-CL-SURFACE-1` – `R-2-CL-SURFACE-4` | **区间准确**（文件实有 4 条，`:12`/`:22`/`:32`/`:42`）；同行的说明列「卡序常量」属被废除口径 → S4 |
| 判定手段（同一切面几种判法） | `2-client-配置项形态.md:18`（静态扫描槽名/key）vs 设置卡 `:7`（人工核验槽名、key）+ `:16`（spec 段槽名、key） | **三套手段判同一批属性** → M3 |

## 三、CL-4 / CL-5 / CL-6 处置结论

- **CL-4（`:12` SURFACE-1 标题与正文相反）：必须现在改。** 标题「一律经共享包注册点注册」是这份文件里唯一还在要求旧入口的字符串，且被检索、被 `README` 路由键与 `门禁规范` 行名连带引用；执行者按标题接设置卡，做的正是 CFG-2 / `:14` 判为违规的那件事，属「当场按错口径做」，且票面「标题不动」的理由（破坏 `check:standards`）经查不成立，推迟只剩成本没有收益。
- **CL-5（`:32` SURFACE-3 标题与正文相反）：必须现在改。** 标题要求「一律取自共享常量表」，`:34` 判「引用该表」为违规——同一条款标题与正文互为负例；卡序是迁移包第一批要删的常量，留着这条标题等于给删除动作留一个「标准说要取表」的反证。
- **CL-6（SURFACE-1 保留禁令但不再要求槽名走共享常量 ↔ CFG-1 以槽名字面量为扫描对象）：可推迟，且本票无需补回该句。** 逐字比对结果：两者**不互斥**——SURFACE-1′ 对「字面量还是常量」不表态，CFG-1 的「槽名字面量」是判定手段的措辞，指的是注册点上的槽名（经常量解析后的落点槽）；真正约束字面量的是 `R-1-CL-SLOT-1`（`:14`，不得豁免，已由 `check-repo.mjs` 的 `SLOT_LITERALS` 落地）。因此 SURFACE-1 删掉「槽名走共享常量」不是覆盖缩小，而是把该约束还给它的真源。附注一条收口项：CFG-1 的措辞照字面读会与 SLOT-1 相反，且 `SLOT_LITERALS` 还没有 `plugins.bundle.config` / `plugins.row.config`（`:55-60` 只列 4 个旧槽名）→ S3。

## 四、必改清单

### M1 · `docs/standards/2-client-设置卡与面板形态.md:12` 标题仍是旧口径

- 为什么判错：标题`一律经共享包注册点注册`与 `:14` 正文`不得经聚合注册点…只走宿主的两处按包配置槽`相反，属同一条款内两处相反要求；需求 15.2 要求改写「描写聚合注册点模型的三条条款」，标题是描写处；票面「标题不动」的唯一理由（破坏 `check:standards` 的序号/区间）不成立（`check-standards.mjs:52-76` 只读 `## <ID> · ` 的 ID 段）。改标题须作者同批改票面 `tasks.md:111` 后段与 `design.md:125` 的「条目标题不动」。
- 改成：

```
## R-2-CL-SURFACE-1 · 设置卡一律经宿主按包配置槽注册
```

### M2 · `:32` 标题仍是旧口径

- 为什么判错：标题`卡 `order` 一律取自共享常量表`与 `:34`「不得引用卡序常量表 `PLUGINS_SETTINGS_CARD_ORDER`」相反；卡序已整条废除（CFG-1 的 keyed 槽无排序字段）。
- 改成：

```
## R-2-CL-SURFACE-3 · 卡序由宿主决定，包内不出现卡序
```

### M3 · `:16` 判定方式重判 `R-2-CL-CFG-1` 的对象（连带 `:7`）

- 为什么判错：`:14` 条款写明「落哪个槽、key 取什么形态按 `R-2-CL-CFG-1` 判，本条只判入口是否只有这一条路」，`:16` 却要求 `spec` 段断言「`name` 命中两槽之一、且 key 形态与所在槽相符」；`:7` 又把「槽名、key 形态」列入人工核验——同一批属性出现三套判定手段（CFG-1 静态扫描、SURFACE-1 spec、SURFACE-1 人工核验），CFG-1 一改口径 SURFACE 就静默相反，这正是本票要消掉的病。另按 `docs/规范维护.md:126`、`:129`，可由静态规则判的形态不得降级为人工核验。
- 改成（`:16` 整行替换）：

```
**判定方式**：`pnpm test`（各包 `*.spec.ts`）与人工核验两段。spec 段：对每个设置卡注册点，断言其注册调用不经聚合注册点（聚合注册函数在该包的 import 与调用计数为 0）；注册项落在哪一处槽、key 取什么形态由 `R-2-CL-CFG-1` 判，本条不重复断言。人工核验段：核对步骤（逐个注册点打开注册调用看入口形态；再全局搜聚合 Tab 条目、自有 list 子槽与 `settings.plugin.item` 的注册）→ 期望：聚合注册点调用 0 处、自有配置子槽 0 个、设置卡落在 `settings.plugin.item` 等官方设置槽或会话面板槽 0 处、详情页之外的配置入口 0 处。
```

- 并同步（`:7` 整行替换）：

```
> 判定方式口径：各包 `*.spec.ts`（注册入口与卡内键名的运行判定）与注册点人工核验（入口形态、注入面映射位置、卡序残留；核对步骤 + 期望值，见 `../规范维护.md` §2.2）两段并列
```

### M4 · `:36` 判定方式多判一条本条款没有的违规形态

- 为什么判错：`:36` 的「该包在两处配置槽的注册项数等于它的配置页数」判的是**重复注册**——那是 `R-2-CL-CFG-1` 的违规形态（`:16`「同一插件的同一字段在整包槽与行槽各注册一次」）与期望（`:18`「同项重复注册零处」），而 `:34` 本条款的违规形态里没有这一条。判定方式与条款不同构，且与 M3 同源（把 CFG-1 的对象再判一遍）。
- 改成（`:36` 整行替换）：

```
**判定方式**：`pnpm test`（各包 `*.spec.ts`）与人工核验两段。spec 段：对每个设置卡注册点，断言注册项 meta 不含 `order` 键。注册项是否重复（注册项数与配置页数相等）由 `R-2-CL-CFG-1` 判，本条不重复断言。人工核验段：核对步骤（打开插件详情页与行的配置入口看配置区块落点；再扫包内的 `order` 字面量与卡序常量表引用）→ 期望：`order` 键 0 处、卡序字面量 0 处、卡序常量表引用 0 处、整包配置在描述之后行列表之前、行配置由该行入口打开。
```

改后 `pnpm check:standards` / `pnpm check:repo` 需仍为 RC=0（标题只改 `·` 后的文字，序号与前缀不动；`README.md:39` 的区间 `1 – 4` 不受影响）。

## 五、建议清单（不阻塞）

1. **S1 宿主路径缺限定词**：`:18`、`:28`、`:38` 引 `packages/client/ui-plugin-manager/src/client/slot-contract.ts:26/:159/:167/:190`，该路径**不在本仓**（`packages/` 只有 9 个插件包 + `dsh-plugin-shared`；`find . -name slot-contract.ts` 只命中各包自己的镜像文件），它是 DSH 宿主检出路径（`research.md:20` 明写「宿主检出」）。建议写成「宿主检出的 `packages/client/ui-plugin-manager/src/client/slot-contract.ts:26`」。数字本身已核，全部正确。另：`impl-3.3.md:122` 把「槽名常量的落点」记成 `R-1-CL-SLOT-6`，实际是 `R-1-CL-SLOT-1`（SLOT-6 是镜像文件条款），收口时顺手改。
2. **S2 跨族分工成环**：`2-client-配置项形态.md:26`（CFG-2）把「注册入口走哪」交给 SURFACE，`:14` 又把「落哪个槽、key 形态」交给 CFG-1。建议 CFG-2 改为「配置页的落点槽与 key 形态由 `R-2-CL-CFG-1` 判，入口形态由 `R-2-CL-SURFACE-1` 判」，并把 CFG-2 的判定方式收到「页存不存在」。此条在 CFG 族文件里，不属本票边界，须收口承接。
3. **S3 CFG-1 判定措辞 + 槽名门禁缺口**：CFG-1 `:18` 写「静态扫描…槽名字面量」，照字面读与 `R-1-CL-SLOT-1` 相反；且 `check-repo.mjs:55-60` 的 `SLOT_LITERALS` 未含 `plugins.bundle.config` / `plugins.row.config`，SLOT-1 对新槽名无门禁。建议 CFG-1 改成「注册点上的槽名（经常量解析后的落点槽）与 key 构造」，并把两处新槽名补进 `SLOT_LITERALS`。
4. **S4 索引说明列残留**：`docs/standards/README.md:39` 说明列「卡序常量」已属被废除口径（区间 `1 – 4` 正确，无需改区间）。建议改为「设置卡注册入口、注入面键名映射位置、卡序废除与位置归属、面板与卡的边界」。
5. **S5 存量事实举例会过期**：`2-common-跨包共享与复制.md:63`、`2-common-能力降级.md:18`/`:38` 以 `registerPluginsSettingsCard` 作实测依据；迁移删该导出后需换例（非要求，不冲突）。
6. **S6 槽名归类两说**：`1-client-注册与槽位.md:14` 把 `settings.plugin.item` 归入「本仓自有槽名」，`:14` 称其为「官方设置槽」；且该枚举里还留着已废除的 `heaven.plugins.settings.item`。建议由 SLOT 族或收口统一并移除残项。
7. **S7**：`:24`「宿主按包配置槽交给条目的是」句读不顺，建议「交给配置页的是」（纯文字）。

## 六、重放读数

```text
$ pnpm check:standards > /tmp/r33/standards.log 2>&1; echo RC=$?; tail -n 6
RC_STANDARDS=0
$ node scripts/check-standards.mjs
check:standards通过（20 个族登记）

$ pnpm check:repo > /tmp/r33/repo.log 2>&1; echo RC=$?; tail -n 6
RC_REPO=0
$ node scripts/check-repo.mjs
check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））

$ git diff --numstat -- docs/standards/2-client-设置卡与面板形态.md
11	11	docs/standards/2-client-设置卡与面板形态.md
$ git diff -U0 -- … | grep -cE '^[+-]#'
0
$ git diff -U0 -- … | grep -E '^@@'
@@ -3 +3 @@ / @@ -7 +7 @@ / @@ -14 +14 @@ / @@ -16 +16 @@ / @@ -18 +18 @@
@@ -24 +24 @@ / @@ -26 +26 @@ / @@ -28 +28 @@ / @@ -34 +34 @@ / @@ -36 +36 @@ / @@ -38 +38 @@

$ grep -rn "plugins\.bundle\.config\|plugins\.row\.config" packages/*/src scripts --include=*.ts --include=*.tsx ; echo RC=$?
RC=1（零命中）
$ grep -rln "registerPluginsSettingsCard" packages/*/src | wc -l
12
$ grep -rn "PLUGINS_SETTINGS_CARD_ORDER" packages/*/src | wc -l ; … | cut -d: -f1 | sort -u | wc -l
27 / 12
$ grep -rnE '(^|[^a-zA-Z-])order: *[0-9]' packages/*/src --include=*.ts --include=*.tsx
packages/dsh-git-worktree/src/client/index.ts:428:        order: 10,   （运行期探针，非设置卡）

$ grep -rn "卡序" docs/ | cut -c1-120
docs/standards/2-client-设置卡与面板形态.md:7,34,36,38（本族）
docs/standards/README.md:39（索引说明列，见 S4）
历史计划归档、docs/todo/20261126-配置聚合待迁移.md（历史计划与落差登记，非标准）

$ find . -name "slot-contract.ts" -not -path "*/node_modules/*"
只命中各包 src/client/contracts/ 与 server 侧，无 packages/client/ui-plugin-manager/…

$ sed -n '24,31p;155,167p;190,196p' <DSH checkout>/packages/client/ui-plugin-manager/src/client/slot-contract.ts
interface PluginConfigViewProps { readonly view: 'summary' | 'page'; readonly form?: ConfigPageForm | undefined }
'plugins.bundle.config': { kind: 'keyed'; scope: 'root'; owner: PluginConfigViewProps }
'plugins.row.config': { kind: 'keyed'; scope: 'root'; owner: PluginConfigViewProps }
interface ConfigPageForm { readonly state: ConfigFormSnapshot<…>; readonly mutate: … }
→ 条款 `:24`/`:28`/`:34`/`:38` 对宿主形状与 keyed 无 order 的描述属实（form 为可选，见 S7 旁的措辞建议）
```

## 七、实际读过的文件与行号

- `docs/standards/2-client-设置卡与面板形态.md`：全文 1–48
- `docs/standards/2-client-配置项形态.md`：1–60、324–338（CFG-1/2/3/23/24 与判定口径）
- `docs/standards/1-client-注册与槽位.md`：1–78（SLOT-1～7）
- `docs/standards/README.md`：30–45（索引 §1）；`docs/门禁规范.md`：23–35（归属表）
- `docs/规范维护.md`：117–130（§2.2）、142–160（§2.4/§2.5/§2.6）
- `docs/standards/2-common-跨包共享与复制.md:63`、`2-common-能力降级.md:18/:38`、`2-common-插件包骨架.md:52`、`1-client-组件形态.md:34`
- `scripts/check-standards.mjs`：44–84；`scripts/check-repo.mjs`：55–60、1014–1032
- `.kiro/specs/20261125-spec-plugin-config-unified/tasks.md`：95–139；`requirements.md`：156–166（需求 15）
- 同 spec：`design.md`：16、33、77、90、125、197、245、604；`task-back/impl-3.3.md` 全文；`task-back/closeout.md` 1–40；`task-back/host-decl.md` 1–40；`research.md`：20、146
- 代码侧：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:12-18`、`…/behaviors/plugins-settings-seat.ts:60-76`、`packages/dsh-figma-mcp/src/client/components/settings/register.ts:45-56`、`packages/dsh-git-worktree/src/client/index.ts:428`
- 宿主检出（只读取证）：`~/Workspaces/deepseek-harness/packages/client/ui-plugin-manager/src/client/slot-contract.ts`：20–34、155–172、186–196

判定：NEEDS_WORK，必改 4 条（M1/M2 标题与正文相反、M3/M4 判定面越界重判 CFG-1 的对象）；两条标题项须作者同批撤销票面与设计里「标题一字不动」的约束——该约束的唯一理由经查不成立。

## 复核（第二轮）

**Verdict**: ACCEPT

### 四条必改的复核

1. **M1 `:12` 标题——已对上正文，无新相反表述。** 现文 `## R-2-CL-SURFACE-1 · 设置卡一律经宿主按包配置槽注册`；`:14` 正文「注册入口只走宿主的两处按包配置槽」。旧串 `一律经共享包注册点注册` 排除 `task-back/` 后全仓零命中（`grep … ; RC=1`）。ID 段逐字未变（`git show HEAD` 与现文 `grep -o '^## R-[^·]*·'` 四条一致），标题行号仍 12/22/32/42。
2. **M2 `:32` 标题——同上。** 现文 `卡序由宿主决定，包内不出现卡序`：`由宿主决定` 对 `:34`「位置由宿主决定」，`包内不出现卡序` 对 `:34` 的违规形态（排序字段 / `order: <数字>` 字面量 / 常量表引用 / 为调序另注册条目）。旧串 `一律取自共享常量表` 零命中。标题的「不出现卡序」比正文「不得出现卡序数值字面量」宽一档，但正文把三类形态列全了，宽的是概括句不是判据，不构成第二口径。
3. **M3 `:16` + `:7`——越界判据与三套判法已消除。** `:16` spec 段现只断言「注册调用不经聚合注册点（聚合注册函数 import/调用计数 0）」，并明写「槽与 key 由 `R-2-CL-CFG-1` 判，本条不重复断言」；`:7` 人工核验面改为「入口形态、注入面映射位置、卡序残留」。逐属性对账（一个属性一个判主）：槽名命中 / key 形态 → CFG-1 `:18`；聚合注册点 → SURFACE-1 `:16` spec 计数；自有配置子槽 → `:16` 人工核验；官方设置槽 / 会话面板槽 → `:16` 人工核验（与 `:14` 违规形态第三项逐项对齐）；详情页外入口 → `:16` 人工核验（CFG-1 `:16` 同向）。「三套判法」确认只剩一套。
4. **M4 `:36`——删掉的计数判据有承接，无判面空洞。** `:36` 现只判「注册项 meta 不含 `order`」，计数类显式交回 CFG-1。按被删项逐一回查 CFG-1 现文：①「两处槽之外的槽承载配置页」→ CFG-1 `:16` 违规形态第一项；② 注册项数 / 重复注册 → CFG-1 `:18` 期望「同项重复注册零处」；③ key 形态 → CFG-1 `:18`（整包槽 key 逐字等包名、行槽 `形如 <包名>#<行 id>`）；④ 「整包配置在描述之后、行列表之前」仍留在 `:36` 人工核验——CFG-1 `:16` 明写位置不由它判，归属没漏。

### 复述面复核（控制端裁决第 3 条）

- `tasks.md:111`：「改写范围含条款标题，标题行首 `## <条款 ID> · ` 保持不变，` · ` 之后的文字随正文改（`check:standards` 只取 ID 段…）」——与门禁实现一致（`scripts/check-standards.mjs:52-56` 正则 `^## (R-…-(\d+)) · `，三项元断言只用 `m[1]`/`m[2]`）。
- `tasks.md:114`（可观察完成）：改成「SURFACE-1～3 的标题/正文/判定方式段，`## R-2-CL-SURFACE-` 标题行的 ID 段零改动」——与实况相符（`13 增 13 删`，hunk 含 `:12`、`:32`）；旧句会让本票按票面自查即不合格，改动正确。
- `design.md:150`「（标题随正文改，′ 括注保留原口径）」、`design.md:604`「（标题文字随正文改、序号未增）」——两处只动「标题」半句，结论与实测一致（两条门禁 RC=0）。
- **漏一处**：`research.md:128`「### 决策：旧三条按 `′` 修订，标题不动」+ `:131`「选定的做法：标题保持 `## R-2-CL-SURFACE-<n> · <原标题>`」。这是同一约束的第四处复述面，且是决策记录里的「选定做法」，现与 tasks/design 相反。其**实质内核仍成立**（`′` 不进标题，否则 `-(\d+) · ` 匹配不到该条、序号校验漏条），要改的是两句措辞，不是撤回决策 → 剩余问题 R1。

### 甲方侧同步

`README.md:39` 现为「设置卡注册入口、注入面键名映射位置、卡序由宿主决定、面板与卡的边界」，区间 `R-2-CL-SURFACE-1` – `R-2-CL-SURFACE-4` 未动；`check:standards` RC=0 / 20 族登记。「卡序由宿主决定」与 `:32` 新标题同源，索引与条款不再两说。

### 剩余问题（2 条，均不阻塞）

- **R1** `research.md:128` 与 `:131`「标题不动 / 标题保持原标题」已被本轮裁决取代，是唯一漏掉的复述面。建议就地改为：「标题文字随正文改；`′` 修订标记只进正文括注、不进标题（否则 `check-standards` 的 `## <ID> · ` 正则匹配不到该条，序号校验漏条并与索引区间不符）」。`:129` 的理由句（正则不接受 `′`）保留不动。
- **R2** 两处措辞承接，不改变任何动作：① `:36` 删掉的计数里「同一页在同一槽注册两条」这个边角靠 CFG-1 `:18` 期望「同项重复注册零处」承接（CFG-1 条款正文只写「两处槽并存」），收口时可在 CFG-1 违规形态补一句「同一配置页在同一槽注册两条」；② `:16` 核对步骤列的「聚合 Tab 条目」与期望里的「聚合注册点调用 0 处」不是同一对象，该对象已由 CFG-2 `:28` 三项零命中里的「设置弹窗面有无插件配置页条目」承接。

### 我实测的证据（第二轮）

- `pnpm check:standards` → RC=0，末行「check:standards通过（20 个族登记）」；`pnpm check:repo` → RC=0，末行「check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））」。并发改 E 段未把门禁带红，本票无需归因。
- `git diff --numstat` = `13 13`；`git diff -U0 | grep '^@@'` 十三个单行 hunk：`3/7/12/14/16/18/24/26/28/32/34/36/38`（新增 `:12`、`:32`，其余仍在原行号）。
- 标题：`grep -nE '^## R-2-CL-SURFACE-'` → 12/22/32/42；ID 段与 `HEAD` 逐字一致；旧串全仓（除 `task-back/`）零命中，RC=1。
- 承接回查：CFG-1 `:16` 违规形态含「之外的槽承载配置页」、`:18` 含「同项重复注册零处 / key 形态零偏差」；CFG-2 `:28` 含「三项均零命中（含设置弹窗的配置页条目）」。
- 边界：`git diff -U0 -- docs/standards/2-client-配置项形态.md | grep -cE '^[+-].*SURFACE'` = 0（在改的 E 段未触及 SURFACE 引用）。
- closeout：CL-4 / CL-5 已标 `✅ 3.3 整改`、CL-6 已关闭、CL-17（README 说明列）已同步、CL-16 / CL-18 留收口——与实测一致，无新阻塞。

### 判定

四条必改全部落实，判面单一性与标题/正文一致性均通过 → ACCEPT。剩余 2 条为文档措辞级（R1 是唯一漏掉的复述面，R2 是承接写法），都不改变执行者的动作。

model=deepseek-v4.1-flash
reasoning_effort=high
