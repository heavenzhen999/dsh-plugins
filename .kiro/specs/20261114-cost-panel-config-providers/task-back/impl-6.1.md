---
STATUS: READY_FOR_REVIEW
TASK: 6.1 两级选择弹窗
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-6.1.log
---

## 变更摘要

1. **弹窗补齐两级选择本体**（`add-provider-dialog.tsx` + `.module.css`）：两级都用共享 `Select`（本包「零原生下拉框」的既有纪律），第一级 = `providers`（`/state` 的 `providerCandidates`，不按本插件能否读取过滤），第二级 = `kinds`，恒从「未选」起步、选 provider 不触碰 kind、也不按 provider 收窄候选。确认钮恒渲染、`disabled={!ready}`，`confirm()` 内部再判一次「两项齐备」才交回 `{sourceProviderId, kind}`（只有这两键，不含 label / credentialRef / thresholds）。
2. **缺项在弹窗内点名到具体哪一级**：provider 空 → `instanceNoProviders`；额度类型空 → 新增键 `instanceNoKinds`（zh/en 双补）；两者皆空两条都出现，且文案互不相同。
3. **确认链路接在设置卡**（`cost-panel-settings-card.tsx`）：`api.createInstance` → `store.reload()` → `setAddOpen(false)`，顺序刻意是「先落盘、再重读、最后关窗」，因此弹窗消失时列表末尾已经是新卡；失败不关窗、不重读，保留两项选择供重试。
4. **store 补两处数据面**（`behaviors/store.ts`）：`CostPanelState.providerCandidates`（第一级候选的唯一来源，与损坏态判定同一份快照）与 `reload()`（重读 `/state` 并整体落快照；`refreshNow()` 只换 `balances`，不能反映实例增删）。`reload()` 复用轮询同一条读路径，永不 reject。
5. i18n 只新增 1 键 `instanceNoKinds`（zh「没有可选的额度类型」/ en「No quota types available」），其余文案全部复用 4.2 已落地的键，组件零字面量。
6. 测试 **16 条**新增（包内用例数 1260 → 1276）：`add-provider-dialog.spec.tsx`（C1–C8，8 条）+ `settings.spec.tsx` 的 D1–D4（4 条）+ `store.spec.ts` 的 4 条。

## 关键实现决策

| # | 决策 | 理由 |
|---|---|---|
| 1 | 弹窗不持有 `api`，只交回两项选择 | design.md:165 的 props 契约没有 `api`；写面与关窗归调用方，弹窗因此可纯渲染测试 |
| 2 | 关窗放在 `reload()` **之后** | 「成功后关闭弹窗并刷新状态」的可观察结果是「弹窗消失时新卡已在列表末尾」；先关窗会留一帧旧列表 |
| 3 | 失败不关窗 | 关窗会丢掉用户已选两项；失败提示面归后续票（与删除同口径，本票不另造第二套提示） |
| 4 | `reload()` 走 `GET /state` 而非 `POST /refresh` | `RefreshResponse` 只带 `balances`，实例增删不在其中；重读 `/state` 是唯一能同时刷新实例与候选的读路径 |
| 5 | 两级都用共享 `Select`，不用原生 `<select>` | 本包模块头写明「零原生下拉框」；代价是与设计稿的 `radius-sm` 方框有已知外貌偏离，已写进组件与 CSS 头注 |
| 6 | 第一级候选缺失（旧 host）折成 `[]` 而非过滤 | 与 `normalizeStateView` 既有口径一致：不下发 ≠ 有候选，故弹窗会点名「尚未配置 provider」 |

## 测试用例清单（每条一句话说明它断什么、为什么非恒真）

| 用例 | 断什么 | 非恒真理由 |
|---|---|---|
| C1 三项未齐三档 | 每一档同时断 `disabled === true` **且**点击后 `onConfirm` 调用数 0 | 只断其中一条时删掉另一条实现仍全绿；两条并列后 M1（`disabled={false}`）与 M2（推断）都能打红 |
| C2 齐备后交回 | `disabled === false`；点击后调用恰 1 次且 `mock.calls[0]` 深等于 `{sourceProviderId, kind}` | 深比较对「多带一个键」敏感：M5 只加 `label: ''` 即红 |
| C3 不预填不推断 | 选 provider 前 / 后 / 换一家后，第二级 trigger 文案**恒等于占位文案**、确认恒关态；末尾用「真选了之后文案会变」反向自证探测手段有效 | 末尾 ⑤ 保证前面的「等于占位」不是探测手段失灵导致的恒真；M2 在此红 |
| C4 两级候选不裁剪 | 第一级选项逐项等于 `providers` 的 label（含读不到额度的 `open-design`）；选完 provider 后第二级选项数仍等于 `kinds.length` 且列表与选前逐项相同 | `toEqual` 对「少一项」与「顺序/内容被换」都敏感；M6 在此红 |
| C5 三档缺项点名 | 三档分别断「本档说明块文案逐字等于对应词典键」+「另一档说明块不存在」+「两文案互不相同」 | 只断「出现一段说明」无法区分两级写反；M3（把 kinds 说明写成 providers 文案）仅此用例红 |
| C6 缺项 + 已选一项 | provider 空时第一级选项数为 0；选了额度类型后确认仍关态且点击不交回 | 「空候选」用 `queryAllByRole` 实测为 0 项（不是看说明块），与关态独立 |
| C7 取消 | 点取消后 `onCancel` 恰 1 次、`onConfirm` 0 次（已选两项也不创建） | 只断 `onCancel` 会被「顺手也发创建」的实现漏过 |
| C8 文案来源 | 哨兵 `t` 渲染，断言标题 / 两级标签 / 说明行 / 两钮 / 两处占位都是 `⟦key⟧` | 硬编码中文拿不到哨兵，必然红 |
| D1 未选额度类型的关态（链路） | 设置卡里选完 provider 后确认 `disabled`，点击后 `createInstance` 调用 0 次且弹窗仍在 | 断到「不假装成功关窗」，M1 在此红 |
| D2 成功链路顺序 | 点击后同步点上弹窗仍在 → `create`→`reload` 事件序 → 重读未完成时弹窗仍在 → 放行后关窗 → 列表序列 `['inst-a','inst-new','<add>']`；载荷 `key` 集合恰两项 | 重读用 gate 挂起，「先关窗再重读」在这一帧必红（M4）；`Object.keys` 排序比对让多带键必红（M5）；去掉重读则事件序停在 `['create']`（M7） |
| D3 失败不重读 + 重试成功 | 首次失败：弹窗在、确认仍开态、两项选择原样保留、`reloads === 0`；同弹窗内重试成功：`reloads === 1` 且随后关窗、新卡入列表末尾 | 末尾的重试把 `reloads` 证明成「会动的计数器」，否则 `toBe(0)` 可能恒真；M7 在此红 |
| D4 链路里的缺项点名 | store 无候选时弹窗内 providers 说明块逐字等于词典键，kinds 说明块不存在，确认关态 | 与 C5 分别落在「组件直渲染」与「经设置卡挂载」两条路径上，M1 在此红 |
| S1–S4（store） | 候选逐项落快照且冻结 / 缺键归一为 `[]` / `reload()` 整体换快照（实例与候选同时换）/ `reload()` 失败只落 `lastError` 且不清空既有列表 | 「整体换」用「实例与候选同时变」证明，只搬 balances 或只搬实例都会漏（M8 在此红） |

## 变异实验（8 条，全部语法有效、全部 AssertionError，无 PARSE_ERROR）

| # | 变异点（文件:行） | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `add-provider-dialog.tsx:155` | `disabled={!ready}` → `disabled={false}` | C1 / C3 / C5 / C6 / D1 / D4 | 6 |
| M2 | `add-provider-dialog.tsx:114` | provider `onChange` 里追加 `setKind(...)` 按 provider 预填 | C1 / C3 / D1 | 3 |
| M3 | `add-provider-dialog.tsx:138` | kinds 说明块文案 `instanceNoKinds` → `instanceNoProviders`（两级写反） | C5 | 1 |
| M4 | `cost-panel-settings-card.tsx:263` | `await reload()` 与 `setAddOpen(false)` 互换（先关窗） | D2 | 1 |
| M5 | `cost-panel-settings-card.tsx:261` | `createInstance({...两键})` → 追加 `label: ''` | D2 | 1 |
| M6 | `add-provider-dialog.tsx:112` | 第一级 options 前加 `.filter(c => c.providerId !== 'open-design')` | C2 / C3 / C4 / D2 | 4 |
| M7 | `cost-panel-settings-card.tsx:263` | 删掉 `await reload()`（创建成功直接关窗） | D2 / D3 | 2 |
| M8 | `store.ts:203` | `providerCandidates: view.providerCandidates` → `state.providerCandidates` | store S1 / S3 | 2 |

失败原因逐条核对：8 条全部落到 `AssertionError`（M1/M2 是 `expected false to be true`，M3 是两级文案不等，M4 是 `expected null not to be null`，M5 是载荷深比较不等，M6 是选项列表不等，M7 是事件序不等，M8 是候选列表不等），日志在 `impl-6.1.log` 的 `[7]` 段。

## 未做 / 待决

1. **已知限制照旧**：实例写操作触发插件重挂这条真实宿主路径未修（约束 6 明确不修）。`reload()` 是 client 侧读路径，重挂后 store 是否被重建仍取决于宿主——本票不验证也不承诺。
2. **失败提示面未做**：创建失败时弹窗保持原样、静默可重试，没有错误文案。与删除同口径（5.x 也未做），提示归 6.3 / 10.x。
3. **与设计稿的两处外貌偏离**（已写进组件与 CSS 头注）：① 下拉用共享 `Select` 胶囊外貌，不是设计稿 `add-instance.html:27-38` 的 `radius-sm` 方框；② 字段标签做成可见文本 + `Select` 的 `aria-label`，设计稿是 `<label for>` 绑一个自绘 trigger。这两处都是「共享控件基础外貌单点定义」这条既有纪律的必然结果，需要控制器裁决是否接受；若要严格贴稿，得先改 `dsh-plugin-shared` 的 `Select` 外貌。
4. **新增 i18n 键 `instanceNoKinds`**（不在 design.md:266 的文案清单里）：清单只有 `instanceNoProviders` 一条，无法点名「额度类型为空」这一档。按「不得自编文案」的口径，这一键是我为需求 1.4 的三档点名新增的最小键；若控制器认为应复用现有键或另加设计台文案，需裁决。
5. **弹窗不接 `disabled`**：设置卡的不可编辑态（`writable: false`）目前只锁新增入口，未下传给弹窗里的确认钮。5.5 的评审 FYI 提过这点，6.1 任务文本未要求，故未做。
