---
STATUS: APPROVED
VERDICT: APPROVED
TASK: 2.8
RC: 0
EVIDENCE: task-back/review-2.8b.md
---

## 复审结论

上一轮 1 条阻断 + 3 条必改**全部闭环**，逐条由我本人在本 worktree 重跑/变异验证，不采信回执自述。本轮回执声明的改动面（两个测试文件 + 回执）与实际 mtime 吻合；`src/**` 出现一处**基线漂移**，但证据指向 1.6 共享面改名的消费端强制适配，不构成 2.8 的越界（见 §越界核对）。共享面未自造口子。**必修项 0 条。**

## 机械读数（均为本轮跑出）

| 项 | 读数 |
| --- | --- |
| 开工前置 | `pnpm install --frozen-lockfile` → `Already up to date`（243ms） |
| 基线 test | `RC=0`，`Test Files 15 passed / Tests 223 passed`（`settings.spec.tsx` 15 条） |
| 基线 typecheck | `RC=0`（`tsc --noEmit`） |
| 两次变异后复原再跑 | `RC=0`，`223 passed`；typecheck `RC=0` |
| md5（复原后） | `notifications-section.tsx` `665eac55034222c01dc3655e1ff38cc1`；`config-field-specs.ts` `00aba11c4c4722c6c9c80567a9299607`，与变异前逐字节一致 |
| 残留标记 | CLEAN：两个整改测试文件对 `\.only\|\.skip\|it.todo\|describe.todo\|TBD\|FIXME\|HACK\|XXX` 0 命中 |

## 逐条验收表（原驳回项 → 现状 → 我自己的读数）

| # | 上轮驳回项 | 现状 | 读数 / 证据 |
| --- | --- | --- | --- |
| 1 | 上界零守护（`max: 100→99` 仍全绿） | `settings.spec.tsx:261`「边界值 0 / 100」用 `cases = [['0',0],['100',100]]`，逐次断言 `mutateCalls[index] === [{op:'set',path:['volume'],value}]` 且快照取值 | 变异 `max: 100→99` → **1 failed / 222 passed（RC=1）**，红点正是「边界值 0 / 100 可落草稿并保存」（`expected [ [ {op:'set',…} ] ] to have a length of 2 but got 1`）；复原后 md5 `665eac…` 一致，量产绿 |
| 2 | 越界取样不足 + trim 零覆盖 | `:247` 越界循环 = `['150','101','-1','abc','0x10','1e3']`，每轮断言零写入、快照保持 80；`:277` 新增独立用例「草稿两端空白按 trim 口径解析 — `" 50 "` 保存写 `set 50`」 | 变异数字分支 trim（`DECIMAL_LITERAL.test(trimmed)` → `test(text)`，等价去掉数字分支 trim）→ **1 failed / 222（RC=1）**，红点正是该 trim 用例；复原 md5 `00aba1…` 一致 |
| 3 | CONCERNS ① 「库内没有嵌套写入口」口径不实 | 回执已就地改写成「宿主表单模型层无深路径入口；`SettingsFormScope.mutate(ops)` 收任意深度 `readonly string[]`；注册点已持有该 scope，缺的是 `ConfigCardActions` 未转发一层」，承接方写成「共享面补动作 + 2.9 接线」 | 我复核宿主 d.ts（`0.1.7-rc.2/lib/types/settings-form/form-model.d.ts:31-56`）：`mutate(ops: readonly SettingsFormPathOp[], expectedRevision?)`，`path: readonly string[]` → 任意深度成立；模型层 `SettingsFormActions` 只有单段 `edit(field, text)` → 成立 |
| 4 | 「13 条由宿主承接」需逐条改写 | 回执改成 16 行对照表：承接 ✓ 3（`:367` 保存失败文案 / `:290` scope 缺席 / `:634` 注册路径上传清除）、形态消失 2（`:359`、`:304`）、随 2.9 退场 2（`:657` 部分、`:329`）、**无守护 9**（`:407`/`:380`/`:400`/`:413`/`:428`/`:461`/`:492`/`:524`/`:296`）；六项点名齐（同值不发写、`writable` 禁用、`saving` 禁用、上传键 DOM 顺序、存量槽已上传、清除失败），`writable` 单列为共享面缺口（CONCERNS ⑧） | 与我上轮 §5(b) 的 16 行逐行一致；计数 3/2/2/9 可复算（16 − 3 − 2 − 2 = 9） |
| 5 | 越界：本轮只该动两个测试文件 + 回执；`src/**` md5 应为 `f36cc68…` | 回执面成立：`settings.spec.tsx` 15:50:10、`ui-primitives.ts` 15:49:42、回执 15:53:55；`client-inject.spec.ts` 15:23:45 未动。**但 src 基线已漂移**：`notifications-section.tsx` 现 md5 `665eac55…`（≠ `f36cc680…`），mtime 16:17:53（晚于回执 1h24m） | 与上轮备份 `/tmp/rev-2.8-notif.bak`（`f36cc680…`）diff 仅 2 处 hunk：`label:` → `labelKey:` + 头注「卡」→「共享页」（见 §越界核对，判定非 2.8 所为） |
| 6 | 禁止自造 `writable` / `editPath` 共享面改动 | 本包 `src/**` 对 `writable|editPath` **0 命中**；`writable` 只出现在宿主替身快照类型（`tests/stubs/ui-primitives.ts`）与契约 fixture（`settings.spec.tsx:365`），属宿主模型既有关键字。`ConfigCardActions` 仍在共享面（`edit`/`reset`/`save`/`test`），本包未自造写入通道 | grep 结果如上；本包 src 未新增任何共享面类型/动作 |

## 变异自证表

| 变异 | 手法 | 读数 | 红点 | 复原 |
| --- | --- | --- | --- | --- |
| ① `max: 100 → 99` | `cp` → `perl` → 跑 → `cp` 回（未用 `git checkout --`） | `1 failed / 222 passed`，RC=1 | 「边界值 0 / 100 可落草稿并保存」（第二次保存未发出） | md5 `665eac…` 前后一致 |
| ② 数字分支去 trim | `DECIMAL_LITERAL.test(trimmed)` → `test(text)`（只动 number 分支，不牵连 boolean/select/text） | `1 failed / 222 passed`，RC=1 | 「草稿两端空白按 trim 口径解析 — `" 50 "` 保存写 `set 50`」 | md5 `00aba1…` 前后一致 |
| ③（附加，证明改名强制） | `labelKey: KEY.volume` → `label: KEY.volume` 后跑 typecheck | `TS2353`：`'label' does not exist in type 'ConfigFieldBase & {kind:"number"…}'` | — | md5 `665eac…` 一致 |

变异② 撞上并行代理改共享面的风险已按纪律处理：整段 `cp → 改 → 跑 → cp 回 → md5` 在单条命令内完成，before/after md5 相同；两次变异之间与之后各跑一次全包，均 `223 passed / RC=0`。

## 越界核对

1. **2.8 整改面**：与回执声明一致——只有 `settings.spec.tsx`、`tests/stubs/ui-primitives.ts`（头注）与回执本身，mtime 全部早于回执 15:53:55，`client-inject.spec.ts` 未被本轮触碰。
2. **src 基线漂移（记账，不计 2.8）**：`notifications-section.tsx` md5 已从 `f36cc680…` 变为 `665eac55…`，diff 只有 `label` → `labelKey` 与一处头注；mtime 16:17:53 晚于回执。定性证据：① 把 `labelKey` 改回 `label` 直接 `TS2353`——这是共享面 `ConfigFieldBase` 已改名（`labelKey` 必填、`label` 已删）逼出的**强制适配**，不是可选改动；② 共享面同批改动 mtime 16:09–16:14（`plugins-config-slot.ts`、`plugin-config-page.tsx`（含 `path` + `projectConfigScope`）、`settings-field-row.tsx`、`config-field-specs.ts`），cost-panel / open-design-mcp 同期也同步了 `labelKey`——形态是共享面改名后的全仓消费端铺开。结论：高度可归因于任务 1.6 的消费端适配，请控制器向 1.6 记账；若要求 2.8 保持 `f36cc68…` 字节，反而会 typecheck 红，不应作为驳回项。
3. **共享面自造**：本包 src 无 `writable` / `editPath`；未扩 `ConfigCardState`；未新增第二套写入通道。
4. 工作区其余改动（cost-panel、open-design-mcp、shared、`tasks.md`）均为并行代理/其他任务，不属本票。

## 必修项

**0 条。**

非阻塞记账（供控制器，不阻塞 2.8 验收）：

1. **CONCERNS ① 的处方已过期（30 分钟级）**：回执写「2.9 需共享面补 `editPath` 类动作」，但 1.6 已用「规格带 `path` + 注册期 `projectConfigScope` 投影」解决深路径（`plugin-config-page.tsx:195-205`；`ConfigCardActions` 仍只有 `edit`/`reset`/`save`/`test`）。派发 2.9 前请先核：若事件规格声明 `path: [kind,'enabled']` 即可经既有投影写入，则无需再补 `editPath`，否则会重复造口。此结论我未跑用例验证（属 2.9/1.6 面），仅作处方纠偏提示。
2. **上轮非阻塞建议的落实情况**：`ui-primitives.ts` 头注已删 `SettingsCardShell`（改为共享 `Select` 消费）——已办；`overridden={false}` 导致「恢复默认」在 2.8 不可达一项已在 CONCERNS ③ 点名——已办。
3. 本复审判定仅覆盖 2.8 的整改闭环与边界；2.8 本体（切槽、去 `order`、保留 `configForms`、滑块→数字输入）沿用上轮结论，未重做。
