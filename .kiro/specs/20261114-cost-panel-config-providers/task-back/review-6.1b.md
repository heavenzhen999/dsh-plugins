---
- STATUS: APPROVED
- VERDICT: APPROVED
---

# 复评 6.1b 两级选择弹窗（整改轮）

- TASK: 6.1 两级选择弹窗（`_Requirements: 1.1, 1.2, 1.4_`）
- 复评对象：`fix-6.1.md`（整改回执）+ 工作区实改 11 文件（`git diff --stat`：+638/−47）+ 新文件 `tests/client/components/settings/add-provider-dialog.spec.tsx`（322 行，前轮新增、本轮改）
- 证据全文：`task-back/review-6.1b.log`（六项门禁原始输出、16 条变异、4 组探针）

**STATUS: APPROVED** ／ **VERDICT: APPROVED**

一句话结论：上一轮的两条实质缺口都被**真正修掉且有独立判别力**——B1 的两处缺项说明现在各有一条能单独打红的哨兵用例（Kinds 档由 C9 独占，Provider 档由 C9+D4），I1 的 `reload()` 在轮询在飞时确实「先等再补读」且两种退化形态（早退 / 只等不补读）各自转红；三条裁决未被越界，limits 登记与四条规范守住，前轮已成立的 8 项抽查后仍可打红。剩余 3 条 Suggestions 均为注释/加固面，不构成实质缺陷。

## 一、整改项逐条判定

| # | 整改项 | 判定 | 我的实测判据 |
|---|---|---|---|
| 1 | **B1（前轮 Blocker）**：C9 哨兵覆盖两处缺项说明 + D4 改哨兵 | **已修，且两档各有独立判别力** | ① 复现前轮 MK（两处换成写死中文，用回执同一字面量）→ **M1：C5/C9/D4 三条红，RC=1，`AssertionError: expected '尚未配置 provider' to be '尚未在模型中配置任何 provider'` 与 `… to be '⟦instanceNoProviders⟧'`**，全包 3 failed / 1275 passed。② 最强形态（写死成 zh **原文**，与字典值逐字相同——前轮 MK 之所以全绿的根因）→ **M13：C9 + D4 红**（`expected '尚未在模型中配置任何 provider' to be '⟦instanceNoProviders⟧'`）。前轮的洞就堵在这里：C5 用真字典比对，对该形态仍恒真回到绿，C9 靠哨兵把它打红。③ 「只写死一处」两档分别验：**M2/M2b（仅 provider 档）→ C9 + D4 红**；**M3（仅 kinds 档）→ 仅 C9 红**（1 failed / 1277 passed，`expected '没有可选的额度类型' to be '⟦instanceNoKinds⟧'`）。两档红掉的用例集合不同，说明不是一条用例顺带覆盖两处。④ 回执声称「C8 键列表未扩、另开 C9」与源码一致（C8 仍 6 键，`add-provider-dialog.spec.tsx:308-317`；C9 在 `:262-285`）；C8 未扩的理由（常态渲染下缺项块不存在，塞进键列表会恒红）经源码核对成立 |
| 2 | **I1（前轮必修）**：`reload()` 在飞时先 await、再补读 | **已修，三项自测全部成立** | 源码 `store.ts:276-284`：`const inFlight = balanceInFlight; if (inFlight !== undefined) await inFlight; return pollBalances()`；守卫 `:198` `if (balanceInFlight !== undefined) return balanceInFlight`，占位 promise 在 `:200-204` **任何 await 之前**就位。(a) **我的独立探针**（临时 spec，非仓库用例）：轮询在飞时调 `reload()` → `PROBE1a calls_while_inflight=1 resolved_early=false`（不提前 resolve）→ 放行后 `PROBE1b calls_after=2 ids=inst-a｜inst-new`（真补读到了新增实例）；再以完整行 fixture 复验 `P4a inflight_calls=1 snapshot=0` / `P4b calls=2 ids=inst-a｜inst-new`——即不是靠替身 `reload` 蒙混。(b) 改回早退版 → **M4 红**：`expected "vi.fn()" to be called 2 times, but got 1 times`（1 failed）。(c) 只 await 不补读 → **M5 红**：同一断言（1 failed）。(d) **定时器语义未变**：慢读跨 2 个 tick 时 `PROBE2a calls_after_2_ticks_while_slow=1`（守卫复用同一 promise，不叠加请求），释放后 +1 tick 才 `PROBE2b=2`。(e) **无新错误吞噬**：让在飞那次读抛错后调 `reload()` → `PROBE3 calls=2 rejected=false status=ready`，即仍补读到一次且不 reject，`lastError` 口径未破 |
| 3 | **D2 的 gate 是否仍是假 reload** | **仍是替身，但分工足够（已实测）** | D2 用 `mountMutable` 的 `reload` 替身（`settings.spec.tsx:1281`），真实时序确实只由 store 用例覆盖。我补了端到端探针堵口子：真 `createCostPanelStore` + 真 `CostPanelSettingsCard`，制造「轮询第二次读在飞」→ 点确认 → **`P5a dialog_open=true reads=2`**（弹窗仍在，未先关）→ 释放闸门 → **`P5b dialog_open=false reads=3 storeIds=inst-a｜inst-new`**（关窗发生在补读落库之后）。即「设置卡用真 store 时先关窗」这个口子在实测下**不存在**：组件层 D2（gate 断「关窗晚于重读」）＋ store 层补读用例（断「在飞时仍读一次」）的组合已覆盖真实路径。**留一条 Suggestion S3**（可选加固：把 P5 落成仓库用例） |
| 4 | **三条裁决是否被越界** | **未越界** | ① `instanceNoKinds` 保留且三处齐备：`KEY`（`i18n/index.ts:110`）、`zh:226`、`en:325`；`design.md` **未被改**（`git status --porcelain -uall` 中零命中，与 impl 回执「控制器收尾时补」一致）。② `HARNESS_TO_PANEL` / `isCompatiblePair` **未触碰**：`harness-providers.ts` / `routes/shared/instance-ops.ts` 均不在改动清单（`grep -cE 'harness-providers\|instance-ops'` = 0）。③ C2/C4 只加注释、组合与断言未弱化：`add-provider-dialog.spec.tsx:143-145`（C2）与 `:200-201`（C4）是纯注释；`(open-design, deepseek)` 组合保留；判别力仍在——**M15（一级 `options` 过滤掉 `open-design`）→ C2/C3/C4/D2 四条红**（1 `AssertionError: expected [ 'DeepSeek' ] to deeply equal [ 'DeepSeek', 'Open Design' ]` + 3 `TestingLibraryElementError`，属选项缺失导致的查询失败，非语法/作用域） |
| 5 | **`docs/limits/cost-panel.md` 新增条目** | **格式一致、内容与事实相符、未把偏离写成已完成** | 位置在「已知功能缺口（不修的理由）」末条之后（`:47`），与既有条目同形（加粗标题 + 「据实登记」+ 成因 + 影响 + 出处），也符合 `docs/todo/*` 的「位置/标准值/现状/影响/建议」体例。事实核对：设计稿 `add-instance.html:27-38` 的 `.select` 确为 `border-radius:var(--radius-sm)` 方框（awk 取到 `:31`）；实现确为 shared `Select`（`select.tsx:63-88` 的 `TRIGGER_STYLE`：`borderRadius:18` 胶囊 + `border:0`），成因「基础外貌在 shared 单点定义、消费包不得另造」与 `select.tsx:44-51` 的模块注释逐字对应。措辞是「已知偏离/不在本包内解决」，**没有**写成「已完成」或「已对齐」。唯一可议：「字段宽度…与设计稿一致」这句我无法用 jsdom 量像素（见 FYI F1） |
| 6 | **边界与四条规范** | **边界内，规范守住** | 改动 = `settings/add-provider-dialog{,.module.css}`、`cost-panel-settings-card.tsx`、`behaviors/store.ts`、`i18n/index.ts`、`docs/limits/cost-panel.md` + 6 处测试（其中 3 处各 +1 行 `reload` 类型桩）⇒ 全在 6.1（弹窗本体 + 接线）与其必要数据面。`R-1-CL-I18N-4`：无 `styles/`、CSS 为同名 `.module.css` ✓；`R-2-CM-PKG-3`：无新二级目录（新文件只在 `tests/`）✓；`R-1-HS-CFG-6`：载荷仅 `sourceProviderId`+`kind`，无凭据值 ✓；`R-1-CM-TYPE-2`：`grep -rn 'as never' packages/dsh-cost-panel/src` = **0** ✓。TBD/TODO/FIXME/HACK/XXX 于全部改动文件 **零命中**；secrets（`sk-` / `api_key=` / `Bearer`）**零命中** |
| 7 | **前轮已成立项是否被破坏**（抽查 5 条，多于要求的 2–3 条） | **全部仍可打红** | C3 反向自证：**M9（provider onChange 追加 `setKind(kinds[0] ?? '')`）→ C1/C3/D1 三条红**。关态两条并列：**M6（`disabled={!ready}`→`false`）→ 6 条红**（C1/C3/C5/C6/D1/D4）。载荷仅两键：**M8（追加 `label: ''`）→ D2 红**（`expected [ { …(3) } ] to deeply equal [ { …(2) } ]`）。失败不关窗：**M10（`catch` 里 `setAddOpen(false)`）→ D3 红**（1 failed）。C8 哨兵键：**M11（确认钮文案写死「确认新增」）→ C8 红**。另补两条：三档缺项到级——**M14（kinds 说明复用 `instanceNoProviders` 键）→ C5+C9 红**；确认链路顺序——**M7（关窗与 `await reload()` 互换）→ D2 红**、**M12（`await` 改成 `void`，即不等待重读）→ D2 红** |

## 二、变异实验（16 条，全部语法有效、全部 `AssertionError`/元素查询失败，无 PARSE_ERROR）

跑法：`pnpm -C packages/dsh-cost-panel test` 全包（基线 1278 例），无 `-- <name>` 过滤。原始输出见 `review-6.1b.log` 各 `m*.log`。

| # | 变异点（文件:行） | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 失败类型 |
|---|---|---|---|---|---|
| M1 | `add-provider-dialog.tsx:119,139` | `{t(KEY.instanceNoProviders)}` / `{t(KEY.instanceNoKinds)}` → `{'尚未配置 provider'}` / `{'没有可选的额度类型'}` | C5 / C9 / D4 | 3 | AssertionError |
| M2 | `add-provider-dialog.tsx:119` | → `{'尚未在模型中配置任何 provider'}`（= zh 原文） | C9 / D4 | 2 | AssertionError |
| M2b | `add-provider-dialog.tsx:119` | → `{'尚未配置 provider'}`（短文案） | C5 / C9 / D4 | 3 | AssertionError |
| M3 | `add-provider-dialog.tsx:139` | → `{'没有可选的额度类型'}`（= zh 原文） | **C9（独占）** | 1 | AssertionError |
| M4 | `store.ts:281-283` | 先 await 再补读 → `return pollBalances()`（早退版） | store「轮询在飞时 reload 仍会真的补读一次」 | 1 | AssertionError |
| M5 | `store.ts:282` | `await inFlight` → `return inFlight`（只等不补读） | 同上 | 1 | AssertionError |
| M6 | `add-provider-dialog.tsx:155` | `disabled={!ready}` → `disabled={false}` | C1/C3/C5/C6/D1/D4 | 6 | AssertionError |
| M7 | `cost-panel-settings-card.tsx:263-264` | `await reload()` 与 `setAddOpen(false)` 互换 | D2 | 1 | AssertionError |
| M8 | `cost-panel-settings-card.tsx:261` | 载荷追加 `label: ''` | D2 | 1 | AssertionError |
| M9 | `add-provider-dialog.tsx:113-115` | provider `onChange` 追加 `setKind(kinds[0] ?? '')` | C1/C3/D1 | 3 | AssertionError |
| M10 | `cost-panel-settings-card.tsx:266-268` | `catch` 内加 `setAddOpen(false)` | D3 | 1 | AssertionError |
| M11 | `add-provider-dialog.tsx:158` | `{t(KEY.instanceConfirm)}` → `{'确认新增'}` | C8 | 1 | AssertionError |
| M12 | `cost-panel-settings-card.tsx:263` | `await …reload()` → `void …reload()` | D2 | 1 | AssertionError |
| M13 | `add-provider-dialog.tsx:119,139` | 两处均 → zh **原文**（前轮 MK 的最强形态） | C9 / D4 | 2 | AssertionError |
| M14 | `add-provider-dialog.tsx:139` | `t(KEY.instanceNoKinds)` → `t(KEY.instanceNoProviders)` | C5 / C9 | 2 | AssertionError |
| M15 | `add-provider-dialog.tsx:112` | 一级 options 前加 `.filter(c => c.providerId !== 'open-design')` | C2/C3/C4/D2 | 4 | 1 AssertionError + 3 TestingLibraryElementError |

语法有效性自查：16 条全部无 `SyntaxError` / `Transform failed` / TS 报错 / 作用域错误（逐条 `grep -c 'SyntaxError\|Transform failed'` = 0）。M15 的 3 条 `TestingLibraryElementError` 是「选项缺失 → `getByRole('menuitem', name)` 找不到」的预期断言面，同一条用例内另有 `AssertionError`（`expected [ 'DeepSeek' ] to deeply equal [...]`），不是靠查询失败冒充红。

点名要求的三条覆盖情况：**B1 的 MK 复现 = M1/M13**（两处一起写死，均转红，M13 是最强形态）；**只写死一处 = M2/M2b（provider 档）与 M3（kinds 档）**，两档红掉的用例不同（C9+D4 vs 仅 C9），独立判别力成立；**I1 的两条退化 = M4（早退）与 M5（只等不补读）**，均转红。

## 三、探针（不改实现，临时 spec 用完即删）

| # | 探针 | 输出 | 含义 |
|---|---|---|---|
| P1/P4 | 轮询在飞时调 `reload()`（真 `createCostPanelStore`） | `calls_while_inflight=1 resolved_early=false`；放行后 `calls_after=2 ids=inst-a｜inst-new` | 不提前 resolve、真补读到新增实例——I1 的真判别力，独立于仓库用例 |
| P2 | 慢读跨多个 tick | `calls_after_2_ticks_while_slow=1`；释放 +1 tick 才 `=2` | 守卫改存 promise 后**未**改变轮询节奏（不每 tick 多打一次请求） |
| P3 | 在飞那次读抛错后再 `reload()` | `calls=2 rejected=false status=ready` | 不 reject、不吞错（落 `lastError` 口径未破），仍补读一次 |
| P5 | 真 store + 真设置卡，轮询在飞时点确认 | `P5a dialog_open=true reads=2` → `P5b dialog_open=false reads=3 storeIds=inst-a｜inst-new` | 真实路径上「先关窗」的口子不存在：关窗晚于补读落库 |
| P6 | 创建成功但重读失败 | `dialog_open=false reads=2 status=error lastError=boom` | 对照源码注释的宣称（见 S2） |

## 四、还原证明

- 变异前 `cp` 备份到 `/tmp/mut-6-1b/files/*.orig`（`store.ts` / `add-provider-dialog.tsx` / `cost-panel-settings-card.tsx` / `store.spec.ts` / `add-provider-dialog.spec.tsx`），每条变异后 `cp` 覆盖还原。
- 全部还原后逐文件 `cmp`：`STORE_CMP_OK` / `DIALOG_CMP_OK` / `CARD_CMP_OK` / `CMP_OK store.spec.ts` / `CMP_OK add-provider-dialog.spec.tsx`——**全部与备份逐字节相同**。
- `git diff -- packages/dsh-cost-panel/src/client/behaviors/store.ts` 与评审开始时落盘的 `/tmp/mut-6-1b/store.diff` `cmp`：**`STORE_DIFF_IDENTICAL_TO_SESSION_START`**。
- `git status --porcelain -uall` 在变异全部结束后重取并与评审开始时的落盘清单 `cmp`：**`STATUS_BYTE_IDENTICAL_TO_REVIEW_START`**（15 条，逐行逐字节相同）。两次临时探针 spec 均已 `rm`，`grep -c 'tmp-probe'` = 0。
- **本轮全程未使用** `git checkout --` / `git restore` / `git stash`，未触碰主工作区，未 `worktree_create`。前轮事故（误回退未提交文件）未重演。

## 五、门禁（自跑，变异前基线 + 还原后复跑）

| 命令 | 基线 | 还原后 | 备注 |
|---|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | — | **RC=0** | `tsc --noEmit` |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，46 文件 / **1278 passed** | **RC=0**，46 文件 / **1278 passed** | 与 fix 回执的 1278 一致（前轮 1276 + 本轮 C9 + store 补读用例 = 1278） |
| `pnpm -C packages/dsh-cost-panel build` | — | **RC=0** | tsc + tsdown |
| `pnpm lint` | — | **RC=0** | oxlint `--deny-warnings` |
| `pnpm fmt:check` | — | **RC=0** | 602 文件 |
| `pnpm check:repo` | — | **RC=0** | 18 段 / 9 包 |

## 六、机械检查

| 项 | 结果 |
|---|---|
| TBD/TODO/FIXME/HACK/XXX（全部改动文件 + 新 spec） | **零命中** |
| Secrets（`sk-` / `api_key=` / `Bearer`） | **零命中**；载荷无 `credentialRef` / `thresholds` |
| `as never`（`src`） | **零命中**（`R-1-CM-TYPE-2`） |
| 新增二级目录 / 非 `.module.css` 样式 | 无（`R-2-CM-PKG-3` / `R-1-CL-I18N-4`） |
| 边界审计 | 无越界；`store.ts` 的 `providerCandidates` 与 `reload()` 属 6.1 接线的必要数据面（3.2 视图字段进 store），非新职责；未出现跨边界隐藏依赖 |
| 回执与事实核对（`fix-6.1.md`） | 变异表 5 条全部可复现（M1→3 红、M2→3 红、M3→1 红、M4/M5→1 红）；文件行号（`:119/:139`、`store.ts:276-283`）与源码一致；「C8 未扩、另开 C9」与源码一致；「`design.md` 未改」经 `git status` 核实 |

## 七、严重级别发现

### Blocker

**无。** 前轮 B1、I1 均已在实现与测试两侧闭环，且我独立复现了两种退化形态的转红。

### Suggestion（不阻塞）

**S1 · `store.ts:164` 注释引用了一个不存在的参数。**
- 定位：`packages/dsh-cost-panel/src/client/behaviors/store.ts:160-166`，末句「（见 `pollBalances` 的 `force`）」。
- 事实：`pollBalances` 没有 `force` 参数（前轮 I1 的修法建议里提过「`force` 语义」，实现采用了方案①「先等再补读」，注释里的引用残留）。
- 修法：改成「（见 `reload()` 的补读逻辑）」，或删掉括注。

**S2 · `cost-panel-settings-card.tsx:256` 的注释与实测行为相反。**
- 定位：`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:255-256`：「重读失败同样不关窗（`reload()` 自身永不 reject）」。
- 实测：探针 P6（创建成功 + 重读失败）→ `dialog_open=false`。原因：`reload()` 确实永不 reject，但 `.then` 里 `await` 之后照旧 `setAddOpen(false)`，故重读失败时**弹窗仍会关**。
- 判断：**行为是对的**（tasks.md 6.1 的可观察完成是「创建成功后在列表末尾新增一张卡」，创建已成功即应关窗；重读失败由 store 落 `lastError` 呈现），错的是注释多宣称了一句。
- 修法：把该句改为「重读失败不阻塞关窗：`reload()` 永不 reject，失败只落 `lastError`」。

**S3 · 真实 store 的端到端时序没有仓库内用例（只有我的探针）。**
- 定位：`tests/client/components/settings/settings.spec.tsx:1281`（D2 用替身 `reload`）。
- 事实：分工（组件层 D2 断顺序 + store 层断补读）在实测下足够（P5 已验证），但「真 store × 设置卡」这条组合若将来被任一侧单独改动，仓库内的两层用例可能同时保持绿。
- 修法（可选）：把 P5 的形态落成一条用例——真 `createCostPanelStore` + 真设置卡，闸门挂在第二次 `getState` 上，断言「确认后弹窗仍在 → 放行 → 关窗且列表含新实例」。属加固，不阻塞本轮。

### FYI

**F1 · limits 条目里「字段宽度…与设计稿一致」这句我未能实测。**
- 结构对照：设计稿 `.select`（`add-instance.html:27-35`）与实现共享 `Select` 的 trigger（`select.tsx:63-88`）都是 flex column 父容器内、无显式 `width` 的 `<button>`，水平拉伸行为同源，故该宣称在结构上可成立。但 jsdom 无布局、无头浏览器不在本轮工具面内，我**没有**量到像素宽度，只核到结构层面。

**F2 · D4 只覆盖 provider 档，kinds 档在链路层不可达。**
- 事实：链路里 kinds 来自常量表 `CONFIG_PROVIDER_KINDS`（恒非空），故 `[data-add-dialog-missing="kinds"]` 在设置卡链路永远不出现；D4 因此只断 provider 档（`settings.spec.tsx:1441-1444`）。kinds 档的判别力全部落在组件层的 C9（M3 实测：只能由 C9 打红）。
- 这不是缺口（常量表恒非空是设计事实），但记录在此，避免后续误以为链路层漏了一条。

**F3 · C5 对「写死 zh 原文」仍是恒真。**
- 事实：M13（两处换成 zh 原文）下 C5 **未**转红（它用 `toBe(t(KEY.x))`，真字典下与字面量等值），只有 C9/D4 红。回执已如实说明这一点并另开 C9，判定为可接受；此处记录该恒真面仍存在，勿把 C5 当成硬编码防护。

**F4 · 本轮未复核项（超出 6.1 边界，如实标注）。**
- `instanceNoKinds` 在设计台与 `design.md:266` 文案清单中仍缺失（裁决为控制器收尾时补，本轮不动）；`confirm()` 内部守卫仍无判别力（前轮 S1，`disabled` 已物理拦住点击）；`opencode` kind 的回落标签与端点 `incompatible-kind` 的老问题（前轮 S3）未变。均属前轮已登记、本轮未要求处理。

## 八、一句话总结

整改做到位：B1 的洞由 C9 补上并按两档分别可打红（M2/M2b vs M3），I1 的并发语义由真实 store 的补读用例 + 我的独立探针 + 两条退化变异（M4/M5）共同钉住，三条裁决未越界、limits 登记属实、四条规范守住；仅余三处注释与加固类 Suggestion，不影响行为正确性——**可放行**。
