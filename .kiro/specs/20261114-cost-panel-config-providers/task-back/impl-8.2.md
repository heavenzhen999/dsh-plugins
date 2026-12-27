---
STATUS: READY_FOR_REVIEW
TASK: 8.2 浮层让位给详情
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-8.2.log
---

## 变更摘要

额度条现在是详情**唯一入口**：`SidebarStripPanel` 把 `onOpenDetail` 接到本地 `detailInstanceId`，
经 `createPortal(…, document.body)` 渲染 8.1 的 `InstanceDialog`（`activeInstanceId` = 点中那一条）；
空态「前往设置」与详情脚「打开设置」共用汇合点下发的同一个 `openSettings`（`pluginNavigation.openBundle`）。
旧单卡（`balance-footer-card`）、单卡行（`balance-row`）、provider 浮层（`hover-group`）与它们只服务自己的
`anchor.ts` / `tokens.ts` / `view.ts` 大半内容、两份旧 spec 一并删除；`view.ts` 收窄为 `CAROUSEL_MS` +
`formatClock` + `formatPercent`。旧卡节点「不再渲染」用**结构断言**（**16 个**旧 `data-testid` 命中 0）钉住，
并用「故意把旧浮层节点插回去」的反向变异证明该断言会红。未新增 i18n 键、未改 `tasks.md`、未提交。

## 改动文件清单

修改（8）：
- `src/client/components/panels/sidebar-strip-panel.tsx` —— 详情开关（局部 state，不进 store）+ portal 弹层 + 两个口接线。
- `src/client/components/panels/instance-dialog.tsx` —— 新增可选 `activeInstanceId`：只在对应段落 `data-dialog-active="true"`，逐条给出全部实例的口径与段数不变。
- `src/client/components/panels/register.ts` —— `SidebarPanelDeps` 新增可选 `openSettings`，经 `inject` 下发（缺席不塞键）。
- `src/client/index.ts` —— `openSettingsSurface(ctx)` = `pluginNavigation.openBundle('@heavenzhen999/dsh-cost-panel')`（结构面读取，`ctx.get` 缺席即降级）。
- `src/client/components/panels/view.ts` —— 收窄到 `CAROUSEL_MS` / `formatClock` / `formatPercent`（原 `cardTexts` 一族随旧卡删除）。
- `src/shared/protocol.ts` —— 仅就地改写一处过时交叉引用注释（`CardConfig` 已随旧卡移除）。
- `tests/client/components/panels/sidebar-strip-panel.spec.tsx` —— 新增 S1f + D1–D8（+9 例），假 store 补 `providerCandidates`（否则详情全按损坏段渲染）。
- `tests/client/components/settings/tokens.spec.ts` —— `LITERAL_DEBT` 清空为 `new Map([])`（5 条欠账的文件全部删除或已零字面量），保留判据本身。
- `docs/limits/cost-panel.md` —— 就地改写三条：删「浮层宽度不跟随（`ResizeObserver`）」、把「前往设置不可点」改为**已接线 + 真实落点限制**、把 `document.hidden` 三处实现改为两处（旧卡已删）。

删除（10，其中 `git rm` 已登记）：
- `src/client/components/panels/balance-footer-card.tsx` + `.module.css`（旧单卡）
- `src/client/components/panels/balance-row.tsx` + `.module.css`（单卡行，仅被旧卡与浮层消费）
- `src/client/components/panels/hover-group.tsx` + `.module.css`（原 provider 浮层）
- `src/client/components/panels/anchor.ts`（仅 `hover-group` 消费）、`src/client/components/panels/tokens.ts`（仅 `balance-row` 消费）
- `tests/client/components/panels/panels.spec.tsx`（旧组件 74 条 `it` + 4 条循环生成）、`tests/client/components/panels/anchor.spec.ts`（7 条）

`git grep` 依据（`EVIDENCE` 的 §3 有全文）：删除前 `HEAD` 版里这三组文件的消费点闭合在自身
（`balance-footer-card → balance-row + hover-group`、`hover-group → balance-row + anchor`、
`balance-row → tokens + view`），槽注册早在 7.2 就只挂 `SidebarStripPanel`，故删除不牵动生产接线；
删除后 `git grep 'BalanceFooterCard|BalanceHoverGroup|BalanceRow|CLOSE_GRACE_MS|useAnchoredPosition'`
在 `src` / `tests` 下 **0 命中**。设计侧授权：`design.md:171`「`balance-footer-card.tsx` 在 8.2 随旧单卡一并移除」。

## 既有约束清单（照搬，未自创）

1. **层级**：弹层遮罩 `z-index: 40`（= 同包凭据弹层 `credential-dialog.module.css` 的 `.overlay`），
   低于官方模态层 `Modal.module.css` 的 1000；原浮层取 990 也低于 1000——「不得压住设置面板」这条
   不变量在 990 → 40 之后仍成立，且新值与同包另一处弹层同口径。D4 钉住 `< 1000` 与「与凭据弹层同值」。
2. **关闭**：`Esc`（document `keydown` capture）+ 遮罩点击（仅 `target === currentTarget` 时关）；
   弹层内部点击不关闭。D2 走 `Esc`、D3 走遮罩/内部点击，均在**真实挂载面**上验。
3. **语义**：`role="dialog"` + `aria-label` 取 `instanceDetailTitle`（8.1 已落，本票不动）。
4. **关闭不改配置**：D2 断言关闭后 `fetch` 零调用、`refreshNow` 未被调、`store.getState().instances` 逐字不变。
5. **外层级落点**：沿用原浮层的 `createPortal(…, document.body)`——槽位祖先可能带 `transform`/`overflow`，
   就地渲染会让 `fixed` 遮罩被裁切或被祖先层叠上下文重排。
6. 未做的一处（原样保留 8.1 的现状，不自创）：弹层**没有焦点陷阱 / 关闭后焦点归还**。8.1 只落了
   `:focus-visible` 样式，本票未新增；若控制器要求 a11y 焦点管理，属新约束而非「照搬」。

## 新增 i18n 键

**无**。全部取既有键：`instanceEmpty`、`instanceToSettings`、`instanceDetailTitle`、
`instanceDetailOpenSettings`、`cardRefresh`、`panelUnavailable`、`instanceBroken` 等（zh/en 双补无新增）。

## 测试用例清单

| 用例 | 判据 |
|---|---|
| S1f | `inject` 面 = `getStore` + 可选 `quotaOf`/`openSettings`；两条可选口缺席时只剩 `getStore`（不塞 undefined 键） |
| D1 | 轮播推进到第二位后点条 → 弹层出现、`[data-dialog-active="true"]` 恰好 1 个且 `data-dialog-item="inst-b"`（不是第一条） |
| D2 | 打开→`Esc` 关闭：弹层消失、条仍在、`fetch` 零调用、`refreshNow` 零调用、实例快照不变 |
| D3 | 点弹层内部不关闭；点遮罩关闭 |
| D4 | 弹层 `z-index` < 1000 且等于凭据弹层 |
| D5 | 详情脚「打开设置」接线后非关态，点击调起一次导航且不顺手关弹层 |
| D6 | 空态 `data-static="false"`，点击调起一次设置导航（打开信号发生） |
| D7 | 未接 `openSettings` 时空态回落 `data-static="true"`（不抛错、不假装可点） |
| D8 | 旧单卡/浮层 16 个 `data-testid`（逐个抄自被删文件的 HEAD 版）命中数 0，关弹层前后各验一次（不是隐藏） |

## 变异实验（6 条，全部落在 `AssertionError`，cp 还原 + `cmp` 逐字节通过）

| # | 点位 | 变异 | 红掉 |
|---|---|---|---|
| M1 | `sidebar-strip-panel.tsx:147` | 打开详情时传 `instances[0]` | D1（`expected 'inst-a' to be 'inst-b'`） |
| M2 | 同上:148 | 条的 `openSettings` 不传 | D6（静态态 `expected 'true' to be 'false'`） |
| M3 | 同上:150 前 | 插回 `<div data-testid="cost-panel-balance-overlay" />` | D8（`expected [<div>] to deeply equal []`） |
| M4 | 同上:159-161 | `onClose` 里加 `refreshNow()` | D2（`vi.fn()` 被调 1 次） |
| M5 | `instance-dialog.module.css:53` | `z-index: 40` → `990` | D4（`expected 990 to be 40`） |
| M6 | `sidebar-strip-panel.tsx:165` | 弹层的 `openSettings` 不传 | D5（脚钮 `disabled`，`expected true to be false`） |

## 未做与待决

1. **「打开设置」的真实落点是插件管理面板，不是 Settings 页**（需裁决）：DSH 0.2.2-rc.2 的 client 侧
   只暴露 `pluginNavigation.openBundle(pkg)`（`ui-plugin-manager` 提供），Settings 面板自身的打开状态由
   `ui-settings-general` 的 shell store 自持，**没有任何可用服务面**（`settings.section` / `settings.trigger`
   的 `openSettings` 只是槽 owner props）。故 `openSettingsSurface` 落到「插件管理面板里本插件的设置页」；
   而实例列表在 Settings → Plugins →「Heaven 插件」页签，用户要多点一层。可观察完成「设置面的打开信号
   发生」成立（D5/D6），但字面「打开设置面」有落差。若要精确落到 Settings 页签，需 DSH 侧新增导航服务
   （宿主面能力，本包内拼不出）。已登记到 `docs/limits/cost-panel.md`；若控制器认为不可接受，本票需
   另立 DSH 侧任务或改需求口径。
2. **详情弹层的 `activeInstanceId` 是本票新增的可断言锚点**（需确认）：`需求 6.1` 要求「按实例逐条显示」，
   8.1 的实现与用例都按「全部实例一列」签收；硬要求「点条打开的是当前位那个实例」因此只能在段上留一个
   `data-dialog-active` 才能被变异打红（否则「传第一个 / 传当前位」在渲染面完全同形，断言恒真）。该属性
   无视觉差异、只当接线契约的锚点。若控制器要求不动 8.1 的 props 面，请裁决：那条判别力要退回单元级
   （只验 `onOpenDetail` 的入参），挂载面就无法区分「第一个」与「当前位」。
3. **`onRefresh` 接线**：详情脚「刷新余额」接到了 `store.refreshNow()`（既有手动刷新口径，需求 7.4；
   纯读，不改实例配置）。票面未要求，若认为越界可一行摘除（D5 不受影响）。
4. **焦点管理**（见「既有约束」第 6 条）：未做焦点陷阱与关闭后焦点归还。
5. **未做取数**：`quotaOf` 仍未接线（9.1 的边界），故条与详情都按无数据态渲染（`—` / 原因，绝不写 0）。

## 证据明细

门禁、`git grep`、变异日志与用例计数核对全部落在 `task-back/impl-8.2.log`（命令原始输出）。
最终一跑：`TC=0 TEST=0（50 files / 1303 passed） BUILD=0 LINT=0 FMT=0 REPO=0`。
