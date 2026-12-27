---
STATUS: READY_FOR_REVIEW
TASK: validate-remediation
RC: 0
---

## 变更摘要

1. `requirements.md` 2.7 改写为「凭据只读展示」口径（逐字见 EVIDENCE-1），原条文降为括注追溯刻度；2.2 收窄为阈值口径，原「凭据或阈值」降为括注。
2. `design.md` 62 行补三层供给（known / selectable / providerUnavailable 两档原因）；151 行 4.1–4.6 落点改为 host 派生 `instances[].broken`；174 行 Intent 改三层；228 行卡 props 改为源码实况；229 行弹窗 props 补 `unavailable`。
3. `design.md` 90 行 New Files 补「不可选条目只读说明行」；116 行删除已不存在的 `hover-group.tsx` 条目；236 行改准详情唯一入口。
4. `docs/limits/cost-panel.md` 59 行改为「prop 已移除 + host 派生 + client 只读」，并补正 `getActive` 真实落点（`src/index.ts:372,442`，原写 `src/client/index.ts:366/436`）；61 行改为 host 单点求值 + 行号更正（`harness-providers.ts:278` / `instance-kind.ts:44`）。
5. `docs/limits/cost-panel.md` 新增第 63 行条目「候选面与说明行的三条边界」（面板外通道只进说明行、凭据不可解析只影响可选性、说明行数据源是全量通道且由 host 定序）。
6. `tasks.md` 14.3 补 `_Boundary`（依 `git show --stat 7ddb03e` 实际改动面）。
7. `pnpm check:all` RC=0，9 项全过。

## Status Report

- STATUS: READY_FOR_REVIEW
- FILES_CHANGED: `.kiro/specs/20261114-cost-panel-config-providers/{requirements,design,tasks}.md`、`docs/limits/cost-panel.md`（外加本回执）
- REQUIREMENTS_TOUCHED: 2.2, 2.7
- DESIGN_SECTIONS: 62, 90, 116（删除）, 151, 174, 228, 229, 236
- LIMITS_SECTIONS: 59, 61, 63（新增条目）
- TESTS_RUN: `pnpm check:all` → RC=0；ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build
- CONCERNS: ①需求 2 的**目标句**仍留「独立保存凭据与阈值」字样（目标句不承担判定力，任务未点名，未动）；②`design.md` 149 行的「候选面两层 + `providerUnavailable`」保留原样——其「两层」指 known / selectable 分离、不可选表为独立第三字段，与 174 行的三层供给不构成新旧并列；③limits 62 行的版本刻度写 v0.8.1，新条目按 32 行既有变体改用任务号 + 日期（本批未做版本 bump，`package.json` 仍 0.8.0）。
- BLOCKER: 无
- EVIDENCE: 见下

## 证据明细

### 1. 需求 2.7 新条文（逐字，requirements.md:41）

> 7. 成本面板应当以只读形式展示该实例的凭据是否已配置：凭据弹层内不出现任何可编辑控件（输入框、文本域、下拉、可编辑区域四类一律为零），值位是只读状态展示（「已配置」或「未配置凭据」）；说明行点明凭据在 DSH 模型配置的 Provider 部分设置、本面板只读；弹层内唯一的按钮是「关闭」，不存在保存按钮、也不保留永远禁用的保存按钮；打开与关闭弹层均不发出任何写请求，关闭后该实例仍维持原凭据状态（原口径为「当用户编辑凭据时，成本面板应当要求显式确认后才保存，不得随输入实时写入」，依据登记在 `docs/limits/cost-panel.md` 的「凭据只读」条，2026-11-16 裁决）。

需求 2.2 新条文（requirements.md:36）：

> 2. 当用户编辑某张实例卡的阈值时，成本面板应当只改动该实例，不改变同一 provider 下其他实例的配置（原口径为「凭据或阈值」；凭据写面自 v0.7.0 关闭、2026-11-16 裁决为只读，登记在 `docs/limits/cost-panel.md` 的「凭据只读」条，故凭据侧不承担编辑面）。

### 2. 新条文确有测试位（`validate-batch2-coverage.md` 的 2.7 缺口已消解，不报 BLOCKED）

新条文的五个分句逐条落到**既有**用例（`tests/client/components/settings/credential-dialog.spec.tsx`）：

| 条文分句 | 承载用例 |
| --- | --- |
| 不出现任何可编辑控件（四类为零） | N1（spec:144） |
| 值位是只读状态展示 | N2（spec:166）、N3（spec:177） |
| 说明行点明 DSH 侧设置、本面板只读 | N4（spec:186）、N8（spec:227） |
| 唯一按钮「关闭」，无保存 / 无永远禁用保存钮 | N5（spec:207） |
| 打开 / 关闭零写、关闭后状态不变 | F1（spec:389）、F2（spec:415）；E1–E3（spec:296/308/318）覆盖未配置强调色 |

2.2 的阈值侧亦已被直接断言：`settings.spec.tsx:666`（W3 只写 `thresholds`）、`:707`（W5 改 inst-a 后 inst-b 不变、载荷 id 唯一）、`:819`（W11 另一实例卡面逐字节不变）、`tests/routes/instances.spec.ts:524`（PATCH 只改目标）、`config-provider-card.spec.tsx:429`（C11）。

### 3. 源码核对结果（回写不凭评审描述反推）

- `src/client/components/settings/add-provider-dialog.tsx:59-75`：`AddProviderDialogProps = { providers?, kinds?, unavailable?, t, onConfirm?, onCancel }`；`unavailable` 的注释写明是 `providerUnavailable` 原样、说明行唯一数据源、缺席按空数组。
- `src/client/components/settings/config-provider-card.tsx:197-214`：`ConfigProviderCardProps = { instance, thresholds, t, disabled, statusOf, onThreshold, onRename, onDelete, onCredential? }`——**无** `broken`、**无** `onEdit`、**无** `providerCandidates`。
- `src/client/behaviors/instance-kind.ts:44-46`：`isInstanceBroken` 仅 `return instance.broken === true`。
- `src/behaviors/harness-providers.ts:278-282`：`isInstanceDiscovered` 查 `active.activePanels`；`:246-256` 的 `HarnessActiveProviders = { activeRoutes, activePanels }`。
- `src/routes/state.ts:376-377`：一次 `buildProviderCandidates` + `buildProviderUnavailable`（互补、共用 `active`）；`:392-395` 三键同帧下发；损坏态在 `:384-390` 由 `!isInstanceDiscovered(...)` 派生。
- `src/shared/protocol.ts:328-343`：`ProviderUnavailableView = { providerId: string, label, reason: 'unsupported' | 'no-credentials' }`；`:361-367` `providerUnavailable?` 为可选键。
- `src/client/components/panels/` 实际文件：无 `hover-group.tsx`；详情唯一入口是 `sidebar-strip-panel.tsx:6`（注释）与 `:156`（`<InstanceDialog`）——故 236 行原描述已失真，改准。

### 4. 237 行为何需回写（任务第 2 项末条）

原 237 行写「`hover-group.tsx`：浮层改为打开 `instance-dialog`」，但该文件在 `src/client/components/panels/` 下**已不存在**（随 8.2 删除旧单卡一并移除，`docs/limits/cost-panel.md:57` 同口径登记）；失真成因不是 14.3 / 15.1，而是 8.2 的删除，`File Structure Plan` 里对应的 116 行同样失真。处理：236 行改准为「唯一入口 = sidebar-strip-panel 点条打开 instance-dialog」，116 行整条删除，旧口径以括注留痕。

### 5. 14.3 的 `_Boundary` 依据

`git show --stat --oneline 7ddb03e` 实际改动：`behaviors/harness-providers.ts`、`client/behaviors/{api,store,instance-kind}.ts`、`client/panels/{instance-dialog,sidebar-strip-panel}.tsx`、`client/settings/{config-provider-card,cost-panel-settings-card}.tsx`、`src/index.ts`、`routes/{state,refresh}.ts`、`shared/protocol.ts` 及对应 tests。据此补为：

> `_Boundary: behaviors/harness-providers, routes/state, routes/refresh, shared/protocol, client/behaviors, client/settings (config-provider-card / cost-panel-settings-card), client/panels/instance-dialog, index 装配面_`

### 6. 门禁

`pnpm check:all`（worktree 根，输出落 `/tmp/fixdocs-check.log`）：RC=0，`check:all 通过（9 项）`。未跑 `git add`、未创建提交，`packages/**` 零改动（本次仅改 4 份 Markdown）。

## 二次整改（DESIGN=WARNING 复判后，2026-11-18）

依据 `task-back/validate-batch2-design.md` 的 §0.1 / §0.2 / §1.3 / §3 逐项收敛。`packages/**` 仍未改动——R1（`protocol.ts:354-359`）与 R2（`balance-scheduler.ts:138-140`）的源码注释残留按指令不动。

| 项 | 处理 |
| --- | --- |
| **D5 残** | `design.md:154`（Traceability 6.1–6.4）改为「`instance-dialog.tsx`；入口在 `sidebar-strip-panel.tsx` 点条打开（`hover-group.tsx` 已随 8.2 移除）」。全文件 `hover-group` 只剩 `:154`（准确描述）与 `:237`（历史留痕）两处。 |
| **D6** | Modified Files 补登 3 项：`src/routes/refresh.ts`、`src/shared/types.ts`、`src/client/behaviors/instance-kind.ts`；同时把 `api.ts`+`store.ts`、`docs/limits`+`README` 各并一行，净 **+1 行**——正好抵消第一轮删掉原 116 行造成的 −1。 |
| **W-3** | 损坏态流程第 1 条补 `/refresh` 回包经同一 `buildInstanceViews` 下发派生后的 `instances[]`（同行内补，不加行）；顺带修正两节重复编号（`4./4.` → `5./6.`、`2./2.` → `3./4./5.`）。 |
| **N1** | `design.md` 行数回到 **374**（原始行数），`:128` 重新落在「说明行两档原因」条目，源码 `i18n/index.ts:114` / `add-provider-dialog.tsx:90` 的 `design.md:128` 锚点恢复命中（未改任何源码）。 |
| **N2** | `limits:59` 末段改为：生产接线已由 `tests/behaviors/discovery-convergence.spec.ts:166-210`（R1/R2，真实 `apply()` + `vi.mock` 计数替身）钉住 `src/index.ts:372,442`。 |
| **N3** | `limits:62` 的「三个命名空间」改为四类探测面（三个命名空间 + `HARNESS_DIRECT_CHANNEL_PROBES`，出处 `behaviors/harness-providers.ts:73-75` / `:514-516`）。 |
| **N4** | `tasks.md:301` 的 `_Boundary` 补 `client/panels/sidebar-strip-panel`（`7ddb03e` 在该文件删掉候选表传递）。 |
| **N5** | `limits:63` 改回主格式「（v0.8.1 起，据实登记）」，补出处（`src/routes/state.ts:89-136`、`:112-136`），② 去重为「归上一节损坏条目」。 |
| **R5** | `remap-batch2.md:19` 的「凭据维度无实现面」改为「14.1 已补齐（候选 = 存在集合 ∩ 凭据可解析，凭据变化后下一次 `/state` 跟随）」，状态「需补实现」→「已实现（14.1 落地）」。 |
| **R6** | `tasks.md` 的 12 / 14 / 15 / 16 四个 umbrella 置 `[x]`；17 与 17.1–17.3 保持未勾（收尾票未开始）。 |

### 验证

- `design.md` = 374 行；`rg` 实测 `:128` = 「3. 弹窗按 `/state` 的 `providerUnavailable` 列一条只读说明行…」、`:154` = 6.1–6.4 行、`:175` = Intent 三层、`:237` = 详情唯一入口。
- `tasks.md` 未勾选项仅剩 `17` / `17.1` / `17.2` / `17.3`。
- `pnpm check:all` RC=0，9 项全过（输出落 `/tmp/fixdocs-check2.log`）。

### CONCERNS

`design.md:165` 被源码注释引作「props 契约」、`:245-248` 被 `config-provider-card.tsx:5` 引作「各屏要点 · 实例设置」，但两处实际内容分别是「写面约束」与「Data Models」段——这两处偏差在**本轮整改前即存在**（第一轮只让整体漂 −1，本轮把行号复位回原始坐标），修它们必须改 `packages/**` 的源码注释，与硬约束冲突，故只登记不动。

### BLOCKER

无（R1/R2 属源码注释，按指令不动，不阻塞文档侧收敛）。
