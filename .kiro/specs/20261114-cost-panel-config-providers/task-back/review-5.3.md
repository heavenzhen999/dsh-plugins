---
VERDICT: REJECTED
TASK: 5.3
RC: 0
EVIDENCE: task-back/review-5.3.log
---

## 结论摘要

- 门禁全绿（TC/TEST 1238/BUILD/LINT/FMT/REPO/STANDARDS 全 RC=0），实现方向正确：只读弹层、零可编辑控件、单「关闭」、关闭不写实例，越界与依赖面干净（`package.json` 未动）。
- **Important-1（断言覆盖面不足）**：「零可编辑控件」只断言 `input` / `textarea` / `select`。追加 `<div contentEditable>` + `<div role="textbox">` 后 **12 例全绿**（探针证明两元素确已进 DOM）——声明的 4 类可编辑面里有 2 类无断言。
- **Important-2（文案守卫缺失）**：把关闭按钮改成中文『关闭』字面量，**12 例全绿、oxlint 也放行**（仓内无 `dsh(no-hardcoded-text)` 规则）。说明行同一变异则转红（N4 哨兵生效）。即：当前代码合规，但破坏后无任何拦截。
- **Important-3（死键未收口）**：`instanceCredentialHint` / `instanceCredentialSave` 在 HEAD 即无生产消费面；本票废弃写入语义后更彻底——「只存本机」这句在只读面已不成立，「保存」键则是恢复写入按钮的现成锚点。清或写明，二者必居其一，当前两者皆无。
- 设计稿偏离（去保存钮、字段区只读）有裁决依据，`docs/limits/cost-panel.md` 的登记如实、无「后续票承接」冒领；仅一处引用表述不精确（见 Suggestion-2）。
- 需求 2.4 的强调色链路有效（变异 M-ACCENT 转红 2 例），但该实现落在 HEAD 既有代码（`095f41c`），本票补的是断言。

## 证据明细

### 机械检查

| 项 | 结果 |
|---|---|
| TC | `pnpm -C packages/dsh-cost-panel typecheck` → RC=0 |
| TEST | `pnpm -C packages/dsh-cost-panel test` → RC=0，45 文件 / 1238 例全过 |
| BUILD | RC=0 |
| LINT / FMT / STANDARDS / REPO | RC=0 / RC=0 / RC=0 / RC=0 |
| 单文件基线 | `credential-dialog.spec.tsx` 12 passed |
| TBD/TODO/FIXME/HACK/XXX | 改动文件 CLEAN |
| 硬编码密钥模式 | CLEAN |
| 组件内中文字面量（去注释） | CLEAN（`.tsx` 与 `.module.css` 均无） |
| Boundary | WITHIN：`credential-dialog_` + 挂载点 `cost-panel-settings-card.tsx` + `i18n/index.ts` + 两个 spec + `docs/limits/cost-panel.md`；未碰 panels/behaviors/routes/shared/tools；`package.json` 未改 |
| RED 相位 | VERIFIED（回执留痕 `7 failed / 5 passed` → `12 passed`） |

### 变异实测（自己动手，逐次还原）

| 编号 | 变异 | 结果 | 判定 |
|---|---|---|---|
| M-INPUT | 弹层内插入 `<input className={css.value} data-credential-input />` | RC=1，N1 / F1 转红 | PASS（指定变异符合要求） |
| M-ACCENT | 删 `.credButton[data-credential-missing='true']` 整块 | RC=1，E2 / E3 转红 | PASS |
| **M-EDITABLE** | 插入 `<div contentEditable>` + `<div role="textbox">` | **RC=0，12 例全绿** | **FAIL → Important-1** |
| **M-CLOSE** | `{t(KEY.instanceClose)}` → 中文『关闭』 | **RC=0，12 例全绿**；oxlint 同 RC=0 | **FAIL → Important-2** |
| M-HINT（对照） | `{t(KEY.instanceCredentialReadonlyHint)}` → 中文字面量 | RC=1，N4 转红 | PASS（对照证明 M-CLOSE 非环境问题） |

M-EDITABLE 的排除性证据：临时探针测试实测该 DOM `[contenteditable]` 1 个、`[role="textbox"]` 1 个，同时 `input, textarea, select` 0 个——变异确已生效，全绿只因断言未查这两类。探针文件已删除。

className 断言非恒真：`dialogCss['closeButton'] = "_closeButton_7e6327"`（与 DOM 一致）、`cardCss['credButton'] = "_credButton_f4346a"`，取值非空。

### 还原证明

三次变异（含对照）全部原样还原后：

- `git diff --stat HEAD -- packages/dsh-cost-panel/src` → 仅 `i18n/index.ts`（+9）与 `cost-panel-settings-card.tsx`（+30），两者即实现者原有改动，无我引入的残留。
- `git status --porcelain -uall` → 与评审开始时逐行一致（4 个 `M` + 4 个 `??`，无新增、无删除、无删除过的探针）。
- 还原后复验：TC2=0 / TEST2=0（1238）/ LINT2=0 / FMT2=0。

### 逐项核对

- **只读语义**：`credential-dialog.tsx:53-83` 无任何输入控件、无保存按钮、`onClose` 之外无回调；F1/F2 断言关闭后 `updateInstance` 计数 0 且载荷为空。缺的只是断言覆盖面（Important-1）。
- **需求 2.4 强调色**：`.credButton` 基规则 `color: var(--dcp-muted)`，`[data-credential-missing='true']` 覆盖为 `--dcp-accent`，`:root` 里 `--dcp-accent: #2563eb`（真实 hex）。强调色在 credButton 规则里恰好出现 1 处（E3 用计数断言守住）。
- **文案**：说明行与关闭均取 `KEY`，zh/en 齐备，en 无 CJK 且为真翻译。两键被排除在 D3 逐字对账之外，理由已写在 `instances-locales.spec.ts` 的注释里（设计台画的是「输入 + 保存」形态，无对应文案可对账）——该理由成立，且 D1/D2 键集一致与 en 真翻译仍覆盖两键。
- **设计稿对照**：宽 360（N7 断言 `.sheet` 的 `width: 360px`）、头/体/脚三段齐全，头部 `padding:14px 16px 12px` 与 `credential.html` 逐字相同；`.value` 高 36px / 圆角 6 / 等宽字距沿用设计稿 `.input` 几何，底色由 `--surface` 退到 `--bg` 并已在 CSS 注释里说明理由（不可编辑语义）。去保存钮、字段改只读均对得上裁决。
- **limits 条目**：写明「需求 2.7 的『显式确认后保存』在本 spec 不实现」+ 替代口径（凭据一律从 DSH 模型配置的 Provider 部分取，与 `credentials.ts` 解析链同源）+ 不修理由（持久化属宿主职责，插件自建写入通道会形成双口径），并点明「补 `ctx.remote.credentials` 不属本包待办」。无「由后续票承接」类冒领，与 tasks.md 中确无承接票一致。

### 死键结论（**给结论，未改**）

`instanceCredentialHint`（zh「从服务商控制台获取。只存本机，不进日志、不回传浏览器。」）与 `instanceCredentialSave`（「保存」）在本票**应当清掉**，理由：

1. `instanceCredentialHint` 描述的能力（本机存放、不进日志）在本面板已不存在——面板不存任何凭据值，该句对只读弹层是事实错误；
2. `instanceCredentialSave` 正是裁决取消的那件事，留着它就是「把保存按钮加回来」最顺手的锚点，与 limits 里「不实现写入」的口径互相矛盾；
3. 两键在 HEAD 上已无生产消费面，不属于「以后会用到」。

若清，改动面**不止** `KEY` / zh / en / 键集守卫四处，还有两处易漏：

- `tests/client/i18n/instances-locales.spec.ts` 的 `INSTANCE_KEYS` 列表（第 72、73 行）；
- **`tests/client/components/settings/credential-dialog.spec.tsx:191` 的 N5**：`for (const name of [zh[KEY.instanceCredentialSave], zh[KEY.instanceConfirm], '保存'])`——删键后该项为 `undefined`，`queryByRole('button', { name: undefined })` 等价于不限名，会匹配到关闭按钮而使 N5 恒红。清死键时必须把它改成字面量 `'保存'` 或去掉该项。

若控制器决定不清，则必须在 `docs/limits/cost-panel.md` 该条或 `i18n/index.ts` 的键注释里写明「两键为设计台遗留、现无消费面」——当前两者皆无，故判 Important-3。

### Findings 汇总

1. **Important** — `tests/client/components/settings/credential-dialog.spec.tsx:124-133`（N1）与 `:323`（F1）只查 `input, textarea, select`；缺 `[contenteditable]` 与 `[role="textbox"]` 断言，与模块头「没有任何可编辑控件」的声明不符。整改：两处选择器扩为 `'input, textarea, select, [contenteditable], [role="textbox"]'`，并保留「弹层为根」的收窄查询。
2. **Important** — 关闭按钮文案无守卫（`credential-dialog.tsx:78`）：M-CLOSE 变异全绿。整改：给关闭按钮加哨兵 t 替身断言（与 N4 同法），使硬编码中文转红。
3. **Important（裁决点，评审未改）** — 死键 `instanceCredentialHint` / `instanceCredentialSave`：清（并同步 5 处，含 N5）或在 limits/注释中写明，二者择一。
4. **Suggestion** — `docs/limits/cost-panel.md` 把 `R-1-HS-CFG-6` 概括为「明文不进配置」，该条款实为「凭据字段不得进日志、错误响应与明文落盘」（`docs/standards/1-host-配置与设置.md:64`）。改为引其准确名称。
5. **Suggestion** — `credential-dialog.module.css:63` 的 `.body` `gap: 12px` 与设计稿 `credential.html` 的 `gap:10px` 不同（其余几何逐项一致），要么改 10px、要么在注释里注明。
6. **Suggestion** — 弹层有 `role="dialog"` 但无 `aria-modal`、无 Esc 关闭、无焦点管理；设计稿与需求均未要求，属可访问性增量。
7. **FYI** — 需求 2.4 的入口强调色实现（`credButton` / `data-credential-missing` / accent 规则）来自 HEAD 既有提交 `095f41c`，本票提供的是断言而非实现；交叉覆盖关系已记录，不算范围漂移。

### REMEDIATION（接受前必需）

1. 补 N1 / F1 的 `[contenteditable]` 与 `[role="textbox"]` 断言，复跑 M-EDITABLE 须转红；
2. 给关闭按钮加 i18n 哨兵断言，复跑 M-CLOSE 须转红；
3. 死键二选一并落地（清则同步 5 处含 N5；不清则写明）；
4. 两条 Suggestion 建议同批顺手改（第 4、5 条为一行改动的量级）。

### SUMMARY

只读语义与裁决口径实现正确、门禁全绿，但「零可编辑控件」与「关闭文案取 i18n」两项声明各有一半断言缺口（变异实测仍全绿），死键亦未收口——补齐三处后端可 APPROVED。
