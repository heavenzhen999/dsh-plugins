# 任务 4.1 复审（整改后）· 成本面板配置页与运行期断言

- 复审对象：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 4.1 节（_Requirements: 3.1, 7.3, 7.5, 10.2, 12.1_）
- 上一轮结论：`task-back/review-4.1.md`（FAIL，唯一缺口 = 需求 7.5 的「非启用字段仍可编辑」在四包内无判据）
- 本轮结论：**PASS**
- 工作目录：`.dsh/worktree/worktree/auto-2f21200b`（复核时改动均未提交、未推送）

## 1. 结论

上一轮唯一的 FAIL 缺口已闭合，且闭合方式经得起反向验证：

- 共享面 `plugin-config-page.spec.tsx:317` 新增的 `state.writable === true` 断言，在我重打上一轮的「`writable` 与 `enabled` 相与」变异后**确实转红**（红在 `:317` 本身，不是被别的断言连带），还原后复绿。
- 成本面板新增的 G2d（`settings.spec.tsx:1238`）把「读已保存值而非默认值」变成了可判形态：把卡渲染的草稿文本换成字段默认值后，G2d **确实转红**（`900000` vs `300000`），还原后复绿。
- 回执补证已落：`impl-4.1.md:13` 含 `:317` 与 G2d；`impl-4.1.md:15` 含新增实例弹窗四条证据（`add-provider-dialog.spec.tsx:723/734/748/755`，我抽查了这四处，断言存在且指向宿主弹窗承载）；`impl-4.3.md:17` 文件数已改为 16。

本轮没有新增阻断项；新增两条不阻断的判据精度问题（见 §4 P1、P2），建议后续随 4.5 或下一票收口，不必回退本票。

## 2. 缺口 → 整改 → 复核（三段）

### 2.1 缺口：停用态下「非启用字段仍可编辑」无判据

上一轮实测：把 `plugin-config-page.tsx` 的 `writable: shell.writable` 改成 `writable: shell.writable && (value as { enabled?: boolean }).enabled !== false` 后，四包（shared 323 / cost-panel 2040 / session-notification 239 / open-design 302）**全绿**——即"插件停用把配置页整页锁成只读"这类回归没有任何测试拦得住。

### 2.2 整改（实现者已落，我逐条看过代码）

1. `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:317`：在「启用字段为假时仍按已保存取值成页」用例里新增
   `expect(calls[0]!.state.writable, '停用态下配置页被锁成只读（需求 7.5：非启用字段仍须可编辑）').toBe(true)`。
   夹具是 `makeScope({ snapshot: { value: { enabled: false, threshold: 42 } } })`（`:302`），即**真的**带 `enabled:false` 的停用态快照，不是拿默认值充数。
2. `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx:1238` 新增 G2d：`makeCtx({ scope: makeScope({ user: { refreshMs: 900_000 } }) })`（`:1240`），默认 300_000、已保存 900_000 刻意不同；断言页面非空（宿主保存键在）、`select.value === '900000'`（`:1249`）、`select.disabled === false`（`:1251`）。`makeCtx`（`:1131`）新增可选 `scope` 入参，不传时仍走 `makeScope()`，对既有 53 条用例零影响（本轮 settings.spec 54 条全绿）。
3. 回执补证：见 §1 第三点。

### 2.3 复核（本轮实测，不只读回执）

- **变异 A（复跑上一轮）**：`plugin-config-page.tsx:313` 改回 `writable: shell.writable && (snapshot.value as { enabled?: boolean } | undefined)?.enabled !== false`，跑 `tests/client/components/settings/plugin-config-page.spec.tsx` → **红 1 条 / 绿 27 条**，红的正是 `:317`：
  `AssertionError: 停用态下配置页被锁成只读（需求 7.5：非启用字段仍须可编辑）: expected false to be true`（`plugin-config-page.spec.tsx:317:73`）。
  还原（`cp` 回备份）后 md5 = `0ae8e23a283b678fbcef15a704c7f525`，与改前逐字节一致；复跑 28/28 全绿。
- **变异 B（G2d）**：把卡送给字段行的草稿文本换成默认值——`cost-panel-settings-card.tsx:305` 的 `text={refreshField.text}` 改为 `text={String(CONFIG_DEFAULTS.refreshMs)}`，跑 `tests/client/components/settings/settings.spec.tsx` → **红 3 条**，其中一条就是 G2d：
  `AssertionError: 停用态下读取的是默认值而不是已保存值（需求 7.5）: expected '300000' to be '900000'`（`settings.spec.tsx:1249`）；同文件另两条（`:702` W1、`:732` W1b）也红，说明「读默认值」这条回归在成本面板内被多处咬住，G2d 是其中第一道。
  还原后 md5 = `ef9dc2455d43acf35654cfcce29793eb`，与改前逐字节一致；复跑 54/54 全绿。

## 3. 变异记录

| # | 文件:行 | 变异 | 复跑范围 | 结果 | 还原核对 |
| --- | --- | --- | --- | --- | --- |
| A | `dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:313` | `writable: shell.writable` → `shell.writable && snapshot.value?.enabled !== false` | `plugin-config-page.spec.tsx` | **红 1 / 绿 27**，红在 `:317`（上一轮缺口处） | md5 `0ae8e23a…` 一致，复绿 28/28 |
| B | `dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:305` | 卡渲染的草稿文本 `refreshField.text` → `String(CONFIG_DEFAULTS.refreshMs)` | `settings.spec.tsx` | **红 3 / 绿 51**，含 G2d `:1249` | md5 `ef9dc245…` 一致，复绿 54/54 |
| B′（探边，不计入结论） | `cost-panel-settings-card.tsx:95` | 卡的 `refreshMs = savedRefresh ?? default` → `CONFIG_DEFAULTS.refreshMs` | `settings.spec.tsx` | **全绿 54/54**（该变量不进 select 渲染） | md5 一致 |

B′ 不红见 §4 P1：它说明 G2d 观察的不是 `state.value`，而是 `state.field().text`。这不是缺陷，而是这条用例判别力的真实边界，写进问题清单备查。

## 4. 问题清单（四字段）

### P1（Minor，不阻断）G2d 的「读已保存值」判据落在草稿文本上，不落在 `state.value` 上

- **位置**：`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx:1249`；被测路径 `cost-panel-settings-card.tsx:94-95`（`savedRefresh` → `refreshMs`）与 `:305`（`text={refreshField.text}`）。
- **证据**：把 `:95` 的 `refreshMs` 改成恒取 `CONFIG_DEFAULTS.refreshMs`，G2d 仍绿（变异 B′，54/54）。因为 `SettingsFieldRow` 的 `select` 只渲染 `text`，`value` 仅用于凭据「已配置」位与只读展示（`settings-field-row.tsx:11`，select 分支 `:335` 用 `value: text`）。
- **影响**：G2d 声称的「刷新频率取已保存值」成立，但取证链是「宿主模型草稿文本 ← 快照已保存值」，不是卡自己算的 `state.value`。若将来有人把取值改从 `state.value` 读、而草稿文本仍来自模型，G2d 照样绿——覆盖不到卡内这条回落变量（该变量目前在渲染面上不可观察，改写与否不影响行为）。
- **建议**：不必回退；在 G2d 注释里按实际取证链写明（「读数取自字段草稿文本，`state.value` 不参与 select 渲染」），或在 4.5 的差异登记里记一句。若要补强，用 `recordingCard` 式注入读 `state.value.refreshMs === 900_000`，不要改这条用例的现有断言。

### P2（Minor，不阻断）G2d 用例名「停用态快照」与夹具不符

- **位置**：`settings.spec.tsx:1238`（用例名）与 `:1240`（夹具）。
- **证据**：夹具是 `makeScope({ user: { refreshMs: 900_000 } })`——`status:'ready'`、`writable` 默认 `true`，快照里**没有** `enabled:false`；成本面板的配置字段表只有 `refreshMs`（`config-fields.ts:44-60`），本包配置面上不存在「启用字段」。
- **影响**：名字会让后续追溯者以为成本面板已覆盖「停用态快照」，与上一轮已确认的事实（本包无启用字段、需求 7.5 的停用位判据只在共享面）冲突；`:1251` 的 `select.disabled === false` 咬的是卡的 `disabled={!editable}`，不是停用位。
- **建议**：把用例名改为「已保存值非默认（900_000）：页面仍成页、读数跟已保存值、控件未被锁只读」，`:1251` 的注释同步改口径；「无启用字段」这一事实继续留在 `impl-4.1.md` CONCERNS 1 与 4.5 的差异登记里。

### P3（Info，沿用上一轮）需求 7.5 停用位判据全仓只有共享面一处

- **位置**：`plugin-config-page.spec.tsx:317`。
- **证据**：四包中带 `enabled:false` 快照的配置页用例只有这一条；成本面板、open-design、session-notification 的配置字段表里都没有启用字段。
- **影响**：停用态语义的护栏集中在一个包的一个用例上，改坏它的代价低（一条断言）。
- **建议**：接受现状即可（避免在无承载对象的包造假用例）；后续若有第二个包引入启用字段，再按包补齐，不要提前铺。

## 5. 原始读数（本轮复跑，还原后）

- `pnpm -C packages/dsh-plugin-shared test` → `Test Files 23 passed (23)`、`Tests 323 passed (323)`
- `pnpm -C packages/dsh-cost-panel test` → `Test Files 81 passed (81)`、`Tests 2041 passed (2041)`（较上轮 +1，即 G2d）
- `pnpm -C packages/dsh-session-notification test` → `Test Files 16 passed (16)`、`Tests 239 passed (239)`
- `pnpm -C packages/dsh-open-design-mcp test` → `Test Files 24 passed (24)`、`Tests 302 passed (302)`
- `node scripts/check-repo.mjs` → `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`，退出码 0
- 变异期间被改的两个源文件均已按备份还原、md5 与改前一致；`git status` 无本轮新增的源文件改动（只有任务原有改动与 `task-back/*.md`）。
