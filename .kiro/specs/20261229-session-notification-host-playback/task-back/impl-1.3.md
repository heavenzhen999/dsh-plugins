---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-1.3.log
---

# 任务 1.3 实现报告：静音时段解析与命中规则

## 变更摘要

本任务只新增静音时段共享模块与其单元测试，未触碰 host / 客户端 / 配置 schema 等其他文件。

- `packages/dsh-session-notification/src/shared/quiet-hours.ts`（新增，纯函数模块）
  - 契约照 design「QuietHours」：`QuietRange`、`ParsedQuietHours`、`parseQuietHours`、`serializeQuietHours`、`isValidQuietRange`、`isQuietAt`。
  - 解析：按行切分、去首尾空白、空行忽略；每行须匹配 `HH:MM-HH:MM`，时 0–23、分 0–59，否则登记 `reason: 'format'`；起止分钟数相等登记 `reason: 'equal'`；非法行不进入 `ranges`（运行期降级只取合法行）。
  - 序列化：`start-end` 每行一组，空列表为空字符串，与解析互为逆运算。
  - 命中：由 `Date` 取本地时分换算当日分钟数；空列表恒 `false`；`start < end` 为 `[start, end)`，`start > end` 为 `now >= start || now < end`（跨 00:00），`start === end` 永不命中；格式非法时段不参与命中；多组用 `some` 短路。
- `packages/dsh-session-notification/tests/shared/quiet-hours.spec.ts`（新增，18 用例）：解析（多组/空行/空白/格式非法四例/equal/空文本）、序列化（多行/空/逆运算）、`isValidQuietRange`（合法/相等/格式越界）、命中（空列表、单组、多组任一命中、跨 00:00 两侧与两个边界、`[start,end)` 边界、相等永不命中、非法不命中）。判定时刻用本地时间构造，不依赖运行时区。

未走 Feature Flag Protocol：该模块是无运行时开关承载点的纯函数新模块（无默认关闭的分支可挂 flag，design 也未要求），按标准 RED → GREEN → REFACTOR 实现。未改 `tasks.md`、未提交。

## 证据明细

### 1. RED（实现之前）

第一次运行（模块尚不存在，先修掉导入错误）：

```
pnpm -C packages/dsh-session-notification exec vitest run tests/shared/quiet-hours.spec.ts --maxWorkers=1
RC=1  Test Files 1 failed (1) / Tests no tests   // Failed to resolve import ...quiet-hours.ts
```

补上仅含契约类型与空实现的骨架后重跑，得到正确的断言失败（11 失败 / 7 通过，7 条为「期望 false/空」的用例在空实现下偶然成立）：

```
RC=1  Tests 11 failed | 7 passed (18)
AssertionError: expected [] to deeply equal [ …(2) ]
AssertionError: expected [] to deeply equal [ { start: '23:00', end: '08:00' } ]
AssertionError: expected [] to deeply equal [ { line: '9:00-12:00', …(1) }, …(3) ]
AssertionError: expected '' to be '09:00-12:00\n23:00-08:00'
AssertionError: expected false to be true
```

### 2. GREEN（实现之后）

```
pnpm -C packages/dsh-session-notification exec vitest run tests/shared/quiet-hours.spec.ts --maxWorkers=1
RC=0  Test Files 1 passed (1) / Tests 18 passed (18)
```

REFACTOR：解析内重复的 `toMinutes` 调用合并为一次（`startMinutes` / `endMinutes`），行为与用例不变。

### 3. 任务指定验证命令

```
pnpm -C packages/dsh-session-notification test > <feature>/task-back/impl-1.3.log 2>&1        # RC=1
pnpm -C packages/dsh-session-notification typecheck >> <feature>/task-back/impl-1.3.log 2>&1   # RC=0
```

结果：`Test Files 2 failed | 18 passed (20)`、`Tests 3 failed | 297 passed (300)`；typecheck 无 `error TS`。

3 条红是 1.2 留下的既有旧断言（本任务未引入，也不在本任务边界内）：

- `tests/host/behaviors/config.spec.ts` — C0「shared/config.ts 仍导出 Config / EventRow / ConfigValues」：`expected ['volume','completed',…(7)] to deeply equal ['volume','completed',…(2)]`。
- `tests/host/behaviors/config.spec.ts` — C1「配置面零开关」：同一 9 键 vs 旧 5 键断言。
- `tests/client/components/settings/settings.spec.tsx` —「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」：`expected { volume: 80, …(3) } to deeply equal { volume: 80, …(8) }`。

即三条都在断言配置面仍是「音量 + 三行事件」的旧形状，与新九键值面冲突；按交接由后续配置/设置任务承接。本任务新增的 18 条用例全绿，且 `quiet-hours` 在日志中无任何失败项。

### 4. 需求覆盖

- 6.1 空列表不静音 → `isQuietAt([])` 用例。
- 6.2 任一时段命中即静音全部提醒 → 单组命中用例（引擎侧门禁由 2.x 承接，本任务只提供判定）。
- 6.3 结束早于开始按跨 00:00 → `23:00-08:00` 覆盖 23:30 / 00:00 / 07:59 且 08:00、22:59 不命中。
- 6.4 静音结束不补发 → 本模块只给判定（不排队、不补发），不补发行为在引擎/调度任务。
- 6.5 起止相同视为无效 → `parse` 的 `equal` 登记 + `isValidQuietRange` 拒绝 + `isQuietAt` 永不命中（设置页拒绝保存由设置卡任务承接）。
- 6.6 多组任一命中即静音 → 两组用例。
