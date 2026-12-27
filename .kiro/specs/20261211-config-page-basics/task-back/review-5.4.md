---
STATUS: REVIEWED
TASK: 5.4 集成验收与零命中总核对
VERDICT: APPROVED
EVIDENCE: task-back/review-5.4.md
---

## 变更摘要

第 1 轮整改复评通过。两条阻断项已按真机语义修掉并各自具备失败可能：

1. 假 cordis ctx 重写为「`effect` 立即执行 setup、**只留存** disposer」（`integration-save.spec.tsx:268-272`），
   `on` 按事件名入表且可精确摘除（`:273-281`），路由注销留计数（`:251-257`），
   `emit` 只触发该事件的监听器（`:290-292`）——`enabled` 门控「假 → 0 个工具」（`:641`）与
   「两条路由始终在」（`:642`/`:677`）从此可失败。
2. 宿主 `SettingsForm` 替身删除真机没有的 `data-*`（`tests/stubs/ui-primitives.ts:391-411` 现为无属性 `div`），
   spec 改为按「保存 / 保存中…」文案定位保存键、`parentElement` 取页脚（`:392-412`），
   「失败文案在保存键左侧同一行」仍稳定成立（页脚子节点 `[p, button]`）。
3. 模型侧补重入闸、`try/catch`、`finally` 收口，`saving` 中间态未被挤掉（保存中用例仍断言同一枚键的文案）。

机制读数（本轮自跑）：新 19 例 RC=0；全包 485 例 RC=0；typecheck RC=0；`fmt:check` RC=0。
门控负例（`toolsEnabled` 恒真 → `liveTools()` 期望 `[]` 实得 5）日志在 `/tmp/t54-fix-mutation.log`（RC=1），
我另按结构核实：`effect` 不再自动调用 disposer，门控一旦删除，`:641` 必然红。

剩余仅为 Suggestion 级（替身一处小偏差、两处脆性、一处恒真断言），不阻断验收。
第 0 轮的 REJECTED 与两条 Critical/Important 已被本轮修掉，不再重复记录。

## 证据明细

### 1. 机械检查

| 检查 | 命令 / 来源 | 读数 |
| --- | --- | --- |
| 新用例（本轮自跑） | `pnpm -C packages/dsh-figma-mcp exec vitest run tests/client/components/settings/integration-save.spec.tsx tests/client/components/settings/zero-hit.spec.ts --maxWorkers=1` | RC=0，2 文件 / 19 例（`/tmp/rev54-r2-tests.log`） |
| 全包回归 | 复用 `/tmp/t54-fix-test.log`（start 15:52:45，晚于 spec 末次编辑 15:52:41） | 20 文件 / 485 例全过 |
| typecheck | `/tmp/t54-fix-typecheck.log`（`$ tsc --noEmit`，无输出；15:52:49） | 通过 |
| 格式 | `pnpm fmt:check`（本轮自跑） | RC=0，724 文件（`/tmp/rev54-r2-fmt.log`） |
| 服务端源码已还原 | `git diff src/index.ts` | 只有组合根注释改词，`toolsEnabled` 原样（`:190`） |
| 占位 / 禁用标记 | grep 新 spec 与替身 | `TBD/TODO/FIXME` 0、`.skip/.only/todo` 0、密钥字面量 0（`password` 命中是替身里既有的 secret 字段，非凭据） |
| 边界 | `git status --porcelain` | 4 改 + 4 新增，全在 `packages/dsh-figma-mcp/` 与 spec 的 `task-back/` |
| 零命中 | 第 0 轮已对 `src` 28 文件逐项复扫（8 项全 0、正向对照在）；本轮未改 `src` 语义 | 维持 |

### 2. 复核重点（逐条）

| 重点 | 结论 | 依据 |
| --- | --- | --- |
| ① 负例自证是否真做过 | 真做过（红在门控断言，非注释） | `/tmp/t54-fix-mutation.log`：`AssertionError: expected ['figma_delete', …] to deeply equal []`，`❯ integration-save.spec.tsx:633`。该日志 start 15:52:18，早于 spec 末次编辑 15:52:41；但现版同一断言在 `:641`，且 `effect` 只留存 disposer（`:268-272`），删门控必然红——能力按结构成立，见 Suggestion 3 |
| ② 门控删除时本文件能否真红 | 能 | 原「立即调 disposer」的坑已移除；门控删掉后 `syncTools()` 在 setup 注册的 5 个工具不再被当场摘除，`:641` 期望 `[]` 实得 5 即红（与日志一致）。`:642` 路由注册若缺席即红；`:643`/`:678` 若 disposer 被自动/提前调用即红；`:682-683` 显式 `dispose()` 反证「此前从未收拢」 |
| ③ 替身是否仍挂真机没有的属性 | 已删净 | 全包 grep `data-host-form` 零命中；真机只有 `css.form` / `css.footer`（`lib/index.js:6732,6741`）；`footer()` 取 `saveButton().parentElement`（`:407-412`），失败文案左邻断言 `:563` 仍成立，19 例 RC=0 |
| ④ 重入闸 / try-catch 是否挤掉「保存中」 | 未挤掉 | 替身 `save()` 在 `await mutate` 前 `saving = true; publish()`，`finally` 才收口（`ui-primitives.ts:489-513`）；`:528-535` 仍在保存中断言同一枚键文案 `保存中…`、页脚恰 1 枚键、全页承载该文案的按钮恰 1 枚、文案恰 1 处 |
| 失败位清零口径 | 与真机一致（三处动作） | 真机 `stage()` / `discard()` 清 `failed`（`lib/index.js:7150,7052`）；替身 `edit` / `resetField` / `discard` 同款；`:571-577` 新增「再编辑即清失败位」断言 |

### 3. FINDINGS（无 Critical / Important）

#### S1 · Suggestion · 替身 `save()` 未复刻真机「保存开始清失败位」

真机在保存开始时 `this.failed = false`（`lib/index.js:7070`）；替身 `save()` 只在 `edit` / `resetField` /
`discard` 清（`ui-primitives.ts:463-484`）。当前无用例覆盖「失败后不编辑直接原地重试」，不影响本票任何断言；
若后续补该用例，需先补这一行，否则替身会把失败文案多留一个「保存中」周期。

#### S2 · Suggestion · 「同一枚键」的断言恒真

`integration-save.spec.tsx:534` 的 `expect(saveLike[0]).toBe(saveButton())` 里 `saveButton()` 正是
从 `saveLike` 同一集合里取的，恒真。要证明「同一个按钮改文案、不是换了一枚」，应在点击前留存该节点引用，
保存中再与当前节点比对（`:496`/`:528` 已能防第二枚键，缺的是节点同一性）。

#### S3 · Suggestion · 负例日志早于末次编辑

`/tmp/t54-fix-mutation.log`（15:52:18）与 spec 末次编辑（15:52:41）之间隔了一次改动。门控能力我已按结构核实，
但流程上「RED 落盘」应在末次编辑之后重跑一次，避免日志与代码不同版。

#### S4 · Suggestion · 两处脆性（第 0 轮已提，未采纳，非阻断）

`zero-hit.spec.ts:62` 硬编码 `toHaveLength(28)`（`src` 新增任意文件即红，防空扫已由 `:64-65` 正向对照承担）；
`integration-save.spec.tsx:59` 仍用 `process.cwd()` 定位包根（从仓库根以绝对路径跑单 spec 会 ENOENT），
同批 `zero-hit.spec.ts:20` 用的是 `import.meta.url`。

### 4. 轮次记录

- 第 0 轮：REJECTED（Critical：假 ctx 立即调 disposer 使门控「假」半截与「路由始终在」不可失败；
  Important：`SettingsForm` 替身挂真机没有的 `data-*`）。本轮两项均已修复并复验。
- 第 1 轮：APPROVED（仅剩 Suggestion 级）。
