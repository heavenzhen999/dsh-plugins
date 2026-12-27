---
VERDICT: APPROVED
TASK: 16.2
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 16.2

### 机械检查（本人独立复跑，晚于末次改动）
- Tests: PASS — `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → TEST_RC=0（63 files / 1424 tests）。末次改动：测试文件 23:42:05、`state.ts` 变异回退 23:42:39；本人复跑晚于两者。
- Static: PASS — `tsc --noEmit` TSC_RC=0；`oxlint --deny-warnings <新文件>` LINT_RC=0。
- TBD/TODO grep: CLEAN（0）。Secrets: CLEAN（无字面密钥，`masked` 为 `sk-***0000` 掩码占位）。
- Boundary: WITHIN — `git status --porcelain` 仅 3 条未跟踪（新测试文件 + `impl-16.2.md` + 本评审）；`git diff --stat -- packages/dsh-cost-panel/src` 为空，实现零改动。
- RED phase: N/A（合理替代）— 行为由 14.1/14.2/14.3 先实现，判别力以变异证明。
- Requirements: 1.6（新增面，票面即此范围）、4.6（两面 + 反例）均落实。

### 复评重点逐条核实
1. **「照常取数」面：真能区分，通过。** `getState` 第 129 行起给 `getInstanceQuota` 注入逐轮 `quota`（缺省 `OK_QUOTA`，第 50–55 行 fixture）；第二轮（235 行）断言 `broken === false` **且** `quota` 与第一轮同值（248 行），而第一轮已被 232 行钉为 `OK_QUOTA`，传递后即「读数照常下发」。若实现改成「凭据不可解析即不发 quota」，第二轮该断言必红（日志 §1 变异 B 实测红，机制与 `state.ts:386` 的可选 `quota` 键一致）。故「只影响可选性」与「取数被停」在本用例内可分辨。
2. **第三轮反例：`broken` 硬编码 false 必红，通过。** 252–263 行在同一 `Config` 上把 `active` 清空为 `{activeRoutes: [], activePanels: []}`，断言 `broken === true` 且候选表、不可选条目同时为 `[]`（与 `state.ts:387` 的 `!isInstanceDiscovered` 及「不存在 ≠ 不可选」一致）。硬编码 `broken: false` 会在 263 行翻红（日志 §1 变异 A 实测仅 I2 红）。
3. **恒真断言已删且未换成新假断言，通过。** I1 旧 200–201 行的 `not.toContain` 已移除；现 I1 只对两轮各自载荷做精确 `toEqual`（第一轮 `['deepseek']` / `[]`，第二轮 `['deepseek','openrouter']` / `[command-code: no-credentials]`），第二轮载荷来自第二轮独立组装，未再出现「先解析再断言」的自证结构。I2 三轮断言全部取自 payload，未见恒真项。

### 前轮 FINDINGS 处置
- F1（Important，缺「照常取数」）：已修，见复评重点 1。
- F2（Suggestion，缺 `broken === true` 反例）：已修，见复评重点 2。
- F3（Suggestion，与 B1/B2 重叠）：未变。I2 仍与 `state-instance-broken.spec.ts` B1/B2 同断言面，但本票即为此集成视角而立，且新增了单轮用例不具备的「三轮同源 + 反例」结构，保留可接受。
- F4（Suggestion，恒真断言）：已修，见复评重点 3。
- F5/F6（FYI，路径与 RC 表述）：已更正 — 回执现写 `tests/routes/state-followup-integration.spec.ts`；RC 口径改为「§2.1/§2.2 复跑 RC=0、§2.3 记录整改前冷启动 RC=1」，与日志一致，未再宣称「四条全 0」。

### 遗留（非阻断）
- **Suggestion** — 回执称「三次变异结果见日志 §1」，但日志 §1 实记 2 次（A `broken` 硬编码 false、B 停发 quota）；「组装内插第二次 `getActive()`」那一次未在本版日志复跑记录（上一版日志有，我于首轮亲眼核过）。建议补齐该次或改述为「两次」。
- **Suggestion** — 第二轮 quota 断言写成 `toEqual(instanceById(first.state,...).quota)`，可直写 `OK_QUOTA` 更直白（当前写法经首轮 232 行传递后等价，非缺陷）。
- **FYI** — 文件头 5–6 行仍写「不残留上一轮的旧条目」，而跨轮的**移除/改名**方向仍未测（两轮只做新增）；票面覆盖项只要求新增，故不阻断，但注释略宽于实际断言。

## REMEDIATION
无（APPROVED）。以上三条为可选优化，不构成接受条件。
