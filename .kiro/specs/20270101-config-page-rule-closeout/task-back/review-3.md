---
VERDICT: APPROVED
TASK: 3
RC: 0
EVIDENCE: task-back/negative-checks.md
---

## 评审结论

- 任务 3「重放启用门控与配置页段序的负例并留下记录」满足 `tasks.md` 的可观察完成条件：两次负例真实发生且失败输出自解释，撤销后包测试恢复全绿，最终改动仅保留允许的测试断言消息与记录文件。
- 机械检查：包测试 `RC=0`（`Test Files 24 passed (24)`、`Tests 303 passed (303)`，评审时由本评审者重跑）；改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；diff 只含两处中文失败消息字面量，无密钥或凭据模式；定点格式、静态分析与类型检查均 `RC=0`。
- 边界：`git status --porcelain` 与 `git diff --name-only HEAD` 一致，仅 `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（+8/−2：两处既有 `expect` 增加消息参数，断言语义不变），另有两份新增记录 `task-back/negative-checks.md`、`task-back/impl-3.md`；共享保存边界、open-design 卡源码、figma 包、规则文档与 `tasks.md` 均与 HEAD `4a6ae03` 逐字一致，越界为零。
- ENABLE-GATES：注入点在设计指定的等效保存边界 `plugin-config-page.tsx` 的 `FormConfigPage.onSave`（254–275 行，`prepareSave` 落地 edits 之后、`actions.save()` 之前）新增 `actions.edit('enabled', 'true')`，净 `+1` 行；失败输出同时含 `R-CONFIG-ENABLE-GATES`、`enabled`、草稿 `false` 与实际 `true`，并附 `"value": false` → `"value": true` 的写入差异；计数 `1 failed | 302 passed (303)`、`RC=1`。
- SECTION-ORDER：注入 open-design 卡根末尾追加 `<section ... data-config-section="status" />`，净 `+2` 行；失败首条即 `R-CONFIG-SECTION-ORDER` 的段清单断言，实测 `[ 'parameters', 'verify', 'status' ]` 对期望 `[ 'parameters', 'verify' ]`，同时暴露段数与段序；计数 `2 failed | 22 passed`（文件）、`5 failed | 298 passed`（用例），`RC=1`。
- 撤销与回归：两处注入以精确删除撤销（未用 `git checkout`/`reset`/`stash`），注入特征字符串检索 0 命中；撤销后包测试 `RC=0`、`24 files / 303 tests`，与注入前基线同读数。
- 记录字段齐全：日期、被测命令、注入位置（含行号与 diff 摘要）、注入前基线、实际失败摘要、撤销方式、撤销后回归、残留检查逐项在位，并写明「旧条款卡内保存位置已不存在、改用共享保存边界」的适配理由与「figma 未注入故未重跑」的口径，符合 design `NegativeCheckEvidence` 的 Responsibilities 与 Implementation Notes。
- 唯一 Finding（Suggestion，非阻塞）：`negative-checks.md` 第 46 行与 `impl-3.md` 第 30 行把 figma 侧同口径断言的出处写成 `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx` 第 265、269 行，这两行实际是段清单与单段查询的辅助函数定义；断言本体在同文件 350–354 行（`['params','verify']`、`status` 段为 null、单段唯一性）。结论「断言已存在」成立，仅行号指错，建议任务 5 回填两条条款负例段时顺手改正。

## 证据

### 1. 实际改动与边界

| 核对项 | 命令 | 读数 |
| --- | --- | --- |
| 工作区状态 | `git status --porcelain` | `M .../register.spec.tsx`；`?? task-back/impl-3.md`；`?? task-back/negative-checks.md` |
| 相对 HEAD 改动 | `git diff --name-only HEAD` | 仅 `register.spec.tsx` |
| 起始基点 | `git log --oneline -3` | HEAD=`4a6ae03`，含任务 2.1/2.2/2.3 的三次提交 |
| 保留改动形态 | `git diff` 该测试文件 | `+8/−2`，两处 `expect(...)` 增加第二参数（消息字符串），未增删断言、未放宽判据 |

保留的两处消息：

1. 段清单断言 → `'R-CONFIG-SECTION-ORDER：MCP 类配置页只应有 parameters、verify 两段且顺序固定，段数或段序不符即违规'`；
2. 保存入参断言 → `'R-CONFIG-ENABLE-GATES：保存入参的 enabled 必须随草稿（此处草稿已切为 false），不得写成与草稿无关的常量 true'`。

### 2. 负例一 ENABLE-GATES（真实性与可读性）

- 注入 diff（`/tmp/task-3-inject-enable.diff`）：`@@ -266,4 +266,5 @@ function FormConfigPage(...)`，在 `actions.edit(field, text)` 循环之后、`actions.save()` 之前插入 `actions.edit('enabled', 'true')`；与记录声明的行段（254–275 行）一致，位置核对通过（已直读该文件 248–277 行确认）。
- 失败日志（`/tmp/task-3-od-enable-injected.log`）：第 55 行失败消息含条款号、`enabled`、`false`、`true`；第 66–69 行给出 `"enabled"` 写操作 `- "value": false` / `+ "value": true`；计数 `1 failed | 23 passed (24)`、`1 failed | 302 passed (303)`。
- 注入前基线（`/tmp/task-3-od-baseline.log`）：`24 passed (24)`、`303 passed (303)`、`RC=0`。

### 3. 负例二 SECTION-ORDER（真实性与可读性）

- 注入 diff（`/tmp/task-3-inject-section.diff`）：卡根末尾 `+` 空行与 `<section className={styles.section} {...{ [SECTION_ATTR]: 'status' }} />`，净 `+2` 行。
- 失败日志（`/tmp/task-3-od-section-injected.log`）第 79 行：`AssertionError: R-CONFIG-SECTION-ORDER：…段数或段序不符即违规: expected [ 'parameters', 'verify', 'status' ] to deeply equal [ 'parameters', 'verify' ]`；计数 `2 failed | 22 passed`（文件）、`5 failed | 298 passed`（用例），其余 4 条为同源连带结构失败。

### 4. 撤销、残留与回归

- 残留日志（`/tmp/task-3-residual.log`）：porcelain 仅测试文件一行；`git diff --stat -- packages/dsh-plugin-shared packages/dsh-open-design-mcp/src packages/dsh-figma-mcp` 为空；注入特征检索 `none-enable` / `none-section` / `none-marker`。
- 本评审者独立复核：`grep -rn "actions.edit('enabled', 'true')" packages/dsh-plugin-shared/src` 与 `grep -rn "SECTION_ATTR\]: 'status'" packages/dsh-open-design-mcp/src` 均 0 命中。
- 撤销后回归（`/tmp/task-3-od-final.log`）：`24 passed (24)`、`303 passed (303)`、`RC=0`，与基线读数完全一致。
- 本评审者重跑：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → `RC=0`、`Test Files 24 passed (24)`、`Tests 303 passed (303)`（本次评审日志 `/tmp/review3-pkg.log`）。
- 定点门禁（`/tmp/task-3-gate.log`）：`FMT_RC=0`（oxfmt `--check`）、`LINT_RC=0`（oxlint `--deny-warnings`，0 warning / 0 error，140 rules）、`TSC_RC=0`（`tsc --noEmit`）。

### 5. 记录完整性对照（design `NegativeCheckEvidence` / task 3 第 3 条）

| 必备字段 | 位置 | 判定 |
| --- | --- | --- |
| 日期 | `negative-checks.md` 第 3、18、34 行 | 在位（2027-01-01） |
| 被测命令 | 第 19、36 行 | 在位（含 `--maxWorkers=1`） |
| 注入位置（含 diff 摘要与行号） | 第 21、38 行 + 两份 `/tmp/task-3-inject-*.diff` | 在位，位置经直读源码核对 |
| 注入前基线 | 第 20、37 行 | 在位（24/303、RC=0） |
| 失败摘要 | 第 23、24、40、41 行 | 在位，与原始日志逐字一致 |
| 撤销方式 | 第 25、42 行 | 在位（精确删除，未用破坏性回滚） |
| 撤销后回归 | 第 48–52 行 | 在位（RC=0、24/303 + 定点门禁） |
| 残留检查 | 第 54–60 行 | 在位（三项，均经独立复核） |
| 适配理由 / 未覆盖项 | 第 8–12 行、`impl-3.md` 第 48–52 行 | 在位（共享保存边界替代旧卡内位置；figma 未注入未重跑） |

### 6. spec 一致性

- requirements 2.1：注入后既有保存用例真实失败并指出 `enabled` 与草稿不一致 → 满足；2.2：现有断言对该注入本已敏感，本次只补可读消息，判定口径在记录第 29 行写明 → 满足；2.3：撤销后包测试 `RC=0` → 满足；4.4：段序负例给出条款号与实测三段清单，可作为条款判定方式的可执行实例 → 满足。
- design `Testing Strategy`「为保存入参断言补可读错误消息」与 `Error Handling`（不削弱既有判定、不放宽断言）一致，未出现静默替换或降低断言的做法。
- `File Structure Plan` 的 `NegativeCheckEvidence` 落点 `task-back/negative-checks.md` 与 `Modified Files` 中的 `register.spec.tsx` 均在计划内，无越界文件。
