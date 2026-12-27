---
STATUS: READY_FOR_REVIEW
TASK: 8.3 详情测试
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-8.3.log
---

目录：§一 四条覆盖点判定（L10）｜ §二 改动文件清单（L52）｜ §三 `aria-modal` 判断（L59）｜ §四 变异实验表（L70）｜ §五 门禁（L83）｜ §六 未做与待决（L89）

## 一、四条覆盖点逐条判定（先比对既有 21 例，再决定写什么）

结论先行：**两条已覆盖（给判据）、两条有真缺口各补 1 例**，新增 2 例，`src/` 零改动。

### 1. 逐实例投影字段（含阈值）— **部分已覆盖 + 新增 1 例**

已覆盖判据（`tests/client/components/panels/instance-dialog.spec.tsx`，8.1 交付 21 例）：

| 字段 | 用例位置 | 判据形态 |
|---|---|---|
| 三窗口阈值 | `:202`（D1 首例） | 阈值 20/10/10 → 45/35/25 全换，逐值断言且断言旧值不残留（`:226-227`） |
| 阈值文本与渲染同源 | `:271` | `thresholdTextOf(...)` 逐字等于段内 `[data-dialog-limit]` |
| provider 名 | `:230` | 两家各出各的品牌名（`data-dialog-provider`）；未命名实例不重复品牌名 |
| 额度类型 | `:238-241` | 订阅 / 余额两种胶囊文案取字典键 |
| 最近刷新时间 | `:252` | 头部取各实例 `fetchedAt` 最大值（12:41）；全为 0 写破折号 |
| 读数 | `:204`、`:339` | 三格逐值、金额段单格（`¥82.40`） |

**缺口**：这些对照里只有一个订阅窗口类实例（另一段是金额类，金额段本不出阈值行），所以「阈值 / 读数取**第一条**订阅窗口类实例」这类跨实例串值仍能全绿——M1 实测（改前 21 例全绿，改后仅新例红）证实了这一点。

**新增** `instance-dialog.spec.tsx:279`：两个订阅窗口类实例（`opencode-go` 阈值 20/10/5、`command-code` 阈值 50/40/30），逐段核对 provider 名、三格读数、阈值行逐字（并断言两段阈值文本不相等、不残留邻段的 `20%`）、类型胶囊、着色档（9% < 50 只染暖色，80% ≥ 20 保持正常）。

### 2. 损坏段操作数 — **已覆盖（无新增）**

- 计数口径：`:389` `CONTROLS = 'button, input, select, textarea, a[href]'`；`:396` 坏段 `toHaveLength(0)`，同时读数列 / 阈值行 / 类型胶囊均 `toBeNull()`。
- 1 坏 + 2 好共存：`:387` describe 的第三例（`:414` 起）：段序 `['inst-sub','inst-or','inst-broken']`、`data-dialog-broken` = `false/false/true`、逐段控件数 0（`:457`）。
- 反向自证计数器非空转：`:461` 起的用例，`:463` 用同一口径在弹层根上数到脚上 2 个按钮（`refresh` / `settings`）。

即 tasks.md 的「损坏段断言写操作数为 0」已由计数断言承担，不是「不出现某段文字」这类弱断言。

### 3. 打开期间更新 — **同层已覆盖，跨层缺口补 1 例**

- 已覆盖（同层，props 重渲染）：`:488` describe，`:489-511` 读数 80%→12%、段节点与数值节点 `isSameNode`、着色同步换档；`:513-529` 新增一家时已有段仍是同一节点。
- **缺口**：全部走 `render(<InstanceDialog props/>)` 的 props 重渲染，够不到「store 写入 → 挂载面订阅 → 弹层重算」这条真实路径（8.2 的 D1 只验证打开、D2/D5/D9 只验证关闭与脚上两钮）。
- **新增** `sidebar-strip-panel.spec.tsx:684`（D11）：挂在真实挂载面 `SidebarStripPanel`（`getStore` + `useSyncExternalStore` + portal）上，① store 写入（实例名 + 阈值同时换值）→ 弹层文案与阈值行变、段节点 `isSameNode`；② 宿主换读数 → 12% 且暖色档、数值节点 `isSameNode`。非恒真：M2 红且仅此一例红，M3 红且仅此一例红，M4 红 2 例（本票 D11 + 8.1 D4）。

### 4. 关闭不改配置 — **已覆盖（无新增）**

断的是「无写回调 + 无写请求 + 投影未被改写」，不是「弹层消失」：

- `instance-dialog.spec.tsx:531` describe：`:532` 的用例把投影深冻结后打开→点遮罩关闭→`onRefresh` / `onOpenSettings` 零调用、零 `fetch`、投影 JSON 逐字不变；卸载后再核一次。`:571` Esc 同口径。
- 跨层补强（8.2 已交付）：`sidebar-strip-panel.spec.tsx:599`（D2）`refreshNow` 零调用、零 `fetch`、`store.getState().instances` 仍是写入前同一引用、额度条仍在。

## 二、改动文件清单

- `packages/dsh-cost-panel/tests/client/components/panels/instance-dialog.spec.tsx` — +1 例（`:279-326`）
- `packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx` — +1 例（`:684-730`）
- 回执与日志：`task-back/impl-8.3.md`、`task-back/impl-8.3.log`
- **未动** `src/`、`docs/`、`tasks.md` 勾选；未 commit。全包用例数 1305 → 1307。

## 三、`aria-modal` 的判断与依据 — **只登记不改**

事实核实（命令与输出见日志末段）：

- `src/client/components/panels/instance-dialog.tsx:279` 有 `role="dialog"` + `aria-label`（取 `instanceDetailTitle`）；
- `grep -rn 'aria-modal' packages/dsh-cost-panel/src` = **0**；该文件无任何 `focus()` / 焦点管理代码。

⇒ `docs/limits/cost-panel.md:54` 登记的三项（无焦点陷阱、无 `aria-modal`、关闭不归还焦点）与代码事实**逐项相符**，登记无需就地改写。

为何不补属性：`aria-modal="true"` 的语义是「对话框外内容对辅助技术不可用」。本弹层的模态性目前只对指针成立（全屏遮罩拦点击、Esc 关、点遮罩关），键盘仍可 Tab 到遮罩后的侧栏内容（无焦点陷阱）。此时补上 `aria-modal` 会制造「AT 已视框外为不可用」与「焦点仍能走进去」并存的矛盾事实，属半真声明；要成立必须先有焦点陷阱（打开聚焦 / Tab 收敛 / 关闭归还触发元素），而焦点还原锚点属界面行为决策。故**未改 `src/`，也未改 `docs/`**，把「属性 + 焦点管理」作为同一笔留给待决项（见 §六）。

## 四、变异实验（4 条，均语法有效、均为 `AssertionError`、均 `cp` 还原并 `cmp` 逐字节相同）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `instance-dialog.tsx:294` | `instance={instance}` → 非首条时用 `{...instance, thresholds: ordered[0].thresholds}`（阈值全取第一条） | 新增「两个订阅窗口类实例各带各的阈值与读数」 | 1 failed / 1306 passed |
| M2 | `sidebar-strip-panel.tsx:47,139,159` | 弹层改读 `useRef` 捕获的打开前快照 | D11 跨层用例 | 1 failed / 1306 passed |
| M3 | `instance-dialog.tsx:294` | `key={instance.id}` → ``key={`${instance.id}-${instance.label}`}``（改名即重建段） | D11 跨层用例（段节点断言） | 1 failed / 1306 passed |
| M4 | `instance-dialog.tsx:151` | `<Fragment key={cell.dimension}>` → `key={cell.text}`（读数一变即重建数值节点） | D11 + 8.1 D4 | 2 failed / 1305 passed |

失败原因逐条核对为 `AssertionError`（日志有原文，如 `AssertionError: 打开期间 store 写入没有反映到弹层: expected '实例甲' to be '实例乙'`）。M1–M3 各只红本票新例，说明新例咬住的正是既有 21 例够不到的判别面。

**读源码断言陷阱**：本票新增用例**不含任何「读 CSS 源文本」的断言**（无 `cssRuleOf` 类），不涉「注释复述声明 → 规则被删仍绿」的假绿模式；既有 22 例的 CSS 源断言未改动。

## 五、门禁（六项全绿，证据 = `task-back/impl-8.3.log`）

`typecheck` RC=0 ｜ `test` RC=0（1307/1307，50 文件）｜ `build` RC=0 ｜ `lint` RC=0 ｜ `fmt:check` RC=0 ｜ `check:repo` RC=0。

一处如实记录：**终态首次 `test` 跑出 1 例红** —— `tests/client/components/settings/settings.spec.tsx > S3 改名失败 → 行内 error 提示`（`expected '改坏了' to be '个人'`，即乐观值未回滚到 store 原值的时序竞态）。该文件不在本票文件面，两次之间**零代码改动**，重跑 1307 全绿，故按偶发处理并以重跑为准；未顺手修（越界），交由控制器判断是否另立 flaky 登记。

## 六、未做与待决

1. **焦点管理 + `aria-modal`**：按需求层判断留待决（理由见 §三）。若要本票收口，需先定焦点还原锚点（触发元素是额度条根节点还是轮播按钮）。
2. **逐段各自的刷新时间**：现为头部单处取最大值（`tasks.md:211` 的既定口径，9.1 才改为按段），本票 6.1 的时间断言按现今口径；9.1 落地时该用例需同步改口径。
3. **未做**：`src/` 改动、`docs/` 改动、`tasks.md` 勾选、commit（均按票面约束）。
