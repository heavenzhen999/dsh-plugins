---
- STATUS: APPROVED
- VERDICT: APPROVED
TASK: 8.2 浮层让位给详情（整改轮 2 复评）
REVIEWER: review-8-2b
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-8.2b.log
---

# Review — 任务 8.2 整改轮 2 复评

评审对象：`task-back/review-8.2.md`（前轮判定）、`task-back/fix-8.2b.md`（本轮回执）、`task-back/fix-8.2.md`、
`task-back/impl-8.2.md` + 工作区未提交改动（23 条 = 19 tracked + 4 回执）。
只读；变异一律 `cp` 备份 / `cp` 还原 / `cmp` 逐字节，全程未用 `checkout/restore/stash/reset`。

本轮实际改动面（mtime 判定，回执自述一致）：`docs/limits/cost-panel.md`(12:22:16)、
`tests/client/client-inject.spec.ts`(12:22:16)、`src/client/index.ts`(12:23:27)、`fix-8.2.md`(12:22:32)、
`fix-8.2b.md`(12:25:21)。`sidebar-strip-panel.tsx`(12:06:28)、`instance-dialog.module.css`(12:06:28)、
`sidebar-strip-panel.spec.tsx`(11:55:36) 本轮**零改动** → 前轮已判成立的实现与判别力未被本轮回退。

---

## 1. 整改项逐条判定

| 项 | 实测判据（我自己跑出来的） | 判定 |
|---|---|---|
| **B1** 落点措辞 | `docs/limits/cost-panel.md:49` 全文已换成「侧栏『插件』主面板 → 该包详情页；该页**不含本包实例列表**（只渲染 `plugins.detail.actions/badge/section`，DSH 与本包都没注册）；实例列表卡宿主席位 **Settings → Plugins →『Heaven 插件』页签**；**用户还需自己再进 Settings 插件页签**」。`fix-8.2.md` 第 18 行摘要 + §3 第 1 条同口径。旧说法全仓搜索：`就在该页`/`不必再按插件名`/`卡片就在`/`直接落到该页` 只命中本轮回执与前轮评审的**引号转述**（作为「原句是假的」的证据），无第二套存活说法 | **通过（事实独立核实，见 §2）** |
| **S2** `optionalService` | `src/client/index.ts` 现为 `return ctx.get(name) as T \| undefined`，`as unknown as { get?: … }` 中转已删；全包无第二处强转；typecheck RC=0（基线与还原后各一次） | **通过**；残余见 S2′ |
| **S1** 用例名与断言 | `client-inject.spec.ts:332` 用例名已改「生产接线（7.2/8.2）…」；注释块改到当前注入面；类型面加 `openSettings?: unknown`；`+1` 正向断言 `expect(typeof face.openSettings).toBe('function')`；三条 `quotaOf/getCardConfig/getTier` 的 `toBeUndefined()` **逐字未放宽**（diff 中为上下文行，非改动行）。M1 实测该新断言可红 | **通过** |
| **S4** 登记 | `docs/limits/cost-panel.md:52`；事实逐条核对：`refreshNow` 全量（`store.ts:268`）、`refreshProvider` 仍在 `store.ts:88,272` 与 `balance-scheduler.ts:140,491`、`routes/refresh.ts:41` 仍支持 `?provider=`、界面无单家入口（D9 钉 `refreshProvider` 零调用）。需求 7.4（`requirements.md:85`）确为「定时 + 手动两条触发」未点名单家；`design/cost-panel-sidebar/detail.html:127` 脚上确只有「刷新余额」 | **通过（与事实相符）** |
| **S5** 登记 | `:53`；三处 `z-index` 实测：`instance-dialog.module.css:53`=40、`credential-dialog.module.css:18`=40、`add-provider-dialog.module.css:27`=40；DSH 侧 `ui-primitives/src/HoverCard.module.css:11,101`、`Menu.module.css:32` = 100，`ui-settings-general/.../SettingsRoot.module.css:70` = 1000 → 「<1000 仍满足、高于 100 级提示层不再满足」成立；`.overlay` 实测 `position: fixed; inset: 0`（同文件 :45-54）；D4 实测只钉 `<1000` + 与凭据弹层同值（`sidebar-strip-panel.spec.tsx:634-639`），与登记口径一致 | **通过（与事实相符）** |
| **S6** 登记 | `:54`；`instance-dialog.tsx:279` 确有 `role="dialog"`+`aria-label`；全文无 `aria-modal`、无焦点陷阱、无焦点归还（大小写不敏感搜 `focus` 仅命中 `onKeyDown` 的 Esc 处理） | **通过（与事实相符）** |
| 三条登记格式 | 与既有条目同形：`- **<标题>（v0.8.0 起，据实登记）**：…理由…出处`，位于「已知功能缺口（不修的理由）」区，行号与回执自述的 :52/:53/:54 逐一对上 | **通过** |
| 未做事项 | 回执 §7 明示 B1 修法第 3 点（在 `plugins.detail.actions` 注册「打开设置」按钮）与 **S3**（`docs/standards/` 两处负例仍指向已删文件）未做，理由为不在本票文件面 | **据实登记，S3 仍开（Suggestion，需控制器另派）** |

---

## 2. B1 事实的独立核实（去 DSH checkout 自己读，未采信回执）

checkout = `~/Workspaces/deepseek-harness`，HEAD `ddac96760b`。

1. **`openBundle` 打开的是侧栏「插件」主面板的包详情页**：`ui-plugin-manager/src/client/index.ts:159-163`
   → `ctx.layout.selectPanel(PANEL_ID)` + `setTab('installed')` + `setView({ kind: 'package', name })`；
   `PANEL_ID = 'plugins'`（:83）由 `sidebar.panellist` 注册为侧栏条目（:167-173），zh label `panel: '插件'`
   （`src/client/locales.ts:10`）→ 「侧栏『插件』主面板」表述成立。
2. **该详情页只承担三个 detail 槽**：`index.ts:145-147` 声明 `plugins.detail.actions|badge|section` 为
   `main` 面板 `plugins` 的 children；`PluginManagerPage.tsx:654/659/667`（bundle 详情）、`:697/702/712`（row）、
   `:769/809/838`（item）逐一 `renderSlot` 这三个槽。
3. **无人注册**：全仓 `rg "plugins\.detail\.(actions|badge|section)"` 的非测试命中只有
   `docs/cookbook/adding-a-settings-card(.zh).md`、`cordis-client-runner/src/client/slot-catalog.ts`（示例文本）、
   `apps/web/tests/fixtures/**`（测试夹具）→ **DSH 与本包都无生产注册者**。
4. **本包的实例列表卡在 Settings**：本包 `src/client` 的槽注册点**只有**
   `panels/register.ts:91-92`（`sidebar.footer.action`）；设置卡经 shared 的
   `registerPluginsSettingsCard` → `dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:193-204`
   注册到 **`settings.plugins.tab`**（id `heaven-plugins`、order 20、children `heaven.plugins.settings.item`），
   tab 文案同文件 `:46-53` `PLUGINS_SETTINGS_TAB_TEXT.zh = 'Heaven 插件'`。
5. **该页签确实在 Settings 面板内**：DSH `ui-settings/src/client/contract/slots.ts:74` 语义为
   “One page inside the Plugins settings section”；声明者是 `ui-settings-plugins/src/client/index.ts:77-87`
   的 `settings.section`（id `plugins`）。
6. **「没有可用的服务面」成立**：`ui-settings-general/src/client/index.ts` 无任何 `provide(...)`，设置开关由
   `SettingsRoot.tsx:227` 的 props/shell store 自持 → 第三方插件确实拿不到「打开设置并定位页签」的口子。

**(c) 可执行性判定**：新措辞把「点完到哪」「那里没有什么」「实例列表在哪」「还差哪一步」四件事分开写清，
用户不会再把落点误会成实例列表；「后果（据实登记，不美化）」直接写出「还需自己再进 Settings 插件页签」，
与 D5/D6/D7/D10 的行为描述一致。**判定：准确到可执行**。残留只在一处 UI 标签（见 S7）。

---

## 3. 变异实验（5 条，全部 `AssertionError`，无 PARSE_ERROR 冒充）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `src/client/index.ts:171-176` | `{ getStore, openSettings: () => { openSettingsSurface(ctx) } }` → `{ getStore }` | 生产接线（7.2/8.2）: 面板注入面带 getStore 与 openSettings… | 1 failed / 1304 passed |
| M2 | `src/client/index.ts:172-173` 之间 | 插 `quotaOf: () => 'mutant-quota',` | 同上一条 | 1 failed / 1304 passed |
| M3 | `panels/sidebar-strip-panel.tsx:145` | `instances={state.instances}`（额度条）→ `.slice(0, 1)` | S3 轮播推进、S3b 轮播一圈、H1 隐藏暂停 等 | 6 failed / 1299 passed |
| M3b | `panels/sidebar-strip-panel.tsx:157` | `<InstanceDialog instances={state.instances}>` → `.slice(0, 1)` | **D1 逐条列出全部实例（按配置顺序）** | 1 failed / 1304 passed |
| M4 | `panels/sidebar-strip-panel.tsx:160-162` | `onClose={() => { setDetailOpen(false) }}` → `onClose={() => {}}` | **D2**（关闭后弹层消失 + 零写）、**D3**（遮罩点击关闭） | 2 failed / 1303 passed |

失败原文（log §2）：M1 `AssertionError: expected 'undefined' to be 'function'`；
M2 `AssertionError: expected [Function quotaOf] to be undefined`；
M3b `AssertionError: expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-b' ]`；
M4 `AssertionError: 关闭后弹层仍在文档里: expected <div class="_overlay_…"> to be null`。
M1/M2 的断言文本与失败计数与回执 §6 自述**逐字一致**（回执自述为真）。

**还原证明**：每条跑完 `cp /tmp/mut-8-2d/<name>.bak <target>` → `cmp` 逐字节退 0，
输出 `RESTORE_M1_BYTE_IDENTICAL`、`RESTORE_M2_BYTE_IDENTICAL`、`RESTORE_M3_BYTE_IDENTICAL`、
`RESTORE_M3B_BYTE_IDENTICAL`、`RESTORE_M4_BYTE_IDENTICAL`；跑门禁前再 `cmp` 一次得
`PRE_GATE_IDX_IDENTICAL` / `PRE_GATE_TSX_IDENTICAL`。全程未 `git checkout/restore/stash/reset`。

---

## 4. 门禁（自跑；基线一次、5 条变异全部还原后再跑一次）

| 命令 | 基线 | 还原后复跑 |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 | **RC=0** |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，50 files / 1305 passed | **RC=0，50 files / 1305 passed** |
| `pnpm -C packages/dsh-cost-panel build` | RC=0 | **RC=0** |
| `pnpm lint` | RC=0 | **RC=0** |
| `pnpm fmt:check` | RC=0 | **RC=0** |
| `pnpm check:repo` | RC=0 | **RC=0** |

回执声称的「50 files / 1305 passed」与我的实测一致。

---

## 5. 机械检查

- 占位标记 `TBD/TODO/FIXME/HACK/XXX`：本轮 3 个改动文件 **0 命中**。
- 密钥/凭据：`sk-…` / `apiKey=…` 形态本轮改动文件 **0 命中**；`PLUGIN_PACKAGE_NAME` 是包名字面量。
- 边界：本轮改动全在回执 §5 声明面内（2 源/测试文件 + 1 文档 + 2 回执），未溢出。
- `tasks.md`：`git status --porcelain -- tasks.md` = **0 行**，8.2 仍 `- [ ]`（实现者未勾选）。
- `.log`：`review-8.2b.log`、`fix-8.2b.log` 均被忽略，`git status -uall | rg '\.log'` = **0**。
- `R-1-CM-TYPE-2`（禁 `as never`）：改动文件无 `as never`；`check:repo` 绿。

---

## 6. 前轮已判成立项抽查（确认未被本轮回退）

1. **删除面零残留**（代码面）：`balance-footer-card` / `balance-row` / `hover-group` / `BalanceRow` /
   `BalanceFooterCard` / `BalanceHoverGroup` / `useAnchoredPosition` / `CLOSE_GRACE_MS` / `panels/anchor` /
   `panels/tokens` 在 `src`/`tests`/`package.json` 的命中**全部落在注释或历史说明**
   （`panels/register.ts:48,50`、`sidebar-strip-panel.tsx:7`、`sidebar-strip-panel.spec.tsx:527`、
   `tests/stubs/ui-primitives.ts:23`、`tokens.spec.ts:165,224`），无消费点。
2. **唯一入口**：`InstanceDialog` 仅在 `sidebar-strip-panel.tsx:156` 渲染一次；D8 用例体实测断言
   「未开弹层 `oldPanelNodesOf()=[]`、开弹层后仍 `[]`」两侧都覆盖（`sidebar-strip-panel.spec.tsx:726-738`），
   套件绿 → 旧节点 0 渲染成立。
3. **关闭零写**：M4 证明 D2 可红；D2 现为「关不上即红 + `fetch`/`refreshNow` 零 + 快照相等」，未被放宽。
4. **D1 全部实例按配置顺序**：M3b 打红，断言仍是「id 序列 = 配置顺序 + 名字文本」，判别力与上轮一致。

---

## 7. 严重级别发现

**Blocker：无。**

**Suggestion（均不阻断放行）**

- **S7（本轮新发现，精度项）**：`docs/limits/cost-panel.md:49` 与 `fix-8.2b.md` 写「Settings → Plugins →『Heaven 插件』页签」，
  但该 section 在 DSH 的**可见导航文案**是 `内置插件` / `Built-in plugins`
  （`ui-settings-plugins/src/client/locales.ts:18` 的 `nav`；`plugins` 只是 section id）。
  用户在中文界面上按「Plugins」找这一栏会找不到。改法（就地一句）：
  「Settings →「内置插件」→『Heaven 插件』页签」。属标签精度，事实（实例列表在设置页签、需自行切换）不改变。
- **S2′（S2 的残余边界，非缺陷）**：`as T | undefined` 已去掉 `as unknown as`，typecheck RC=0；
  但 cordis 的 `get` 有两个重载（`reflect.d.ts:16,122`）：服务名在 `Context` 类型面上时走
  `undefined | this[K]`（**无需任何断言**），名字不在类型面上则走 `(name: string): any`。
  `pluginNavigation` 不在本包 `Context` 面（本包按结构面读、不引入 ui-plugin-manager 类型），所以
  「服务名写错仍被静默成 undefined」这一层**由 API 本身决定、与断言形态无关**——`as T` 不会把它变得更糟。
  更稳的写法（可选）：`declare module '@deepseek-ai/cordis'` 增补 `pluginNavigation?: PluginNavigationLike`，
  让 `ctx.get('pluginNavigation')` 直接拿到 `undefined | PluginNavigationLike`、连断言也不必要；
  名字写错仍读 `any`，故还需靠「单一调用点 + D6/D10」兜底（现状已满足）。
- **S3（上轮遗留，本轮据实未做）**：`docs/standards/1-client-locales与样式.md:60`、`1-client-组件形态.md:48`
  的负例证据仍指向已删文件，需控制器另派票（回执 §7 已声明不在本票文件面）。

**FYI**

- 详情页除三个 detail 槽外，也渲染 `plugins.item` 的 `summary/page` 与 `form`（`PluginManagerPage.tsx:660-666`）；
  本包未注册 `plugins.item`（只有官方 web-search / agent-loop / shell / subagent 注册），故该页对本包**确实没有内容**，
  文档「不含实例列表」的结论不受影响（措辞「只渲染三个槽」是就「本包可用扩展点」而言，非页面全部 DOM）。
- `fix-8.2b.md` 引用了「回执自述的 M1/M2」；我独立复跑得到**同一条用例、同一 AssertionError 文本、同一失败计数**，
  回执自述可信。

---

## 8. 结论

- 前轮唯一 Blocker **B1 已修且经我独立到 DSH 源码核实为真**：落点 = 侧栏「插件」主面板的包详情页，
  该页无本包实例列表，实例列表在 Settings 的「Heaven 插件」页签，用户需自行再切一层——三处措辞一致、无新旧并存。
- S1/S2 按回执完成且实测有效（M1/M2 可红、typecheck 绿、三条 `undefined` 断言未放宽）；S4/S5/S6 三条登记
  与代码事实逐条相符。前轮已成立项（删除面、唯一入口、关闭零写、D1 顺序）本轮零回退。
- 六项门禁基线与还原后各一次全绿，机械检查干净，`tasks.md` 未被改动。
- 残留只有 S7（导航标签精度）与既有的 S3（另派票），均属 Suggestion。**放行：APPROVED。**
