---
STATUS: APPROVED
TASK: 1.5
RC: 1
EVIDENCE: task-back/impl-1.5.log
---

## 变更摘要

评审结论：APPROVED（第 2 轮，方案 A 修订后）。控制者已把静音时段长度上限从 schema 迁到共享解析器，spec 三处（design 156 / QuietHours 契约 300–311 / Data Contracts 631、tasks 1.5 与 `_Boundary: Host Config, QuietHours_`）与实现一致；实现新增 `MAX_QUIET_HOURS_TEXT_LENGTH=1024`、`ParsedQuietHours.overLength`、`reason:'length'`，超长整段拒绝且运行期按无静音时段降级（fail-open，与需求 6.1 一致，不会退化成全天静音）。

上一轮的两个阻塞/重要项均已闭合：长度上限有了真实落点（解析器 + 双层断言），`config.ts` 的注释也改成「上限由 `shared/quiet-hours.ts` 解析器承担」。包级唯一红仍是 `settings.spec.tsx`（4.3/5.1 承接），`check:code` 唯一红仍在 `src/shared/types/config.ts:11`（1.2 遗留）；本任务改动面内 test / typecheck / check:host / check:test 全绿。

遗留一项不属实现者职责的 spec 残留：`design.md:280` 仍写「文本长度上限在 schema」，与同文档 156/631 相反，须由控制者就地改掉（不改会让 spec 自相矛盾，也是上一轮冲突的原始出处）。

## 证据明细

### 1. 机械检查（本轮独立复跑）

| 检查 | 命令 | 结果 |
|---|---|---|
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=1，`Tests 1 failed \| 325 passed (326)`；唯一失败 `settings.spec.tsx > 契约 · 默认值单一真源 > 行为入口的回落值与 CONFIG_DEFAULTS 逐键相同`（客户端 `configOf` 只投影 4 键，4.3/5.1） |
| 类型检查 | `pnpm -C … typecheck` | RC=0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0，`check:host通过（扫描 6 项）` |
| test 门禁 | `node scripts/check/r-test/index.mjs` | RC=0，`check:test通过（扫描 5 项）` |
| code 门禁 | 实现者 `impl-1.5-code.log` | RC=1，仅 `src/shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（1.2） |
| 占位标记 / 密钥 | grep（4 个改动文件） | 0 处 / 0 处 |
| 边界 | 与 `_Boundary: Host Config, QuietHours_` 比对 | WITHIN：`host/behaviors/config.ts`、`shared/quiet-hours.ts` + 两个对应 spec |

用例增量为 323 → 326（+3）：`quiet-hours.spec.ts` 18 → 20（+2 长度上限），`host/behaviors/config.spec.ts` 27 → 28（+1 双层协作断言）。

### 2. RED 阶段（第 2 轮）

`impl-1.5-round2-red.log`：实现前 `tests/shared/quiet-hours.spec.ts` 得 `20 tests | 3 failed`，失败为 `TypeError: expected value must be number or bigint, received "undefined"`（`MAX_QUIET_HOURS_TEXT_LENGTH` 尚未导出）+ 断言对象缺 `overLength`，方向正确、非搭架子；`impl-1.5-round2-green.log` 同一文件 `20 passed`。判 VERIFIED。

### 3. 契约与实现逐条核对

| design 条款 | 实现 | 判定 |
|---|---|---|
| `MAX_QUIET_HOURS_TEXT_LENGTH = 1024` 导出（design 304） | `shared/quiet-hours.ts` 导出同名常量并加说明注释 | 一致 |
| `ParsedQuietHours` 含 `overLength`、`reason` 联合含 `'length'`（design 300–301） | 接口逐字一致，正常路径返回 `overLength: false` | 一致 |
| 超长时 `overLength=true` 且返回 `reason:'length'` 条目（design 311） | `text.length > MAX` 早返回 `{ ranges: [], invalid: [{ line: text, reason: 'length' }], overLength: true }` | 一致 |
| `quietHours` 不设 schema 约束（design 631 / tasks 1.5） | `z.string().default(CONFIG_DEFAULTS.quietHours).volatile()`，无 `.max()` | 一致 |
| 设置卡拒绝保存（design 631） | 归 5.2；本任务已提供 `overLength` 供其判定 | 承接就位 |
| 边界值语义「超过」 | 测试用空格补齐到恰好 1024 字符，断言照常解析出 `09:00-12:00` | 边界正确（严格大于） |

双层协作断言（`config.spec.ts:164-169`）把「schema 原样存取 + 解析器整段拒绝」钉在一起，是上一轮缺口的真实回归点，不会被后续改动悄悄丢掉。

### 4. 发现

1. **Important（spec 残留，非实现者职责）**：`design.md:280` 仍写「`quietHours` 的文本长度上限在 schema」，与 156/631 相反；控制者修订 design 时漏改。须就地改成「上限由 `shared/quiet-hours.ts` 的 `parseQuietHours` 承担」，否则 spec 自相矛盾，且这是上一轮 `.max(1024)` 冲突的原始出处，留着会被后人当依据重新加回。
2. **Suggestion（5.2 消费面）**：超长分支把整段文本塞进 `invalid[0].line`，而 `line` 字段语义是「一行」。design 未钉该语义，但 5.2 若按 `line` 文本匹配行来标红，这条永远匹配不到任何行。建议 5.2 只读 `overLength` 做整段错误提示，或在 design 里写死 `line` 在超长场景的取值。
3. **FYI**：`MAX_QUIET_HOURS_TEXT_LENGTH` 注释写「字符数」，实现用 `text.length`（UTF-16 码元）。时段文本只含数字/冒号/换行，二者等价，无需改；若要严格，改注释口径即可。
4. **FYI**：超长整段拒绝后 `ranges` 为空 → 运行期不静音（fail-open），与需求 6.1「空列表不静音」、6.4「不补发」同向，且不会因配置损坏退化成全天静音；符合 design「非法行运行期降级」的不变量。

### 5. 边界审计

四项改动全在 `_Boundary: Host Config, QuietHours_` 内；`parseQuietHours` 仍是纯函数、无宿主依赖，`host/behaviors/config.ts` 未因长度上限引入对新模块的导入（注释只描述归属），无跨边界耦合、无隐藏依赖。`tasks.md` 的修订属控制者面，不计入本任务改动。判 CLEAN。
