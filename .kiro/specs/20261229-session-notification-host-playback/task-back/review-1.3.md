---
STATUS: APPROVED
TASK: 1.3
RC: 1
EVIDENCE: task-back/impl-1.3.log
---

## 变更摘要

评审结论：APPROVED。新增 `src/shared/quiet-hours.ts` 与 `tests/shared/quiet-hours.spec.ts`，design 规定的 6 个导出逐字对应，18 条用例全绿，`typecheck` RC=0，改动全在 `_Boundary: QuietHours_` 内；包级 3 条红经独立核实属 1.2 遗留、由 1.5/4.3 承接。

- 契约：`QuietRange` / `ParsedQuietHours`（`reason:'format'|'equal'`）/ `parseQuietHours` / `serializeQuietHours` / `isValidQuietRange` / `isQuietAt`，签名与 design 283–312 行一致，无增删。
- 命中语义：空列表 `false`；`start<end` 为 `[start,end)`；`start>end` 为 `now>=start || now<end`；`start===end` 永不命中；非法时段不参与命中；取 `getHours()/getMinutes()` 本地时刻。
- 解析：去首尾空白、忽略空行、`HH:MM-HH:MM` 且时 0–23 / 分 0–59；非法行登记进 `invalid` 而不进 `ranges`（design「不变量」的运行期降级），`serialize` 与 `parse` 互逆。
- 边界：仅 2 个新文件；未碰 host / client / schema / `tasks.md`；模块零 import、零运行时依赖、无配置耦合。
- 机械面：`typecheck` RC=0；`oxlint --deny-warnings` RC=0；两文件无 TODO/FIXME 占位、无密钥。

## 证据明细

### 1. 机械检查

| 检查 | 命令 | 结果 |
|---|---|---|
| 包级测试 | `pnpm -C packages/dsh-session-notification test` | RC=1；`Test Files 2 failed \| 18 passed (20)`、`Tests 3 failed \| 297 passed (300)`；`quiet-hours.spec.ts` 18/18 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0（无 `error TS`） |
| lint | `pnpm lint` | RC=0（oxlint `--deny-warnings`） |
| 格式 | `pnpm fmt:check` | RC=1，6 文件：本任务新 spec + 1.2 的 `shared/fields.ts`、`tests/shared/config.spec.ts` + 未跟踪 `.research/*`×3 |
| 占位标记 | grep `TBD\|TODO\|FIXME\|HACK\|XXX` 于 2 个新文件 | 0 处 |
| 密钥 | grep `api[_-]?key\|secret\|token\|password\|sk-` 于 2 个新文件 | 0 处 |
| 仓门禁 | `pnpm check:repo` | RC=1，仅 `.research` 的 `R-REPO-LAYOUT`（mtime 11:51，早于本任务） |
| 边界 | 与 `_Boundary: QuietHours_` 比对 | WITHIN（2 个新文件） |

### 2. 3 条红的独立归属（未采信实现者报告）

| 失败断言 | 根因（本次独立核对） | 承接 |
|---|---|---|
| `tests/host/behaviors/config.spec.ts` C0 | `src/shared/config.ts` 在 HEAD `215899b` 已是 9 键（`volume` + 两开关 + `repeatIntervalMinutes` + `systemNotification` + `quietHours`），断言仍为旧值面 | 1.5 |
| 同文件 C1「配置面零开关：恰为 volume + 三行事件」 | 同上，`parse({})` 键集断言未改 | 1.5 |
| `tests/client/components/settings/settings.spec.tsx`「回落值与 CONFIG_DEFAULTS 逐键相同」 | `src/client/index.ts` 的 `configOf` 只投影 4 键（边界外） | 4.3 |

判据：`grep -rn 'quiet-hours' packages` 显示两个新文件不被任何生产/测试文件引用；上述失败文件自 `215899b` 起未改动（`git status` 仅 2 个新文件为未跟踪）；`impl-1.2.md:79-81` 已登记同一批红与同一承接任务。故 3 条红非本任务缺陷，也不可于本边界内消绿。

### 3. 需求覆盖（6.1–6.6）

| 需求 | 承载 | 证据 |
|---|---|---|
| 6.1 空列表不静音 | `isQuietAt` | `isQuietAt([], at(23,30)) === false` |
| 6.2 任一时段命中即静音全部提醒 | `isQuietAt` 单布尔门 | 单组命中用例；通道门禁由 2.3 消费该布尔值 |
| 6.3 结束早于开始按跨 00:00 | `hits` 交叉分支 | 23:30 / 00:00 / 07:59 命中，08:00 / 22:59 不命中 |
| 6.4 静音结束不补发 | 本边界无观察面（模块不排队） | 须由 2.3 断言，见 Finding 3 |
| 6.5 起止相同视为无效 | `parse` 登记 `equal`；`isValidQuietRange` 拒绝；命中恒 false | 三处各有用例；设置页拒绝保存属 5.2 |
| 6.6 多组任一命中 | `some(hits)` | 两组用例（13:30 命中 / 11:00 不命中） |

### 4. 测试质量

- 18 条断言的是真实取值（解析结果对象、序列化字符串、`isValidQuietRange` 布尔、命中边界 9:00/8:59/11:59/12:00 与跨午夜 23:30/00:00/7:59/8:00/22:59），破坏实现即失败；未用 mock、未只搭架子。
- 绑定力交叉核验：实现者称骨架期「11 红 / 7 绿」。按 18 条用例逐条点算，空实现下恰好 7 条成立（空文本解析、空序列化、空列表不静音、相等不命中、非法不命中、`isValidQuietRange` 两条 false），与报告一致，RED 证据可信而非事后编造。
- 测试用本地时刻构造 `Date`（`new Date(2026,0,5,h,m)`），不依赖运行时区，与 design「`now` 为本地时间」前置条件一致。

### 5. Findings

1. **Suggestion** — `tests/shared/quiet-hours.spec.ts:3-8` 的四项 import 可单行（`oxfmt` 会合并），使 `pnpm fmt:check` 多一个偏差文件；这是 6 个偏差文件中唯一由本任务引入的。建议提交前对这两个新文件跑一次 `oxfmt`（另 4 个属 1.2 遗留与未跟踪 `.research/`，不在本边界）。
2. **Suggestion** — 跨午夜分支的「开始时刻含入」只间接覆盖：断言了 23:30，未断言 23:00 整。建议补一条 `isQuietAt([{start:'23:00',end:'08:00'}], at(23,0)) === true`，把 `current >= start` 的边界钉住。
3. **FYI** — 需求 6.4 在 `QuietHours` 边界内无观察面（本模块只给判定、不含队列）；2.3 的验收已含「静音期间到期不发出且不补发」，须在该任务的测试里显式断言，不能由本任务顺带结案。
4. **FYI** — 未跟踪目录 `.research/` 触发 `check:repo` 的 `R-REPO-LAYOUT`，会让本任务提交时的 pre-commit 门禁变红；其 mtime 11:50 早于本任务开工，属工作区既存状况，建议控制器清理或纳入忽略，不要用 `--no-verify` 掩盖。
