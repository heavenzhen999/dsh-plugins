---
STATUS: READY_FOR_REVIEW
TASK: 5.1 (P) 拆出行项内核，停止按 provider 枚举出卡
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-5.1.log
---

## 变更摘要

1. **F1（Critical）** R5 恒真已修：实例名落点新增 `data-instance-label`（`displayName` 的唯一投影），
   R5 改为对该元素 `toBe('DeepSeek')` / `toBe('个人订阅')`；旧的 `[data-instance-title] toContain` 已删。
2. F1 变异自证：`displayName = instance.label`（删回退）→ **恰好 R5 一例红**
   `expected '' to be 'DeepSeek'`（`settings.spec.tsx:447`），还原 `RESTORE_IDENTICAL`。
3. **F2（Important）** 卡体补 `SAVED_HOLD_MS=2000` 驻留：`holdTimersRef` + `markRow(slot,status,holdMs?)`
   覆盖同槽、到点回 `idle`、卸载清理；`error` 不设驻留（壳同判据）。
4. F2 新增 W8（fake timers：0ms 出现 / 1960ms 仍在 / 满 2000ms 消失、无 alert）与
   W9（失败态 5000ms 后仍在）。变异 E（去掉 `SAVED_HOLD_MS`）→ **恰好 W8 一例红**，还原同上。
5. **F3** 已知悉控制器裁决（三字段不入本 spec 承接面）；本票未触碰 `tasks.md` 与 `docs/limits/**`，
   `settings-model.ts` 里那三个字段的旧类型/解析**保留不动**，属裁决范围外清理。
6. **F4** 卡的 re-export 面 20 个名字全删，改为一段说明：对外面只有 `CostPanelSettingsCard`
   （唯一外部消费者 `register.ts` 只 import 它）。`typecheck` / `lint` / `check:repo` 全绿。
7. **F5** RED 计数更正为单文件实测值：`15 failed | 10 passed (25)`（新测试 + 旧实现）。
8. **六条 RC**：TC=0、TEST=0（43 files / **1185** tests）、BUILD=0、LINT=0、FMT=0、REPO=0。

## 证据明细

- **RED（单文件口径，F5 更正）**：`vitest run tests/client/components/settings/settings.spec.tsx` +
  `git checkout HEAD -- src/client/components/settings/` → `RED_RC=1，15 failed | 10 passed (25)`；
  失败集 = R1/R2/R4/R5/R6/K1–K3/W2–W6/W8/W9（R3/W1/W7/F1/F2/G*/L* 新旧皆绿，属预期）。
- **F1 变异 D'**：`MUTD_RC=1，1 failed | 1184 passed`，仅 R5 红，
  `AssertionError: expected '' to be 'DeepSeek'`；`cmp` → `RESTORE_IDENTICAL`。
- **F2 变异 E**：`markRow(slot,'saved',SAVED_HOLD_MS)` → `markRow(slot,'saved')` →
  `MUTE_RC=1，1 failed | 1184 passed`，仅 W8 红（`expected <span …> to be null`，
  实收 `<span role="status">已更新</span>`）；`cmp` → `RESTORE_IDENTICAL`。
- **首轮变异 A（仍有效）**：另加 `PANEL_PROVIDERS.map(... data-provider ...)` → 仅 R2 红，
  `expected …(5) to have a length of +0 but got 5`；还原零残留。
- **既有行项外观/行为**：三行阈值仍是共享 `SettingRow`（`classes.row` / `classes.title`）、末行
  `data-last` 唯一（R6）；K2 钉失焦提交 / 非法值不提交 / disabled；K3 钉 `role=status|alert`；
  W8/W9 钉 2 秒驻留与失败常驻。
- **写面**：W3 断言载荷恰为 `{ thresholds }`（键集 = `QUOTA_FIELDS`）、`setCalls`/`mutateCalls` 皆 0、
  序列化不含 `providers`；W5 只改目标实例。
- **判别力反证**：R2 断言 0/1/3 三档条目数且 `[data-provider]` 为 0（旧路径恒 5）。
- **token**：`tokens.spec.ts` 全绿；设置卡样式表色值仅落在 `:root`(319) / 深色块(375) 内，
  新增的 7 个实例类全引 `--dcp-*`；4.3 欠账清单未动。
- **CONCERNS**：
  1. `SAVED_HOLD_MS` 在 shared 是模块私有常量（`settings-card-shell.tsx:134`，未进导出面），
     故此处镜像一份并注明同源；若将来 shared 导出它，应改为 import 以免两处漂移。
  2. `InstanceCard` 仍是 5.1 的极简形态（实例名 + 额度类型 + 三行阈值），状态点 / 改名 /
     当前值列 / 凭据入口 / 损坏态 / 新增入口分别归 5.2–5.5。
  3. 阈值写成功后卡面用本地乐观副本，`store.instances` 待下一次 `/state` 回填（写后回填归 7.2）。
  4. 已知悉 F3 裁决：`warnThreshold` / `lowThresholdPercent` / `progress.dimension` 无卡面写入面
     属规格范围外，本票不补、不删其类型与解析。
