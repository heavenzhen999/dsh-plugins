---
VERDICT: APPROVED
TASK: T43（4.3 工具出参白名单与旧入口残留扫描）
RC: 0
EVIDENCE: task-back/review-T43.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.3（T43，第 2 轮复评）
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` → RC=0，71 文件 / 1789 例，较上轮 +5 与本轮新增用例数一致）
  - Typecheck: PASS（`pnpm -C packages/dsh-cost-panel typecheck` → RC=0；日志 `/tmp/t43b-tc.log`）
  - 扫描脚本: PASS（`node packages/dsh-cost-panel/tests/tools/residual-scan.ts` → RC=0；75 文件，现行残留 0 / 已下线语境 3：`docs/limits/cost-panel.md:25`、`README.md:134`、`README.md:136`）
  - TBD/TODO grep: CLEAN；Secrets grep: CLEAN（仅 `sk-secret` 假值夹具）
  - Static checks: PASS（实现者 oxlint / oxfmt RC=0；本评审以 typecheck 覆盖）
  - Boundary: WITHIN（本轮改动 = `docs/limits/cost-panel.md` 1 增 1 删 + `tests/tools/*`；`src/**`、`client/`、`routes/`、版本号、`tasks.md` 零改动）
  - Boundary audit: CLEAN（limits 文档是本 feature 改动面，`design.md:176` 明列；无新增跨边界耦合）
  - RED phase: VERIFIED（实现者日志 RED 段 + 上轮两次注入 + 本轮三项独立自证，见下表）
  - 自证 A（上轮 Critical 是否修实）：把 `docs/limits/cost-panel.md:42` 的落点改回 `src/tools/opencode-go-quota.ts` → 脚本 `现行残留合计 1 条`、命中 **`docs/limits/cost-panel.md:42 (path:opencode-go-quota)`**、RC=1；备份还原后 RC=0。新增扫描面不是摆设。
  - 自证 B（上轮 Important 是否修实）：三条旁白直测 `classifyHits` → `（无下线标记）` / `// 该分支不再使用` / `// 历史遗留注释` 均 `[false]`（判现行残留），`RETIRED_MARKERS` 对三者皆 false。
  - 自证 C（是否反向误杀真假阳性）：同句「旧入口 X 已下线」→ `[true]`；同段两行（`**已下线**：说明` + 下一行旧名）→ `[true]`；实仓三条真命中（README:134 同行标记、README:136 靠 ±2 行同段承接、limits:25 同行「已下线口径」）全部判 retired。判据对现存合法写法零误杀。
  - 自证 D（守护能否挡「删说明换零命中」）：删掉 `README.md:136`（具名判定那条）→ `vitest run tests/tools/residual-scan.spec.ts` RC=1，`× 零命中不是靠删说明换来的：README 两处 + limits 一处的已下线说明都还在`，`1 failed | 17 passed`；还原后 RC=0。
  - 独立复核：全 `src/**` 手检 provider 写死等值仅 `behaviors/credentials.ts:479`（`open-design`，凭据特例，在判定面外并用例钉住）；`src/client/**` 零 provider id 字面量。

- FINDINGS:
  1. **Suggestion — 收紧后的判据对两种合法「已下线」写法误红（fail-closed，当前语料零误红）。** 实测 `## 已下线\n\n- 旧入口 registerQuotaTool` → `[false]`（markdown 标题 + 空行 + 条目的常见段式被判现行残留）；`v0.10.0 起不再提供 registerQuotaTool` → `[false]`（精确否定式未在词表内）。方向是保守（不会掩盖真残留，只会多报），且实仓三条命中全部正确归类，故不阻塞。建议：`isRetiredContext` 追加「命中行上方最近的 markdown 标题含标记即成立」，词表补 `不再提供` / `不再暴露` / `已停止提供` 这类精确否定式（不要再收回裸 `不再`）。
  2. **Suggestion — 守护断言的精确数组偏脆。** `residual-scan.spec.ts:60-64` 用 `toEqual(['tool:…','fn:…'])` / `toEqual(['tool:…'])` 钉规则 id：删说明必红（自证 D 已实证），但将来合法地多加一条已下线说明也会红。建议改为「至少包含这组 id」（`expect(rules).toEqual(expect.arrayContaining([...]))`）并保留顺序无关。
  3. **FYI — 上轮 Suggestion 3 未处理，仍非现行缺口。** `PROVIDER_BRANCH_RULES` 仍只认 `provider|providerId|ProviderId|sourceProviderId === '某家'`：`switch (provider) { case 'opencode-go': }` 与 `list.includes('opencode-go')` 两种形状漏扫；`scanRetiredFileNames` 仍受 `SCAN_EXTENSIONS` 过滤，非列内扩展名的旧名文件（如 `.js`）会漏。本评审手检全 `src/**` 无此形状，故不构成残留；若要长期靠它守 7.2，宜补规则或在模块头声明这条边界。
  4. **FYI — limits 目标定位是 fail-open，但被用例挡住。** `collectTargets()` 用 `join(root,'..','..',LIMITS_DOC)` + `existsSync` 推断仓库根；包目录层级一变就会静默跳过该文档。`residual-scan.spec.ts:51-55` 断言 `collectTargets()` 必含 `docs/limits/cost-panel.md`，因此静默失效会立刻变红，可接受。

- REMEDIATION: 无（APPROVED）。上述两条 Suggestion 与两条 FYI 均为非阻塞改进，若采纳请单独提交或在收尾票一并处理，不必回退本票。

- SUMMARY: 上轮 Critical（limits 文档被排除 + 现存现行语境旧名）与 Important（下线标记过宽可被旁白绕过）均已修实，三处独立自证各可复现红/绿，门禁全绿、边界在 4.3 的「文档 + tools」面内，余项全部非阻塞。

## 第 2 轮自证明细

| 自证项 | 做法 | 结果 |
| ---- | ---- | ---- |
| 新增扫描面真生效 | `docs/limits/cost-panel.md:42` 改回 `opencode-go-quota.ts` | RC=1，`docs/limits/cost-panel.md:42 (path:opencode-go-quota)`，现行残留 1 条；还原 RC=0 |
| 旁白被拒 | `（无下线标记）` / `// 该分支不再使用` / `// 历史遗留注释` + 下一行 `registerQuotaTool` | 三条均 `retired=false` |
| 未反向误杀 | 同句 / 同段两行 / 实仓 README:134、README:136、limits:25 | 全部 `retired=true` |
| 守护可挡删说明 | 删 `README.md:136` 后跑 `residual-scan.spec.ts` | 1 failed / 17 passed（守护用例红）；还原后全绿 |
| 边界 | `git status --porcelain -uall` + `git diff --stat docs/limits/cost-panel.md` | 仅 limits 文档 1 增 1 删 + `tests/tools/*`；`src/**` 干净 |
