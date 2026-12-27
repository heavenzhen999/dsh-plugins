---
STATUS: DONE
TASK: 7 cost-panel 动作行、字典与区块边界
VERDICT: APPROVED
EVIDENCE: /tmp/t7-full5.log / /tmp/t7-red.log / /tmp/t7-tsc3.log / /tmp/t7-fmt3.log
---

## 变更摘要

- 改动面 9 文件，全在 `packages/dsh-cost-panel/src/client/{settings,i18n,behaviors,index.ts}` 与 `tests/client/{settings,i18n}`；未触 shared、未触 `tasks.md`，未提交。`client/index.ts` / `behaviors/api.ts` 由票面第 2 条逐字点名，不属越界。
- 动作行改由共享 `ActionRow` 产出：`action-row.tsx:83` 出 `data-action-row`，`p[data-action-row-description]` 带 `role=status`，`StateDot` 经 `DOT_STATE_OF_TIER`（green→done / red→error）。卡内自建 `div[data-refresh-action]` 与 `.actionRow` 类同删，`LAYOUT_CLASSES` 同步删项（P4 双向一致强制该删除）。
- 字典两键各就各位：标题 `settingsRefreshTitle`（额度刷新 / Quota refresh）、按钮 `settingsRefreshNow`（刷新 / Refresh）；zh/en 键集由 `instances-locales.spec.ts:68` 逐项相等守住，copy-audit 分母 94→95 是新增键的读数（键 95 / 字面量 0），非松弛。
- 11 处旧词逐处读过语义，句子均通（api.ts「设置卡『刷新』同一条」、register「实例写面、刷新与删除经它使用」等）；CSS 那 1 处随死类一起删，未留过期注释。
- 边框 5 条逐处有具体依据（见下），W7 对每条各一条断言；`.panel` 是带 `<h3 class={css.title}>` 的 `<section data-route-panel>`（route-panel.tsx:281-283），判分组边界撤除与 design:150 一致。
- 非布尔行 W5/W6 钉的是旧形态：W5 断言三类行首子节点是字段壳（标签 + 控件在壳内）、复位键在行根末位且在壳外；W6 从 shared 源码钉 `.row{padding-right:72px}`、`.reset{position:absolute}`、`.rowIsBoolean{padding-right:0}`。布尔分支若泄漏进非布尔行会红。
- RED 为断言级（9 条，无收集失败），证据新鲜（`find src tests -newer /tmp/t7-full5.log` 无输出）：83 files / 2045 tests、copy-audit 95/95、typecheck、fmt 均 RC=0。

## 证据明细

### 七处重点的实测结论

1. **11 处逐处改（非全替换）**——`git diff` 逐个读过：i18n zh 值 1 处；`cost-panel-settings-card.tsx` 5 处（头注释 / props 注释 / routeEpoch 注释 / refreshNow 注释 / JSX 注释）；`register.ts` 2 处（`SettingsCardDeps.getApi` 与适配层头注释）；`behaviors/api.ts` 1 处（端点注释，语义仍指「设置卡走全量同一条」）；`client/index.ts` 1 处（`getApi` 消费说明）；`cost-panel-settings-card.module.css` 1 处（`.actionRow` 注释随该类一并删除）。语义核对无句子不通：`api.ts` 的「单家刷新…设置卡『刷新』同一条」与 `register.ts` 的「实例写面、刷新与删除经它使用」在改词后仍成立；注释里原有「立即」所表达的即时性没有落到用户文案上（字典值改「刷新」，符合需求 2.1 的动作词口径）。
2. **两键分工**——`settingsRefreshTitle` 只在 `cost-panel-settings-card.tsx:344` 作 `ActionRow.title`；`settingsRefreshNow` 只在 `:348` 作 `action.label`，其余用法都是测试取词。zh/en 各一份（i18n:272-273 / 414-415），`instances-locales.spec.ts:68` 断键集逐项相等，`copy-audit` 95/95（日志 94-95 行：`键 95 / 字面量 0`，`missingZh`/`missingEn` 空）。
3. **五条边框逐处结论**——核对代码后确认实现者的依据是具体的，不是「看着像边界」：
   - `cost-panel-settings-card.module.css` `.instanceFields`：撤（`:118-122` 现仅 `padding-top`）。实例卡内的「读数行→字段区」区块线，区块边界由实例卡头与间距表达。
   - `route-panel.module.css` `.panel`：撤（`:16-21` 现仅 `margin-top`/`padding-top`）。`<section>` 带 `h3.title`「额度路由」，标题已承载边界（需求 6.2），线条属重复标识；与 design:150「判为分组边界即撤」一致。
   - `route-panel.module.css` `.row`（:`63`）：保留。`.list` 内逐条 `[data-route-row]` 的条目分隔线，行不是分组、无标题，撤掉会让条目粘连；同段的 `border-left: 2px solid transparent` 是推荐位次竖线，同属行内标记。
   - `route-panel.module.css` `.sheetHead`（`:280`）：保留。新增条目弹层（`.sheet` 自带边框/圆角/阴影）内「标题栏/内容区」的结构线，不是页面正文分组。
   - `route-panel.module.css` `.foot`（`:371`）：保留。同一弹层底部按钮栏与内容区的分隔线，同上。
   - 另：`grep border:` 复核两文件其余的 `border` 简写落在 `.instanceCard`（卡容器 0.5px 实线）、`.addSlot`/`.addRow`（虚线上限位）、`.input`/`.seg`/`.op` 与弹层按钮（控件与容器自身描边），均不是 design 的 8 行清单（清单按 `border-top|bottom` 取）内的分组起止线，本票未动符合票面。
4. **动作行形态**——W1：`document`/卡内 `[data-action-row]` 各 1，卡内 `[data-refresh-action]` 为 null，行内 `button` 恰 1，`[data-action-row-title]` = 「额度刷新」且无同名按钮；左右分栏由 `ActionRow` 的 `.text` / `.action{margin-left:auto}` 保证（ticket 3 已由 shared spec 钉住）。描述行只在有状态句时出现，状态点与状态句同处 `p[data-action-row-description]`，未演变成第二个按钮或第二处状态展示（卡内再无 refresh 状态节点，`refreshNote` 只传给 `ActionRow`）。
5. **无双行同名按钮**——设置卡内 `刷新` 只出现一次（`:348`）；`cardRefresh`「刷新余额」只被 `panels/instance-dialog.tsx:327` 消费（另一面），`settingsRefreshMs` 是字段行标签，均不构成第二处同名动作。W1 的 `queryByRole('button',{name:『额度刷新』})` 为 null 兜住标题被误当按钮。
6. **非布尔行回归**——W5 的三类行全部来自 `config-provider-card.tsx`（`[data-instance]` 卡内的 number 阈值 / select 限制模式 / text 实例名），`settings.spec.tsx` 经 `cardOf('inst-a')` 渲染，即票面点名的两个直调文件都被覆盖；`settings-field-row.tsx:577-593` 的非布尔分支为「字段壳 + `div.reset`」，W5 的 `firstElementChild` 是壳、复位键在壳外且为行根末子节点——若布尔分支（`rowHead` 在前、复位键流内）泄漏进这三行，第一条断言即红。W6 直接读 shared `settings-field-row.module.css` 钉 72px 与绝对定位，且断言 `.rowIsBoolean` 仍为 `padding-right: 0`，钉的是旧形态而非新快照。
7. **范围外 4 处旧词**——`src/behaviors/balance-scheduler.ts:825,827`、`src/routes/shared/route-face.ts:82`、`tests/routes/index.spec.ts:11` 均在改后仍是注释（非用户可见文案），且都在票面第 2、3 条枚举的 11+5 之外。判定：**属票面边界内本就不要求**（票面把改词面精确到 `src/client/**` 与 `settings.spec.tsx`；这 4 处是调度器/路由注释）。不构成漏做、不阻塞本票；但 `balance-scheduler.ts:825` 的「设置卡『立即刷新』」现指一个已不存在的按钮名，建议随下次触碰该文件时顺手改（或并入票 8.2 的文档收口），不单独立票。

### 机械检查

| 项 | 结果 |
| --- | --- |
| 回归（读落盘证据，未重跑） | PASS：`/tmp/t7-full5.log` 83 files / 2045 tests；`settings.spec.tsx` 61 tests；`copy-audit.spec.ts` 21 tests 95/95 |
| 证据新鲜 | PASS：`find packages/dsh-cost-panel/{src,tests} -newer /tmp/t7-full5.log` 无输出 |
| TBD/TODO/FIXME | CLEAN：9 个改动文件零命中 |
| Secrets | CLEAN：diff 无密钥/凭据模式 |
| 静态检查 | PASS：`/tmp/t7-tsc3.log` 无输出（RC=0）；`/tmp/t7-fmt3.log`「All matched files use the correct format.」 |
| 边界 | WITHIN：9 文件全在边界内，无 shared / 无 tasks.md / 无仓库根改动 |
| 边界审计 | CLEAN：无跨边界新耦合；动作行形态只在 shared 一处产出，cost-panel 只消费 |
| RED | VERIFIED：`/tmp/t7-red.log` 9 条断言级失败（F1/F2/F3、W1-W4、W7、P4），无收集失败；W5/W6 为回归守卫（改前改后都应绿） |
| 零命中 | PASS：`rg 立即刷新 packages/dsh-cost-panel/src/client packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` 无命中 |

### FINDINGS

1. `Suggestion`（不阻塞）：范围外残留 4 处「立即刷新」注释（路径见上）。按票面枚举属本就不要求，但其中 `balance-scheduler.ts:825` 的指代已过期，建议随下次触碰或票 8.2 一并收口。
2. `FYI`：W6 以类名（`row` / `reset` / `rowIsBoolean`）读跨包 shared 的样式源码。shared 若重命名这些内部类，本包会因非行为原因红；这是本仓既有的「读源断声明」摩擦（W5/W7 同法），可接受，记录备查。
3. `FYI`：`.instanceCard` 的 0.5px 实线容器边框（`cost-panel-settings-card.module.css:58`）不在 design 的 8 行边框清单（按 `border-top|bottom` 取）内，本票未动、符合票面；若日后把需求 6.2 扩到「容器边框」，需在规则面另行裁决，不在本票补。
4. `FYI`：新增键抬升 copy-audit 分母（94→95）是读数变更，用例注释与期望值同步更新，未见松弛断言。

### 结论

七处重点逐条核实通过；需求 2.1/2.2/2.3/2.4 与 6.1/6.2 各有可观察承载（W1-W3、W7 与字典/键集断言）；改词、边框、非布尔行回归均在票面边界内且证据可复核。APPROVED。
