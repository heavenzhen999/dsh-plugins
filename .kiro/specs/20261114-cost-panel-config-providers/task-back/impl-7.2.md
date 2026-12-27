---
STATUS: READY_FOR_REVIEW
TASK: 7.2 额度条挂到既有余额卡位
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-7.2.log
---

## 变更摘要

槽位（`sidebar.footer.action`）、注册 id（`cost-panel-balance`）、order（100）、locale（`NS`）、label thunk **逐字未变**；换的只是「被挂载的组件」——`BalanceFooterCard` → `SidebarStripPanel`（内部渲染 7.1 的 `InstanceStripCard`）。

| 文件 | 性质 | 行数 |
|---|---|---|
| `src/client/components/panels/sidebar-strip-panel.tsx` | **新**（槽组件：数据面订阅 + 可见性 + 折叠态分支） | 114 |
| `tests/client/components/panels/sidebar-strip-panel.spec.tsx` | **新**（18 例） | 462 |
| `src/client/components/panels/register.ts` | 改（换组件、注入面收成 `getStore` + 可选 `quotaOf`） | +21 / −20 |
| `src/client/index.ts` | 改（生产接线只传 `{ getStore }`） | +5 / −11 |
| `src/client/components/panels/instance-strip-card.tsx` | 改（7.1 最小扩展：`t` 带 params + 点列可访问名） | +29 / −5 |
| `src/client/components/panels/instance-strip-card.module.css` | 改（`.pagerLabel` 视觉隐藏块 + `.quota` 的 `max-width:100%`） | +20 |
| `src/client/i18n/index.ts` | 改（新增 1 键，zh/en 双侧） | +7 |
| `tests/client/components/panels/panels.spec.tsx` | 改（旧卡用例改为直渲旧卡，与注册面解耦） | +23 / −21 |
| `tests/client/client-inject.spec.ts` | 改（生产接线断言改为新注入面形状） | +23 / −20 |
| `docs/limits/cost-panel.md` | 改（登记两条已知缺口） | +2 |
| `docs/todo/20261117-cost-panel-strip-width.md` | **新**（250 vs 248 实测登记） | 25 |
| `docs/todo/20261117-cost-panel-strip-collapsed.md` | **新**（折叠态缺设计稿登记） | 15 |

六条门禁串行跑齐：TC=0 / TEST=0（50 文件 **1352 例**；开工基线 1334 例 → 净增 **18** 例 = 新 spec 的 18 例，两个被调整的旧 spec `it()` 条数不变（74 / 10，与 HEAD 逐一对照））/ BUILD=0 / LINT=0 / FMT=0 / REPO=0。

## 三件承接项的处理结果

### ① `document.hidden` 暂停轮播（既有余额卡行为，需求 5.3 无此条款）

- **落点**：`sidebar-strip-panel.tsx` 的本地 `useDocumentHidden()`（`useSyncExternalStore` 订阅 `visibilitychange`，快照函数读 `document.hidden`，服务端/非浏览器回落 `false`）；命中时把 `carouselMs` 压成 `0`（7.1 契约：`0` = 不自动轮播），恢复可见时重新传 `CAROUSEL_MS`，`useEffect` 依赖变化 → 计时器重建。
- **判据对齐**：store 侧暂停轮询用的也是 `document.hidden`（`behaviors/store.ts` 的 `isDocumentHidden()`），两处读同一个值，不会出现「轮询停了轮播还在走」。
- **为何不搬进展示条**：可见性是挂载面的环境事实，不是条自身的形态；7.1 的 `carouselMs` 已给了关闭开关，挂载面只需喂 `0`。
- **原 `useDocumentHidden` 未导出**（`balance-footer-card.tsx` 私有），故本票在挂载面内另写一份同判据实现，**没有**改旧卡（旧卡 8.2 才删）。这是「两份实现」的代价，已在下方待决项里点明。
- **用例**：H1（隐藏后推进 10 个周期仍不换位；恢复后一格即推进）／H2（隐藏期间节点与文本双停）／H3（单实例无轮播，隐藏/恢复不影响渲染面）。

### ② 点列 `aria-hidden` 导致「第 n / 总 m」对辅助技术不可见

- **判定**：这是真缺陷而非可接受取舍。7.1 的 `.pager` 是纯视觉点列且整体 `aria-hidden="true"`，辅助技术拿不到「当前第几位 / 共几条」；而需求 5.3 明文要求「在额度条上标出当前位置与总条数」——只对视力用户成立不算满足。
- **修法（最小改动）**：在按钮内补一段**视觉隐藏文本** `<span className={css.pagerLabel} data-strip-pager-label>`，内容是模板键 `instancePager`；它作为按钮文本的一部分进入可访问名。样式 `.pagerLabel` 用「绝对定位到容器原点 + 1×1 + `overflow:hidden` + `clip-path: inset(50%)` + `nowrap`」，不参与网格、不撑高、不触发滚动（48 定高不受影响）。
- **为何不用 `aria-label`**：给按钮挂 `aria-label` 会**整体替换**可访问名，把条上所有读数（实例名、三个百分比）一起从可访问名里抹掉——比原缺陷更糟。视觉隐藏文本是**追加**，读数仍在。
- **保留视觉点列 `aria-hidden`**：点列本身无文本语义（纯装饰），可访问名由上面那段文本承担，两者不重复朗读。
- **新增 i18n 键（zh / en 双侧，键集契约同步）**：
  - `KEY.instancePager` = `'instancePager'`
  - `zh`：`'第 {index} / {total} 个实例'`
  - `en`：`'Instance {index} of {total}'`
  - 插值占位符集合两边一致（A5 断言）；en 无 CJK、与 zh 不同文。
- **7.1 的那点最小扩展为何必要**：原 `t: (key: string) => string` 不带 `params`，模板键无法插值。改为导出的 `StripT = (key: CostPanelKey, params?: Record<string, unknown>) => string`——键域收窄到本包字典键联合、形参加可选插值表。两侧都无需转型：槽位注入的 `TranslateNS<NS>` 与测试里 `(key: string) => string` 查表替身均可直赋（更宽形参可赋给更窄要求）。渲染逻辑、DOM 结构、类名接线**未动**（除新增那一个 span）。
- **用例**：A1（多实例可访问名逐字 = 「第 1 / 3 个实例」，且节点在按钮内）／A2（换位后同步且同节点）／A3（单实例不出）／A4（类名落点 = `css.pagerLabel`）／A5（中英双侧 + 占位符集合一致）。

### ③ 设计稿 250 vs 槽位实宽 248：**实测结论，不猜**

无头 Chrome（`--headless=new`）复刻真实槽位链：`.root{width:264px;padding:6px 8px;box-sizing:border-box}` → `.footerActions{display:flex;width:100%;min-width:0}`（上游 `SidebarRoot.module.css` + `SIDEBAR_MIN=264` / inline padding 8），条本体用生产声明 `width:var(--dcp-card-w)`(250) + `box-sizing:border-box`：

| 被测链 | 座位宽 | 条实测宽 | 计算宽 | 右侧溢出 |
|---|---|---|---|---|
| 真实槽位（flex 座位），无护栏 | 248 | **248** | 248px | **0** |
| 真实槽位（flex 座位），`max-width:100%` | 248 | 248 | 248px | 0 |
| 设计台链（`.rail{264;padding:8}` + 块级 `.rail-foot`），无护栏 | 248 | **250** | 250px | **+2px** |
| 设计台链（块级座位），`max-width:100%` | 248 | 248 | 248px | **0** |
| 真实槽位 + 若条写成 `flex:none` | 248 | 250 | 250px | **+2px** |

长实例名 + 最长读数（三窗口 + 余额 + 重置时刻）组合下，`stripRect.width = 248`、`scrollWidth = 246`、左右溢出均为 0——**当前生产链不溢出，250 也没真的突出槽位**，因为 `.quota` 作为 flex 项默认 `flex-shrink:1` 被压到 248。

**采用的口径**：**保留设计变量 250，另在 `.quota` 上写 `max-width: 100%`**。理由三条：

1. 250 是设计台 `tokens.css:51` 的标准值、7.1 的 R3 用例逐字钉住它；改 token 属设计面变更，不是本票能单方面改的。
2. 但「不超出槽位」当前**只是隐式收敛**（依赖父容器是 `display:flex`）；设计台自己的链（块级 `.rail-foot`）在 250 下实测溢出 4px，给条加 `flex:none` 就溢出 2px。把它变成条自己的约束，与父容器类型无关。
3. 两者叠加零副作用：flex 链里 `max-width` 不改变任何实测值（仍 248），块级链里它正好补上那 2px。

**风险已登记**：`docs/todo/20261117-cost-panel-strip-width.md`（字段：位置 / 标准值 / 现状 / 影响 / 建议），建议设计侧把 `--card-w` 改 248 或侧栏内边距改 7 以自洽；改完需同步 token 镜像与 7.1 的 R3。**未做**：没有把 250 改成 248（那会同时弄红 7.1 的 R3 与 token 镜像守卫，且属设计面决定）。护栏本身由 W1 用例钉住（`cssRuleOf` 剔注释后断言 `max-width: 100%` 仍在——M6b 变异转红即证）。

## 不重建的判据（同一 DOM 节点，不是「看起来一样」）

判据落在 `sidebar-strip-panel.spec.tsx`：

- **S2**：往 store 写新快照（`instances` 换引用、实例名换掉）后，先用 `expect(document.contains(before)).toBe(true)` 确认旧节点**没被卸载**，再 `expect(before.isSameNode(after)).toBe(true)` + `expect(before).toBe(after)`。三条件合取才是「复用同一节点」——React 重建 DOM 会得到内容相同但 `isSameNode` 为假的新节点。
- **S2b**：`instances` 引用不变、只有读数变（`quotaOf` 闭包换值 → 重渲染），节点同样 `isSameNode`。
- **S3 / S3b**：轮播每推进一格（含绕回原位）都断言容器 `isSameNode`，并核 `data-instance-id` 依次为 `inst-1 / inst-2 / inst-0`。
- **H2 兼作反向证据**：隐藏期间节点与文本双停。

**实现侧为什么不会重建**：挂载面对 `InstanceStripCard` 只传 props、**不给 `key`**；`instances` 换的是数组引用，React 按「同类型 + 同位置 + 无 key」复用节点，读数与轮播索引都只改节点内文本与类名。7.1 的根 `<button>` 也没有 key。

**反向自证（变异 M1）**：给挂载面的 `InstanceStripCard` 加 `key={...}` → S2 立即转红（`1 failed | 1351 passed`）。这证明 S2 真的咬住了「重建」，不是恒真断言。另 M2（根 `<button>` 加 `key={instance.id}`）让 S3 / S3b / A2 三条转红。

## 测试用例清单（新 spec 18 例 + 调整后的旧 spec）

| 组 | 用例 | 钉住什么 |
|---|---|---|
| 同一槽位 | S1 注册形态逐字不变 | 槽名 `sidebar.footer.action`、id `cost-panel-balance`、order、locale = `NS`、label 是 thunk、**被挂载组件 = `SidebarStripPanel`** |
| | S1b 槽位 props → 出额度条 | 根是 `<button data-strip="quota">`、当前实例 id、单实例无竖条无点列 |
| | S1c 空实例 | 出 `data-strip="empty"` 空态（不是什么都不渲染） |
| | S1d `wide=false` | 条与空态都不渲染、`container.innerHTML === ''` |
| | S1e `quotaOf` 未接线 | 状态点 `idle`、读数走原因分支、不凭空造窗口数值、不含 `0%` |
| 宽度 | W1 `.quota` 宽度约束 | `width: var(--dcp-card-w)` 仍在 + `max-width: 100%` 护栏在 + 定高仍取变量 |
| 不重建 | S2 注入新状态 | **tasks 点名的可观察完成项**：读数变新且 `isSameNode` |
| | S2b 只变读数 | 节点不变 |
| | S3 轮播推进 | 内容换位、容器不变 |
| | S3b 轮播一圈 | 三格全程同节点、顺序 `1→2→0` |
| 隐藏暂停 | H1 隐藏 → 恢复 | 隐藏 10 周期不换位；恢复一格即推进 |
| | H2 隐藏期间 | 节点与文本双停 |
| | H3 单实例 | 隐藏/恢复不影响渲染面 |
| 可访问名 | A1 多实例 | 文本逐字 = 「第 1 / 3 个实例」、在按钮内、点列仍 `aria-hidden` |
| | A2 换位同步 | 文本跟着换且同节点 |
| | A3 单实例 | 不出该节点 |
| | A4 视觉隐藏 | 类名 = `css.pagerLabel`、父节点是条根 |
| | A5 中英双侧 | zh/en 逐字值、非同文、en 无 CJK、占位符集合一致 |

**旧 spec 的调整（不是删用例）**：

- `panels.spec.tsx`：`mount()` 改为**直渲旧卡** `BalanceFooterCard`（7.2 起它不再是被挂载面，待 8.2 删除），注册调用只取 store 与断言槽位；「inject 面透传 v0.3.0 下发表」改为「注入面只剩 `getStore`」。
- `client-inject.spec.ts`：「生产接线: getCardConfig/getTier 读 /state」改为「注入面只带 `getStore`，读数取自 store 快照」，并显式断言 `quotaOf / getCardConfig / getTier` **均为 undefined**（前者归 9.1，后两者随旧卡摘除）。
- 两处共 4 例改写，无断言被削弱（旧卡的下发表行为由 7.1 之前的历史用例覆盖，本票不再通过注册面提供它们）。

**无恒真断言**：`cssRuleOf` 缺规则即抛、且**先剔注释**（M6 第一次注入因此假绿，修 spec 后 M6b 转红——这是本轮自查抓到的真问题，见变异表）。

## 变异实验表（6 条有效，全部 `AssertionError` 红；2 条无效注入已识别并重做）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `sidebar-strip-panel.tsx:107`（挂载面调用点） | `<InstanceStripCard instances=…>` → 加 `key={state.instances.map(i => i.label).join()}` | S2 | 1 |
| M2 | `instance-strip-card.tsx:397`（根 `<button>`） | `<button type="button" …>` → 加 `key={instance.id}` | S3、S3b、A2 | 3 |
| M3 | `sidebar-strip-panel.tsx:110` | `carouselMs={hidden ? 0 : CAROUSEL_MS}` → `carouselMs={CAROUSEL_MS}` | H1、H2 | 2 |
| M4b | `instance-strip-card.tsx:429-431` | `<span …>{t(KEY.instancePager, …)}</span>` → `<span … />`（节点留、文本删） | A1、A2 | 2 |
| M5 | `register.ts:68` | `SIDEBAR_PANEL_ID = 'cost-panel-balance'` → `'cost-panel-strip'` | S1、生产接线（7.2）、注册进 sidebar.footer.action… | 3 |
| M6b | `instance-strip-card.module.css:32` | 删掉 `.quota` 的 `max-width: 100%;` | W1 | 1 |

**无效注入（如实记录，不计入表）**：

- **M4 首轮**：整段删掉 `{count > 1 && ( <span …> )}` → `Transform failed … [PARSE_ERROR] Empty parenthesized expression`，6 个用例以「文件级失败」形式转红，不是 `AssertionError`。判定为假红，改为语法有效的 M4b 重做。
- **M6 首轮**：删掉 `max-width: 100%` 后 **RC=0 全绿**——原因是 `cssRuleOf` 返回的规则块文本里还留着我自己写的注释「故显式写 `max-width: 100%`」，断言在注释上恒真。修 spec（`cssRuleOf` 里 `replace(/\/\*[\s\S]*?\*\//g, '')` 剔注释）后重做 M6b 转红。**这是本票自查发现的真缺陷**：若不修，W1 就是一条假断言。

每条操作序列：注入（语法有效）→ 全包 `pnpm test` → RC=1 → 核对失败原因确为 `AssertionError` → `cp /tmp/i72/bak/<备份>` 覆盖还原 → `cmp` 逐字节相同。六条还原全部 `cmp` 通过（日志中标 `IDENTICAL` / `RESTORED_IDENTICAL`），还原后全包 1352 例复绿。

## 未做与待决事项

1. **`quotaOf` 未接线（本票明确不做）**：生产 `index.ts` 只传 `{ getStore }`，故条上每个实例恒为无数据态（破折号 + `idle` 点，不写 0、不给危险色）。理由：实例级取数归 **9.1**（缓存键由 provider 改实例），此刻在挂载面自建 provider→实例映射会提前实现 9.1 的一半、且与 9.1 的口径分叉。接入点已收敛为单点：`register.ts` 的 `SidebarPanelDeps.quotaOf` + `index.ts` 一行；届时 `client-inject.spec.ts` 的「生产接线（7.2）」会自然转红提醒改断言。已登记 `docs/limits/cost-panel.md`。
2. **`onOpenDetail` / `onOpenSettings` 未接**：条现在是**静态态**（`.quotaStatic`、无 `onClick`、cursor default）。原因同一条——详情弹层归 **8.1**、浮层让位归 **8.2**，接线点也在 8.2。后果：现在点条没有反应，空态的「前往设置」也不可点。**这削弱了需求 5.5（点击打开详情）与 5.6（空态进设置）的可见行为**，但两处都是 8.x 的边界，本票只负责挂上去。请控制器确认这个时序是否可接受（如果要求 7.2 就必须可点，那 7.2 的 Depends 应包含 8.1）。
3. **折叠态（`wide=false`）不渲染条**：设计台只画了 264 展开态，56px 折叠列可用宽 36–40px，250×48 两行网格放不进去。选择返回 `null` 而不是渲染破版。**这是相对上一代的行为回退**（旧卡在折叠态出 32×32 首字母圆标 + 成员数角标，见 `panels.spec.tsx`「wide=false → 首字母圆标」），**需控制器裁决**：①接受回退、等设计补折叠形态（已登记 `docs/todo/20261117-cost-panel-strip-collapsed.md`）；②或把折叠态挂载叫回旧卡的圆标分支（会与 8.2「旧单卡节点不再渲染」冲突）。本票选了 ①。
4. **两份 `useDocumentHidden` 并存**：旧卡的私有实现未导出，本票在挂载面另写一份同判据实现。8.2 删旧卡后只剩一份；若在此之前要合并，应把钩子提到 `panels/` 下共用（本票不建 `styles/`、不新增 `src/client/` 二级目录，故没为它单开文件）。
5. **`register.ts` 摘掉了 `getCardConfig` / `getTier` / `refreshProvider`**：这三张下发表只服务旧单卡，7.2 起旧卡不再被挂载，留着就是死注入键。旧卡文件本身按 8.2 保留，它的 props 面不受影响（`balance-footer-card.tsx` 的 props 定义未改）。如果评审认为应保留死键以免影响某些外部消费面，可回退这三行——但 `inject` 面会带上再无人读的键。
6. **7.1 组件的两处最小扩展已在上面说明**（`StripT` 带 params、`.pagerLabel` 视觉隐藏块 + 那一个 span）。7.1 的渲染逻辑、DOM 顺序（除新增 span）、类名接线均未改；7.1 的 29 例全绿未改一行断言。
7. **`tasks.md` 未勾选**：按流程由控制器在验收后勾选，本票不动。
8. **宽度口径未改 token**：见上文③，250 保留、加 `max-width:100%` 护栏、风险登记在 `docs/todo/20261117-cost-panel-strip-width.md`。
