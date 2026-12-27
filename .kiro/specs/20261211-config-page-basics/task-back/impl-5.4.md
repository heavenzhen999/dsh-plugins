---
STATUS: READY_FOR_REVIEW
TASK: 5.4 集成验收与零命中总核对
RC: 0
EVIDENCE: task-back/impl-5.4.md（本文件「证据明细」节）
---

## 变更摘要

1. 新增 `tests/client/components/settings/integration-save.spec.tsx`（10 例）：卡 → `registerConfigPage` → 共享包装 + 宿主 `SettingsForm` → 写通道 → 服务端 `apply` 门控走同一条链，覆盖草稿四项、验证三态（含失败分支）、假→真保存后 5 工具重挂、整页 DOM 无二级入口。
2. 新增 `tests/client/components/settings/zero-hit.spec.ts`（9 例）：检索面固定 `packages/dsh-figma-mcp/src`（28 文件，不含 `tests` / `lib`），八项逐项零命中，另带文件数与正向对照防空扫。
3. 修票 5.1 遗留缺陷：`src/client/components/settings/card-api.ts:30`、`src/index.ts:6` 两处注释仍含「测试连接」，按 5.4 的零命中面改写为「测试」（见 CONCERNS）。
4. 补 figma 测试替身（`tests/stubs/ui-primitives.ts`）：宿主 `SettingsForm` 渲染面（不挂真机没有的 `data-*`，与 cost-panel 同款替身对齐）+ `SettingsFormModel` 的 `saving` 过渡、重入闸与写通道抛错收口（`failed` 清零三处动作本已具备）。只替身宿主边界，figma 侧卡 / 注册 / 门控全为真代码。
5. `pnpm fmt` 收掉提交 `758186dc` 在 `tests/tools/index.spec.ts` 引入的 oxfmt 漂移（diff 为纯格式）。
6. 未改任何 figma 实现逻辑；未动 `tasks.md`；未提交。

## 证据明细

### 0. 评审整改（第 1 轮，2026-12-12）

- **假 ctx 的「假」半截可失败化**（`tests/client/components/settings/integration-save.spec.tsx`）：
  - `effect(setup)` 改为「立即执行 setup、只留存 disposer」，由测试显式 `server.dispose()` 收拢（真 cordis 语义，参照 `tests/tools/index.spec.ts:118-121`）；原先立即调用 disposer 会让路由/订阅当场归零，使「0 工具」与「路由始终在」不可失败。
  - `on(event, listener)` 改为事件名入表、返回精确摘除器；新增 `eventNames()` / `listenerCount(event)`，`emit(event)` 只触发该事件监听器。
  - 路由注册补 `unregisteredRoutes()` 注销计数；断言 `routes()` 两条恒在且 `unregisteredRoutes()` 在保存前后为空。
  - **负例自证**：把 `src/index.ts` 的 `toolsEnabled` 临时改成恒 `true` → 本例必红（`liveTools()` 期望 `[]` 实得 5 个，`/tmp/t54-fix-mutation.log`，RC=1），已还原；测试注释写明它守的是需求 4.5 的「假 → 0 个」半截。
- **宿主 `SettingsForm` 替身去 `data-*`**：删 `data-host-form` / `data-host-form-footer`（真机只有 `css.form` / `css.footer`）；spec 侧 `saveButton()` 按「保存 / 保存中…」文案定位、`footer()` 取其 `parentElement`，不再依赖真机不存在的标识属性。
- **模型侧补齐**：`save()` 加重入闸（在飞时再点不产生第二次写）、`try/catch`（写通道抛错按未被接受收口，失败位亮起、草稿保留），`saving` 在 `finally` 收口；`failed` 清零由 `edit` / `resetField` / `discard` 三处动作保证（前两处原有、`discard` 同款复核）。

### 1. RED（先跑断言，失败在断言级）

- `pnpm exec vitest run tests/client/components/settings/zero-hit.spec.ts` → **断言失败**：「测试连接」命中 2 处：
  `src/client/components/settings/card-api.ts:30`、`src/index.ts:6`（其余七项首轮即 0）。
- `integration-save.spec.tsx` 首轮为采集期失败（`import.meta.url` 在 jsdom 下非 file scheme），改用 `process.cwd()` 后 8/9 通过、1 例失败（我误按子串数「保存」为 3）——已改为「承载保存/保存中文案按钮恰 1 枚」后转绿；非实现缺陷。
- 日志：`/tmp/t54-red.log`、`/tmp/t54-red2.log`。

### 2. GREEN（最终一次验证）

| 命令 | RC | 读数 | 日志 |
| --- | --- | --- | --- |
| 新增两文件 19 例（`vitest run --maxWorkers=1 <两文件>`） | 0 | 2 文件 / 19 例全过 | `/tmp/t54-fix-specs.log` |
| `pnpm -C packages/dsh-figma-mcp exec vitest run --maxWorkers=1` | 0 | 20 文件 / 485 例全过 | `/tmp/t54-fix-test.log` |
| `pnpm -C packages/dsh-figma-mcp typecheck` | 0 | `tsc --noEmit` 无输出 | `/tmp/t54-fix-typecheck.log` |
| `pnpm fmt:check` | 0 | 724 文件全部符合格式 | `/tmp/t54-fix-fmtcheck.log` |
| 负例自证（门控临时恒真，已还原） | 1（预期红） | `liveTools()` 期望 `[]` 实得 5 个 | `/tmp/t54-fix-mutation.log` |

### 3. 票面逐项 → 测试位

- 拨开关不写盘 → `拨开关只改草稿：写通道零调用，保存键随草稿转可点`（断言 `mutateCalls() === 0`，DOM 开关翻真）。
- 点保存才写入一次 → `点保存才写入一次：写通道收到一次 set(enabled=true)`（`mutateCalls() === 1`，ops 逐项相等）。
- 保存中同一键改文案、无第二按钮 → `保存中同一键文案变「保存中…」，页面上不出现第二个保存键`（页脚恰 1 枚键、`textContent === 保存中…`、全页承载保存文案的按钮恰 1 枚）。
- 失败文案在保存键左侧同一行、卡内无第二处 → `保存失败：失败文案在保存键左侧同一行，卡内没有第二处提示`（页脚子节点 `[p, button]`、全文失败句仅 1 处、卡根内 0 处、文案按「保存 / 保存中…」按钮定位；再编辑一次即清失败位，页脚只剩保存键）。
- 源码无 localStorage/sessionStorage/模块级可变状态、无「放弃/丢弃/撤销修改」→ 前两例（源码断言三条 + 反向对照；源码与 DOM 按钮文本两路都守）。
- 验证动作三态、按钮文案不随状态变、含失败分支 → `未点过 → 测试中 → 结论（成功）…` 与 `结论（失败分支）…`（三态顺序读同一描述行，`[data-action-row-description]` 恒 1 个，失败句带错误码/原因插值）。
- 保存后重挂（与票 4 同一条链）→ `enabled 假→真并保存后 5 个 figma_* 重新注册，状态路由始终在`：初始 `liveTools()=[]`、两条路由在；拨开关后仍 0；保存后写通道落定并派发 `loader/volatile-update`，`liveTools()` = 5 个 `figma_*`，路由仍 2 条。
- 整页无二级入口（DOM 侧）→ `一级页无二级入口（整页 DOM）`：无 nav/`[role=navigation]`/`[data-breadcrumb]`、无 `[aria-haspopup]`、无「查看」按钮、无 chevron 类 svg。

### 4. 零命中汇总（检索面 = `packages/dsh-figma-mcp/src`，28 文件）

| 检索项 | 命中 |
| --- | --- |
| `component-page` | 0 |
| `plugins.row.config` | 0 |
| `registerRowConfigPage` | 0 |
| 「测试连接」 | 0（RED 时 2，已修） |
| `Test connection` | 0 |
| `chevron`（忽略大小写） | 0 |
| `breadcrumb` / `面包屑`（忽略大小写） | 0 |
| 「查看」入口（`'查看'` 字面量 / `>查看<` / `查看详情`） | 0 |

说明：「查看」按独立成词判，不按子串判——`src/client/i18n/index.ts` 的状态说明句里「回到本页查看」是正文用语，不是入口；该口径写进 spec 头注释。历史文档（`task-back/**`、README、`docs/**`）不在本次检索面。

### 5. 其它交付证据

- fmt 漂移：`git diff packages/dsh-figma-mcp/tests/tools/index.spec.ts` 仅 `listeners.set(...)` 一处换行重排（纯格式）。
- 本轮改动面：2 新增测试文件 + `tests/stubs/ui-primitives.ts`（补宿主边界替身）+ 2 处注释措辞 + 1 处格式修复；`git status` 无越界文件。
- 未新增 `TBD` / `TODO` / `FIXME`。

## CONCERNS

- **上游票 5.1 的产物**：其可观察完成只要求「i18n 内『测试连接 / Test connection』零命中」，未覆盖 `src` 其余注释；5.4 的零命中面是 `src` 全树，因此 `src/client/components/settings/card-api.ts:30`（5.2 消费的取数面注释）与 `src/index.ts:6`（票 4 的组合根注释）仍含旧词。本票只改这两处注释措辞为「测试」，不动实现逻辑。
- **测试替身保真度**（非上游票缺陷、非实现缺陷）：figma 包原测试替身缺宿主 `SettingsForm` 渲染面，`SettingsFormModel` 也不模拟 `saving`，导致「保存中改同一键文案」这条集成断言无法可观察。本票补替身（只替宿主边界；卡的 `state.saving` 由宿主 shell 提供，figma 侧无 mock）；首版替身误挂 `data-*` 并在假 ctx 里立即调用 effect disposer，均已在第 1 轮整改中按真机语义修正（见「0. 评审整改」）。
- 票 4 / 5.2 / 5.3 的产物在本次集成验收中未发现缺陷。
