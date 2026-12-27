STATUS: READY_FOR_REVIEW
TASK: 7 cost-panel 动作行、字典与区块边界
RC: 0
EVIDENCE: /tmp/t7-red.log（RED RC=1，9 条断言级失败）/ /tmp/t7-full5.log（包全量 83 files 2045 tests RC=0，含 copy-audit 95/95）/ /tmp/t7-tsc3.log（typecheck RC=0）/ /tmp/t7-fmt3.log（本包 fmt:check RC=0）

## 变更摘要

- 运行期动作行改为从 shared barrel 导出的 `ActionRow`：标题「额度刷新」（新键 `settingsRefreshTitle`）+ 描述行（状态点 + 状态句）+ 行内唯一按钮；删卡内自建 `div[data-refresh-action]` 与 `.actionRow` 类。
- 字典 zh / en 同步：新增 `settingsRefreshTitle`（额度刷新 / Quota refresh）；`settingsRefreshNow` 由「立即刷新 / Refresh now」改「刷新 / Refresh」。
- `src/client/**` 内 11 处旧词逐处改（i18n 字典值 1；卡内注释 5；`register.ts` 2；`behaviors/api.ts` 1；`client/index.ts` 1；`cost-panel-settings-card.module.css` 1，随该类一起删除），均按语义改写为「刷新」，注释与 API 文案分开处置。
- 刷新结果档位：成功落 `green`（宿主 `done`）、失败落 `red`（宿主 `error`），只更新描述行，按钮文案与「进行中 disable」不变。
- `cost-panel-settings-card.module.css` 撤 `.instanceFields` 的 `border-top`（区块边界）；`route-panel.module.css` 撤 `.panel` 的 `border-top`（分组边界），其余三处保留（逐条结论见下）。
- 测试面：`settings.spec.tsx` 五处随词 + 新增任务 7 用例（W1–W7：单动作行 / 状态落描述行 / 字典零命中 / 非布尔行回归 / 边框结论）；F1、F2 的 `role=status` 改判描述行（结构随 `ActionRow` 变，朗读单位是整行）；`copy-audit` 分母读数 94→95。
- 未改：`tasks.md`、shared 包源码、`src/behaviors` 与 `src/routes` 面。

## 证据明细

| 可观察完成 | 取证 |
| --- | --- |
| 无双行同名按钮 | `settings.spec` W1：卡内动作行恰 1 个、行内 button 恰 1 枚、标题「额度刷新」≠ 按钮「刷新」，`queryByRole('button', { name: '额度刷新' })` 为 null ✓ |
| 字典命中新词 | W1 断言渲染出的标题 = `zh[KEY.settingsRefreshTitle]`（「额度刷新」）；W4 断言 zh/en 两侧齐备、en 按钮词为 `Refresh`；copy-audit 读数为 95/95（键 95 / 字面量 0，en 侧齐备） |
| 旧词零命中（票面 11 处） | `rg -n 立即刷新 packages/dsh-cost-panel/src/client packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` → rc=1（零命中）；W4 亦以递归扫描把该面钉成断言 |
| DOM 内 `[data-action-row]` 恰 1 | W1：`document.querySelectorAll` 与卡内查询各 1；卡内 `[data-refresh-action]` 为 null（不再自建行） |
| 5 条边框逐处有结论 | W7 生效断言 + 下方逐条结论；`rg -n 'border-top\|border-bottom'` 现只剩 route-panel 三处保留项（:63 / :280 / :371） |
| 三类非布尔行布局未变 | W5：number / select / text 三类行首个子节点仍是字段壳（标签 + 控件在壳内），复位键仍挂在行根末位的独立落点（不在壳内、不是首子节点）；W6：共享 `.row` 仍 `padding-right: 72px`、`.reset` 仍 `position: absolute`，布尔修饰类 `.rowIsBoolean` 只在布尔行生效 |
| 单包 test | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → RC=0，`Test Files 83 passed (83)` / `Tests 2045 passed (2045)` |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`$ tsc --noEmit` 无输出） |
| 格式 | `pnpm exec oxfmt --check packages/dsh-cost-panel` → RC=0 |
| RED 为断言级 | `/tmp/t7-red.log`：W1/W2/W3/W4/W7 + F1/F2/F3 + P4 共 9 条断言失败（无收集失败） |

### 5 条边框逐处结论

1. `cost-panel-settings-card.module.css` 的 `.instanceFields`（design 记 `:132`，撤类后现 `:118`）——**撤除**。依据：该线是实例卡内「读数行 → 字段区」的区块横线，属需求 6.2 禁止的「以线条表达区块边界」；该区块以实例卡头与间距表达边界，没有标题行承接，撤线后不改层级。撤线保留 `padding-top` 间距。
2. `route-panel.module.css` 的 `.panel`（design 记 `:21`）——**撤除**。依据：`.panel` 是带标题（`.head` > `.title`，文案「额度路由」）的区块根，这条 `border-top` 正是它的分组上边界；需求 6.2 要求「以分组标题承载分组边界」，标题已在，线条属重复标识（design:150 判为分组边界即撤）。保留 `margin-top` / `padding-top` 间距。
3. `route-panel.module.css` 的 `.row`（design 记 `:64`，今 `:63`）——**保留**。依据：`border-top` 是列表内**条目与条目之间的分隔线**（`[data-route-row]` 逐行排列），行不是分组、没有标题，线条不承担「分组标识」；撤掉会让多行条目粘连，与需求 6.2 的判据（分组边界）无关。同类还有 `border-left` 的推荐位次竖线，同属行内标记。
4. `route-panel.module.css` 的 `.sheetHead`（design 记 `:281`，今 `:280`）——**保留**。依据：`border-bottom` 在「新增条目」编辑弹层（`.sheet` 容器，自带边框 / 圆角 / 阴影）的头部，是弹层内部「标题栏 / 内容区」的结构线；弹层是独立卡片，不是页面正文的分组建块，线条不标识分组边界。
5. `route-panel.module.css` 的 `.foot`（design 记 `:372`，今 `:371`）——**保留**。依据：`border-top` 是同一编辑弹层底部按钮栏（取消 / 确认）与内容区的分隔线，属弹层容器内部结构，理由同上。

### 边界与范围说明

- 本包内旧词仍有 4 处，均在票面列举的 11 处与 `src/client/**` 之外：`src/behaviors/balance-scheduler.ts:825,827`、`src/routes/shared/route-face.ts:82`、`tests/routes/index.spec.ts:11`。它们是运行时/路由说明（指 `POST /refresh` 这一动作的语义），不在本票改词范围，按边界未动。
- `copy-audit` 的分母是对 `src/client/**` 取词键的读数：新增 `settingsRefreshTitle` 后键数 94→95；已按该用例注释的口径同步期望值，无松弛化。
