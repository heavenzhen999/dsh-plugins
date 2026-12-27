---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.2 三段行与两行复制文本
- MECHANICAL_RESULTS:
  - Tests: PASS — 证据 `task-back/impl-2.2.log`（RED：`Tests 10 failed | 168 passed (178)`；GREEN：`Test Files 14 passed (14)` / `Tests 178 passed (178)`，`TSC_RC=0`、`FMT_RC=0`）。自查只跑受影响最小面：`npx vitest run tests/client/components/badge/contracts.spec.ts --maxWorkers=1` → RC=0，30 passed；文件内 30 = 基线 24 + 净增 6，与 172→178 一致。
  - TBD/TODO grep: CLEAN（三改动文件）
  - Secrets grep: CLEAN
  - Static checks: PASS（证据 `TSC_RC=0`；未复跑全包 typecheck，因代码无证据后改动）
  - Boundary: WITHIN — 仅 `src/client/components/badge/contracts.ts`（+54/−10）、`src/client/components/badge/model-badge.tsx`（+5/−2）、`tests/client/components/badge/contracts.spec.ts`（+79/−8）；未触 2.1 的 `lookupCatalog`/`resolveEffort`/`provider-display.ts`、i18n、设置卡、样式、`tasks.md`。
  - Boundary audit: CLEAN — `model-badge.tsx` 改动逐行为：注释 3 行 + 调用点两参改名（`modelLabel: modelName`、`effortLabel: reasoningEffort.toUpperCase()`），无渲染结构、无样式、无复制交互、无门控改动；调用点上层门 `providerId === '' && modelName === ''` 未动。若换成「保留函数内大写化」，则与 design 142（`formatModelLine` 入参改显示名）及 1.5（可读名不被二次改写）冲突，故此适配是签名变更的最小必要面。
  - RED phase: VERIFIED — 日志含 `TypeError: buildModelCopyText is not a function` 与新签名取值不符共 10 例失败，实现落地后转绿。
- FINDINGS:
  1. 形态合规（无问题项，记录核实结果）：`formatModelLine` 三段为 `providerLabel · modelLabel　effortLabel`，缺等级整段（含全角空格）不出现、无尾随分隔；前两段皆空时返回纯等级段且无前导分隔（旧实现会返回 `\u3000HIGH`，本票真修掉，用例 `expect(line).toBe('High')` 守护）。
  2. 两行文本合规：`buildModelCopyText` 第一行 `providerLabel / modelLabel / effortLabel`、第二行 `providerId / modelId / effortValue`（`presentId` 取原始值，不做大写化），同序同省略；`' / '` 与 design 366–367 逐字一致；`${labels}\n${ids}` 恒含恰好一个换行，缺等级时两行同省（用例用 `toStrictEqual` 双侧断言，单侧省略会红）。
  3. 五条要求覆盖齐：三段齐 / 缺等级无尾随分隔（两行各断言）/ 两端皆空只剩等级段 / 两行结构与斜杠 / 第二行用标识而非名称（`ids` 含 `deepseek-official`、不含 `DeepSeek`）。若实现改用名称或大写字面量，对应用例必红。
  4. [Suggestion] `joinCopySegments` 与 `formatModelLine` 的省略判据是 `trim() !== ''`，但写入的是原值未 trim：入参自带首尾空白时会把空白带进行首/行内（design 368 只说「函数不加行首行尾空白」，不算违约，且 `presentId` 已对 effort 侧 trim，两侧处理不对称）。建议后续统一为「判定用 trim 值、写入用 trim 值」，或在该函数 JSDoc 明写「入参须已去首尾空白」。
  5. [FYI] `buildModelCopyText` 无生产调用点（`writeClipboard` 接线属 design 233 的 4.2 → ModelBadge，即 3.2），本票只交付纯函数与用例；4.2 的「写入剪贴板」不在本票可观察面，收口时勿据此判 4.2 完成。
  6. [FYI] `model-badge.tsx:120` 的 `toUpperCase()` 是临时归一（保 `model-badge.spec.tsx` 现有 `HIGH` 断言与旧行为逐字等价）；3.2 改为传 `resolveEffort().label` 时必须删除该行，否则 1.5 的可读名会被改写为全大写。
  7. [FYI] 既有 4 条 `formatModelLine` 用例按 design 142 新入参就地改写，断言项（`endsWith('·')`、`trimEnd()`、空段省略）逐条保留；原「等级做大写化」断言由 `model-badge.spec.tsx` 承接，非覆盖丢失。
- REMEDIATION: —（无阻塞项）
- SUMMARY: 拼装纯函数按 design 142/334–340 与 Data Models 365–368 落地，缺项与两行省略口径有用例守护，边界仅含为签名变更所必需的调用点适配，批准。
