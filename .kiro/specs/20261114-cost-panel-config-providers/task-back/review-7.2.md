---
- STATUS: APPROVED
- VERDICT: APPROVED
- TASK: 7.2 额度条挂到既有余额卡位
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0（改动原样首跑与全部变异还原后末跑同值）
- EVIDENCE: task-back/review-7.2.log
---

## Review Verdict

- VERDICT: **APPROVED**（无 Blocker；5 条 Suggestion，均为文档同步 / 判别力补强，不阻塞放行）
- TASK: 7.2 额度条挂到既有余额卡位
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test --maxWorkers=1` RC=0，50 文件 **1352** 例；还原后复跑同 RC）
  - Typecheck: PASS（RC=0）／Build: PASS（RC=0）
  - Lint: PASS（RC=0）／fmt:check: PASS（RC=0）／check:repo: PASS（RC=0）
  - TBD/TODO grep: CLEAN（新文件 0 命中）
  - Secrets grep: CLEAN
  - `as never`: CLEAN（新文件 0 命中）
  - 字面色值: CLEAN（新文件 hex/rgb 0 命中；`tokens.spec.ts` 扫描绿）
  - Boundary: WITHIN（新文件落既有 `src/client/components/panels/`，无新增二级目录）
  - Boundary audit: 一处**文档**偏离（`design.md` 未同步新挂载面，见 S3），实现侧无隐藏耦合
  - RED phase: 实现者 6 条有效变异 + 我方 11 条独立变异，全部可复现
- SUMMARY: 槽位与注册方式逐字未变、三件承接项全部落地且各自可被变异打红、剔除注释后的 CSS 断言能区分「删除」与「换值」；放行，附 5 条 Suggestion。

## 必查清单逐条判定

| # | 检查项 | 判定 | 自测证据 |
|---|---|---|---|
| 1 | 槽位与注册方式不变 | **成立** | `git show HEAD` vs 工作区逐行对比：`SIDEBAR_PANEL_ORDER = 100`、`SIDEBAR_PANEL_ID = 'cost-panel-balance'` 逐字相同；`register()` 的 `name / id / order / locale / label: () => ctx.locale.bind(NS)('panelLabel')` **五行逐字相同**。差异只有两处：`inject` 面（3 旧下发表→1 可选 `quotaOf`）与被挂载组件。**「换成 `SidebarStripPanel`」不算改注册方式**：`ctx.slots.inject(slot, () => ctx.slots.register(options, component))` 的形态、参数集、注入工厂结构与回收方式全未变，组件参数位本来就是该 API 的合法入参。变异 M5（改 id）→ 3 例红。 |
| 2a | `document.hidden` 暂停轮播 | **成立（复用未成，等价另写）** | 旧卡 `balance-footer-card.tsx:96-109` 的 `useDocumentHidden` 未导出；新 `sidebar-strip-panel.tsx:80-93` 是**逐字等价**的另一份（同 `useSyncExternalStore` + `visibilitychange` + 同一快照函数 `typeof document !== 'undefined' && document.hidden` + 同服务端回落 `false`）。判「语义重复但可接受」：删除面已在 8.2（旧卡整文件删），此刻共用要么导出旧卡私有钩子（跨 8.2 的临时耦合）、要么新建 `panels/use-document-hidden.ts`（本包无 hooks 落点，且 `R-2-CM-PKG-3` 只约束 `src/client/` 二级目录，`panels/` 内新增文件不受限——但会多一份只活到 8.2 的文件）。**变异实测能打红**：M3（`carouselMs={hidden ? CAROUSEL_MS : CAROUSEL_MS}`）→ H1/H2 红（2 failed，AssertionError=2）；M3b（快照恒 `false`）→ H1/H2 红；M10（删 `visibilitychange` 订阅）→ H1/H2 红。三条独立注入均红，非巧合。 |
| 2b | 点列可访问名 | **理由成立；方案有效；键双侧齐** | 用仓内既有依赖实测（`dom-accessibility-api@0.5.16` + `jsdom@26`）：<br>• 无 `aria-label` → `"OpenCode Go 12:41 5h 8% 周 57% 月 33%"`<br>• 按钮挂 `aria-label="第 1 / 3 个实例"` → **只剩** `"第 1 / 3 个实例"`（读数被整体覆盖 → 实现者的理由**成立**）<br>• 末尾追加视觉隐藏 span → `"… 月 33% 第 1 / 3 个实例"`（**追加**，原内容保留）<br>新 span 走「按钮文本 → 可访问名」路径，`.pagerLabel` 用 `position:absolute + 1×1 + overflow:hidden + clip-path:inset(50%)`，不参与网格、不影响 48 定高（A4 断言类名与父节点）。`instancePager` 键在 `KEY` / `zh` / `en` 三处齐备，`{index}`/`{total}` 占位符集合一致（A5 断言），en 无 CJK。`StripT` 收窄键域到 `CostPanelKey` 且带可选 `params`，两侧无转型。**判别力缺口见 S1**。 |
| 2c | 250 vs 248 | **实测可复现（数值吻合），`max-width:100%` 判为合理兜底** | 自建无头 Chrome 复刻页（`/tmp/w72/probe.html`、`probe2.html`，`--headless=new`）实测：真实槽位链（`.footerActions{display:flex}`）无护栏 → 按钮 **248**、溢出 **0**；加 `max-width:100%` → 248 / 0；真实链 + `flex:none` → **250 / +2px**；块级座位无护栏 → **250 / +2px**；设计台 `.rail`（`width:264;padding:8` + `1px border`）→ 内容宽 **246**、按钮 250、溢出 **+4px**；去 border 的 `.rail` → 内容 248、溢出 **+2px**。与回执表结论方向一致。上游事实核对：`deepseek-harness/packages/client/ui-sidebar/src/client/SidebarRoot.module.css:794` 的 `.footerActions { display: flex }`、`:17` `padding: 6px var(--dsh-sidebar-inline-padding)`（=8）、`:41` `.root.collapsed{padding:18px 10px 6px}`；`ui-layout/src/client/columns.ts:13,19` 的 `SIDEBAR_MIN=264` / `SIDEBAR_COLLAPSED=56`。**判断：不是「用实现吞掉设计稿算术错误」，而是把隐式收敛显式化**——理由三条：① token 250 属设计面，本票无权改（改则同时弄红 7.1 的 R3 与 token 镜像守卫）；② 真实链里 flex-shrink 已压到 248，护栏只补「父容器换类型 / 有人加 `flex:none`」两种将来形态；③ 差异已两处登记（`docs/todo/…-width.md` + `docs/limits/cost-panel.md`）并有 W1 钉住护栏存在。**但护栏的论证前提写错了**（见 S4）。 |
| 3 | 只改内容不重建整条 | **成立（S2 判别力经 M1 验证）；三条件实为「两判据 + 一冗余」** | S2 变异 M1（挂载面 `InstanceStripCard` 加 `key={…}`）→ **S2 红**（1 failed，`AssertionError`）；M2（根 `<button key={instance.id}>`）→ **S3 / S3b / A2 红**（3 failed）。还原后 `cmp` 逐字节相同，1352 例复绿。三条件的实际语义：`document.contains(before)` = 旧节点未被卸载；`isSameNode(after)` = 新旧是同一节点；`toBe(after)` 在 DOM 下与 `isSameNode` **等价**（每个节点只有一个包装对象，`isSameNode` 真则对象同，对象同则 `isSameNode` 必真）——**不是三个独立判据，是两判据 + 一条冗余**。冗余不构成恒真（`before` 若被卸载，`isSameNode`/`toBe` 至少一条先红），故不影响结论，仅说明「三条件合取」的表述略强于实际。实现侧无 `key`（`sidebar-strip-panel.tsx:106-113` 只传 props），与断言方向一致。 |
| 4 | `quotaOf` 未接线 | **是护栏，不是埋雷** | `client-inject.spec.ts` 断言 `face.quotaOf === undefined`。变异 M11（`index.ts` 改 `registerSidebarPanel(ctx, { getStore, quotaOf: () => undefined })`）→ **该用例红**（1 failed，`AssertionError`）。即 9.1 一旦接线，断言**自然转红并点名**，不会悄悄通过。相较「留 TODO 注释」，命令行断言的转红是机械提醒，优于注释；代价是 9.1 必须改这条断言（已在该 spec 注释与 `docs/limits/cost-panel.md` 双处写明）。判 **FYI（可接受做法）**。 |
| 5 | 旧卡三张下发表摘除 | **正确的死注入清理，未破坏 8.2 前提** | ① 旧卡**确已不被挂载**：`register.ts` 组件的参数位 = `SidebarStripPanel`，全仓 `src/` 内 `BalanceFooterCard` 只剩自身定义与 `register.ts` 的注释提及；② 旧卡 props 面**未改**：`balance-footer-card.tsx:64,66,68` 三字段定义原样保留，8.2「旧卡文件保留、props 面不动」的前提成立；③ 无别处消费：`src/` 内 `getCardConfig`/`getTier` 只剩旧卡自身定义与使用，`refreshProvider` 的其余命中是 `behaviors/balance-scheduler.ts`（host 侧同名方法，与槽注入面无关）与 `panels/balance-row.tsx` 的注释。摘除后注入面只带 `getStore`，`panels.spec.tsx` 的断言改为 `Object.keys(face) === ['getStore']`（比原断言更强）。 |
| 6 | 两处 `docs/todo` 登记 | **格式合规、内容如实，一处数字表述含糊** | 与仓内既有样例（`20261114-cost-panel-rail-colors.md`）同构：`# 日期 · 主题` + `> 定位 / 字段 / 快照说明` + 五列表（位置 / 标准值 / 现状 / 影响 / 建议）+ 落点与建议。折叠态「相对上一代是行为回退」**如实**：旧卡 `balance-footer-card.tsx:307-332` 在 `wide=false` 出 `cardRail`（`32×32`，见 `balance-footer-card.module.css:50-57`）+ 成员数角标，`panels.spec.tsx:477` 有用例钉住。宽度条目的表格（+2px）与正文（+4px）描述的是**两条不同链**（去 border / 含 border），均被我实测复现，但原文未点明差异 → S5。 |
| 7 | 四件待裁决事 | 逐条见下节 | — |
| 8 | 规范 | **全部通过** | `R-1-CM-TYPE-2`（无 `as never`）0 命中；`R-1-CL-I18N-4`（样式同目录同名 `.module.css`）新样式只有 `instance-strip-card.module.css` 增量，无 `styles/` 目录、无运行期注入；`R-2-CM-PKG-3` 无新增 `src/client/` 二级目录（新文件落既有 `panels/`）；`R-1-HS-CFG-6`（凭据不进日志/响应）本票无凭据面改动。字面色值新文件 0 命中。新 TBD/TODO/FIXME/HACK/XXX：0。 |
| 9 | 回执诚实性（最关键） | **成立——假绿问题真被解决，不是放松断言** | 实现者交代的 M6 首轮假绿成因（`cssRuleOf` 返回的规则块文本含注释复述声明）与其修法（`replace(/\/\*[\s\S]*?\*\//g, '')` 剔注释）经我校验：**修后两条独立变异都能打红**——M6（删掉 `max-width: 100%;` 整行）→ W1 红（1 failed，`AssertionError=1`）；**M7（把值换成 `max-width: 99%`，规则仍在）→ W1 红**。后者是判别力关键：说明断言不再停在「字符串出现过」，而能区分**值被换**。另外 `cssRuleOf` 在缺规则时 `throw`（`sidebar-strip-panel.spec.tsx:54`），不会在空串上恒真。M4 首轮 PARSE_ERROR 也被如实标注为无效注入并重做为 M4b，我方 M4b 复现（A1/A2 红，2 failed）。**回执未见与事实不符的断言。** |

## 变异实验（评审者独立注入 11 条，全部语法有效）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 原因 |
|---|---|---|---|---|
| M1 | `sidebar-strip-panel.tsx:106` | `<InstanceStripCard\n  instances={state.instances}` → 插入 `key={state.instances.map(i => i.label).join()}` | S2 | 1 failed，`AssertionError=1`，PARSE=False |
| M2 | `instance-strip-card.tsx:398` | `type="button"\n  className={quotaClass}` → 前面插 `key={instance.id}` | S3 / S3b / A2 | 3 failed，`AssertionError=3` |
| M3 | `sidebar-strip-panel.tsx:110` | `carouselMs={hidden ? 0 : CAROUSEL_MS}` → `{hidden ? CAROUSEL_MS : CAROUSEL_MS}` | H1 / H2 | 2 failed，`AssertionError=2` |
| M3b | `sidebar-strip-panel.tsx:90` | 快照 `() => typeof document !== 'undefined' && document.hidden` → `() => false` | H1 / H2 | 2 failed，`AssertionError=2` |
| M4 | `instance-strip-card.tsx:429-431` | `<span …>{t(KEY.instancePager, …)}</span>` → `<span … />` | A1 / A2 | 2 failed，`AssertionError=2` |
| M5 | `register.ts:68` | `SIDEBAR_PANEL_ID = 'cost-panel-balance'` → `'cost-panel-strip'` | S1 / 注册进 sidebar.footer.action… / 生产接线（7.2） | 3 failed，`AssertionError=2` |
| M6 | `instance-strip-card.module.css:32` | 删 `max-width: 100%;` 整行 | W1 | 1 failed，`AssertionError=1` |
| M7 | 同上 | `max-width: 100%` → `max-width: 99%`（**值被换、规则仍在**） | W1 | 1 failed，`AssertionError=1` |
| M8 | `instance-strip-card.tsx:428-432` | 把可访问名 span **移进** `aria-hidden` 的点列子树 | A4 | 1 failed，`AssertionError=1` |
| M9 | `instance-strip-card.tsx:429` | 给可访问名 span **自身**加 `aria-hidden="true"` | **无（1352 全绿）** | **RC=0** ← 判别力缺口，见 S1 |
| M10 | `sidebar-strip-panel.tsx:83` | `document.addEventListener('visibilitychange', onChange)` → `void onChange` | H1 / H2 | 2 failed，`AssertionError=2` |
| M11 | `index.ts:130` | `registerSidebarPanel(ctx, { getStore })` → 加 `quotaOf: () => undefined` | 生产接线（7.2） | 1 failed，`AssertionError=1` |

## 还原证明（逐字节 `cmp`）

```
cmp sidebar-strip-panel.tsx.bak       → IDENTICAL
cmp instance-strip-card.tsx.bak        → IDENTICAL
cmp instance-strip-card.module.css.bak → IDENTICAL
cmp i18n-index.ts.bak                  → IDENTICAL
cmp bak2/register.ts.bak               → IDENTICAL
```
备份位置 `/tmp/mut-7-2/*.bak`、`/tmp/mut-7-2/bak2`、`/tmp/mut-7-2/bak3`；每次变异前 `cp` 备份、变异后 `cp` 覆盖还原。还原后 `git status --porcelain -uall` 仍为 **13** 条（未增删条目），未使用任何 `git checkout` / `restore` / `stash`。

## 门禁 RC

| 门禁 | 基线（改动原样） | 还原后复跑 |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 | RC=0 |
| `pnpm -C packages/dsh-cost-panel test`（全包，`--maxWorkers=1`） | RC=0（50 文件 / **1352** 例 / 8.72s） | RC=0（50 / 1352） |
| `pnpm -C packages/dsh-cost-panel build` | RC=0 | RC=0 |
| `pnpm lint` | RC=0 | RC=0 |
| `pnpm fmt:check` | RC=0 | RC=0 |
| `pnpm check:repo` | RC=0 | RC=0 |

## 四件待裁决事的意见

**① 点击无反应（`onOpenDetail` / `onOpenSettings` 未接）→ 不建议把 8.1 塞进 7.2 的 Depends。**
7.2 的 `_Requirements` 是 **5.3 / 5.4**（轮播位置与总数、结论随状态更新），不含 5.5/5.6。5.5/5.6 的承载链是：7.1 给出 `onOpenDetail` / `onOpenSettings` **props 面**（已 [x]）→ 8.2 接线（tasks.md:188 明文「额度条是详情唯一入口」）。若把 8.1 并入 7.2，7.2 就从「挂载」变成「集成」，触 `kiro-review` 判据 10.5「并非显式集成任务却表现为集成任务」。**但有一条必须点名**：7.1 的验收项「实例为空时显示空态与进入设置的入口」（tasks.md:161）在**真实挂载面**里落空——`SidebarStripPanel` 不传 `onOpenSettings`，空态的「前往设置」是 `data-static="true"` 的不可点虚线框。这是 7.2 引入的可见退化（7.1 的 props 面仍在，只是没接）。**处置建议**：不改 7.2 范围，但要在这条于 8.2 兑现前不丢失——建议追加一行到 `docs/limits/cost-panel.md`（与已有的「quotaOf 未接线」「折叠态」两条同段），措辞同款「7.x 阶段已知缺口 + 接续任务号」。属 Suggestion，不阻塞。

**② 折叠态（`wide=false`）返回 `null` → 级别判定：Suggestion（可降级条件已成立），但附升格条件。**
判定依据三条：ⓐ **这是真实的能力回退**，不是纯粹的形状变化——旧卡在折叠态出 32×32 首字母圆标 + 成员数角标（`balance-footer-card.module.css:50-57`、`panels.spec.tsx:477` 钉住），新挂载面整条不渲染，折叠时**没有任何额度入口**；ⓑ **但它不是「无补偿」**：8.2 的任务原文就是「原浮层与旧单卡节点一并移除，不保留第二套入口」（tasks.md:188），即那个圆标本来就在本 spec 的删除面上，属「待删形态」而非长期能力；设计台确实只画了 264 展开态，56px 列里可用宽 36px（`SIDEBAR_COLLAPSED=56` − `.root.collapsed` 横向各 10，我核了上游 `SidebarRoot.module.css:41`），250×48 两行网格放不进去；ⓒ **已两处登记**（`docs/todo/20261117-cost-panel-strip-collapsed.md` + `docs/limits/cost-panel.md`）。按用户口径「有明确的接续票据且已登记，可降为 Suggestion」——**降为 Suggestion**。**但升格条件写明**：`tasks.md` 里**没有任何任务承载折叠形态**（`grep '折叠|collapsed|wide=false' tasks.md` → 0 命中），即接续票据只有备忘、没有排期。若控制器不补一条任务行（可挂在 8.x 或单列「设计补稿后补折叠形态」），这处回退将永远没有收口点 → 此时应升为 **Blocker**。**建议动作（控制器二选一）**：㈠ 在 tasks.md 补一行折叠形态任务并标 `_Depends: 设计补稿_`；㈡ 或在 `docs/limits/cost-panel.md` 把「折叠时无额度入口」改写为**已裁决接受的取舍**（现在写的是「不修的理由」，属待办而非裁决）。

**③ `quotaOf` 未接线 → 同意本票不做，做法可接受（FYI）。**
实例级取数归 9.1（缓存键由 provider 改实例），此时在挂载面自建 provider→实例映射会提前实现 9.1 的一半。接入点收敛为 `SidebarPanelDeps.quotaOf` + `index.ts` 一行，且 `client-inject.spec.ts` 的 `toBeUndefined()` 断言经 M11 验证会**自然转红**提醒改断言。唯一提示：该断言在 9.1 接线时是「必须同步改」而非「可删」，建议 9.1 的任务卡里显式列这一条（否则最省事的做法是删掉断言，护栏失效）。

**④ 旧卡三张下发表摘除 → 同意，是正确清理。**
见检查表第 5 条：旧卡已不被挂载、props 面未改、无别处消费。保留死键只会让 `inject` 面带上再无人读的键，反而掩盖「旧卡已下线」这个事实。8.2 的前提（旧卡文件保留、props 面未动）**未被破坏**。

## 严重级别发现

### Blocker
无。

### Suggestion

**S1 · 点列可访问名的断言没有验证「进按钮名」（判别力缺口）**
- 定位：`packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx:409-421`（A1）、`:443-452`（A4）。
- 事实：A1 只断言 `[data-strip-pager-label]` 存在、`textContent` 等于译文、视觉点列仍 `aria-hidden="true"`；A4 只断言 `className === css.pagerLabel` 与父节点是条根。**没有任何一条断言这段文本真的进了按钮的可访问名**。变异 M9（给该 span 自身加 `aria-hidden="true"`，AT 实际读不到）→ **1352 例全绿（RC=0）**。也就是说，用例名承诺的「进按钮名」在当前断言下不成立。
- 影响：将来有人给该 span 加 `aria-hidden`（很自然的一步「优化」），或把 span 移进点列子树（M8 能红，幸有 A4 那条父节点断言）、或改 `.pagerLabel` 为 `display:none`（A4 也不查计算样式），A1 都不报警。当前**实现是对的**，缺的是防回归的判别力。
- 修法（一处即可，仓内依赖已具备）：A1 里改用 `computeAccessibleName(strip)`（`dom-accessibility-api`，已随 `@testing-library/dom` 装在 `node_modules`，实测可用）断言其**包含** `'第 1 / 3 个实例'` **且**包含实例名与三个百分比（同时钉住「是追加而非覆盖」这一设计理由）；再把 M9 作为该断言的自证变异记入回执。备选修法：断言 `label.closest('[aria-hidden="true"]') === null`。

**S2 · `design.md` 的文件面与实际落点不一致（design 一致性）**
- 定位：`.kiro/specs/20261114-cost-panel-config-providers/design.md:94-112`（File Structure Plan）。
- 事实：`New Files` **未列** `src/client/components/panels/sidebar-strip-panel.tsx`；`Modified Files` 写的是「`src/client/components/panels/balance-footer-card.tsx` | 改挂单行额度条」。实际实现是**新建挂载面** + 旧卡一字未改。实现者没有同步 design.md，也没有在回执里声明这是一处对 design 的偏离（回执只说「换被挂载组件」，未提 design 写的是「改旧卡」）。
- 判断：**实现的选择比 design 的草稿正确**——若按 design 改旧卡，8.2「旧单卡节点不再渲染」就得连挂载面一起删；新建挂载面才让 8.2 只删文件。这属「实现优于设计草稿」，但按 `kiro-review` 判据 10，静默替换 design 强制选项仍要留痕。
- 修法：控制器裁决「落点以实现为准」，并在 design.md 的 `New Files` 补一行 `sidebar-strip-panel.tsx`（职责：槽组件，数据面订阅 + 可见性 + 折叠分支）、把 `Modified Files` 里 `balance-footer-card.tsx` 那行改为「保留至 8.2，本票不改」。属文档同步，不需改代码。

**S3 · 上游容器类型的事实错误（注释与用例名）**
- 定位：`packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:27-32`（新增注释）、`tests/client/components/panels/sidebar-strip-panel.spec.tsx:250-253`（W1 的 docblock）。
- 事实：两处都写「`.footerActions` 为 block 容器 / 块级父容器下会实打实溢出 2px」，据此论证「隐式收敛依赖父容器 display 类型」。但上游 `SidebarRoot.module.css:794` 明写 `.footerActions { display: flex }`，真实链**本来就是 flex**。我复现的对照实验也显示：真实链无护栏也是 248 / 溢出 0。
- 影响：结论（护栏有价值）仍成立——因为护栏真正防的是「将来有人给条加 `flex:none`」（我实测 → 250 / +2px）或父容器换类型，而不是当前链路。但论证的事实前提写错了，会让后来者以为现在就在溢出。
- 修法：两处注释改为「上游 `.footerActions` 是 flex，当前链靠 `flex-shrink` 已收敛到 248；护栏把这条隐式收敛变成与父容器类型、`flex` 简写无关的自家约束（实测加 `flex:none` 会溢出 2px）」。

**S4 · 宽度条目里 +2px / +4px 两个数字未区分被测链**
- 定位：`docs/todo/20261117-cost-panel-strip-width.md:15`（表格写「设计台链 … 溢出 **+2px**」）与 `:19`（正文写「设计台自身的链在 250 宽下就已溢出 4px」）。
- 事实：两个数都对，但描述的是两条不同的链——`.rail` 含 `1px border`（`sidebar.html:14-23` 有 `border:1px solid var(--line)`）时内容框 246 → 溢出 **4px**；去 border 则内容 248 → 溢出 **2px**。表格的「座位宽 248」对应去 border 的复刻，正文的 4px 对应真样式。回执（`impl-7.2.md:61,70`）同样两处并存。
- 修法：表格补一行分列「含 border（真样式）」与「去 border（复刻）」两行，或在表头注明「座位宽 248 = 去 border 复刻；真样式含 1px border 座宽 246、溢出 4px」。

**S5 · 折叠态缺接续任务（与 ② 的升格条件同一条）**
- 定位：`.kiro/specs/20261114-cost-panel-config-providers/tasks.md`（无承载行）、`docs/limits/cost-panel.md`（新增那条的结尾写「不修的理由」而非裁决结论）。
- 修法见上文 ② 的两个选项。

### FYI

**F1 · `toBe` 与 `isSameNode` 在 DOM 上是等价判据，不是第三条独立证据。** `sidebar-strip-panel.spec.tsx:285-287` 的 `document.contains` + `isSameNode` + `toBe` 是「两判据 + 一冗余」。M1 已证明 S2 有判别力，无需改，只是别把「三条件合取」当成三重保险。

**F2 · 两份 `useDocumentHidden` 并存。** 语义等价、删除面已定（8.2），此刻共用会引入跨 8.2 的临时耦合（导出旧卡私有钩子）或一份只活到 8.2 的新文件。建议 8.2 删旧卡时顺手把钩子提到 `panels/` 共用（本票不做是对的）。

**F3 · 旧卡刷新按钮的入口在真实运行中消失。** `refreshProvider` 随下发表摘除后，那条路径上的单家刷新按钮不再有真实入口；但手动刷新入口仍有——设置卡 `cost-panel-settings-card.tsx:331` 的「刷新」按钮调 `refreshNow`，需求 7.4 的两条触发未断。无动作。

**F4 · `StripT` 的键域收窄是一处正向收紧。** `(key: string)` → `(key: CostPanelKey, params?)`，把「拼错键名静默回显键名」变成编译期错误，且两侧无需转型。与 7.1 的「键域最小面」方向一致。

## 结论

7.2 的实质要求（槽位与注册方式不变、只改内容不重建整条）**全部达成且有可复现的变异证据**；三件承接项**全部落地**，其中 2a/2c 经我方独立实验复现，2b 的 `aria-label` 理由是实测成立的；旧卡三张下发表的摘除是**正确的死注入清理**；回执如实（两条无效注入的成因与修法均被我校验，假绿问题**真被解决**——M7 证明修后断言能区分「值被换」而不只是「规则被删」）。

**放行（APPROVED）**，建议控制器在勾选 7.2 时同时处置：S2（design.md 补文件面）、S5/② 的二选一（补任务行或落成裁决）、S1（补一条可访问名断言，可与 7.3「额度条测试」合并做）。
