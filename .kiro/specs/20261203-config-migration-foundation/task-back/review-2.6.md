---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.6 open-design 结构与偏差修正
RC: 0
EVIDENCE: task-back/review-2.6.md
---

## 结论

实现与 tasks.md 2.6、requirements 2.3 / 4.1 / 7.1 / 7.2 / 7.4 / 9.1–9.4 / 9.8、design「dsh-open-design-mcp 配置卡」一致；六条重点取证项均以读码 + 变异自证落地。**阻断项 0**。两条承接项须在特性级 GO 之前由 spec 层裁决（见文末），不计入本票。

## 1. 机械读数

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | RC=0，**20 files / 248 tests 全绿**（与实现者自报一致；变异复原后复跑同值） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | RC=0（`$ tsc --noEmit` 无输出） |
| `.only` / `.skip` / `it.todo` | 0 命中（src + tests） |
| `TBD|TODO|FIXME|HACK|XXX` | 0 命中（src + tests） |
| 密钥形态 | 0；唯一命中 `tests/behaviors/probe.spec.ts:272` 是既有负向夹具（`'do-not-log-this-value'`），非本票文件 |
| 边界 | 本票 20 个改动文件全在 `packages/dsh-open-design-mcp/**`；`README.md` 三处属配置页机制叙述就地改（可接受，3.2 另收口）；`.kiro/**/tasks.md`、`design.md` 的改动不含 2.6 行（`git diff tasks.md` 只命中一条 `_Depends`），非本票；其余包为并行代理 |
| RED 证据 | `logs/impl-2.6-red.log` 存在，RC=1、5 failed files / 36 failed tests（235 总数）；失败项逐条对应 2.6 判据（三段、字段行化、保存入参、测试草稿、三条重拉、词条分组），非无关红 |
| 真宿主对照 | `node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/index.js`：`SettingsForm` 文档明写 “offers no discard control”，footer 只有失败文案 + 保存键；`SettingsFormModel.plan()` 只含 staged 项且跳过与已保存同值项、`save()` 前置 `!writable` 拒绝 |

## 2. 判据 → 实现位 → 用例

| 判据 | 实现位（读码确认） | 用例 |
| --- | --- | --- |
| 三段恰三处、顺序参数→验证→状态、不加段标题（9.1） | `open-design-mcp-settings-card.tsx:258/302/313` 三个 `<section data-config-section>`；`styles.head` 的 `<h3>` 在段外 | settings-card「恰有三段，顺序固定…」「段内不加段标题」 |
| 测试与状态分两行；结果仅点后出现（9.2） | 验证段 `data-verify-row` + `ProbeResult` 兄弟；状态段 `data-status-row`；`probe-result.tsx:126` `probe===null` 返回 null | settings-card 两条；probe-result「未点测试时没有结果行」 |
| `enabled` / `rawConfig` 进 `FIELDS` 由宿主字段行承载（2.3、8.1/8.2） | `fields.ts` 只导出 `kind/field/labelKey/hintKey/defaultValue`；卡两处 `SettingsFieldRow`；标签实际由 shared `settings-field-row.tsx:315/332/344` 产出 `data-settings-field-label` | settings-card「两个字段各成一行…卡内没有自绘字段标签」（2 行 / 2 标签 / 2 复位 / 1 textarea / 0 input / 2 shell）；register 同判据 |
| 卡内无自绘字段容器与控件样式 | 卡无 `<label>`、无 textarea/input；CSS 只剩布局 + 结果区 + 状态徽标（`.badge/.dot` 归 2.7） | probe-result-css 14 条类名判据 |
| 保存只写原文、未编辑 `enabled` 不入参（7.2） | 保存唯一入口是宿主 `SettingsForm` footer → `actions.save()`；卡无保存键（`commit` 只服务「清除」） | register「只改原文时保存入参只有 rawConfig」（`ops[0]` 逐字等于 `[{set,'rawConfig'}]`）「保存后启用字段取值不变」 |
| 启用字段独立成行带说明、不与保存同排（7.4） | `ENABLED_FIELD` + 参数段独立 `SettingsFieldRow`；清除键在隔壁 actionRow；保存键在卡外 footer | parameters-section「启用字段独立成行、带说明」「两个字段都在参数段内…不与清除同排」 |
| 测试以草稿发起（9.3） | `runTest(draft)` → `card-api.postTest(body)` 把草稿原文作请求体（空草稿保持空体） | settings-card「点测试把编辑区当前草稿作为请求体」、register 同判据（`body === draft`）、card-model 两条 |
| 失败只写结果区、不写配置、不回填状态（9.4、9.8） | `runTest` 只 `publish({probe,busy})`；不碰 `status`/`commit` | settings-card「测试失败只更新结果区…」「状态读数不被测试结果替换」；register 断言 `ops` 为空且快照逐字段不变 |
| 打开/保存/启用/清除各重拉一次（9.8） | 挂载 `useEffect`；`saving` 真→假；`editEnabled`；`clear()` 的 `finally` | parameters-section 启用 1→2、清除 1→2；register 保存 `before+1` |
| 每项带「恢复默认」、默认态禁用（4.1） | shared `SettingsFieldRow` 常驻复位；文案取本包字典 `buttonReset`（zh 逐字「恢复默认」，en `Restore default`） | settings-card 默认态 2 枚全禁用 / 偏离态可点；register 计数 |

**「所有 label 带 `data-settings-field-label`」的来源核查**：卡内零 `<label>`、零 `<textarea>`、零 `<input>`（`settings-card.spec.tsx:235-244` 全页计数）；标签由 shared 行对 `boolean`/`multiline` 的 `nativeFieldOf` 产出（行 315/332/344），**不是卡内另造一套**。变异 B（把 `rawConfig` 改回自绘 `<label>`+`textarea`）令 20 条用例红，判据有判别力。

## 3. 变异自证（只在本包；`cp → 改 → 跑 → cp 回 → md5 比对`）

复原后 md5：`open-design-mcp-settings-card.tsx = 9449f167da46d57884ff50dca020bfe6`、`client/index.ts = a3da9422a3ce3d0b70c877d93703b8c1`；复跑基线 20/248 绿、typecheck RC=0、`git diff --stat` 与本票开工前逐字相同。

| # | 变异 | 实测 | 判据是否咬住 |
| --- | --- | --- | --- |
| A | 状态段挪到参数段之前 | RC=1，**4 failed**（「恰有三段，顺序固定…」「测试按钮与状态展示分两行」「两个字段都在参数段内…」「状态段带徽标与状态点」） | 是（顺带暴露用例弱点，见 5.3） |
| B | `rawConfig` 改回自绘字段 | RC=1，**20 failed** | 是 |
| C | 保存顺带写 `enabled`（编辑原文时同时 `edit('enabled', false)`） | RC=1，**2 failed**（「只改原文时保存入参只有 rawConfig」「保存后启用字段取值不变」） | 是 |
| D | 测试改读已保存值（`runTest(saved.rawConfig)`） | RC=1，**2 failed**（settings-card / register 草稿入参两条） | 是 |
| E | 去掉保存落定后的重拉 | RC=1，**1 failed**（register「保存落定后重拉一次状态读数」） | 是 |
| F | 去掉清除后的重拉 | RC=1，**1 failed**（parameters-section 清除计数） | 是 |
| G | 去掉启用后的重拉 | RC=1，**1 failed**（parameters-section 启用计数） | 是 |
| H | `index.ts` disposer 换 NOOP（复核实现者自报） | RC=1，**1 failed**（client-index「disposer 真卸条目…」） | 是，自报属实 |

注：首轮 C 的写法是把 `enabled` 以「与已保存同值」预置进草稿——真宿主 `plan()` 会跳过同值项，故改用「stage 一个不同值」的写法（上表 C），红点才落在真实语义上。

## 4. 三处取舍的判断

**① 折叠/展开态整体删除 —— 成立。** tasks.md 2.6「三段顺序固定…不增不减」+ 可观察「三段各一处」+ design「三段顺序由渲染树文档顺序保证…无段标题」与 SC-02 核对要点⑤，都要求三段常驻；折叠态无法同时满足「段数恰为三」。9.1–9.8 无一条依赖折叠入口；列表回退位由宿主 `view==='summary'` 一行摘要承担（shared `PluginConfigPage`）。旧折叠用例与展开步骤已就地改写，`src/client` 内 `折叠|展开` 只剩 chips 语义（`probe-result.tsx:10/30`），无悬挂引用。**不丢 9.x 可观察行为。**

**② 保存前本地校验取消 —— 8.2「越界不落草稿」仍成立。** 证据链：`shared/settings/config-field-specs.ts:132-166` 的 `parseDraft` 对越界数字、非十进制字面量、未登记枚举、非法布尔返回 `undefined` → 宿主 `plan()` 把该项记成 `{field}`（无 op，`lib/index.js` 同段）→ `shell().invalid` 为真 → 宿主 `SettingsForm` 的 `blocked = !dirty || invalid || saving` 禁用保存 → 零写入，且 `field()` 报 `invalid` 由字段行显示 `fieldInvalid`。本页两字段是 `multiline`（恒 `set`）与 `boolean`（Switch 只会给 `true`/`false`），**本包无「越界」值域**，删除本地 JSON 校验不改变 8.2。附带行为变化：非法 JSON 现在可被保存（随后状态段 `unparsed` 给修法），design 的 Error Handling 只约束数字/枚举越界，需求侧无禁止条款 —— 判为规则面可接受（见 5.6 FYI）。

**③ 测试草稿只到请求入参面 —— 不是本票偏差，但是真缺口，按 Important 承接。** 读码：`src/routes/test.ts` 明写「请求体不参与判定」，`probeOrFallback` 取 `deps.readers.getResolved().parsed`（已保存配置），只 `readJsonBody` 排空。故「改草稿 → 点测试」得到的是旧配置的结果。但 design 的 Requirements Traceability 把 9.1–9.8 归到「open-design 配置卡、`card-model.ts`、`card-api.ts` / `postTest(body)`」，Modified Files 不含 `routes/test.ts`；任务 2.6 的可观察判据也只写「入参等于草稿」。**故不判 2.6 越界/未完成**；冲突在 spec 层（9.3 的语义 vs design 的文件面），按 kiro-review「已批准 spec 在正确性关键处含糊 → 上报」处理，见承接项 1。

## 5. 2.5 承接项与边界

1. **宿主保存生效、自绘保存键去掉（6.2 底部只有一枚保存）— 闭合。** 卡内无保存键；真宿主 `SettingsForm` 只渲染失败文案 + 保存（源码注释 “offers no discard control”），`onDiscard` 只在卸载时丢草稿；register.spec 用真注册点 + 真共享页 + 宿主表单点「保存」得到 1 条 op。
2. **`registerSettingsCard` → `registerConfigPage` 改名 — 同步。** 导出与 `src/client/index.ts`、`register.spec.tsx` 调用点一致；包内 `registerSettingsCard` / `ConfigCardDeps` / `PLUGINS_SETTINGS_CARD_ORDER` 0 命中。
3. **disposer 判别用例 — 真能咬住。** 变异 H 得到 1 红（自报属实）：fake `slots.inject` 返回会清条目的注销函数，effect 不返回它就红。
4. **两次 `get(NS)` 保留 — 理由成立，但「已实测同 form」未复核。** design 把 `get` 放进注册器（`Binder->>Forms: get 命名空间`），清除通道仍按 HEAD 既有路径在 `index.ts` 取同一 scope；本 worktree 内 `configForms` 服务不在已装包中（`grep -r configForms node_modules` 无命中），无法复核「宿主按 entryId 缓存」这一前提。行为与 HEAD 一致，保留可接受；结论应按「未复核」记账。
5. **停在业务外的观察**：`clear()` 直接 `commit` 写盘属 HEAD 既有行为（`git show HEAD:…settings-card.tsx:234` 同形），不是 2.6 引入；与 6.1 的张力早已存在，不在本票裁决面。

## 6. 必修项

**阻断：无。**

**承接（不计入本票，须在特性级 GO 前落其一）**

1. **[Important] 需求 9.3 / SC-02 核对要点④ 的服务端半区未兑现**：`POST /test` 忽略请求体、按已保存配置探测。二选一：①补一张票（design 加 `routes/test.ts` 到修改面）：有 body 时 `parsePastedConfig(body)` → `deps.probe`，空体保持现行为；②改 9.3 与 SC-02 ④ 的措辞为「入参面」，并在 `docs/todo/` 登记该差异。在此之前不得宣称「测试用草稿值」在用户可观察面成立。
2. **[Important] 2.5 承接项④的「同一只 form」结论未复核**：本 worktree 无 `configForms` 提供方，无法验证按 entryId 缓存；回执应记「未复核」而非「已实测」，或在能起宿主的会话里补一次实测。
3. **[Suggestion] 「状态段不在参数段之前（文档顺序判据）」用例判别力为假**：它按位置解构 `[parameters, , status]`，段序交换后两个变量各自指错节点，实测变异 A 下该用例仍绿。改为按 `data-config-section` 取节点再比 `compareDocumentPosition`，或删除以免留一条永远绿的「顺序」断言。
4. **[Suggestion] `FIELDS` 与卡内两行只同源不同构**：往 `FIELDS` 加第三项而忘记加行时无用例会红；可补「渲染行数 === `FIELDS.length`」。
5. **[FYI] `hintPasteShort`（窄屏短提示）随折叠态一并删除**：SC-02 未要求该变体，旧 `card-mobile.html` 属聚合 Tab 设计，判为可接受；如移动端仍需短文案，在 3.x 另补键。
6. **[FYI] 保存前 JSON 校验取消带来可见行为变化**：非法 JSON 可保存，随后状态段转 `unparsed` 并给修法。design 未把它列为硬契约，建议在 `docs/todo/` 或 3.x 备注一句，避免验收时被当成回归。
