---
VERDICT: APPROVED
SCOPE: validation-fixes
---

## 核查摘要

- 证据新鲜度已成立：`gate-all.log` mtime 16:10:41、`smoke.log` 16:10:44，均晚于最后一次源/文档改动（`route-panel.tsx` 16:08:22 的变异还原、`fix-code.log` 16:08:40；design 与两份 spec 更早）。
- 门禁内容核对：`gate-all.log` 末段九项全 `ok`（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），末行「check:all 通过（9 项）」；`smoke.log` 六步齐全，`RC=0`、零未激活条目、根路径 303。
- 改动面冻结成立：`git diff --shortstat` 仍为 22 文件 / +159 / −86，与上一轮逐字相同；16:08:41 之后被写的只有 `lib/**` 构建产物与 `task-back/*.log`，受控源与文档零变化。
- 内容面沿用上一轮核实结论且未回退：design 两条描述与 `route-api.ts` / `instance-quota.ts` 实码相符、回落表已归 `route-panel.tsx` 条；R1d 的 `deepseek-official` 断言可区分两张表，变异红/绿对照可复核；`readout-status-copy` 头注已改「文案值」。
- 无新红点、无断言降级（用例总量仍 1891，全绿）。
- 判定：APPROVED。

## 发现明细

### 1. 证据新鲜度 — 通过（本轮唯一待闭项已闭）

- `task-back/gate-all.log` mtime `16:10:41`，内容为一次完整 `pnpm check:all`：`ok lint` / `ok fmt:check` / `ok check:repo` / `ok check:standards` / `ok check:gate` / `ok check:git` / `ok typecheck` / `ok test` / `ok build`，末行「check:all 通过（9 项）」；文件内 `check:all 通过` 仅出现 1 次，说明是覆盖写入而非追加旧结果。
- `task-back/smoke.log` mtime `16:10:44`，六步齐全（8 个 bundle 产物、临时 profile、8 条挂载、roster 组合、服务启动零未激活条目、根路径 HTTP 303），末行 `RC=0 ｜ 失败清单=无`。
- 两份证据均晚于本轮最后一次改动（`fix-code.log` 16:08:40，其中包含 `optionNameOf` 变异还原后的全绿运行），满足「证据产生于最后一次改动之后」的新鲜判据；上一轮的唯一阻断点消除。

### 2. 改动面冻结 — 通过

- `git diff --shortstat` = 22 文件 / +159 / −86，与上一轮复核时完全一致；`git status --porcelain` 的受控条目集合未变（src 8 + tests 11 + docs 3）。
- `16:08:41` 之后被写的文件只有 `packages/*/lib/**`（门禁 build 步骤产物，不入版本库控制面）与 `task-back/*.log` / `review-fixes.md`，受控源与文档零变化 → 「代码与文档自上次评审后未再改动」成立。

### 3. 内容面（沿用上一轮逐项核实，无回退）— 通过

- `design.md:183` 的 `route-api.ts` 条与 `src/client/behaviors/route-api.ts:195-197 / :213 / :232` 相符（`isChannelId` 任意非空字符串；`isPanelProviderId` 仅留 `kind` 方案域）；回落表归 `design.md:186`，与 `route-panel.tsx:146` 的 `CHANNEL_LABELS[option.sourceProviderId] ?? option.sourceProviderId` 一致。
- `design.md:182` 的 `instance-quota.ts` 条与 `src/client/behaviors/instance-quota.ts:114-118` 相符（三档原因行；`disabled` / `loading` 不入表）。
- R1d（`tests/client/components/settings/route-panel.spec.tsx:279-308`）的 `deepseek-official → DeepSeek` + `not.toBe('deepseek-official')` 能区分 `CHANNEL_LABELS` 与 `PROVIDER_LABELS`（后者无该键）；`fix-code.log:103-112` 的变异红（`1 failed | 1890 passed`）与还原绿（`1891 passed`）可复核。
- `tests/client/i18n/readout-status-copy.spec.ts:8` 已改为「文案值」，与 S5 只查 `Object.values` 一致。
- 上轮已认可的 B2 / B3 / C5 / C1–C4 / B1 / README 三码 / limits 行号与版本号，本轮 diff 未再触发，结论保持。

### 4. 上一轮 NOTE 的处置 — 已知悉，不影响判定

- 「design 只动两条」的表述略宽（实际还润色了 `route-panel.tsx` 那条以承接回落表），属归位动作的必然落点，design 的 diff 行数仍为 54 行变化（+40 / −14），其余 hunk 与上一轮一致，不构成缺陷。
