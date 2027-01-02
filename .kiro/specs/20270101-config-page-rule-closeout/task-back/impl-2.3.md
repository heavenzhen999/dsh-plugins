---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- 字典：以 `testFailedSentence` / `testFailedTimeoutSentence` 两条自包含模板替换 `testFailedTitle` / `testFailedBody` / `testTimedOut`；中英文串逐字取自 `design.md` 的 `OpenDesignTestCopy` 段。
- `probeSentenceOf` 按 `probe.timedOut` 二选一取键，只做 `fmt(t(key), { stage, message })` 填充；删除 `MIDDLE_DOT` 与任何模板串拼接。成功句、`statusTier: 'red'`、阶段映射与 `openDesignConnectionViewOf` 入参出参均未改。
- 测试：`connection-view.spec.ts` 改为逐字相等断言两条填充句（含阶段与 `message`，超时句含「等待超时」且非超时句不含），并把旧键移入「已移除」清单；`settings-card.spec.tsx` 失败句改用新键；`locales.spec.ts` 新增两条模板逐字 + 占位符 `message`/`stage` + 旧键消失断言，分组表同步；`copy-audit.spec.ts` 冻结读数按实际键数校准为精确等值 30。
- `parameters-section.spec.tsx` / `register.spec.tsx` 经检索无旧键或旧失败句引用，未改动。

## 证据明细

### RED（先改测试，2027-01-01）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`

- 输出：`/tmp/task-2.3-red.log`（248 行），`RC=1`
- 计数：`Test Files 4 failed | 20 passed (24)`、`Tests 7 failed | 296 passed (303)`
- 关键失败行：
  - `copy-audit.spec.ts > 分母口径…读数为 30 条` → `AssertionError: expected 31 to be 30`
  - `locales.spec.ts > 每个词条都归属某个界面分支` → `expected Set{…(36)} to deeply equal Set{…(38)}`（新键未登记进分组表 / 字典）
  - `locales.spec.ts > 失败描述句两条模板各一份` → `expected undefined to be '测试失败 · {stage} · {message} — 先启动 Open…'`
  - `locales.spec.ts > 旧失败标题 / 失败正文 / 超时拼接键已从 KEY 与两侧字典移除` → `KEY 仍含旧键 testFailedTitle: expected true to be false`
  - `connection-view.spec.ts > 测试成功…测试失败…`（旧三段拼句与新键模板不相等）
  - `connection-view.spec.ts > 旧结果详情句键与旧错误句键已从 KEY 移除…` → `KEY 仍含旧键 testFailedTitle`
  - `settings-card.spec.tsx > 测试失败：失败原因与下一步由描述行承载…`（失败句断言改用新键后不成立）

### GREEN（实现后）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1 > /tmp/task-2.3-test.log 2>&1; echo RC=$?`

- 输出：`/tmp/task-2.3-test.log`（41 行），`RC=0`
- 计数：`Test Files 24 passed (24)`、`Tests 303 passed (303)`
- 文案审计自述：`[copy-audit] dsh-open-design-mcp 字典命中率 30/30（键 30 / 字面量 0）`、`拼句命中 0 条（存量期望 0 / 新增 0）`
- 类型锁：`pnpm -C packages/dsh-open-design-mcp typecheck` → `RC=0`（`/tmp/task-2.3-typecheck.log`）；`satisfies Record<OpenDesignMcpKey, string>` 确认 zh/en 键集与新 `KEY` 一致。

### 改动文件（6 个，全部在允许清单内）

1. `packages/dsh-open-design-mcp/src/client/i18n/index.ts`：`KEY` 与 zh/en 字典换键（两条模板逐字按设计）。
2. `packages/dsh-open-design-mcp/src/client/components/settings/connection-view.ts`：`probeSentenceOf` 二选一取键 + 单次填充，删除 `MIDDLE_DOT`。
3. `packages/dsh-open-design-mcp/tests/client/components/settings/connection-view.spec.ts`：逐字断言两条填充句 + 键清单增删。
4. `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`：失败句断言改用 `testFailedSentence`，并断言不含超时语。
5. `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`：分组表换键 + 两条模板逐字 / 占位符 / 旧键消失断言。
6. `packages/dsh-open-design-mcp/tests/client/i18n/copy-audit.spec.ts`：冻结读数 `31` → `30`（仍为精确等值，未放宽）。

### 需求 / 设计核对

- 需求 3.3（仍有效但遗漏事项在本规格补齐并加测试）：多段字典拼句这一遗漏已由自包含模板 + 逐字断言闭环，旧键从实现与测试中删除。
- 需求 6.1（结论与证据一致、边界内改动）：改动仅落在 `OpenDesignTestCopy` 的 `File Structure Plan` 文件面内；未触碰 `tasks.md`、共享包、figma、ui-plus、规则文档，未提交 git、未运行 `pnpm check:all`。
- 设计 `OpenDesignTestCopy`：新键中英文串、`fmt` 单次填充、保留成功句 / 红色档位 / 阶段映射 / 返回结构——逐条对齐。
- 设计 `Error Handling`（字典缺键 / 类型漂移、占位符不匹配）：`satisfies` 类型锁 + `locales.spec.ts` 占位符与逐字断言兜底；未用空串或英文回退掩盖漏键。
- 设计 `Testing Strategy → open-design 文案`：`connection-view.spec.ts`（逐字填充句、超时语只在超时模板、旧键删）、`locales.spec.ts`（新键存在 / 旧键不存在 / 占位符 `stage`+`message` / 中英文有效）逐条落地。
- 设计 `File Structure Plan`：实际 diff 仅含允许的两个实现文件与四个测试文件，无新增文件。
