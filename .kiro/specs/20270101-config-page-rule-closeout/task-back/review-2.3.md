---
VERDICT: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md ｜ 评审复跑 pnpm -C packages/dsh-open-design-mcp test ｜ RC=0 ｜ 失败清单=无
---

## 评审结论

任务 2.3 的实现与已批准 spec 一致，落在 `OpenDesignTestCopy` 边界内，机械验证通过；一条 Important 发现属边界外、`tasks.md` 无任务承接的文档同步缺口，不构成对本任务实现的驳回，须由控制器指派承接（详见发现 1）。

结论性的四点核实：

1. **旧拼接键已从实现与测试中删除**：`src/client/i18n/index.ts` 的 `KEY` 与 zh/en 两侧字典都不再含 `testFailedTitle` / `testFailedBody` / `testTimedOut`；全包（`packages/**`）对这三个键的出现只剩两处**负例断言**（`connection-view.spec.ts:252-254` 的「已移除」清单、`locales.spec.ts:174` 的旧键消失断言），属预期而非残留。
2. **`MIDDLE_DOT` 拼接不再存在**：`connection-view.ts` 中该常量已删除，文件内已无任何模板字符串插值（`rg -n '\$\{'` 零命中）；`probeSentenceOf` 的失败支只保留 `fmt(t(key), { stage: t(STAGE_KEYS[probe.stage]), message: probe.message })` 一次填充，成功句、`statusTier: 'red'`、阶段映射与 `openDesignConnectionViewOf` 入参出参形态未变，与 design「Responsibilities & Constraints」第 4–5 条逐字对齐。
3. **两条新模板与设计逐字一致**：zh `测试失败 · {stage} · {message} — 先启动 Open Design，再重试。` / `测试失败 · {stage} · 等待超时 · {message} — 先启动 Open Design，再重试。`；en `Test failed · {stage} · {message} — start Open Design first, then retry.` / `Test failed · {stage} · Timed out · {message} — start Open Design first, then retry.`，与 design.md 第 283–284 行完全相同（含 `Timed out` 大小写）。
4. **`copy-audit` 仍为精确等值**：分母由 31 改为 30（旧 3 键换新 2 键，键数净 −1，读数自洽），仍用 `toBe(30)` 与 `toEqual([])` 的精确断言，未改成区间或 `toContain` 松弛；`KNOWN_ASSEMBLIES = []` 与拼句零命中未动。`locales.spec.ts` 的新断言同样是逐字 `toBe` + 占位符集合 `toEqual(['message','stage'])`。

### 发现

**1. Important（边界外、无任务承接）— 标准档仍在引用已被本任务删除的键。**

`docs/standards/08-配置页.md:449` 与 `:477`（`R-CONFIG-STATUS-ACTION`）把 `testFailedBody`「{message} — 先启动 Open Design，再重试。」与 `open-design i18n :119` 当作现行正例引用；本任务删除该键后，该处引用的键名与整句都不再存在于实现（现为 `testFailedSentence`，zh `i18n/index.ts:122`），维护者按条款复核会查不到对象。行号指针本身在 2.3 之前已有 −5 漂移（改动前 `testRunningTitle` 实为 `:119`，条款写 `:114`），本次键删除使这一处从「行号偏」升级为「对象不存在」。

该文件在任务 2.3 的 `_Boundary: OpenDesignTestCopy_` 之外（控制器亦明令「不得改规则文档」），`tasks.md` 中任务 5（`StandardClauses`）只重写 `R-CONFIG-ENABLE-GATES` / `R-CONFIG-SECTION-ORDER` / `R-CONFIG-SLOT-BUNDLE` 三条，任务 4、6 管审计、台账与旧档注记——**当前没有任何任务承接 `R-CONFIG-STATUS-ACTION` 这两处引用**。因此不判为 2.3 的边界违约，但需控制器在收口前指派承接（建议并入任务 5 的「相关修订记录」或任务 6 的登记同步），否则需求 6.1「结论与证据一致」在规则面留一处不可核验的旧键引用。

**2. Suggestion — 否定断言用了硬编码中文串。** `connection-view.spec.ts:170,181` 与 `settings-card.spec.tsx:546` 用 `'等待超时'` 字面量断言超时语缺失/存在。键删除后确无处取词，可接受；若后续再调模板，这两处会与字典脱钩（漏改即静默不测）。可在 en 侧或模板区分段上取锚点，成本更低且不依赖具体措辞。

**3. FYI — 未改动且无需改动的面已确认。** `parameters-section.spec.tsx` / `register.spec.tsx` 经检索确无旧键与旧失败句引用，实现者报告第 13 行的「未改动」成立；figma / ui-plus / 共享包 / `tasks.md` 均无改动（`git status --porcelain` 只有 6 个包内文件与未跟踪的 `impl-2.3.md`）。

## 证据

### 事实来源

- `git diff`（252 行，含全量改动）+ `git status --porcelain`：改动 6 个文件，新增未跟踪 1 个（`task-back/impl-2.3.md`），无其它文件、无暂存、无提交。
- `git show HEAD:packages/dsh-open-design-mcp/src/client/i18n/index.ts`：用于核对改动前键与行号，确认发现 1 的行号漂移早于本任务。

### 机械检查

| 检查 | 结果 |
| --- | --- |
| 包测试 `pnpm -C packages/dsh-open-design-mcp test` | PASS，RC=0，`Test Files 24 passed (24)`、`Tests 303 passed (303)`，日志 `/tmp/r23-test.log` |
| 类型锁 | `satisfies Record<OpenDesignMcpKey, string>` 仍在 zh/en 两侧（`index.ts:137`、`:198`），键集与新 `KEY` 锁步 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（6 个改动文件均零命中） |
| 硬编码密钥 | CLEAN（无新增凭据类字面量） |
| 静态检查 | PASS（TS 类型锁 + 测试即可覆盖本任务面；未另跑 `pnpm check:all`，按控制器要求） |
| 边界 | WITHIN（`connection-view.ts`、`i18n/index.ts`、4 个相关测试、`task-back/impl-2.3.md`） |
| 边界审计 | CLEAN（无跨边界隐藏依赖、无集成化漂移；共享 `fmt` 与包字典依赖方向未变） |
| RED 阶段 | VERIFIED（`/tmp/task-2.3-red.log`，RC=1，248 行；失败项正是新断言：`expected 31 to be 30`、`expected undefined to be '测试失败 · {stage} · {message}…'`、`KEY 仍含旧键 testFailedTitle`、分组表 `Set{…36} vs Set{…38}`，与本任务验收标准直接相关） |

### 需求 / 设计对照

- 需求 3.3（仍有效但遗漏事项在本规格补齐并加测试）：多段字典拼句这一遗漏由两条自包含模板 + 逐字断言闭环，旧键从实现与测试删除。
- 需求 6.1（结论与证据一致、边界内改动）：代码面一致且证据可复跑；规则面残留见发现 1。
- design「OpenDesignTestCopy」「Error Handling」「Testing Strategy → open-design 文案」「File Structure Plan」：新键名、中英文串、单次 `fmt` 填充、旧键删除、`connection-view.spec.ts` / `settings-card.spec.tsx` / `locales.spec.ts` 三处断言更新逐条落地；`File Structure Plan` 所列文件面之外无改动。
- 测试有效性（判据：破坏实现后测试是否红）：RED 日志已给出实证——旧三段拼句与新模板不相等时 `connection-view.spec.ts`、`settings-card.spec.tsx` 同时红，故该组断言确实守护本行为，不是搭架子。
