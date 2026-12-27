# 批二特性级校验 · 设计对齐 + 边界审计 + 残留扫描 + 跨任务契约（含 f6a619e 整改复核）

- feature：`20261114-cost-panel-config-providers`；范围 `12.1 / 12.2 / 13 / 14.1 / 14.2 / 14.3 / 15.1 / 15.2 / 16.1 / 16.2`
- 基线 `118cb10` → `HEAD` = `f6a619e`；只读校验，唯一写入 = 本文件
- 实测：`npx vitest run tests/behaviors/discovery-convergence.spec.ts tests/routes/state-followup-integration.spec.ts tests/routes/state-provider-unavailable.spec.ts tests/routes/state-instance-broken.spec.ts --maxWorkers=1` → `RC=0`（4 文件 / 19 用例）
- **结论：DESIGN = WARNING ｜ BOUNDARY = PASS ｜ RESIDUE：TBD=0 Secrets=0 Debug=0｜契约 = PASS**

---

## 0. 整改复核（`f6a619e`，逐项照源码核，不照改动说明）

`git show --name-only f6a619e` 只碰 5 个文档：`design.md`、`requirements.md`、`tasks.md`、`docs/limits/cost-panel.md`、`task-back/fix-docs.md`——**未碰 `packages/**`**，故 §3 计数与 §4 结论沿用（已复扫确认）。

| # | 整改项 | 核验依据（源码/原文） | 判定 |
| --- | --- | --- | --- |
| R-1 | `design.md:62` 三层回写 | 三层与 `state.ts:75-86`（selectable）、`:112-136`（unavailable，源 `activeRoutes`）、`:382-389`（broken 走 `isInstanceDiscovered`）逐一对应 | **准** |
| R-2 | `design.md:90` New Files 职责补说明行 | 与 `add-provider-dialog.tsx:172-189` 的渲染一致 | **准** |
| R-3 | `design.md:116` 删 `hover-group.tsx` 行 | 该文件已于 `70d3633` 删除 | **准** |
| R-4 | `design.md:151` 4.1–4.6 落点改为 host 派生 | 「host 用 known 派生 → client `isInstanceBroken` 只读」与 `instance-kind.ts:44-46`、`state.ts:387` 一致 | **准** |
| R-5 | `design.md:174` Intent 三层 | 与 `harness-providers.ts:12-14`（只产 known）+ `state.ts:83-86` 派生链其实仍差一层语义，见 §1 D3 | **准（措辞彻底性存疑）** |
| R-6 | `design.md:228` `config-provider-card` props | 照源码 `config-provider-card.tsx:197-214`：`instance, thresholds, t, disabled, statusOf, onThreshold, onRename, onDelete, onCredential?` —— **逐字逐序一致** | **准** |
| R-7 | `design.md:229` `add-provider-dialog` props | 照源码 `add-provider-dialog.tsx:59-76`：`providers?`、`kinds?`、`unavailable?`、`t`（必填）、`onConfirm?`、`onCancel`（必填）。设计与 `t`/`onConfirm?`/`onCancel` 必选性一致，但 **`providers` / `kinds` 未标 `?`**（源码均为可选） | **基本准（可选性漏标）** |
| R-8 | `design.md:236` hover-group 说明句 | 表述与 `docs/limits/cost-panel.md:57` 既有留痕一致 | **准** |
| R-9 | `limits:59` 改写（保留 5.4 空转 / 10.2 补接线留痕） | 历史留痕 **完整保留** ✓；`src/index.ts:372,442` 行号核对正确 ✓ | **留痕准，但结尾结论过期**（见 N2） |
| R-10 | `limits:61` client 判据改只读 host | `harness-providers.ts:278`（`isInstanceDiscovered`）、`instance-kind.ts:44` 行号均实测正确 | **准** |
| R-11 | `limits:63` 新增候选面/说明行三条边界 | ①全量通道（`state.ts:120-134`）②凭据不判损坏（`state.ts:387` + 4.6）③顺序由 host 定死（`state.ts:110`）| **内容准；格式有偏离**（见 N5） |
| R-12 | `tasks.md:301` 14.3 补 `_Boundary` | 与 `git show --stat 7ddb03e` 12 个 src 文件比对：覆盖 11 个，**漏 `client/panels/sidebar-strip-panel.tsx`** | **基本准（漏 1 项）** |

### 0.1 复核新发现的回归 / 未闭环（5 项）

| # | 事实 | 影响 |
| --- | --- | --- |
| **N1** | 回写删掉 `design.md` 原 113 行（`hover-group`），其后行号整体 −1；说明行条目由 `:128` 移到 `:127`，但 3 处源码注释仍引 `design.md:128`：`src/client/i18n/index.ts:114`、`src/client/components/settings/add-provider-dialog.tsx:90`（现均指向「用户选 provider…额度类型」那条） | 本批整改**引入**的行号漂移；文档锚点静默失效 |
| **N2** | `limits:59` 结尾仍写组合根 `getActive` 接线「**没有测试钉住**——全包测试都自行注入发现结果…未成用例」 | 与事实相反：`tests/behaviors/discovery-convergence.spec.ts:166-210`（R1/R2）用真实 `apply()` + `vi.mock` 计数替身正是钉住 `index.ts:372/442` 的生产接线。原 W-1 第三点未闭环 |
| **N3** | `limits:62` 仍写「`agent-default-model` / `subagent-model-selection-settings` / `llm-pi-ai` **三个命名空间**」 | 13 起为四探测面（+`HARNESS_DIRECT_CHANNEL_PROBES`，`harness-providers.ts:73-75`/`:514-516`），新增 63 条未覆盖此项。原 W-1 第一点未闭环 |
| **N4** | `tasks.md:301` `_Boundary` 漏 `client/panels/sidebar-strip-panel.tsx`（`7ddb03e` 在该文件删掉 `providerCandidates` 传递） | 登记面与实改面不全一致（不影响实现正确性） |
| **N5** | `limits:63` 缺「出处：`文件:行`」与版本标记（同文件主格式为「**标题（vX.Y.Z 起，据实登记）**」，本条用「任务 14.1 / 14.3 / 15.1；2026-11-18 登记」且用 ①②③ 编号）；其 ② 与 `:61` 的「不拿候选表推算、不看凭据面」结论重复陈述 | 格式一致性与去重口径偏离 |

### 0.2 未整改项（原报告遗留，本轮仍未闭环）

- **D5 残**：`design.md:153` 的 Requirements Traceability 仍写「6.1–6.4 详情弹窗 | `instance-dialog.tsx`、`hover-group.tsx` 让位」——同一失效文件只剩这一处未清（`:116`/`:236` 已修）。
- **D6 未修**：`design.md` Modified Files 表仍缺本批实改的 3 项——`src/client/behaviors/instance-kind.ts`、`src/shared/types.ts`、`src/routes/refresh.ts`（`rg` 在该文件零命中）。
- **W-3 未修**：`/refresh` 也派生 `broken`（`refresh.ts:48-53`），`design.md`（损坏态流程在 `:134`）仍未记载；仅 `limits:59/61` 侧写了「随 `/state` 与 `/refresh` 下发」。
- **R1/R2 未修**：`src/shared/protocol.ts:354-359` 仍称 `providerCandidates`「与损坏态判定读的是同一份快照」；`src/behaviors/balance-scheduler.ts:138-140` 仍称「判据与 `/state` 的 `providerCandidates` 是同一份发现结果」。
- **R5 未修**：`task-back/remap-batch2.md:19`「凭据维度无实现面（凭据不参与候选）」与 14.1 相反。
- **R6 未修**：`tasks.md:257` / `:281` / `:304` / `:320` 四个 umbrella 仍 `- [ ]`，同批子票全 `[x]`。

---

## 1. 设计端到端对齐

**结论：WARNING**（主体已对齐；4 处未清 + 1 处整改引入的行号回归）

### 1.1 File Structure Plan vs `packages/dsh-cost-panel/src/**`

| 判定 | 事实 |
| --- | --- |
| Directory Structure（`:81-83`）不新增目录 | 成立 |
| New Files（`:87-97`）9 项 | 全部存在；`:90` 职责已补「+ 不可选条目只读说明行」 |
| Modified Files（`:101-119`） | 仍缺 3 项（D6）；`hover-group.tsx` 行已删（`:116` ✓） |

### 1.2 集成模式

| 设计 | 实现 | 判定 |
| --- | --- | --- |
| `:215` 装配层把 `refreshActive()` 注入为使用方 `getActive` | `index.ts:372`（scheduler）/`:442`（routes）`getActive: () => probe.refreshActive()`；`index.ts:212` 单一构造 | 符合 |
| `:188` 每请求现取、无跨请求缓存 | `discovery-convergence.spec.ts:187-210` R2 | 符合 |
| `:218` `providerUnavailable` = 全量通道 \ selectable | `state.ts:112-136`；`:91-98` 注释写明「不以 activePanels 为源」 | 符合 |
| `:222` 三者共用同一次发现 | `state.ts:356` 单次 `getActive()`，`:376`/`:377`/`:387` 共用 | 符合 |
| `:203` `providerId: string` | `protocol.ts:335-340`、`state.ts:122`/`:128` | 符合 |

隐患（未整改）：`:215` 末句「`getActive()` 不是纯读缓存」——`harness-providers.ts:581-583` 的 `probe.getActive()` 恰是纯缓存读取器，生产零调用；后续派生态若直接调用会静默拿陈旧快照，无用例会转红。

### 1.3 架构漂移状态

| # | 位置 | 状态 |
| --- | --- | --- |
| D1 | `design.md:62` client 求交派生 broken | **已修**（三层表述，与源码一致） |
| D2 | `design.md:151` 4.1–4.6「与候选表同一快照」 | **已修** |
| D3 | `design.md:174` Intent 两层 | **已改为三层**；但 `:179`「**两个集合**，用途不同，不得互替」段未动，与三层表述并存（差集非集合对，可自洽，记张力·低） |
| D4 | `design.md:228-229` 组件 props | **已修**（card 逐字一致；dialog 漏标 `providers?`/`kinds?`） |
| D5 | `design.md:116/153/236` hover-group | **部分**（`:116`/`:236` ✓，`:153` 残留） |
| D6 | Modified Files 缺 3 项 | **未修** |
| N1 | 源码 3 处 `design.md:128` 锚点偏 1 行 | **本批新引入** |

### 1.4 依赖方向

`shared/behaviors` 不引 `client|routes`；`routes` 不引 `client`；`client` 不引 host `behaviors`；`panels` 不引 `settings` 组件；本批未新增任何面 `index.ts`。符合 `design.md:83` 五面与 `R-1-CM-NAME-5`。**PASS**

---

## 2. 边界审计

**结论：PASS**（无跨界实现、无上游绕法、无未声明隐藏依赖；登记类遗留见下）

- **This Spec Owns 履约**：`docs/limits/cost-panel.md` 本批已更新（59/61 改写 + 63 新增）✓；但 `:62` 三命名空间与 `:59` 「无测试钉住」两处结论仍过期（N2/N3）——属内容未闭环，非所有权缺失。
- **跨任务溢漏**（实现面）：`7ddb03e`（14.3）横跨守卫三面 12 文件已在 `tasks.md:301` 补 `_Boundary`，唯一漏项 = `client/panels/sidebar-strip-panel.tsx`（N4）。14.2 改 `shared/types.ts`、15.1 改 `cost-panel-settings-card.tsx` 仍无票面认领（原 B1/B3，低）。
- **上游绕法**：`state.ts:112-136` 的 label 回落 / 去重 / 排序属 host 固化展示口径，`design.md:218` 已授权，不越界（共享所有权 INFO）。
- **隐藏依赖**：`buildProviderUnavailable` 依赖 `PROVIDER_LABELS` 完备性（`state.ts:79-81` 已注）；「`deps.getActive()` 即触发发现」现由 `state.ts:356` 与 `refresh.ts:51` 两点共享，`route-face.ts:53-60` 已文档化。
- **Revalidation Triggers**：T2（发现来源变化）**已触发**——实现面已重核并落地（14.3 + B1–B4 + 16.2 I2，实测绿）；文档面 `limits:62` 未跟（N3）。T1/T3/T4 未触发。
- **相邻 spec**：`20261113-cost-panel-usage-channels` 对发现面零引用，无需重核；`20261114-cost-panel-quota-router` 计划扩 `models`、本批保持 `activePanels` 形状不变，无冲突（其 plan 仍按旧「恒三家」语义描述 `activePanels`，开工时需重读）。

---

## 3. 残留扫描

**结论：PASS（TBD=0 Secrets=0 Debug=0）**（`f6a619e` 未碰 `src`/`tests`，本轮复扫结果与首轮一致）

- TBD/TODO/FIXME/HACK/XXX：`src` + `tests` 0 命中；本批新增行 0 命中。
- 密钥：`password|api_key|apikey|secret|token` 5 处命中，均为「读配置行变量」（`balance-scheduler.ts:330`、`credentials.ts:297`、`shared/config.ts:232`、`balance/registry.ts:142-143`），**0 硬编码**；新增的 `apiKey` 判定（`harness-providers.ts:81`/`:465-472`）只判存在不出值，符合 `design.md:365`。
- 调试：（`console.*` / `.only(` / `.skip(` / `debugger`）0 命中。

文档残留（不计入上列计数，供收尾票清理）：`protocol.ts:354-359`（R1）、`balance-scheduler.ts:138-140`（R2）、`limits:59`/`:62`（N2/N3）、`design.md:153`/`:101-119`（D5残/D6）、`remap-batch2.md:19`（R5）、`tasks.md:257/281/304/320`（R6）、`i18n/index.ts:114`+`add-provider-dialog.tsx:90` 的 `design.md:128` 锚点（N1）。

---

## 4. 跨任务集成契约

**结论：PASS**（本轮无契约改动，结论沿用并经复扫确认）

- **`ProviderUnavailableView` 逐字一致**：类型 `protocol.ts:328-343`（`providerId: string` / `label: string` / `reason: 'unsupported'|'no-credentials'`）→ host 产出 `state.ts:112-136` → 必填收口 `shared/types.ts:228-237` → 归一 `api.ts:321-336`/`:416-418` → 投影 `store.ts:80/136/167/243` → 消费 `add-provider-dialog.tsx:68/96-100/172-189` + i18n 4 键。
- **三者同源**：`state.ts:356` 单次 `getActive()` 驱动候选（`:376`）/不可选（`:377`）/broken（`:387`）；唯一构造点 `index.ts:212`。钉值：`discovery-convergence.spec.ts:167-184`（built=1）、`:188-209`（refreshed=1,2）、`state-provider-unavailable.spec.ts:308/320/328`（互斥/归一/单次发现）、`state-instance-broken.spec.ts:145/174/204/225`（三面一致）、`state-followup-integration.spec.ts:190/202/228/236/260`（每轮 calls=1）。
- **冲突假设**：C1（`remap-batch2.md:19` 凭据不参与候选 ↔ 14.1）仍在，待改文档；C2（`:174` 三层 ↔ `:179` 两集合）为张力·低；C3（不可选项 vs 损坏态）互斥语义由 B3 钉住，无冲突。
- **已自证分叉**（记录）：写端点回包不下发 `broken`，`instances-integration.spec.ts:304-316`/`:373-376` 钉住，client 写后一律 `reload()` → 实害为零。

---

## 5. 交付判定

| 维度 | 结论 | 待办（全部文档级，零代码风险） |
| --- | --- | --- |
| 设计端到端对齐 | **WARNING** | D5残（`design.md:153`）、D6（Modified Files 补 3 项）、W-3（`/refresh` 口径）、N1（`design.md:128` 锚点 +1 行） |
| 边界审计 | **PASS** | N4（14.3 `_Boundary` 补 `sidebar-strip-panel`）、B1/B3 触面登记 |
| 残留扫描 | **PASS** | R1/R2/R5/R6 |
| 跨任务契约 | **PASS** | C1（`remap-batch2.md:19`） |

不因本维度判 NO-GO：整改主体（三层口径、组件 props、历史留痕、14.3 边界）经源码核对成立；剩余均为文档一致性问题。
