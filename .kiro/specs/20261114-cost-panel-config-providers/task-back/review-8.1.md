---
STATUS: CHANGES_REQUESTED
VERDICT: CHANGES_REQUESTED
TASK: 8.1 详情弹层
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-8.1.log
---

## 结论

实现与设计稿 `design/cost-panel-sidebar/detail.html` 在**声明层**逐条对齐，测试的判别力经变异验证为真（5 条变异全部按自述红掉、断言全为 `AssertionError`），六项门禁全绿。**但有一处未申报的实质偏离**：`<h3 class="name">` 与 `<p class="limit">` 没有清掉浏览器 UA 的默认外边距，实测段高比设计稿高 27px、整张弹层高 58px（+17%）。`impl-8.1.md` 的「与设计稿逐项对齐」表把 `.itemTop` / `.limit` 记为「逐条同值」，与实测不符。按判定口径（偏离设计稿未申报 + 回执与事实不符）给 CHANGES_REQUESTED；修复量两行。

## 一、设计稿逐项对齐核对表（`design/cost-panel-sidebar/detail.html` 第 13–76 行）

几何与派生数据均为**实测**：headless Chrome 148（`~/.cache/puppeteer`）+ CDP `getComputedStyle` / `getBoundingClientRect`，一份按实现 DOM 复刻的探针页 + 直接加载设计稿原页。

| # | 项 | 设计稿取值 | 实现落点 | 是否偏离 |
|---|---|---|---|---|
| 1 | 宽 | `360px` | `.sheet{width:360px}` | 否 |
| 2 | 一列到底 | 单列块级堆叠 | `.sheet{flex;column}` + `.list` | 否 |
| 3 | 圆角 / 描边 | `--radius` / `1px --line` | `--dcp-radius`（10px）/ `--dcp-line` | 否 |
| 4 | 阴影 | `0 8px 24px rgba(24,24,27,.08), --shadow` | `color-mix(in srgb, var(--dcp-text) 8%, transparent)` | 已申报（偏离 1） |
| 5 | 头 | `flex;baseline;space-between;padding:14px 16px 12px`+下边线 | `.head` 逐条同值（`--dcp-sp-16`=16px） | 否；多写 `gap:12px`（space-between 下无视觉影响，未申报，无害） |
| 6 | 标题 | `--fs-13`/600/`-0.01em` | `.title`，且 `margin:0` | 否 |
| 7 | 头右时间 | 12px/`--muted`/mono | `.when`（+`tabular-nums`） | 否（取值口径见必查 8） |
| 8 | 段 | `padding:12px 16px`、`1px --line-soft`、末段无边线 | `.item`（`--dcp-sp-12/16`）+ `.item:last-child{border-bottom:0}` | 否（选择器口径已申报为偏离 3） |
| 9 | 段首行 | 点 6×6 + 名 + 右端胶囊，`gap:7`、`margin-bottom:5` | `.itemTop`；点取 strip `.dot`（宽高各 6px） | 声明同值，**实测行高 41px vs 设计 22px** → 见 Blocker B1 |
| 10 | 实例名 | 12px/600/`-0.01em` | `.name`（12px/600/`-0.01em`，另加单行省略） | **偏离未申报：缺 `margin:0`** |
| 11 | 类型胶囊 | `margin-left:auto`、pill、`1px 7px` | `.kind` 逐条同值 | 否 |
| 12 | 读数行 | `flex-wrap`+`gap:9`+mono+`tabular-nums`+`--muted` | `.itemRead` 逐条同值 | 否 |
| 13 | 数值着色 | `<b>` 默认 `--text`、`.hot`→warn、`.out`→danger | 直接挂 strip 的 `.quotaValue`/`.hot`/`.out` | 否（同一批哈希类名） |
| 14 | 分隔点 | 2×2、`#D4D4D8`、`align-self:center` | strip 的 `.sep`（2×2、`--dcp-idle`、center） | 否（色值走 token，已申报） |
| 15 | 阈值行 | `margin-top:4px`、mono、`tabular-nums` | `.limit{margin-top:4px;…}` | **偏离未申报：`<p>` 的 `margin-bottom` 仍是 UA 12px** |
| 16 | 原因行 | 12px、`--muted`、`line-height:1.6` | `.note{margin:0;line-height:1.6}` | 否 |
| 17 | 脚 | `flex;gap:8;padding:12px 16px`+上边线+`--bg` | `.foot` 逐条同值 | 否 |
| 18 | 脚双钮 | 各 `flex:1`、高 32、`--radius-sm`，后者 primary | `.btn` / `.btn.primary` | 否 |
| 19 | 字号 | 统一 12，标题 13 | `.title` 13、其余 12 | 否 |

实测（同分辨率、同 DOM 结构）：

| 量 | 设计稿 | 实现 | 差 |
|---|---|---|---|
| `.item-top` / `.itemTop` 高 | 22px | **41px** | +19px |
| 首个订阅段高 | 94px | **121px** | +27px |
| 三段整张 `.sheet` 高 | 344px | **402px** | +58px（+17%） |
| `.name`（h3）margin-top/bottom | 0 / 0 | **12px / 12px** | UA 默认未清 |
| `.limit`（p）margin-top/bottom | 4 / 0 | 4 / **12px** | UA 默认未清 |

## 二、必查清单逐条判定

1. **与设计稿逐项对齐**：18/19 项对齐，1 项（第 9/10/15 行的边距）**未申报偏离**。实现者自述的 6 条偏离逐条核实**全部属实**：阴影、两种 hover、`:last-of-type`→`:last-child`（设计稿同级确有 `.sheet-foot` 也是 `div`，该选择器恒不命中，分析正确）、遮罩+滚动+省略+focus-visible+disabled 增补、头部单处时间、损坏徽标 `--dcp-danger`。**未申报的另有 1 处无害项**：`.head{gap:12px}`（第 5 行）。
2. **复用 vs 另造**：**真共用，不是复制**。`instance-dialog.tsx` 从 `instance-strip-card.tsx` 取 `toneClassOf`/`dotClassOf` 与本模块 `stripCss` 的 `.sep`；D0② 断言 `valuesOf()[0].className === stripCss.quotaValue`（同一哈希类名字符串），M5 变异（`toneClassOf('normal')`）同时红掉 D0② 与 D4⑮，证明两处取色同源。`dotClassOf` 的抽取还消掉了条内原来的三元表达式，无第二套声明。耦合面：详情组件依赖额度条样式表的 6 个类名，若被改名，D0② 会以 `undefined ≠ "undefined"` 变红——有守卫，可接受（评见 F2）。
3. **损坏段写操作数为 0**：是**计数**断言，不是「找不到某 testId」。`CONTROLS = 'button, input, select, textarea, a[href]'`，坏段 `toHaveLength(0)`；且 D3⑫ 对**每个**段（含好段）计数为 0。M2 变异（坏段追加一枚 `<button>`）红掉 3 例，证明计数有效。**缺口**：控制器要求的「一段损坏 + 两个正常」共存用例**不存在**，现有是「1 坏 + 1 好」两段（`renderDialog({providerCandidates:[deepseek]})` + `[SUBSCRIPTION, BALANCE]`）。
4. **取自已投影状态**：D1③ 喂两份投影（读数 80→62，阈值 20/10/5→45/35/25），断言段内 `<b>` 与阈值行逐字段变化且旧值不残留；D1⑤ 另用两份 `fetchedAt` 验最大值。非「渲染出文字」类恒真。
5. **打开期间随状态更新同步刷新**：D4⑮ 注入新读数后文本 80%→12%、着色同步转 `hot`，且 `segBefore.isSameNode(segAfter)` 与 `valueBefore.isSameNode(value)` 双节点同一；D4⑯ 加一家后已有段仍是同一节点。**节点不重建**的断言成立。
6. **关闭不改配置**：D5⑰ 深冻结投影 + 遮罩关闭，断言 `onRefresh`/`onOpenSettings` 未触发、`fetch` 零调用、投影 JSON 不变（就地改写会炸冻结对象）；D5⑱ 验 `Esc` 路径。M7 变异（关闭时先调 `onRefresh`）红掉 D5⑰，判别力确认。
7. **反向自证的处理**：按控制器裁决落地。D3⑬ 用**同一 `CONTROLS` 口径**在弹层根上数到脚上两枚钮（`data-dialog-action` 依次 `refresh`/`settings`），证明计数器非空转；更强的 D3⑫「每段控件数皆 0」在场。M2 中该口径同时红掉，替代方案**确实能证明计数手段有效**。
8. **「最近刷新时间」口径**：实现取各实例 `fetchedAt` 最大值、全 0 写 `—`（`KEY.panelUnavailable` = `—`），与设计稿头部单处一致。`tasks.md` 9.1 **现在确有该条款**（工作区未提交的控制器改动，第 210 行：「各实例刷新时间自此不再同步：详情弹层由单处头部时间改为按段显示各自的刷新时间（8.1 落的是同步口径下的头部单处，设计稿只画了那一种）」），措辞与 8.1 实现不矛盾，且 9.1 的可观察完成同步加了「详情各段的刷新时间与各自实例的取数时刻相同」。
9. **边界外改动是否合理**：`toneClassOf`/`dotClassOf` 是 2 行映射器（表本身留在原处），`isPercentKind` 由私有改导出、`kindLabelKeyOf` 从 `kindLabelOf` 拆出键版——均为**最小必要**，没有搬动实现、没有放宽类型（`kindLabelOf` 的形参反而收窄到 `CostPanelKey`）。更简做法是建中立模块（如 `shared/instance-kind.ts`），但那要动第二处边界、属更大改动，本票的取舍可接受。扩散风险：导出只是**读**共享口径，改口径仍须改 strip/settings 内部，不构成「谁都能改」。唯一新增事实：`panels → settings` 的运行时依赖由本票**首次**引入（全仓仅此一处，详见 F1）。
10. **新增 i18n 键 0 条**：属实。`git show 0247e04 -- '*i18n*'` 为空；组件内零硬编码中文（grep 无匹配），文案全走 `KEY`，`t` 收窄为 `StripT`（`CostPanelKey` 键域）。
11. **规范**：`R-1-CM-TYPE-2` 无 `as never`（grep 零命中，`check:repo` RC=0）；`R-1-CL-I18N-4` 新样式表为与组件同名同目录的 `.module.css`，无 `styles/`、无运行期注入（RC=0）；`R-2-CM-PKG-3` 未新增目录/根文件（RC=0）；`R-1-HS-CFG-6` 本票不触 host 配置与凭据，无作用点（RC=0）。新样式表**零字面色值**（`#hex`/`rgb(` 均无命中），且 `tokens.spec.ts` 的字面量扫描递归覆盖 `src/client/**` 的 `.css`/`.tsx`（`styleAndViewFiles`），新 CSS **在扫描面内**。
12. **4.x 依赖**：`tasks.md` 4.1/4.2/4.3 均为 `[x]`；组件只用 `InstanceStateView` / `thresholds` / `providerCandidates` / `PROVIDER_LABELS` / token 变量，未反向依赖 8.2 或 9.1（`quotaOf` 由宿主注入，缺省走无数据态）。`_Depends: 4.1, 4.2, 4.3` 成立。

## 三、变异实验（5 条红 + 1 条判别力探针）

流程：`cp` 备份到 `/tmp/mut-8-1/` → python3 断言锚点后单处替换（语法有效，无反引号/花括号破坏）→ 全包 `pnpm test` → 取失败用例名与计数 → `cp` 还原 → `cmp` 逐字节核对。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例（实测） | 失败数 | 与自述一致 |
|---|---|---|---|---|---|
| M1 | `instance-dialog.tsx:117` | `formatPercent(thresholds[row.field])` → `formatPercent(20)` | D1③「换一份投影…逐字段跟着变」、D1⑥「阈值行文本由该实例自己的三窗口下限拼出」 | 2 | ✓（自述 D1③、D1⑥，2 例） |
| M2 | `instance-dialog.tsx:198` | 坏段 `</p>` 后追加 `<button type="button" data-mut />` | D3⑪「损坏段内控件数为 0…」、D3⑫「每个实例段控件数都是 0」、D3⑬「反向自证…数到脚上两个按钮」 | 3 | ✓（自述 D3⑪⑫⑬，3 例） |
| M5 | `instance-dialog.tsx:156` | `toneClassOf(cell.tone)` → `toneClassOf('normal')` | D0②「着色类不复写…」、D4⑮「注入新读数…同一节点」 | 2 | ✓（自述 D0②、D4⑮，2 例） |
| M6 | `instance-dialog.module.css:46` | `width: 360px` → `width: 320px` | D0①「宽 360、一列到底…」 | 1 | ✓ |
| M7 | `instance-dialog.tsx:275` | `onClose?.()` → `{ void onRefresh?.(); onClose?.() }` | D5⑰「打开后关闭：实例投影逐字段不变…」 | 1 | ✓ |
| GAP | `instance-dialog.module.css:148` | `gap: 9px` → `gap: 20px` | 无（`RC_TEST=0`，1377 全绿） | 0 | 判别力探针：D0 **未钉** `.itemRead{gap}` |

每条都核对了失败原因类型：`AssertionError` 出现次数分别为 2 / 3 / 2 / 1 / 1（与失败数逐一相等），`SyntaxError=0`、`PARSE_ERROR=0`，无 React 报错、无防护性抛错冒充红。实现者自述 7 条变异我复现了其中 5 条，**用例名与失败数逐条属实**。

## 四、还原证明

```
M1 CMP_TSX=IDENTICAL  CMP_CSS=IDENTICAL
M2 CMP_TSX=IDENTICAL  CMP_CSS=IDENTICAL
M5 CMP_TSX=IDENTICAL  CMP_CSS=IDENTICAL
M6 CMP_TSX=IDENTICAL  CMP_CSS=IDENTICAL
M7 CMP_TSX=IDENTICAL  CMP_CSS=IDENTICAL
GAP CMP_TSX=IDENTICAL CMP_CSS=IDENTICAL
```

还原后 `git status --porcelain -uall` 只剩控制器的 `tasks.md` 未提交改动（本回执写入前的状态），工作区无实现文件改动。

## 五、门禁（自跑，串行）

| 门 | 命令 | RC | 读数 |
|---|---|---|---|
| TC | `pnpm -C packages/dsh-cost-panel typecheck` | **0** | `tsc --noEmit` 无输出 |
| TEST | `pnpm -C packages/dsh-cost-panel test` | **0** | 52 文件 / **1377 例** 全过 |
| BUILD | `pnpm -C packages/dsh-cost-panel build` | **0** | `lib/client.js 192.36 kB`，Build complete |
| LINT | `pnpm lint`（oxlint） | **0** | 零 finding |
| FMT | `pnpm fmt:check` | **0** | 615 文件全部合规 |
| REPO | `pnpm check:repo` | **0** | 扫描 18 段 / 9 包，通过 |

## 六、机械检查

- 残留占位标记（`TBD/TODO/FIXME/HACK/XXX`）：改动文件 **0 命中**。
- 硬编码密钥/凭据：0 命中。
- `as never`：0 命中（`src` 与 `tests` 全扫）。
- 组件内硬编码中文：`instance-dialog.tsx` 字符串字面量 **0 命中**。
- 新 i18n 键：0（`git show 0247e04 -- '*i18n*'` 空）。
- 边界：本票 `_Boundary: client/panels/instance-dialog`；改动文件为 4 个源文件 + 1 个测试，其中 `instance-strip-card.tsx`、`config-provider-card.tsx` 在边界外——控制器已裁决保留、不计越权，我按「最小必要」复核通过（见必查 9）。

## 七、严重级别发现

### Blocker

**B1 · `<h3 class="name">` 与 `<p class="limit">` 未清 UA 默认外边距，段高与整张弹层比设计稿高 17%（未申报偏离 + 回执断言与事实不符）**
- 定位：`src/client/components/panels/instance-dialog.module.css:112`（`.name`）、`:156`（`.limit`）。
- 事实：全仓与本包均无全局 reset（`packages/**/src/**/*.css` 无 `h1,…{margin}` 一类规则；宿主 `apps/web/dist` 的 `h1{…margin:32px 0 16px}` 是 markdown 作用域），故 UA 默认 `h3{margin-block:1em}`、`p{margin-block:1em}` 生效。实测 `h3` 的 margin-top/bottom = **12px/12px**（设计稿 0/0），`.limit` 的 margin-bottom = **12px**（设计稿 0）。连带：`.itemTop` 高 **41px vs 22px**，首个订阅段 **121px vs 94px**，三段整张 sheet **402px vs 344px**。
- 佐证：同包其余三处标题都显式清边距（`.title{margin:0}`、`credential-dialog .title{margin:0}`、`config-provider-card .instanceName{margin:0}`），说明「无 reset」是本仓既定事实，本文件是唯一的例外。
- `impl-8.1.md` 的对齐表把 `.itemTop`（段首行）与 `.limit`（阈值行）记为「逐条同值」，与本测不符。
- 修法（两行）：
  ```css
  .name { margin: 0; /* 其余保持 */ }
  .limit { margin: var(--dcp-sp-4) 0 0; /* 替换现有 margin-top */ }
  ```
  修完建议顺手让 D0 断言这两条（见 S1）。

### Suggestion

**S1 · D0 的形态断言只钉了一部分设计稿取值，恰好漏掉导致 B1 的那一类**
`dsh-cost-panel/tests/client/components/panels/instance-dialog.spec.tsx:126-160` 钉了 width/padding/border/radius/字号，但未钉 `.itemTop{gap:7px;margin-bottom:5px}`、`.itemRead{gap:9px}`、`.limit{margin-top:4px}`、`.note{line-height:1.6}`、`.foot{gap:8px;padding:…;background}`、`.sep{2×2}`。GAP 变异（`gap:9px→20px`）全绿即证。建议按同样 `cssRuleOf(...)+toContain(...)` 手法补齐，并把 `margin: 0`（B1）一并钉住。

**S2 · 「一段损坏 + 两个正常」共存用例缺失**
`spec:335-342` 的「每个段控件数皆 0」只覆盖 2 段（1 坏 `inst-sub` + 1 好 `inst-bal`）。控制器要求的是 1 坏 + 2 好。建议把 `instances` 扩到三家（或加一例），断言 3 段、其中 1 段 `data-dialog-broken="true"` 且每段控件数 0。

**S3 · 「每段的读数与阈值都存在」与金额段无阈值行之间的口径张力**
`tasks.md:189` 的可观察完成写「每段的读数与阈值都存在」，实现按设计稿与「每家按自己口径排」对**绝对余额段不出阈值行**（`spec:274-278` 显式断言为 null）。这属于设计稿优先的合理取舍，但与票面字面不符，且未列入 6 条偏离。建议控制器像「头部时间」那样裁决一次并落一句进 `tasks.md`（例如 9.x 或 8.2 的说明），避免后续被当成漏实现。

### FYI

**F1 · `panels → settings` 的运行时依赖由本票首次引入**
`instance-dialog.tsx:51` 从 `../settings/config-provider-card.tsx` 取三个纯函数，是全仓 `panels/` 下**唯一**一处指向 `settings/` 的 import。共用一个判定源是对的；若后续要在其它面复用，建议把 `isInstanceBroken`/`isPercentKind`/`kindLabelKeyOf` 提到中立模块再导出，切断组件模块间的运行时依赖。本票不必改。

**F2 · 详情组件依赖额度条样式表的 6 个哈希类名**
`.dot`/`.dotWarn`/`.dotDanger`/`.dotIdle`/`.sep`/`.quotaValue(+.hot/.out)` 由 `stripCss` 提供。这是「同一份声明」的正确做法，代价是两个组件的样式表间有隐式契约；D0② 已能守住（类名消失会红）。可接受。

**F3 · `.head` 多写 `gap: var(--dcp-sp-12)`**（设计稿无）：`justify-content:space-between` 下只在内容需要收缩时才有差别，无视觉影响，未申报但无害。

**F4 · `tasks.md` 8.3「详情测试」与本票交付重叠**
8.1 已交付 19 例，正好覆盖 8.3 列的四条（逐实例投影字段/损坏段操作数/打开期间更新/关闭不改配置）。8.3 现为空票，需控制器决定「并入 8.1 勾掉」还是留作集成增强，否则重复计票。

**F5 · `spec:348` 的 `as unknown as HTMLElement[]`** 是多余双重断言（`querySelectorAll` 结果直接展开即可），不违反 `R-1-CM-TYPE-2`（只禁 `as never`），门禁不拦，属可读性小瑕。

**F6 · `.name` 用 `<h3>`（设计稿为 `span`）** 是语义提升，但正是它带来 B1 的 UA 边距；若改回 `span`（或 `<span role="presentation">` 内的文本容器）也能修 B1，修法任选其一。

## 八、一句话总结

形态、复用、只读性、投影驱动与门禁都成立，唯一实质问题是标题/阈值行没清浏览器默认外边距导致整张弹层比设计稿高 58px，且回执把它记成了「逐条同值」——两行 CSS 修完即可放行。
