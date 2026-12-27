---
STATUS: DONE
VERDICT: APPROVED
TASK: 4.3 session-notification 配置页断言
RC: 0
EVIDENCE: task-back/review-4.3.md
---

# 任务 4.3 评审回执

评审对象：`tasks.md:232-238`（4.3 session-notification 配置页断言，_Requirements: 3.1, 7.3, 7.5, 8.2_）。
实现回执：`task-back/impl-4.3.md`（控制器代写；实现本体在工作树里）。
证据来源：自读实现与测试文件、自跑四包测试与 `check-repo`、自做三处变异；回执只作线索，不作证据。
变异纪律：`cp → 改 → 跑 → cp 回 → md5 比对`（实现文件本就带未提交改动，故不对其使用 `git checkout --`）。

## 裁决

**APPROVED。**

三组要求里两组有咬得住的判据：音量越界在去掉 `min/max` 后实测变红（首条正是越界用例），
"已保存值照实显示"在让事件行忽略草稿投影后实测变红（首条正是 `:354` 的偏离夹具）。
第三组「行关且启用字段为真」在本包**无承载对象**——本包配置没有插件级启用字段（`volume` + 三行 `{enabled}`），
与 `review-2.9/2.9b` 上报控制器的待裁决项 N3 是同一处，不重复裁决、不据此判 FAIL；
判据在有承载对象的 open-design 与其共享面上成立（见 §1.3）。

## 1. 逐条要求的证据

### 1.1 音量数字输入越界不落草稿；三行事件各带复位按钮（需求 8.2 / 4.1）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx:289` | 「越界 / 非十进制不落草稿 — 150 / 101 / -1 / abc / 0x10 / 1e3 都挡在保存之前（零写入、取值不变）」 | 逐个输入六种非法文本后点保存：`scope.mutateCalls` 恒 `toHaveLength(0)`，`scope.getSnapshot().value.volume` 恒为已保存的 `80`。判的是"不落草稿/不写盘"，不是"控件拒绝键入" |
| `…:303` | 「边界值 0 / 100 可落草稿并保存」 | 依次写 `[{op:'set',path:['volume'],value:0}]`、`…value:100`，`mutateCalls` 逐次 `+1`，快照取值跟着变（正对照：证明 289 的红不是"恒不写"的假绿） |
| `…:319` | 「草稿两端空白按 trim 口径解析 — `" 50 "` 保存写 `set 50`」 | `mutateCalls[0]` 全等 `[{op:'set',path:['volume'],value:50}]` |
| `…:417` | 「每个配置项都成为字段行：字段行数与复位按钮数相等（4 = 4），三行事件各一枚『恢复默认』」 | `[data-settings-field-row]` 4 个、`[data-settings-reset]` 4 枚；每枚文案逐字「恢复默认」；三个事件 kind 各能按 `role=group + 按钮名` 取到复位按钮 |
| `…:425` | 「默认态复位禁用；偏离态可点」 | 默认四枚全 `disabled`；改音量 + 拨开关后第 0 枚与 `completed` 那枚转可点，`question` / `approval` 仍禁用（逐行判，不靠总数） |
| `…:438` / `…:451` | 「点复位只改草稿：不写配置，控件回到默认态」/「音量行复位只改草稿」 | 夹具的 `user` 层刻意含该字段（真机上才会发 `unset`），点复位后 `mutateCalls` 仍为 0、控件回默认、复位按钮转禁用 |

### 1.2 停用态快照非空、取值等于已保存值（需求 7.5）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `settings.spec.tsx:269` | 「默认渲染 — 音量是宿主数字字段（`inputMode=numeric`），显示已保存取值，无任何写」 | `volumeInput().value === '80'`、`inputmode === 'numeric'`、`mutateCalls` 为零。**注意：夹具的已保存音量就是默认值 80，这条不能区分"读已保存"与"读默认"** | 部分 |
| `…:354` | 「已保存叶值偏离默认时照实显示 — `completed=false` 的开关为关，其余两行仍为开，复位可点」 | 夹具把 `completed.enabled` 存成 `false`（默认 `true`）：`completed` 开关 `aria-checked === 'false'`、另两行 `'true'`；`completed` 那枚复位可点、另两枚禁用。**这条能区分"读已保存"与"读默认"**，且三行同页对照 | PASS |
| 变异 C 复核 | 见 §2 | 让事件行忽略 `state.field(kind).text`（恒传默认值）后，`:354` 是首条红的用例 —— "已保存 → 渲染"这条路径有真实守护 | PASS |

### 1.3 行关且启用字段为真时的禁用与就地提示（桩喂「行关」）

本包无承载对象：`src/shared/config.ts` 的 `Config` 是 `volume` + 三行 `{enabled}`（`config.ts:97-99`），
没有 open-design 那种插件级 `enabled`；因此"把启用字段呈现为禁用态"在本包没有可禁用的对象。
该口径已由 `task-back/review-2.9.md` 的 F2 与 `review-2.9b.md` 的 **N3** 上报控制器待裁决（"补字段"还是"限定 traceability 范围"），
本票不重复裁决。判据落在有承载对象的包与共享面：

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx:328/345/356` | 行关三态（真/假/行开） | 启用开关 `disabled`、行内说明位文本、原文编辑区不被连带禁用 |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:383` | 「行级 `disabled` 同时作用到控件与复位按钮」 | 控件与复位按钮同时 `disabled` |
| `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:543` | 「回退分支没有写入通道但字段仍须可编辑：状态位取真」 | 不可用分支 `state.writable === true`（不整页只读） |

## 2. 变异复核记录

### 变异 A（指定）：把音量越界值放行——去掉校验

- 改了什么：`packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx` 的 `VOLUME_SPEC` 删掉
  `min: 0` 与 `max: 100`（数字字段不再有值域，越界与非法字面量全部落草稿）。
- 哪条红了：**2 条**，`settings.spec.tsx:289`「越界 / 非十进制不落草稿…」（首要目标）与
  `:550`「越界草稿给出独立原因，不复用范围说明」。读数 `Test Files 1 failed | 15 passed (16)`、
  `Tests 2 failed | 237 passed (239)`。
- 还原：`cp` 回备份，md5 回到 `1d841afb51df33d17c70b60376a93931`，session-notification 复绿（239 passed）。

### 变异 B：卡忽略已保存取值、一律回落 `CONFIG_DEFAULTS`

- 改了什么：同文件 `configValuesOf` 直接 `return structuredClone(CONFIG_DEFAULTS)`（不看 `state.value`）。
- 哪条红了：1 条，`settings.spec.tsx:379`「试听唯一入口 `previewKindSound(kind, { volume })` —— 只传音量」
  （夹具已保存音量 30，变异后传 80）。读数 `Tests 1 failed | 238 passed (239)`。
- 读法说明（重要）：**这不是"该组无判据"的证据**。事件行的开关渲染走 `state.field(kind).text`（共享 1.7 的草稿投影，
  由宿主模型从已保存快照派生），`value[kind]` 只喂字段行的 `value` 位与复位比较，所以"显示无视已保存叶值"的真实读面
  在 `text` 而不在 `configValuesOf`。在该真实读面上做等价变异即变异 C。
- 还原：md5 回到 `1d841afb51df33d17c70b60376a93931`，复绿（239 passed）。

### 变异 C：事件行渲染忽略草稿投影（`text` 恒传默认值）

- 改了什么：事件行的 `text={draft.text}` 改为 `text={String(CONFIG_DEFAULTS[kind].enabled)}`。
- 哪条红了：**6 条**，首条正是 `settings.spec.tsx:354`「已保存叶值偏离默认时照实显示」；其余 5 条为开关草稿、
  默认/偏离复位态、复位只改草稿、深路径 `unset` 与深路径 `set`。读数 `Test Files 1 failed | 15 passed (16)`、
  `Tests 6 failed | 233 passed (239)`。与 `review-2.9b` 记录的同一变异（"事件行 `text` 恒传默认值 → 6 failed，
  首条正是新增的夹具 B 用例"）读数一致。
- 还原：md5 回到 `1d841afb51df33d17c70b60376a93931`，复绿（239 passed）。

## 3. 发现的问题

### F1（Suggestion）音量行的「取值等于已保存值」缺一条偏离夹具

- 位置：`settings.spec.tsx:269`（断言 `'80'`，等于默认值）；`:289` 的夹具同样是默认 80。
- 证据：变异 B 下 `:269` 仍绿（读数 238 passed 中包含它）；本包唯一"已保存音量 ≠ 默认"的夹具是 `:379`（`volume: 30`），
  但那条断言的是 `previewKindSound` 的入参，不读输入框。
- 影响：不阻断（音量行的草稿路径由 `:277`「编辑只进草稿」从侧面守住——恒渲染默认值时该条会红），
  但"打开配置页时音量输入框显示已保存值"这一条没有独立判据。
- 建议：补一条 `makeScope({ ...structuredClone(CONFIG_DEFAULTS), volume: 30 })` 的用例，断言 `volumeInput().value === '30'` 且零写入。

### F2（Important，但属待裁决项的承接，不计入本票 FAIL）本票第 3 组在本包无承载对象

- 位置：`src/shared/config.ts:97-99`（配置只有 `volume` 与三行 `{enabled}`，无插件级启用字段）。
- 证据：`review-2.9.md` F2 与 `review-2.9b.md` N3 已把"需求 7.1/7.4 的插件级启用字段在本包不存在"上报控制器待裁决；本票与该处同源。
- 影响：4.3 第 3 组在本包不可执行（没有可禁用的启用字段）；实机不可达另由 `tasks.md:250`（4.5 第 11 项）登记。
- 建议：① 控制器就 N3 给出裁决——若"限定 traceability 范围"，则把 4.3 第 3 组标注为"本包无承载对象、由 open-design 承接"；
  ② 4.5 落盘时把"本包无启用字段承载对象"作为一条差异写入，而不只写"实机不可达"（现状 4.5 只登记了后者）。

### F3（Suggestion）回执的读数写错了文件数

- 位置：`task-back/impl-4.3.md` §2「`Tests 239 passed`（24 个文件）」。
- 证据：实测 `Test Files 16 passed (16)`、`Tests 239 passed (239)`；条数 239 正确，文件数应为 16（24 是 open-design 包的）。
- 影响：不影响结论；但读数被下游（4.4/5.x）引用时会对不上账。
- 建议：就地改为「16 files / 239 passed」。

### F4（FYI）越界判据是「不落草稿」而非「控件拒绝输入」

- 位置：`settings.spec.tsx:289`。
- 证据：宿主数字字段允许键入，红线在草稿与已保存值上（零写入 + 取值不变），并在 `:550` 由独立非法原因文案补足可读性。
- 影响：无——与需求 8.2 的可观察面（越界值不落草稿）一致，回执 CONCERNS 3 已说明。
- 建议：无。

## 4. 读数（自跑，原始计数）

基线（变异前）与收口（全部还原后）各跑一遍，读数一致：

| 命令 | 读数 | RC |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `Test Files 81 passed (81)` / `Tests 2040 passed (2040)` | 0 |
| `pnpm -C packages/dsh-open-design-mcp test` | `Test Files 24 passed (24)` / `Tests 302 passed (302)` | 0 |
| `pnpm -C packages/dsh-session-notification test` | `Test Files 16 passed (16)` / `Tests 239 passed (239)` | 0 |
| `pnpm -C packages/dsh-plugin-shared test` | `Test Files 23 passed (23)` / `Tests 323 passed (323)` | 0 |
| `node scripts/check-repo.mjs` | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 0 |

还原核对（逐字节）：`notifications-section.tsx` 的 md5 三次变异后都回到 `1d841afb51df33d17c70b60376a93931`，与改前一致。
本次评审只新增本文件，未改实现文件、未提交、未推送、未建分支。

## 5. 一句话

越界与"已保存值照实显示"两组判据都有真实守护（变异分别红 2 条 / 6 条，首条各自命中目标用例），
第 3 组在本包无承载对象（与 `review-2.9b` N3 同源的待裁决项，不重复裁决）——`APPROVED`，
另有三条非阻断建议（音量偏离夹具、读数文件数、4.5 差异条补"无承载对象"）。
