---
STATUS: READY_FOR_REVIEW
TASK: 20.1 同 provider 多实例与三面一致性回归
RC: 0
EVIDENCE: /tmp/impl-20.1-test.log（60 文件 / 1381 例全绿）、/tmp/impl-20.1-tc.log（0 个 error TS）、/tmp/impl-20.1-fmt.log（RC=0）、/tmp/impl-20.1-m1b.log 与 /tmp/impl-20.1-m2.log（变异 RED 证据）
---

# 任务 20.1 · 同 provider 多实例与三面一致性回归

## 变更摘要

- 只改一个文件：`packages/dsh-cost-panel/tests/client/three-face-consistency.spec.tsx`（760 → 997 行，+5 例 / D1–D5）。
- 新增 `sameProviderInstance(id, label, overrides)`：复用既有 `percentInstance`，两张实例的 `sourceProviderId` / `kind` 完全相同，差异只落在名称与阈值上。
- D1：同一份读数下，设置卡 / 额度条当前位 / 详情三面逐字相同，两实例读数互等，档位各按自己的阈值判（a 缺省 20% → `warn`，b 改 5% → `ok`）。
- D2：把 b 放在列表首位，让额度条这一面覆盖第二张实例；两条给不同读数，钉住「条 / 详情 / 设置卡读的都是该实例自己的那份」，不按 provider 串。
- D3：同 provider 一失败一正常，失败只落在自己三面（`—` + 原因 + `idle`），另一张照常出数值（`warn`）。
- D4：走真 `PATCH /instances/:id` 只改 a 的 rolling 阈值，一次刷新后 a 的档位翻面、b 的落盘值与判档逐字不变，两张读数仍相等。
- D5：同 provider 下新增第三张、再删除中间一张，各一次刷新三面同加减，存活实例读数逐字不变；落盘 = store = 卡面。
- `src/**` 零改动（变异只用于验证，已全部还原）；`tasks.md`、既有实现文件、`handoff-pause.md` 均未触碰。

## 判别力自证

两次变异都落在 `src/routes/state.ts` 的三面同源组装点（`buildInstanceViews` 与 `/state` 内联处各一处），跑完立即还原；每次跑前跑后都用 `git status --porcelain -uall | grep -c '^ M packages/dsh-cost-panel/src'` 核对为 `0`。

1. **M1「两张同 provider 实例读数不同」**：把 `deps.getInstanceQuota?.(instance.id)` 换成同 provider 的首张实例 id（读数按 provider 别名）。
   - 红了 D2（`settingsReadoutOf('inst-a')` 得到 `52%` 而不是 `8%`：a 串到了 b 的读数）、D3（失败实例的窗口位出现 `['8%','57%','33%']` 而不是 `['—','—','—']`）、D5（新实例拿到 `inst-a` 的 `8%` 而不是自己的 `60%`）。
   - 同轮另红了既有的 C4a / C4b（它们本来也是同 provider 两张）——说明这条变异确实打在三面取数这条主链上。
   - 只改 `buildInstanceViews` 一处时 D2/D3 不红：`/state` 在 `state.ts:342` 另有一份内联 `buildInstanceState` 调用。该处与 `buildInstanceViews` 逐字段等价（只多传 `active`），**行为上无缺口**，属重复组装、不属本票的回归缺口，故未计入 BLOCKED、也未改实现。
2. **M2「改一张的阈值影响另一张」**：同样两处组装点，把每张实例的 `thresholds` 换成同 provider 首张实例的阈值。
   - 红了 D1（`dialogDotOf('inst-b')` 得到 `warn` 而不是 `ok`：b 被 a 的 20% 覆盖）、D2（`dialogDotOf('inst-a')` 得到 `ok` 而不是 `warn`：a 用了 b 的 5%）、D4（改 a 之后 `dialogDotOf('inst-b')` 变成 `ok`：b 跟着 a 的阈值走）。
   - 还原后重跑同一文件 14 例全绿，再跑全包 1381 例全绿。

## 证据明细

- 基线确认：开工首条 `git status --porcelain -uall` 只余一条上轮暂停留下的未跟踪文档 `task-back/handoff-pause.md`（非源码 / 非测试），本票不触碰；工作区无其它改动。
- 单文件回归：`pnpm -C packages/dsh-cost-panel exec vitest run tests/client/three-face-consistency.spec.tsx --maxWorkers=1` → `14 passed (14)`（原 9 例 + D1–D5），RC=0。
- 全包测试：`pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 60 passed (60)`、`Tests 1381 passed (1381)`（基线 1376 + 新增 5）。
- 类型检查：`pnpm -r typecheck` → RC=0，`grep -c 'error TS'` = `0`。
- 格式检查：`pnpm fmt:check` → RC=0，`All matched files use the correct format.`（615 文件）。
- 源码零改动：`git status --porcelain -uall | grep -c '^ M packages/dsh-cost-panel/src'` = `0`；改后工作区仅 `M tests/client/three-face-consistency.spec.tsx`（+ 上轮遗留未跟踪文档）。
- 需求覆盖：2.7（同 provider 两实例同一份读数 → D1/D4 的读数互等与阈值只改判档）、7.1（三面同一结论 → D1/D2/D3 的三面互比 + 字面锚）、7.2（增删后一次刷新三面同步 → D5）。
