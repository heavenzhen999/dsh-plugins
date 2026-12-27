---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.3 成本面板实例弹窗改宿主弹窗
RC: 0
EVIDENCE: task-back/review-2.3b.md（本文件，读数全部在正文；不改代码，未落 .log）
---

窄范围复审：只判上一轮阻断项 R1 是否闭环、有无越界或回退，不重做全量评审。

## 1. 逐条验收（自己跑，不采信回执）

| # | 验收项 | 现状（自读代码/自跑命令） | 读数 | 判定 |
| --- | --- | --- | --- | --- |
| 1a | 宿主 `Tag` 只留 `tone` + children | `grep -rn "<Tag" src` 全包 4 处：`config-provider-card.tsx:312`（`tone="danger"`）、`:325`（`tone={TAG_TONE_OF_TIER[statusTier]}`）、`instance-dialog.tsx:200`（`tone={TAG_TONE_OF_TIER.red}`）、`:242`（同档）；逐处核末尾，无任何 `data-*` 属性 | 4/4 只带 `tone` + children，`data-` 零命中 | PASS |
| 1b | 钩子改挂包内 `span`（与 `<span data-head-part="dot">` 同形） | 首行：`<span data-head-part="broken">` 包 `Tag`、`<span data-head-part="kind" data-instance-kind=…>` 包 `Tag`；详情：`<span data-dialog-broken-badge>`、`<span className={css.kindSlot} data-dialog-kind-pill>`；`kindSlot`（`flex:none`+`margin-left:auto`）随钩子挪到承载节点 | 4 处钩子全在包内节点，承载形态与 `dot` 段一致 | PASS |
| 1c | 替身回真机形态、索引签名已删 | `tests/stubs/ui-primitives.ts:543`：`({ tone = 'outline', className, children }: TagPropsStub)`，`createElement('span', { 'data-tone': tone, className }, children)`；`TagPropsStub`（536-540）只有三个键，无 `[key: \`data-${string}\`]` | 逐键解构、无 `...rest`、无索引签名 | PASS |
| 1d | 替身改宽松（加 `...rest`）必须红 | 变异 A（见 §2） | RC=1，1 failed（唯一 × T2） | PASS |
| 1e | 生产钩子挂回宿主 `Tag`（替身保持真机形态）必须红 | 变异 B（见 §2） | RC=1，4 files / 17 failed | PASS |
| 2 | 四条纪律断言真咬人（T1/T2/C4d/M6） | T1/T2 见 `tests/host-primitives-surface.spec.tsx:24,36`；C4d 见 `config-provider-card.spec.tsx:276`；M6 见 `instance-dialog.spec.tsx:736`。逐条定向变异见 §2 的 T1/A/C4d/M6 行 | 四条各自被定向变异打红 | PASS |
| 3 | 10.6 同档判据在新观察面仍成立 | 真机 `lib/index.js:3290-3296` 的 `Tag` 由 `tone` 落 `data-tone`；`:3059-3064` 的 `StateDot` 由 `state` 落 `data-state`。用例取节点改为承载节点内层：`[data-head-part="kind"] [data-tone]`、`[data-head-part="dot"] [data-state]`、`[data-dialog-kind-pill] [data-tone]`、`[data-dialog-dot] [data-state]`；C4c 与 M5 仍是四档逐档（done/success、warning/warning、error/danger、idle/neutral） | 四档逐档断言在；黄改绿 3 红、红改灰 2 红（§2） | PASS |
| 4a | 实现者额外发现「评审漏了第 4 处」 | 属实：上一轮 R1 只列 card 两处 + dialog `kind-pill`，实际 `instance-dialog.tsx:199` 的损坏徽标 `data-dialog-broken-badge` 原也挂宿主 `Tag`；现已是 `<span data-dialog-broken-badge><Tag tone={…red}>`。变异 D（只回退该处）→ 3 红（D3×2 + recovery C1），与回执读数一致 | 属实且已整改，被存量用例守住 | PASS |
| 4b | 「自查 20 个替身渲染属性，删 6 处有读者的宽松面 + 9 处无读者标识」 | 数量口径无法逐条复核（整改前版本未入库，HEAD 里替身还是 2.2 前的旧版）；实质核过：真机 `data-*` 契约集（`data-tone` / `data-state` / `data-open` / `data-disclosure-row` / `data-expandable`）在现替身中**全部保留**；被删面逐一对照真机 `lib/index.js`：`Pill` 的 `data-active`（真机只落 CSS class）、`SettingsForm` 的 `data-host-form` / `data-host-form-footer`（真机 `div.form` 无 `data-*`）、`SettingsValueField` 的 `data-host-field-badge` / `data-settings-field-label`（真机 `label[htmlFor]` + `Tag tone="neutral"`）、`Button` 的 `data-host-button` / `data-size`（真机只落 class）、其余 `data-host-*`——**没有一处是真机契约**。`Pill` 的 `...rest`（真机 button 分支有）属替身收窄，不产生假观察面 | 删除面无真机契约；测试侧现存 `data-*` 逐条落点核查：或包内 JSX、或共享生产代码（`data-settings-field-row` / `data-settings-field-label` / `data-settings-reset`，`dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:329,346,358,499`）、或宿主真机属性；负向断言（`data-instance-dialog` / `data-host-tag` / `data-provider`）属预期 | PASS |
| 5 | 无回退（两处宿主 `Modal`、`Esc` 与遮罩各关闭一次、四档映射） | `add-provider-dialog.tsx:135`、`instance-dialog.tsx:284` 仍是 `<Modal>`（后者 `headless` + `className={css.sheet}`）；包内 `addEventListener` 仅剩 `visibilitychange` 两处（`sidebar-strip-panel.tsx:109`、`behaviors/store.ts:338`），无 keydown；M3（`:697`）、M4（`:708`）仍断言 `toHaveBeenCalledTimes(1)`；`TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 四档原值 | 三项全在，四档经变异复核 | PASS |
| 6 | 越界与机械项 | 本轮改动文件：`src/client/components/settings/config-provider-card.tsx`、`src/client/components/panels/instance-dialog.tsx`、`instance-dialog.module.css`、`tests/stubs/ui-primitives.ts`、`tests/host-primitives-surface.spec.tsx`（新）、三份 spec、`task-back/impl-2.3.md`——全在 `packages/dsh-cost-panel/**` 与 task-back 内；`dsh-plugin-shared` / `dsh-open-design-mcp` / `docs/**` / `scripts/**` 本轮零写入（其改动 mtime 属其他票）。`.only(`=0、`.skip(`=0、`it.todo`=0、`TBD`/`TODO`/`FIXME`=0 | WITHIN / CLEAN | PASS |

## 2. 变异自证（本评审自做，`cp → 改 → 跑 → cp 回 → md5 比对`）

复原核对：`md5 -q` 变异前 = 替身 `d10a7551…`、card `4f9f0c03…`、dialog `c2058a4d…`、status-tier `cc4354cd…`；三次复原后逐字相同。复原后全量复跑 = **79 files / 1995 tests 全绿，RC=0**。

| # | 变异 | 读数 | 结论 |
| --- | --- | --- | --- |
| A | 替身 `Tag` 加回 `...rest`（`TagPropsStub & Record<string, unknown>`，原样展开） | RC=1，1 failed / 1994 passed，唯一红 = `× T2` | T2 坚守形态，替身一旦放宽当场红 |
| T1 | 替身 `Tag` 不再落 `data-tone`（只渲 `className` + children） | RC=1，3 files / 9 failed，含 `× T1` | T1 守「有面」不是空断言 |
| B | 生产四处钩子全部挂回宿主 `Tag`，替身保持真机形态 | RC=1，4 files / **17 failed**：C1、C3、C4c、C4d、C18、C25、M5×4、M6、R5、详情段 2 例、损坏段 2 例、recovery C1 | 双向闭环：替身放宽（A）与生产回退（B）各有一道闸 |
| C4d | 只回退 `config-provider-card.tsx` 两处 | RC=1，3 files / 8 failed，含 `× C4d`（`slot` 为 null → TypeError） | C4d 咬生产落点 |
| M6 | 只回退 `instance-dialog.tsx` 两处 | RC=1，2 files / 10 failed，含 `× M6` + M5×4 | M6 咬详情落点 |
| D | 只回退详情损坏徽标（`data-dialog-broken-badge` 挂回 `Tag`） | RC=1，2 files / 3 failed：损坏段 2 例 + recovery C1；**M6 未红** | 第 4 处确被 3 条存量用例守住；M6 的 broken-badge 通则行在严格替身下不咬人（见 §4 S1） |
| E | `TAG_TONE_OF_TIER.yellow`：`warning` → `success`（黄改绿） | RC=1，3 failed：C4c（低于阈值）、M5（低于阈值）、D0「着色不再自造」 | 黄档两面对齐 |
| F | `TAG_TONE_OF_TIER.red`：`danger` → `neutral`（红改灰） | RC=1，2 failed：C4c（已耗尽）、M5（已耗尽） | 红档两面对齐 |

## 3. 越界与回退核对

- **越界**：WITHIN。本轮只写 `packages/dsh-cost-panel/**` 与 `task-back/impl-2.3.md`；共享包与 open-design 的改动由其他票/并行代理产生（mtime 与内容面均无 2.3 引用）。
- **回退**：无。两处宿主 `Modal`、`Esc`/遮罩「各关闭一次」、四档映射三项全部保持，且经 §2 变异复核。
- **未提交**：沿用任务纪律，本票无提交；`tasks.md` 2.3 复选框仍为 `- [ ]`，实现者未自行勾选。

## 4. 必修项

**0 条。** R1 闭环成立，无需再整改。

建议级（不阻断，交特性级校验/任务 2.4 一并处置）：

- **S1 · M6 的 `[data-tone][data-dialog-broken-badge]` 通则行在严格替身下不咬人**：变异 D 下 M6 为 0 红，实际拦截来自 D3×2 + recovery C1（钩子挂回后属性在真机不渲染，选择器恒空）。`impl-2.3.md` §10.3 称 M6 同时钉「kind-pill / broken-badge」两处，实际只钉 kind-pill。建议在损坏段渲染里改断言承载节点存在（`expect(itemOf(id).querySelector('[data-dialog-broken-badge]')).not.toBeNull()`），让 M6 自己也吃这一处。
- **S2 · R5 只修了一半**：`impl-2.3.md:30` 仍写「完整列表见 `logs/impl-2.3-red.log`」，而 `logs/` 下无任何 2.3 文件；§10.6 却称「R5 已随 EVIDENCE 段修正」。建议删掉该引用或把 65 条失败明细缩写进正文。
- **S3 · C4d/M6 的失败形态是 TypeError**：`querySelector(...) as HTMLElement` 后直接 `hasAttribute`，钩子缺失时先抛 `Cannot read properties of null`，不是带名的断言消息。可用 `expect(slot).not.toBeNull()` 先断存在性。
- **承接项仍在**（本轮未处置属允许，且在 CONCERNS 中未被抹掉）：R2 详情弹窗无可见关闭钮（`instance-dialog` 头段仍只有标题）、R3 `.sheet` 仍整块声明卡片皮（`instance-dialog.module.css:44-66` 底色/描边/圆角/阴影）、R4 新增弹窗壳变化、R6 M3 重复断言（`:703` 与 `:705` 仍同句）、R7 M1 portal 判别力、R8 `readoutTierOf` 落点、R9 `route-panel.tsx:546` 第三处自绘 dialog 仍在。

## 5. 一句话结论

R1 闭环：四处 `<Tag>` 只带 `tone` + children、钩子全在包内 `span` 上、替身收窄到真机三键且删掉索引签名；替身放宽与生产回退两个方向各自打红（1 红 / 17 红），T1/T2/C4d/M6 与黄改绿、红改灰四个定向变异全部命中，两处宿主 `Modal`、`Esc`/遮罩单次关闭、四档同档均未回退——放行。
