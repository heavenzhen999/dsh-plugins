---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
---

# 评审 6.1 两级选择弹窗

- TASK: 6.1 两级选择弹窗（`_Requirements: 1.1, 1.2, 1.4_`）
- 评审对象：`git diff` 实改 10 文件（+573/−42）+ 新文件 `tests/client/components/settings/add-provider-dialog.spec.tsx`（292 行）
- 证据全文：`task-back/review-6.1.log`（六项门禁原始输出、14 条变异、3 条探针）

**STATUS: CHANGES_REQUESTED** ／ **VERDICT: CHANGES_REQUESTED**

结论一句话：实现本体（两级选择、不预填、关态、缺项点名、载荷最小化、失败不关窗）逐条成立且有判别力；驳回原因是**两条实质缺口**——C8 的哨兵覆盖漏掉两处缺项说明（实测把中文写死全包全绿，1260→1276 例无一条转红），以及"创建→重读→关窗"在真实 store 的并发语义下会提前关窗（无覆盖）。

## 一、必查清单逐条判定

| # | 检查点 | 判定 | 我的实测判据（命令/变异/探针的输出） |
|---|---|---|---|
| 1 | 第一级不按「本插件能否读取」过滤 | **组件层成立；端到端不可达** | 组件 `options={providers.map(...)}` 无任何过滤；变异 MD（一级 options 加 `.filter(c => c.providerId !== 'open-design')`）红 4 条（C2/C3/C4/D2，C4 报 `expected [ 'DeepSeek' ] to deeply equal [ 'DeepSeek', 'Open Design' ]`）。但探针 P3：settings.yaml 里显式写入 `open-design` / `command-code` 两条路由后，`parseHarnessSettings` → `activePanels=["opencode-go"]`，候选表只有 1 项——上游 `HARNESS_TO_PANEL` 只映射 `deepseek-official`/`opencode-go`/`openrouter`（`harness-providers.ts:40-44`），`open-design` 之所以在 `PANEL_DISCOVERY_ROUTES` 里只为凭据发现（`:128-137`）。故"含读不到额度的 open-design"只在假数据里出现，真实链路永远拿不到该家（S4） |
| 2 | 不预填、不推断；C3 反向自证成立 | **成立** | `useState('')` 两独立状态，`onChange` 只 `setProviderId`。变异 MC（provider onChange 追加 `setKind(kinds[0] ?? '')`）红 3 条，C3 报 `expected 'DeepSeek' to be '请选择额度类型'`——反向自证 ⑤（真选后文案变 `DeepSeek` 且开态）确实不是恒真 |
| 3 | 关态：`disabled` 与「点击不触发」并列；三档缺项到具体级 | **并列成立；三档到级成立** | C1/C5/C6/D1/D4 每档都同时断 `disabled === true` 且点击后 `onConfirm === 0`；C5 三档分别断「本档文案逐字 = 对应键」+「另一档说明块为 null」+ `providerNote !== kindNote`。变异 MA（`disabled={false}`）红 6 条、MO（删 `disabled`）红 6 条、MJ（两级文案写反）只红 C5 |
| 4 | 确认链路顺序 create → reload → 关窗 | **测试侧成立；真实 store 不成立** | 源序 `cost-panel-settings-card.tsx:261-265`。变异 MB（互换为关窗→重读）只红 D2（`expected null not to be null`）——gate 确实钉住了"重读未完成时弹窗仍在"。但探针 P1：真实 `reload()` = `pollBalances()`，而 `pollBalances` 首行 `if (balanceInFlight) return`（`store.ts:189`）。实测「轮询在飞时调 reload」→ `getState calls = 1`、`reloadResolvedWhilePollInFlight = true`：**reload 立即 resolve 且不重读**，此时关窗拿到的仍是在飞那次读的（创建前）快照。`settings.spec.tsx` 的 `mountMutable` 用假 reload（无短路语义），覆盖不到 → Important #3 |
| 5 | 载荷只带 `sourceProviderId` + `kind` | **成立** | 变量 ME（载荷加 `label: ''`）红 1 条：`expected [ { …(3) } ] to deeply equal [ { …(2) } ]`；D2 另有 `Object.keys(created[0]).sort()` 恰等 `['kind','sourceProviderId']`。`credentialRef`/`thresholds` 在组件与调用方均无出现（`R-1-HS-CFG-6` 守住） |
| 6 | 失败路径不关窗、不重读、保留两项 | **成立** | 变异 MG（`catch` 里 `setAddOpen(false)`）红 1 条（D3 `expected null not to be null`）；D3 另断 `reloads === 0`、确认仍开态、两级 trigger 文案原样，并反向重试成功把 `reloads` 证明成"会动的计数器" |
| 7 | 组件零硬编码中文；`instanceNoKinds` zh/en 双补 | **实现符合，测试防护有漏** | 全文件中文只在 JSX 注释与模块注释；`grep` 缺项两键外的取值全走 `t()`。`instanceNoKinds` 在 `KEY`/`zh`/`en` 三处齐备，`locales.spec.ts` 的全键循环覆盖到它（变异 MH 把 en 值改中文红 3 条）。**但** C8 哨兵列表只含 6 键（`add-provider-dialog.spec.tsx:278-285`），**漏** `instanceNoProviders` / `instanceNoKinds`；变异 MK（两处缺项块换成中文字面量）→ **RC=0，1276 全绿** → Blocker #1 |
| 8 | `reload()` 与 `refreshNow()` 分得开、不传染 `lastError`、不破坏调用方 | **语义分得开；并发语义未覆盖** | 分工写在 `store.ts:86-95`（后者 `POST /refresh` 只换 balances，前者 `GET /state` 整片落）。变异 MF（`reload` 改为 `refreshInto`）红 2 条：`expected "vi.fn()" to be called 0 times`（没重读）与 `lastError` `expected undefined to be 'boom'`——即单测钉住了"整片落 + 失败落 lastError 且不清列表"。三处 fake store 补 `reload: async () => {}` 只是类型必需桩（client-inject/panels/credential-dialog 不涉及本链路），未掩盖问题；`settings.spec.tsx` 的 `mountState/mountMutable` 两处都真实 `setCostPanelStore`（`:333`、`:1285`） |
| 9 | 边界与四条规范 | **边界内，规范守住** | 改动仅 `settings/add-provider-dialog{,.module.css}`、`cost-panel-settings-card.tsx`、`behaviors/store.ts`、`i18n/index.ts` + 5 处测试 ⇒ 都在 6.1（弹窗本体 + 接线）与其必要数据面。`R-1-CL-I18N-4`：无 `styles/`、CSS 为同名 module ✓；`R-2-CM-PKG-3`：无新二级目录 ✓；`check:repo` RC=0（18 段/9 包）；`R-1-HS-CFG-6`：无凭据值 ✓；`R-1-CM-TYPE-2`：`grep -rn 'as never' src` 零命中。**`docs/limits` 未登记**"弹窗用共享 `Select` 胶囊外观、非设计稿 `radius-sm` 方框"这条新增偏离（仅写在组件与 CSS 头注）→ Suggestion #5 |
| 10 | 设计稿贴合度与 `instanceNoKinds` | **文案逐字一致（除新键）；新键确属实** | 逐字核对 `add-instance.html`：标题 `:56`、标签 `:61`/`:71`、占位 `:73`、说明行 `:80`（与 `zh[instancePickerHint]` 逐字相同，我用 sed 对照过）、两钮 `:84-85`、缺项 `:96` notes 全部一致。**`instanceNoKinds`（"没有可选的额度类型"）在设计台任何屏都不存在**，`design.md:266` 的清单也确只有 `instanceNoProviders`（核实属实）→ 属实现为满足需求 1.4 三档点名而新造，需控制器裁决（Suggestion #6，不阻塞） |

## 二、变异实验（14 条，全部语法有效；逐条还原）

跑法：`pnpm -C packages/dsh-cost-panel test` 全包（1276 例），不含 `-- <name>` 过滤。

| # | 变异点 | 红掉的用例 | 失败数 | 失败类型 |
|---|---|---|---|---|
| MA | `add-provider-dialog.tsx` `disabled={!ready}` → `disabled={false}` | C1/C3/C5/C6/D1/D4 | 6 | AssertionError |
| MB | `cost-panel-settings-card.tsx:263` 关窗与 `await reload()` 互换（先关窗） | D2 | 1 | AssertionError |
| MC | 弹窗 provider `onChange` 追加 `setKind(kinds[0] ?? '')` | C1/C3/D1 | 3 | AssertionError |
| MD | 一级 `options` 过滤掉 `open-design` | C2/C3/C4/D2 | 4 | AssertionError + TestingLibraryElementError（选项缺失导致的查询失败，非语法/作用域） |
| ME | `createInstance` 载荷追加 `label: ''` | D2 | 1 | AssertionError |
| MF | `store.reload()` 改为 `refreshInto()`（只换 balances） | store S3/S4 | 2 | AssertionError |
| MG | `catch` 里也 `setAddOpen(false)` | D3 | 1 | AssertionError |
| MH | `en[instanceNoKinds]` 改成中文 | locales L2 三条 | 3 | AssertionError |
| MI | 二级 `options` 按 `providerId` 收窄 | C2/C3/C4/D2 | 4 | AssertionError + TestingLibraryElementError |
| MJ | kinds 缺项块文案换成 `instanceNoProviders` | C5 | 1 | AssertionError |
| **MK** | **两处缺项块 `{t(...)}` 改成中文字面量** | **无** | **0** | **—（RC=0，全绿）** |
| MV | 确认钮文案改成中文 `'确认新增'` | C8 | 1 | AssertionError |
| MN | 删掉 `confirm()` 内部 `if (providerId === '' \|\| kind === '') return` | 无 | 0 | —（按钮 `disabled` 兜住，行为等价，属冗余第二道闸） |
| MO | 删掉 `disabled={!ready}` | C1/C3/C5/C6/D1/D4 | 6 | AssertionError |

语法有效性自查：14 条全部无 `SyntaxError` / `Transform failed` / TS 报错；红掉的均为 `AssertionError` 或 `@testing-library` 的元素查询失败（MD/MI 是"选项缺失 → `getByRole('menuitem', name)` 找不到"，属预期断言面）。**MK / MN 两条为"该红未红"，是本轮驳回的直接依据之一（MK）与一条 FYI（MN）。**

## 三、探针（不改实现，临时 spec 用完即删）

| # | 探针 | 输出 | 含义 |
|---|---|---|---|
| P1 | 轮询在飞时调 `reload()` | `PROBE2 getState calls = 1` / `reloadResolvedWhilePollInFlight = true` | `reload()` 短路：不重读、立即 resolve → 关闭弹窗时可能仍是旧列表 |
| P2 | `isCompatiblePair` / `draftFromBody` | `open-design + deepseek => false`；`{"ok":false,"code":"incompatible-kind","detail":"deepseek does not belong to open-design"}`；6 个 kind 中与 `open-design` 兼容者 **1 个** | D2 用的组合在真实端点会被 400 拒；真实链路上 5/6 的 kind 选择是静默死路 |
| P3 | 真实发现链能否产出 `open-design` 候选 | `PROBE-ROUTES = ["command-code","open-design","opencode-go"]` / `PROBE-PANELS = ["opencode-go"]` / `PROBE-CANDIDATES = [{"providerId":"opencode-go",...}]` | 「不按能否读取过滤」在数据面不可达：上游按 `HARNESS_TO_PANEL` 求交 |

## 四、还原证明

- 变异一律以 `cp` 备份文件还原（`/tmp/r61-bak/`），逐条 `cmp` 校验：`RESTORED add-provider-dialog.tsx` / `RESTORED cost-panel-settings-card.tsx` / `RESTORED store.ts` / `RESTORED i18n/index.ts`。
- `git diff -- packages/dsh-cost-panel/src` 与评审开始时落盘的 `/tmp/r61-src.diff` **逐字节相同**：`SRC_DIFF_IDENTICAL_TO_REVIEW_START`。
- 还原后复跑六项门禁全部 RC=0（见下表），`Tests 1276 passed (1276)`。
- `git status --porcelain -uall` = 实现者的 10 个改动文件 + `impl-6.1.md` + `add-provider-dialog.spec.tsx` + 本回执；**无我引入的第三个文件**，探针 spec 均已 `rm`（`git status | grep tmp-` 零命中）。
- ⚠️ 事故如实记录：首条变异 MA 我用 `git checkout -- <file>` 还原，把实现者两个**未提交**改动（`add-provider-dialog.tsx`、`cost-panel-settings-card.tsx`）回退到 HEAD；已用评审开始时落盘的 diff `git apply` 精确恢复并以上述逐字节比对确认无损。其后全部改用备份 `cp`。

## 五、机械检查

| 项 | 结果 |
|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，46 文件 / **1276 passed** |
| `pnpm -C packages/dsh-cost-panel build` | RC=0 |
| `pnpm lint` | RC=0 |
| `pnpm fmt:check` | RC=0（602 文件） |
| `pnpm check:repo` | RC=0（18 段 / 9 包） |
| TBD/TODO/FIXME/HACK/XXX（改动 6 文件） | 零命中 |
| Secrets（`sk-` / `api_key=` / `Bearer`） | 零命中；载荷无 `credentialRef` |
| `as never` | 零命中（`R-1-CM-TYPE-2`） |
| 边界审计 | 无越界；`store.ts` 新增 `providerCandidates` 属 6.1 接线的必要数据面（3.2 视图字段进 store），非新职责 |

## 六、严重级别发现

### Blocker（必须改）

**B1 · 两处缺项说明无哨兵覆盖，硬编码中文可全绿入库。**
- 定位：`tests/client/components/settings/add-provider-dialog.spec.tsx:278-285`（C8 键列表漏 `KEY.instanceNoProviders` / `KEY.instanceNoKinds`）；同缺口在 `settings.spec.tsx` D4。
- 判据：变异 MK 把 `{t(KEY.instanceNoProviders)}` / `{t(KEY.instanceNoKinds)}` 换成中文字面量 → **RC=0，1276 全绿**。C5 之所以也抓不到，是因为它用 `toBe(t(KEY.x))`，而 `t` 是真字典——硬编码值恰等于 `zh` 值即等值通过（"等于占位文案"型恒真）。
- 修法：C8 的哨兵键列表补两键，并把 C5 三档的断言改为**在哨兵 `t` 下**断 `⟦key⟧`（或 C5 另起一条哨兵用例），使"硬编码中文"必然红。改完请以 MK 复验应转红。

### Important（接受前必修 / 需裁决）

**I1 · 「create → reload → 关窗」在真实 store 的并发语义下会提前关窗。**
- 定位：`behaviors/store.ts:261-263`（`reload` 直接复用 `pollBalances`）与 `:189`（`if (balanceInFlight) return`）。
- 判据：探针 P1 `getState calls = 1` / `reloadResolvedWhilePollInFlight = true`——轮询在飞时 `reload()` 立即 resolve 且不重读；此时关窗拿到的是创建前发出的那次读的快照，违反「弹窗消失时新卡已在列表末尾」。
- 修法（建议二选一）：① `reload()` 在 `balanceInFlight` 为真时**先等在飞读结束、再补一次读**（保证返回时快照不早于调用点）；② 或给 `reload()` 一个 `force` 语义（独立于轮询的在飞锁）。任一方案都补一条单测：「轮询在飞时调 reload → `getState` 被调用 2 次」。

**I2 · D2 的载荷组合在真实端点必被 400 拒，可观察完成不代表真实链路（spec 内部张力，需控制器裁决）。**
- 定位：`settings.spec.tsx` D2 用 `(open-design, deepseek)`；`routes/shared/instance-ops.ts:113-114` 的 `isCompatiblePair` 要求 `kind === sourceProviderId`；`tasks.md` 3.3「校验额度类型与关联 provider 的兼容性」 vs 6.1「第二级列额度类型，不按 provider 收窄」。
- 判据：探针 P2 —— 6 个 kind 里与 `open-design` 兼容者 **1 个**；`draftFromBody({sourceProviderId:'open-design', kind:'deepseek'})` = `400 incompatible-kind`。即真实链路上除"选与 provider 同名的那一项"外，点确认必然失败，而失败路径**静默无提示**（本票按 6.3/10.x 口径未做提示面）。
- 修法（需控制器裁决，实现者不宜单方面选）：① 弹窗第二级按 provider 收窄（但与 6.1 任务文字冲突，须先改 tasks/design）；② 放宽端点兼容性（须改 3.3 已批准口径）；③ 维持现状但明确登记为限制并在 6.3 补提示。无论哪条，D2 应改用真实可通的组合，或显式标注"该用例只验证接线、不验证端点兼容"。

**I3 · 「第一级不按能否读取过滤」在真实数据面不可达，C4 的判别力来自假数据。**
- 定位：`routes/state.ts:71-79` 的 `buildProviderCandidates` 只投影 `active.activePanels`，而 `harness-providers.ts:40-44` 的 `HARNESS_TO_PANEL` 不含 `open-design` / `command-code`。
- 判据：探针 P3 输出（显式配置两家路由后候选仍只有 `opencode-go`）。
- 修法：与 I2 一并裁决——若"DSH 已配置的 provider"应当包含 `open-design` / `command-code`（它们有 adapter、能量额度），则 `HARNESS_TO_PANEL` 需补映射（属 3.2 面，另开票）；若只认映射内的家，则 6.1 的验收描述与 C4 的"含读不到额度的 open-design"应改为注明"组件层不过滤"，避免用不可达数据充当端到端证据。

### Suggestion（不阻塞）

**S1** `confirm()` 内部守卫无判别力：变异 MN（删守卫）全绿——`disabled` 已物理拦住点击。属防御性冗余，可保留；若要它有意义，需有一条绕过 `disabled` 直接调用的用例（不建议为此加实现）。
**S2** 同一字段两套词汇：弹窗第二级显示品牌名（`PROVIDER_LABELS`），实例卡显示类别名（`订阅窗口`/`绝对余额`，`config-provider-card.tsx:116-120`）。建议统一或加注，避免用户以为是两个概念。
**S3** `kindLabelOf` 对 `kind='opencode'` 回落小写 id `opencode`（`PROVIDER_LABELS` 无该键，回落分支**可达**、非 3.2 已删的不可达分支）；而该 kind 在端点恒判 `incompatible-kind` —— 用户可选到一个必然失败的选项。建议该 kind 加 `disabled` 或补品牌名。
**S4** 第一级未选态的占位复用 `instancePickProvider`（"选择 Provider"）；设计稿 `add-instance.html:62-67` 只画了已选态，未定义占位。属自选文案，建议登记。
**S5** `docs/limits/cost-panel.md` 未登记"弹窗下拉用共享 `Select` 胶囊外观、非设计稿 `radius-sm` 方框"这条新增偏离。组件/CSS 头注已记，但按仓内体例（`docs/todo/20261114-cost-panel-rail-colors.md` 的"位置/标准值/现状/影响/建议"）应有一条仓库级登记。
**S6** `instanceNoKinds` 不在 `design.md:266` 文案清单、也不在 `instances-locales.spec.ts` 的 D3 对账清单（设计台无此文案）。回执自述属实；建议设计台 `add-instance.html` 补这一行说明（"没有可选的额度类型"），或由控制器裁决为"设计台未画、实现补"并登记。

### FYI

**F1** 需求 1.4 的"缺哪一项"在设计实现上落成**两条独立说明块**（`data-add-dialog-missing="providers"|"kinds"`），而设计稿 notes 只写了 provider 一档；实现扩展属需求驱动的合理补全，但设计台与之不同步（同 S6）。
**F2** 回执称"包内用例 1260 → 1276（+16）"，实测 1276 ✓ 与该口径一致。
**F3** 评审过程事故见第四节末尾（`git checkout --` 误回退 → 已用落盘 diff 精确恢复并逐字节核对）；该操作未被复用于后续变异。

## 七、一句话总结

行为本体与判别力大体扎实（关态、不预填、缺项到级、载荷最小、失败不关窗均实测可打红），但**缺项说明两键的哨兵覆盖缺失使硬编码中文可全绿入库（MK 实测）**，且**重读在轮询在飞时会短路、D2 的载荷组合在真实端点必被拒**两处使"创建成功并在列表末尾新增一张卡"在真实链路上不成立——需整改 B1 + I1，并就 I2/I3 由控制器裁决后复评。
