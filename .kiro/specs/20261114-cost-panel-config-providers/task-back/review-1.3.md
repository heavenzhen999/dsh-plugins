---
VERDICT: REJECTED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3.log
---

## 结论摘要

- 门禁四项全绿（TC/TEST/LINT/FMT = 0 / 0 / 0 / 0，899 通过 / 32 文件），边界干净：`git status --porcelain -uall` 只有两个 untracked（本文件与矩阵 spec），`src/**` 与 HEAD 逐字节一致，`tasks.md`、既有 `config-providers-migration.spec.ts` 均未改动。
- 四类输入按任务字面都在：完整旧配置 5 档、空旧配置 3 档、未知 provider 2 层、字段缺失 3 档（缺整行 / 缺键 / 非法值 4 形态）；无一缺失，故不适用「缺哪类即驳回」。
- 变异反证抽查 8 组（MUT-A…MUT-H，覆盖实现者 MUT1–MUT8 的主要锚点）**全部转红**，还原后源码 identical=True，实现者变异矩阵可信。
- 但两条断言的「证明力」不成立：未知 provider 的 schema 层断言建立在**经实测为假的前提**上（schemastery 不丢未知键），幂等组的第二个起点**恒真**（全默认 providers 下任何实现都返回 `[]`）。
- 因此驳回，整改量 ≤10 行，集中在 `tests/behaviors/config-providers-migration-matrix.spec.ts`。

## 证据明细

### 机械检查

- Tests：PASS（`pnpm -C packages/dsh-cost-panel test` RC=0，899 passed / 32 files）；单文件基线 `vitest run tests/behaviors/config-providers-migration-matrix.spec.ts --maxWorkers=1` → 19 passed。
- typecheck：PASS（RC=0）。lint（oxlint）：PASS（RC=0）。fmt:check（oxfmt）：PASS（RC=0）。
- TBD/TODO/FIXME/HACK/XXX grep：CLEAN（新 spec 与回执均无命中）。
- Secrets grep：CLEAN（`sk-legacy-<id>` / `sk-mystery` 为测试字面量，非真实凭据）。
- Static checks：PASS（typecheck + lint 覆盖）。
- Boundary：WITHIN（仅新增 `packages/dsh-cost-panel/tests/behaviors/config-providers-migration-matrix.spec.ts` 与 `task-back/impl-1.3.md`）。
- Boundary audit：CLEAN（未触碰 `src/**`、`tasks.md`、既有 migration spec；未新增跨文件可变样例依赖，助手全在文件内自建）。
- RED phase：N/A（纯测试票，实现先在，无实现前 RED 可得）→ 以变异反证替代，已在下方自跑复核。

### FINDINGS

1. **[Important] 未知 provider 的「schema 解析层」断言前提为假，断言打不到它声称的机制。**
   - 位置：`config-providers-migration-matrix.spec.ts:163-174`，注释在第 8 行（文件头）与第 163 行 `it` 标题「schema 解析层：未知键在解析阶段被丢弃」。
   - 实测：`node -e` 直接投 `z.object({a: z.number().default(1)})` 解析 `{a:2, mystery:{x:1}}`，输出 `Object.keys = [ 'a', 'mystery' ]` —— **schemastery 保留未知键**，丢弃并不发生在 schema 层。`src/behaviors/config.ts:189-199` 的 `Config` 也没有「五键封闭」的机制（`providerRow()` 只声明五键，不改未知键透传行为）。
   - 后果：`expect(Object.keys(parsed.providers).sort()).toEqual([...PANEL_PROVIDERS].sort())` 之所以成立，是 `readConfigValues()`（`src/shared/config.ts:328-331`）只按 `PANEL_PROVIDERS` 投影所致，与「未知键在解析阶段被丢弃」无关。把假机制写成事实的注释，比缺失断言更危险：后续读者会以为手改 `settings.yaml` 多出的输入会在 schema 层被拒。
   - 整改：注释与 `it` 标题改为实测口径（「值面投影只保留五键，未知键在 `readConfigValues()` 投影点被丢弃」），或补一条能真正分辨的断言（例如先断言 schema 解析结果**仍含**该键、再断言值面只余五键）。二者取一即可。

2. **[Important] 幂等组的第二个起点恒真，没有证明「迁移结果再迁移不变」。**
   - 位置：`config-providers-migration-matrix.spec.ts:261-281`，`IDEMPOTENT_CASES[1] = 空旧配置 / defaultConfig.providers`。
   - 全默认 providers ⇒ `first = []`，`configProviders: []` ⇒ `second = []`；任何实现（含「无视闸门恒扫旧行」）都返回 `[]`，`toEqual` 与 `toHaveLength` 双双恒真；且第 275 行 `if (first.length === 0) return` 跳过了唯一具判别力的 label 档。
   - 自跑佐证：MUT-F（`const existing = undefined`，即无视闸门恒扫旧行）下，幂等组只有「完整旧配置」那条转红，「空旧配置」那条**仍绿**。
   - 后果：任务第 25 行要求「对迁移结果再跑一次迁移，实例数量与取值不变」，非空起点已由完整旧配置覆盖，而空态起点实质是自证；控制器评审重点第 2 条点名的「已持久化为 `[]` 的空态」在幂等组没有可分辨的形态（该形态只在 `EMPTY_LEGACY_CASES` 第三档被覆盖）。
   - 整改：把 `IDEMPOTENT_CASES[1]` 换成有判别力的第二起点——要么「带旧痕迹 + 实例已删除到 `[]`」（`legacyProviders()` 配 `configProviders: []`，断言再迁移仍 `[]` 且不等于「重扫旧 providers」的结果），要么换成「已持久化为非空实例数组（label/thresholds 被用户改过）」并断言原样返回（当前只以完整旧配置派生 `edited` 覆盖，缺少独立起点）。

3. **[Suggestion] 第 294 行 `expect(CONFIG_DEFAULTS.configProviders).toEqual([])` 与迁移行为无关。** 这是值面常量自证，对 1.3 的验收无贡献；建议下沉到配置常量的 spec，或删除以免虚增断言数。

4. **[Suggestion] 第 86 行把实例 id 钉成 `legacy-${id}`。** design.md 只规定 `ConfigProviderInstance` 六键（:152），未规定 id 形态；当前钉法把实现细节（`LEGACY_INSTANCE_ID_PREFIX`）变成契约，后续改 id 方案会无故转红。建议改断「id 稳定且按 provider 去重」（例如两次迁移后 id 集合相等）。

5. **[FYI] 与既有 `config-providers-migration.spec.ts` 存在实质重叠。** 既有 spec 已覆盖「完整旧配置 / 用户删空后再读 / 未持久化 / 非空数组已持久化 / quota 缺键补齐」（:61/:143/:155/:162/:180），文件头声称「并行而不重叠」与实际不符。矩阵化本身可接受（任务要求表驱动），仅提示后续改行为语义时两处需同步维护。

### 自跑变异反证（每次只改 `src/shared/config.ts` 一行，跑完原样还原）

| 变异 | 改动 | 结果 | 转红的用例 |
| --- | --- | --- | --- |
| MUT-A | 闸门退回「空即未迁移」（`existing.length > 0`） | RC=1，1 failed | 空态第三档（带旧痕迹 + `[]`）——实现者称 MUT1 首轮不红、补该档后转红，复核属实 |
| MUT-B | `kind: id` → `kind: 'opencode'` | RC=1，5 failed | 完整旧配置五条 |
| MUT-C | 非法值 `return []` → `continue` | RC=1，4 failed | 非法值四形态 |
| MUT-D | `credentialRef` 搬旧 `apiKey` | RC=1，5 failed | 完整旧配置五条 |
| MUT-E | 遍历 `Object.keys(providers)` | RC=1，1 failed | 未知 provider 直调层 |
| MUT-F | 无视闸门恒扫旧行 | RC=1，2 failed | 空态第三档 + 完整旧配置幂等（**空旧配置幂等未红**，见 FINDINGS 2） |
| MUT-G | 缺 `quota` 整行 → `null` | RC=1，1 failed | 「quota 整行缺省」档 |
| MUT-H | 缺键不补默认（取 `undefined`） | RC=1，1 failed | 「quota 缺某个键」档 |

还原校验：`src/shared/config.ts` 与改前全文比对 identical=True；`git diff --stat HEAD -- packages/dsh-cost-panel/src` 输出为空；`git status --porcelain -uall` 无新增改动。
MUT9（schema 层不丢未知键）与 FINDINGS 1 同源：该锚点在实现里不存在，实现者「未实施」的判断正确，但不能就此认定该层已被覆盖。

### REMEDIATION

必改 FINDINGS 1、2（均在同一测试文件内，合计 ≤10 行）；3、4、5 可一并处理或转 follow-up。改后只需复跑 `vitest run tests/behaviors/config-providers-migration-matrix.spec.ts --maxWorkers=1` 与 `pnpm -C packages/dsh-cost-panel test`，并在回执中给出 FINDINGS 2 对应新起点在 MUT-F 下转红的证据。

### SUMMARY

矩阵覆盖按任务字面齐备、变异反证经自跑复核成立、边界与门禁全绿，但未知 provider 的 schema 层断言依赖一个经实测为假的前提，且幂等组的第二起点恒真，须整改后方可接受。
