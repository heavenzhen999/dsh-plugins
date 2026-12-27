---
STATUS: READY_FOR_REVIEW
TASK: 8.2 浮层让位给详情（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-8.2.log
---

## 变更摘要

三条裁决逐条落地，全部未提交（`tasks.md` 勾选未动）：

- **裁决-2 已执行**：删 `activeInstanceId` / `DialogItem.active` / 两处 `data-dialog-active`，`instance-dialog.tsx`
  回到 8.1 的 HEAD 形状（`git diff HEAD -- 该文件` 为空）；挂载面收成布尔 `detailOpen`；D1 改断言「逐条列出
  全部实例（按配置顺序）」；M1 变异重设计为「只把第一个实例交给弹层」→ D1 红。
- **裁决-3 已保留并补测**：点「刷新余额」→ `refreshNow` 恰 1 次、`fetch` / `refreshProvider` / `reload` 全 0、
  实例快照引用不变（D9）。**登记为「票面未要求、按设计稿按钮语义接上」的主动补齐，不属票面要求。**
- **裁决-1 已接受并落具体措辞**：`docs/limits/cost-panel.md` 写明点「前往设置」/「打开设置」进的是
  **侧栏「插件」主面板里该包的详情页**——该页**不含实例列表**（本包未在 `plugins.detail.*` 三槽注册），
  实例列表在 **Settings → Plugins →「Heaven 插件」页签**，用户点完还要自己再进设置页签；
  服务缺席时**点击无反应**（不抛错、不降级成别的面板）。
  补 D10 钉住「缺席时点击不抛错、无副作用」。

目录：§1 裁决-2 ｜ §2 裁决-3 ｜ §3 裁决-1 ｜ §4 改动文件 ｜ §5 用例 ｜ §6 变异 ｜ §7 未做与待决 ｜ §8 证据

## §1 裁决-2：移除 `activeInstanceId`（必改项，已全删）

**做了什么**

1. `src/client/components/panels/instance-dialog.tsx`：删 `InstanceDialogProps.activeInstanceId`（含 doc 块）、`DialogItem` 的
   `active: boolean` 入参与解构、损坏段与正常段两处 `data-dialog-active`、`InstanceDialog` 解构里的
   `activeInstanceId`、`active={instance.id === activeInstanceId}`，以及模块头「接线锚点（8.2）」那段说明。
   改完该文件与 `HEAD` **逐字节相同**（回执证据：`git diff HEAD --stat -- …/instance-dialog.tsx` 无输出），
   即 8.1 的 props 面与行为原样恢复，本票不再触碰它。
2. `src/client/components/panels/sidebar-strip-panel.tsx`：`detailInstanceId: string | undefined` → `detailOpen: boolean`
   （`useState(false)`）；`onOpenDetail={() => { setDetailOpen(true) }}`；`onClose` 里 `setDetailOpen(false)`；
   弹层不再收到任何「从哪条点进来」的值。模块头那段「打开时把点中的那个实例 id 记下来」就地改写为
   「只有布尔；弹层逐条给出全部实例，这次从哪一点进来在界面上没有可观察差异」。
3. 测试：删掉 `activeDialogItemOf()` 辅助函数（已无消费点，留着会变成死码），D1 重写。
   D1 现在的判据是**需求 6.1 的可观察事实**：点条 → 弹层出现（`overlay` 在文档里）→
   `[data-dialog-item]` 的 id 序列逐个等于 `['inst-a', 'inst-b']`（= 配置顺序）→ 两段名字文本各在自己那一段里。
   原来是「弹层标记恰好 1 个、指向 `inst-b`」，随 `data-dialog-active` 一并删除。
4. 判别力的归属已按裁决改写：**「点条带出的是当前轮播位那一条」由 7.1 的卡级用例承接**
   （`instance-strip-card.spec.tsx` 的 N1 断 `onOpenDetail` 收到当前实例 id），本票不复述。

**没做什么（及理由）**

- 没有为了让「从哪条点进来」可断言而另觅等价标记（`aria-current`、`data-selected` 等）——那只是把一个纯测试
  钩子换个名字。详情弹层逐条给出全部实例（需求 6.1），「从哪条点进来」没有用户可见后果，就不该有 DOM 落点。

**M1 重设计（裁决-2 点名要做的）**

把挂载面交给弹层的 `instances` 切成 `state.instances.slice(0, 1)`——一个**纯前端的真实回归形态**
（「弹层只渲染第一个实例」）。D1 立刻红：
`AssertionError: expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-b' ]`。
原来的 M1（「把 `instances[0]` 传给弹层 / 传当前位」）确实随 `data-dialog-active` 删除而失效，已废弃。

## §2 裁决-3：详情脚「刷新余额」保留 `refreshNow` 接线（已补测）

**做了什么**：保留 `onRefresh={() => { void getStore()?.refreshNow() }}`（既有手动刷新口径，需求 7.4；纯读）。
新增 **D9**：打开详情 → 点 `[data-dialog-action="refresh"]`（先断该钮非关态）→

- `refreshNow` **恰被调用 1 次**；
- `fetch` **零调用**（本包的配置写与实例增删改全部走 REST，故 fetch 零调用 = 不写任何实例配置）、
  `refreshProvider` 零、`reload` 零（不按 provider 重取、不重读结构）；
- `store.getState().instances` 与开弹层前**同一引用**（`.toBe`，不是 `toEqual`——刷新顺手改写快照也会被打红）。

**归属声明**：这条接线**票面未要求**（`tasks.md` 8.2 的可观察完成没有它），是按设计稿 `detail.html` 脚上两钮
的语义接上的主动补齐；D9 钉的是「接上之后它只做读」。若控制器认为越界，删接线 + 删 D9 即可，不影响 D1–D8、D10。

## §3 裁决-1：接受 `pluginNavigation.openBundle`，措辞落到具体行为（已改）

**做了什么**

1. `docs/limits/cost-panel.md` 那条就地改写（不新增条目）：点「前往设置」/「打开设置」把用户带到
   **侧栏「插件」主面板 → 该包（`@heavenzhen999/dsh-cost-panel`）的详情页**。该详情页**不含实例列表**——
   它只渲染宿主的 `plugins.detail.actions|badge|section` 三个槽，DSH 与本包都未注册；实例列表卡注册在
   **Settings → Plugins →「Heaven 插件」页签**的插件设置卡里。**后果**：用户点完还得自己再进 Settings 的
   插件页签才看得到实例列表，落点比按钮文案「设置」多一层；本包**不打开设置面板本身**。
   **服务缺席时**（`ui-plugin-manager` 未装 / 该 ctx 取不到 `pluginNavigation`）：**点击无反应**——
   不抛错、不降级成别的面板、不改任何实例配置；挂载面拿到 `undefined` 的 `openSettings` 时连入口都回落
   静态态（`data-static="true"`、`cursor: default`），不假装可点。同时把钉值用例从「D6/D5」补成「D5/D6 + D7/D10」。
2. 新增 **D10**：`openSettings` 缺席时空态节点仍渲染 → **点击不抛错**（`expect(() => fireEvent.click(empty)).not.toThrow()`）
   → `data-static` 仍 `'true'` → 没有弹层 → `fetch` 零调用 → 实例快照仍为空。对应登记里「点击无反应」那句承诺。

**没做什么**：没有尝试第二个导航口，没有改 `openSettingsSurface` 的实现（按裁决接受这是当前 DSH 客户端唯一可用
的设置导航口）；正确落点需 DSH 侧新增「打开设置面板并定位到某页签」的服务，属宿主面能力。

## §4 改动文件清单（整改轮）

修改（4）：

- `packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx` —— 回退 `activeInstanceId` 一整套；现与 HEAD 相同。
- `packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx` —— 布尔 `detailOpen`；弹层不传实例 id。
- `packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx` —— D1 重写、删 `activeDialogItemOf`、+D9、+D10。
- `docs/limits/cost-panel.md` —— 裁决-1 的措辞（具体落点 + 服务缺席行为 + 用例指向）。

本轮**未再动**（保持 8.2 原样）：`src/client/index.ts`、`src/client/components/panels/register.ts`、`src/client/components/panels/view.ts`、
`src/shared/protocol.ts`、`tests/client/components/settings/tokens.spec.ts`；8 个旧卡文件的删除保持原样（依据不变：
`git grep` 消费点闭合 + `design.md:171`）。未新增 i18n 键、未建 `styles/`、未新增 `src/client/` 二级目录、
新样式零字面色值（本轮没写样式）。

## §5 用例清单（全包 50 files / 1305 passed；8.2 原回执 1303，+D9 +D10）

| 用例 | 状态 | 判据 |
|---|---|---|
| D1 | **改写** | 点条 → 弹层出现，`[data-dialog-item]` 的 id 序列 `['inst-a','inst-b']`（配置顺序）+ 两段名字文本 |
| D2 / D3 / D4 / D5 / D6 / D7 / D8 | 不变 | 关闭路径与零写、遮罩与内部点击、`z-index < 1000` 且等于凭据弹层、详情脚设置口、空态可点、静态回落、旧节点命中 0 |
| D9 | **新增** | 点「刷新余额」→ `refreshNow` ×1、`fetch`/`refreshProvider`/`reload` ×0、`instances` 引用不变 |
| D10 | **新增** | `openSettings` 缺席 → 点击不抛错、`data-static='true'`、无弹层、`fetch` ×0、快照仍空 |
| S1f | 不变 | `inject` 面 = `getStore` + 可选 `quotaOf`/`openSettings`，缺席不塞 undefined 键 |

## §6 变异实验（4 条，全部落在 `AssertionError`，逐条 `cp` 还原 + `cmp` 逐字节）

| # | 文件:行 | 原片段 → 改后片段 | 红掉 | 失败数 |
|---|---|---|---|---|
| M1 | `sidebar-strip-panel.tsx:157` | `instances={state.instances}` → `instances={state.instances.slice(0, 1)}` | **D1** | 1 |
| M2 | `sidebar-strip-panel.tsx:163-165` | 详情脚的 `onRefresh={() => { void getStore()?.refreshNow() }}` 整段删除 | **D9** | 1 |
| M3 | `sidebar-strip-panel.tsx:160-162` | `onClose={() => { setDetailOpen(false) }}` → `onClose={() => {}}` | **D2、D3** | 2 |
| M4 | `sidebar-strip-panel.tsx:140` | `openSettings === undefined ? {} : { onOpenSettings: openSettings }` → `{ onOpenSettings: openSettings ?? ((): void => {}) }` | **D7、D10** | 2 |

失败原文（各条 `AssertionError`，逐字见 `fix-8.2.log` §3）：

- M1 `expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-b' ]`
- M2 `接线后该钮不应是关态: expected true to be false`
- M3 `关闭后弹层仍在文档里: …expected <div class="_overlay_…" …> to be null`
- M4 `D7 缺席时应回落静态态 → expected 'false' to be 'true'`（D7 同句）

**还原证明**：每条跑完 `cp /tmp/mut-8-2b/<n>.bak <src>` 后 `cmp <src> <bak>` 退 0（日志打印 `BYTE_IDENTICAL m1..m4`）；
另有旁证——`git diff HEAD -- …/instance-dialog.tsx` 为空、`grep -rn 'activeInstanceId\|data-dialog-active' src tests` 命中 **0**。

## §7 未做与待决

1. **焦点管理仍未做**（8.1 现状，本票未新增）：无焦点陷阱、关闭后不归还焦点。
2. **未做取数**：`quotaOf` 未接线（9.1 边界），条与详情都按无数据态渲染（`—` / 原因，绝不写 0）。
3. **不记忆「从哪条点进来」**（裁决-2 的直接后果）：弹层展示全部实例，故不设任何 active/current 落点。
   将来若要「打开后定位到某条」，须先改需求 6.1 的口径（从「逐条显示全部」改为「定位到一条」），再谈实现。
4. **「打开设置」的落点仍是插件设置页**（裁决-1 已接受）：`docs/limits/cost-panel.md` 已按具体行为登记。
5. 本回执**未提交**，`tasks.md` 8.2 未勾选；任何 `.log` 未 `git add`。

## §8 证据明细

`task-back/fix-8.2.log`：§0 起点与改动面（`git status --porcelain -uall` / `instance-dialog.tsx` 与 HEAD 无 diff）、
§1 六项门禁（每项全包、`RC=0`）、§2 复核 grep、§3 四条变异（含失败原文与 `cmp` 还原）、§4 结束状态。

最终一跑：`TC=0 TEST=0（50 files / 1305 passed） BUILD=0 LINT=0 FMT=0 REPO=0`。
