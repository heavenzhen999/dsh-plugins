---
STATUS: READY_FOR_REVIEW
TASK: 6.2 默认命名与 provider 只读约束
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-6.2.log
---

## 变更摘要

1. **默认命名落在 host**（`src/routes/instance-collection.ts` + 新增纯函数 `defaultLabelFor` 于 `src/routes/shared/instance-ops.ts`）。创建端点在追加点判定「缺名称 → 兜底」，client 侧零改动（`createInstance` 载荷仍是两键）。
2. **「原样保存」不加任何改写**：`draftFromBody` 的 `readString` 原样返回字符串，本票未加 trim；缺名称判定只在端点的追加点，且判据是 `label === ''`。
3. **provider 只读做成结构性保证**：新增导出组件 `ProviderNameSegment`（props 只有 `providerId` + `instanceId`，无 label、无 `on*`），卡面 provider 前缀段唯一渲染路径；`ConfigProviderCard` 的 props 契约不含任何 provider 变更键。
4. **弹窗加 `data-add-dialog-field` 标记**并把「不采集名称 / provider 只选不改」写进模块头；弹窗本身零新增控件（候选为空时的行为不变）。
5. 测试 1278 → **1295**（+17）：新文件 `tests/routes/shared/instance-label.spec.ts`（10）+ `instances.spec.ts`（2）+ `add-provider-dialog.spec.tsx`（3）+ `config-provider-card.spec.tsx`（2）。`tasks.md` 的 6.2 已勾选。

## 目录

- L16 四处设计判断（我的裁决）
- L25 测试用例清单
- L47 变异实验表
- L59 未做与待决事项

## 四处设计判断（我的裁决）

| # | 判断 | 结论与理由 |
|---|---|---|
| 1 | 默认命名放哪侧 | **host**。序号唯一性必须对着「落盘前的配置现值」求，端点是唯一串行点（`current` 与追加位置在同一次调用里）；client 拿 store 快照算名存在 TOCTOU（两标签页并发创建会产出同名，且 client 的 `instances` 在创建瞬间可能还没重读）。**接受代价**：client 不知道最终叫什么——它本就不需要，创建后 `reload()` 读回落库名，卡面由 store 投影驱动。client 侧不重复实现，`defaultLabelFor` 是唯一落点。`draftFromBody` 保持纯校验（不兜底），否则两处都会拼名。 |
| 2 | 重名序号格式 | `基名 2`、`基名 3`（**半角空格 + 十进制，自 2 起**），取第一个空闲序号（中间被删后空位回填，不是「最大 + 1」）。`design.md` 与 `design/cost-panel-sidebar/` 里查过，**无既有口径**——这是本票定的最简格式，已写进 `instance-ops.ts` 模块头与 `DEFAULT_LABEL_SEQ_START` 常量注释。为什么自 2：` 1` 读起来像「第 1 份」，而基名本身已是第一份。 |
| 3 | 「缺名称」定义 | **`label` 键缺省、或值为空串 `''`**。`'   '`（只含空白）**不算缺名称**，原样保存——若把空白也算缺名，实现就必然要 `trim()` 后才判空，与「不做裁剪」直接冲突。`null` 不可达（`readString` 对非字符串直接 `400 invalid-field`，不静默归一）。占用集合按**展示名**算：同 provider 下空名实例在卡面回退显示 provider 名，故它占的是基名本身（否则迁移实例全是空名，新建实例会拿到与那张卡展示名相同的默认名）。去重只作用于缺名称这一支：用户显式填的重名照存。 |
| 4 | provider 只读的结构性保证 | 三层，都不依赖「找不到某个 testId」：① **props 层**——`ProviderNameSegment` 只接 `providerId`/`instanceId`，改不了也接不上回调，`commitRename` 改写不到它（5.6 的 C6 仍绿）；② **契约层**——`ConfigProviderCardProps` 键集里没有 `/provider\|source/` 匹配项，新增入口会编译期与用例双红（P3）；③ **控件层**——弹窗内自由文本可编辑控件集合为空、可交互控件恰 4 个（两 trigger + 取消 + 确认），点遍后交回的 `sourceProviderId` 逐字等于用户选择（D5/D6）。 |

## 测试用例清单（每条一句话：断什么 / 为何非恒真）

| 用例 | 断什么 | 非恒真理由 |
|---|---|---|
| S1 `instance-label.spec` | 含首尾空格 / 制表符 / 全角空格 / 连字符的名称**逐字**进草稿 | `toBe` 逐字比对，末尾还有一条 `not.toBe(raw.trim())` 反证该断言对裁剪值不成立 |
| S2 同上 | `'   '` 原样保存，**不**兜底成 `DeepSeek` | 与缺名称分支的产出并列对照；把空白判成缺名的实现直接红 |
| S3 同上 | `label` 键缺省 → 草稿层是 `''`（纯函数不拼 provider 名） | 钉「兜底只有一处」，两处都兜底时序号唯一性无串行点 |
| S4 同上 | 显式重名照存，不去重改写 | 去重改写会让「两份都叫『备用』」被静默改名 |
| L1 同上 | 无同 provider 实例 → 基名 = 品牌名（`Open Code Go` 而非内部键 `opencode-go`） | 断两个 provider，取内部键的实现红 |
| L2 同上 | 第二张 = `基名 2`、第三张 = `基名 3`，且第二张前缀等于第一张名 | 用**可追溯关系**（`${base} 2` + `slice` 前缀）而非 `not.toBe`，随机名 / 固定别名都红 |
| L3 同上 | 占用 {基名, 基名 3} → 取 `基名 2`（空位回填） | 「最大序号 + 1」的实现会返回 4 |
| L4 同上 | 别家同名不占本家基名；本家基名被占时才追号 | 三档交叉对照，`恒返回基名` 的实现在第三档红 |
| L5 同上 | 空名实例占基名 → 新建得 `基名 2` | 只收 `label` 原值的实现会返回基名（与那张卡展示名撞名） |
| L6 同上 | 用户自起名不占基名；但自起名本身被占用时追号 | 两半互为反向自证，只判断「基名是否被占」的实现第二半红 |
| L1 `instances.spec` | **两轮真实创建链路**：第二次落库名逐字 = `第一次名 + " 2"`，两次落库数组逐项为 `['DeepSeek','DeepSeek 2']` | 走两轮端点 + 可变仓（第二轮读第一轮写的现值）；断言是字符串关系式，不是 `not.toBe` |
| L2 `instances.spec` | 含 `\t` / 首尾空格 / 全角括号的名称在端点落盘与响应体里**逐字**等于输入 | 同 provider 下已有一个 `DeepSeek`，去重改写或 trim 都会红 |
| D5 `add-provider-dialog.spec` | 弹窗内自由文本可编辑控件（`input`/`textarea`/`select`/`[contenteditable]`/`[role=textbox]`）集合为空；provider 字段里可交互控件恰 1 个且是 trigger；全弹窗恰 4 个（testId 集合 + action 集合分别逐项比对） | 断言的是集合穷举而非「某 testId 不存在」；M4 实测注入一个 `input` 后转红 |
| D6 同上 | 逐个点遍全部非动作可交互控件（每轮独立渲染），每点一次后 provider trigger 文本 ⊆ {选中那家, 占位}，随后交回的 `sourceProviderId` 逐字等于选择 | 按 DOM 快照遍历、不按白名单筛，偷偷多出来的入口会让循环多迭代一次；M5 实测改写 providerId 后转红 |
| D10 同上 | 反向自证：人为往弹窗塞一个 `input`，同一探测函数必须探到它 | 证明 D5 的「长度为 0」不是选择器写错导致的恒真 |
| P2 `config-provider-card.spec` | 三档 label（`''` / `团队` / `Open Code Go`）下 provider 前缀段逐字恒等于品牌名；段内 `childElementCount === 0`、非 contenteditable、非 `role=textbox`；卡内 provider 标记恰 1 个 | 三档并列，任何拼接/覆盖都红；M3 实测前缀拼进名字后转红 |
| P3 同上 | 卡 props 契约里无 `/provider|source/` 键；卡内按钮可访问名无 provider 语义 | 约束的是**入口本身不存在**（新增 `onProvider` 会红），比找 testId 强 |

## 变异实验表

| # | 文件:行 | 原 → 改 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `instance-ops.ts:169` | `DEFAULT_LABEL_SEQ_START = 2` → `= 1` | L2/L3/L4/L5/L6（纯函数）+ L1（端点两轮） | 6 |
| M2 | `instance-ops.ts:232` | `readString(...)` 直接返回 → 包一层 `.trim()` | S1、S2（纯函数）+ L2（端点原样落盘） | 3 |
| M3 | `config-provider-card.tsx:318` | `<ProviderNameSegment …/>` → 前缀段内拼 `${providerName} · ${displayName}` | C2、C6、P2 | 3 |
| M4 | `add-provider-dialog.tsx:137` | 第二级字段前插入绑 `providerId` 的 `<input type="text">` | D5、D10 | 2 |
| M5 | `add-provider-dialog.tsx:106` | `sourceProviderId: providerId` → `providers[0]?.providerId ?? providerId` | C2、D6 | 2 |

五条失败原因全部为 `AssertionError`（日志逐条留原文）；还原用 `cp /tmp/impl62-bak/...` 覆盖，`diff -q` 实测无输出；未用 `git checkout --`。

## 未做与待决事项

1. **未做**：不让弹窗采集名称（设计稿 `add-instance.html:92` 明写「名称、凭据、阈值都落在实例卡上改，不在这里问」），故「用户填写的名称原样保存」在创建面的路径是**不可达**的——该口径由行内改名（`patchFromBody`）承载，本票用纯函数 + 端点用例把它钉死，不为它造 UI 入口。
2. **未做**：并发创建的跨进程唯一性。端点内是串行的（读现值 → 算名 → 写），但两次请求若被宿主并行调度，「读—写」之间仍可能交错。当前写面是单进程 settings 编辑器、实例列表极短，未加锁；如控制器认为需覆盖，需要宿主侧 CAS 或写面重试，属跨票改动。
3. **待控制器裁决**：序号格式 `基名 2` 是我定的（`design.md` 无既有口径）。若希望改成 `基名（2）` 或 `基名 #2`，只需改 `defaultLabelFor` 里的一处模板串 + L2/L3/L1 三处断言。
4. **待裁决**：`'   '`（只含空白）按「用户给了名字」原样保存，卡面上会显示为一片空白。这是「不裁剪」的直接后果；若希望这种输入在卡面上仍能看见，需要另立票（例如展示层兜底），本票不动。
