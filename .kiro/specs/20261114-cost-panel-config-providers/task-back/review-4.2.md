---
VERDICT: REJECTED
TASK: 4.2 新增文案键
RC: TC=0 TEST=0（变异复现 MUT1=1 MUT2=1/2 MUT3=2）
EVIDENCE: task-back/review-4.2.log
---

## 结论摘要

- 24 个新增键的 zh 值与 design.md 清单、设计台六屏**逐字一致，零错字、零自造**；无限制模式键越界；门禁 TC/TEST 双 0（42 文件 1162 例）已亲跑复现。
- 拒绝原因一条：**漏「刷新中」**——`states.html:107` 把 `.quota-when` 位的「刷新中」画成独立状态（界面元素，非说明区），字典 24 键无一承载，`panelLoading`「正在获取余额…」语义不同；7.1/7.3 实现该位时只能写字面量，违反本票「组件只引用 `KEY` 常量，不写字面量」。
- 次要不合格（建议）：`settings.html:111`「4 个实例」计数模板无键；`instanceNoProviders` 唯一出处是 `add-instance.html:96` 的设计说明区（notes 内引用界面文案），界面态未画。
- `KEY.description` 改动核实通过：新值取自 `settings.html:113` 面板描述原文（界面元素），`settings.spec.tsx:324` 读 `zh[KEY.description]` 常量、`:791` 只断言「≠ 壳文案」，均不依赖旧值，绿灯非掩盖；属必要连带修正（旧值在设计台已不存在），但 spec 未登记，应补登。
- 测试判别力实测成立：D1 为 `Object.keys` 排序后深比较（非数量断言），变异 zh 改字仅该条红、en 删键 5 条红、en 加游离键 TS2551 红。

## 证据明细

### 1. 逐条比对（design.md 清单 13 键）

| 键 | zh 值 | 设计台出处 | 一致 |
|---|---|---|---|
| instanceAdd | 新增 Config Provider | settings.html:193 / add-instance.html:56 | ✓ |
| instanceAddTitle | 新增 Config Provider | add-instance.html:56（标题位） | ✓ |
| instancePickProvider | 选择 Provider | add-instance.html:61 | ✓ |
| instancePickKind | 选择额度类型 | add-instance.html:71 | ✓ |
| instanceNoProviders | 尚未在模型中配置任何 provider | add-instance.html:96（**notes 区**） | ✓ 但出处存疑 |
| instanceConfirm | 确认新增 | add-instance.html:85 | ✓ |
| instanceCancel | 取消 | add-instance.html:84 / credential.html:67 | ✓ |
| instanceBroken | 已损坏 | settings.html:180 | ✓ |
| instanceDelete | 删除 | settings.html:122 | ✓ |
| instanceEmpty | 尚无实例 | states.html:141 | ✓ |
| instanceToSettings | 前往设置 | states.html:141 | ✓ |
| instanceDetailTitle | 实例详情 | detail.html:88 | ✓ |
| instanceCredentialMissing | 未配置凭据 | settings.html:168 | ✓ |

design.md 清单仅 10 条带值，脚本逐字比对全部 `OK`；3 条无值键取值来自设计台，亦逐字相同。

### 2. 逐条比对（设计台补齐 11 键）

`instanceKindSubscription`「订阅窗口」settings.html:121｜`instanceKindBalance`「绝对余额」settings.html:153｜`instanceCredentials`「凭据」settings.html:129（按钮位）｜`instanceBrokenNote` settings.html:186｜`instancePickerPlaceholder`「请选择额度类型」add-instance.html:73｜`instancePickerHint` add-instance.html:80（整句逐字）｜`instanceCredentialKey`「API Key」credential.html:60｜`instanceCredentialHint` credential.html:63｜`instanceCredentialSave`「保存」credential.html:68｜`instanceThreshold`「阈值」detail.html:103｜`instanceDetailOpenSettings`「打开设置」detail.html:128。11 条全部命中界面元素，逐字一致，无自造。

### 3. 遗漏清单（六屏整体过一遍，排除 .notes/.cap/.spec 说明区）

| 缺项 | 设计台出处 | 性质 | 级别 |
|---|---|---|---|
| 「刷新中」 | states.html:107（`.quota-when` 状态位） | 界面元素，无键，无既有键可复用 | Important |
| 「{n} 个实例」 | settings.html:111（`.panel-head .count`） | 界面元素，spec 未要求该 UI，待控制器裁决 | Suggestion |
| 「无公开余额接口」 | detail.html:123 | 复用既有 `panelUnsupported` ✓ | 无缺 |
| 「刷新余额」 | detail.html:127 | 复用既有 `cardRefresh` ✓ | 无缺 |

### 4. 越界检查

新增 24 键（`git` 对比 HEAD：+24/−0），无一涉及 priority routing / 闲时忙时 / 两档限制；`cardTierPeak`「忙时」`cardTierOffPeak`「闲时」在 HEAD 已存在（:65-66,133-134），本票未触碰。设计台 `add-route.html` / `route.html`（quota-router 屏）未取用任何文案。

### 5. 测试判别力（自测复现，非采信回执）

- D1 实为 `expect(enKeys).toEqual(zhKeys)`，`zhKeys`/`enKeys` 均 `Object.keys(...).sort()`；D2 另断言 `zhKeys === [...KEY_VALUES].sort()`（无游离键）与 `enKeys` 同。**非**「只断言非空/仅数量」。
- 变异 1（`instanceBroken` 已损坏→已损毁）：`instances-locales.spec.ts` RC=1，仅 `D3 > zh[instanceBroken]` 一条红，报文「在设计台文案里找不到」。
- 变异 2（en 删 `[KEY.instanceCancel]`）：vitest RC=1，D1/D2/D3 共 5 条红；typecheck RC=2，TS1360。
- 变异 3（en 加游离键 `instanceCancelExtra`）：typecheck RC=2，TS2551。
- 三处变异后均已 `cp` 还原，`cmp` 与原文件一致，`git diff --stat` 回到 93/1 行，无残留。

### 6. `KEY.description` 三点核实

① 来源真实：`settings.html:113` `<p class="panel-desc">每个实例对应一份订阅，凭据与阈值各存一份。同一家 provider 可以有多个实例。</p>`，属界面元素（非 notes），逐字相同。
② 断言不依赖旧值：`settings.spec.tsx:324` 用 `screen.getByText(zh[KEY.description])`（读常量）；`:791` 为 `expect(zh[KEY.description]).not.toBe(SHELL_TEXT_ZH[...])`。旧文案「余额轮播与 Provider 设置。」在 `src/` `tests/` `design/` 中已零命中。
③ 边界：design.md §文案键清单与 tasks 4.2 均未列 `description`，但设计台该屏已给出实例化后新描述、旧值在设计台不复存在，属**必要连带修正**（沿用 v0.4.0 `settingsHint` 先例口径），实现者已在回执点名；缺陷在 spec 未登记该项，须控制器补登一行而非回退实现。

### 7. 机械检查

Tests PASS（TC_RC=0、TEST_RC=0，42/1162）｜TBD/TODO/FIXME/HACK/XXX=0｜密钥模式=0｜Boundary：任务 4.2 无 `_Boundary:` 字段，实际改动限于 `src/client/i18n/index.ts` 与本票两个测试文件，溢出仅 `locales.spec.ts` +1 行白名单（`instanceCredentialKey` 两侧同值触发 L2，必要）｜Boundary audit：CLEAN｜RED 阶段：回执自称留档，本轮以三条变异自测替代验证，成立。

### 8. 整改要求（必须）

补齐「刷新中」：`KEY.instanceRefreshing` + `zh='刷新中'`（states.html:107）+ `en`（真翻译，如 `Refreshing`），并加入 `instances-locales.spec.ts` 的 `INSTANCE_KEYS` 使 D3 对账覆盖；总数变 25 键，`locales.spec.ts` 无需改动。可选：为 `settings.html:111` 计数键（`instanceCount`，`{count} 个实例`）给控制器裁决是否纳入本票。
