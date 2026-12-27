---
STATUS: READY_FOR_REVIEW
TASK: 10.3 删除流程与空态回归
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-10.3.log
---

## 目录
- 一、四条条款逐条判定
- 二、删除后重读：现状与实现
- 三、重读失败的形态与取舍理由
- 四、失败提示的落点
- 五、改动文件清单
- 六、测试用例清单（断什么 / 为何非恒真）
- 七、变异实验表
- 八、未做与待决

## 一、四条条款逐条判定

| 条款 | 判定 | 依据 |
| --- | --- | --- |
| 删除只移除目标实例，其他实例的取值不变 | **地基已成立，补了逐字断言** | 端点（`routes/instance-item.ts:61-67`）本就 `filter` 带过旁人；本票用真链路把「不变」钉成 store `quota` / `thresholds` / `label` 深比较 + 三面读数逐字比对（D1 ③④⑤）。变异 M5 证明这条断言能抓「顺手改写旁人阈值」。 |
| 删除最后一个实例后回到空态，设置卡与额度条同时进入空态 | **两处空态已各自成立，缺「同时」的判据 → 本票补齐** | 两处空态渲染点在 5.5 / 7.1 已落地（`cost-panel-settings-card.tsx:433` 一带的 `data-instance-empty`、`instance-strip-card.tsx:369` 的 `data-strip="empty"`）。本票加「同帧」断言：一次同步读取 store 长度 / 卡数 / 设置卡空态 / 额度条状态 / 额度条标注数（D2）。变异 M3（额度条慢一帧）与 M4（空态标记消失）各自打红。 |
| 删除失败时保留实例并提示失败原因，不出现半删除 | **失败分支原为空实现，本票新增** | 原 `removeInstance` 的 catch 是空回调（只留注释「提示归 10.3」）。本票补：失败不摘卡、不重读，出 `role=alert` 列表级说明（含原因码）；并用「卡数 = store 快照数 = 宿主落地数」三元组拦两种半删除（D3）。变异 M2（失败也摘卡）/ M6（不出提示）各自打红。 |
| 可观察完成：两实例删到零、每步断计数、终态两处空态同帧 | **本票新写** | D2 逐档断言 2 → 1 → 0（store / 卡序列 / 额度条标注三处），终态一条同步读断两处空态 + 两处文案同键 + 常驻位置仍留「前往设置」。 |

## 二、删除后重读：现状与实现

**现状（补之前）**：删除成功后**没有**重读 —— `cost-panel-settings-card.tsx` 的删除回调只有 `void api.removeInstance(id).catch(...)`，注释明写「删除失败提示、空态回归与三面同步归 10.3」。也就是说 10.1 评审留下的欠账确实存在：列表能否反映删除，全靠 store 下一次 `/state` 轮询；本票用例在补之前会红（`stateReads` 不加一）。

**实现**：`api.removeInstance` → `store.dropInstance(id)` → `await store.reload()`（`cost-panel-settings-card.tsx:301-322`）。
- 读路径**只有** `store.reload()` 一条（`as` 无第二套解码、不自建 fetch），符合 9.1 的收敛口径；
- `store.dropInstance`（`behaviors/store.ts:105` 声明 / `:306` 实现）只改 `instances` 一个字段，不碰读数、候选表与阈值；
- 顺序「先摘再读」而不是「只读」：`reload()` 永不 reject，失败只落 `lastError`；若只读，重读失败时卡会留在列表上而磁盘已经删掉 = 需求 3.3 禁止的「数据删了卡还在」。

## 三、重读失败的形态与取舍理由

**选「留空 + 报错」，不选「把已删除的卡回滚回列表」。** 理由：
1. DELETE 已 200，删除这件事在宿主侧已成立；回滚等于把已删实例放回列表 —— 正是「数据删了卡还在」，与需求 3.3 直接冲突；
2. 重读只承担「刷新其余字段」，不承担「确立删除」，故失败时不该反向撤销删除；
3. 失败要说出来：读数可能滞后，用户必须知道，故出「重读失败：{code}」说明（与删除失败文案分开，两种失败不混一句）。

**判据实现**：`await reload()` 之后读 `store.getState().status` —— `pollBalances` 成功恒写 `ready`、失败恒写 `error`（同一次 reload 的最后一次写入）。故不新增 store API、不引第二套读路径；这条取舍**请评审裁决**（另一条路是让 `reload()` 返回 `Promise<boolean>`，会牵动 4 处 store 替身与 public 契约）。

## 四、失败提示的落点

**落点 = 设置卡列表区之后的一行（`<p data-instance-delete-note role="alert">`，`cost-panel-settings-card.tsx:441`）**，样式新类 `.listNote`（复用 `--dcp-*`，不写字面色值；显式 `margin` 因为本包无全局 reset）。
- **不落在卡内**：删除成功时目标卡当场消失，提示挂在卡上只会给失败帧用；失败时卡仍在，一条列表级说明足以定位，且不改 5.4 / 8.2 定过的卡面结构（首行 `data-head-part` 序列不动）；
- **与既有 `error` 提示同族**：同一 `fill(模板, { code })` 文案形态（同 `settingsRefreshFailed`）、同一 `role=alert` 强提示判据（同卡内 `roleOf('error')`）、同一排版族（`.rowNote` 的 12px / muted）；
- **不**复用 `SHELL_KEY.updateFailed`（「更新失败」）：措辞与事实不同，同一事实不得混用措辞；
- 文案走 i18n，`zh` / `en` 双补：`instanceDeleteFailed`「删除失败：{code}」/「Delete failed: {code}」，`instanceReloadFailed`「重读失败：{code}」/「Reload failed: {code}」；
- 已知边界：两次失败只显示最后一次（单条说明，不做逐条堆叠）。

## 五、改动文件清单

| 文件 | 改动 |
| --- | --- |
| `src/client/behaviors/store.ts` | 新增 `dropInstance(id)`（接口 + 实现，只动 `instances`） |
| `src/client/components/settings/cost-panel-settings-card.tsx` | 删除链路（端点 → 摘除 → 重读 → 失败/重读失败说明）、`setNote` 写入口、列表级说明渲染、模块头与创建失败注释就地改写 |
| `src/client/components/settings/cost-panel-settings-card.module.css` | 新增 `.listNote`（同族排版 + 显式 `margin`） |
| `src/client/i18n/index.ts` | `KEY.instanceDeleteFailed` / `KEY.instanceReloadFailed` + `zh` / `en` |
| `tests/client/components/settings/delete-chain.spec.tsx` | **新增**：D1–D4 四条跨层链路用例 |
| `tests/client/components/settings/settings.spec.tsx`、`credential-dialog.spec.tsx`、`panels/sidebar-strip-panel.spec.tsx`、`client-inject.spec.ts` | 4 处 `CostPanelStore` 替身补 `dropInstance: () => {}`（接口新增方法的机械同步，无断言变化） |

## 六、测试用例清单

| 用例 | 断什么 | 为何非恒真 |
| --- | --- | --- |
| D1 两条删首条 | 剩余恰 1（store / 卡序列 / 额度条标注）；删除自身**恰加一次** `GET /state`；存活条 `quota` / `thresholds` / `label` 深比较不变；三面读数与删除前逐字相同；`41%/72%/60%` 字面锚；该帧非空态 | 计数取 `before + 1` 且 `before` 来自链路请求计数，不写死；quota 是深比较（改一个窗口就红，M5 证明）；三面互比不各自比字面量 |
| D2 逐档删到零 | 2 → 1 → 0 每步 `facesSnapshot` 整对象相等；终态**一次同步读**（无 await / act）得 store 0 / 卡 0 / 设置卡空态 / `data-strip="empty"` / 标注 `null`；两处文案同键 `instanceEmpty`；空态仍有「前往设置」；弹层无实例段 | 同帧判据是一次同步读，一面慢一帧就得到混合值（M3 实测 `stripCount 2 vs 1`）；每步另断一次 `stateReads` 加一 |
| D3 写缝失败 | 实例仍在原处（三处都是 2、原顺序）、卡面读数与失败前逐字相同、`role=alert` 说明逐字等于「删除失败：write-failed」、`[卡数, store 快照数, 宿主落地数] = [2,2,2]`、失败不重读（`stateReads` 不变） | 三元组等式同时拦两种半删除；文案逐字对字典模板 + 原因码，不写「出现某提示」这类恒真断言（M6 实测 `expected null not to be null`） |
| D4 重读失败 | 删除已成立 → 列表按删除更新（三处都 1，不留已删的卡）；`stateReads` 恰加一；说明逐字等于「重读失败：state-unavailable」且≠删除失败文案；存活条读数仍在 | 与 D3 互为正反面（同一条链路两种失败），断言互不覆盖；「恰加一」区分「留空」与「干脆不读」 |

## 七、变异实验表

全部：语法有效（无 PARSE_ERROR）→ 失败原因均为 `AssertionError` → 还原用 `cp` 备份覆盖（未用 `git checkout` / `restore` / `stash` / `reset`）→ 末尾 `cmp` 逐字节通过。

| # | 文件:行（变异前） | 原片段 → 改后片段 | 打红用例 | 失败数 | 失败原因（AssertionError 原文摘要） |
| --- | --- | --- | --- | --- | --- |
| M1 | `cost-panel-settings-card.tsx:309` | `await store?.reload()` → `// M1: 删掉删除后的自动重读（只做本地乐观删除）` | D1、D2、D4 | 3 | `expected 1 to be 2`（`stateReads` 未加一） |
| M2 | `cost-panel-settings-card.tsx:317-318` | catch 内加 `getCostPanelStore()?.dropInstance(id)` | D3 | 1 | `expected { store: 1, cards: 1 } to deeply equal { store: 2, cards: 2 }` |
| M3 | `sidebar-strip-panel.tsx:144` | `instances={state.instances}` → 挂载时快照 `frozenInstances` | D1、D2、D4（连带 3 条既有条替身用例） | 6 | `stripCount 1 vs 2`（同帧断言抓到慢一帧） |
| M4 | `instance-strip-card.tsx:369` | `data-strip="empty"` → `data-strip="quota"` | D2（连带 6 条既有空态用例，其中 3 条为防护性抛错） | 7 | D2：`"stripState": "quota"` ≠ `"empty"`、`stripCount 0` ≠ `null` |
| M5 | `instance-item.ts:65` | `current.filter(...)` → filter 后 `.map()` 把存活实例 `rollingMinAvailablePercent` 改成 1 | D1（连带 2 条既有端点用例） | 3 | `expected { rollingMinAvailablePercent: 1 } to deeply equal {...}` |
| M6 | `cost-panel-settings-card.tsx:318` | `setNote(fill(t(KEY.instanceDeleteFailed), ...))` → `void reason` | D3 | 1 | `expected null not to be null` |

## 八、未做与待决

1. **`docs/limits/cost-panel.md:43` 的「client 侧 store 是否自动重读未证实」**：本票后可判定 —— 新增（6.1）与删除（本票）都各触发一次 `store.reload()`，D1 / D2 / D4 覆盖。本票**未改**该文档（属 10.4 的文件面），请 10.4 收口这句。
2. **创建失败的提示面仍未接**（不属 3.3）：删除提示的落点与文案形态可直接复用，本票未扩张。
3. **一次只显示最后一次失败**：若后续要求「每张卡各自的行内提示」，需扩 `CardField`（本票按最小改动落在列表级）。
4. **每次删除会两次通知 store**（摘除 + 重读），三面各渲染两次；未做合并（不影响正确性，未测）。
5. **待裁决**：重读失败的判据用 `store.getState().status`（不新增 store API），还是把 `reload()` 改成返回布尔（牵动 4 处替身与 public 契约）。
6. 未 commit、未勾 `tasks.md`。
