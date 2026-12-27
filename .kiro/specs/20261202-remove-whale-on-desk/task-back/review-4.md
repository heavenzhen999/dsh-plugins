STATUS（第一轮，2026-12-02 首次复核）: CHANGES_REQUESTED　→　第二轮见文末「整改复评」，末行为现行状态。

# 规则面波次 4 复核（4.1 / 4.2 / 4.3 + 计数重校）

复核日期：2026-12-02　执行目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-08f60795`（每条命令显式带 workdir）
基线：`HEAD = a299f8f4`（C2 已完成，C3 未提交）；开工指纹 `git -c core.quotePath=false diff -- README.md docs .kiro | shasum -a 256` = `7881cc9e61861d66e879585db271b5f1105561aa3fcd8444311ca8d86ad787c9`；`git status --porcelain -- packages` 为空；`pnpm check:all` RC=0（9 项全 ok）。

结论：**四处落值 8 / 7 / 8 / 8 与代码真值全部吻合，4.1 四处改写与 4.2 四条复验的实测面成立**；但 spec 自身文本对「第三次提交」的描述自相矛盾（design 的 C3 约束没有随裁定改写），另有 3 项应修、6 项建议。下文 D1 是进入 4.4 前必须先改掉的那一条。

---

## A · 4.1 条款举例改写（3 文件 / 4 hunk）

### A1 改动面与「零改动」面（实测）

```
$ git -c core.quotePath=false diff --numstat -- docs/standards
2  2  docs/standards/1-client-locales与样式.md
1  1  docs/standards/2-common-插件包骨架.md
1  1  docs/standards/2-common-跨包共享与复制.md
$ git -c core.quotePath=false diff -U0 -- docs/standards | grep -c '^@@'
4
$ git diff --stat -- scripts        # 空
$ git status --porcelain -- scripts # 空
$ git -c core.quotePath=false diff -U0 -- docs/standards | grep -E '^[-+]#{2,4} '   # 空
```

3 文件 / 4 hunk / 4 行，与回执一致；`scripts/**` 零改动，条款标题（含编号）零改动。

### A2 四处所指对象的存在性与形态

| 处 | 文件:行 | 所指对象 | 实测 |
| --- | --- | --- | --- |
| A | `2-common-跨包共享与复制.md:36` | `dsh-figma-mcp` + `dsh-cost-panel` 的 `src/client/contracts/slot-contract.ts` | 两文件均 `test -f` 通过；figma 侧确为卡常量模块（`SETTINGS_CARD_ID/ORDER/SLOT` 三个导出），cost-panel 侧确为类型座位（`import type { SettingsPluginItemOwnerProps }` + `export { SETTINGS_PLUGIN_ITEM_SLOT }` + `declare module`），与句子的「卡常量模块 / 登记组内的座位文件」逐项对上 |
| B | `1-client-locales与样式.md:28` | `dsh-ui-plus/src/client/i18n/index.ts` 的 `[KEY.enabledLabel]` | `grep -n enabledLabel`：`:38` 定义 `'settings.enabledLabel'`、`:67` zh 侧条目、`:82` en 侧条目，两侧俱全 |
| C | `1-client-locales与样式.md:58` | `dsh-plugin-shared/src/client/components/base/select.tsx` 的 `LABEL_STYLE / CHEVRON_STYLE` | `:88`/`:98` 模块级 `const … : CSSProperties`；`:152`/`:153` 为 `style={LABEL_STYLE}` / `style={CHEVRON_STYLE}` 纯变量引用；属性值全为字符串/数字字面量 |
| D | `2-common-插件包骨架.md:131` | `dsh-session-notification`（主例） | `package.json` 的 `dsh.client` 非空（6 项 inject + `platform: web`）、`src/client/` 目录存在、`exports["./client"]` 存在；`src/client/index.ts` 存在（20147 B）→ 删 `dsh.client` 后三处形态确实错位 |

### A3 「同形」逐条核（判据面 → 举例是否落在面内）

- **A**：判据 `mirrorGroups()`（`scripts/lib/share-scan.mjs:140`）= 同一包根相对路径 + `normalizeCode` 后文本逐字相同。我直接跑判据同源函数（不是复述回执）：
  `src/client/contracts/slot-contract.ts => dsh-cost-panel, dsh-git-worktree, dsh-open-in-editor, dsh-session-notification` —— **figma-mcp 不在组内**。句子「同名不同内容不算镜像」成立。
- **B**：判据 `checkLocaleKeySets()`（`scripts/check-repo.mjs:2727`）双向求差（`missingInEn` / `extraInEn`，`:2740-2743`）。`[KEY.enabledLabel]` 是计算键，`dictKeySet` 按 `KEY` 取值还原成 `settings.enabledLabel`，落在面内；删 zh 侧 → `en 有而 zh 缺`，方向词与句子的「en 有而 zh 缺」一致。
  - 另核：**旧句本身是错的**。`git show 3d6550c6^:packages/dsh-whale-on-desk/src/client/i18n/index.ts`：`zh = { ...CARD_ZH, ...OVERLAY_ZH }`（:192）、`en = { ...CARD_EN, ...OVERLAY_EN }`（:301），删 `CARD_EN` 侧只会得到「zh 有而 en 缺」。4.1 改选 zh 侧，使「en 有而 zh 缺」这一方向词真正成立——不是简单换包名，而是同时修掉一处旧错。回执 §B 的自述与实测一致。
- **C**：判据是 oxlint `dsh/no-inline-style` 只报表达式容器里的对象字面量；`style={CONST}` 变量引用在面外。基线 `pnpm check:all` 绿即反证；4.2 把它改成字面量后命中 `R-1-CL-I18N-5`（见 B 区引用的 log），正反两侧都成立。
- **D**：判据 `checkNodeSideForm()`（`scripts/check-repo.mjs:268-282`）入档条件 = 非 shared 且无 `dsh.client`；断言项 = 无 `src/client/` 目录、`exports` 无 `./client` 键，两处并进一条消息。session-notification 三项俱在，删 `dsh.client` 后两处同时成立。消息模板与实测逐字一致（见 B 区 log 第 109 行）。

### A4 活文档残留

```
$ grep -rn "6 个画设置卡\|7 个画设置卡\|9 个画设置卡\|其他 5 个插件包\|其他 6 个插件包\|消费方为 6\|消费方为 7\|9 包共用" README.md docs packages/*/README.md
历史计划文档
```

唯一命中是 `历史计划归档` 历史档（需求 5.4 保持原值），**不算残留**。`grep -rIn -i whale README.md docs/standards docs/limits packages/*/README.md docs/规范维护.md` → RC=1（零命中）。

**A 判定：通过。** 4 处对象存在、3 文件 4 hunk 与回执一致、条款编号与判据实现零改动、四种「同形」均在各自判据面内成立。

---

## B · 4.2 负例复验是否真跑过

### B1 读 `impl-4.2.log` 的四条读数

| 条 | 注入 | 注入后 RC / 命中 | 还原后 RC |
| --- | --- | --- | --- |
| A | `cp figma slot-contract.ts → cost-panel` | RC=1，`R-2-CM-SHARE-2` ×4（cost-panel×2、figma-mcp×2，`slot-seat 伴随断言不成立：未从共享包 client 入口取 SETTINGS_PLUGIN_ITEM_SLOT / SettingsPluginItemOwnerProps`）+ `SHARE-4`×2 + `DOC-3`×1，共 7 处 | RC=0（log:29-32） |
| B | 删 `zh` 的 `[KEY.enabledLabel]` 行 | RC=1，`packages/dsh-ui-plus/src/client/i18n/index.ts: R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel`，共 1 处 | RC=0（log:69-72） |
| C | `style={LABEL_STYLE}` → 字面量对象 | RC=1，2 problems：`no-unused-vars`（注入副作用）+ `…:152:17: 行内 style 的属性值全为字面量，属静态样式，移入同名 .module.css（R-1-CL-I18N-5）` | RC=0（log:94-96） |
| D | 删 session-notification 的 `dsh.client` 块 | RC=1，2 处：`R-2-CM-PKG-8: …存在 src/client/ 目录、exports 存在 ./client 键…` + `R-1-CM-RT-4: 纯 Node 侧包未传 client: false…` | RC=0（log:118-121） |

四条均有 RC=1 与命中原文、均有还原后 RC=0 读数；A 还额外记了反方向（零 `SHARE-2`）与还原后 `mirrorGroups()`。**log 与回执一致，未发现「写了但没跑」的迹象。**

### B2 独立复跑（B 条，i18n 最便宜）——完整读数见附录 1

- 注入后：RC=1，唯一命中 `packages/dsh-ui-plus/src/client/i18n/index.ts: R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel`；与条款 :28 写明的期望消息**逐字一致**，也与 4.2 那次的 md5（`b54db0d…` → `23fce23…`）**逐字节一致**——说明 4.2 确实在同一份字节上跑过。
- 还原后：RC=0（`check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`），`git status --porcelain -- packages` 为空。
- 安全纪律：全程只执行了 `git checkout -- packages/dsh-ui-plus/src/client/i18n/index.ts`（精确路径，trap 兜底还原）；未用 `git checkout .` / `git checkout -- .` / `git stash` / `git restore .` / `git reset --hard` / `git clean`。前后指纹一致（见附录 1）。

**B 判定：通过（实跑为真）。**

---

## C · 4.3 计数重校（8 / 7 / 8 / 8）

### C1 四条口径的独立重算（我重算了全部四条，不只两条）

1. **画设置卡 = 8**：`PLUGINS_SETTINGS_CARD_ORDER` 当前 8 键（`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:64-73`：git-worktree 10 / open-in-editor 20 / session-notification 30 / ui-plus 60 / cost-panel 70 / figma-mcp 80 / open-design-mcp 90 / prompt-hub 100）；注册调用点 8 个包（每个包一份 `settings/register*.ts` 或 `client/index.ts`），8 个调用点全部传 `tab: PluginsSettingsTab`。
2. **聚合设置共处 = 7**：`docs/limits/ui-plus.md:29` 写「其他 7 个」，括号内反引号包名计数 = 7，且**不含 ui-plus**；集合 = 键集 − ui-plus。
3. **共享消费方 = 8**：用 `package.json` 的 `dependencies/devDependencies/peerDependencies` 精确取 `@heavenzhen999/dsh-plugin-shared`（带 scope）→ 8 个包；不带 scope 的 grep 会误得 0，这一坑属实。
4. **共用一条 Tab 的包 = 8**：8 个注册点 + 8 个键 + seat spec 两处硬断言 `toHaveLength(8)`（`plugins-settings-seat.spec.ts:405`、`:439`）。

三套独立取数（键集 / 注册点 / 依赖）我用脚本做了集合相等性核验：

```
order    8 dsh-cost-panel,dsh-figma-mcp,dsh-git-worktree,dsh-open-design-mcp,dsh-open-in-editor,dsh-prompt-hub,dsh-session-notification,dsh-ui-plus
register 8 （同一集合）
deps     8 （同一集合）
order==reg true   order==deps true
```

文档枚举与集合的逐项比对（python，数反引号包名）：

```
README.md:122          8 个画设置卡 → 8 项，== 键集  True
ui-plus.md:29          其他 7 个   → 7 项，== 键集 − ui-plus  True
plugin-shared.md:32    8 包共用一条 Tab（无枚举）            —
plugin-shared.md:33    消费方为 8 个 → 8 项，== 键集  True
```

### C2 沿革刻度（删包前 9）

- 删包前 order 表 **9 键**：`git show 283671a4^:…plugins-settings-seat.ts` 与 `git show 3d6550c6^:…` 均为 9 键（含 `'whale-on-desk': 50`）；删包后 8 键。`283671a4` 已确认是 HEAD 祖先。
- 删包前注册点 **9 个**（`git grep … 3d6550c6^ -- packages`，8 个现存活包 + whale）→「9 包共用一条 Tab」→ 8 成立。
- 删包前共享消费方 **9 个**（`git show 3d6550c6^:packages/dsh-whale-on-desk/package.json` 第 50 行依赖 scope 包名）→「消费方为 9 个」→ 8 成立。
- 删包前「其他 8 个插件包」（ui-plus 视角，9 − 1）→ 7 成立。

**「删包前 9」的刻度与实测一致。**

### C3 requirements / design / tasks 的口径自洽

- `requirements.md:42`（需求 3.1）已同步为 **8**。
- `requirements.md:55`（需求 4.4）四个数 8 / 7 / 8 / 8，并逐条给了定义：画设置卡 = 键集（排除 shared）；聚合共处 = ui-plus **之外**的同 Tab 包（= 画设置卡 − 1）；共享消费方 = 依赖 `@heavenzhen999/dsh-plugin-shared` 的包；共用一条 Tab = 乘客总数（含 ui-plus，与画设置卡同值但定义不同）。**三个集合的关系被明确讲清，7 未被折算成 8**。
- `design.md` / `tasks.md` 的 8 / 7 / 8 / 8 与实测一致；`design.md:226` 已把「三处」改「四处」。

### C4 2.3 被推翻的记录

回执 `impl-4.3.md` **如实记了推翻，没把它当正常改动**：§2「第一轮为什么按 6 改（根因，如实记录）」写明 spec 那组数来自陈旧文档、基数从来不是 9；§3 逐行表列出 `README.md:122 6→8`；`CONCERNS` 又写「第一轮按 6 / 5 / 6 落的 3 处已被本轮就地覆盖」。`tasks.md:106` 也写了「计数重校（包数 6 → 8）推翻了 2.3 的取值」。**这一点成立**（回执没点名「2.3 已通过评审」，见建议 D11）。

### C5 但 spec 文本对「第三次提交」自相矛盾（缺陷，见 D1/D2）

- `design.md:302` 仍写「C3 的提交**不得**包含 … 根 `README.md`」，与 `design.md:16`、`tasks.md:105-106` 直接冲突。
- `design.md:220` 的 3.1 行判据已改「计数为 8」，提交列仍写「C1 提交」——8 是 C3 才落地的。
- `tasks.md:97` 仍写「根 README 的设卡包数已是 8（由 2.3 承接）」——2.3 的落值是 6（`git show a299f8f4:README.md` = 6 项），8 是 4.3 重校产出。

**C 判定：数值全对、自洽面基本成立；但 spec 的提交边界文本未随裁定改完，4.4 按现有文本无法无歧义执行。**

---

## D · 两个悬而未决的判断

### D1 `2-common-跨包共享与复制.md:36` 的负例方向依赖

**结论：举例作为「同名不同内容不算镜像」的事实性陈述成立，不必换对象；但它不能充当「注入 → 命中 SHARE-2」的可复现演示，单向命中不说明对象选错，只说明命中的是登记项的伴随断言，不是「镜像」本身。**

依据（读判据实现，不猜）：

1. `mirrorGroups()`（`scripts/lib/share-scan.mjs:140-178`）按「包根相对路径 + 归一化文本」归组，≥2 包同文本才成组。实跑：`slot-contract.ts` 组 = cost-panel / git-worktree / open-in-editor / session-notification，**figma-mcp 不在组内** → 句子断言的事实为真。
2. `checkSharedMirrors()`（`scripts/check-repo.mjs:2199-2238`）：对已登记组（按 `relPath` 命中登记项，本路径登记了 `slot-seat` 伴随断言）逐成员要求从共享包 client 入口取 `SETTINGS_PLUGIN_ITEM_SLOT` 与 `SettingsPluginItemOwnerProps`；缺则报 `R-2-CM-SHARE-2: slot-seat 伴随断言不成立…`（`:2214-2221`）。「未登记镜像」那一支（`:2202-2211`）只在组未被登记时触发。
3. 因此两个方向的不对称有确定解释：
   - `cp figma(卡常量) → cost-panel`：组出现（figma + cost-panel 同文本），路径已登记，但两份都是卡常量内容、不 import 那两个名字 → 每成员报 2 条 → 共 4 条 `SHARE-2`。**命中的是伴随断言分支。**
   - `cp cost-panel(座位) → figma`：同样成组（4 个成员全是座位内容），但成员都 import 那两个名字 → 伴随断言成立 → `SHARE-2` 零命中（log:34-44 只出 `SHARE-4`×2 + `DOC-3`×1）。
4. 所以：若读者把这条当成「改坏就会报 SHARE-2」的复验，只有一半方向成立，且报出的语义是「伴随断言失败」，不是「同名不同内容」。条款要演示镜像分支，正确对象是**未登记路径**——既有负例（`probe-mirror.ts` 两包，2026-12-01 已验）正是干这个的。**故本条不必换对象**：它本就是定义句的边界举例，`design.md:341` 对它提的 4.2 要求也只是「确认不判为镜像」，已由判据同源读数满足。回执 `impl-4.2.md:244` 已如实把方向依赖写出来，属合格记录。
   - 可选：在该句后补半句「同内容时判据按登记项的伴随断言判，不按『同名』判」。（建议，不阻断）

### D2 删 `dsh.client` 连带 `R-1-CM-RT-4`：必须补注还是可选改进

**结论：Suggestion（可选改进），不是缺陷。**

依据：

1. 需求 4.2 只要求「判定应当报出该条款编号」——`R-2-CM-PKG-8` 确实报出，且引用的消息逐字为真；需求 4.3 只要求记录写明日期与命中消息——`impl-4.2.md:203-206` 与 log:109-110 **把 RT-4 连带一条如实列了**。两条验收标准均未要求「只报一条」。
2. 条款 :131 的「一次合并报出两处」指的是 PKG-8 一条消息内合并「`src/client/` 目录 + `exports ./client` 键」两处（判据 `checkNodeSideForm()` 的 `found.push` 顺序），这句话本身没说错。
3. 连带不是噪声而是结构必带：删 `dsh.client` 正是 RT-4「纯 Node 侧包」入档条件（`check-repo.mjs:772-782` 的 `!hasClientHalf(pkg.pkg)`），而眼下 8 份 `tsdown.config.ts` 都没传 `client: false`。但读者看到的那行自带条款号与原因（「纯 Node 侧包未传 `client: false`」），不会把 PKG-8 判读错；真正的信息缺口在 RT-4 自己的负例栏（只验「未使用共享 tsdown 工厂」，没验 `client:false` 分支），属既有条款缺口，不是本波次引入。
4. 因此：可补可不补。若要补，最省的是在 RT-4 的负例栏加一条 `client: false` 分支（那是缺口所在），或按附录建议把 PKG-8 的复验行补一句「另连带 R-1-CM-RT-4 一条」——两种都属可选清理，不应阻塞 C3。

---

## 缺陷清单

> 严重度定义：**阻断** = 4.4 按现有文本无法无歧义执行/验收；**应修** = 不修则带着已知矛盾进入 C3 提交；**建议** = 可选改进。

### D1（阻断）design.md 的 C3 约束没有随「README 计数行随 C3」裁定改写

- **位置**：`design.md:201`、`:207`、`:220`、`:233`、`:242`、`:300`、`:302`、`:348`、`:357`。
- **事实**：`design.md:302` 明写「C3 的提交不得包含 … 根 `README.md`」；`:300` 与 `:357` 仍把 C3 定义为「规则面」；`:201` 的时序图仍写「C3 规则面（standards/limits/规范维护）」；`:233`（6.2 判据）与 `:348` 仍写「只含规则面路径」；`:220` 的 3.1 行判据已是「计数为 8」但提交列仍是「C1 提交」（8 在 C3 才落地）。而 `design.md:16` 与 `tasks.md:105-106` 已按裁定改成「README 计数行随该次提交落地」。同一文件内两套互斥说法。
- **判定依据**：controller 裁定的改写要求是「就地改写 design 的 C3 约束」；`git diff` 显示 `design.md` 只改了 `:16/:31/:34/:156/:168/:169/:220(判据)/:226`，**`:302` 一字未动**。4.4 的核心核对项（提交路径清单）按 tasks 可过、按 design 必违。
- **最小整改**：`:302` 从禁止清单删「根 `README.md`」，改为「C3 的提交不得包含 `packages/**`、`历史计划归档`、`.kiro/specs/**`、`docs/todo/**`；根 `README.md` 只允许计数行（第 122 行）」；`:300/:357` 的 C3 标签改「规则面 + 计数重校」；`:220` 的 3.1 行提交列改「C3 提交」；`:233/:348` 的「只含规则面路径」改「只含规则面 + README 计数行」；`:207` 的「只由『一次提交只装规则修改』决定」同步改写。`:242` 的「包表行与计数」注明包表行已在 C1。

### D2（应修）tasks.md 4.3/4.4 对 README 的归属与 2.3 的归因错误；README 的编辑没有任务主

- **位置**：`tasks.md:97`、`:99`、`:100`（`_Boundary: C6`）、`:35`。
- **事实**：`:97` 写「确认根 README 的设卡包数已是 8（由 2.3 承接）」——2.3 的落值是 6（`git show a299f8f4:README.md`），8 是 4.3 重校产出，4.3 执行时不可能「已是 8」；`:100` 的边界是 C6（limits + 规范维护），但 README 的 6→8 实际由 4.3 改（`git diff README.md` 就是这处），没有任何任务文本授权这次编辑；`:35`（2.3 的可观察完成）仍停在「计数为 6 且枚举项数为 6」。
- **判定依据**：回执 `impl-4.3.md:170` 自述「改动面：README.md、docs/limits…」，与 `_Boundary: C6` 不符；`:97` 的「由 2.3 承接」与 `tasks.md:106` 的「推翻了 2.3 的取值」互相矛盾。
- **最小整改**：`:97` 改为「把根 README 的设卡包数改为 8（2.3 的 6 已被本次重校推翻），改动随 4.4 的 C3 提交落地」；`:100` 的边界补「+ 根 README 的计数行（按 2026-12-02 裁定）」；`:35` 加一句指针「（该取值已被 4.3 计数重校推翻为 8，见 4.3/4.4）」。

### D3（应修）本 spec 自身文档与回执没有提交落点

- **位置**：`tasks.md:105`（4.4 允许路径集）、`design.md:302`（C3 禁止 `.kiro/specs/**`）。
- **事实**：当前工作区还有未提交的 `.kiro/specs/20261202-remove-whale-on-desk/{requirements,design,tasks}.md`（M）、`.kiro/steering/roadmap.md`（M），以及 12 份 `task-back/*.md`（??，wave 3/4 回执 + 本轮 review）。C1 曾提交 spec 文档与 wave 2 回执（`git show --stat 3d6550c6` 含 `design.md`/`requirements.md`/`impl-2.x.md`/`review-2.x.md`），但这三者按 design:302 与 tasks:105 都进不了 C3。
- **判定依据**：若 C3 只装「规则面 + README 计数行」，提交后工作区仍非空，且**已入库的 spec 面仍是 C1 版本（6/5/6 的旧文本，如 `git show a299f8f4:…/requirements.md`）**，与实际落库的 8/7/8/8 互相矛盾；5.3 的「证据落盘」也没有提交落点。
- **最小整改**：在 `tasks.md:105` 的允许路径集显式加入 `.kiro/specs/20261202-remove-whale-on-desk/**`（本 spec 的 requirements/design/tasks 与 task-back 回执）与 `.kiro/steering/roadmap.md`，并同步 `design.md:302`；或明确「另立第四次证据/文档提交」并写明其路径集与 `check:all` 要求。二者择一，**必须在 4.4 前写清**。

### D4（应修）B / D 两处负例复验栏的日期对新对象是假的（2026-12-01）

- **位置**：`docs/standards/1-client-locales与样式.md:28`、`docs/standards/2-common-插件包骨架.md:131`。
- **事实**：两行的新对象是 `dsh-ui-plus` / `dsh-session-notification`，改写落笔于 2026-12-02 20:49（文件 mtime），实测在 21:00（`impl-4.2.log` 首行 `date: 2026-12-02`）；4.1 回执明说 B 的消息是「静态推导」、D「本步未实跑」。因此「已复核——2026-12-01：…」这个日期对这两半是假的。
- **判定依据**：需求 4.3 要求「记录写明复核日期与命中消息」，`design.md:225` 的核对面就是「负例复验栏文本核对」；`git diff` 只改了对象与消息、日期未动。仓库已有分半日期写法先例（`docs/standards/1-common-工程基线.md:88`：`2026-12-01…；2026-12-02…`）。
- **最小整改**：:28 后句改「…；**2026-12-02**：删 `dsh-ui-plus` 的 `zh` 侧…」；:131 的 session-notification 半标 **2026-12-02**（open-in-editor 半仍 2026-12-01）。只动 2 行，不动条款编号与判据。

### D5（建议）design 的 Modified Files 三处「旧值」带引号但与文件原文不符

- **位置**：`design.md:156`、`:168`、`:169`。
- **事实**：`「9 个画设置卡的插件包」`——README 删包前实为 **7 个**（`git show 3d6550c6^:README.md`，7 项；C2 tip 是 6 项）；`「与其他 8 个插件包」`——ui-plus 实为 **6**（limits diff 改前）；`「消费方为 9 个插件包」`——plugin-shared 实为 **7**（limits diff 改前）。只有「9 包共用一条 Tab」字面成立。9 / 8 是代码真值刻度（order 键集），不是被替换的文件原文；原表用「」引号时引的是字面值（旧版三行分别写 7 / 6 / 7，与文件一致）。
- **判定依据**：`git show 3d6550c6^:README.md`、`git show a299f8f4:README.md`、`git diff -- docs/limits`。
- **最小整改**：三种写法择一：去掉引号改标「真值 9 → 8」；或写「（文件当时已陈旧为 7）→ 8」；或保留真值刻度但在题注说明本列用 code-truth。

### D6（建议）旧值残留于规划面/请求面

- `tasks.md:35`（2.3 可观察完成）仍写「计数为 6 且枚举项数为 6」；`brief.md:25/38/39/57/67` 仍是 6 / 5 / 6。brief 作为「原初请求快照」保留可以，但建议在 brief 顶部或 4.3 处加一句「计数已被 4.3 重校推翻为 8 / 7 / 8 / 8」，避免 5.1 跨任务一致性核对读成矛盾。

### D7（建议）`impl-4.3.md:123` 的证据行不可按原文复现

- 写「`grep -rn "registerPluginsSettingsCard(" packages/*/src` 命中 8 处」；实跑输出 **9 行**：8 个调用点 + `packages/dsh-plugin-shared/.../plugins-settings-seat.ts` 的函数定义。结论（8 个包）不受影响，但证据行应写成「8 个调用点（另 1 行为 shared 内的定义）」或加 `| grep -v 'behaviors/plugins-settings-seat.ts'`。如此才符合「任何人都能按回执当场复现」。

### D8（建议）RT-4 连带命中不补注（即 D 区第 2 问的结论）

- 见上文 D2 结论：Suggestion。若要补，优先补 RT-4 自己的 `client: false` 分支负例，其次才是在 PKG-8 的复验行加一句「另连带 R-1-CM-RT-4 一条」。

### D9（建议）design 计划对象与实做不一致

- `design.md:165` 写「负例复验主例改 `dsh-open-in-editor` 并重跑」，实做主例是 `dsh-session-notification`（open-in-editor 保留在「单键形态」半）；`design.md:166` 写 `TRIGGER_STYLE / LABEL_STYLE`，实做是 `LABEL_STYLE / CHEVRON_STYLE`（`TRIGGER_STYLE` 在 select.tsx:53 也存在，但未被条款引用）。建议 4.4 前把这两行对齐实做，或注明「以实作为准」。

### D10（建议）需求 4.4 的观测面写窄了

- `requirements.md:55` 开头「当读者查看**两份 limits** 的消费方描述时」，但四个数里的「画设置卡 8」落在根 `README.md:122`（不是 limits）。建议改为「根 `README.md` 与两份 limits 的计数描述」。不影响验收判定。

### D11（建议）推翻记录没有点名 2.3 是「已评审通过的落值」

- `impl-4.3.md` §2/§3 如实记了根因与 before/after，但只写「README 的 6 当作既成事实」，没写「2.3 的 6 已通过评审，本次是对它的推翻」。建议补一句，避免后来者把它读成普通改动。

---

## 附录 1 · 独立复跑（B 条）完整读数

```
FINGERPRINT_BEFORE=7881cc9e61861d66e879585db271b5f1105561aa3fcd8444311ca8d86ad787c9
packages status before: []
pre md5: b54db0dfeee253f5c2cd3a86eb4918e0
pre line 67:   [KEY.enabledLabel]: '启用侧栏样式修正',
注入：删除该整行（含行尾换行）；注入后 md5 = 23fce2396a486936256bd7858678ef5f
  （与 impl-4.2.log 的改前/改后 md5 逐字相同 → 两次注入的字节一致）
git status --porcelain -- packages 注入期: [ M packages/dsh-ui-plus/src/client/i18n/index.ts;]
$ pnpm check:repo
$ node scripts/check-repo.mjs
packages/dsh-ui-plus/src/client/i18n/index.ts: R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel
check:repo失败（1 处）
[ELIFECYCLE] Command failed with exit code 1.
RC_INJECTED=1

还原：git checkout -- packages/dsh-ui-plus/src/client/i18n/index.ts   （精确路径，trap 兜底）
post-restore md5: b54db0dfeee253f5c2cd3a86eb4918e0
line 67 restored:   [KEY.enabledLabel]: '启用侧栏样式修正',
git status --porcelain -- packages = 空；git diff --stat -- <该文件> = 空
$ pnpm check:repo
check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））
RC_RESTORED=0
FINGERPRINT_AFTER=7881cc9e61861d66e879585db271b5f1105561aa3fcd8444311ca8d86ad787c9  （一致）
final packages status: []
```

未执行任何 `git checkout .` / `git checkout -- .` / `git stash` / `git restore .` / `git reset --hard` / `git clean`；未 commit；除本回执外未改任何仓库文件。

另：4.2 log 里的指纹 `5861fc2d…` 与本次基线 `7881cc9e…` 不同，原因是 4.2 之后 4.3 改了 README / limits / spec（本回执已核这些改动均为已述内容），不影响 4.2 日志的自证（其日志内前后指纹一致）。

## 附录 2 · 复核用命令（原文）

```
cd <worktree>
git status --porcelain
git -c core.quotePath=false diff -- README.md docs .kiro | shasum -a 256
git diff --stat -- scripts
git -c core.quotePath=false diff -U0 -- docs/standards | grep -c '^@@'
git -c core.quotePath=false diff -U0 -- docs/standards | grep -E '^[-+]#{2,4} '
grep -rn "registerPluginsSettingsCard(" packages/*/src
grep -n "tab: PluginsSettingsTab" packages/*/src/client/{settings,index.ts}
node -e "…dependencies/devDependencies/peerDependencies 含 @heavenzhen999/dsh-plugin-shared…"
git show 283671a4^:packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts
git show 3d6550c6^:packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts
git grep -n "registerPluginsSettingsCard(" 3d6550c6^ -- packages
node --input-type=module -e "import { mirrorGroups } from './scripts/lib/share-scan.mjs' …"
grep -n "toHaveLength(8)" packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts
grep -rn "6 个画设置卡\|7 个画设置卡\|9 个画设置卡\|其他 5 个插件包\|其他 6 个插件包\|消费方为 6\|消费方为 7\|9 包共用" README.md docs packages/*/README.md
python3（数四处枚举反引号包名 + 集合相等性）
pnpm check:repo（注入 / 还原各一次）
pnpm check:all（当前树，RC=0，9 项全 ok）
```

---

# 整改复评（第二轮，2026-12-02 22:59 CST）

聚焦复核：只判 D1–D4 是否闭合、新增裁定一条、两处未授权遗留，最后给 C3 的 GO / NO-GO。

基线：`HEAD` 仍为 `a299f8f4`；`git status --porcelain -- packages` 为空；本轮指纹 `git status --porcelain | shasum -a 256` = `6cf741c1d7ef94cdf61f5e6eaff57f50383aa280e09eb36c60737c0ffb4f5037`、`git diff -- . | shasum -a 256` = `c71cf4177bf4f502a388bbbb42d90c5b62d4603666bcb0801adf35a966005440`；`pnpm check:all`（worktree 内）= **RC=0，9 项全 ok**（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build；日志 `/tmp/review4b-checkall.log`，本地过程留档，不入库）。

## R-A · D1（design 的 C3 面）——闭合

复核命令与读数：

```
$ git -c core.quotePath=false diff .kiro/specs/20261202-remove-whale-on-desk/design.md | grep -n '不得包含'
105:+ - C3 的提交面 = 三面：…
106:+ - C3 的提交不得包含 `packages/**`、`历史计划归档`、`docs/todo/**`。
```

`grep -n 'C3 提交' design.md` 命中的 8 处（`:220` / `:223`–`:227` / `:233`）全是 traceability 表的「提交时点」，不是旧边界。逐行现状：

- `:300` 三次提交 = C1（删包 + 可执行引用 + 文档面）、C2（历史清零）、C3（规则面 + **计数重校面** + **本 spec 面**）。
- `:302` 三面定义：① 规则面 = `docs/standards/**`（3 文件）/ `docs/limits/**`（2 文件）/ `docs/规范维护.md`；② 计数重校面 = 根 `README.md` 的计数行（第 122 行 6 → 8 与补枚举项）；③ 本 spec 面 = `requirements.md` / `design.md` / `tasks.md` / `task-back/**` + `.kiro/steering/roadmap.md`。
- `:303` 禁止面收窄为 `packages/**`、`历史计划归档`、`docs/todo/**`——旧的 `根 README.md` 与 `.kiro/specs/**` 两项已从禁止面消失。
- `:304` 同批理由；`:305` `logs/` 不入库。
- `:201` 时序图、`:360` 迁移图节点改「C3 规则面 + 计数重校 + spec 面」；`:207` 流程理由含 README 与 spec 面同批；`:233` 6.2 判据改为「只含三面路径」；`:242` C3 组件行改「根 `README.md` 的计数行（包表行已在 C1 落地）」。

判定：闭合。C3 边界现在与 requirements 6.2（规则面单独一次提交，且不含删包 / 文档面 / 历史清零）互不矛盾。**上一轮 D1 说「design:302 一字未动」已不成立**。

## R-B · D2（tasks 的 2.3 事实与 4.3 授权）——闭合

- `tasks.md:97` 现文本：「同一核对里把根 README 的设卡包数改为 8（2.3 已评审落库的 6 已被本次计数重校推翻），README 的这处改动随 4.4 的 C3 提交落地，四处口径 8 / 7 / 8 / 8 互不矛盾」——事实是 6、不再是「已是 8」。
- `tasks.md:100` Boundary 现文本：`_Boundary: C6 + 根 README.md 的计数行（2026-12-02 裁定）_`——原本悬空的 README 编辑有了任务落点。

判定：闭合。`git show a299f8f4:README.md` 的 6 项、`git diff README.md` 的 6 → 8，两者都由这两行文本承接。

## R-C · D3（提交落点）——**路径面闭合，内容面有一处未跟上（见 R-F）**

`tasks.md:105`–`:108` 已逐类写全：规则面（standards 3 / limits 2 / 规范维护）、计数重校面（README 计数行）、本 spec 面（三件套 + `task-back/**` + `roadmap.md`），并明写不含 `packages/**` 与历史面。`design.md:302` 同步含 `roadmap.md`。

路径集本身闭合（见 R-I 实算，24 条全落在三面内）。但 roadmap 被纳入本面之后，其**内容**与 design / 实况矛盾，见 R-F——这是 D3 的残余，也是本轮唯一的阻断项。

## R-D · D4（负例栏日期）——闭合，且未伪造复跑

现文本：

- `docs/standards/1-client-locales与样式.md:28`：「已复核——**2026-12-01**：删 `dsh-cost-panel` 的 `en` 侧 `[KEY.panelLabel]` 报 …；**2026-12-02**：删 `dsh-ui-plus` 的 `zh` 侧 `[KEY.enabledLabel]` 报 …（退出码 1；还原后零命中、退出码 0）」。
- `docs/standards/2-common-插件包骨架.md:131`：「已复核——**2026-12-02**：`dsh-session-notification` 只删 `dsh.client` …；**2026-12-01**：`dsh-open-in-editor` 删 `dsh.client` 并移走 `src/client/` 后只报一枚键的形态 …」。

日期来源核对：`impl-4.2.md` 的 B（ui-plus）与 D（session-notification）复核日期均为 2026-12-02；`impl-4.2.md:250` 的 CONCERNS 明写「D 的另外两半（`dsh-open-in-editor` 的单键形态、`dsh-plugin-shared` 共享库例外）是 4.1 未改写的既有文本，不在本任务复验面，**未重跑**」，而 `cost-panel` / `open-in-editor` 两条在改写前就落着 12-01——保留 12-01 是对既有事实的如实标注，不是给新对象套旧日期。上一轮的 D4（用 12-01 概括 12-02 的新对象）已消除。

副作用一处（非阻断）：`impl-4.2.md:250` 的「我未改条款日期」现在只剩「4.2 当时未改」的字面真——整改后条款里已出现 12-02 分段。建议在该行末补一句「2026-12-02 第二轮整改按分半日期补了 12-02 分段，4.2 本身未改条款」，1 行。

## R-E · 新增裁定：`tasks.md:35` 改成 8 —— 讲得通，不建议再改

现文本：「可观察完成：两处文档内该包名零命中、根 README 计数为 **8** 且枚举项数为 **8**（原判据 6 / 6；2026-12-02 计数重校按真值上调，见 4.3）…」。

三者关系成立：requirements 3.1 现行验收就是 8；impl-2-3 记的是 12-01 按当时判据 6 / 6 交付并落库；括注显式写了「原判据 6 / 6」与「上调」，把「当时的 6」和「现行的 8」分在同一条的括号里，指向 4.3。**不构成「2.3 当时就该交 8」的误读**——要误读，前提是括注缺席或写成「已按 8 修正历史」。

唯一可挑的是排版位置：判据句先给 8、再在句尾补旧值，读者要读完括号才回到「2.3 交的是 6」。若想更稳（**非阻断，可不改**），把它拆成两段：判据只留现行值（「…根 README 计数为 8 且枚举项数为 8（现行判据）」），正文补一句「本任务 12-01 按当时判据 6 / 6 交付落库；12-02 计数重校推翻该取值，由 4.3 落 8（见 4.3 与 `impl-4.3.md`）」。这样与「同一事实不得新旧并存」的例外口径（只保留追溯括注）也更贴合。

## R-F · 阻断项 R1：`roadmap.md` 阶段 8 的提交切分与 design / 实况矛盾

现文本（`.kiro/steering/roadmap.md`）：

- `:182`「**Chosen**：一份 spec `20261202-remove-whale-on-desk` 装全套，提交按面切三次（删包与可执行引用 → **文档面与注释** → 规则面），规则面单独一次提交。」
- `:187`「**Boundary Strategy**：一份 spec 内三边界（可执行引用 / 文档与注释面 / 规则面），**历史清零随文档面同批**。」

实况：

- `git show --stat 3d6550c6`（C1）已含 `README.md`、`docs/limits/whale-on-desk.md`、`packages/dsh-plugin-shared/README.md`、6 处注释、seat 表与 lockfile——**文档面在 C1 就落了**。
- `a299f8f4`（C2）是「清零历史记录里已下线插件的引用」，只装历史面。
- `design.md:300`：C1（删包 + 可执行引用 + 文档面）、C2（历史清零）、C3（规则面 + 计数重校 + 本 spec 面）。

影响：`roadmap.md` 在 `design.md:302` 的本 spec 面里，本提交会把它固化。它是跨 spec 的 steering 记忆，后续会话据此描述本 feature 的提交结构，于是同一事实在仓里留下两个版本：roadmap 说「文档面第二刀、历史清零并批」，design 与 `git log` 说「C1 含文档面、C2 独立历史清零」。这正是 D3 要消灭的「已入库文本与实况不一致」，只是换了个文件。

最小整改（3 处，均在本次提交面内，不新增边界）：

1. `:182` 改为「提交按面切三次（删包 + 可执行引用 + 文档面 → 历史清零 → 规则面 + 计数重校 + 本 spec 面）」。
2. `:187` 改为「一份 spec 内三边界（可执行引用 / 文档面 / 规则面）；历史清零单独一次提交」。
3. `:177` 与 `:178` 之间补一个空行（`## 阶段 8` 紧贴上一行列表项，标题前无空行）。

## R-G · `design.md:259` 与 `:165` / `:166` 是否阻断 —— 均不阻断

- `:259` 现文本：「C3 的计数以「实际存在的插件包」为唯一真源，改数前先 `ls packages` 数一遍。」实测 `ls packages | wc -l` = **9**（含 `dsh-plugin-shared`），座位真值 8——照此句执行会多数 1，且与 requirements 4.4 的四口径（`PLUGINS_SETTINGS_CARD_ORDER` 键集等）冲突。但 C3 本次**不改数**（8 / 7 / 8 / 8 已在工作区，本轮独立重算全对），C3 的判据是 `grep` 计数与路径集，不执行这句；故**不阻断**。最小整改 1 行：「以 `PLUGINS_SETTINGS_CARD_ORDER` 键集为唯一真源（排除 `dsh-plugin-shared`；`ls packages` 会多数 1）」。因 design 已在本提交面内，顺手改无额外边界成本；若你裁定不改，可留到 5.1 之后。
- `:165` / `:166`（Modified Files 表：「`TRIGGER_STYLE` / `LABEL_STYLE`」「负例复验主例改 `dsh-open-in-editor` 并重跑」）：实做为 `LABEL_STYLE` / `CHEVRON_STYLE`，主例是 `dsh-session-notification`（12-02）+ `dsh-open-in-editor`（12-01）。该表是设计期的改动清单，实做由条款正文与 `impl-4.1` / `impl-4.2` 证成，**不阻断**，可留到 5.1 之后（顺手改亦可，非必须）。

## R-H · 其他非阻断

- `README.md` 的 diff 只有 1 行（`--numstat` 1 / 1），未越出 `design.md:302` 的「只允许计数行」。
- 规则面 diff 与 4.1 / 4.3 的落值一一对应：`1-client` 2 行（负例栏 + 行内样式边界）、`2-common-插件包骨架` 1 行（负例栏）、`2-common-跨包共享与复制` 1 行（同名不同内容举例）、`规范维护` 1 行（去标识化）；无新增/删除段落，无标题改动（`git diff -U0 docs/standards | grep -c '^@@'` = 4）。
- 枚举计数独立复核：README`:122` = 8 个包名、`ui-plus.md:29` = 7 个、`plugin-shared.md:33` = 8 个、`plugin-shared.md:32` = 8 包共用（该行无包名枚举）——与 8 / 7 / 8 / 8 一致。

## R-I · C3 应当包含的路径集（`git status --porcelain` 实算，24 条）

| # | 路径 | 归类 |
| --- | --- | --- |
| 1 | `README.md` | 计数重校面（仅 :122 计数行，1 / 1） |
| 2 | `docs/limits/plugin-shared.md` | 规则面（4.4） |
| 3 | `docs/limits/ui-plus.md` | 规则面（4.4） |
| 4 | `docs/standards/1-client-locales与样式.md` | 规则面（4.1） |
| 5 | `docs/standards/2-common-插件包骨架.md` | 规则面（4.1） |
| 6 | `docs/standards/2-common-跨包共享与复制.md` | 规则面（4.1） |
| 7 | `docs/规范维护.md` | 规则面（4.5） |
| 8 | `.kiro/specs/20261202-remove-whale-on-desk/design.md` | 本 spec 面 |
| 9 | `.kiro/specs/20261202-remove-whale-on-desk/requirements.md` | 本 spec 面 |
| 10 | `.kiro/specs/20261202-remove-whale-on-desk/tasks.md` | 本 spec 面 |
| 11 | `.kiro/steering/roadmap.md` | 本 spec 面（**内容待 R1 整改**） |
| 12 | `…/task-back/impl-3.1.md` | 本 spec 面 |
| 13 | `…/task-back/impl-3.2.md` | 本 spec 面 |
| 14 | `…/task-back/impl-3.3.md` | 本 spec 面 |
| 15 | `…/task-back/impl-4.1.md` | 本 spec 面 |
| 16 | `…/task-back/impl-4.2.md` | 本 spec 面 |
| 17 | `…/task-back/impl-4.3.md` | 本 spec 面 |
| 18 | `…/task-back/known-residuals.md` | 本 spec 面 |
| 19 | `…/task-back/review-3.1.md` | 本 spec 面 |
| 20 | `…/task-back/review-3.1b.md` | 本 spec 面 |
| 21 | `…/task-back/review-3.2.md` | 本 spec 面 |
| 22 | `…/task-back/review-3.2b.md` | 本 spec 面 |
| 23 | `…/task-back/review-3.3.md` | 本 spec 面 |
| 24 | `…/task-back/review-4.md`（本回执） | 本 spec 面 |

合计：规则面 6、计数重校面 1、本 spec 面 17，**「不该进」= 0**（无 `packages/**`、`历史计划归档`、`docs/todo/**`、`scripts/**`；`git diff --cached` 为空，未暂存任何东西）。路径集层面无第四类，不因此判 NO-GO。

## R-J · GO / NO-GO

**NO-GO**——唯一原因是 R1（roadmap 阶段 8 的切分文本）。它不是路径问题，而是 D3 的内容面残余：本提交会把一段与 `design.md:300` 和 `git log` 都矛盾的 steering 文本固化，和本轮整改的目的（让 spec 面与实况一致）相反。

R1 的 3 处改完后即为 GO：D1 / D2 / D4 已闭合，D3 路径面闭合，`:35` 的 8 自洽，路径集 24 条全在三面内，`pnpm check:all` RC=0。R-G 的两处与 R-H 的一处都不是阻断条件，可与 R1 同批顺手改，或留到 5.1 之后。

本轮只读：除本回执（含首行状态标注）外未改任何仓库文件；未 commit、未 stash、未使用任何整目录还原命令。

STATUS: CHANGES_REQUESTED
