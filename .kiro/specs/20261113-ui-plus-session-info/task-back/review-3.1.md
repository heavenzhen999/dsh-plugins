---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.md
---

## 变更摘要

- 真实改动面（首要事实来源）：`git status --porcelain -uall` 仅两行——`packages/dsh-ui-plus/src/client/components/badge/badge.module.css`（改）+ `task-back/impl-3.1.md`（回执）；`git diff --stat` = 1 文件 / +10 −6。基线 `7ce8c9b0`。
- 实质改动只有三处：① 容器 `max-width: 260px → 360px`（第 35 行）；② 复制位注释口径（第 69–74 行）；③ 播报位需求号 `4.4 → 4.8` 与表头 `3.2 / 3.3 → 3.2 与后续调整`。`.badgeCopy` / `.badgeLive` 的**规则体在 HEAD 即已存在且本次未改**，属 context 行。
- 七条点名判据：零 `!important` ✓ / 不越界 ✓ / 锚点保留 ✓ / 两个功能位可用 ✓ / 三段宽度 ✓ / 取证成立 ✓ / 178 例不减 ✓。见证据明细。
- 零 Critical、零 Important；5 条 Suggestion、2 条 FYI（均不阻断）。

## 证据明细

### 1. 零 `!important`

```
$ grep -rn '!important' packages/dsh-ui-plus/src → 1 处，且在第 11 行块注释内（「不用 `!important`：…」）
$ git show HEAD:…/badge.module.css | grep -c important → 1（同一处注释，改前亦为 0 条声明级命中）
$ node scripts/check-repo.mjs styles → RC=0（五类形态含第五类「`.module.css` 内 `!important`」，先 stripCssComments）
$ grep -c 'important' packages/dsh-ui-plus/lib/client.js → 0
```

判据面补充：`scripts/check-repo.mjs:1303` 的第五类形态（`R-1-CL-I18N-5`）剥块注释后扫描，本表命中 0；产物（lightningcss 压缩输出）内亦为 0。

### 2. 不越界

- 源码改动只有徽章样式表 1 个文件；**未改** `src/client/components/settings/ui-plus-settings-card.module.css`（设置卡样式表）、`src/client/behaviors/ui-plus.module.css`（侧栏 chrome）、任何 `.ts/.tsx`、`scripts/**`、`docs/**`。
- 未改组件渲染与复制交互（`model-badge.tsx` / `session-id-badge.tsx` 零改动），未改入口门控（4.1 承接），未改 `tasks.md`，未提交。
- 无 `:global(...)`、无 `html` / `body` / `:root`、无裸元素起头的选择器；7 条选择器全部类选择器起头（剥注释后）。`styles` 段第四类（不得 `:global(.dsh-plugin-shared-*)` 复制共享 chrome）RC=0。

### 3. 锚点保留

```
badge.module.css:30  .badge[data-dsh-plugin='ui-plus'] { … }
```

- 容器规则的选择器与属性锚点逐字未变；`> .badgeIcon` / `> .badgeIcon > svg` / `> .badgeText` / `> .badgeCopy`（含 `:hover` / `:focus-visible`）五条后代规则同锚点，全部保留。
- 未改名、未降级为类名锚定，故依赖锚点的既有用例与门禁判定面不受影响（`styles` 段只按文件路径面判定，不校验该类是否存在——见第 6 节）。
- 产物侧：`lib/client.js` 内 `data-dsh-plugin` 7 处（6 条选择器 + 表头注释），与源码 7 处一致，锚点未丢。

### 4. 两个功能位

**最右复制位（`.badgeCopy`，第 75–96 行）**

- 命中条件成立：模型徽章容器 `model-badge.tsx:125` 为 `<span className={css.badge} data-dsh-plugin="ui-plus">`，与 `> .badgeCopy` 的锚点/类名/直接子节点三重前提吻合（组件当前尚未渲染 `<button>`，渲染属 3.2，本票只负责让该位可命中）。
- 不被裁切：`.badgeCopy { flex: none }`（= `0 0 auto`，不收缩），宽度竞争由 `.badgeText { flex: 1 1 auto; min-width: 0 }` 先让位；容器 `overflow: hidden` 时按钮本体不进入溢出区。
- 可点击：`cursor: pointer`、`background: transparent` / `border: none` reset、`opacity: .55 → :hover 1`、`:focus-visible` 有 2px 描边。尺寸由组件传入的图标决定（既有消费者 `session-id-badge.tsx:133–142` 用 `<button className={css.badgeCopy}>` + `size={12}` 图标），本票范围内无尺寸声明可加，属既有形态。
- 产物原文：`p3PX0G_badgeCopy{color:inherit;cursor:pointer;opacity:.55;background:0 0;border:none;flex:none;justify-content:center;align-items:center;margin:0;padding:0;display:inline-flex}`。

**隐藏播报位（`.badgeLive`，第 106–116 行）**

- 对辅助技术可见：`position: absolute` + `width/height: 1px` + `margin: -1px` + `padding: 0` + `overflow: hidden` + `clip-path: inset(50%)` + `white-space: nowrap` + `border: 0`；全文无 `display: none` / `visibility: hidden` / `opacity: 0`（`grep -cE` = 0），节点留在无障碍树内，满足需求 4.8。
- 零占位：绝对定位 + 1×1，不进入单行 flex 流；不挂属性锚点是设计选择（该节点渲染在容器外，挂锚点会整条失配），与 design 的 ModelBadge Implementation Notes（第 266 行「播报位渲染在容器外并带 `badgeLive` 裸类名」）一致。
- 产物原文：`p3PX0G_badgeLive{clip-path:inset(50%);white-space:nowrap;border:0;width:1px;height:1px;margin:-1px;padding:0;position:absolute;overflow:hidden}`。

### 5. 三段宽度

- 只改一处上限：`max-width: 260px → 360px`；**未删任何既有规则**（截断三件套 `flex/min-width/overflow/text-overflow`、`white-space: nowrap`、容器 `overflow: hidden` 全部原样），**未改共享变量**（该值本就是字面量，非 `--dsw-*` token），未改 `padding` / `gap` / 字号。
- 与 design 的一致性：design File Structure Plan 第 144 行只写「`max-width` 随三段行放宽」，全文档无具体像素值（`grep 'max-width\|360px\|260px'` 结果仅此一处 + 第 24 行注释），故 360px 属实现自定值，与 design 无冲突也无硬数字可对。
- 三段拼装形态（`contracts.ts:103–113`）= `providerLabel · modelLabel　effortLabel`（`SEGMENT_SEPARATOR` + `EFFORT_PREFIX`）。360px 减 `padding 0 7px` 与图标/按钮位约 30px，文字可用宽约 290–330px，11px 字号下容纳「provider 显示名 · 模型显示名 + effort」成立；原本 260px 下第三段被一并吞进省略号的判断与注释（第 25–27 行）自洽。
- 风险（见 F5）：上限放大后，会话头容器若本身更窄且未设 `min-width: 0`，溢出压力转移给父级；这是既有结构属性，design 要求的放宽方向如此，不阻断。

### 6. 取证成立

```
$ node scripts/check-repo.mjs styles   → RC=0  check:repo通过（扫描 1 段 / 9 包）
$ grep -c 'data-dsh-plugin' packages/dsh-ui-plus/lib/client.js → 7
$ grep -o 'max-width:[0-9]*px' packages/dsh-ui-plus/lib/client.js | sort | uniq -c → 1× max-width:360px
$ grep -o 'badgeCopy{…}' / 'badgeLive{…}' → 两规则体均在产物中
```

- 证据新鲜度：`badge.module.css` mtime 18:49:38 → `lib/client.js` 18:50:03 → `impl-3.1.log` 18:50:28；log 内 test 起始 18:50:04。全部证据产生于最后一次代码改动之后，判有效，故**未重跑**单包用例（`session-hygiene` §2：无改动重跑不成立）。评审自验只跑了门禁 `styles` 段一次。
- 改前基线 RC=0 无法在改后重现（工作树已改），但可机械旁证：`git show HEAD:…css` 改前同为 0 条声明级 `!important`、`styles` 段五类判据对象未变动；改后我实测 RC=0，与本票「改前改后均 RC=0」的口径一致。
- 构建产物确含本表：不只锚点 class 与 `data-dsh-plugin` 属性，`360px`、`badgeCopy`、`badgeLive` 三条实质内容均可在 `lib/client.js` 中找到（旧轮 F7 所述「本表未进产物」在本轮已不成立——组件已 `import` 该表）。
- impl 自报的「首次 build 取证行显示 `RC=??`」属 shell 拼接瑕疵，log 内有复核段给出 RC=0；我以产物直读替代该行，不影响结论。

### 7. 用例不减少

- 本票零测试改动（`git status` 无 `tests/**`）。前序 `impl-2.2.md` 的 GREEN 为 `Test Files 14 passed / Tests 178 passed`，本票 log 同为 14 / 178，无删除、无放宽、无 `skip`。
- 另：无 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX` 新增（整读 116 行）；无密钥；无新增依赖。

### FINDINGS

1. **F1（Suggestion）** 注释内口径自相矛盾且前瞻失准。第 3–5 行写「差别只在『最右有没有复制按钮』」，第 70 行写「模型徽章与 session id 徽章都渲染这个按钮（需求 4.1）」——同一文件两处对同一事实给出相反陈述。且第 70 行把 session id 徽章写成现状，而需求 6.1 要求「不再提供 session id 徽章」、4.2 将删除 `session-id-badge.tsx`，届时该句立刻成为过时陈述。建议：头部改为「差异在组件是否渲染该按钮」，第 70 行只陈述模型徽章渲染、不点名 session id。不阻断（不影响行为/门禁/用例）。
2. **F2（Suggestion）** `:focus-visible` 焦点环被容器裁切（沿用上一轮同文件评审的 F4，本票未处理）。第 93–96 行 `outline: 2px solid …; outline-offset: 1px`，而容器第 38 行 `overflow: hidden`、上下 `padding: 1px`，焦点环上/下外沿被裁，键盘用户可能只看到半圈。本票把复制位从 session id 徽章扩到模型徽章，缺陷面随之扩大。修法二选一：`outline-offset: -1px`，或把 `overflow: hidden` 只留在 `.badgeText` 上。与 `dsh-git-worktree` 同形态，故不作阻断。
3. **F3（FYI）** 「恢复可用」在本票里是**零规则改动**：`.badgeCopy` / `.badgeLive` 的规则体在 HEAD 中已存在，本次只改注释与一个数值。可用性由「容器选择器 ↔ 组件根节点」的匹配关系自证（已核 `model-badge.tsx:125`），并非删后重建。这与 tasks 3.1 的措辞（「恢复可用」）不矛盾，但下游须知本票未引入任何新的样式声明。
4. **F4（FYI）** 本票改动零测试守护：`max-width` 数值、两条规则的产物存在性均无断言（`tests/**` 未动）。tasks 3.1 的可观察完成只要求门禁与产物，故不阻断；若后续把 260px 改回，无任何用例会红。
5. **F5（Suggestion）** 360px 是自定值，非 design 给定；`grep` 全 spec 无第二处数字可对。若 3.2 目视验收（design 第 414 行）发现三段齐全但徽章顶到会话头容器边缘，应回到本文件按实测收紧或改 `min-width: 0` 传播，而不是改动共享变量。
6. **F6（Suggestion）** 回执字段路径不合覆盖层口径：`impl-3.1.md` 的 `EVIDENCE` 写 `.kiro/specs/…/impl-3.1.log`（spec 绝对式），覆盖层要求相对 `{spec}/`，应为 `task-back/impl-3.1.log`。不影响裁决。
7. **F7（FYI）** 本票 `_Requirements: 4.1_` 的样式侧前提已就位，但 4.1 的可观察行为（点击真能复制）完全依赖 3.2；4.2 后需复查本表注释对「两枚徽章」的提法（同 F1）。

### 红线自查

零 `!important` / 零 `:global` / 零全局作用域选择器 / 未复制共享 chrome / 未改设置卡样式表与共享 chrome / 未改组件与入口 / 无占位标记 / 无密钥 / 无新增依赖；`check-repo styles` RC=0、产物含本表、178 例不变。

**结论：APPROVED**（无 Critical / Important；F1/F2/F5/F6 为建议级，F3/F4/F7 为信息项，均不构成本票可观察完成条件的缺口）。
