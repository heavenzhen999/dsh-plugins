---
STATUS: APPROVED
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: 命令读数与 4 组变异读数全部写在正文（§1、§5）；logs/ 按 `.git/info/exclude` 不入库，本回执不引日志
---

## 变更摘要

- 判定 **APPROVED**，无阻断级必修项。切槽是真的：注册路径只剩 `registerBundleConfigPage` 一条，注册项恰为 `{ name, key, locale }`，没有第二条注册路径、没有卡序残留。
- 评审者独立复跑：`pnpm install --frozen-lockfile` RC=0；`pnpm -C packages/dsh-cost-panel test` **RC=0 / 78 files / 1932 tests**（开工一次、变异全部还原后再跑一次，读数相同）；`pnpm -C packages/dsh-cost-panel typecheck` **RC=0**。本包 diffstat **5 文件 +263/−174**，全部在 `_Boundary_` 与它的测试面内。
- 用例断言的是**真实注册行为**（`inject` 槽名序列、`meta.name/key/locale`、`configForms.get` 入参、`meta` 无 `order/priority/id`、组件数 1），不是几个常量字符串的互比；`client-inject.spec.ts` 的真实 fiber 链还额外断言了 `locale.calls` 恰 1 条（旧聚合 Tab 的共享 NS 不再注册）。
- **G1c 静态锁偏弱且部分同义反复**（不阻断）：它扫的 `register.ts` 里那 4 个旧字符串本就不存在，`toContain('registerBundleConfigPage')` 又与同一文件的 import 行同源；同一个风险已由 `settings.spec.tsx:1124` 的正向断言（`injectCalls` 恰为 `['plugins.bundle.config']`）兜住。它还会误伤「在注释里提一句旧路径名」的合法写法。建议 2.2 顺手删掉，或改成有判别力的形态。
- **disposer 判空删除是对的**，与 1.1 的注册器契约一致（共享注册器对缺 `configForms` 是 fail-open「仍注册、页面走不可用回退」，不是返回 undefined）。不会出现「注册了但模型是空的」这种半挂：缺服务时页面走默认值回退分支（`plugin-config-page.tsx:132,181-214`），只是本包此刻 `fields: []` + 卡不渲染（`cost-panel-settings-card.tsx:543`），于是回退页只剩一行范围说明——这正是 spec 2.1 明文允许的中间态。
- **替身不是假路**：把桩里的 `SettingsFormModel` 去掉，本包 7 条用例立刻红（`TypeError: SettingsFormModel is not a constructor`），说明注册期真的在构造共享包的真实模型。
- **中间态红点核对结论**：spec 4.1 的断言**根本不在本包 test 里**（4.1 是独立任务），所以现在的全绿不是「把断言改成接受空壳」换来的；唯一被焊成期望值的是 `settings.spec.tsx:1152` 那条「不出现『立即刷新』」，2.2 改卡时必须同步改它（用例内已写注释点名 2.2）。
- 一处**归属待确认**（不阻断）：`tasks.md` 3.2 / 4.5 有未提交改动（六项→七项差异、3.2 增「机制表述同步」行），没有任何实现回执认领，`impl-2.1.md` 只把它写成 CONCERNS 1 的建议、`impl-2.8.md` 明确说没改；mtime 15:25 晚于 `impl-2.1.md` 的 15:24，更像控制器就 CONCERNS 1 做的范围调整。若是实现者所为，则属未披露的 spec 面越界（见 §6）。

## 证据明细

### 1. 机械读数（评审者自己跑，不采信回执）

| 项 | 命令 | 读数 |
| --- | --- | --- |
| 前置 | `pnpm install --frozen-lockfile` | RC=0（`Already up to date`，249ms） |
| 测试 | `pnpm -C packages/dsh-cost-panel test` | **RC=0，Test Files 78 passed，Tests 1932 passed**（改前一次、变异还原后一次，两次相同） |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0（`tsc --noEmit`） |
| diffstat | `git diff --stat -- packages/dsh-cost-panel` | 5 files changed, **263 insertions(+), 174 deletions(-)** |
| `.only/.skip/it.todo` | 三个改动过的测试文件逐文件 `grep -c` | **0 / 0 / 0** |
| TBD/TODO/FIXME/HACK/XXX | 五个改动文件 | **0 命中**（grep RC=1） |
| 共享面误改 | `git diff --stat -- packages/dsh-plugin-shared` | 空（零改动；变异后 md5 已复原，见 §5） |

未跑根级 `check:all` / `pnpm test` / `pnpm build`（派发纪律：worktree 内另有 2.5 / 2.8 两个包的中间态）。

### 2. 验收面：判据 → 实现位 → 用例

| 判据（spec 2.1 可观察完成） | 实现位 | 守护用例（断言的是行为还是字符串） |
| --- | --- | --- |
| 配置页注册到宿主**按包配置槽**，不是聚合 Tab / 自有子槽 | `register.ts:78` 调 `registerBundleConfigPage`；槽名真源 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:21` = `plugins.bundle.config` | `settings.spec.tsx:1124`：`injectCalls` **恰等于** `['plugins.bundle.config']`（行为）；`client-inject.spec.ts:296` 真实 fiber：`slots.injectCalls === ['sidebar.footer.action','plugins.bundle.config']`（行为） |
| 槽 key **逐字等于包名**（宿主据此把页面挂到该包详情页） | `register.ts:47`（`PLUGIN_PACKAGE_NAME`）、`:79`（`packageName`）→ shared `plugins-config-slot.ts:96-98` | `settings.spec.tsx:1132`：`meta['key'] === '@heavenzhen999/dsh-cost-panel'`——字面量写死在用例里，不从源码常量取，改包名会红（行为） |
| 取数用**配置命名空间 NS**（与槽 key 不同名） | `register.ts:80`（`namespace: NS`）→ shared `:89` `ctx.configForms?.get(options.namespace)` | `settings.spec.tsx:1126-1127`：`get` 恰 1 次且入参为 `NS`（行为） |
| 注册项**去掉 order** 与卡序常量 | `register.ts` 全文件无排序字段；`SETTINGS_CARD_ORDER` 导出已删 | `settings.spec.tsx:1134-1136`：`meta` 无 `order`/`priority`/`id`（行为） |
| 只落**一条**注册（旧路径同提交卸掉） | `register.ts` 只有一次注册调用；`index.ts:184-185` 只挂新注册 | `settings.spec.tsx:1124`（槽恰 1 个）、`:1128`（注册项恰 1 条） |
| **设置弹窗聚合 Tab 里不再出现该包** | 旧聚合注册整体删除；`index.ts` 不再触发 shared 的 Tab 协商 | `client-inject.spec.ts:300-303`：`locale.calls` **恰 1 条**、且不是 `dsh-plugin-shared-settings-tab`（旧席位不再注册） |
| 注册的组件是 shared **包装页**而不是裸卡 | `register.ts:84` `card: CostPanelSettingsCardSeat` | `settings.spec.tsx:1143-1154`（`view="page"` 出 `role=status` 范围说明）、`:1156-1163`（`view="summary"` 只出一行）——裸卡跑不出这两条行为 |
| 缺 `configForms` 仍注册（新契约） | `index.ts:185` 不再判空；`register.ts:62` 返回类型改为 `() => void` | `settings.spec.tsx:1146`：`withConfigForms: false` 时仍 `registered` 1 条 |
| 「描述之后」的渲染位置 | 宿主按 keyed 槽排序，**包内不可观察** | 无（由 4.5 实机对照承接，回执红点 3 已如实登记） |

结论：前 8 条都落在真实注册行为上。第 9 条（描述之后的次序）包内确实无判据，属宿主契约，接受「槽名 + key 正确」作为代理证据，但要由 4.5 实机收口——回执已这么写。

**G1c（`client-inject.spec.ts:285-294`）的评估**：
- 守的真实风险只有一个：有人把旧注册面写回 `register.ts`。
- 但它对**同一个风险**几乎没有增量：`settings.spec.tsx:1124` 的 `injectCalls` 精确序列会在旧注册回归时立刻红（多一个 `settings.plugins.tab` / `heaven.plugins.settings.item`），`registerPluginsSettingsCard` 与 `SETTINGS_CARD_ORDER` 一旦重新 import 还会先撞 typecheck（未使用/不存在）。G1c 剩下的独特判别力，是「在注释或字符串里提旧名」——这既不是缺陷，还会误伤「注明旧路径已卸」的合法注释。
- 它也是**单文件**扫描（只读 `register.ts`），`index.ts` 侧旧写法它看不见；而 `:293` 的 `toContain('registerBundleConfigPage')` 与该文件 `:29` 的 import 同源，属同义反复。
- 同一文件已有 G5/G5b 这类静态扫描（本地惯例），所以不算风格越界；按「删掉不守护任何行为的测试」的口径，建议在 2.2 一并删掉或改成有判别力的形态（例如断言注册后的页面**在 configForms 就绪时挂上宿主表单**——这条同时能补 §5 M3/M4 暴露的空洞）。

### 3. 旧路径卸干净情况

| 符号 | 本包 `src/` | 本包 `tests/` | 全仓（其余包 / shared） |
| --- | --- | --- | --- |
| `SETTINGS_CARD_ORDER`（本包导出） | 0（已删） | 0（仅 `client-inject.spec.ts:290` 的**否定**断言） | 0（本包删净；`PLUGINS_SETTINGS_CARD_ORDER` 仍在 shared 与 5 个未迁移包，属 2.3/2.4/2.6/2.7 承接） |
| `registerPluginsSettingsCard` | 0 | 0（`:288` 否定断言） | shared `behaviors/plugins-settings-seat.ts` 定义 + `client/index.ts:101` 转出；消费方 figma-mcp / git-worktree / open-in-editor / prompt-hub / ui-plus 仍在用（后者是别人的票） |
| `heaven.plugins.settings.item` | **1 处**：`cost-panel-settings-card.tsx:2` 文件头注释 | 0（`:291` 否定断言） | shared 常量 + 上述 5 包 + `docs/limits/**`、根 `README.md`、包 `README.md:79`（见 §6 承接项） |
| `PLUGIN_SHORT` | 0（本包从无此名） | 0 | 仅 figma-mcp 的同名常量（与本次迁移无关，不是同一事实） |
| 卡 `order` | 0（`src` 里剩下的 `order` 只有侧边栏面板 `panels/register.ts:96` 的 `SIDEBAR_PANEL_ORDER` 与 i18n 文案，与设置卡无关） | 0（`settings.spec.tsx:1134` 是否定断言；其余 `order` 是实例卡行序数组） | 未迁移包仍有卡 `order`，非本票面 |

`packages/dsh-cost-panel/lib/types/**` 里还能 grep 到旧名，但 `git ls-files packages/dsh-cost-panel/lib | wc -l` = **0**（构建产物、未跟踪），不构成残留。

判：本包 `src`/`tests` 的旧注册面已卸净，唯一例外是卡文件头注释（已在回执红点 5 披露，属 2.2 的 boundary）。

### 4. disposer 语义变更（对应评审要求 3）

**1.1 的注册器契约**（`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`）：
- `:53-56`：`configForms` 在结构面上是**可选**（`configForms?: {...}`），注释写「缺服务时按『命名空间不可用』注册」；
- `:80`：返回类型就是 `() => void`，**不存在返回 undefined 的分支**；`:87` 幂等早退返回的也是既有 disposer；
- `:89-93`：`scope = ctx.configForms?.get(...)`，`scope === undefined` 时 `model`/`config` 均为 undefined，但**照常**走 `:94` 的 `slots.inject` + `register`；
- `:117-118` + `plugin-config-page.tsx:132`：注册期没有 `config` → `PluginConfigPage` 走 `DefaultValuesPage`（`:181-214`：一行 `role="status"` 范围说明 + 按字段默认值把卡渲染出来，不挂保存行）。

所以：**缺服务是「仍注册、页面走不可用回退」，不是 fail-open 返回 undefined**。实现者删掉 `index.ts` 的 `if (disposeSettingsCard !== undefined)` 与 `register.ts` 的 `if (configForms === undefined) return undefined`，是**与 1.1 契约对齐**，不是自选语义。旧口径的 fail-open（缺服务就整卡不注册）已随聚合注册面一起废弃。

「注册了但模型是空的」这种半挂**在契约层面不会发生**：模型的缺席被页面显式翻译成「不可用回退分支」（有范围说明、有默认值），不是「空模型照常渲染」。本包此刻看起来像空壳，原因是两件事叠加，且都已被回执如实登记：
- `register.ts:83` 传 `fields: []`（字段表由 2.2 登记）；
- `register.ts:75` 座位只透传 `api`/`t`，不回填 `scope` → `cost-panel-settings-card.tsx:543` `if (scope === undefined) return null` 让卡不渲染。

因此在 `configForms` 缺席时，页面此刻只剩那一行范围说明；在就绪时，页面也是「宿主表单 + 空卡（null）」。这是**设计内的中间态**（spec 2.1 明文允许「切槽提交不要求当次全绿」），不是缺陷；2.2 补字段表 + 改卡面后会自然闭合。唯一值得记一笔的副作用：过去「缺服务 → 整包静默消失」，现在「缺服务 → 出现一个只有说明行的页面」，行为从**静默**变成**可见降级**，方向与需求 3.4/7.5 一致。

### 5. 替身是否铺假路：4 组变异自证

方法说明（与派发要求的一处偏差，必须记）：**没有用 `git checkout -- packages/dsh-cost-panel/src/client/components/settings/register.ts` 复原**——该文件是被评审的未提交改动，`git checkout --` 会把实现者整份改动回滚成 HEAD 旧版，等于销毁被评审对象。改用 `cp` 备份到 `/tmp` + 逐次 `md5` 核对复原。

基线 md5：`register.ts` = `6e082b769184ed6cc5306ad78b1abff7`；`tests/stubs/ui-primitives.ts` = `c36f2ef5587e87c4499fdab8fa7f131c`；`shared/behaviors/plugins-config-slot.ts` = `c963a09e822d15fce9dfb9956b8a79c1`。四组变异后三者 md5 全部逐字复原，且 `grep -rn MUTANT` 零命中。

| # | 变异 | 位置 | 读数 | 说明 |
| --- | --- | --- | --- | --- |
| M1 | 注释掉 `packageName: PLUGIN_PACKAGE_NAME,` | `register.ts:79` | **RC=1，1 failed**：`settings.spec.tsx > 09 > G1 落宿主按包槽…` | 槽 key 断言是真行为，不是常量互比；只有 G1 咬住它（`client-inject` 的真实 fiber 用例不校验 `meta`） |
| M2 | 把桩里 `export class SettingsFormModel` 改成非导出类名 | `tests/stubs/ui-primitives.ts` | **RC=1，2 files / 7 tests failed**，`TypeError: SettingsFormModel is not a constructor` | 注册期确实在构造共享包的真实 `SettingsFormModel`——替身是「让真实注册路径跑得起来的最小镜像」，不是替实现开道 |
| M3 | 把共享 `plugins-config-slot.ts:90` 的造模型与 `:92` 的绑定同时置空（等价于「造模型/绑模型那行注释掉」——**这两行不在本包 `register.ts` 里**，本包根本没有造模型的代码） | shared `:90,92` | **RC=0，78 files / 1932 tests 全绿** | 本包用例**不覆盖**模型与整页 ready 分支：模型被抽掉、页面永远走回退分支，本包也全绿。该面由 shared 自己的 `plugin-config-page.spec.tsx` / `plugins-config-slot.spec.ts` 守护，属分工不是漏洞，但见 §9 承接项 1 |
| M4 | 把座位组件改成 `return null`（不渲染卡） | `register.ts:75` | **RC=0，1932 全绿** | 座位与卡之间的接线**零断言**：删掉整条卡接线，本包 test 一声不响。这是本票最实质的测试空洞（不阻断，因卡面本来就是 2.2 的活） |

关于评审要求里点名的那句「把 register.ts 里造模型/绑模型那行注释掉」：**该行不存在于本包**，造模型（`new SettingsFormModel`）与绑投影（`configPageModelOf`）都在 shared 的注册器里（`plugins-config-slot.ts:90,92`），本包 `register.ts` 只传 `packageName/namespace/fields/card` 四项。所以按等价变异（M3）执行，并顺带做了 M4（座位）与 M1/M2 两个能证伪的行为变异。

### 6. 中间态红点核对（对应评审要求 5）

1. **「包详情页配置页此刻是空壳」——属实**。证据链：`register.ts:83` `fields: []`；`register.ts:75` 不传 `scope`；`cost-panel-settings-card.tsx:543` 缺 `scope` 返回 `null`。所以 `view="page"` 在就绪态下渲染的是「宿主表单 + null」，在缺服务态下是「一行范围说明 + null」。
2. **「spec 4.1 的断言现在必红」——是预判，不是现状**。4.1 是独立任务（`tasks.md:169-177`），它的四组断言（停用态快照非空、取值等于已保存值、非启用字段可编辑、行关闭用态禁用）**目前根本不在本包任何 spec 里**。因此本包全绿**不是**「把 4.1 断言改成接受空壳」换来的——查证方式：本包只有三个 `09` 段新用例碰注册面（`settings.spec.tsx:1118/1143/1156`），其余用例都是直接渲染 `CostPanelSettingsCard`（绕开注册），与切槽无关，未被放松。
3. **但是有一条断言把中间态焊成了期望值**：`settings.spec.tsx:1152`「`queryByRole('button', { name: 立即刷新 })` 为 null」。2.2 改完卡面后这条必红，必须同步改成「存在」或删除。用例内已在 `:1151` 注释点名 2.2，属可接受的一次性回归锁；代价是 2.2 回来要改一行，收益是它能防止「卡面改完后静默不渲染」。
4. 另一条 `:1146`「缺 `configForms` 仍注册 1 条」**不是**中间态焊死，是新契约断言（1.1 的 fail-open 语义），2.2 之后应继续成立。
5. `:1126-1127` 的「`get` 恰 1 次、入参 `NS`」同理，属长期契约。

### 7. 边界

改动文件（本包）：
- `src/client/index.ts`（装配注释 + 去 disposer 判空 + `PLUGIN_PACKAGE_NAME` 转出位置）
- `src/client/components/settings/register.ts`（切槽）
- `tests/client/client-inject.spec.ts`、`tests/client/components/settings/settings.spec.tsx`、`tests/stubs/ui-primitives.ts`

全部落在 `_Boundary: cost-panel 配置卡注册点_` 与它的测试面内。禁改面实测：
- `packages/dsh-plugin-shared/src/**`：**零改动**（`git diff --stat` 空；变异临时改过，md5 已复原 + 与基线逐字相同）
- 其他包：本回执不评判（2.5 / 2.8 的中间态在别的包，见 `git status`），但我未对其做任何写入
- `docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**`、`scripts/**`、`docs/todo/**`：`git status --porcelain -- docs scripts` **空**，全部零改动

**一处需要控制器确认的归属**：`tasks.md` 有未提交改动——
- `tasks.md:163` 给 **3.2** 增了一条「机制表述同步到按包槽口径…」；
- `tasks.md:206` 把 **4.5** 首批差异「六项」改成「七项」，新增第 7 项（`docs/limits/<短名>.md` 注册点段落仍写聚合 Tab 口径，规则面须单独立项，需用户裁定），并把可观察完成同步改成「七项」。

这条改动**不在 2.1 的 boundary 内**，也没有任何实现回执认领：`impl-2.1.md` 把同样的话写成 **CONCERNS 1 的建议**（"建议在 3.2 扩一句…"），`impl-2.8.md:83` 明确写「本票未改 `tasks.md`」。mtime 读数：`tasks.md` 15:25，`impl-2.1.md` 15:24 —— 落在实现者交回执之后。因此判断为**控制器就 CONCERNS 1 做的范围调整**，不是实现者越界；但如果实际是实现者写的，则属「未披露的 spec 面自改批准范围」，应按 Important 记。请控制器认领或更正。

### 8. 机械项

- `.only` / `.skip` / `it.todo`：三个改动测试文件各 `0`。
- TBD / TODO / FIXME / HACK / XXX：五个改动文件 `0` 命中（grep RC=1）。
- `git diff --stat -- packages/dsh-cost-panel`：5 files, **+263 / −174**。
- 本包 test：**78 files / 1932 tests，RC=0**；typecheck：**RC=0**。
- `pkg dsh.client.inject` 与 `src/client/index.ts:64` 的 `inject` 均保留 `configForms`（`['locale','slots','configForms']`），任务第 3 条满足；`PLUGIN_PACKAGE_NAME` 从 `register.ts:47` 定义、`index.ts:40` 转出，公开导出面不变（`index.ts:129` 的 `openBundle(PLUGIN_PACKAGE_NAME)` 仍可用）。

### 9. 必修项 / 承接项

**必修项（阻断级）：0 条。**

**承接项（不阻断，必须由后续票闭环）**：

1. **2.2 必须补 ready 分支断言**（对应 M3/M4 两个全绿变异）：`settings.spec.tsx:1143` 目前只渲染「缺 `configForms`」一种配置，因此模型抽掉、座位删掉都测不出来。建议加一条「`configForms` 就绪 + `view="page"` → 页面挂上宿主表单（`SettingsForm` 桩的 `form` 节点）+ 卡收到 `state/actions/t`」，一条断言同时封死 M3 与 M4。
2. **2.2 必须同步改写 `settings.spec.tsx:1152`**（「不出现『立即刷新』」）——它把中间态焊成了期望值，卡面改造后必红；`:1151` 注释已点名承接票，不要留成原谅式期待。
3. **`cost-panel-settings-card.tsx:2` 的文件头注释仍写「本仓自有 list 子槽 `heaven.plugins.settings.item`」**——实现者已披露（红点 5），2.2 改卡时一并改写；在那之前它是包内唯一一处旧注册面文字。
4. **文档旧口径**（`packages/dsh-cost-panel/README.md:79`、`docs/limits/cost-panel.md:11`、根 `README.md:111`）——未提交的 `tasks.md` 改动已把机制表述挂到 3.2、把规则面冲突挂到 4.5 第 7 项；若控制器认领这两处改动，则本项闭环路径成立，无需 2.1 返工。
5. **G1c 建议删或补判别力**（见 §2）：它是单文件扫描、与 import 行同义反复、会误伤注明旧名的注释；同一风险已由 `settings.spec.tsx:1124` 正向兜住。按本仓「删掉不守护任何行为的测试」口径，倾向删除；若保留，至少补一条「旧槽未注入」的正向计数（`injectCalls.length === 1`）而不要扫字符串。

### 10. 结论

**APPROVED**。切槽真实、旧路径在本包内卸净、disposer 判空的删除与 1.1 契约同向、用例断言的是注册行为而非常量字符串、边界干净、机械项全清、test/typecheck 我自己复跑为 RC=0。剩余问题全部是「测试判别力不足」与「中间态/文档由后续票承接」，不涉及功能或契约错误；`tasks.md` 的未提交改动需控制器确认归属。
